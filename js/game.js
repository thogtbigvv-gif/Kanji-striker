'use strict';
/* js/game.js - game control (start / pause / menu), the per-frame gameplay update and the game loop.
   Load after arcade.js. */

// ---------- Game control ----------
var runStartLevel = 1; // player level when the run started
// Pause button text and its screen-reader label
function setPauseButton(paused) {
  pauseButton.textContent = paused ? 'RESUME' : 'PAUSE';
  pauseButton.setAttribute('aria-label', paused ? 'Resume game' : 'Pause game');
}

// Starts one stage. Returns false (and changes nothing) when the stage cannot be played.
function startStage(stageId) {
  if (getStageStartProblem(stageId) !== '') {
    return false;
  }
  var stage = CAMPAIGN_STAGES[stageId];
  var pools = buildStagePools(stage);
  gameMode = MODE_CAMPAIGN;
  currentStageId = stageId;
  currentStage = stage;
  questionPool = pools.targets;
  reviewPool = buildReviewPool(stage); // kanji of earlier stages that need review (see srs.js)
  decoyPool = pools.decoys.slice();
  for (var r = 0; r < reviewPool.length; r++) {
    if (decoyPool.indexOf(reviewPool[r]) === -1) {
      decoyPool.push(reviewPool[r]); // review kanji may also fly as decoys / appear in challenges
    }
  }
  stageWaves = getWavesForStage(stage);
  beginRun();
  return true;
}

// Empties the play field: ships, shots, capsules, effects, boss and every power-up / dash state
function resetBattlefield() {
  enemies = [];
  bullets = [];
  particles = [];
  powerups = [];
  floaters = [];
  shakeTime = 0;
  enemyBullets = [];
  boss = null;
  shieldActive = false;
  slowTimer = 0;
  powerLevel = 0;
  bombs = combatStats.startBombs;
  shieldBuffer = combatStats.shieldCapacity;
  bombFlash = 0;
  tapStart = null;
  lastTapAt = 0;
  dashTimer = 0;
  dashInvuln = 0;
  dashCooldown = 0;
  dashDir = 0;
  dashGhosts = [];
  flickTrail = [];
  clearFx();
  aimEnemy = null;
  overlayTime = 0;
}

// Remembers how many times every kanji was answered correctly before this run (to find the NEW kanji afterwards)
function recordPriorHits() {
  priorHits = {};
  for (var k = 0; k < KANJI_LIST.length; k++) {
    var saved = progress[KANJI_LIST[k].kanji];
    priorHits[KANJI_LIST[k].kanji] = saved && typeof saved.hits === 'number' ? saved.hits : 0;
  }
}

// Everything a new run needs, for a campaign stage and for the endless mode alike.
// The caller sets gameMode, currentStageId / currentStage, questionPool, decoyPool and stageWaves first.
function beginRun() {
  stageCompleteFired = false;
  stageResult = null;
  srsResetRun();
  resetAdaptive();
  creditsAwarded = false;
  runCredits = 0;
  swayClock = 0;
  lastLaneStart = -1;
  targetLost = false;
  rescueTimer = -1;

  combatStats = getCombatStats(); // the run's combat numbers are fixed here (see progression.js)
  runStartLevel = getPlayerLevel(); // the results screen shows a LEVEL UP when this changes
  hp = combatStats.maxHp;
  score = 0;
  combo = 0;
  updateHud();
  getAudio();

  resetBattlefield();
  runStats = newRunStats();
  critLock = 0;
  wrongSerial = -1;
  medalsRunStart();
  musicPlay('battle');
  musicSetIntensity(0);
  runKanji = {};
  recordPriorHits();
  if (resultsTimer !== null) {
    clearTimeout(resultsTimer);
    resultsTimer = null;
  }
  waveHpLost = false;
  perfectWaves = 0;
  bonusScore = 0;
  fireTimer = 0;
  damageFlash = 0;
  toast.time = 0;
  newBest = false;
  totalTime = 0;
  answered = 0;
  endlessKills = 0;
  questionLabel.textContent = gameMode === MODE_ENDLESS ? 'BONUS KANJI FOR' : 'SHOOT THE KANJI FOR';
  resetChallengeState();
  pickQuestion();
  resetQuitButton();
  updateHud();

  currentState = STATE_PLAYING;
  setPauseButton(false);

  showGame();
  viewWidth = 0;
  resizeCanvas();

  player.isDragging = false;
  player.pointerId = null;
  player.bank = 0;
  player.prevX = player.x;
  setBackdropTheme(pickBackdropTheme());
  backdropWarp(1);
  beginWave(0);
  startLoop();
}

// Plays the stage the campaign says is next. Returns false when nothing could be started.
function startGame() {
  var stageId = debugStageId || getContinueStageId();
  if (!stageId || !startStage(stageId)) {
    showStageNotReady();
    return false;
  }
  return true;
}

// Tap after GAME OVER: try the same stage (or a new endless run) again
function restartCurrentStage() {
  if (gameMode === MODE_ENDLESS) {
    startEndless();
    return;
  }
  if (gameMode === MODE_REVIEW) {
    if (!startReview()) {
      backToMenu();
    }
    return;
  }
  if (!currentStageId || !startStage(currentStageId)) {
    backToMenu();
  }
}

// Leaves the stage that is being played (or its results) without opening a screen yet
function leaveStage() {
  if (resultsTimer !== null) {
    clearTimeout(resultsTimer);
    resultsTimer = null;
  }
  if (currentState === STATE_PLAYING || currentState === STATE_PAUSED || currentState === STATE_STAGE_COMPLETE) {
    commitBestScore();
  }
  currentState = STATE_MENU;
  keysDown = {};
  keyFireHeld = false;
  stopLoop();
}

function backToMenu() {
  resetQuitButton();
  leaveStage();
  showMenu();
}

function goToGalaxyMap() {
  resetQuitButton();
  leaveStage();
  showGalaxyMap();
}

function pauseGame() {
  if (currentState !== STATE_PLAYING) {
    return;
  }
  currentState = STATE_PAUSED;
  musicDuck(true);
  resetDrag();
  keysDown = {};
  keyFireHeld = false;
  setPauseButton(true);
}

function resumeGame() {
  if (currentState !== STATE_PAUSED) {
    return;
  }
  currentState = STATE_PLAYING;
  musicDuck(false);
  setPauseButton(false);
}

function togglePause() {
  if (currentState === STATE_PLAYING) {
    pauseGame();
  } else if (currentState === STATE_PAUSED) {
    resumeGame();
  }
}

// ---------- Gameplay helpers ----------
// Removes everything that was marked dead during this frame
function sweepDead() {
  var n = 0;
  var k;
  for (k = 0; k < enemies.length; k++) {
    if (!enemies[k].dead) {
      enemies[n++] = enemies[k];
    }
  }
  enemies.length = n;
  n = 0;
  for (k = 0; k < bullets.length; k++) {
    if (!bullets[k].dead) {
      bullets[n++] = bullets[k];
    }
  }
  bullets.length = n;
}

function hitsPlayer(enemy) {
  if (dashInvuln > 0) {
    return false; // the ship is a ghost while it dashes
  }
  return (
    Math.abs(enemy.x - player.x) < (enemy.w + SHIP_HIT_W) / 2 &&
    enemy.y + enemy.h > player.y - SHIP_HIT_H / 2 &&
    enemy.y < player.y + SHIP_HIT_H / 2
  );
}

// Aim lock: counts how long the finger has rested. Shooting is allowed only after AIM_DELAY.
// (Moving the finger resets aimTimer in the pointermove handler.)
function updateFireControl(dt) {
  if (!player.isDragging) {
    player.fireHeld = false;
    player.aimTimer = 0;
    return;
  }
  player.aimTimer = Math.min(player.aimTimer + dt, AIM_DELAY);
  player.fireHeld = player.aimTimer >= AIM_DELAY;
}

// Number of bullets per shot (1-5): 1 / 2 / 3 from the current combo, plus the levels from P capsules
function weaponLevel() {
  var base = combo >= TRIPLE_SHOT_COMBO ? 3 : combo >= DOUBLE_SHOT_COMBO ? 2 : 1;
  return Math.min(MAX_WEAPON_LEVEL, base + powerLevel);
}

// Keeps ships in order: a ship cannot fly into the ship in front of it. It waits (or slows down to the speed
// of the ship in front) until there is SEP_GAP free space. Returns the new y of the ship.
function separatedY(enemy, index, wantedY) {
  var limit = wantedY;
  for (var k = 0; k < enemies.length; k++) {
    var other = enemies[k];
    if (k === index || other.dead) {
      continue;
    }
    // only a ship that is in front (lower on the screen) can hold this one back; at equal height the later one wins
    if (!(other.y > enemy.y || (other.y === enemy.y && k > index))) {
      continue;
    }
    if (Math.abs(other.x - enemy.x) >= (other.w + enemy.w) / 2) {
      continue;
    }
    var room = other.y - enemy.h - SEP_GAP;
    if (room < limit) {
      limit = room;
    }
  }
  return Math.max(enemy.y, Math.min(wantedY, limit)); // never pushed backwards
}

// Aim-lock fire: the ship shoots only while the finger (or the mouse button) rests on one spot for
// AIM_DELAY seconds. Move the finger (or lift it) to stop shooting, so a wrong kanji in the lane can be
// let pass safely. The cooldown keeps counting down even when the finger is lifted, so tapping quickly
// can never shoot faster than FIRE_INTERVAL.
function fireWeapon(dt) {
  updateFireControl(dt);
  // Keyboard: holding Z / J / Enter fires (the keyboard has no "resting finger")
  if ((player.isDragging && player.fireHeld) || keyFireHeld) {
    fireTimer -= dt;
    if (fireTimer <= 0) {
      fireTimer = Math.max(0, fireTimer + combatStats.fireInterval);
      var startY = player.y - SHIP_HEIGHT / 2;
      var level = weaponLevel();
      var color = WEAPON_COLORS[level] || '#ffd21f';
      for (var n = 0; n < level; n++) {
        var offset = (n - (level - 1) / 2) * BULLET_SPREAD; // bullets side by side, centred on the ship
        bullets.push({ x: player.x + offset, y: startY, prevY: startY, qid: questionSerial, dead: false, color: color });
        runStats.shotsFired += 1;
      }
      muzzleTimer = 0.06;
      playShotSound(level);
    }
  } else if (fireTimer > 0) {
    fireTimer = Math.max(0, fireTimer - dt);
  }
}

// Moves the bullets (they remember the previous position so fast bullets cannot skip an enemy)
function moveBullets(dt) {
  for (var i = 0; i < bullets.length; i++) {
    bullets[i].prevY = bullets[i].y;
    bullets[i].y -= combatStats.bulletSpeed * dt;
    if (bullets[i].y < BULLET_OFFSCREEN_Y) {
      bullets[i].dead = true;
    }
  }
}

// Moves one enemy: hit flash, sideways path (sway / zigzag / circle / fly-in / drift) and the fall
// Fast ships jink: at FAST_JINK_Y they flash a warning, then throw themselves sideways into free space.
// Returns the sideways x the jink wants this frame (or null when no jink is running).
function updateJink(enemy, dt, speedFactor) {
  if (enemy.kind !== 'fast' || enemy.path !== '' || enemy.entering) {
    return;
  }
  if (!enemy.jinkDone && enemy.jinkWarn <= 0 && enemy.y > viewHeight * FAST_JINK_Y) {
    enemy.jinkDone = true;
    var dir = enemy.x < viewWidth / 2 ? 1 : -1;
    if (Math.random() < 0.35) {
      dir = -dir;
    }
    var margin = enemy.w / 2 + 6 + Math.abs(enemy.swayAmp);
    for (var attempt = 0; attempt < 2; attempt++) {
      var to = enemy.baseX + dir * FAST_JINK_DIST;
      if (to >= margin && to <= viewWidth - margin && jinkRoom(enemy, to)) {
        enemy.jinkDir = dir;
        enemy.jinkFrom = enemy.baseX;
        enemy.jinkTo = to;
        enemy.jinkWarn = FAST_JINK_WARN;
        enemy.jinkTime = 0;
        playTone(900, 0.08, 'square', 0.025, 0, 1400);
        return;
      }
      dir = -dir;
    }
    return;
  }
  if (enemy.jinkWarn > 0) {
    enemy.jinkWarn -= dt * speedFactor;
    if (enemy.jinkWarn <= 0) {
      enemy.jinkWarn = 0;
      enemy.jinkTime = FAST_JINK_TIME;
    }
    return;
  }
  if (enemy.jinkTime > 0) {
    enemy.jinkTime = Math.max(0, enemy.jinkTime - dt * speedFactor);
    var t = 1 - enemy.jinkTime / FAST_JINK_TIME;
    var ease = 1 - (1 - t) * (1 - t);
    enemy.baseX = enemy.jinkFrom + (enemy.jinkTo - enemy.jinkFrom) * ease;
    if (enemy.swayAmp === 0) {
      enemy.x = enemy.baseX;
    }
    if (Math.random() < 0.6) {
      addParticle('spark', enemy.x - (enemy.jinkDir || 1) * enemy.w / 2, enemy.y + enemy.h / 2,
        -(enemy.jinkDir || 1) * 120, (Math.random() - 0.5) * 30, 0.2, '#ffb36b', 2, 3, 0);
    }
  }
}

// No other ship stands near the spot a jinking ship wants to move to
function jinkRoom(enemy, toX) {
  for (var i = 0; i < enemies.length; i++) {
    var other = enemies[i];
    if (other === enemy || other.dead) {
      continue;
    }
    if (Math.abs(other.x - toX) < (other.w + enemy.w) / 2 + 6 && Math.abs(other.y - enemy.y) < Math.max(other.h, enemy.h) + 40) {
      return false;
    }
  }
  return true;
}

function moveEnemy(enemy, index, dt, scale, speedFactor) {
  if (enemy.hitFlash > 0) {
    enemy.hitFlash -= dt;
  }
  if (enemy.reveal > 0) {
    enemy.reveal -= dt;
  }
  if (enemy.y > KANJI_VISIBLE_Y) {
    enemy.seen += dt;
  }
  updateJink(enemy, dt, speedFactor);
  // A cracked armoured ship trails smoke
  var kindDef = ENEMY_KINDS[enemy.kind];
  if (kindDef && kindDef.armor > 1 && enemy.armor < kindDef.armor && Math.random() < dt * 10) {
    addParticle('smoke', enemy.x + (Math.random() - 0.5) * enemy.w * 0.6, enemy.y + enemy.h * 0.4,
      (Math.random() - 0.5) * 12, -20, 0.6, '#5a5470', 4, 1, 0);
  }
  if (enemy.swayAmp !== 0) {
    enemy.age += dt * speedFactor; // the SLOW power-up slows the sideways motion too
    // plain sway follows the shared clock (all ships in sync); zigzag / circle keep their own clock
    var phase = (enemy.path === '' ? swayClock : enemy.age) * enemy.swayFreq;
    if (enemy.path === 'zigzag') {
      // triangle wave: straight sideways runs with sharp turns
      enemy.x = enemy.baseX + enemy.swayAmp * (2 / Math.PI) * Math.asin(Math.sin(phase));
    } else {
      enemy.x = enemy.baseX + enemy.swayAmp * Math.sin(phase);
    }
    if (enemy.orbitY !== 0) {
      // circle path: the vertical part of the loop is added on top of the normal fall
      var orbitNow = enemy.orbitY * (Math.cos(phase) - 1);
      enemy.y += orbitNow - enemy.orbitOff;
      enemy.orbitOff = orbitNow;
    }
  }
  if (enemy.entering) {
    // side path: fly in from the screen edge to the lane, then fall straight
    var enterStep = PATH_SIDE_SPEED * dt * speedFactor;
    var enterDiff = enemy.baseX - enemy.x;
    if (Math.abs(enterDiff) <= enterStep) {
      enemy.x = enemy.baseX;
      enemy.entering = false;
    } else {
      enemy.x += enterDiff > 0 ? enterStep : -enterStep;
    }
  }
  if (enemy.vx !== 0) {
    // Mini ships drift sideways and bounce off the screen edges
    var edge = enemy.w / 2 + 2;
    enemy.x += enemy.vx * dt;
    if (enemy.x < edge) {
      enemy.x = edge;
      enemy.vx = Math.abs(enemy.vx);
    } else if (enemy.x > viewWidth - edge) {
      enemy.x = viewWidth - edge;
      enemy.vx = -Math.abs(enemy.vx);
    }
  }
  enemy.y = separatedY(enemy, index, enemy.y + enemy.speed * scale * speedFactor * dt);
}

// Moves every enemy, then handles splitting, leaving the screen and crashing into the ship.
// Returns true when the game ended during this step.
function updateEnemies(dt, scale, speedFactor) {
  for (var i = 0; i < enemies.length; i++) {
    var enemy = enemies[i];
    if (enemy.dead) {
      continue;
    }
    moveEnemy(enemy, i, dt, scale, speedFactor);

    if (enemy.kind === 'split' && enemy.y > viewHeight * SPLIT_AT_Y) {
      splitEnemy(enemy);
      continue;
    }

    if (enemy.y > viewHeight) {
      var escapedTarget = isActiveTarget(enemy);
      enemy.dead = true;
      if (escapedTarget) {
        targetMissed(gameMode === MODE_ENDLESS ? endlessDamage(ENDLESS_ESCAPE_DAMAGE) : TARGET_ESCAPE_DAMAGE);
        if (currentState === STATE_GAME_OVER) {
          return true;
        }
      }
      continue;
    }

    if (hitsPlayer(enemy)) {
      var crashedTarget = isActiveTarget(enemy);
      enemy.dead = true;
      explodeEnemyFx(enemy, '#ff6b86');
      playExplosionSound(1);
      if (crashedTarget) {
        targetMissed(TARGET_CRASH_DAMAGE);
      } else {
        loseHp(DECOY_CRASH_DAMAGE);
      }
      if (currentState === STATE_GAME_OVER) {
        return true;
      }
      grantHitInvuln();
    }
  }
  return false;
}

// True when a bullet that hit a wrong ship was really flying toward the correct target: the target is visible, higher up
// on the screen, and the bullet's column passes through it. Such a ship is only an obstacle, not a wrong answer.
function blocksTarget(ship, bullet) {
  for (var i = 0; i < enemies.length; i++) {
    var t = enemies[i];
    if (!isActiveTarget(t) || t.y <= KANJI_VISIBLE_Y || t.y >= ship.y) {
      continue;
    }
    if (Math.abs(bullet.x - t.x) <= t.w / 2 + BULLET_HIT_PADDING) {
      return true;
    }
  }
  return false;
}

// After real contact damage (a crash or an enemy shot) the ship is a ghost for a moment, so one mistake cannot
// chain into three hits. Wrong answers and missed targets do not give this protection.
function grantHitInvuln() {
  if (currentState === STATE_PLAYING) {
    dashInvuln = Math.max(dashInvuln, HIT_INVULN_TIME);
  }
}

// Bullets hitting enemies: one bullet hits at most one enemy (the lowest one it reaches)
function resolveBulletHits() {
  for (var i = 0; i < bullets.length; i++) {
    var b = bullets[i];
    if (b.dead) {
      continue;
    }
    var target = null;
    for (var j = 0; j < enemies.length; j++) {
      var e = enemies[j];
      if (e.dead || e.y <= KANJI_VISIBLE_Y) {
        continue;
      }
      // A bullet fired for an OLD question flies through every ship: the question changed while it was in the
      // air, so the player can be neither punished for it nor rewarded by it. A new question must be answered
      // with a bullet fired after the player could read it (otherwise a leftover bullet scores a kanji for free).
      // (ENDLESS: ordinary ships can always be hit, only the BONUS kanji needs a fresh bullet.)
      if (b.qid !== questionSerial && (gameMode !== MODE_ENDLESS || isActiveTarget(e))) {
        continue;
      }
      if (Math.abs(b.x - e.x) > e.w / 2 + BULLET_HIT_PADDING) {
        continue;
      }
      if (b.y > e.y + e.h || b.prevY < e.y) {
        continue;
      }
      if (target === null || e.y > target.y) {
        target = e;
      }
    }
    if (target === null) {
      // No ship in the way: the bullet may hit the boss
      if (boss && boss.state === 'fight' && Math.abs(b.x - boss.x) < BOSS_W / 2 &&
          b.y <= boss.y + BOSS_H && b.prevY >= boss.y) {
        b.dead = true;
        runStats.shotsHit += 1;
        if (Math.random() < 0.5) {
          impactFx(b.x, Math.max(boss.y + BOSS_H * 0.4, b.y), boss.core > 0 ? bossPalette().C : '#aeb6c6'); // grey = the armour holds
        }
        damageBoss(BOSS_SHOT_DAMAGE * combatStats.weaponDamage * (boss.core > 0 ? BOSS_CORE_SHOT_MULT : BOSS_ARMOR_SHOT_MULT), false);
      }
      continue;
    }

    b.dead = true;
    runStats.shotsHit += 1;
    var hitY = Math.max(target.y, Math.min(b.y, target.y + target.h));
    // Armored ship (big): the first hit only cracks the armor, the answer counts when it is destroyed
    if (target.armor > 1) {
      target.armor -= 1;
      target.hitFlash = ARMOR_HIT_FLASH;
      impactFx(b.x, hitY, '#d9c8ff');
      burst(b.x, hitY, '#b99bff');
      playArmorSound();
      continue;
    }

    var wasCorrect = isActiveTarget(target);
    target.dead = true;
    if (wasCorrect) {
      var crit = target.seen <= CRIT_TIME && missedSerial !== questionSerial && critLock === 0;
      explodeEnemyFx(target, crit ? '#ffffff' : '#5dff8a');
      addRing(target.x, target.y + target.h / 2, 56, '#5dff8a', 0.45, 3);
      playExplosionSound(target.kind === 'big' ? 2 : 1);
      hitStop(crit ? HITSTOP_CRIT : HITSTOP_KILL);
      correctHit(target.data, target.x, target.y, target.kind, crit);
    } else if (gameMode === MODE_ENDLESS) {
      explodeEnemyFx(target, '#ffb347');
      playExplosionSound(target.kind === 'mini' ? 0 : target.kind === 'big' ? 2 : 1);
      endlessKill(target, blocksTarget(target, b), b.qid === questionSerial); // endless mode: every ship may be shot, only the BONUS kanji builds the chain
      if (currentState === STATE_GAME_OVER) {
        break;
      }
    } else if (blocksTarget(target, b)) {
      // The shot was aimed at the correct kanji and a wrong ship was in the way: it is cleared without a penalty
      explodeEnemyFx(target, '#ffb347');
      playExplosionSound(0);
      addFloater(target.x, target.y, 'CLEAR', '#ffb347');
    } else {
      explodeEnemyFx(target, '#ff6b86');
      playExplosionSound(0);
      addKanjiPop(target.data.kanji, target.data.meaning, target.x, target.y + target.h / 2, '#ff6b86');
      wrongHit(target.data);
      if (currentState === STATE_GAME_OVER) {
        break;
      }
    }
  }
}

// One step of the gameplay: shooting, spawning, movement, enemy fire and every kind of hit
function updateGameplay(dt) {
  var scale = sizeScale();

  fireWeapon(dt);
  updatePowerups(dt, scale);
  var speedFactor = slowTimer > 0 ? SLOW_FACTOR : 1;
  swayClock += dt * speedFactor; // one clock for every swaying ship, so they all move in sync

  // Spawn enemies: the Wave System decides what appears and when
  updateWaveSpawning(dt);
  updateTargetRescue(dt);

  moveBullets(dt);
  if (updateEnemies(dt, scale, speedFactor)) {
    sweepDead();
    return;
  }

  // Shooting ships, the boss and the shots they fire
  updateEnemyFire(dt, speedFactor);
  updateBoss(dt, speedFactor);
  updateEnemyBullets(dt, scale, speedFactor);
  if (currentState === STATE_GAME_OVER) {
    sweepDead();
    return;
  }

  resolveBulletHits();
  sweepDead();
  checkWaveCleared();
}

// ---------- Game loop ----------
function startLoop() {
  stopLoop();
  lastTime = performance.now();
  animationFrameId = requestAnimationFrame(gameLoop);
}

function stopLoop() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

function gameLoop(timestamp) {
  var dt = (timestamp - lastTime) / 1000;
  lastTime = timestamp;
  if (dt < 0) {
    dt = 0;
  }
  if (dt > MAX_FRAME_TIME) {
    dt = MAX_FRAME_TIME;
  }

  if (currentState === STATE_PLAYING) {
    if (hitStopTimer > 0) {
      hitStopTimer -= dt; // hit-stop: the battle holds still for a moment, only the frame is redrawn
    } else {
      update(dt);
    }
  } else if (currentState === STATE_GAME_OVER || currentState === STATE_STAGE_COMPLETE) {
    updateOverlay(dt);
    updateEffects(dt);
  }
  tickHud(dt);
  render();

  if (currentState !== STATE_MENU) {
    animationFrameId = requestAnimationFrame(gameLoop);
  }
}

// STAGE CLEAR / GAME OVER overlay clock; plays a chime as each earned star appears
function updateOverlay(dt) {
  var before = overlayTime;
  overlayTime += dt;
  if (currentState === STATE_STAGE_COMPLETE && stageResult) {
    for (var i = 0; i < stageResult.stars && i < STAR_REVEAL_AT.length; i++) {
      if (before < STAR_REVEAL_AT[i] && overlayTime >= STAR_REVEAL_AT[i]) {
        playTone(880 * Math.pow(1.26, i), 0.14, 'square', 0.06);
        addFlash(viewWidth / 2 + (i - 1) * 54, viewHeight * 0.4 + 10, 40, '#ffd21f', 0.3);
      }
    }
  }
}

// Tries to start a dash (dir = -1 left, 1 right). Returns true when the dash started.
function startDash(dir) {
  if (currentState !== STATE_PLAYING || dashTimer > 0 || dashCooldown > 0 || (dir !== -1 && dir !== 1)) {
    return false;
  }
  var room = dir > 0 ? viewWidth - SHIP_WIDTH / 2 - player.x : player.x - SHIP_WIDTH / 2;
  if (room < DASH_MIN_ROOM) {
    return false; // the ship is already at the screen edge on that side
  }
  dashDir = dir;
  dashTimer = DASH_TIME;
  dashInvuln = Math.max(dashInvuln, DASH_TIME + DASH_GRACE); // never shortens the ghost time of a recent hit
  dashCooldown = combatStats.dashCooldown;
  playTone(300, 0.12, 'sawtooth', 0.04, 0, 900);
  playDashSound();
  return true;
}

// Moves the ship during a dash, and counts down the ghost time and the cooldown
function updateDash(dt) {
  if (dashCooldown > 0) {
    dashCooldown = Math.max(0, dashCooldown - dt);
    if (dashCooldown === 0) {
      addFlash(player.x, player.y + SHIP_HEIGHT / 2 + 9, 16, '#66e0ff', 0.15); // dash ready again
    }
  }
  if (dashInvuln > 0) {
    dashInvuln = Math.max(0, dashInvuln - dt);
  }
  if (dashTimer <= 0) {
    return;
  }
  var step = Math.min(dt, dashTimer);
  dashGhosts.push({ x: player.x, y: player.y, life: DASH_GHOST_LIFE });
  player.x = clampX(player.x + dashDir * (DASH_DISTANCE / DASH_TIME) * step);
  dashTimer -= dt;
  if (dashTimer <= 0) {
    // The dash is over: the control starts again from where the ship is now
    dashTimer = 0;
    player.targetX = player.x;
    if (player.isDragging) {
      player.dragShipX = player.x;
      player.dragPointerX = player.lastPointerX;
    }
  }
}

function update(dt) {
  totalTime += dt;

  updateDash(dt);
  // Keyboard: held arrows / A / D move the ship smoothly at a fixed speed
  var keyDir = (keysDown.ArrowRight || keysDown.d ? 1 : 0) - (keysDown.ArrowLeft || keysDown.a ? 1 : 0);
  if (keyDir !== 0 && dashTimer <= 0) {
    player.targetX = clampX(player.x + keyDir * KEY_MOVE_SPEED / PLAYER_FOLLOW); // steady speed = KEY_MOVE_SPEED (engine upgrades add to it)
  }
  if (dashTimer <= 0) {
    // Smooth movement toward the target position (same feel at 30, 60 or 120 fps)
    player.targetX = clampX(player.targetX);
    player.x += (player.targetX - player.x) * (1 - Math.exp(-combatStats.playerFollow * dt));
    player.x = clampX(player.x);
  }

  // How far the ship leans: its speed this frame, smoothed (drawing only)
  if (dt > 0) {
    var lean = Math.max(-1, Math.min(1, (player.x - player.prevX) / dt / 420));
    player.bank += (lean - player.bank) * (1 - Math.exp(-14 * dt));
  }
  player.prevX = player.x;
  // A badly damaged ship smokes and sparks
  if (hp > 0 && hp <= combatStats.maxHp * 0.3 && Math.random() < dt * 9) {
    addParticle('smoke', player.x + (Math.random() - 0.5) * 12, player.y, (Math.random() - 0.5) * 10, 40, 0.5, '#4a4a5e', 3, 1, 0);
  }

  updateGameplay(dt);
  updateEffects(dt);
}

// Backdrop, particles, red flash and learning message (these also run on the game over screen)
function updateEffects(dt) {
  var i;

  updateBackdrop(dt);
  updateFx(dt);

  var n = 0;
  for (i = 0; i < dashGhosts.length; i++) {
    dashGhosts[i].life -= dt;
    if (dashGhosts[i].life > 0) {
      dashGhosts[n++] = dashGhosts[i];
    }
  }
  dashGhosts.length = n;

  if (damageFlash > 0) {
    damageFlash -= dt;
  }
  if (bombFlash > 0) {
    bombFlash -= dt;
  }
  if (toast.time > 0) {
    toast.time -= dt;
  }
  if (shakeTime > 0) {
    shakeTime = Math.max(0, shakeTime - dt);
  }
  n = 0;
  for (i = 0; i < floaters.length; i++) {
    floaters[i].y -= FLOATER_RISE * dt;
    floaters[i].life -= dt;
    if (floaters[i].life > 0) {
      floaters[n++] = floaters[i];
    }
  }
  floaters.length = n;
}
