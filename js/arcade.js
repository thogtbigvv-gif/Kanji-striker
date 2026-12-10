'use strict';
/* js/arcade.js - arcade features: enemy fire, boss fight, bomb, power-up capsules.
   Load after enemies.js. Numbers (damage, speeds, weights) live in config.js. */

// ---------- Enemy fire ----------
function playEnemyShotSound() {
  playTone(190, 0.06, 'square', 0.03);
}

function addEnemyBullet(x, y, vx, color) {
  enemyBullets.push({ x: x, y: y, vx: vx, vy: ENEMY_BULLET_SPEED, dead: false, color: color || '#ff2d55' });
}

// Ships with a gun fire every ENEMY_FIRE_INTERVAL seconds. Each kind has its own gun:
//   normal = one straight shot, big = a twin spread from two pods, fast = one shot aimed at the player
function updateEnemyFire(dt, speedFactor) {
  for (var i = 0; i < enemies.length; i++) {
    var en = enemies[i];
    if (en.dead || !en.shooter) {
      continue;
    }
    if (en.y < ENEMY_FIRE_MIN_Y || en.y > viewHeight * ENEMY_FIRE_MAX_Y) {
      continue; // outside the firing zone the timer waits
    }
    en.fireTimer -= dt * speedFactor;
    if (en.fireTimer <= 0) {
      en.fireTimer = ENEMY_FIRE_INTERVAL * (en.kind === 'big' ? 1.25 : 1);
      var muzzleY = en.y + en.h;
      if (en.kind === 'big') {
        var podX = 12 * (ENEMY_KINDS.big.scale || 1);
        addEnemyBullet(en.x - podX, muzzleY, -BIG_SHOT_SPREAD, '#c58bff');
        addEnemyBullet(en.x + podX, muzzleY, BIG_SHOT_SPREAD, '#c58bff');
      } else if (en.kind === 'fast') {
        var vx = Math.max(-FAST_SHOT_MAX_VX, Math.min(FAST_SHOT_MAX_VX, aimedVx(en.x, muzzleY)));
        addEnemyBullet(en.x, muzzleY, vx, '#ff9a3c');
      } else {
        addEnemyBullet(en.x, muzzleY, 0);
      }
      addFlash(en.x, muzzleY + 4, 12, '#ff4d6d', 0.1);
      playEnemyShotSound();
    }
  }
}

// Moves the enemy bullets; a bullet that touches the ship is real damage (a shield blocks it)
function updateEnemyBullets(dt, scale, speedFactor) {
  var n = 0;
  for (var i = 0; i < enemyBullets.length; i++) {
    var eb = enemyBullets[i];
    eb.y += eb.vy * scale * speedFactor * dt;
    eb.x += eb.vx * speedFactor * dt;
    if (eb.y > viewHeight + 12 || eb.x < -12 || eb.x > viewWidth + 12) {
      eb.dead = true;
    } else if (
      dashInvuln <= 0 && // the ship is a ghost while it dashes: shots pass through
      Math.abs(eb.x - player.x) < SHIP_WIDTH * 0.35 + ENEMY_BULLET_W / 2 &&
      Math.abs(eb.y - player.y) < SHIP_HEIGHT / 2 + ENEMY_BULLET_H / 2 - 4
    ) {
      eb.dead = true;
      burst(player.x, player.y, '#ff6b86');
      loseHp(ENEMY_BULLET_DAMAGE);
      if (currentState === STATE_GAME_OVER) {
        return;
      }
      grantHitInvuln();
    }
    if (!eb.dead) {
      enemyBullets[n++] = eb;
    }
  }
  enemyBullets.length = n;
}

// ---------- Boss ----------
// The ONI SENTINEL. Attacks by phase (each attack every BOSS_FIRE_INTERVAL seconds):
//   phase 1: 3-way fan
//   phase 2: 5-way fan, then a sweeping stream of bullets across the screen
//   phase 3: fan / aimed triple shot, and every BOSS_LASER_EVERY-th attack a telegraphed laser from a wing cannon
// Changing phase: the boss stops for BOSS_PHASE_PAUSE seconds, a shockwave clears its bullets (fair: no hidden shots).
function bossColor() {
  return boss.phase === 3 ? '#ff2d55' : BOSS_COLORS[boss.phase - 1].C;
}

// Bullets of a volley: vxList = sideways speeds, one bullet for each
function bossFan(vxList) {
  for (var i = 0; i < vxList.length; i++) {
    addEnemyBullet(boss.x, boss.y + BOSS_H, vxList[i], bossColor());
  }
  addFlash(boss.x, boss.y + BOSS_H, 22, bossColor(), 0.14);
}

// Sideways speed that makes a bullet fired from (x, y) fly toward the ship's current position
function aimedVx(x, y) {
  var flightTime = Math.max(0.3, (player.y - y) / (ENEMY_BULLET_SPEED * sizeScale()));
  return Math.max(-220, Math.min(220, (player.x - x) / flightTime));
}

function bossCannonX(side) {
  return boss.x + BOSS_CANNON_X[side] * BOSS_PIXEL;
}

function bossFire() {
  boss.volley += 1;
  if (boss.phase === 1) {
    bossFan([-60, 0, 60]);
  } else if (boss.phase === 2) {
    if (boss.volley % 2 === 1) {
      bossFan([-100, -50, 0, 50, 100]);
    } else {
      // a stream that sweeps from one side to the other (the gap moves, the player has to follow it)
      boss.sweepLeft = BOSS_SWEEP_COUNT;
      boss.sweepTimer = 0;
      boss.sweepDir = Math.random() < 0.5 ? -1 : 1;
    }
  } else if (boss.volley % BOSS_LASER_EVERY === 0) {
    startBossLaser();
    return;
  } else if (boss.volley % 2 === 1) {
    bossFan([-110, -55, 0, 55, 110]);
  } else {
    var aim = aimedVx(boss.x, boss.y + BOSS_H);
    bossFan([aim - 45, aim, aim + 45]);
  }
  playTone(140, 0.12, 'sawtooth', 0.045);
}

function updateBossSweep(dt) {
  if (!boss.sweepLeft) {
    return;
  }
  boss.sweepTimer -= dt;
  if (boss.sweepTimer > 0) {
    return;
  }
  boss.sweepTimer = BOSS_SWEEP_GAP;
  var k = BOSS_SWEEP_COUNT - boss.sweepLeft;
  var vx = boss.sweepDir * (-140 + (280 * k) / (BOSS_SWEEP_COUNT - 1));
  var side = boss.sweepDir > 0 ? 0 : 1;
  addEnemyBullet(bossCannonX(side), boss.y + BOSS_H - BOSS_PIXEL, vx, bossColor());
  playTone(260 + k * 30, 0.04, 'square', 0.025);
  boss.sweepLeft -= 1;
}

// The laser is aimed where the player IS when the warning starts; the warning line shows exactly where it will burn
function startBossLaser() {
  var side = player.x < boss.x ? 0 : 1;
  boss.laser = { x: bossCannonX(side), side: side, state: 'warn', timer: BOSS_LASER_WARN };
  playLaserChargeSound();
}

function updateBossLaser(dt) {
  var laser = boss.laser;
  if (!laser) {
    return;
  }
  laser.x = bossCannonX(laser.side); // the beam stays on its cannon (the boss holds still while it fires)
  laser.timer -= dt;
  if (laser.state === 'warn') {
    if (laser.timer <= 0) {
      laser.state = 'fire';
      laser.timer = BOSS_LASER_TIME;
      laser.hit = false;
      playLaserFireSound();
      addShake(4, BOSS_LASER_TIME);
    }
    return;
  }
  // burning: sparks where it touches the bottom, damage once if the ship is inside the beam
  if (Math.random() < 0.7) {
    addParticle('spark', laser.x + (Math.random() - 0.5) * BOSS_LASER_WIDTH, viewHeight - 2,
      (Math.random() - 0.5) * 200, -80 - Math.random() * 120, 0.3, '#ff9db0', 2, 2, 200);
  }
  if (!laser.hit && dashInvuln <= 0 && Math.abs(player.x - laser.x) < BOSS_LASER_WIDTH / 2 + SHIP_HIT_W / 2) {
    laser.hit = true;
    burst(player.x, player.y, '#ff6b86');
    loseHp(ENEMY_BULLET_DAMAGE);
    if (currentState === STATE_GAME_OVER) {
      return;
    }
    grantHitInvuln();
  }
  if (laser.timer <= 0) {
    boss.laser = null;
  }
}

function spawnBoss() {
  boss = {
    x: viewWidth / 2,
    y: -BOSS_H - 10,
    hp: BOSS_HP,
    maxHp: BOSS_HP,
    hpLag: BOSS_HP,   // the white trail on the life bar
    phase: 1,
    state: 'enter', // enter -> fight -> dying
    fireTimer: 1,
    swayPhase: 0,
    flash: 0,
    volley: 0,
    dyingTimer: 0,
    blastTimer: 0,
    phasePause: 0,
    sweepLeft: 0,
    sweepTimer: 0,
    sweepDir: 1,
    laser: null
  };
  showToast('WARNING: BOSS APPROACHING', '#ff6b86');
  playBossWarningSound();
  setBackdropTheme(4);
  backdropWarp(0.6);
}

function updateBoss(dt, speedFactor) {
  if (!boss) {
    return;
  }
  if (boss.flash > 0) {
    boss.flash -= dt;
  }
  if (boss.hpLag > boss.hp) {
    boss.hpLag = Math.max(boss.hp, boss.hpLag - boss.maxHp * 0.35 * dt);
  }
  if (boss.state === 'enter') {
    boss.y += BOSS_ENTER_SPEED * dt;
    if (boss.y >= BOSS_REST_Y) {
      boss.y = BOSS_REST_Y;
      boss.state = 'fight';
      boss.fireTimer = 1.2;
      addRing(boss.x, boss.y + BOSS_H / 2, 140, BOSS_COLORS[0].C, 0.6, 4);
      addShake(5, 0.3);
      playTone(70, 0.5, 'sawtooth', 0.07, 0, 50);
    }
    return;
  }
  if (boss.state === 'dying') {
    boss.dyingTimer -= dt;
    boss.blastTimer -= dt;
    if (boss.blastTimer <= 0) {
      // chain explosions across the hull
      boss.blastTimer = 0.11 + Math.random() * 0.08;
      var colors = [BOSS_COLORS[2].R, BOSS_COLORS[2].D, BOSS_COLORS[2].L, '#5b6578'];
      explodeFx(boss.x + (Math.random() - 0.5) * BOSS_W * 0.9, boss.y + Math.random() * BOSS_H, colors, 1.1, Math.random() < 0.5 ? '#ffd21f' : '#ff9a3c');
      playExplosionSound(1);
      addShake(5, 0.15);
    }
    boss.y += 10 * dt; // sinks while it breaks apart
    if (boss.dyingTimer <= 0) {
      bigExplosionFx(boss.x, boss.y + BOSS_H / 2, [BOSS_COLORS[2].R, BOSS_COLORS[2].L, '#ffd21f', '#5b6578', '#ffffff']);
      addKanjiPop(BOSS_GLYPH, 'DEFEATED', boss.x, boss.y + BOSS_H / 2, '#ffd21f');
      playExplosionSound(3);
      addShake(SHAKE_BOSS_DOWN, SHAKE_BOSS_DOWN_TIME);
      hitStop(HITSTOP_BOSS_DOWN);
      boss = null;
      waveState.phase = 'clearing'; // nothing is left on screen: checkWaveCleared completes the stage
    }
    return;
  }
  // fight: sway left and right (the boss holds still while its laser burns), attack on a timer
  if (boss.phasePause > 0) {
    boss.phasePause -= dt;
    return;
  }
  updateBossSweep(dt);
  updateBossLaser(dt);
  if (currentState !== STATE_PLAYING || !boss) {
    return;
  }
  if (!boss.laser) {
    var amplitude = Math.max(0, (viewWidth - BOSS_W) / 2 - 6);
    boss.swayPhase += dt * speedFactor * BOSS_SWAY_SPEED[boss.phase - 1];
    boss.x = viewWidth / 2 + amplitude * Math.sin(boss.swayPhase);
    boss.fireTimer -= dt * speedFactor;
    if (boss.fireTimer <= 0 && !boss.sweepLeft) {
      bossFire();
      boss.fireTimer = BOSS_FIRE_INTERVAL[boss.phase - 1];
    }
  }
  // a damaged boss smokes; in the last phase it also throws sparks
  if (boss.phase >= 2 && Math.random() < dt * (boss.phase === 2 ? 6 : 14)) {
    addParticle('smoke', boss.x + (Math.random() - 0.5) * BOSS_W * 0.8, boss.y + BOSS_H * (0.3 + Math.random() * 0.5),
      (Math.random() - 0.5) * 16, -24, 0.8, '#4a4a5e', 6, 1, 0);
  }
  if (boss.phase === 3 && Math.random() < dt * 8) {
    addParticle('spark', boss.x + (Math.random() - 0.5) * BOSS_W, boss.y + Math.random() * BOSS_H,
      (Math.random() - 0.5) * 160, -60 - Math.random() * 60, 0.35, '#ffd21f', 2, 2, 260);
  }
}

// big = true for answers and bombs (sparks + sound), false for ordinary bullets
function damageBoss(amount, big) {
  if (!boss || boss.state !== 'fight') {
    return;
  }
  boss.hp -= amount;
  boss.flash = big ? 0.14 : 0.05;
  if (big) {
    explodeFx(boss.x + (Math.random() - 0.5) * BOSS_W * 0.4, boss.y + BOSS_H * 0.6, [BOSS_COLORS[boss.phase - 1].R, BOSS_COLORS[boss.phase - 1].L], 1, '#ffd21f');
    addFloater(boss.x, boss.y + BOSS_H, '-' + Math.round(amount), '#ffd21f');
    playTone(220, 0.08, 'square', 0.06);
    playExplosionSound(1);
  }
  if (boss.hp <= 0) {
    boss.hp = 0;
    defeatBoss();
    return;
  }
  var ratio = boss.hp / boss.maxHp;
  var phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
  if (phase > boss.phase) {
    boss.phase = phase;
    boss.fireTimer = Math.min(boss.fireTimer, 1);
    boss.phasePause = BOSS_PHASE_PAUSE;
    boss.laser = null;
    boss.sweepLeft = 0;
    enemyBullets = []; // the phase shockwave clears every enemy shot: a fair restart
    addRing(boss.x, boss.y + BOSS_H / 2, Math.max(viewWidth, viewHeight), BOSS_COLORS[phase - 1].R, 0.8, 5);
    flashScreen('255, 255, 255', 0.3, 0.3);
    hitStop(HITSTOP_PHASE);
    addShake(7, 0.4);
    showBanner('PHASE ' + phase, phase === 3 ? 'FINAL FORM - WATCH THE LASER' : 'THE SENTINEL IS ENRAGED', BOSS_COLORS[phase - 1].R, 1.4);
    playTone(110, 0.35, 'sawtooth', 0.07, 0, 60);
    playTone(220, 0.2, 'square', 0.05, 0.2, 440);
  }
}

function defeatBoss() {
  boss.state = 'dying';
  boss.dyingTimer = BOSS_DYING_TIME;
  boss.blastTimer = 0;
  boss.laser = null;
  boss.sweepLeft = 0;
  addShake(SHAKE_BOSS_DOWN, SHAKE_BOSS_DOWN_TIME);
  hitStop(HITSTOP_PHASE);
  waveState.phase = 'bossdown'; // no more ships spawn while the boss explodes
  score += BOSS_DEFEAT_BONUS;
  bonusScore += BOSS_DEFEAT_BONUS;
  enemyBullets = [];
  for (var i = 0; i < enemies.length; i++) {
    if (!enemies[i].dead) {
      enemies[i].dead = true;
      explodeEnemyFx(enemies[i], '#ffd21f');
    }
  }
  targetLost = false;
  rescueTimer = -1;
  showToast('BOSS DEFEATED   +' + BOSS_DEFEAT_BONUS, '#ffd21f');
  showBanner('SENTINEL DOWN', '+' + BOSS_DEFEAT_BONUS, '#ffd21f', 1.8);
  playTone(523, 0.12, 'square', 0.07);
  playTone(659, 0.12, 'square', 0.07, 0.12);
  playTone(784, 0.12, 'square', 0.07, 0.24);
  playTone(1047, 0.3, 'square', 0.07, 0.36);
  updateHud();
}

// ---------- Bomb ----------
// Every wrong ship and every enemy bullet is destroyed, the boss is hurt, the correct kanji ship survives
function useBomb() {
  if (currentState !== STATE_PLAYING || bombs <= 0) {
    return;
  }
  bombs -= 1;
  runStats.bombsUsed += 1;
  bombFlash = 0.4;
  addShake(SHAKE_BOMB, SHAKE_BOMB_TIME);
  var cleared = 0;
  for (var i = 0; i < enemies.length; i++) {
    var en = enemies[i];
    if (en.dead) {
      continue;
    }
    if (isActiveTarget(en)) {
      en.hitFlash = 0.3; // the correct answer stays: the player still has to shoot it
      continue;
    }
    en.dead = true;
    cleared += 1;
    explodeEnemyFx(en, '#ffb347');
  }
  score += cleared * BOMB_SCORE_PER_SHIP;
  enemyBullets = [];
  if (boss && boss.laser) {
    boss.laser = null; // the blast also breaks a charging or burning laser
  }
  addRing(player.x, player.y, Math.max(viewWidth, viewHeight) * 1.1, '#ff6b86', 0.7, 8);
  addRing(player.x, player.y, Math.max(viewWidth, viewHeight) * 0.7, '#ffffff', 0.5, 4);
  flashScreen('255, 220, 230', 0.35, 0.4);
  if (boss && boss.state === 'fight') {
    damageBoss(BOMB_BOSS_DAMAGE, true);
  }
  sweepDead();
  showToast('BOMB!   ' + cleared + ' SHIPS CLEARED', '#ff6b86');
  playBombSound();
  updateHud();
}

// ---------- Power-up capsules ----------
// Chooses the capsule type by what the player needs right now (see the Power-up comment in config.js)
function pickPowerupType() {
  var weights = {
    shield: shieldActive ? 0 : 1,
    slow: slowTimer > 0 ? SLOW_ACTIVE_WEIGHT : 1,
    repair: hp <= LOW_HP_LIMIT * combatStats.maxHp / MAX_HP ? REPAIR_LOW_HP_WEIGHT : (hp < combatStats.maxHp ? REPAIR_HURT_WEIGHT : 0),
    power: powerLevel >= MAX_POWER_LEVEL ? 0 : POWER_WEIGHT,
    bomb: bombs >= MAX_BOMBS ? 0 : BOMB_WEIGHT
  };
  var total = 0;
  var i;
  for (i = 0; i < POWERUP_TYPES.length; i++) {
    total += weights[POWERUP_TYPES[i]];
  }
  var roll = Math.random() * total;
  for (i = 0; i < POWERUP_TYPES.length; i++) {
    roll -= weights[POWERUP_TYPES[i]];
    if (roll <= 0 && weights[POWERUP_TYPES[i]] > 0) {
      return POWERUP_TYPES[i];
    }
  }
  return 'slow'; // slow always has a weight above 0, so this is only a safety net
}

function dropPowerup(x, y) {
  var type = pickPowerupType();
  var half = POWERUP_SIZE / 2;
  var px = Math.max(half, Math.min(viewWidth - half, x));
  powerups.push({ type: type, x: px, y: y, dead: false });
}

function collectPowerup(item) {
  item.dead = true;
  var style = POWERUP_STYLE[item.type] || POWERUP_STYLE.slow;
  burst(item.x, item.y, style.color);
  addRing(player.x, player.y, 44, style.color, 0.4, 3);
  addFlash(player.x, player.y, 30, style.color, 0.2);
  if (item.type === 'shield') {
    shieldActive = true;
    showToast('SHIELD READY', style.color);
  } else if (item.type === 'repair') {
    var healed = Math.min(combatStats.repairAmount, combatStats.maxHp - hp);
    if (healed > 0) {
      hp += healed;
      showToast('REPAIR +' + healed + ' HP', style.color);
    } else {
      score += REPAIR_FULL_HP_SCORE;
      showToast('REPAIR   +' + REPAIR_FULL_HP_SCORE, style.color);
    }
    updateHud();
  } else if (item.type === 'power') {
    powerLevel = Math.min(MAX_POWER_LEVEL, powerLevel + 1);
    showToast('WEAPON UP  ' + WEAPON_NAMES[weaponLevel()], style.color);
  } else if (item.type === 'bomb') {
    bombs = Math.min(MAX_BOMBS, bombs + 1);
    showToast('BOMB +1   DOUBLE TAP TO USE', style.color);
  } else {
    slowTimer = SLOW_DURATION;
    showToast('SLOW TIME ' + SLOW_DURATION + 's', style.color);
  }
  playPowerupSound();
}

function updatePowerups(dt, scale) {
  if (slowTimer > 0) {
    slowTimer = Math.max(0, slowTimer - dt);
  }
  var half = POWERUP_SIZE / 2;
  for (var i = 0; i < powerups.length; i++) {
    var item = powerups[i];
    if (item.dead) {
      continue;
    }
    item.y += POWERUP_FALL_SPEED * scale * dt;
    if (item.y - half > viewHeight) {
      item.dead = true;
      continue;
    }
    if (
      Math.abs(item.x - player.x) < (POWERUP_SIZE + SHIP_WIDTH) / 2 &&
      item.y + half > player.y - SHIP_HEIGHT / 2 &&
      item.y - half < player.y + SHIP_HEIGHT / 2
    ) {
      collectPowerup(item);
    }
  }
  var n = 0;
  for (var k = 0; k < powerups.length; k++) {
    if (!powerups[k].dead) {
      powerups[n++] = powerups[k];
    }
  }
  powerups.length = n;
}
