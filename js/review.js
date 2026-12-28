'use strict';
/* js/review.js - DAILY REVIEW: a short run made of the kanji that are due today (v0.19.0).
   Load after endless.js. Numbers live in config.js ("Daily review"); the schedule itself is js/srs.js.

   How it differs from a campaign stage:
   - The questions are a fixed list: due kanji first, then recently missed and weak ones. A short list is filled up with
     the kanji that were not seen for the longest time. Only kanji the player has already met are asked.
   - Each kanji is asked in its weakest / most overdue question type. The bar never shows the kanji: it is pure recall.
   - A kanji that was missed goes to the back of the list and is asked again (REVIEW_RETRY_MAX times).
   - The run ends when the list is empty, not after a number of waves. No boss, no enemy fire, and the ship cannot be
     destroyed (it is repaired), so a review can always be finished.
   - The campaign HI-SCORE, stars and stage unlocks are never touched.

   Saved in kanjiStrikerDaily: { v: 1, last: 'YYYY-MM-DD' (local day of the last finished review), streak, best, total }.
   RESET PROGRESS clears it. The review schedule stays in kanjiStrikerLearning. */

var reviewLeft = [];       // [{ item, category, again }] questions still to answer
var reviewTotal = 0;       // kanji in this session
var reviewFirstTry = 0;    // kanji answered without a mistake at the first meeting of the session
var reviewFinished = false;

// ---------- daily record ----------
function dayKey(date) {
  var m = date.getMonth() + 1;
  var d = date.getDate();
  return date.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
}

function freshDaily() {
  return { v: 1, last: '', streak: 0, best: 0, total: 0 };
}

// readOnly = saved by a newer version of the game: shown empty, never overwritten
function loadDaily() {
  var data = freshDaily();
  var raw = readStorage(KEY_DAILY);
  if (raw) {
    try {
      var parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.v === 'number' && parsed.v > 1) {
          data.readOnly = true;
          return data;
        }
        data.last = /^\d{4}-\d{2}-\d{2}$/.test(parsed.last) ? parsed.last : '';
        data.streak = data.last ? safeCount(parsed.streak) : 0;
        data.best = Math.max(data.streak, safeCount(parsed.best));
        data.total = safeCount(parsed.total);
      }
    } catch {
      /* unreadable: start a new streak (the review schedule is stored elsewhere) */
    }
  }
  return data;
}

var daily = loadDaily();

function dailyDone(now) {
  return daily.last === dayKey(now || new Date());
}

// The streak that is still alive: reviewed today or yesterday
function dailyStreak(now) {
  var d = now || new Date();
  var yesterday = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
  return daily.last === dayKey(d) || daily.last === dayKey(yesterday) ? daily.streak : 0;
}

// Counts a finished review. Returns true when it was the first one of the day.
function recordDaily(now) {
  var d = now || new Date();
  daily.total += 1;
  var first = !dailyDone(d);
  if (first) {
    daily.streak = dailyStreak(d) + 1;
    daily.best = Math.max(daily.best, daily.streak);
    daily.last = dayKey(d);
  }
  if (!daily.readOnly) {
    writeStorage(KEY_DAILY, JSON.stringify({ v: 1, last: daily.last, streak: daily.streak, best: daily.best, total: daily.total }));
  }
  return first;
}

function resetDaily() {
  daily = freshDaily();
  removeStorage(KEY_DAILY);
}

// ---------- the session ----------
// The kanji of a session, most urgent first
function buildReviewSession(now) {
  var time = typeof now === 'number' ? now : Date.now();
  var list = [];
  var used = {};
  var rest = [];
  var i;
  var queue = getReviewQueue(undefined, time);
  for (i = 0; i < queue.length && list.length < REVIEW_SIZE; i++) {
    if (queue[i].tier <= 3) { // overdue, recently missed, weak
      used[queue[i].kanji] = true;
      list.push({ item: KANJI_BY_CHAR[queue[i].kanji], category: queue[i].category, again: 0 });
    }
  }
  for (i = 0; i < KANJI_LIST.length; i++) {
    var status = getKanjiStatus(KANJI_LIST[i].kanji, time);
    if (status.attempts > 0 && !used[KANJI_LIST[i].kanji]) {
      rest.push(status);
    }
  }
  rest.sort(function (a, b) { return a.last - b.last; });
  for (i = 0; i < rest.length && list.length < REVIEW_MIN; i++) {
    list.push({ item: KANJI_BY_CHAR[rest[i].kanji], category: null, again: 0 });
  }
  return list;
}

// One endless, calm wave: the session decides when it is over
function buildReviewWave() {
  return {
    name: 'Daily Review',
    loop: true,
    speed: REVIEW_SPEED,
    groupGap: REVIEW_GROUP_GAP,
    sway: { chance: 1, amplitude: 14, period: 2.6 },
    fire: 0,
    paths: [],
    pathChance: 0,
    groups: [
      { count: 2, shape: 'row' },
      { count: 1, shape: 'single' },
      { count: 3, shape: 'v' },
      { count: 2, shape: 'row' }
    ]
  };
}

// Starts a review. Returns false (and changes nothing) when too few kanji were met yet.
function startReview() {
  var session = buildReviewSession();
  if (session.length < REVIEW_NEEDED) {
    return false;
  }
  gameMode = MODE_REVIEW;
  currentStageId = null;
  currentStage = null;
  reviewLeft = session;
  reviewTotal = session.length;
  reviewFirstTry = 0;
  reviewFinished = false;
  reviewPool = [];
  decoyPool = buildEndlessPools().decoys.slice();
  for (var i = 0; i < session.length; i++) {
    if (decoyPool.indexOf(session[i].item) === -1) {
      decoyPool.push(session[i].item);
    }
  }
  syncReviewQuestions();
  stageWaves = [buildReviewWave()];
  beginRun();
  return true;
}

// questionPool = the kanji still to answer, so a flying ship may only become a question that is on the list
function syncReviewQuestions() {
  questionPool = reviewLeft.map(function (entry) { return entry.item; });
}

// The next kanji of the list (pickQuestion): not the last question and not one that is already flying, if possible
function reviewNextKanji(onScreen) {
  var second = null;
  for (var i = 0; i < reviewLeft.length; i++) {
    var item = reviewLeft[i].item;
    if (item !== question) {
      if (!onScreen[item.kanji]) {
        return item;
      }
      second = second || item;
    }
  }
  return second || reviewLeft[0].item;
}

// The question type this kanji should be asked in, or null when any type will do
function reviewCategory(kanji) {
  for (var i = 0; i < reviewLeft.length; i++) {
    if (reviewLeft[i].item.kanji === kanji) {
      return reviewLeft[i].category;
    }
  }
  return null;
}

// Kanji that do not have to be asked any more
function reviewDoneCount() {
  return reviewTotal - reviewLeft.length;
}

// A kanji was answered. Returns true when it was the last one (the run ends at the end of this frame).
function reviewAnswered(kanji, firstTry) {
  for (var i = 0; i < reviewLeft.length; i++) {
    if (reviewLeft[i].item.kanji !== kanji) {
      continue;
    }
    var entry = reviewLeft.splice(i, 1)[0];
    if (firstTry && entry.again === 0) {
      reviewFirstTry += 1;
    } else if (!firstTry && entry.again < REVIEW_RETRY_MAX) {
      entry.again += 1;
      reviewLeft.push(entry); // ask it once more, after the others
    }
    break;
  }
  if (reviewLeft.length > 0) {
    syncReviewQuestions();
    return false;
  }
  reviewFinished = true;
  for (var b = 0; b < bullets.length; b++) {
    bullets[b].dead = true; // nothing is asked any more: a late bullet can hit nothing
  }
  return true;
}

// The whole list is answered: rewards, streak and the results screen
function completeReview() {
  reviewFinished = false;
  currentState = STATE_STAGE_COMPLETE;
  waveState.phase = 'done';
  resetDrag();
  for (var i = 0; i < enemies.length; i++) {
    explodeEnemyFx(enemies[i], '#5dff8a');
  }
  enemies = [];
  bullets = [];
  var recall = Math.round((reviewFirstTry / reviewTotal) * 100);
  var firstToday = recordDaily();
  var xpAnswers = reviewTotal * XP_PER_ANSWER;
  var xpBonus = firstToday ? REVIEW_DAILY_XP : 0;
  stageResult = {
    review: true, stageId: null, cleared: true, firstToday: firstToday,
    score: score, hp: hp, correct: runStats.correct, wrong: runStats.wrong, missed: runStats.missed,
    maxCombo: runStats.maxCombo, accuracy: answerAccuracy(), reviewed: reviewTotal, firstTry: reviewFirstTry,
    stars: recall >= STAR_3_ACCURACY ? 3 : recall >= STAR_2_ACCURACY ? 2 : 1,
    xpAnswers: xpAnswers, xpBonus: xpBonus, xpTotal: xpAnswers + xpBonus, saved: true
  };
  totalXp += stageResult.xpTotal;
  saveXp();
  stageResult.credits = awardRunCredits(false, 0, false);
  flushLearning();
  musicStop();
  medalsCheckTotals();
  playStageCompleteSound();
  resultsTimer = setTimeout(function () {
    resultsTimer = null;
    if (currentState === STATE_STAGE_COMPLETE && gameMode === MODE_REVIEW) {
      showResults();
    }
  }, STAGE_RESULTS_DELAY * 1000);
}

// ---------- mode screen ----------
function updateReviewCard() {
  var due = getReviewSummary().due;
  var streak = dailyStreak();
  modeReviewMeta.textContent = (due > 0 ? 'DUE ' + due : dailyDone() ? 'DONE TODAY' : 'NOTHING DUE') +
    (streak > 0 ? '   STREAK ' + streak : '');
  modeReviewButton.classList.toggle('is-due', due > 0);
}

// When the earliest review comes up, for the results screen
function nextReviewTime(now) {
  var next = 0;
  for (var i = 0; i < KANJI_LIST.length; i++) {
    var status = getKanjiStatus(KANJI_LIST[i].kanji, now);
    if (status.attempts > 0 && (next === 0 || status.next < next)) {
      next = status.next;
    }
  }
  return next;
}
