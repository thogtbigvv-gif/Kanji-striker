'use strict';
/* js/fx.js - visual effects system (v0.14.0): cached pixel sprites, particles (sparks, debris, smoke),
   shockwave rings, light flashes, explosions, hit-stop, kanji pop-ups and big combo callouts.
   Load after audio.js (and before enemies.js, which calls burst / explosions).
   Everything is budgeted by MAX_PARTICLES (config.js) so a busy endless wave never slows a weak phone. */

// ---------- Effect state ----------
var renderDpr = 1;          // device pixel ratio the canvas is drawn at (set by resizeCanvas)
var fxRings = [];           // shockwaves: { x, y, r, maxR, life, max, color, width }
var fxFlashes = [];         // round light flashes: { x, y, r, life, max, color }
var kanjiPops = [];         // a kanji that grows and fades where it was shot: { text, sub, x, y, life, max, color }
var fxBanner = null;        // big centre callout (combo milestones, phase changes): { text, sub, color, life, max }
var hitStopTimer = 0;       // seconds the battle is frozen (hit-stop)
var muzzleTimer = 0;        // seconds left of the muzzle flash on the ship's cannons
var screenTint = { color: '255, 255, 255', life: 0, max: 1, strength: 0 }; // full-screen flash
var MAX_RINGS = 16;
var MAX_FLASHES = 16;
var MAX_KANJI_POPS = 6;

// ---------- Cached pixel sprites ----------
// A pixel sprite (rows of characters + palette) is painted ONCE into a small canvas at the real screen
// resolution and then copied with drawImage: far fewer draw calls than one fillRect per pixel every frame.
var spriteCache = new Map();
var spriteCacheDpr = 0;

function getSpriteCanvas(rows, palette, size) {
  if (spriteCacheDpr !== renderDpr) {
    spriteCache = new Map();
    spriteCacheDpr = renderDpr;
  }
  var byRows = spriteCache.get(rows);
  if (!byRows) {
    byRows = new Map();
    spriteCache.set(rows, byRows);
  }
  var bySize = byRows.get(palette);
  if (!bySize) {
    bySize = {};
    byRows.set(palette, bySize);
  }
  var made = bySize[size];
  if (made) {
    return made;
  }
  var cols = rows[0].length;
  var c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(cols * size * renderDpr));
  c.height = Math.max(1, Math.round(rows.length * size * renderDpr));
  var g = c.getContext('2d');
  var flat = typeof palette === 'string';
  if (flat) {
    g.fillStyle = palette;
  }
  for (var row = 0; row < rows.length; row++) {
    for (var col = 0; col < rows[row].length; col++) {
      var key = rows[row][col];
      if (key === '.') {
        continue;
      }
      if (!flat) {
        g.fillStyle = palette[key] || '#ff00ff';
      }
      var x0 = Math.round(col * size * renderDpr);
      var y0 = Math.round(row * size * renderDpr);
      var x1 = Math.round((col + 1) * size * renderDpr);
      var y1 = Math.round((row + 1) * size * renderDpr);
      g.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
  }
  bySize[size] = c;
  return c;
}

// Pixel-art sprite: rows of characters where '.' is empty. palette = object (character -> colour) or one flat colour.
function drawSprite(rows, palette, left, top, size) {
  var c = getSpriteCanvas(rows, palette, size);
  ctx.drawImage(c, left, top, rows[0].length * size, rows.length * size);
}

// ---------- Particles ----------
// types: 'spark' (a glowing streak along its motion), 'px' (a pixel square), 'debris' (a falling hull piece),
//        'smoke' (a soft grey puff that grows), 'ember' (a tiny glowing dot that rises)
function addParticle(type, x, y, vx, vy, life, color, size, drag, grav) {
  if (particles.length >= MAX_PARTICLES) {
    return null;
  }
  var p = { type: type, x: x, y: y, vx: vx, vy: vy, life: life, max: life, color: color,
    size: size || 2, drag: drag || 0, grav: grav || 0 };
  particles.push(p);
  return p;
}

// How many pieces an effect may use right now (fewer when the screen is already busy)
function fxBudget(count) {
  if (particles.length > MAX_PARTICLES * PARTICLE_BUDGET_SOFT) {
    return Math.max(2, Math.round(count * 0.4));
  }
  return count;
}

function addRing(x, y, maxR, color, life, width) {
  if (fxRings.length >= MAX_RINGS) {
    fxRings.shift();
  }
  fxRings.push({ x: x, y: y, r: 2, maxR: maxR, life: life, max: life, color: color, width: width || 3 });
}

function addFlash(x, y, r, color, life) {
  if (fxFlashes.length >= MAX_FLASHES) {
    fxFlashes.shift();
  }
  fxFlashes.push({ x: x, y: y, r: r, life: life, max: life, color: color });
}

// Small spark burst (kept under its old name: many places use it)
function burst(x, y, color) {
  var n = fxBudget(10);
  for (var i = 0; i < n; i++) {
    var angle = Math.random() * Math.PI * 2;
    var speed = 60 + Math.random() * 160;
    addParticle(i % 3 === 0 ? 'px' : 'spark', x, y, Math.cos(angle) * speed, Math.sin(angle) * speed,
      0.25 + Math.random() * 0.3, color, 2, 3, 0);
  }
}

// A bullet hits something: a few short sparks thrown back toward the shooter and a tiny flash
function impactFx(x, y, color) {
  var n = fxBudget(5);
  for (var i = 0; i < n; i++) {
    var angle = Math.PI / 2 + (Math.random() - 0.5) * 2.2; // mostly downwards (back toward the ship)
    var speed = 90 + Math.random() * 140;
    addParticle('spark', x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 0.18 + Math.random() * 0.12, color, 1.5, 4, 0);
  }
  addFlash(x, y, 10, color, 0.08);
}

// A ship is destroyed: flash, shockwave, hull debris in the ship's own colours, sparks and a little smoke.
// colors = list of hull colours; scale = size of the ship (1 = normal)
function explodeFx(x, y, colors, scale, accent) {
  var s = scale || 1;
  var hot = accent || '#ffd21f';
  addFlash(x, y, 34 * s, hot, 0.16);
  addRing(x, y, 34 * s, hot, 0.32, 3);
  var i;
  var debris = fxBudget(Math.round(9 * s));
  for (i = 0; i < debris; i++) {
    var a = Math.random() * Math.PI * 2;
    var sp = 50 + Math.random() * 150 * s;
    addParticle('debris', x + (Math.random() - 0.5) * 16 * s, y + (Math.random() - 0.5) * 10 * s,
      Math.cos(a) * sp, Math.sin(a) * sp - 30, 0.5 + Math.random() * 0.45, colors[i % colors.length],
      Math.random() < 0.3 ? 4 : 3, 2.2, 160);
  }
  var sparks = fxBudget(Math.round(12 * s));
  for (i = 0; i < sparks; i++) {
    var b = Math.random() * Math.PI * 2;
    var sp2 = 120 + Math.random() * 240;
    addParticle('spark', x, y, Math.cos(b) * sp2, Math.sin(b) * sp2, 0.22 + Math.random() * 0.25, i % 2 ? hot : '#ffffff', 2, 3.5, 0);
  }
  var smoke = fxBudget(Math.round(3 * s));
  for (i = 0; i < smoke; i++) {
    addParticle('smoke', x + (Math.random() - 0.5) * 14 * s, y + (Math.random() - 0.5) * 10 * s,
      (Math.random() - 0.5) * 30, -10 - Math.random() * 25, 0.6 + Math.random() * 0.4, '#4a4a5e', 6 * s, 1.5, 0);
  }
}

// A kanji ship is destroyed: debris in its own hull colours, accent = colour of the answer (green right, red wrong)
function explodeEnemyFx(enemy, accent) {
  var def = ENEMY_KINDS[enemy.kind] || ENEMY_KINDS.normal;
  explodeFx(enemy.x, enemy.y + enemy.h / 2, [def.colors.B, def.colors.L, def.colors.D, '#0e1120'], def.scale, accent);
}

// A critical (quick recall) answer: a white star burst with cross-shaped rays, two rings and a faint gold flash
function critFx(x, y) {
  addFlash(x, y, 56, '#ffffff', 0.18);
  addRing(x, y, 70, '#ffffff', 0.35, 4);
  addRing(x, y, 110, '#ffd21f', 0.55, 2);
  var rays = fxBudget(16);
  for (var i = 0; i < rays; i++) {
    var a = (i / rays) * Math.PI * 2;
    var sp = i % 4 === 0 ? 420 : 200 + Math.random() * 80; // four long rays make a star shape
    addParticle('spark', x, y, Math.cos(a) * sp, Math.sin(a) * sp, 0.3, i % 2 ? '#ffd21f' : '#ffffff', 2.5, 4, 0);
  }
  flashScreen('255, 220, 120', 0.12, 0.2);
  playCritSound();
  buzz(15);
}

// The boss blows up: several explosions, a huge ring and a white-out
function bigExplosionFx(x, y, colors) {
  explodeFx(x, y, colors, 2.4, '#ffffff');
  addRing(x, y, Math.max(viewWidth, viewHeight) * 0.75, '#ffd21f', 0.9, 6);
  addRing(x, y, 160, '#ffffff', 0.5, 4);
  flashScreen('255, 255, 255', 0.55, 0.7);
}

function flashScreen(rgb, strength, time) {
  if (reduceMotion) {
    strength = Math.min(strength, 0.25); // a gentler flash when the device asks for less motion
  }
  if (screenTint.life > 0 && screenTint.strength * (screenTint.life / screenTint.max) > strength) {
    return;
  }
  screenTint.color = rgb;
  screenTint.strength = strength;
  screenTint.life = time;
  screenTint.max = time;
}

function hitStop(time) {
  hitStopTimer = Math.max(hitStopTimer, time);
}

// The kanji (and its meaning) grows and fades where it was answered: the glyph is the reward the player sees
function addKanjiPop(text, sub, x, y, color) {
  if (kanjiPops.length >= MAX_KANJI_POPS) {
    kanjiPops.shift();
  }
  kanjiPops.push({ text: text, sub: sub || '', x: x, y: y, life: 0.9, max: 0.9, color: color });
}

function showBanner(text, sub, color, time) {
  fxBanner = { text: text, sub: sub || '', color: color, life: time || 1.1, max: time || 1.1 };
}

// Combo callout at 5, 10, 15, 20, 30, 40, 50 and then every 25
function isComboMilestone(n) {
  return COMBO_MILESTONES.indexOf(n) !== -1 || (n > 50 && n % 25 === 0);
}

function clearFx() {
  fxRings = [];
  fxFlashes = [];
  kanjiPops = [];
  fxBanner = null;
  hitStopTimer = 0;
  muzzleTimer = 0;
  screenTint.life = 0;
}

// ---------- Update (runs every frame, also during the game over / stage clear screens) ----------
function updateFx(dt) {
  var n = 0;
  var i;
  for (i = 0; i < particles.length; i++) {
    var p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      continue;
    }
    if (p.drag > 0) {
      var k = Math.exp(-p.drag * dt);
      p.vx *= k;
      p.vy *= k;
    }
    p.vy += p.grav * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    particles[n++] = p;
  }
  particles.length = n;

  n = 0;
  for (i = 0; i < fxRings.length; i++) {
    var r = fxRings[i];
    r.life -= dt;
    if (r.life > 0) {
      var t = 1 - r.life / r.max;
      r.r = 2 + (r.maxR - 2) * (1 - (1 - t) * (1 - t)); // eases out
      fxRings[n++] = r;
    }
  }
  fxRings.length = n;

  n = 0;
  for (i = 0; i < fxFlashes.length; i++) {
    fxFlashes[i].life -= dt;
    if (fxFlashes[i].life > 0) {
      fxFlashes[n++] = fxFlashes[i];
    }
  }
  fxFlashes.length = n;

  n = 0;
  for (i = 0; i < kanjiPops.length; i++) {
    kanjiPops[i].life -= dt;
    kanjiPops[i].y -= 28 * dt;
    if (kanjiPops[i].life > 0) {
      kanjiPops[n++] = kanjiPops[i];
    }
  }
  kanjiPops.length = n;

  if (fxBanner) {
    fxBanner.life -= dt;
    if (fxBanner.life <= 0) {
      fxBanner = null;
    }
  }
  if (muzzleTimer > 0) {
    muzzleTimer -= dt;
  }
  if (screenTint.life > 0) {
    screenTint.life -= dt;
  }
}

// ---------- Drawing ----------
// Particles, rings and flashes are drawn with additive light ('lighter'), smoke and debris normally.
function drawParticles() {
  var i;
  var p;
  var a;
  // solid pieces first
  for (i = 0; i < particles.length; i++) {
    p = particles[i];
    a = p.life / p.max;
    if (p.type === 'smoke') {
      ctx.globalAlpha = 0.35 * a;
      ctx.fillStyle = p.color;
      var sz = p.size * (1.8 - a);
      ctx.beginPath();
      ctx.arc(p.x, p.y, sz, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'debris') {
      ctx.globalAlpha = Math.min(1, a * 1.6);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x - p.size / 2), Math.round(p.y - p.size / 2), p.size, p.size);
    }
  }
  ctx.globalCompositeOperation = 'lighter';
  for (i = 0; i < particles.length; i++) {
    p = particles[i];
    a = p.life / p.max;
    if (p.type === 'spark') {
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
      ctx.stroke();
    } else if (p.type === 'px' || p.type === 'ember') {
      ctx.globalAlpha = Math.min(1, a * 1.5);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }
  for (i = 0; i < fxFlashes.length; i++) {
    var f = fxFlashes[i];
    var fa = f.life / f.max;
    var g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
    g.addColorStop(0, 'rgba(255,255,255,' + (0.9 * fa) + ')');
    g.addColorStop(0.35, hexToRgba(f.color, 0.55 * fa));
    g.addColorStop(1, hexToRgba(f.color, 0));
    ctx.globalAlpha = 1;
    ctx.fillStyle = g;
    ctx.fillRect(f.x - f.r, f.y - f.r, f.r * 2, f.r * 2);
  }
  for (i = 0; i < fxRings.length; i++) {
    var r = fxRings[i];
    ctx.globalAlpha = Math.max(0, r.life / r.max);
    ctx.strokeStyle = r.color;
    ctx.lineWidth = Math.max(1, r.width * (r.life / r.max));
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}

// '#rrggbb' -> 'rgba(r, g, b, a)' (cached, it is called for every flash every frame)
var rgbCache = {};
function hexToRgba(hex, alpha) {
  var rgb = rgbCache[hex];
  if (!rgb) {
    var v = parseInt(hex.slice(1), 16);
    if (hex.length === 4) {
      var r4 = (v >> 8) & 15;
      var g4 = (v >> 4) & 15;
      var b4 = v & 15;
      rgb = (r4 * 17) + ',' + (g4 * 17) + ',' + (b4 * 17);
    } else {
      rgb = ((v >> 16) & 255) + ',' + ((v >> 8) & 255) + ',' + (v & 255);
    }
    rgbCache[hex] = rgb;
  }
  return 'rgba(' + rgb + ',' + Math.max(0, Math.min(1, alpha)) + ')';
}

function drawKanjiPops() {
  if (kanjiPops.length === 0) {
    return;
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (var i = 0; i < kanjiPops.length; i++) {
    var k = kanjiPops[i];
    var t = 1 - k.life / k.max;
    var grow = 1 + 0.9 * (1 - Math.pow(1 - Math.min(1, t * 2.2), 3));
    var x = Math.max(30, Math.min(viewWidth - 30, k.x));
    ctx.globalAlpha = Math.min(1, k.life / 0.35);
    ctx.font = 'bold ' + Math.round(26 * grow) + 'px ' + KANJI_FONT;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText(k.text, x + 2, k.y + 2);
    ctx.fillStyle = k.color;
    ctx.fillText(k.text, x, k.y);
    if (k.sub) {
      ctx.font = 'bold 12px ' + KANJI_FONT;
      drawShadowText(k.sub, x, k.y + 18 * grow, '#ffffff', 1, 140);
    }
  }
  ctx.globalAlpha = 1;
}

function drawBanner() {
  if (!fxBanner) {
    return;
  }
  var b = fxBanner;
  var t = 1 - b.life / b.max;
  var pop = t < 0.15 ? 0.6 + (t / 0.15) * 0.55 : t < 0.25 ? 1.15 - ((t - 0.15) / 0.1) * 0.15 : 1;
  var alpha = Math.min(1, b.life / 0.3);
  var cy = viewHeight * 0.33;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(viewWidth / 2, cy);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  // a light band behind the text
  var band = ctx.createLinearGradient(-viewWidth / 2, 0, viewWidth / 2, 0);
  band.addColorStop(0, hexToRgba(b.color, 0));
  band.addColorStop(0.5, hexToRgba(b.color, 0.22));
  band.addColorStop(1, hexToRgba(b.color, 0));
  ctx.fillStyle = band;
  ctx.fillRect(-viewWidth / 2, -22, viewWidth, b.sub ? 58 : 44);
  ctx.font = monoFont(30);
  drawShadowText(b.text, 0, 0, b.color, 3);
  if (b.sub) {
    ctx.font = monoFont(12);
    drawShadowText(b.sub, 0, 26, '#ffffff', 1);
  }
  ctx.restore();
}

function drawScreenTint() {
  if (screenTint.life <= 0) {
    return;
  }
  ctx.fillStyle = 'rgba(' + screenTint.color + ',' + (screenTint.strength * (screenTint.life / screenTint.max)) + ')';
  ctx.fillRect(-24, -24, viewWidth + 48, viewHeight + 48);
}
