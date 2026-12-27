'use strict';
/* js/endless.js - ENDLESS mode: the waves never stop and every ship can be shot down.
   Load after arcade.js. Numbers (damage, speeds, heal) live in config.js (see "Endless mode").

   How it differs from the campaign:
   - Every ship may be shot down: an ordinary ship gives a few points.
   - The ship that carries the kanji of the question bar is the BONUS target. Only BONUS kanji build the combo, and the
     combo is what gives the big points, the stronger weapon and the healing (v0.18.0: knowing kanji wins the run).
   - Shooting a wrong ship while the BONUS kanji is on screen costs a little HP and combo (ENDLESS_WRONG_DAMAGE,
     ENDLESS_CHAIN_BREAK), unless that ship was in the way or already low on the screen.
   - A BONUS kanji that reaches the bottom costs HP (ENDLESS_ESCAPE_DAMAGE). Other ships may pass.
   - The difficulty grows with every wave; every ENDLESS_BOSS_EVERY-th wave is a boss wave.
   - The score has its own best score (kanjiStrikerEndlessBest). No stars, no XP, no stage unlocks. */

// Kanji of every stage the player has unlocked (the review kanji too). If that is too few, all kanji are used.
function buildEndlessPools() {
  var chars = [];
  for (var i = 0; i < CAMPAIGN_ORDER.length; i++) {
    var stage = CAMPAIGN_STAGES[CAMPAIGN_ORDER[i]];
    if (stage.ready && isStageUnlocked(stage.id)) {
      chars = chars.concat(stage.kanji, stage.review);
    }
  }
  var items = kanjiItemsFor(chars);
  if (items.length < 4) {
    items = KANJI_LIST.slice();
  }
  return { targets: items, decoys: items };
}

// Picks one of the options with a random roll
function endlessPick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

// The wave with this number (0 = the first wave). Gentle at the start, harder every wave.
function buildEndlessWave(index) {
  var n = index;
  var speedValue = Math.min(ENDLESS_SPEED_MAX, ENDLESS_SPEED_START + n * ENDLESS_SPEED_STEP);
  var gap = Math.max(0.9, 2.0 - n * 0.06);
  var fire = n >= 2 ? Math.min(0.5, 0.08 * (n - 1)) : 0;
  var paths = [];
  if (n >= 2) {
    paths.push('zigzag');
  }
  if (n >= 4) {
    paths.push('side');
  }
  if (n >= 6) {
    paths.push('circle');
  }
  var pathChance = n >= 2 ? Math.min(0.5, 0.15 + 0.04 * n) : 0;

  // Every ENDLESS_BOSS_EVERY-th wave: the boss comes, ships keep coming until the boss is defeated
  if ((n + 1) % ENDLESS_BOSS_EVERY === 0) {
    var boss = buildBossWave({
      speed: Math.min(1.5, 1 + n * 0.03),
      gap: Math.max(0.7, 1 - n * 0.02),
      sway: 1,
      paths: paths,
      pathChance: pathChance
    }, Math.min(0.6, 0.2 + n * 0.03));
    return boss;
  }

  var specials = [];
  if (n >= 1) {
    specials.push('fast');
  }
  if (n >= 2) {
    specials.push('big');
  }
  if (n >= 4) {
    specials.push('split');
  }
  var specialChance = Math.min(0.4, 0.08 * n);
  var shapes = [
    { count: 1, shape: 'single' },
    { count: 2, shape: 'row' },
    { count: 3, shape: 'v' },
    { count: 3, shape: 'row' }
  ];
  var groupTotal = Math.min(14, 5 + Math.floor(n / 2));
  var groups = [];
  for (var g = 0; g < groupTotal; g++) {
    if (specials.length > 0 && Math.random() < specialChance) {
      groups.push({ count: 1, shape: 'single', kind: endlessPick(specials) });
    } else {
      groups.push(endlessPick(shapes));
    }
  }
  return {
    name: ENDLESS_WAVE_NAMES[n % ENDLESS_WAVE_NAMES.length],
    speed: speedValue,
    groupGap: Math.round(gap * 100) / 100,
    sway: n >= 1 ? { chance: 1, amplitude: Math.min(34, 12 + n * 4), period: 2.6 } : null,
    fire: fire,
    paths: paths,
    pathChance: pathChance,
    groups: groups
  };
}

// Starts a new endless run. Returns true when it started.
function startEndless() {
  var pools = buildEndlessPools();
  gameMode = MODE_ENDLESS;
  currentStageId = null;
  currentStage = null;
  questionPool = pools.targets;
  reviewPool = []; // endless already asks from every unlocked kanji
  decoyPool = pools.decoys;
  stageWaves = [buildEndlessWave(0)];
  beginRun();
  return true;
}

// A ship that is NOT the bonus kanji was shot down: a few points, sometimes a capsule, never combo.
// inTheWay = it covered the bonus ship, so clearing it was right. freshShot = fired at the current question (a bullet
// that was already in the air when the question changed is never punished).
function endlessKill(enemy, inTheWay, freshShot) {
  endlessKills += 1;
  if (freshShot && !inTheWay && enemy.kind !== 'mini' && enemy.y < viewHeight * ENDLESS_DEFENCE_Y && readableTargetOnScreen()) {
    endlessWrong(enemy);
    return;
  }
  var kindScore = (ENEMY_KINDS[enemy.kind] || ENEMY_KINDS.normal).score;
  var points = Math.round(ENDLESS_KILL_POINTS * kindScore);
  score += points;
  addFloater(enemy.x, enemy.y, '+' + points, '#ffb347');
  if (endlessKills % ENDLESS_POWERUP_EVERY === 0) {
    dropPowerup(enemy.x, enemy.y);
  }
  playTone(440, 0.05, 'square', 0.03);
  updateHud();
}

// HP cost of a mistake in the current wave (it grows with the wave number)
function endlessDamage(base) {
  return Math.round(base * (1 + ENDLESS_DAMAGE_GROWTH * waveState.index));
}

// A wrong ship was shot although the BONUS kanji was there to choose: a small loss, and the right ship is marked
function endlessWrong(enemy) {
  var chain = Math.max(0, combo - ENDLESS_CHAIN_BREAK);
  runStats.wrong += 1;
  recordMiss(question.kanji);
  noteRunKanji(question.kanji, false);
  srsRecordAnswer(false);
  srsQueueRetry(question.kanji);
  srsNoteConfusion(question.kanji, enemy.data.kanji);
  missedSerial = questionSerial;
  critLock = CRIT_FOCUS_ANSWERS;
  revealTargets();
  addKanjiPop(enemy.data.kanji, enemy.data.meaning, enemy.x, enemy.y + enemy.h / 2, '#ff6b86');
  loseHp(endlessDamage(ENDLESS_WRONG_DAMAGE), true, true);
  if (currentState !== STATE_GAME_OVER) {
    combo = chain; // only a part of the chain is lost
    playWrongSound();
    updateHud();
  }
}

// The bonus ship can already be read (so the player had a choice)
function readableTargetOnScreen() {
  for (var i = 0; i < enemies.length; i++) {
    if (isActiveTarget(enemies[i]) && enemies[i].y > KANJI_VISIBLE_Y) {
      return true;
    }
  }
  return false;
}
