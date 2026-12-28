'use strict';
/* js/render.js - screen switching, HUD, canvas size and everything that is drawn.
   Load after game.js. */

// ---------- Small helpers ----------

// Canvas font string: bold monospace text of the given pixel size
function monoFont(size) {
  return 'bold ' + size + 'px "Courier New", monospace';
}

// Removes every child of an element
function clearChildren(element) {
  while (element.firstChild) {
    element.removeChild(element.firstChild);
  }
}

// Creates <tag class="className">text</tag> (text is optional)
function makeEl(tag, className, text) {
  var element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

// Text with a dark drop shadow: the shadow is drawn first, `offset` pixels right and down (default 1)
// maxWidth (optional): the text is squeezed to fit instead of running off the screen
function drawShadowText(text, x, y, color, offset, maxWidth) {
  var shift = offset === undefined ? 1 : offset;
  ctx.fillStyle = '#000000';
  if (maxWidth) {
    ctx.fillText(text, x + shift, y + shift, maxWidth);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y, maxWidth);
    return;
  }
  ctx.fillText(text, x + shift, y + shift);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

// ---------- Learning message (shown under the question) ----------
// lines (optional) = smaller lines under the text, time (optional) = seconds on screen
function showToast(text, color, lines, time) {
  toast.text = text;
  toast.color = color;
  toast.lines = Array.isArray(lines) ? lines : [];
  toast.time = typeof time === 'number' ? time : 1.8;
}

// ---------- Screen switching ----------
function showOnly(section, showFooter) {
  mainMenuSection.hidden = section !== mainMenuSection;
  collectionSection.hidden = section !== collectionSection;
  kanjiCardSection.hidden = section !== kanjiCardSection;
  settingsSection.hidden = section !== settingsSection;
  resultsSection.hidden = section !== resultsSection;
  galaxySection.hidden = section !== galaxySection;
  howSection.hidden = section !== howSection;
  modeSection.hidden = section !== modeSection;
  hangarSection.hidden = section !== hangarSection;
  gameSection.hidden = section !== gameSection;
  medalsSection.hidden = section !== medalsSection;
  appFooter.hidden = !showFooter;
  if (section !== gameSection) {
    musicPlay('menu'); // every screen outside the game has the calm menu track
  }
}

function showMenu() {
  updateMenuInfo();
  showOnly(mainMenuSection, true);
}

// Progress strip and the "next stage" line on the main menu
function updateMenuInfo() {
  if (typeof updateMedalsButton === 'function') {
    updateMedalsButton(); // js/medals.js loads after this file
  }
  var earnedStars = 0;
  var maxStars = 0;
  for (var w = 0; w < CAMPAIGN_WORLDS.length; w++) {
    if (!CAMPAIGN_WORLDS[w].ready) {
      continue;
    }
    for (var s = 0; s < CAMPAIGN_WORLDS[w].stages.length; s++) {
      earnedStars += getStageProgress(CAMPAIGN_WORLDS[w].stages[s].id).stars;
      maxStars += 3;
    }
  }
  menuStars.textContent = earnedStars + '/' + maxStars;
  menuXp.textContent = String(totalXp);
  menuBest.textContent = String(bestScore);
  if (typeof updateHangarBadge === 'function') {
    updateHangarBadge();
  }

  var nextId = getContinueStageId();
  var next = nextId ? CAMPAIGN_STAGES[nextId] : null;
  if (!next) {
    menuNext.textContent = '';
  } else if (isStageCompleted(nextId)) {
    menuNext.textContent = 'All ready stages cleared. Replay any stage from the map.';
  } else {
    menuNext.textContent = 'Next: World ' + next.worldId + ', stage ' + next.number + ' - ' + next.name;
  }
  var dueNow = getReviewSummary().due;
  if (dueNow > 0) {
    menuNext.textContent += '  |  Давтах канжи: ' + dueNow;
  }
}

// HOW TO PLAY. playAfter = true: the GOT IT button also starts the game (first time only)
function showHowTo(playAfter) {
  howPlayAfter = !!playAfter;
  howBackButton.textContent = howPlayAfter ? 'GOT IT - PLAY' : 'GOT IT';
  showOnly(howSection, true);
}

function showGame() {
  showOnly(gameSection, false);
}

// Stars earned / possible in the ready campaign stages (shown on the CAMPAIGN card)
function getCampaignStarTotals() {
  var totals = { stars: 0, max: 0 };
  for (var w = 0; w < CAMPAIGN_WORLDS.length; w++) {
    var world = CAMPAIGN_WORLDS[w];
    if (!world.ready) {
      continue;
    }
    for (var s = 0; s < world.stages.length; s++) {
      totals.stars += getStageProgress(world.stages[s].id).stars;
      totals.max += 3;
    }
  }
  return totals;
}

// Game mode screen: CAMPAIGN or ENDLESS (opens after PRESS START)
function showModeSelect() {
  modeMessage.textContent = '';
  var nextId = debugStageId || getContinueStageId();
  var next = nextId ? CAMPAIGN_STAGES[nextId] : null;
  modeCampaignMeta.textContent = !next ? 'NO STAGE READY'
    : isStageCompleted(nextId) ? 'ALL READY STAGES CLEARED'
    : 'NEXT: STAGE ' + next.worldId + '-' + next.number + '  ' + next.name.toUpperCase();
  modeEndlessMeta.textContent = 'BEST ' + endlessBest;
  updateReviewCard();
  var starTotals = getCampaignStarTotals();
  modeCampaignStars.textContent = starTotals.max > 0 ? '\u2605 ' + starTotals.stars + ' / ' + starTotals.max : '';
  showOnly(modeSection, true);
}

function showCollection() {
  buildCollection();
  showOnly(collectionSection, true);
}

function showSettings() {
  settingsMessage.textContent = '';
  updateSoundButton();
  showOnly(settingsSection, true);
}

// ---------- Galaxy map screen ----------
function starText(count) {
  var text = '';
  for (var i = 0; i < 3; i++) {
    text += i < count ? '\u2605' : '\u2606';
  }
  return text;
}

// ---------- Galaxy map: worlds are planets, stages are nodes on a winding path ----------
var GALAXY_NODE_X = [50, 24, 74, 26, 52]; // x position (%) of stage 1..5: the path zigzags down the map
var GALAXY_ROW_HEIGHT = 96;               // distance between two nodes (px)
var GALAXY_FIRST_NODE_Y = 40;             // y of the first node (px)
var GALAXY_SVG_NS = 'http://www.w3.org/2000/svg';

function getGalaxyNodeX(index) {
  return GALAXY_NODE_X[index % GALAXY_NODE_X.length];
}

function getGalaxyNodeY(index) {
  return GALAXY_FIRST_NODE_Y + index * GALAXY_ROW_HEIGHT;
}

function makeStageNode(stage, index, continueId, order) {
  var done = isStageCompleted(stage.id);
  var playable = isStagePlayable(stage.id) || (stage.id === debugStageId && stage.ready);
  var isCurrent = stage.id === continueId && playable;
  var x = getGalaxyNodeX(index);

  var node = makeEl('button', 'stage-node');
  node.type = 'button';
  node.style.left = x + '%';
  node.style.top = getGalaxyNodeY(index) + 'px';
  node.style.setProperty('--i', String(order));
  if (x > 50) {
    node.className += ' label-left';
  }
  if (stage.boss) {
    node.className += ' is-boss';
  }
  if (done) {
    node.className += ' is-done';
  }
  if (isCurrent) {
    node.className += ' is-current';
  }
  if (!playable) {
    node.className += ' is-locked';
    node.disabled = true;
  }

  var info = getStageProgress(stage.id);
  if (isCurrent) {
    var ship = makeEl('span', 'node-ship');
    ship.setAttribute('aria-hidden', 'true');
    var svg = document.createElementNS(GALAXY_SVG_NS, 'svg');
    svg.setAttribute('class', 'px');
    var use = document.createElementNS(GALAXY_SVG_NS, 'use');
    use.setAttribute('href', '#sp-ship');
    svg.appendChild(use);
    ship.appendChild(svg);
    node.appendChild(ship);
  }
  node.appendChild(makeEl('span', 'node-orb', stage.boss ? 'B' : String(stage.number)));
  if (done) {
    node.appendChild(makeEl('span', 'node-stars', starText(info.stars)));
  }

  var label = makeEl('span', 'node-label');
  label.appendChild(makeEl('span', 'node-name', stage.name));
  label.appendChild(makeEl('span', 'node-sub',
    done ? 'Best ' + info.bestScore
      : !playable ? 'LOCKED'
      : stage.boss ? 'Boss fight'
      : stage.kanji.length + ' new kanji'));
  node.appendChild(label);

  node.setAttribute('aria-label', 'World ' + stage.worldId + ' stage ' + stage.number + ' ' + stage.name +
    (done ? ', ' + info.stars + ' of 3 stars' : isCurrent ? ', next stage' : playable ? '' : ', locked'));

  if (playable) {
    node.addEventListener('click', function () {
      startStage(stage.id);
    });
  }
  return node;
}

// The dotted path that joins the nodes of one world (one curve per pair of nodes)
function makeGalaxyPath(world, continueId, height) {
  var svg = document.createElementNS(GALAXY_SVG_NS, 'svg');
  svg.setAttribute('class', 'world-path');
  svg.setAttribute('viewBox', '0 0 100 ' + height);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  for (var i = 0; i < world.stages.length - 1; i++) {
    var x0 = getGalaxyNodeX(i);
    var y0 = getGalaxyNodeY(i);
    var x1 = getGalaxyNodeX(i + 1);
    var y1 = getGalaxyNodeY(i + 1);
    var bend = GALAXY_ROW_HEIGHT * 0.55;
    var path = document.createElementNS(GALAXY_SVG_NS, 'path');
    path.setAttribute('d', 'M ' + x0 + ' ' + y0 + ' C ' + x0 + ' ' + (y0 + bend) + ', ' + x1 + ' ' + (y1 - bend) + ', ' + x1 + ' ' + y1);
    var cls = '';
    if (isStageCompleted(world.stages[i].id)) {
      cls = 'is-open';
      if (world.stages[i + 1].id === continueId) {
        cls += ' is-flow';
      }
    }
    path.setAttribute('class', cls);
    svg.appendChild(path);
  }
  return svg;
}

// One world: a header with its planet, and (for a world with kanji data) the map of its stages
function makeWorldBlock(world, continueId, order) {
  var unlocked = world.ready && isWorldUnlocked(world.id);
  var worldStars = 0;
  var maxWorldStars = 0;
  var block = makeEl('section', 'world-block world-' + world.id +
    (unlocked ? '' : ' is-locked') + (world.ready ? '' : ' is-soon'));

  var head = makeEl('header', 'world-head');
  var planet = makeEl('span', 'world-planet');
  planet.setAttribute('aria-hidden', 'true');
  head.appendChild(planet);
  var titles = makeEl('div', 'world-titles');
  titles.appendChild(makeEl('span', 'world-eyebrow', 'WORLD ' + world.id));
  titles.appendChild(makeEl('h3', 'world-name', world.name.toUpperCase()));
  head.appendChild(titles);
  head.appendChild(makeEl('span', 'world-level', world.jlpt));
  block.appendChild(head);

  if (world.ready) {
    for (var s = 0; s < world.stages.length; s++) {
      worldStars += getStageProgress(world.stages[s].id).stars;
      maxWorldStars += 3;
    }
  }

  var info = makeEl('p', 'world-info');
  if (!world.ready) {
    info.textContent = 'COMING SOON';
  } else if (!unlocked) {
    info.textContent = 'LOCKED - CLEAR WORLD ' + (world.id - 1) + ' FIRST';
  } else {
    info.textContent = '\u2605 ' + worldStars + ' / ' + maxWorldStars;
  }
  block.appendChild(info);

  if (world.ready) {
    var meter = makeEl('span', 'world-meter');
    meter.setAttribute('aria-hidden', 'true');
    var fill = makeEl('i', '');
    fill.style.width = (maxWorldStars > 0 ? Math.round(worldStars / maxWorldStars * 100) : 0) + '%';
    meter.appendChild(fill);
    block.appendChild(meter);

    var height = getGalaxyNodeY(world.stages.length - 1) + 56;
    var map = makeEl('div', 'world-map');
    map.style.height = height + 'px';
    map.appendChild(makeGalaxyPath(world, continueId, height));
    for (var n = 0; n < world.stages.length; n++) {
      map.appendChild(makeStageNode(world.stages[n], n, continueId, order + n));
    }
    block.appendChild(map);
  }
  return { element: block, stars: worldStars, max: maxWorldStars };
}

function buildGalaxyMap() {
  clearChildren(galaxyList);
  var continueId = getContinueStageId();
  var totalStars = 0;
  var maxStars = 0;
  var order = 0;

  for (var w = 0; w < CAMPAIGN_WORLDS.length; w++) {
    var result = makeWorldBlock(CAMPAIGN_WORLDS[w], continueId, order);
    order += CAMPAIGN_WORLDS[w].stages.length;
    totalStars += result.stars;
    maxStars += result.max;
    galaxyList.appendChild(result.element);
  }
  galaxySummary.textContent = 'STARS ' + totalStars + ' / ' + maxStars;
  galaxyMeterFill.style.width = (maxStars > 0 ? Math.round(totalStars / maxStars * 100) : 0) + '%';
}

function showGalaxyMap() {
  buildGalaxyMap();
  showOnly(galaxySection, true);
  var current = galaxyList.querySelector('.stage-node.is-current');
  galaxyList.scrollTop = 0;
  if (current) {
    // put the stage the player should play next in the middle of the screen
    var offset = current.getBoundingClientRect().top - galaxyList.getBoundingClientRect().top + galaxyList.scrollTop;
    galaxyList.scrollTop = Math.max(0, offset - galaxyList.clientHeight / 2);
  }
}

// ---------- Stage results screen ----------
function fillChips(container, kanjiList) {
  clearChildren(container);
  if (kanjiList.length === 0) {
    container.appendChild(makeEl('span', 'chip-empty', '-'));
    return;
  }
  for (var i = 0; i < kanjiList.length; i++) {
    var item = KANJI_BY_CHAR[kanjiList[i]];
    var chip = makeEl('span', 'chip');
    var charSpan = makeEl('span', 'chip-char', kanjiList[i]);
    charSpan.lang = 'ja'; // Japanese glyph shapes, not the Chinese ones
    var meaningSpan = makeEl('span', 'chip-meaning', item ? item.meaning : '');
    chip.appendChild(charSpan);
    chip.appendChild(meaningSpan);
    container.appendChild(chip);
  }
}

function showResults() {
  if (!stageResult || (!currentStage && !stageResult.review)) {
    backToMenu();
    return;
  }
  var r = stageResult;
  var slots = resultsStars.querySelectorAll('.star-slot');
  for (var s = 0; s < slots.length; s++) {
    slots[s].className = s < r.stars ? 'star-slot is-earned' : 'star-slot';
  }
  resultsStars.setAttribute('aria-label', r.stars + ' of 3 stars');

  resultsKicker.textContent = r.review ? 'DAILY REVIEW' : 'WORLD ' + r.worldId + ' - STAGE ' + r.stageNumber;
  resultsTitle.textContent = r.review ? 'REVIEW DONE' : r.boss ? 'BOSS DEFEATED' : 'STAGE CLEAR';
  resultsStageName.textContent = r.review
    ? 'FIRST TRY ' + r.firstTry + ' / ' + r.reviewed + ' \u00b7 STREAK ' + dailyStreak()
    : currentStage.name.toUpperCase();
  resultsBadge.hidden = !newBest;

  resStatScore.textContent = String(r.score);
  resStatDefeated.textContent = String(r.correct + r.wrong);
  resStatAccuracy.textContent = r.accuracy + '%';
  resStatCorrect.textContent = String(r.correct);
  resStatIncorrect.textContent = String(r.wrong + r.missed);
  resStatCombo.textContent = 'x' + r.maxCombo;
  resStatHp.textContent = String(r.hp);

  resXpClearLabel.parentNode.hidden = !!r.review; // a review has no stage and no waves
  resXpWavesLabel.parentNode.hidden = !!r.review;
  resXpClear.textContent = '+' + r.xpClear;
  resXpAnswersLabel.textContent = r.review ? 'KANJI REVIEWED x' + r.reviewed : 'CORRECT ANSWERS x' + r.correct;
  resXpAnswers.textContent = '+' + r.xpAnswers;
  resXpWavesLabel.textContent = 'WAVES CLEARED x' + r.wavesCleared;
  resXpWaves.textContent = '+' + r.xpWaves;
  resXpBonusLabel.textContent = r.review ? 'FIRST REVIEW TODAY' : '3-STAR BONUS';
  resXpBonus.textContent = '+' + r.xpBonus;
  resXpTotal.textContent = '+' + r.xpTotal + ' XP';
  resXpOverall.textContent = 'TOTAL XP ' + totalXp;
  var pilot = getLevelInfo(totalXp);
  resPilotLevel.textContent = 'PILOT LV ' + pilot.level;
  resPilotXp.textContent = pilot.maxed ? 'MAX LEVEL' : pilot.xpIntoLevel + ' / ' + pilot.xpForNext + ' XP';
  resPilotFill.style.width = Math.round(pilot.progress * 100) + '%';
  resLevelUp.hidden = !(r.saved && pilot.level > runStartLevel);
  resCredits.textContent = '+' + (r.credits || 0) + ' CR';
  resCreditsTotal.textContent = 'BALANCE ' + getCredits() + ' CR';
  fillResultMedals();

  // Kanji learning summary
  var newList = [];
  var correctList = [];
  var wrongList = [];
  var reviewList = [];
  var k;
  for (k in runKanji) {
    if (!Object.prototype.hasOwnProperty.call(runKanji, k)) {
      continue;
    }
    if (runKanji[k].correct > 0) {
      correctList.push(k);
      if (!priorHits[k]) {
        newList.push(k);
      }
    }
    if (runKanji[k].wrong > 0) {
      wrongList.push(k);
    }
  }
  for (var q = 0; q < questionPool.length; q++) {
    var entry = progress[questionPool[q].kanji];
    if (entry && entry.misses > entry.hits) {
      reviewList.push(questionPool[q].kanji);
    }
  }
  fillChips(learnNewChips, newList);
  fillChips(learnCorrectChips, correctList);
  fillChips(learnWrongChips, wrongList);
  fillChips(learnReviewChips, reviewList);

  // What comes next
  var nextId = r.review ? null : getNextStageId(r.stageId);
  resultsRetryButton.textContent = r.review ? 'REVIEW MORE' : 'RETRY';
  resultsNextButton.hidden = nextId === null;
  if (nextId !== null) {
    var nextStage = CAMPAIGN_STAGES[nextId];
    resultsNext.textContent = 'NEXT: WORLD ' + nextStage.worldId + ' - STAGE ' + nextStage.number + '  ' + nextStage.name.toUpperCase();
  } else if (r.review) {
    var dueLeft = getReviewSummary().due;
    resultsNext.textContent = dueLeft > 0 ? 'Давтах канжи үлдсэн: ' + dueLeft
      : 'Дараагийн давталт: ' + describeNextReviewMn(nextReviewTime(Date.now()), Date.now());
  } else {
    resultsNext.textContent = 'NO MORE STAGES READY YET. NEW GALAXIES ARE COMING SOON!';
  }
  if (!r.saved) {
    resultsNote.textContent = 'TEST STAGE: PROGRESS WAS NOT SAVED';
  } else if (campaignReadOnly) {
    resultsNote.textContent = 'PROGRESS IS READ-ONLY (SAVED BY A NEWER VERSION)';
  } else {
    resultsNote.textContent = '';
  }

  showOnly(resultsSection, false);
  resultsSection.scrollTop = 0;
  var scroller = document.getElementById('resultsScroll');
  if (scroller) {
    scroller.scrollTop = 0;
  }
  stopLoop(); // nothing is drawn behind the results screen
}

// ---------- Kanji collection screen ----------
// One line about a kanji's review state, e.g. "learning, mastery 42%, due now" (also used as the cell tooltip)
function describeKanjiReview(review) {
  var text = review.state + ', mastery ' + Math.round(review.score * 100) + '%';
  if (review.weak && review.weakest) {
    text += ', weak: ' + SRS_CATEGORY_NAMES[review.weakest];
  }
  if (review.anyDue) {
    text += ', review due';
  } else if (review.next > 0) {
    var days = Math.max(1, Math.round((review.next - Date.now()) / DAY_MS));
    text += ', next review in ' + days + ' d';
  }
  return text;
}

function makeCollectionHeading(level) {
  var heading = makeEl('p', 'collection-heading');
  var world = null;
  for (var w = 0; w < WORLD_DEFS.length; w++) {
    if (WORLD_DEFS[w].jlpt === level) {
      world = WORLD_DEFS[w];
    }
  }
  heading.textContent = world ? 'WORLD ' + world.id + '  ' + level + '  ' + world.name.toUpperCase() : level;
  return heading;
}

function buildCollection() {
  clearChildren(collectionGrid);

  var collected = 0;
  var lastLevel = null;
  for (var i = 0; i < KANJI_LIST.length; i++) {
    var item = KANJI_LIST[i];
    // A heading row before the first kanji of every JLPT level (= every world)
    if (item.jlpt !== lastLevel) {
      lastLevel = item.jlpt;
      collectionGrid.appendChild(makeCollectionHeading(item.jlpt));
    }
    var entry = progress[item.kanji];
    var hits = entry && typeof entry.hits === 'number' ? entry.hits : 0;

    // A collected kanji is a button that opens its kanji card; a locked one is only a picture
    var cell = makeEl(hits >= 1 ? 'button' : 'div', 'kanji-cell');
    if (hits >= 1) {
      cell.type = 'button';
      cell.setAttribute('data-kanji', item.kanji);
    } else {
      cell.setAttribute('role', 'img');
    }

    var charSpan = makeEl('span', 'kanji-cell-char');
    charSpan.lang = 'ja';
    var meaningSpan = makeEl('span', 'kanji-cell-meaning');

    if (hits >= MASTERED_HITS) {
      cell.className += ' is-mastered';
      collected += 1;
    } else if (hits >= 1) {
      cell.className += ' is-collected';
      collected += 1;
    } else {
      cell.className += ' is-locked';
    }

    if (hits >= 1) {
      charSpan.textContent = item.kanji;
      meaningSpan.textContent = item.meaning;
      cell.setAttribute('aria-label', item.kanji + ' - ' + item.meaning + ' - open kanji card');
    } else {
      charSpan.textContent = '?';
      meaningSpan.textContent = '???';
      cell.setAttribute('aria-label', 'Locked kanji');
    }

    cell.appendChild(charSpan);
    cell.appendChild(meaningSpan);

    // Review state of a collected kanji (js/srs.js): overall mastery, marked when a review is due or the kanji is weak
    if (hits >= 1) {
      var review = getKanjiStatus(item.kanji);
      var srsSpan = makeEl('span', 'kanji-cell-srs');
      srsSpan.textContent = Math.round(review.score * 100) + '%';
      cell.appendChild(srsSpan);
      if (review.anyDue) {
        cell.className += ' is-due';
      }
      if (review.weak) {
        cell.className += ' is-weak';
      }
      cell.title = describeKanjiReview(review);
      cell.setAttribute('aria-label', item.kanji + ' - ' + item.meaning + ' - ' + describeKanjiReview(review) + ' - open kanji card');
    }
    collectionGrid.appendChild(cell);
  }

  collectionSummary.textContent = 'COLLECTED ' + collected + ' / ' + KANJI_LIST.length;
  var reviewSum = getReviewSummary();
  collectionReview.textContent = 'REVIEW DUE ' + reviewSum.due + '  |  WEAK ' + reviewSum.weak + '  |  MASTERED ' + reviewSum.mastered;
}

// ---------- Kanji card (opened from the collection) ----------
// One screen per collected kanji: meaning, readings, words, example sentences and the review state of every question type.
var kcardList = [];          // collected kanji, in collection order (PREV / NEXT move through it)
var kcardIndex = 0;
var kcardGridScroll = 0;     // collection scroll position, restored on BACK

var KCARD_STATE_NAMES = { 'new': 'NEW', learning: 'LEARNING', reviewing: 'REVIEWING', mastered: 'MASTERED' };
var KCARD_CATEGORY_HINTS = {
  kanji: 'Shoot the kanji that matches the meaning',
  reading: 'Shoot the right reading of a word',
  vocab: 'Shoot the meaning of a word',
  context: 'Shoot the translation of a sentence'
};

function getKanjiHits(kanji) {
  var entry = progress[kanji];
  return entry && typeof entry.hits === 'number' ? entry.hits : 0;
}

function getCollectedKanji() {
  var list = [];
  for (var i = 0; i < KANJI_LIST.length; i++) {
    if (getKanjiHits(KANJI_LIST[i].kanji) >= 1) {
      list.push(KANJI_LIST[i].kanji);
    }
  }
  return list;
}

// The same in Mongolian, for the results of a review
function describeNextReviewMn(nextTime, now) {
  var hours = Math.round((nextTime - now) / 3600000);
  return hours < 1 ? '1 цагийн дотор' : hours < 24 ? hours + ' цагийн дараа' : Math.round(hours / 24) + ' хоногийн дараа';
}

// "due now", "in 3 d", "in 5 h", "in 20 min"
function describeNextReview(nextTime, now) {
  if (nextTime <= now) {
    return 'due now';
  }
  var minutes = Math.round((nextTime - now) / 60000);
  if (minutes < 60) {
    return 'in ' + Math.max(1, minutes) + ' min';
  }
  var hours = Math.round(minutes / 60);
  if (hours < 24) {
    return 'in ' + hours + ' h';
  }
  return 'in ' + Math.round(hours / 24) + ' d';
}

function makeKcardSection(title) {
  var box = makeEl('section', 'kcard-box');
  box.appendChild(makeEl('h3', 'kcard-box-title', title));
  return box;
}

function makeMasteryBar(score, stateName) {
  var bar = makeEl('div', 'kcard-bar');
  bar.setAttribute('aria-hidden', 'true');
  var fill = makeEl('div', 'kcard-bar-fill kcard-state-' + stateName);
  fill.style.width = Math.round(Math.max(0, Math.min(1, score)) * 100) + '%';
  bar.appendChild(fill);
  return bar;
}

function buildKcardReadings(kanji) {
  var on = getKanjiOnyomi(kanji);
  var kun = getKanjiKunyomi(kanji);
  if (on.length + kun.length === 0) {
    return null;
  }
  var box = makeKcardSection('READINGS');
  var rows = [['ON', on], ['KUN', kun]];
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][1].length === 0) {
      continue;
    }
    var row = makeEl('div', 'kcard-reading-row');
    row.appendChild(makeEl('span', 'kcard-reading-label', rows[i][0]));
    var chips = makeEl('span', 'kcard-reading-chips');
    for (var j = 0; j < rows[i][1].length; j++) {
      var chip = makeEl('span', 'kcard-chip', rows[i][1][j]);
      chip.lang = 'ja';
      chips.appendChild(chip);
    }
    row.appendChild(chips);
    box.appendChild(row);
  }
  return box;
}

function buildKcardWords(kanji) {
  var words = getKanjiVocabulary(kanji);
  if (words.length === 0) {
    return null;
  }
  var box = makeKcardSection('WORDS');
  var list = makeEl('ul', 'kcard-words');
  for (var i = 0; i < words.length; i++) {
    var li = makeEl('li', 'kcard-word');
    var word = makeEl('span', 'kcard-word-ja', words[i].word);
    word.lang = 'ja';
    var info = makeEl('span', 'kcard-word-info');
    var reading = makeEl('span', 'kcard-word-reading', words[i].reading);
    reading.lang = 'ja';
    var meaning = makeEl('span', 'kcard-word-meaning', words[i].meaning);
    meaning.lang = 'mn';
    info.appendChild(reading);
    info.appendChild(meaning);
    li.appendChild(word);
    li.appendChild(info);
    list.appendChild(li);
  }
  box.appendChild(list);
  return box;
}

function buildKcardExamples(kanji) {
  var examples = getKanjiExamples(kanji);
  if (examples.length === 0) {
    return null;
  }
  var box = makeKcardSection(examples.length > 1 ? 'EXAMPLES' : 'EXAMPLE');
  for (var i = 0; i < examples.length; i++) {
    var block = makeEl('div', 'kcard-example');
    var sentence = makeEl('p', 'kcard-example-ja', examples[i].sentence);
    sentence.lang = 'ja';
    var reading = makeEl('p', 'kcard-example-reading', examples[i].reading);
    reading.lang = 'ja';
    var meaning = makeEl('p', 'kcard-example-meaning', examples[i].meaning);
    meaning.lang = 'mn';
    block.appendChild(sentence);
    block.appendChild(reading);
    block.appendChild(meaning);
    box.appendChild(block);
  }
  return box;
}

// Review state: overall mastery plus one row per question type (only the types this kanji can be asked in)
function buildKcardMastery(kanji) {
  var now = Date.now();
  var status = getKanjiStatus(kanji, now);
  var box = makeKcardSection('MASTERY');

  var total = makeEl('div', 'kcard-mastery-total');
  var totalLine = makeEl('div', 'kcard-mastery-line');
  totalLine.appendChild(makeEl('span', 'kcard-mastery-name', 'OVERALL'));
  totalLine.appendChild(makeEl('span', 'kcard-mastery-value kcard-state-' + status.state,
    Math.round(status.score * 100) + '%  ' + KCARD_STATE_NAMES[status.state]));
  total.appendChild(totalLine);
  total.appendChild(makeMasteryBar(status.score, status.state));
  box.appendChild(total);

  var hasData = hasKanjiLearningData(kanji);
  for (var i = 0; i < SRS_CATEGORIES.length; i++) {
    var name = SRS_CATEGORIES[i];
    var cs = status.categories[name];
    if (name !== 'kanji' && !hasData && cs.attempts === 0) {
      continue;
    }
    var row = makeEl('div', 'kcard-mastery-row');
    row.title = KCARD_CATEGORY_HINTS[name];
    var line = makeEl('div', 'kcard-mastery-line');
    line.appendChild(makeEl('span', 'kcard-mastery-name', SRS_CATEGORY_NAMES[name].toUpperCase()));
    var detail;
    if (cs.attempts === 0) {
      detail = 'not asked yet';
    } else {
      detail = cs.correct + '/' + cs.attempts + ' correct, ' + describeNextReview(cs.next, now);
    }
    var valueClass = 'kcard-mastery-detail' + (cs.attempts > 0 && cs.due ? ' is-due' : '') + (cs.weak ? ' is-weak' : '');
    line.appendChild(makeEl('span', valueClass, (cs.weak ? 'WEAK  ' : '') + detail));
    row.appendChild(line);
    row.appendChild(makeMasteryBar(cs.score, cs.state));
    box.appendChild(row);
  }
  return box;
}

function buildKanjiCard(kanji) {
  var item = KANJI_BY_CHAR[kanji];
  clearChildren(kcardBody);
  if (!item) {
    return;
  }
  var status = getKanjiStatus(kanji);

  var head = makeEl('header', 'kcard-head');
  var title = makeEl('h2', 'kcard-char', kanji);
  title.id = 'kcardTitle';
  title.lang = 'ja';
  title.tabIndex = -1;
  head.appendChild(title);
  var meaning = makeEl('p', 'kcard-meaning', item.meaning);
  meaning.lang = 'mn';
  head.appendChild(meaning);
  var badges = makeEl('p', 'kcard-badges');
  var jlpt = getKanjiJlpt(kanji);
  if (jlpt) {
    badges.appendChild(makeEl('span', 'kcard-badge', jlpt));
  }
  badges.appendChild(makeEl('span', 'kcard-badge kcard-state-' + status.state, KCARD_STATE_NAMES[status.state]));
  badges.appendChild(makeEl('span', 'kcard-badge kcard-badge-count', (kcardIndex + 1) + ' / ' + kcardList.length));
  head.appendChild(badges);
  kcardBody.appendChild(head);

  var parts = [buildKcardReadings(kanji), buildKcardWords(kanji), buildKcardExamples(kanji), buildKcardMastery(kanji)];
  for (var i = 0; i < parts.length; i++) {
    if (parts[i]) {
      kcardBody.appendChild(parts[i]);
    }
  }
  kcardBody.scrollTop = 0;
  kcardPrevButton.disabled = kcardList.length < 2;
  kcardNextButton.disabled = kcardList.length < 2;
}

// Opens the card of a collected kanji (a locked kanji never opens)
function showKanjiCard(kanji) {
  if (getKanjiHits(kanji) < 1 || !KANJI_BY_CHAR[kanji]) {
    return;
  }
  if (collectionSection.hidden === false) {
    kcardGridScroll = collectionGrid.scrollTop;
  }
  kcardList = getCollectedKanji();
  kcardIndex = Math.max(0, kcardList.indexOf(kanji));
  buildKanjiCard(kanji);
  showOnly(kanjiCardSection, true);
  document.getElementById('kcardTitle').focus();
}

// PREV / NEXT: step through the collected kanji (wraps around)
function stepKanjiCard(direction) {
  if (kcardList.length < 2) {
    return;
  }
  kcardIndex = (kcardIndex + direction + kcardList.length) % kcardList.length;
  buildKanjiCard(kcardList[kcardIndex]);
  document.getElementById('kcardTitle').focus();
}

function closeKanjiCard() {
  var kanji = kcardList[kcardIndex];
  showOnly(collectionSection, true);
  collectionGrid.scrollTop = kcardGridScroll;
  // Put the focus back on the kanji that was open
  var cells = collectionGrid.querySelectorAll('button.kanji-cell');
  for (var i = 0; i < cells.length; i++) {
    if (cells[i].getAttribute('data-kanji') === kanji) {
      cells[i].focus();
      break;
    }
  }
}

// ---------- HUD ----------
// The score rolls up to its new value, the HP bar leaves a white trail when it drops, and the combo glows
// hotter at 5 / 10 / 20. updateHud() is called on events; tickHud() runs every frame for the animations.
var hudScoreShown = 0;
var hudHpShown = -1;
var hudLagPercent = 100;
var hudComboShown = -1;

function hpPercentNow() {
  return Math.max(0, Math.min(100, Math.round((hp / combatStats.maxHp) * 100)));
}

function updateHud() {
  hpDisplay.textContent = String(hp);
  var hpPercent = hpPercentNow();
  hpBarFill.style.width = hpPercent + '%';
  hpBarFill.className = 'hp-fill' + (hpPercent <= 30 ? ' is-low' : hpPercent <= 60 ? ' is-mid' : '');
  if (hudHpShown >= 0 && hp < hudHpShown) {
    hudHp.classList.remove('is-hit');
    void hudHp.offsetWidth; // restarts the shake animation
    hudHp.classList.add('is-hit');
  } else if (hp > hudHpShown || hudHpShown < 0) {
    hudLagPercent = hpPercent; // healing: the trail jumps up with the bar
  }
  hudHpShown = hp;
  if (currentState !== STATE_PLAYING || hudLagPercent < hpPercent) {
    hudLagPercent = Math.max(hudLagPercent, hpPercent);
  }
  hpBarLag.style.width = hudLagPercent + '%';

  var barInfo = getQuestionBarInfo(); // the kanji question, or a reading / vocabulary / context challenge
  var meaningText = barInfo.text;
  var barKey = barInfo.label + '|' + meaningText + '|' + barInfo.reading;
  if (barKey !== lastQuestionText) {
    lastQuestionText = barKey;
    questionLabel.textContent = barInfo.label;
    questionMeaning.textContent = meaningText;
    questionMeaning.classList.toggle('is-long', barInfo.long);
    questionMeaning.lang = challenge ? 'ja' : '';
    questionReading.textContent = barInfo.reading;
    questionReading.hidden = !barInfo.reading;
    questionBar.classList.remove('is-new');
    void questionBar.offsetWidth; // restarts the short highlight animation
    questionBar.classList.add('is-new');
  }
  if (currentState !== STATE_PLAYING || score < hudScoreShown) {
    hudScoreShown = score; // a new run (or no animation needed): show the real value at once
    scoreDisplay.textContent = String(score);
  }
  if (combo !== hudComboShown) {
    comboDisplay.textContent = 'x' + combo;
    hudCombo.className = 'hud-item hud-combo' + (combo >= 20 ? ' is-tier3' : combo >= 10 ? ' is-tier2' : combo >= 5 ? ' is-tier1' : '');
    if (combo > hudComboShown && combo > 0) {
      comboDisplay.classList.remove('is-pop');
      void comboDisplay.offsetWidth;
      comboDisplay.classList.add('is-pop');
    }
    hudComboShown = combo;
  }
}

// Every frame while the game screen is open: the score counts up, the HP trail drains
function tickHud(dt) {
  if (hudScoreShown !== score) {
    var diff = score - hudScoreShown;
    var step = Math.max(1, Math.ceil(Math.abs(diff) * Math.min(1, dt * 12)));
    hudScoreShown = diff > 0 ? Math.min(score, hudScoreShown + step) : score;
    scoreDisplay.textContent = String(hudScoreShown);
  }
  var hpPercent = hpPercentNow();
  if (hudLagPercent > hpPercent) {
    hudLagPercent = Math.max(hpPercent, hudLagPercent - dt * 45);
    hpBarLag.style.width = hudLagPercent.toFixed(1) + '%';
  }
}

// ---------- Canvas size ----------
function resizeCanvas() {
  var container = canvas.parentElement;
  var width = container.clientWidth;
  var height = container.clientHeight;
  if (width === 0 || height === 0) {
    return;
  }

  var dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
  var pixelWidth = Math.floor(width * dpr);
  var pixelHeight = Math.floor(height * dpr);
  // Changing canvas.width clears the canvas, so only do it when the size really changed
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.imageSmoothingEnabled = false;
  renderDpr = dpr; // the sprite cache (fx.js) paints at this resolution

  var oldWidth = viewWidth;
  var oldHeight = viewHeight;
  viewWidth = width;
  viewHeight = height;

  player.y = viewHeight - Math.max(54, Math.min(72, viewHeight * 0.09));
  if (oldWidth > 0) {
    if (oldWidth !== viewWidth) {
      var ratio = viewWidth / oldWidth;
      player.x = player.x * ratio;
      player.targetX = player.targetX * ratio;
      for (var i = 0; i < enemies.length; i++) {
        enemies[i].x *= ratio;
        enemies[i].baseX *= ratio;
        enemies[i].swayAmp *= ratio;
      }
      for (var j = 0; j < bullets.length; j++) {
        bullets[j].x *= ratio;
      }
      for (var q = 0; q < powerups.length; q++) {
        powerups[q].x *= ratio;
      }
      for (var r = 0; r < enemyBullets.length; r++) {
        enemyBullets[r].x *= ratio;
      }
      if (boss) {
        boss.x *= ratio;
      }
    }
  } else {
    player.x = viewWidth / 2;
    player.targetX = player.x;
  }
  player.x = clampX(player.x);
  player.targetX = clampX(player.targetX);

  if (oldWidth !== viewWidth || oldHeight !== viewHeight || !backdrop.nebula) {
    buildBackdrop(pickBackdropTheme());
    vignetteKey = '';
  }
}

// Keeps the ship fully inside the playable area
function clampX(x) {
  var half = SHIP_WIDTH / 2;
  var max = Math.max(half, viewWidth - half);
  return x < half ? half : x > max ? max : x;
}

// ---------- Drawing: the player's ship ----------
// Afterimages of a dash: cyan silhouettes of the ship that fade out
function drawDashGhosts() {
  for (var g = 0; g < dashGhosts.length; g++) {
    var ghost = dashGhosts[g];
    ctx.globalAlpha = Math.max(0, ghost.life / DASH_GHOST_LIFE) * 0.45;
    drawSprite(SHIP_PIXELS, '#66e0ff', Math.round(ghost.x - SHIP_WIDTH / 2), Math.round(ghost.y - SHIP_HEIGHT / 2), PIXEL);
  }
  ctx.globalAlpha = 1;
}

// Dash readiness: a thin arc under the ship fills while the dash recharges, then flashes once when ready
function drawDashCooldown() {
  if (currentState === STATE_GAME_OVER) {
    return;
  }
  var cx = player.x;
  var cy = player.y + SHIP_HEIGHT / 2 + 9;
  var total = combatStats.dashCooldown || DASH_COOLDOWN;
  var ready = dashCooldown <= 0;
  var fill = ready ? 1 : 1 - dashCooldown / total;
  var w = SHIP_WIDTH + 10;
  ctx.fillStyle = 'rgba(102, 224, 255, 0.18)';
  ctx.fillRect(Math.round(cx - w / 2), Math.round(cy), w, 2);
  ctx.fillStyle = ready ? 'rgba(102, 224, 255, 0.75)' : '#2f6f88';
  ctx.fillRect(Math.round(cx - w / 2), Math.round(cy), Math.round(w * fill), 2);
}

// The ship leans into its movement: the outer engine burns harder, the hull narrows a little
function drawShip() {
  var left = Math.round(player.x - SHIP_WIDTH / 2);
  var top = Math.round(player.y - SHIP_HEIGHT / 2);
  var bank = player.bank || 0;
  var alpha = 1;
  if (dashInvuln > 0) {
    // a see-through ship = a ghost: nothing can hurt it. After a hit (longer than a dash) the ghost also blinks.
    var blinkOff = dashInvuln > DASH_TIME + DASH_GRACE && Math.floor(totalTime * 16) % 2 === 0;
    alpha = blinkOff ? 0.3 : 0.6;
  }

  // Engine glow under the ship (additive light)
  var flick = 0.85 + Math.random() * 0.3;
  ctx.globalCompositeOperation = 'lighter';
  var glow = ctx.createRadialGradient(player.x, top + SHIP_HEIGHT + 2, 0, player.x, top + SHIP_HEIGHT + 2, 22 * flick);
  glow.addColorStop(0, 'rgba(255, 170, 60, ' + (0.45 * alpha) + ')');
  glow.addColorStop(1, 'rgba(255, 80, 40, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(player.x - 24, top + SHIP_HEIGHT - 22, 48, 48);
  ctx.globalCompositeOperation = 'source-over';

  ctx.globalAlpha = alpha;
  // Flames: length flickers, the engine on the outside of a turn burns longer
  var flameCols = [3, 7];
  for (var f = 0; f < flameCols.length; f++) {
    var side = f === 0 ? -1 : 1;
    var extra = Math.max(0, -side * bank) * 3; // turning left = right engine pushes harder (and the other way)
    var rows = (Math.floor(totalTime * 24 + f) % 2 === 0 ? 2 : 3) + Math.round(extra);
    for (var part = 0; part < rows; part++) {
      ctx.fillStyle = SHIP_FLAME_COLORS[Math.min(part, SHIP_FLAME_COLORS.length - 1)];
      var shrink = part >= 2 ? 1 : 0;
      ctx.fillRect(left + flameCols[f] * PIXEL + shrink * 0.5, top + SHIP_HEIGHT + part * PIXEL, PIXEL - shrink, PIXEL);
    }
  }

  // Hull (narrows a little while banking, which reads as a roll)
  var squash = 1 - Math.min(0.14, Math.abs(bank) * 0.14);
  ctx.save();
  ctx.translate(player.x, 0);
  ctx.scale(squash, 1);
  drawSprite(SHIP_PIXELS, damageFlash > 0.12 ? '#ff6b86' : SHIP_COLORS, -SHIP_WIDTH / 2, top, PIXEL);
  ctx.restore();

  // Muzzle flash on both cannons while firing
  if (muzzleTimer > 0 && currentState === STATE_PLAYING) {
    ctx.globalCompositeOperation = 'lighter';
    var mColor = WEAPON_COLORS[weaponLevel()] || '#ffd21f';
    var cannonY = top + 2 * PIXEL;
    var guns = [2, 8];
    for (var gIndex = 0; gIndex < guns.length; gIndex++) {
      var gx = player.x + (guns[gIndex] * PIXEL + PIXEL / 2 - SHIP_WIDTH / 2) * squash;
      ctx.fillStyle = mColor;
      ctx.fillRect(Math.round(gx - 3), cannonY - 4, 6, 3);
      ctx.fillRect(Math.round(gx - 1), cannonY - 8, 2, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(Math.round(gx - 1), cannonY - 5, 2, 3);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}

// Hex shield bubble with two rotating light arcs
function drawShield() {
  if (!shieldActive || currentState === STATE_GAME_OVER) {
    return;
  }
  var r = SHIP_WIDTH * 0.9;
  var pulse = 0.45 + 0.2 * Math.sin(totalTime * 6);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(102, 224, 255, ' + pulse + ')';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (var i = 0; i <= 6; i++) {
    var a = Math.PI / 6 + (i * Math.PI) / 3;
    var px = player.x + Math.cos(a) * r;
    var py = player.y + Math.sin(a) * r;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.stroke();
  ctx.fillStyle = 'rgba(102, 224, 255, 0.08)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 250, 255, 0.8)';
  ctx.lineWidth = 2;
  var spin = totalTime * 3;
  ctx.beginPath();
  ctx.arc(player.x, player.y, r + 3, spin, spin + 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(player.x, player.y, r + 3, spin + Math.PI, spin + Math.PI + 0.7);
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
}

// ---------- Drawing: shots ----------
function drawPlayerBullets() {
  ctx.globalCompositeOperation = 'lighter';
  for (var b = 0; b < bullets.length; b++) {
    var bu = bullets[b];
    var x = Math.round(bu.x);
    var y = Math.round(bu.y);
    var color = bu.color || '#ffd21f';
    ctx.fillStyle = hexToRgba(color, 0.28);
    ctx.fillRect(x - 3, y - 2, 7, 22); // soft glow and trail
    ctx.fillStyle = color;
    ctx.fillRect(x - 1, y, 3, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x, y, 1, 7);
  }
  ctx.globalCompositeOperation = 'source-over';
}

// Enemy and boss shots: glowing orbs that are easy to see against every background
function drawEnemyBullets() {
  if (enemyBullets.length === 0) {
    return;
  }
  ctx.globalCompositeOperation = 'lighter';
  var pulse = 0.3 + 0.15 * Math.sin(totalTime * 20);
  for (var i = 0; i < enemyBullets.length; i++) {
    var eb = enemyBullets[i];
    var color = eb.color || '#ff2d55';
    var cy = eb.y + ENEMY_BULLET_H / 2;
    ctx.fillStyle = hexToRgba(color, pulse);
    ctx.beginPath();
    ctx.arc(eb.x, cy, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(eb.x, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#ffe8ee';
  for (var k = 0; k < enemyBullets.length; k++) {
    ctx.fillRect(Math.round(enemyBullets[k].x) - 1, Math.round(enemyBullets[k].y + ENEMY_BULLET_H / 2) - 1, 3, 3);
  }
}

// ---------- Drawing: power-up capsules ----------
function drawPowerups() {
  var half = POWERUP_SIZE / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(13);
  for (var i = 0; i < powerups.length; i++) {
    var item = powerups[i];
    var style = POWERUP_STYLE[item.type] || POWERUP_STYLE.slow;
    var bob = Math.sin(totalTime * 5 + item.x) * 2;
    var x = Math.round(item.x);
    var y = Math.round(item.y + bob);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = hexToRgba(style.color, 0.22 + 0.12 * Math.sin(totalTime * 8));
    ctx.beginPath();
    ctx.arc(x, y, half + 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    // capsule body: a rounded pill with a bright rim and a moving glint
    ctx.fillStyle = '#0b0b14';
    ctx.strokeStyle = style.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - half + 6, y - half);
    ctx.lineTo(x + half - 6, y - half);
    ctx.arc(x + half - 6, y, half, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x - half + 6, y + half);
    ctx.arc(x - half + 6, y, half, Math.PI / 2, Math.PI * 1.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    var glint = ((totalTime * 1.6 + i * 0.37) % 1) * (POWERUP_SIZE + 8) - (POWERUP_SIZE + 8) / 2;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(x + Math.round(glint) - 1, y - half + 3, 2, POWERUP_SIZE - 6);
    drawShadowText(style.letter, x, y + 1, style.color);
  }
}

// ---------- Drawing: enemies ----------
// Text answers of the challenge questions: fitted on the plate once per text, then reused
var plateTextPlans = {};
function plateTextMeasure(text, size) {
  ctx.font = 'bold ' + size + 'px ' + KANJI_FONT;
  return ctx.measureText(text).width;
}

function drawPlateLabel(text, centerY, plateWidth, plateHeight) {
  var plan = plateTextPlans[text];
  if (!plan) {
    plan = planPlateText(text, plateTextMeasure, plateWidth - 6, plateHeight - 2);
    plateTextPlans[text] = plan;
  }
  ctx.font = 'bold ' + plan.size + 'px ' + KANJI_FONT;
  var top = centerY - (plan.lines.length * plan.lineH) / 2 + plan.lineH / 2;
  for (var i = 0; i < plan.lines.length; i++) {
    ctx.fillText(plan.lines[i], 0, top + i * plan.lineH);
  }
}

// Chamfered plate outline (local coordinates)
function platePath(left, top, width, height) {
  var c = 5;
  ctx.beginPath();
  ctx.moveTo(left + c, top);
  ctx.lineTo(left + width - c, top);
  ctx.lineTo(left + width, top + c);
  ctx.lineTo(left + width, top + height - c);
  ctx.lineTo(left + width - c, top + height);
  ctx.lineTo(left + c, top + height);
  ctx.lineTo(left, top + height - c);
  ctx.lineTo(left, top + c);
  ctx.closePath();
}

var plateGradient = null;
function getPlateGradient(top, height) {
  if (!plateGradient) {
    plateGradient = ctx.createLinearGradient(0, top, 0, top + height);
    plateGradient.addColorStop(0, '#1b2036');
    plateGradient.addColorStop(0.5, '#0e1120');
    plateGradient.addColorStop(1, '#07080f');
  }
  return plateGradient;
}

var aimEnemy = null; // the ship the cannons are lined up with (gets the lock-on brackets)

// The lowest visible ship in the ship's firing column: the one a shot would hit first
function findAimEnemy() {
  var found = null;
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (e.dead || e.y <= KANJI_VISIBLE_Y || e.y > player.y) {
      continue;
    }
    if (Math.abs(player.x - e.x) > e.w / 2 + BULLET_HIT_PADDING) {
      continue;
    }
    if (found === null || e.y > found.y) {
      found = e;
    }
  }
  return found;
}

function drawLockOn(enemy) {
  var firing = player.fireHeld || keyFireHeld;
  var pad = firing ? 3 + Math.sin(totalTime * 18) : 6;
  var left = enemy.x - enemy.w / 2 - pad;
  var right = enemy.x + enemy.w / 2 + pad;
  var top = enemy.y - pad;
  var bottom = enemy.y + enemy.h + pad;
  var leg = 7;
  ctx.strokeStyle = firing ? 'rgba(255, 236, 140, 0.95)' : 'rgba(200, 230, 255, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(left, top + leg); ctx.lineTo(left, top); ctx.lineTo(left + leg, top);
  ctx.moveTo(right - leg, top); ctx.lineTo(right, top); ctx.lineTo(right, top + leg);
  ctx.moveTo(left, bottom - leg); ctx.lineTo(left, bottom); ctx.lineTo(left + leg, bottom);
  ctx.moveTo(right - leg, bottom); ctx.lineTo(right, bottom); ctx.lineTo(right, bottom - leg);
  ctx.stroke();
}

function drawEnemy(enemy) {
  var def = ENEMY_KINDS[enemy.kind] || ENEMY_KINDS.normal;
  var flashing = enemy.hitFlash > 0;
  var colors = flashing ? ENEMY_FLASH_COLORS : def.colors;
  var spriteWidth = ENEMY_PIXELS[0].length * ENEMY_PIXEL;
  // Every kind has its own two-frame sprite (see ENEMY_KINDS). Ships flap out of step with each other.
  var frames = def.sprite || [ENEMY_PIXELS];
  var frame = frames[Math.floor(totalTime * 3 + (enemy.baseX || 0) * 0.037) % frames.length];

  // Everything below is drawn for a normal-size ship at (0, 0) = top centre; scale() makes other kinds bigger/smaller
  ctx.save();
  var jitter = 0;
  if (enemy.kind === 'split') {
    // the splitter shakes harder the closer it gets to breaking apart
    var closeness = Math.max(0, Math.min(1, enemy.y / Math.max(1, viewHeight * SPLIT_AT_Y)));
    if (closeness > 0.6) {
      jitter = (Math.random() - 0.5) * (closeness - 0.6) * 6;
    }
  }
  ctx.translate(Math.round(enemy.x + jitter), Math.round(enemy.y));
  ctx.scale(def.scale, def.scale);
  var left = -spriteWidth / 2;

  // Engines on top (the ships fly downwards): two small flickering flames
  ctx.globalCompositeOperation = 'lighter';
  var flameH = 3 + Math.floor((totalTime * 22 + enemy.baseX) % 3);
  ctx.fillStyle = hexToRgba(def.colors.L, 0.8);
  ctx.fillRect(-11, -flameH, 4, flameH);
  ctx.fillRect(7, -flameH, 4, flameH);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillRect(-10, -2, 2, 2);
  ctx.fillRect(8, -2, 2, 2);

  // Speed trail behind a fast ship
  if (enemy.kind === 'fast') {
    var trail = 18 + Math.floor(totalTime * 24) % 2 * 6;
    var barX = [-12, -1, 10];
    for (var s = 0; s < 3; s++) {
      ctx.fillStyle = 'rgba(255, 160, 70, 0.35)';
      ctx.fillRect(barX[s], -trail - (s === 1 ? 6 : 0), 3, trail - 4);
    }
  }
  ctx.globalCompositeOperation = 'source-over';

  drawSprite(frame, colors, left, 0, ENEMY_PIXEL);

  // Struts that join the hull to the kanji pod
  var plateTop = ENEMY_PIXELS.length * ENEMY_PIXEL + 4;
  var plateHeight = ENEMY_HEIGHT - plateTop;
  ctx.fillStyle = colors.D;
  ctx.fillRect(-12, plateTop - 5, 3, 6);
  ctx.fillRect(9, plateTop - 5, 3, 6);

  // Kanji pod. A challenge question puts a text answer on it (a little wider, for longer words); the hitbox is unchanged
  var hasLabel = typeof enemy.label === 'string' && enemy.label !== '';
  var plateWidth = hasLabel ? CHALLENGE_PLATE_WIDTH : ENEMY_WIDTH;
  var plateLeft = -plateWidth / 2;
  platePath(plateLeft, plateTop, plateWidth, plateHeight);
  ctx.fillStyle = getPlateGradient(plateTop, plateHeight);
  ctx.fill();
  ctx.strokeStyle = flashing ? '#ffffff' : def.border;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = hexToRgba(def.border, 0.35);
  ctx.fillRect(plateLeft + 5, plateTop + 3, plateWidth - 10, 1);

  // Cracked armour on a big ship that already took a hit
  if (def.armor > 1 && enemy.armor < def.armor) {
    ctx.strokeStyle = 'rgba(255, 220, 255, 0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plateLeft + 4, plateTop + 6);
    ctx.lineTo(plateLeft + 10, plateTop + 12);
    ctx.lineTo(plateLeft + 7, plateTop + 18);
    ctx.lineTo(plateLeft + 13, plateTop + 25);
    ctx.moveTo(plateLeft + plateWidth - 5, plateTop + 4);
    ctx.lineTo(plateLeft + plateWidth - 11, plateTop + 10);
    ctx.lineTo(plateLeft + plateWidth - 8, plateTop + 15);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  var textY = plateTop + plateHeight / 2 + 1;
  if (hasLabel) {
    ctx.fillStyle = '#ffffff';
    drawPlateLabel(enemy.label, textY, plateWidth, plateHeight);
  } else {
    ctx.font = 'bold 24px ' + KANJI_FONT;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillText(enemy.data.kanji, 1, textY + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(enemy.data.kanji, 0, textY);
  }

  // Armour pips above a big ship: one filled pip for every hit it can still take
  if (def.armor > 1) {
    for (var p = 0; p < def.armor; p++) {
      ctx.fillStyle = p < enemy.armor ? '#d9c8ff' : 'rgba(185, 155, 255, 0.25)';
      ctx.fillRect(-9 + p * 11, -9, 8, 3);
    }
  }

  // Splitter: the seam glows brighter as it gets ready to break
  if (enemy.kind === 'split') {
    var near = Math.max(0, Math.min(1, enemy.y / Math.max(1, viewHeight * SPLIT_AT_Y)));
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(234, 255, 176, ' + (0.2 + near * 0.7 * (0.6 + 0.4 * Math.sin(totalTime * (8 + near * 20)))) + ')';
    ctx.fillRect(-1, 0, 3, plateTop + plateHeight);
    ctx.globalCompositeOperation = 'source-over';
  }

  // Fast ship about to jink: white chevrons point where it will throw itself
  if (enemy.jinkWarn > 0) {
    ctx.fillStyle = Math.floor(totalTime * 20) % 2 === 0 ? '#ffffff' : '#ffb36b';
    var dir = enemy.jinkDir || 1;
    var cx = dir * (spriteWidth / 2 + 6);
    for (var ch = 0; ch < 2; ch++) {
      var ox = cx + dir * ch * 6;
      ctx.beginPath();
      ctx.moveTo(ox, 4);
      ctx.lineTo(ox + dir * 5, 10);
      ctx.lineTo(ox, 16);
      ctx.lineTo(ox + dir * 2, 10);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Gun pods of a shooting ship; a red orb charges up just before the shot
  if (enemy.shooter) {
    var guns = enemy.kind === 'big' ? [-12, 12] : [0];
    var charging = enemy.fireTimer < GUN_CHARGE_TIME && enemy.y >= ENEMY_FIRE_MIN_Y && enemy.y <= viewHeight * ENEMY_FIRE_MAX_Y;
    for (var gi = 0; gi < guns.length; gi++) {
      ctx.fillStyle = '#5b6578';
      ctx.fillRect(guns[gi] - 3, ENEMY_HEIGHT - 1, 6, 4);
      ctx.fillStyle = '#ff4d6d';
      ctx.fillRect(guns[gi] - 1, ENEMY_HEIGHT + 3, 2, 2);
      if (charging) {
        var charge = 1 - Math.max(0, enemy.fireTimer) / GUN_CHARGE_TIME;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = 'rgba(255, 60, 100, ' + (0.35 + charge * 0.5) + ')';
        ctx.beginPath();
        ctx.arc(guns[gi], ENEMY_HEIGHT + 5, 2 + charge * 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(guns[gi], ENEMY_HEIGHT + 5, 1 + charge * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
  }

  // After a wrong answer: green brackets mark the ship that carried the right answer (a short lesson, not a hint)
  if (enemy.reveal > 0 && isActiveTarget(enemy)) {
    var fade = Math.min(1, enemy.reveal / 0.3);
    var pad = 7 + Math.sin(totalTime * 14) * 2;
    var bx = plateWidth / 2 + pad;
    var top = plateTop - pad;
    var bottom = plateTop + plateHeight + pad;
    var arm = 9;
    ctx.globalAlpha = fade;
    ctx.strokeStyle = '#5dff8a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-bx, top + arm); ctx.lineTo(-bx, top); ctx.lineTo(-bx + arm, top);
    ctx.moveTo(bx - arm, top); ctx.lineTo(bx, top); ctx.lineTo(bx, top + arm);
    ctx.moveTo(-bx, bottom - arm); ctx.lineTo(-bx, bottom); ctx.lineTo(-bx + arm, bottom);
    ctx.moveTo(bx - arm, bottom); ctx.lineTo(bx, bottom); ctx.lineTo(bx, bottom - arm);
    ctx.stroke();
    ctx.font = monoFont(9);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#5dff8a';
    ctx.fillText('ANSWER', 0, bottom + 9);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// ---------- Drawing: labels, banners, toasts ----------
// The question itself is shown in the HTML question bar above the canvas (see updateHud).
// Here only the small wave and stage labels are drawn in the top corners.
function drawQuestion() {
  var endless = gameMode === MODE_ENDLESS;
  var review = gameMode === MODE_REVIEW;
  if (!currentStage && !endless && !review) {
    return;
  }
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(10);
  var isBossWave = stageWaves[waveState.index] && stageWaves[waveState.index].boss;
  var waveText = isBossWave ? 'BOSS BATTLE'
    : review ? 'DAILY REVIEW'
    : endless ? 'WAVE ' + (waveState.index + 1)
    : 'WAVE ' + (waveState.index + 1) + '/' + stageWaves.length;
  var stageText = endless ? 'KILLS ' + endlessKills : review ? reviewDoneCount() + ' / ' + reviewTotal : 'STAGE ' + currentStage.worldId + '-' + currentStage.number;
  ctx.textAlign = 'left';
  drawShadowText(waveText, 8, 11, isBossWave ? '#ff6b86' : '#b4bccb');
  ctx.textAlign = 'right';
  drawShadowText(stageText, viewWidth - 8, 11, '#b4bccb');

  if (review) { // one track that fills up with every kanji that is done
    ctx.fillStyle = 'rgba(180, 188, 203, 0.25)';
    ctx.fillRect(8, 19, viewWidth - 16, 2);
    ctx.fillStyle = '#66e0ff';
    ctx.fillRect(8, 19, (viewWidth - 16) * (reviewTotal > 0 ? reviewDoneCount() / reviewTotal : 0), 2);
  }
  // Campaign: a thin wave progress track under the labels (one segment per wave)
  if (!endless && !review && stageWaves.length > 0) {
    var segW = Math.min(26, (viewWidth * 0.3) / stageWaves.length);
    var startX = 8;
    for (var i = 0; i < stageWaves.length; i++) {
      ctx.fillStyle = i < waveState.index ? '#5dff8a' : i === waveState.index ? '#ffd21f' : 'rgba(180, 188, 203, 0.25)';
      ctx.fillRect(startX + i * (segW + 2), 19, segW, 2);
    }
  }
  ctx.textAlign = 'center';
}

// Wave announcement: a light band sweeps in with the wave number; a boss wave gets red hazard stripes
function drawWaveBanner() {
  if (waveState.phase !== 'intro' || !stageWaves[waveState.index]) {
    return;
  }
  var def = stageWaves[waveState.index];
  var elapsed = WAVE_INTRO_TIME - waveState.timer;
  var alpha = Math.max(0, Math.min(1, elapsed / 0.2, waveState.timer / 0.35));
  if (alpha <= 0) {
    return;
  }
  var centerX = viewWidth / 2;
  var centerY = viewHeight * 0.4;
  var slide = reduceMotion ? 0 : Math.pow(Math.max(0, 1 - elapsed / 0.3), 3) * viewWidth * 0.6;

  ctx.save();
  ctx.globalAlpha = alpha;
  if (def.boss) {
    // hazard stripes above and below the warning text
    var stripeH = 14;
    var offset = (totalTime * 60) % 28;
    for (var band = -1; band <= 1; band += 2) {
      var by = centerY + band * 44 - stripeH / 2;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, by, viewWidth, stripeH);
      ctx.clip();
      ctx.fillStyle = '#1a0006';
      ctx.fillRect(0, by, viewWidth, stripeH);
      ctx.fillStyle = '#ff2d55';
      for (var sx = -28 + offset * band; sx < viewWidth + 28; sx += 28) {
        ctx.beginPath();
        ctx.moveTo(sx, by + stripeH);
        ctx.lineTo(sx + 14, by);
        ctx.lineTo(sx + 24, by);
        ctx.lineTo(sx + 10, by + stripeH);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255, 30, 70, ' + (0.08 + 0.06 * Math.sin(totalTime * 10)) + ')';
    ctx.fillRect(0, 0, viewWidth, viewHeight);
  } else {
    var band2 = ctx.createLinearGradient(0, 0, viewWidth, 0);
    band2.addColorStop(0, 'rgba(255, 210, 31, 0)');
    band2.addColorStop(0.5, 'rgba(255, 210, 31, 0.14)');
    band2.addColorStop(1, 'rgba(255, 210, 31, 0)');
    ctx.fillStyle = band2;
    ctx.fillRect(0, centerY - 30, viewWidth, 76);
    ctx.fillStyle = 'rgba(255, 210, 31, 0.6)';
    ctx.fillRect(centerX - 70 + slide, centerY - 30, 140, 1);
    ctx.fillRect(centerX - 70 - slide, centerY + 46, 140, 1);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  var title = def.boss ? 'WARNING' : gameMode === MODE_REVIEW ? 'REVIEW' : 'WAVE ' + (waveState.index + 1);
  ctx.font = monoFont(def.boss ? 38 : 34);
  drawShadowText(title, centerX - slide, centerY, def.boss ? (Math.floor(totalTime * 6) % 2 ? '#ff4d6d' : '#ffffff') : '#ffd21f', 3);
  ctx.font = monoFont(15);
  drawShadowText(def.boss ? currentBossType().name + ' APPROACHING' : gameMode === MODE_REVIEW ? reviewTotal + ' KANJI TO RECALL' : def.name.toUpperCase(), centerX + slide, centerY + 30, '#ffffff');

  if (waveState.index === 0 && (currentStage || gameMode === MODE_ENDLESS)) {
    ctx.font = monoFont(12);
    drawShadowText(gameMode === MODE_ENDLESS ? 'ENDLESS MODE - SHOOT THE BONUS KANJI'
      : 'STAGE ' + currentStage.worldId + '-' + currentStage.number + '  ' + currentStage.name.toUpperCase(), centerX, centerY + 60, '#6fb7ff');
  }
  ctx.restore();
}

function drawToast() {
  if (toast.time <= 0) {
    return;
  }
  ctx.globalAlpha = Math.min(toast.time / 0.4, 1);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  var lines = toast.lines || [];
  var shown = Math.min(lines.length, 3);
  var boxH = 30 + shown * 16;
  var boxW = Math.min(viewWidth - 12, 360);
  // a soft dark band keeps the message readable over the nebula
  ctx.fillStyle = 'rgba(5, 5, 12, 0.55)';
  ctx.fillRect(Math.round((viewWidth - boxW) / 2), 36, boxW, boxH);
  ctx.fillStyle = toast.color;
  ctx.fillRect(Math.round((viewWidth - boxW) / 2), 36, boxW, 1);
  ctx.font = 'bold 17px ' + KANJI_FONT;
  drawShadowText(toast.text, viewWidth / 2, 51, toast.color, 1, viewWidth - 20);
  // Optional smaller lines (reading, meaning, short explanation) after a challenge question
  var lineY = 51;
  for (var i = 0; i < shown; i++) {
    lineY += i === 0 ? 19 : 15;
    ctx.font = (i === 0 ? 'bold 13px ' : 'bold 12px ') + KANJI_FONT;
    drawShadowText(lines[i], viewWidth / 2, lineY, i === 0 ? '#ffffff' : '#b4bccb', 1, viewWidth - 20);
  }
  ctx.globalAlpha = 1;
}

// While the finger is down but the ship is not shooting: a small bar above the ship fills up while
// the finger rests (AIM_DELAY), and a short hint is shown at the bottom
function drawFirePaused() {
  if (currentState !== STATE_PLAYING || !player.isDragging || player.fireHeld) {
    return;
  }
  var barWidth = SHIP_WIDTH + 8;
  var barLeft = Math.round(player.x - barWidth / 2);
  var barTop = Math.round(player.y - SHIP_HEIGHT / 2 - 12);
  ctx.fillStyle = 'rgba(143, 153, 168, 0.35)';
  ctx.fillRect(barLeft, barTop, barWidth, 3);
  ctx.fillStyle = '#ffd21f';
  ctx.fillRect(barLeft, barTop, Math.round(barWidth * Math.min(player.aimTimer / AIM_DELAY, 1)), 3);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(10);
  drawShadowText('HOLD STILL TO FIRE', viewWidth / 2, viewHeight - 10, '#8f99a8');
}

// ---------- Drawing: bottom status (bombs left, weapon right, shield / slow above) ----------
function drawBombIcon(x, y, filled) {
  ctx.fillStyle = filled ? '#ff6b86' : 'rgba(143, 153, 168, 0.35)';
  ctx.beginPath();
  ctx.arc(x, y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 2, y - 8, 2, 4);
  if (filled) {
    ctx.fillStyle = '#ffd21f';
    ctx.fillRect(x + 3, y - 10, 2, 2);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 3, y - 3, 2, 2);
  }
}

function drawStatusHud() {
  if (currentState === STATE_GAME_OVER || currentState === STATE_STAGE_COMPLETE) {
    return;
  }
  var baseY = viewHeight - 24;
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(9);

  // Bombs: one icon per slot
  ctx.textAlign = 'left';
  for (var b = 0; b < MAX_BOMBS; b++) {
    drawBombIcon(14 + b * 15, baseY, b < bombs);
  }
  drawShadowText(bombs > 0 ? 'BOMB: 2x TAP' : 'BOMB', 8, baseY + 14, bombs > 0 ? '#ff9db0' : '#6c6c84');

  // Weapon: five pips (gold = combo levels, orange = P capsules)
  var level = weaponLevel();
  var comboLevels = level - Math.min(powerLevel, level - 1);
  var pipW = 7;
  var right = viewWidth - 8;
  for (var p = 0; p < MAX_WEAPON_LEVEL; p++) {
    var px = right - (MAX_WEAPON_LEVEL - p) * (pipW + 3) + 3;
    var on = p < level;
    ctx.fillStyle = !on ? 'rgba(143, 153, 168, 0.3)' : p < comboLevels ? '#ffd21f' : '#ff9a3c';
    ctx.fillRect(px, baseY - 4 - p, pipW, 8 + p);
  }
  ctx.textAlign = 'right';
  drawShadowText(WEAPON_NAMES[level] || '', right, baseY + 14, WEAPON_COLORS[level] || '#ffd21f');

  // Shield / slow timers above the weapon
  var y = baseY - 22;
  if (slowTimer > 0) {
    ctx.fillStyle = 'rgba(197, 139, 255, 0.3)';
    ctx.fillRect(right - 60, y - 3, 60, 6);
    ctx.fillStyle = '#c58bff';
    ctx.fillRect(right - 60, y - 3, Math.round(60 * slowTimer / SLOW_DURATION), 6);
    ctx.font = monoFont(9);
    drawShadowText('SLOW', right - 64, y, '#c58bff');
    y -= 13;
  }
  if (shieldActive) {
    drawShadowText('SHIELD READY', right, y, '#66e0ff');
    y -= 13;
  }
  if (shieldBuffer > 0 && combatStats.shieldCapacity > 0) {
    ctx.fillStyle = 'rgba(102, 224, 255, 0.25)';
    ctx.fillRect(right - 60, y - 2, 60, 4);
    ctx.fillStyle = '#66e0ff';
    ctx.fillRect(right - 60, y - 2, Math.round(60 * shieldBuffer / combatStats.shieldCapacity), 4);
    ctx.font = monoFont(9);
    drawShadowText('HULL', right - 64, y, '#66e0ff');
  }
}

// ---------- Drawing: the boss ----------
function drawBoss() {
  if (!boss) {
    return;
  }
  var colors = boss.flash > 0 ? BOSS_FLASH_COLORS : bossPalette();
  var left = Math.round(boss.x - BOSS_W / 2);
  var top = Math.round(boss.y);
  var coreY = top + 6.5 * BOSS_PIXEL;
  var palette = bossPalette();

  // Engines on top and a pulsing core glow (additive light)
  ctx.globalCompositeOperation = 'lighter';
  var pulse = 0.55 + 0.25 * Math.sin(totalTime * (4 + boss.phase * 2));
  var glowR = 34 + boss.phase * 6;
  var glow = ctx.createRadialGradient(boss.x, coreY, 0, boss.x, coreY, glowR);
  glow.addColorStop(0, hexToRgba(palette.C, 0.7 * pulse));
  glow.addColorStop(1, hexToRgba(palette.C, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(boss.x - glowR, coreY - glowR, glowR * 2, glowR * 2);
  var fl = 5 + Math.floor(totalTime * 20) % 3 * 2;
  ctx.fillStyle = hexToRgba(palette.L, 0.8);
  ctx.fillRect(boss.x - 3 * BOSS_PIXEL, top - fl, BOSS_PIXEL, fl);
  ctx.fillRect(boss.x + 2 * BOSS_PIXEL, top - fl, BOSS_PIXEL, fl);
  ctx.globalCompositeOperation = 'source-over';

  if (boss.alpha < 1) {
    ctx.globalAlpha = Math.max(0, boss.alpha);
  }
  if (boss.state === 'dying' && Math.floor(totalTime * 24) % 2 === 0) {
    drawSprite(boss.type.pixels, BOSS_FLASH_COLORS, left, top, BOSS_PIXEL);
  } else {
    drawSprite(boss.type.pixels, colors, left, top, BOSS_PIXEL);
  }
  ctx.globalAlpha = 1;

  // Phase change: a bright pulse around the hull
  if (boss.phasePause > 0) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = hexToRgba(palette.R, boss.phasePause / BOSS_PHASE_PAUSE);
    ctx.lineWidth = 3;
    ctx.strokeRect(left - 6, top - 6, BOSS_W + 12, BOSS_H + 12);
    ctx.globalCompositeOperation = 'source-over';
  }

  drawBossArmor(top);
  drawBossLaser();
}

// Closed core: a plated arc under the hull. Open core: a bright ring that shrinks while the time runs out.
function drawBossArmor(top) {
  if (boss.state !== 'fight' || boss.alpha < 0.5) {
    return;
  }
  var cy = top + BOSS_H * 0.45;
  var r = BOSS_W * 0.56;
  if (boss.core > 0) {
    var left = boss.core / BOSS_CORE_TIME;
    ctx.beginPath();
    ctx.arc(boss.x, top + 6.5 * BOSS_PIXEL, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * left);
    ctx.strokeStyle = '#0b0b10'; // dark edge, so the ring reads on a white hull too
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = '#ffd21f';
    ctx.lineWidth = 4;
    ctx.stroke();
    return;
  }
  ctx.strokeStyle = 'rgba(174, 182, 198, ' + (boss.flash > 0 ? 0.95 : 0.5) + ')';
  ctx.lineWidth = 3;
  for (var i = 0; i < 5; i++) {
    var from = Math.PI * (0.16 + i * 0.14);
    ctx.beginPath();
    ctx.arc(boss.x, cy, r, from, from + Math.PI * 0.11);
    ctx.stroke();
  }
}

// Lasers: a blinking warning line first, then a burning beam from a wing cannon
function drawBossLaser() {
  if (!boss) {
    return;
  }
  for (var i = 0; i < boss.lasers.length; i++) {
    drawOneLaser(boss.lasers[i]);
  }
  for (var k = 0; k < boss.strikes.length; k++) {
    drawStrike(boss.strikes[k]);
  }
}

function drawOneLaser(laser) {
  var startY = boss.y + BOSS_H - BOSS_PIXEL;
  var x = laser.x;
  var rgb = '255, 45, 85';
  if (laser.state === 'warn') {
    var t = 1 - laser.timer / BOSS_LASER_WARN;
    var on = Math.floor(totalTime * (8 + t * 16)) % 2 === 0;
    ctx.fillStyle = 'rgba(' + rgb + ', ' + (on ? 0.85 : 0.3) + ')';
    ctx.fillRect(Math.round(x) - 1, startY, 2, viewHeight - startY);
    ctx.fillStyle = 'rgba(' + rgb + ', 0.12)';
    ctx.fillRect(Math.round(x - BOSS_LASER_WIDTH / 2), startY, BOSS_LASER_WIDTH, viewHeight - startY);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(255, 120, 150, ' + (0.4 + t * 0.6) + ')';
    ctx.beginPath();
    ctx.arc(x, startY, 3 + t * 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  } else {
    var w = BOSS_LASER_WIDTH * (0.85 + Math.random() * 0.3);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = 'rgba(' + rgb + ', 0.45)';
    ctx.fillRect(x - w, startY, w * 2, viewHeight - startY);
    ctx.fillStyle = 'rgba(255, 120, 150, 0.9)';
    ctx.fillRect(x - w / 2, startY, w, viewHeight - startY);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - w / 5, startY, w / 2.5, viewHeight - startY);
    ctx.globalCompositeOperation = 'source-over';
  }
}

// Lightning strike: a yellow column with a pulsing target mark on the floor, then a jagged bolt from the top
function drawStrike(s) {
  var half = BOSS_STRIKE_WIDTH / 2;
  if (s.state === 'warn') {
    var t = 1 - s.timer / BOSS_STRIKE_WARN;
    var on = Math.floor(totalTime * (8 + t * 18)) % 2 === 0;
    ctx.fillStyle = 'rgba(255, 225, 77, ' + (0.06 + t * 0.12) + ')';
    ctx.fillRect(Math.round(s.x - half), 0, BOSS_STRIKE_WIDTH, viewHeight);
    ctx.strokeStyle = 'rgba(255, 225, 77, ' + (on ? 0.9 : 0.4) + ')';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(s.x - half, 0); ctx.lineTo(s.x - half, viewHeight);
    ctx.moveTo(s.x + half, 0); ctx.lineTo(s.x + half, viewHeight);
    ctx.stroke();
    ctx.setLineDash([]);
    // closing target mark near the ship's row
    var markY = player.y + 14;
    var r = half + 14 * (1 - t);
    ctx.beginPath();
    ctx.moveTo(s.x - r, markY); ctx.lineTo(s.x, markY - 6); ctx.lineTo(s.x + r, markY);
    ctx.stroke();
    return;
  }
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = 'rgba(255, 225, 77, 0.25)';
  ctx.fillRect(s.x - half, 0, BOSS_STRIKE_WIDTH, viewHeight);
  ctx.beginPath();
  var x = s.x;
  ctx.moveTo(x, 0);
  for (var y = 24; y < viewHeight; y += 24) {
    x = s.x + (Math.random() - 0.5) * half * 1.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(s.x, viewHeight);
  ctx.strokeStyle = 'rgba(255, 225, 77, 0.6)';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = '#fff6c0';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
}

// Boss life bar under the wave labels: name, phase marks, and a white "damage trail" that drains after a hit
function drawBossBar() {
  if (!boss) {
    return;
  }
  var left = 10;
  var width = viewWidth - 20;
  var top = 27;
  var height = 7;
  var appear = boss.state === 'enter' ? Math.max(0, Math.min(1, (boss.y + BOSS_H) / (BOSS_REST_Y + BOSS_H))) : 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 11px ' + KANJI_FONT;
  drawShadowText(boss.type.glyph + ' ' + boss.type.name, viewWidth / 2, 11, '#ff9db0');
  ctx.fillStyle = 'rgba(11, 11, 16, 0.9)';
  ctx.fillRect(left - 2, top - 2, width + 4, height + 4);
  var ratio = Math.max(0, boss.hp / boss.maxHp) * appear;
  var lag = Math.max(ratio, Math.max(0, boss.hpLag / boss.maxHp) * appear);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(left, top, Math.round(width * lag), height);
  ctx.fillStyle = bossPalette().R;
  ctx.fillRect(left, top, Math.round(width * ratio), height);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(left, top, Math.round(width * ratio), 2);
  // phase marks at 1/3 and 2/3
  ctx.fillStyle = '#0b0b10';
  ctx.fillRect(left + Math.round(width / 3), top, 2, height);
  ctx.fillRect(left + Math.round(width * 2 / 3), top, 2, height);
}

// ---------- Drawing: overlays ----------
// Red edges when hurt (and a slow pulse while HP is low), instead of tinting the whole battlefield
var vignetteGradient = null;
var vignetteKey = '';
function drawHurtVignette() {
  var low = currentState === STATE_PLAYING && hp > 0 && hp <= combatStats.maxHp * 0.3;
  var strength = Math.min(damageFlash * 2.2, 0.75);
  if (low) {
    strength = Math.max(strength, 0.22 + 0.16 * Math.sin(totalTime * 5));
  }
  if (strength <= 0.01) {
    return;
  }
  var key = viewWidth + 'x' + viewHeight;
  if (key !== vignetteKey) {
    var r = Math.max(viewWidth, viewHeight) * 0.75;
    vignetteGradient = ctx.createRadialGradient(viewWidth / 2, viewHeight / 2, r * 0.35, viewWidth / 2, viewHeight / 2, r);
    vignetteGradient.addColorStop(0, 'rgba(255, 30, 70, 0)');
    vignetteGradient.addColorStop(1, 'rgba(255, 30, 70, 1)');
    vignetteKey = key;
  }
  ctx.globalAlpha = strength;
  ctx.fillStyle = vignetteGradient;
  ctx.fillRect(0, 0, viewWidth, viewHeight);
  ctx.globalAlpha = 1;
}

function drawDim(alpha) {
  ctx.fillStyle = 'rgba(3, 3, 8, ' + alpha + ')';
  ctx.fillRect(-24, -24, viewWidth + 48, viewHeight + 48);
}

function drawOverlayText(title, subtitle, color) {
  drawDim(0.6);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(32);
  drawShadowText(title, viewWidth / 2, viewHeight / 2 - 20, color, 3);
  if (subtitle) {
    ctx.font = monoFont(14);
    drawShadowText(subtitle, viewWidth / 2, viewHeight / 2 + 16, '#ffffff');
  }
}

// A five-point star (results celebration)
function starPath(cx, cy, outer, inner) {
  ctx.beginPath();
  for (var i = 0; i < 10; i++) {
    var r = i % 2 === 0 ? outer : inner;
    var a = -Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) {
      ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    } else {
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
  }
  ctx.closePath();
}

var STAR_REVEAL_AT = [0.45, 0.8, 1.15]; // seconds after the stage clear when each star appears

function drawStageClear() {
  var t = overlayTime;
  drawDim(Math.min(0.62, t * 1.4));
  var cx = viewWidth / 2;
  var cy = viewHeight * 0.4;
  var pop = Math.min(1, t / 0.25);
  ctx.save();
  ctx.translate(cx, cy - 46);
  ctx.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
  ctx.globalAlpha = pop;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(32);
  drawShadowText(stageResult && stageResult.review ? 'REVIEW DONE' : stageResult && stageResult.boss ? 'BOSS DEFEATED' : 'STAGE CLEAR', 0, 0, '#5dff8a', 3);
  ctx.restore();
  ctx.globalAlpha = 1;

  var earned = stageResult ? stageResult.stars : 0;
  for (var i = 0; i < 3; i++) {
    var sx = cx + (i - 1) * 54;
    var appear = t - STAR_REVEAL_AT[i];
    starPath(sx, cy + 10, 20, 9);
    ctx.fillStyle = 'rgba(40, 40, 60, 0.9)';
    ctx.fill();
    if (i < earned && appear > 0) {
      var s = appear < 0.18 ? 1.6 - appear / 0.18 * 0.6 : 1;
      starPath(sx, cy + 10, 20 * s, 9 * s);
      ctx.fillStyle = '#ffd21f';
      ctx.fill();
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(14);
  if (t > 1.4) {
    drawShadowText('SCORE ' + score, cx, cy + 56, '#ffffff');
    if (stageResult) {
      drawShadowText('ACCURACY ' + stageResult.accuracy + '%   MAX COMBO x' + stageResult.maxCombo, cx, cy + 78, '#b4bccb');
    }
  }
}

function drawGameOver() {
  var t = overlayTime;
  drawDim(Math.min(0.68, t * 1.2));
  var cx = viewWidth / 2;
  var cy = viewHeight * 0.42;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(36);
  // a short glitch: red and blue copies jitter apart for the first moment
  var glitch = reduceMotion ? 0 : Math.max(0, 0.6 - t) * 10;
  if (glitch > 0) {
    ctx.fillStyle = 'rgba(102, 224, 255, 0.7)';
    ctx.fillText('GAME OVER', cx - glitch, cy);
    ctx.fillStyle = 'rgba(255, 45, 85, 0.7)';
    ctx.fillText('GAME OVER', cx + glitch, cy + 1);
  }
  drawShadowText('GAME OVER', cx, cy, '#ff6b86', 3);

  var shownBest = gameMode === MODE_ENDLESS ? endlessBest : bestScore;
  ctx.font = monoFont(14);
  drawShadowText('SCORE ' + score + '   BEST ' + shownBest, cx, cy + 38, '#ffffff');
  var y = cy + 60;
  if (gameMode === MODE_ENDLESS) {
    drawShadowText('WAVE ' + (waveState.index + 1) + '   KILLS ' + endlessKills + '   COMBO x' + runStats.maxCombo, cx, y, '#b4bccb');
    y += 22;
  } else {
    drawShadowText('CORRECT ' + runStats.correct + '   MAX COMBO x' + runStats.maxCombo, cx, y, '#b4bccb');
    y += 22;
  }
  if (runCredits > 0) {
    drawShadowText('+' + runCredits + ' CREDITS', cx, y, '#66e0ff');
    y += 22;
  }
  if (newBest) {
    drawShadowText('NEW BEST SCORE!', cx, y, '#ffd21f');
    y += 22;
  }
  if (t > 0.7 && Math.floor(t * 2.5) % 2 === 0) {
    ctx.font = monoFont(15);
    drawShadowText('TAP TO PLAY AGAIN', cx, y + 16, '#6fb7ff');
  }
}

// ---------- One frame ----------
function render() {
  ctx.save();
  if (shakeTime > 0 && !reduceMotion) {
    var shakeNow = shakeMag * (shakeTime / shakeTotal); // the shake fades out
    ctx.translate((Math.random() * 2 - 1) * shakeNow, (Math.random() * 2 - 1) * shakeNow);
  }
  drawBackdrop();

  // The toast is drawn first (behind ships and boss), so it can never cover a kanji the player has to read
  drawToast();
  drawBoss();

  drawPlayerBullets();

  // Enemies (+ lock-on brackets on the ship the cannons are lined up with)
  for (var e = 0; e < enemies.length; e++) {
    drawEnemy(enemies[e]);
  }
  aimEnemy = currentState === STATE_PLAYING ? findAimEnemy() : null;
  if (aimEnemy) {
    drawLockOn(aimEnemy);
  }

  drawEnemyBullets();
  drawPowerups();

  if (currentState !== STATE_GAME_OVER) {
    drawDashGhosts();
    drawShip();
    drawShield();
    drawDashCooldown();
  }

  drawParticles();
  drawKanjiPops();
  drawFloaters();
  drawHurtVignette();

  // White flash of a bomb
  if (bombFlash > 0) {
    ctx.fillStyle = 'rgba(255, 255, 255, ' + Math.min(bombFlash / 0.4, 1) * 0.6 + ')';
    ctx.fillRect(-24, -24, viewWidth + 48, viewHeight + 48);
  }
  drawScreenTint();

  drawQuestion();
  drawBossBar();
  drawWaveBanner();
  drawBanner();
  drawStatusHud();
  drawFirePaused();

  if (currentState === STATE_PAUSED) {
    drawOverlayText('PAUSED', 'PRESS RESUME TO CONTINUE', '#ffd21f');
  } else if (currentState === STATE_STAGE_COMPLETE) {
    drawStageClear();
  } else if (currentState === STATE_GAME_OVER) {
    drawGameOver();
  }
  ctx.restore();
}

// Floating "+points" texts
function drawFloaters() {
  if (floaters.length === 0) {
    return;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = monoFont(14);
  for (var i = 0; i < floaters.length; i++) {
    var f = floaters[i];
    var x = Math.max(24, Math.min(viewWidth - 24, f.x));
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life / 0.35));
    drawShadowText(f.text, x, f.y, f.color);
  }
  ctx.globalAlpha = 1;
}
