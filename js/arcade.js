'use strict';
/* js/arcade.js - arcade features: enemy fire, boss fight, bomb, power-up capsules.
   Load after enemies.js. Numbers (damage, speeds, weights) live in config.js. */

// ---------- Enemy fire ----------
function playEnemyShotSound() {
  playTone(190, 0.06, 'square', 0.03);
}

// vy (optional): downward speed, ENEMY_BULLET_SPEED when left out
function addEnemyBullet(x, y, vx, color, vy) {
  enemyBullets.push({ x: x, y: y, vx: vx, vy: vy || ENEMY_BULLET_SPEED, dead: false, color: color || '#ff2d55' });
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
// Three bosses (BOSS_TYPES in config.js): ONI SENTINEL, RAIJIN DREADNOUGHT and KITSUNE PHANTOM. Each has its own
// sprite, colours, movement and an attack cycle per phase (one entry per volley, every type.interval seconds).
// Changing phase: the boss stops for BOSS_PHASE_PAUSE seconds, a shockwave clears its bullets (fair: no hidden shots).
// Telegraphed attacks (laser, lightning strike) always show exactly where they will hit before they do.

// The boss of the coming boss wave (also used by the wave banner before the boss exists)
function currentBossType() {
  if (debugBossId && BOSS_TYPES[debugBossId]) {
    return BOSS_TYPES[debugBossId];
  }
  var n = 0;
  if (gameMode === MODE_ENDLESS) {
    n = Math.floor(waveState.index / ENDLESS_BOSS_EVERY);
  } else if (currentStage) {
    n = (currentStage.worldId || 1) - 1;
  }
  return BOSS_TYPES[BOSS_ORDER[n % BOSS_ORDER.length]];
}

function bossPalette() {
  return boss.type.colors[boss.phase - 1];
}

function bossColor() {
  return boss.phase === 3 ? bossPalette().Y : bossPalette().C;
}

function addBossBullet(x, vx, vy, color) {
  addEnemyBullet(x, boss.y + BOSS_H, vx, color || bossColor(), vy);
}

// Bullets of a volley: vxList = sideways speeds, one bullet for each
function bossFan(vxList) {
  for (var i = 0; i < vxList.length; i++) {
    addBossBullet(boss.x, vxList[i]);
  }
  addFlash(boss.x, boss.y + BOSS_H, 22, bossColor(), 0.14);
}

// Sideways speed that makes a bullet fired from (x, y) fly toward the ship's current position
function aimedVx(x, y) {
  var flightTime = Math.max(0.3, (player.y - y) / (ENEMY_BULLET_SPEED * sizeScale()));
  return Math.max(-220, Math.min(220, (player.x - x) / flightTime));
}

function bossCannonX(side) {
  return boss.x + boss.type.cannons[side] * BOSS_PIXEL;
}

// A ring of slow fox-fire orbs fanning out downwards
function bossRing() {
  var count = boss.phase === 1 ? 7 : 9;
  var turn = (Math.random() - 0.5) * 0.2;
  for (var i = 0; i < count; i++) {
    var a = Math.PI * (0.15 + 0.7 * i / (count - 1)) + turn;
    addBossBullet(boss.x, Math.cos(a) * BOSS_ORB_SPEED * 1.3, Math.sin(a) * BOSS_ORB_SPEED, bossPalette().G);
  }
  addRing(boss.x, boss.y + BOSS_H, 40, bossPalette().G, 0.3, 3);
  playTone(330, 0.18, 'triangle', 0.05, 0, 660);
}

// A wall of slow orbs across the whole screen with one gap two orbs wide (never at the screen edge)
function bossWall() {
  var count = 11;
  var gap = 2 + Math.floor(Math.random() * (count - 5));
  var startY = boss.y + BOSS_H;
  var flight = Math.max(0.6, (player.y - startY) / (BOSS_ORB_SPEED * sizeScale()));
  for (var i = 0; i < count; i++) {
    if (i === gap || i === gap + 1) {
      continue;
    }
    var aimX = (viewWidth * (i + 0.5)) / count;
    addBossBullet(boss.x, (aimX - boss.x) / flight, BOSS_ORB_SPEED, bossPalette().G);
  }
  addFlash(boss.x, startY, 30, bossPalette().G, 0.2);
  playTone(240, 0.2, 'triangle', 0.05, 0, 480);
}

// Lightning columns: marked on the floor first, then the bolt falls. count 1 = on the player,
// 2 = on the player and beside it, 3 = on the player and both sides (step aside into a gap)
function bossStrike(count) {
  var xs = [player.x];
  if (count === 2) {
    xs.push(player.x + (player.x < viewWidth / 2 ? 1 : -1) * BOSS_STRIKE_SPACING);
  } else if (count === 3) {
    xs.push(player.x - BOSS_STRIKE_SPACING, player.x + BOSS_STRIKE_SPACING);
  }
  for (var i = 0; i < xs.length; i++) {
    var x = Math.max(BOSS_STRIKE_WIDTH / 2, Math.min(viewWidth - BOSS_STRIKE_WIDTH / 2, xs[i]));
    boss.strikes.push({ x: x, state: 'warn', timer: BOSS_STRIKE_WARN, hit: false });
  }
  playLaserChargeSound();
}

function startStream(kind, count, gap) {
  boss.stream = { kind: kind, left: count, count: count, gap: gap, timer: 0, dir: Math.random() < 0.5 ? -1 : 1 };
}

function bossAttack(name) {
  switch (name) {
    case 'fan3': bossFan([-60, 0, 60]); break;
    case 'fan5': bossFan([-110, -55, 0, 55, 110]); break;
    case 'aimed3': {
      var aim = aimedVx(boss.x, boss.y + BOSS_H);
      bossFan([aim - 45, aim, aim + 45]);
      break;
    }
    case 'aimed2':
      for (var side = 0; side < 2; side++) {
        var cx = bossCannonX(side);
        addEnemyBullet(cx, boss.y + BOSS_H - BOSS_PIXEL, aimedVx(cx, boss.y + BOSS_H), bossColor());
        addFlash(cx, boss.y + BOSS_H, 14, bossColor(), 0.12);
      }
      break;
    case 'sweep': startStream('sweep', BOSS_SWEEP_COUNT, BOSS_SWEEP_GAP); return;
    case 'wave': startStream('wave', 12, 0.08); return;
    case 'laser': startBossLaser(false); return;
    case 'twinlaser': startBossLaser(true); return;
    case 'strike': bossStrike(1); return;
    case 'strike2': bossStrike(2); return;
    case 'strike3': bossStrike(3); return;
    case 'ring': bossRing(); return;
    case 'wall': bossWall(); return;
  }
  playTone(140, 0.12, 'sawtooth', 0.045);
}

function bossFire() {
  var cycle = boss.type.attacks[boss.phase - 1];
  bossAttack(cycle[boss.volley % cycle.length]);
  boss.volley += 1;
}

// sweep: a stream that sweeps from one side to the other (the gap moves, the player has to follow it)
// wave: a stream that swings left and right like a pendulum
function updateBossStream(dt) {
  var st = boss.stream;
  if (!st) {
    return;
  }
  st.timer -= dt;
  if (st.timer > 0) {
    return;
  }
  st.timer = st.gap;
  var k = st.count - st.left;
  if (st.kind === 'sweep') {
    var vx = st.dir * (-140 + (280 * k) / (st.count - 1));
    addEnemyBullet(bossCannonX(st.dir > 0 ? 0 : 1), boss.y + BOSS_H - BOSS_PIXEL, vx, bossColor());
    playTone(260 + k * 30, 0.04, 'square', 0.025);
  } else {
    addBossBullet(boss.x, st.dir * 150 * Math.sin(k * 0.75), ENEMY_BULLET_SPEED * 1.1, bossPalette().Y);
    playTone(500 + (k % 4) * 80, 0.03, 'square', 0.02);
  }
  st.left -= 1;
  if (st.left <= 0) {
    boss.stream = null;
  }
}

// One laser aims at the cannon nearest to the player; a twin laser burns from both cannons (stay between or outside)
function startBossLaser(twin) {
  var nearSide = player.x < boss.x ? 0 : 1;
  var sides = twin ? [0, 1] : [nearSide];
  for (var i = 0; i < sides.length; i++) {
    boss.lasers.push({ x: bossCannonX(sides[i]), side: sides[i], state: 'warn', timer: BOSS_LASER_WARN, hit: false });
  }
  playLaserChargeSound();
}

// Damage from a beam or a bolt (once per beam)
function beamHits(x, width) {
  return dashInvuln <= 0 && Math.abs(player.x - x) < width / 2 + SHIP_HIT_W / 2;
}

function hurtByBeam() {
  burst(player.x, player.y, '#ff6b86');
  loseHp(ENEMY_BULLET_DAMAGE);
  if (currentState !== STATE_GAME_OVER) {
    grantHitInvuln();
  }
}

function updateBossLasers(dt) {
  var keep = [];
  for (var i = 0; i < boss.lasers.length; i++) {
    var laser = boss.lasers[i];
    laser.x = bossCannonX(laser.side); // the beam stays on its cannon (the boss holds still while it fires)
    laser.timer -= dt;
    if (laser.state === 'warn') {
      if (laser.timer <= 0) {
        laser.state = 'fire';
        laser.timer = BOSS_LASER_TIME;
        if (i === 0) {
          playLaserFireSound();
          addShake(4, BOSS_LASER_TIME);
        }
      }
      keep.push(laser);
      continue;
    }
    // burning: sparks where it touches the bottom, damage once if the ship is inside the beam
    if (Math.random() < 0.7) {
      addParticle('spark', laser.x + (Math.random() - 0.5) * BOSS_LASER_WIDTH, viewHeight - 2,
        (Math.random() - 0.5) * 200, -80 - Math.random() * 120, 0.3, bossPalette().L, 2, 2, 200);
    }
    if (!laser.hit && beamHits(laser.x, BOSS_LASER_WIDTH)) {
      laser.hit = true;
      hurtByBeam();
      if (currentState === STATE_GAME_OVER) {
        return;
      }
    }
    if (laser.timer > 0) {
      keep.push(laser);
    }
  }
  boss.lasers = keep;
}

function updateBossStrikes(dt) {
  var keep = [];
  for (var i = 0; i < boss.strikes.length; i++) {
    var s = boss.strikes[i];
    s.timer -= dt;
    if (s.state === 'warn') {
      if (s.timer <= 0) {
        s.state = 'fire';
        s.timer = BOSS_STRIKE_TIME;
        addFlash(s.x, viewHeight - 8, 40, '#ffffff', 0.2);
        for (var p = 0; p < fxBudget(6); p++) {
          addParticle('spark', s.x, viewHeight - 4, (Math.random() - 0.5) * 260, -100 - Math.random() * 200, 0.35, '#ffe14d', 2, 2, 300);
        }
        if (i === 0) {
          playNoise(0.3, 0.12, 'bandpass', 2400, 300, 0);
          addShake(3, 0.15);
        }
      }
      keep.push(s);
      continue;
    }
    if (!s.hit && beamHits(s.x, BOSS_STRIKE_WIDTH)) {
      s.hit = true;
      hurtByBeam();
      if (currentState === STATE_GAME_OVER) {
        return;
      }
    }
    if (s.timer > 0) {
      keep.push(s);
    }
  }
  boss.strikes = keep;
}

// Something that is aiming or burning: the boss holds still meanwhile
function bossBusy() {
  return boss.lasers.length > 0;
}

function spawnBoss() {
  var type = currentBossType();
  var hp = Math.round(BOSS_HP * (gameMode === MODE_ENDLESS || !currentStage ? 1 : worldTuning(currentStage.worldId).bossHp));
  boss = {
    type: type,
    x: viewWidth / 2,
    y: -BOSS_H - 10,
    hp: hp,
    maxHp: hp,
    hpLag: hp,        // the white trail on the life bar
    phase: 1,
    state: 'enter',   // enter -> fight -> dying
    fireTimer: 1,
    swayPhase: 0,
    flash: 0,
    volley: 0,
    dyingTimer: 0,
    blastTimer: 0,
    phasePause: 0,
    stream: null,
    lasers: [],
    strikes: [],
    alpha: 1,         // the fox fades while it blinks
    blink: null,      // { state: 'out' | 'in', timer, toX }
    blinkTimer: type.blink ? type.blink[0] : 0,
    core: 0,          // seconds the core stays open (a correct answer opens it)
    coreTold: false,  // the 'CORE OPEN' hint was shown
    chip: 0,          // damage of ordinary bullets not yet shown as a number
    chipTimer: 0
  };
  showToast('WARNING: ' + type.name + ' APPROACHING', '#ff6b86');
  musicPlay('boss');
  playBossWarningSound();
  setBackdropTheme(4);
  backdropWarp(0.6);
}

// Kitsune: fade out, jump to another spot (far enough from the old one), fade in
function updateBossBlink(dt) {
  if (boss.blink) {
    boss.blink.timer -= dt;
    var t = Math.max(0, boss.blink.timer / BOSS_BLINK_FADE);
    if (boss.blink.state === 'out') {
      boss.alpha = t;
      if (boss.blink.timer <= 0) {
        explodeFx(boss.x, boss.y + BOSS_H / 2, [bossPalette().G, bossPalette().L], 0.6, bossPalette().G);
        boss.x = boss.blink.toX;
        boss.blink = { state: 'in', timer: BOSS_BLINK_FADE };
        addRing(boss.x, boss.y + BOSS_H / 2, 70, bossPalette().G, 0.35, 3);
        playTone(880, 0.12, 'triangle', 0.05, 0, 1320);
      }
    } else {
      boss.alpha = 1 - t;
      if (boss.blink.timer <= 0) {
        boss.blink = null;
        boss.alpha = 1;
      }
    }
    return true;
  }
  boss.blinkTimer -= dt;
  if (boss.blinkTimer <= 0 && !bossBusy() && !boss.stream) {
    var half = BOSS_W / 2 + 6;
    var toX = boss.x;
    for (var tries = 0; tries < 6 && Math.abs(toX - boss.x) < viewWidth * 0.25; tries++) {
      toX = half + Math.random() * Math.max(1, viewWidth - half * 2);
    }
    boss.blink = { state: 'out', timer: BOSS_BLINK_FADE, toX: toX };
    boss.blinkTimer = boss.type.blink[boss.phase - 1];
    playTone(1320, 0.1, 'triangle', 0.04, 0, 660);
  }
  return false;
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
      addRing(boss.x, boss.y + BOSS_H / 2, 140, boss.type.colors[0].C, 0.6, 4);
      addShake(5, 0.3);
      playTone(70, 0.5, 'sawtooth', 0.07, 0, 50);
    }
    return;
  }
  if (boss.state === 'dying') {
    boss.dyingTimer -= dt;
    boss.blastTimer -= dt;
    boss.alpha = 1;
    var last = boss.type.colors[2];
    if (boss.blastTimer <= 0) {
      // chain explosions across the hull
      boss.blastTimer = 0.11 + Math.random() * 0.08;
      explodeFx(boss.x + (Math.random() - 0.5) * BOSS_W * 0.9, boss.y + Math.random() * BOSS_H, [last.R, last.D, last.L, '#5b6578'], 1.1, Math.random() < 0.5 ? '#ffd21f' : '#ff9a3c');
      playExplosionSound(1);
      addShake(5, 0.15);
    }
    boss.y += 10 * dt; // sinks while it breaks apart
    if (boss.dyingTimer <= 0) {
      bigExplosionFx(boss.x, boss.y + BOSS_H / 2, [last.R, last.L, '#ffd21f', '#5b6578', '#ffffff']);
      addKanjiPop(boss.type.glyph, 'DEFEATED', boss.x, boss.y + BOSS_H / 2, '#ffd21f');
      playExplosionSound(3);
      addShake(SHAKE_BOSS_DOWN, SHAKE_BOSS_DOWN_TIME);
      hitStop(HITSTOP_BOSS_DOWN);
      boss = null;
      waveState.phase = 'clearing'; // nothing is left on screen: checkWaveCleared completes the stage
    }
    return;
  }
  // Small bullet damage is added up and shown as one number now and then (not one number per bullet)
  boss.chipTimer -= dt;
  if (boss.chipTimer <= 0 && boss.chip >= 1) {
    addFloater(boss.x + (Math.random() - 0.5) * BOSS_W * 0.6, boss.y + BOSS_H + 4, '-' + Math.round(boss.chip), '#c8d0e0');
    boss.chip = 0;
    boss.chipTimer = BOSS_CHIP_TICK;
  }
  if (boss.phasePause > 0) {
    boss.phasePause -= dt;
    return;
  }
  updateBossStream(dt);
  updateBossLasers(dt);
  if (currentState !== STATE_PLAYING || !boss) {
    return;
  }
  updateBossStrikes(dt);
  if (currentState !== STATE_PLAYING || !boss) {
    return;
  }
  var blinking = boss.type.move === 'blink' && updateBossBlink(dt);
  if (!bossBusy() && !blinking) {
    // sway left and right around the centre (the fox sways gently around the spot it blinked to)
    var sway = boss.type.sway[boss.phase - 1];
    boss.swayPhase += dt * speedFactor * sway;
    if (boss.type.move === 'blink') {
      boss.x += Math.cos(boss.swayPhase) * 30 * sway * dt;
      boss.x = Math.max(BOSS_W / 2 + 4, Math.min(viewWidth - BOSS_W / 2 - 4, boss.x));
    } else {
      var amplitude = Math.max(0, (viewWidth - BOSS_W) / 2 - 6);
      boss.x = viewWidth / 2 + amplitude * Math.sin(boss.swayPhase);
    }
    boss.core = Math.max(0, boss.core - dt);
    boss.fireTimer -= dt * speedFactor;
    if (boss.fireTimer <= 0 && !boss.stream) {
      bossFire();
      boss.fireTimer = boss.type.interval[boss.phase - 1];
    }
  }
  // a damaged boss smokes; in the last phase it also throws sparks
  if (boss.phase >= 2 && Math.random() < dt * (boss.phase === 2 ? 6 : 14)) {
    addParticle('smoke', boss.x + (Math.random() - 0.5) * BOSS_W * 0.8, boss.y + BOSS_H * (0.3 + Math.random() * 0.5),
      (Math.random() - 0.5) * 16, -24, 0.8, '#4a4a5e', 6, 1, 0);
  }
  if (boss.phase === 3 && Math.random() < dt * 8) {
    addParticle('spark', boss.x + (Math.random() - 0.5) * BOSS_W, boss.y + Math.random() * BOSS_H,
      (Math.random() - 0.5) * 160, -60 - Math.random() * 60, 0.35, bossPalette().C, 2, 2, 260);
  }
}

// Clears every running or charging attack (phase change, defeat, bomb)
function cancelBossAttacks() {
  boss.lasers = [];
  boss.strikes = [];
  boss.stream = null;
}

// A correct answer opens the armour: for BOSS_CORE_TIME seconds bullets do real damage
function openBossCore() {
  if (!boss || boss.state !== 'fight') {
    return;
  }
  boss.core = BOSS_CORE_TIME;
  addRing(boss.x, boss.y + BOSS_H * 0.5, 60, bossPalette().C, 0.4, 3);
  if (!boss.coreTold) {
    boss.coreTold = true;
    showBanner('CORE OPEN', 'SHOOT THE BOSS NOW', bossPalette().C, 1.2);
  }
}

// A wrong answer lets the boss repair itself a little, but never back into an earlier phase. The core closes.
function repairBoss() {
  if (!boss || boss.state !== 'fight') {
    return;
  }
  boss.core = 0;
  var top = boss.maxHp * (boss.phase === 1 ? 1 : boss.phase === 2 ? 0.66 : 0.33);
  var healed = Math.min(BOSS_WRONG_REPAIR, top - boss.hp);
  if (healed > 0) {
    boss.hp += healed;
    addFloater(boss.x, boss.y + BOSS_H, 'BOSS +' + Math.round(healed), '#ff6b86');
  }
}

// big = true for answers and bombs (sparks + sound + a number), false for ordinary bullets (added to the chip number)
function damageBoss(amount, big) {
  if (!boss || boss.state !== 'fight') {
    return;
  }
  boss.hp -= amount;
  boss.flash = big ? 0.14 : 0.05;
  if (big) {
    explodeFx(boss.x + (Math.random() - 0.5) * BOSS_W * 0.4, boss.y + BOSS_H * 0.6, [bossPalette().R, bossPalette().L], 1, '#ffd21f');
    addFloater(boss.x, boss.y + BOSS_H, '-' + Math.round(amount), '#ffd21f');
    playTone(220, 0.08, 'square', 0.06);
    playExplosionSound(1);
  } else {
    boss.chip += amount;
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
    boss.volley = 0;
    boss.fireTimer = Math.min(boss.fireTimer, 1);
    boss.phasePause = BOSS_PHASE_PAUSE;
    boss.blink = null;
    boss.alpha = 1;
    cancelBossAttacks();
    enemyBullets = []; // the phase shockwave clears every enemy shot: a fair restart
    addRing(boss.x, boss.y + BOSS_H / 2, Math.max(viewWidth, viewHeight), bossPalette().R, 0.8, 5);
    flashScreen('255, 255, 255', 0.3, 0.3);
    hitStop(HITSTOP_PHASE);
    addShake(7, 0.4);
    showBanner('PHASE ' + phase, boss.type.taunts[phase - 2], bossPalette().R, 1.4);
    buzz(90);
    playTone(110, 0.35, 'sawtooth', 0.07, 0, 60);
    playTone(220, 0.2, 'square', 0.05, 0.2, 440);
  }
}

function defeatBoss() {
  boss.state = 'dying';
  boss.dyingTimer = BOSS_DYING_TIME;
  boss.blastTimer = 0;
  boss.blink = null;
  cancelBossAttacks();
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
  showBanner(boss.type.down, '+' + BOSS_DEFEAT_BONUS, '#ffd21f', 1.8);
  musicStop();
  buzz([60, 40, 120]);
  medalsOnBossDefeated(boss.type.id);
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
  buzz(70);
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
  if (boss && boss.state === 'fight') {
    cancelBossAttacks(); // the blast also breaks charging lasers and lightning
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
