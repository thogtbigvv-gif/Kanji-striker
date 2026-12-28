'use strict';
/* js/input.js - touch / mouse / keyboard input, menu buttons and window events.
   Load LAST of the js/ files (after render.js): the buttons below need the game functions to exist. */

// ---------- Input ----------
function getPointerX(event) {
  var rect = canvas.getBoundingClientRect();
  return clampX(event.clientX - rect.left);
}

function resetDrag() {
  player.isDragging = false;
  player.pointerId = null;
  player.fireHeld = false;
  player.aimTimer = 0;
  flickTrail = [];
}

canvas.addEventListener('pointerdown', function (event) {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return;
  }
  if (currentState === STATE_GAME_OVER) {
    // Short delay so a finishing tap does not restart the game by accident
    if (performance.now() - gameOverAt > 700) {
      restartCurrentStage();
    }
    event.preventDefault();
    return;
  }
  if (currentState !== STATE_PLAYING) {
    return;
  }
  // Follow only the first finger so a second finger cannot make the ship jump
  if (player.isDragging) {
    return;
  }
  player.isDragging = true;
  player.pointerId = event.pointerId;
  var touchX = event.clientX - canvas.getBoundingClientRect().left;
  player.dragPointerX = touchX;
  player.dragShipX = player.targetX;
  player.aimX = touchX;
  player.lastPointerX = touchX;
  flickTrail = [{ t: performance.now() / 1000, x: touchX }];
  player.aimTimer = 0;
  player.fireHeld = false; // no instant shot: the finger must rest for AIM_DELAY first
  tapStart = { id: event.pointerId, t: performance.now() / 1000, x: touchX }; // may become a tap (double tap = bomb)
  if (!RELATIVE_CONTROL) {
    player.targetX = getPointerX(event);
  }
  if (canvas.setPointerCapture) {
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      /* ignore */
    }
  }
  event.preventDefault();
});

canvas.addEventListener('pointermove', function (event) {
  if (currentState !== STATE_PLAYING || !player.isDragging) {
    return;
  }
  if (event.pointerId !== player.pointerId) {
    return;
  }
  var moveX = event.clientX - canvas.getBoundingClientRect().left;
  // Moved too far for a tap: this touch is a drag
  if (tapStart && Math.abs(moveX - tapStart.x) > TAP_MAX_MOVE) {
    tapStart = null;
  }
  player.lastPointerX = moveX;
  var nowSec = performance.now() / 1000;
  flickTrail.push({ t: nowSec, x: moveX });
  while (flickTrail.length > 1 && nowSec - flickTrail[0].t > DASH_FLICK_TIME) {
    flickTrail.shift();
  }
  var flickMove = moveX - flickTrail[0].x;
  // Aim lock. While the ship is already shooting, a slow finger keeps shooting (the anchor follows the finger), so a
  // swaying ship can be followed. A fast move, or a move further than the tolerance, stops the shooting and the
  // aim lock starts again from this spot.
  var fingerSpeed = Math.abs(flickMove) / Math.max(AIM_TRACK_WINDOW, nowSec - flickTrail[0].t);
  if (AIM_TRACK_SPEED > 0 && player.fireHeld && fingerSpeed <= AIM_TRACK_SPEED) {
    player.aimX = moveX;
  } else if (Math.abs(moveX - player.aimX) > AIM_TOLERANCE) {
    player.aimX = moveX;
    player.aimTimer = 0;
    player.fireHeld = false;
  }
  // Flick: a fast move of DASH_FLICK_DIST pixels within DASH_FLICK_TIME seconds throws the ship sideways
  if (Math.abs(flickMove) >= DASH_FLICK_DIST && startDash(flickMove > 0 ? 1 : -1)) {
    flickTrail = [{ t: nowSec, x: moveX }];
  }
  if (dashTimer > 0) {
    event.preventDefault(); // the ship is dashing: the finger does not steer it until the dash is over
    return;
  }
  if (RELATIVE_CONTROL) {
    var wantedX = player.dragShipX + (moveX - player.dragPointerX) * CONTROL_SENSITIVITY;
    var limitedX = clampX(wantedX);
    // At the screen edge the touch anchor slides along, so the ship comes back as soon as the finger does
    player.dragShipX += limitedX - wantedX;
    player.targetX = limitedX;
  } else {
    player.targetX = getPointerX(event);
  }
  event.preventDefault();
});

// A short touch without moving is a tap; two taps close together fire a bomb
function checkTap(event) {
  var tap = tapStart;
  tapStart = null;
  if (!tap || !event || event.pointerId !== tap.id || currentState !== STATE_PLAYING) {
    return;
  }
  var now = performance.now() / 1000;
  var moved = Math.abs((event.clientX - canvas.getBoundingClientRect().left) - tap.x);
  if (now - tap.t > TAP_MAX_TIME || moved > TAP_MAX_MOVE) {
    return;
  }
  if (lastTapAt > 0 && now - lastTapAt <= DOUBLE_TAP_TIME) {
    lastTapAt = 0;
    useBomb();
  } else {
    lastTapAt = now;
  }
}

// Finger lifted, pointer cancelled by the browser or capture lost: stop following it
function stopDragging(event) {
  if (event && player.pointerId !== null && event.pointerId !== player.pointerId) {
    return;
  }
  if (event && event.type === 'pointerup') {
    checkTap(event);
  } else {
    tapStart = null;
  }
  resetDrag();
}

canvas.addEventListener('pointerup', stopDragging);
canvas.addEventListener('pointercancel', stopDragging);
canvas.addEventListener('lostpointercapture', stopDragging);
window.addEventListener('pointerup', stopDragging);
window.addEventListener('pointercancel', stopDragging);

// Prevent page scrolling / long-press menu while playing
canvas.addEventListener('touchmove', function (event) {
  event.preventDefault();
}, { passive: false });
canvas.addEventListener('contextmenu', function (event) {
  event.preventDefault();
});

function lockPageScroll() {
  try {
    document.documentElement.style.overscrollBehavior = 'none';
    document.body.style.overscrollBehavior = 'none';
  } catch {
    /* ignore */
  }
}

// Keyboard (for computers): hold arrows / A / D to move, hold Z / J / Enter to fire,
// Space / Shift = dash (direction of the last move key), B = bomb, P / Esc = pause
var MOVE_KEYS = { ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', a: 'a', A: 'a', d: 'd', D: 'd' };
var FIRE_KEYS = { z: true, Z: true, j: true, J: true, Enter: true };

function clearKeys() {
  keysDown = {};
  keyFireHeld = false;
}

window.addEventListener('keydown', function (event) {
  if (gameSection.hidden) {
    return;
  }
  if ((event.key === 'p' || event.key === 'P' || event.key === 'Escape') && !event.repeat) {
    togglePause();
    event.preventDefault();
    return;
  }
  if (currentState !== STATE_PLAYING) {
    return;
  }
  var move = MOVE_KEYS[event.key];
  if (move) {
    keysDown[move] = true;
    lastKeyDir = move === 'ArrowLeft' || move === 'a' ? -1 : 1;
    event.preventDefault();
  } else if (FIRE_KEYS[event.key]) {
    keyFireHeld = true;
    event.preventDefault();
  } else if (event.key === ' ' || event.key === 'Shift') {
    if (!event.repeat) {
      startDash(lastKeyDir); // keyboard dash: in the direction of the last arrow key
    }
    event.preventDefault();
  } else if ((event.key === 'b' || event.key === 'B') && !event.repeat) {
    useBomb();
  }
});

window.addEventListener('keyup', function (event) {
  var move = MOVE_KEYS[event.key];
  if (move) {
    keysDown[move] = false;
  } else if (FIRE_KEYS[event.key]) {
    keyFireHeld = false;
  }
});
window.addEventListener('blur', clearKeys);

// ---------- Buttons ----------
// PLAY goes straight into the next stage (the very first time the help screen comes first)
// PRESS START opens the mode screen (CAMPAIGN or ENDLESS); the very first time the help screen comes first
startGameButton.addEventListener('click', function () {
  if (!readStorage(KEY_HELP)) {
    showHowTo(true);
  } else {
    showModeSelect();
  }
});
modeCampaignButton.addEventListener('click', function () {
  if (!startGame()) {
    modeMessage.textContent = 'STAGE NOT READY';
    setTimeout(function () {
      modeMessage.textContent = '';
    }, 1800);
  }
});
modeEndlessButton.addEventListener('click', startEndless);
modeReviewButton.addEventListener('click', function () {
  if (!startReview()) {
    modeMessage.textContent = 'Эхлээд CAMPAIGN-д ' + REVIEW_NEEDED + ' канжи сур';
  }
});
modeBackButton.addEventListener('click', showMenu);
galaxyMapButton.addEventListener('click', showGalaxyMap);
howToButton.addEventListener('click', function () {
  showHowTo(false);
});
howBackButton.addEventListener('click', function () {
  writeStorage(KEY_HELP, '1');
  if (howPlayAfter) {
    howPlayAfter = false;
    showModeSelect();
  } else {
    showMenu();
  }
});
// MENU during a stage needs two taps, so one slip cannot throw away a run. The first tap also pauses.
function resetQuitButton() {
  quitArmed = false;
  if (quitTimer !== null) {
    clearTimeout(quitTimer);
    quitTimer = null;
  }
  backToMenuButton.textContent = 'MENU';
}

backToMenuButton.addEventListener('click', function () {
  if (currentState !== STATE_PLAYING && currentState !== STATE_PAUSED) {
    backToMenu();
    return;
  }
  if (quitArmed) {
    backToMenu();
    return;
  }
  pauseGame();
  quitArmed = true;
  backToMenuButton.textContent = 'TAP AGAIN TO QUIT';
  quitTimer = setTimeout(resetQuitButton, 2500);
});
pauseButton.addEventListener('click', togglePause);

kanjiCollectionButton.addEventListener('click', showCollection);
settingsButton.addEventListener('click', showSettings);
collectionBackButton.addEventListener('click', showMenu);

// Kanji card: tap a collected kanji in the collection
collectionGrid.addEventListener('click', function (event) {
  var cell = event.target.closest ? event.target.closest('button.kanji-cell') : null;
  if (cell) {
    showKanjiCard(cell.getAttribute('data-kanji'));
  }
});
kcardPrevButton.addEventListener('click', function () { stepKanjiCard(-1); });
kcardNextButton.addEventListener('click', function () { stepKanjiCard(1); });
kcardBackButton.addEventListener('click', closeKanjiCard);
window.addEventListener('keydown', function (event) {
  if (kanjiCardSection.hidden) {
    return;
  }
  if (event.key === 'ArrowLeft') {
    stepKanjiCard(-1);
  } else if (event.key === 'ArrowRight') {
    stepKanjiCard(1);
  } else if (event.key === 'Escape') {
    closeKanjiCard();
  }
});
settingsBackButton.addEventListener('click', showMenu);

// Galaxy map buttons
galaxyBackButton.addEventListener('click', showMenu);
galaxyContinueButton.addEventListener('click', function () {
  var stageId = debugStageId || getContinueStageId();
  if (!stageId || !startStage(stageId)) {
    showGalaxyMap();
  }
});

// Stage results buttons
resultsNextButton.addEventListener('click', function () {
  var nextId = getNextStageId(currentStageId);
  if (!nextId || !startStage(nextId)) {
    backToMenu();
  }
});
resultsRetryButton.addEventListener('click', restartCurrentStage);
resultsMapButton.addEventListener('click', goToGalaxyMap);

soundToggleButton.addEventListener('click', function () {
  soundEnabled = !soundEnabled;
  writeStorage(KEY_SOUND, soundEnabled ? 'on' : 'off');
  updateSoundButton();
  musicSoundChanged();
  if (soundEnabled) {
    playCorrectSound();
  }
});

// MUSIC and VIBRATION switches (v0.17.0, js/music.js)
musicToggleButton.addEventListener('click', function () {
  setMusicEnabled(!musicEnabled);
  updateFeelButtons();
});

vibrationToggleButton.addEventListener('click', function () {
  vibrationEnabled = !vibrationEnabled;
  writeStorage(KEY_VIBRATION, vibrationEnabled ? 'on' : 'off');
  updateFeelButtons();
  if (vibrationEnabled && canVibrate()) {
    try {
      navigator.vibrate(30);
    } catch {
      /* ignore */
    }
  }
});

resetProgressButton.addEventListener('click', function () {
  if (!window.confirm('Бүх хадгалсан ахиц болон дээд оноог устгах уу?')) {
    return;
  }
  progress = {};
  bestScore = 0;
  removeStorage(KEY_PROGRESS);
  removeStorage(KEY_BEST);
  removeStorage(KEY_HELP);
  totalXp = 0;
  removeStorage(KEY_XP);
  endlessBest = 0;
  removeStorage(KEY_ENDLESS_BEST);
  campaign = freshCampaign();
  campaignReadOnly = false;
  removeStorage(KEY_CAMPAIGN);
  removeStorage(KEY_CAMPAIGN + 'Corrupt');
  resetLearning(); // review data (js/srs.js)
  resetProgression(); // also clears kanjiStrikerProgressionV1 (Credits and future upgrades)
  resetMedals(); // kanjiStrikerMedals
  resetDaily(); // kanjiStrikerDaily
  settingsMessage.textContent = 'PROGRESS RESET';
  updateMenuInfo();
});

// ---------- Window events ----------
// All size changes go through one throttled function (at most one resize per frame)
var resizePending = false;
function scheduleResize() {
  if (resizePending) {
    return;
  }
  resizePending = true;
  requestAnimationFrame(function () {
    resizePending = false;
    if (currentState !== STATE_MENU) {
      resizeCanvas();
    }
  });
}

window.addEventListener('resize', scheduleResize);
window.addEventListener('orientationchange', function () {
  setTimeout(scheduleResize, 200);
});
if (typeof window.ResizeObserver === 'function') {
  new window.ResizeObserver(scheduleResize).observe(canvas.parentElement);
}

// Pause automatically when the page is hidden
document.addEventListener('visibilitychange', function () {
  if (document.hidden) {
    clearKeys();
    pauseGame();
  }
});
