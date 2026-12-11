'use strict';
/* js/backdrop.js - the living space behind the battle (v0.14.0).
   Layers, back to front: deep-space gradient, a dithered pixel nebula, far twinkling stars, a distant pixel planet
   with a ring, mid stars, near star streaks. Every layer scrolls at its own speed (parallax).
   The nebula and the planet are painted ONCE into small canvases and then only copied, so the backdrop costs
   a handful of draw calls per frame. Each world / stage / endless wave picks a colour theme.
   Load after fx.js. */

var BACKDROP_THEMES = [
  { // violet nebula, blue planet
    top: '#07061a', bottom: '#020206',
    nebula: ['#5b2a9a', '#c0397a', '#1f4fa8'],
    planet: { light: '#9fd0ff', base: '#4a7fd8', dark: '#1d2f7a', band: '#6a9cff', ring: '#c9d8ff' }
  },
  { // teal nebula, amber planet
    top: '#031414', bottom: '#020507',
    nebula: ['#0f6a6a', '#2a8a5a', '#1a3f8a'],
    planet: { light: '#ffe3a1', base: '#e09a3a', dark: '#7a3a12', band: '#f0b860', ring: '#ffd9a0' }
  },
  { // crimson nebula, ice planet
    top: '#16040c', bottom: '#050204',
    nebula: ['#8a1a3a', '#c0502a', '#4a1a7a'],
    planet: { light: '#e8fbff', base: '#8ad0e0', dark: '#2a6070', band: '#b0e8f0', ring: '#ffffff' }
  },
  { // green nebula, purple planet
    top: '#061208', bottom: '#020503',
    nebula: ['#2a7a3a', '#5a9a1a', '#1a5a6a'],
    planet: { light: '#e0c0ff', base: '#9b6bff', dark: '#3a1a7a', band: '#c09aff', ring: '#ffd21f' }
  },
  { // boss: blood red
    top: '#1a0306', bottom: '#060102',
    nebula: ['#a01030', '#ff4d6d', '#5a0a3a'],
    planet: { light: '#ffd0a0', base: '#d04a2a', dark: '#5a1008', band: '#ff7a4a', ring: '#ffb0a0' }
  }
];
var BACKDROP_NEBULA_SCALE = 3;   // the nebula is painted at 1/3 size and scaled up: chunky retro pixels
var BACKDROP_PLANET_PIXEL = 3;   // one planet pixel = 3 screen pixels

var backdrop = {
  theme: 0,
  far: [],
  mid: [],
  near: [],
  nebula: null,
  nebulaH: 0,
  nebulaY: 0,
  planet: null,
  planetX: 0,
  planetY: 0,
  planetSize: 0,
  boost: 0,      // 0..1: warp speed (stars stretch into streaks) at the start of a wave
  time: 0,
  w: 0,
  h: 0
};

// The theme for the current run: world + stage in the campaign, the wave number in endless, red for a boss wave
function pickBackdropTheme() {
  var def = stageWaves && stageWaves[waveState.index];
  if (def && def.boss) {
    return 4;
  }
  if (gameMode === MODE_ENDLESS) {
    return Math.floor(waveState.index / 2) % 4;
  }
  if (currentStage) {
    return (currentStage.worldId - 1 + currentStage.number - 1) % 4;
  }
  return 0;
}

function makeStar(layer, w, h) {
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    tw: Math.random() * Math.PI * 2,     // twinkle phase
    ts: 1 + Math.random() * 3,           // twinkle speed
    c: layer === 0 ? (Math.random() < 0.3 ? '#9cc9ff' : Math.random() < 0.5 ? '#ffe7b0' : '#ffffff') : '#ffffff'
  };
}

// 4x4 ordered dither matrix (Bayer), values 0..15
var BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function buildNebula(theme, w, h) {
  var sw = Math.max(8, Math.ceil(w / BACKDROP_NEBULA_SCALE));
  var sh = Math.max(8, Math.ceil(h / BACKDROP_NEBULA_SCALE));
  var c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  var g = c.getContext('2d');
  var blobs = 7;
  for (var i = 0; i < blobs; i++) {
    var color = theme.nebula[i % theme.nebula.length];
    var bx = Math.random() * sw;
    var by = Math.random() * sh;
    var br = sw * (0.25 + Math.random() * 0.45);
    // each blob is drawn three times (above, on and below the tile) so the tile wraps without a seam
    for (var copy = -1; copy <= 1; copy++) {
      var grad = g.createRadialGradient(bx, by + copy * sh, 0, bx, by + copy * sh, br);
      grad.addColorStop(0, hexToRgba(color, 0.32));
      grad.addColorStop(0.5, hexToRgba(color, 0.12));
      grad.addColorStop(1, hexToRgba(color, 0));
      g.fillStyle = grad;
      g.fillRect(0, 0, sw, sh);
    }
  }
  // Ordered dithering: few colour levels with a Bayer pattern = a pixel-art nebula instead of a smooth blur
  try {
    var img = g.getImageData(0, 0, sw, sh);
    var d = img.data;
    var levels = 5;
    var step = 255 / (levels - 1);
    for (var y = 0; y < sh; y++) {
      for (var x = 0; x < sw; x++) {
        var o = (y * sw + x) * 4;
        var threshold = (BAYER4[(y & 3) * 4 + (x & 3)] / 16 - 0.5) * step;
        for (var ch = 0; ch < 4; ch++) {
          var v = d[o + ch] + threshold;
          d[o + ch] = Math.max(0, Math.min(255, Math.round(v / step) * step));
        }
      }
    }
    g.putImageData(img, 0, 0);
  } catch {
    /* ignore: a smooth nebula is fine too */
  }
  return c;
}

// A cel-shaded pixel planet with bands and a tilted ring, painted pixel by pixel once
function buildPlanet(theme) {
  var p = theme.planet;
  var r = 10 + Math.floor(Math.random() * 6);   // planet radius in planet pixels
  var size = r * 2 + 14;                         // room for the ring
  var c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  var g = c.getContext('2d');
  var cx = size / 2;
  var cy = size / 2;
  var tilt = -0.35 + Math.random() * 0.7;
  var bandFreq = 0.5 + Math.random() * 0.4;
  var ringIn = r * 1.25;
  var ringOut = r * 1.6;
  function ringAt(x, y) {
    // rotate into the ring plane, squash vertically
    var dx = x - cx;
    var dy = y - cy;
    var rx = dx * Math.cos(tilt) + dy * Math.sin(tilt);
    var ry = (-dx * Math.sin(tilt) + dy * Math.cos(tilt)) / 0.28;
    var dist = Math.sqrt(rx * rx + ry * ry);
    return { hit: dist >= ringIn && dist <= ringOut, front: ry > 0 };
  }
  for (var y = 0; y < size; y++) {
    for (var x = 0; x < size; x++) {
      var dx = x + 0.5 - cx;
      var dy = y + 0.5 - cy;
      var inside = dx * dx + dy * dy <= r * r;
      var ring = ringAt(x + 0.5, y + 0.5);
      var color = null;
      if (inside && !(ring.hit && ring.front)) {
        var nz = Math.sqrt(Math.max(0, 1 - (dx * dx + dy * dy) / (r * r)));
        var light = (-dx * 0.55 - dy * 0.6) / r * 0.8 + nz * 0.6;  // light from the upper left
        var band = Math.sin((dy + dx * 0.2) * bandFreq) > 0.55;
        color = light > 0.75 ? p.light : light > 0.25 ? (band ? p.band : p.base) : light > -0.15 ? p.dark : '#05060c';
      } else if (ring.hit && (ring.front || !inside)) {
        color = ((x + y) & 1) === 0 ? p.ring : hexToRgba(p.ring, 0.55);
      }
      if (color) {
        g.fillStyle = color;
        g.fillRect(x, y, 1, 1);
      }
    }
  }
  return c;
}

function placePlanet(first) {
  var w = backdrop.w;
  backdrop.planetSize = backdrop.planet.width * BACKDROP_PLANET_PIXEL;
  backdrop.planetX = w * (Math.random() < 0.5 ? 0.12 + Math.random() * 0.2 : 0.62 + Math.random() * 0.2) - backdrop.planetSize / 2;
  backdrop.planetY = first ? backdrop.h * (0.08 + Math.random() * 0.4) : -backdrop.planetSize - 40;
}

// Builds every layer for the current canvas size and theme
function buildBackdrop(themeIndex) {
  var w = viewWidth;
  var h = viewHeight;
  if (w <= 0 || h <= 0) {
    return;
  }
  backdrop.w = w;
  backdrop.h = h;
  backdrop.theme = themeIndex === undefined ? backdrop.theme : themeIndex;
  var theme = BACKDROP_THEMES[backdrop.theme] || BACKDROP_THEMES[0];
  var area = w * h;
  var i;
  backdrop.far = [];
  backdrop.mid = [];
  backdrop.near = [];
  var farCount = Math.min(160, Math.round(area / 2600));
  var midCount = Math.min(60, Math.round(area / 7000));
  var nearCount = Math.min(18, Math.round(area / 20000));
  for (i = 0; i < farCount; i++) {
    backdrop.far.push(makeStar(0, w, h));
  }
  for (i = 0; i < midCount; i++) {
    backdrop.mid.push(makeStar(1, w, h));
  }
  for (i = 0; i < nearCount; i++) {
    backdrop.near.push(makeStar(2, w, h));
  }
  backdrop.nebulaH = Math.round(h * 1.5);
  backdrop.nebula = buildNebula(theme, w, backdrop.nebulaH);
  backdrop.nebulaY = Math.random() * backdrop.nebulaH;
  backdrop.planet = buildPlanet(theme);
  placePlanet(true);
}

// Changes the colour theme (a new stage, a boss wave). Only rebuilds when the theme really changes.
function setBackdropTheme(index) {
  if (index === backdrop.theme && backdrop.nebula && backdrop.w === viewWidth && backdrop.h === viewHeight) {
    return;
  }
  buildBackdrop(index);
}

// Warp burst: the stars stretch into streaks for a moment (start of a wave). Off with reduced motion.
function backdropWarp(amount) {
  if (!reduceMotion) {
    backdrop.boost = Math.max(backdrop.boost, amount);
  }
}

function updateBackdrop(dt) {
  if (!backdrop.nebula) {
    return;
  }
  backdrop.time += dt;
  backdrop.boost = Math.max(0, backdrop.boost - dt * 0.9);
  var speed = (reduceMotion ? 0.4 : 1) * (1 + backdrop.boost * 9);
  var h = backdrop.h;
  var w = backdrop.w;
  var layers = [[backdrop.far, 9], [backdrop.mid, 26], [backdrop.near, 90]];
  for (var l = 0; l < layers.length; l++) {
    var list = layers[l][0];
    var v = layers[l][1] * speed * dt;
    for (var i = 0; i < list.length; i++) {
      list[i].y += v;
      if (list[i].y > h + 20) {
        list[i].y -= h + 40;
        list[i].x = Math.random() * w;
      }
    }
  }
  backdrop.nebulaY = (backdrop.nebulaY + 6 * speed * dt) % backdrop.nebulaH;
  backdrop.planetY += 4 * speed * dt;
  if (backdrop.planetY > h + 30) {
    backdrop.planet = buildPlanet(BACKDROP_THEMES[backdrop.theme] || BACKDROP_THEMES[0]);
    placePlanet(false);
  }
}

var backdropGradient = null;
var backdropGradientKey = '';

function drawBackdrop() {
  var w = viewWidth;
  var h = viewHeight;
  var theme = BACKDROP_THEMES[backdrop.theme] || BACKDROP_THEMES[0];
  var key = backdrop.theme + ':' + h;
  if (key !== backdropGradientKey) {
    backdropGradient = ctx.createLinearGradient(0, 0, 0, h);
    backdropGradient.addColorStop(0, theme.top);
    backdropGradient.addColorStop(1, theme.bottom);
    backdropGradientKey = key;
  }
  ctx.fillStyle = backdropGradient;
  ctx.fillRect(-24, -24, w + 48, h + 48);
  if (!backdrop.nebula) {
    return;
  }

  // Nebula: one tile drawn twice so it scrolls forever
  var smoothing = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.globalAlpha = 0.55;
  var nh = backdrop.nebulaH;
  var ny = Math.round(backdrop.nebulaY);
  ctx.drawImage(backdrop.nebula, 0, ny - nh, w, nh);
  ctx.drawImage(backdrop.nebula, 0, ny, w, nh);
  ctx.globalAlpha = 1;

  var i;
  var s;
  var t = backdrop.time;
  // Far stars twinkle
  for (i = 0; i < backdrop.far.length; i++) {
    s = backdrop.far[i];
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * s.ts + s.tw);
    ctx.fillStyle = s.c;
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1);
  }
  ctx.globalAlpha = 1;

  // The distant planet
  if (backdrop.planet) {
    ctx.globalAlpha = 0.5;
    ctx.drawImage(backdrop.planet, Math.round(backdrop.planetX), Math.round(backdrop.planetY), backdrop.planetSize, backdrop.planetSize);
    ctx.globalAlpha = 1;
  }
  ctx.imageSmoothingEnabled = smoothing;

  // Mid stars
  var stretch = backdrop.boost;
  ctx.fillStyle = '#d8e4ff';
  for (i = 0; i < backdrop.mid.length; i++) {
    s = backdrop.mid[i];
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 1, 1 + Math.round(stretch * 14));
  }
  // Near stars: short streaks that become long warp lines during a boost
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (i = 0; i < backdrop.near.length; i++) {
    s = backdrop.near[i];
    ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 3 + Math.round(stretch * 46));
  }
}
