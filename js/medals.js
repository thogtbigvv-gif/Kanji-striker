'use strict';
/* js/medals.js - medals (achievements) and the MEDALS screen (v0.17.0).
   Load after hangar.js (it uses the screen helpers of render.js and the credit API of progression.js).
   Every medal is earned once and pays its credits once (the credit transaction id "medal:<id>" makes a
   second payment impossible, even if the medal list were saved twice). Saved in kanjiStrikerMedals:
     { v: 1, got: { <medal id>: <time earned (ms)> } }
   RESET PROGRESS clears it. A locked stage opened with ?stage= (a test link) earns no medals. */

// Rewards add up to 1875 CR, about a fifth of what every upgrade costs together (9000 CR): a nice boost,
// never a shortcut past the pilot levels that gate the upgrades.
var MEDAL_DEFS = [
  { id: 'first', icon: '一', name: 'FIRST STRIKE', desc: 'Анхны канжигаа зөв буудах', cr: 25 },
  { id: 'combo10', icon: '炎', name: 'ON FIRE', desc: 'x10 комбо хийх', cr: 50 },
  { id: 'combo25', icon: '龍', name: 'UNSTOPPABLE', desc: 'x25 комбо хийх', cr: 100 },
  { id: 'crit', icon: '閃', name: 'QUICK MIND', desc: 'Анхны CRITICAL цохилт', cr: 25 },
  { id: 'crit10', icon: '雷', name: 'LIGHTNING RECALL', desc: 'Нэг тоглолтод 10 CRITICAL', cr: 75 },
  { id: 'flawless', icon: '盾', name: 'UNTOUCHED', desc: 'HP алдалгүй үе давах', cr: 75 },
  { id: 'perfect', icon: '正', name: 'PERFECT RECALL', desc: 'Нэг ч алдаагүй үе давах', cr: 75 },
  { id: 'stars3', icon: '星', name: 'THREE STARS', desc: 'Үеийг 3 одтой давах', cr: 50 },
  { id: 'oni', icon: '鬼', name: 'ONI SLAYER', desc: 'ONI SENTINEL-ийг ялах', cr: 100 },
  { id: 'raijin', icon: '雷', name: 'STORM BREAKER', desc: 'RAIJIN DREADNOUGHT-ыг ялах', cr: 125 },
  { id: 'kitsune', icon: '狐', name: 'SPIRIT HUNTER', desc: 'KITSUNE PHANTOM-ыг ялах', cr: 150 },
  { id: 'world1', icon: '壱', name: 'N5 CLEARED', desc: 'World 1-ийн бүх үеийг давах', cr: 150 },
  { id: 'world2', icon: '弐', name: 'N4 CLEARED', desc: 'World 2-ын бүх үеийг давах', cr: 200 },
  { id: 'world3', icon: '参', name: 'N3 CLEARED', desc: 'World 3-ын бүх үеийг давах', cr: 250 },
  { id: 'collect20', icon: '集', name: 'COLLECTOR', desc: '20 канжи цуглуулах', cr: 50 },
  { id: 'collect60', icon: '蔵', name: 'ARCHIVIST', desc: '60 канжи цуглуулах', cr: 150 },
  { id: 'endless10', icon: '宙', name: 'DEEP SPACE', desc: 'ENDLESS-д 10-р долгионд хүрэх', cr: 100 },
  { id: 'pilot5', icon: '翼', name: 'ACE PILOT', desc: 'Нисгэгчийн 5-р түвшинд хүрэх', cr: 100 },
  { id: 'upgrade', icon: '工', name: 'MECHANIC', desc: 'HANGAR-т анхны сайжруулалт хийх', cr: 25 }
];
var MEDAL_BY_ID = {};
(function () {
  for (var i = 0; i < MEDAL_DEFS.length; i++) {
    MEDAL_BY_ID[MEDAL_DEFS[i].id] = MEDAL_DEFS[i];
  }
})();

var medalsSection = document.getElementById('medalsSection');
var medalsButton = document.getElementById('medalsButton');
var medalsList = document.getElementById('medalsList');
var medalsSummary = document.getElementById('medalsSummary');
var medalsBackButton = document.getElementById('medalsBackButton');
var resMedals = document.getElementById('resMedals');
var resMedalsList = document.getElementById('resMedalsList');

var medals = loadMedals();
var runMedals = [];        // medals earned during the current run (shown on the results screen)
var runMedalsAllowed = true;

function loadMedals() {
  var data = { v: 1, got: {} };
  var raw = readStorage(KEY_MEDALS);
  if (!raw) {
    return data;
  }
  try {
    var parsed = JSON.parse(raw);
    if (parsed && typeof parsed.got === 'object' && parsed.got !== null) {
      for (var id in parsed.got) {
        if (Object.prototype.hasOwnProperty.call(parsed.got, id) && MEDAL_BY_ID[id] && typeof parsed.got[id] === 'number') {
          data.got[id] = parsed.got[id];
        }
      }
    }
  } catch {
    /* unreadable data: start with no medals (the credits already paid stay paid) */
  }
  return data;
}

function hasMedal(id) {
  return Object.prototype.hasOwnProperty.call(medals.got, id);
}

function medalCount() {
  var n = 0;
  for (var i = 0; i < MEDAL_DEFS.length; i++) {
    if (hasMedal(MEDAL_DEFS[i].id)) {
      n += 1;
    }
  }
  return n;
}

// Called when a run starts: a locked stage opened with a test link earns nothing
function medalsRunStart() {
  runMedals = [];
  runMedalsAllowed = gameMode === MODE_ENDLESS || !currentStageId || isStageUnlocked(currentStageId);
}

// Gives a medal (once): saves it, pays its credits and shows it
function grantMedal(id) {
  var def = MEDAL_BY_ID[id];
  if (!def || hasMedal(id) || !runMedalsAllowed) {
    return false;
  }
  medals.got[id] = Date.now();
  writeStorage(KEY_MEDALS, JSON.stringify(medals));
  addCredits(def.cr, 'medal:' + id);
  runMedals.push(def);
  if (currentState === STATE_PLAYING || currentState === STATE_STAGE_COMPLETE) {
    showBanner('MEDAL  ' + def.name, '+' + def.cr + ' CR', '#ffd21f', 1.5);
    playMedalSound();
  }
  updateHangarBadge();
  return true;
}

function playMedalSound() {
  playTone(784, 0.1, 'square', 0.05, 0.05);
  playTone(988, 0.1, 'square', 0.05, 0.15);
  playTone(1319, 0.25, 'triangle', 0.06, 0.25);
}

// ---------- Checks, called from the game ----------
function medalsOnAnswer(crit) {
  grantMedal('first');
  if (combo >= 10) {
    grantMedal('combo10');
  }
  if (combo >= 25) {
    grantMedal('combo25');
  }
  if (crit) {
    grantMedal('crit');
  }
  if (runStats.crits >= 10) {
    grantMedal('crit10');
  }
}

function medalsOnBossDefeated(typeId) {
  grantMedal(typeId);
}

function medalsOnEndlessWave(index) {
  if (index + 1 >= 10) {
    grantMedal('endless10');
  }
}

function medalsOnUpgrade() {
  grantMedal('upgrade');
}

function collectedKanjiCount() {
  var n = 0;
  for (var i = 0; i < KANJI_LIST.length; i++) {
    if (getKanjiHits(KANJI_LIST[i].kanji) >= 1) {
      n += 1;
    }
  }
  return n;
}

function worldCleared(worldId) {
  for (var i = 0; i < CAMPAIGN_ORDER.length; i++) {
    var stage = CAMPAIGN_STAGES[CAMPAIGN_ORDER[i]];
    if (stage.worldId === worldId && !(campaign.stages[stage.id] && campaign.stages[stage.id].completed)) {
      return false;
    }
  }
  return true;
}

// Things that can change at any time (after a run, at start-up): collection size, pilot level, worlds cleared
function medalsCheckTotals() {
  var collected = collectedKanjiCount();
  if (collected >= 20) {
    grantMedal('collect20');
  }
  if (collected >= 60) {
    grantMedal('collect60');
  }
  if (getPlayerLevel() >= 5) {
    grantMedal('pilot5');
  }
  if (worldCleared(1)) {
    grantMedal('world1');
  }
  if (worldCleared(2)) {
    grantMedal('world2');
  }
  if (worldCleared(3)) {
    grantMedal('world3');
  }
}

// The stage was cleared and its result saved
function medalsOnStageClear(result) {
  if (!result.saved) {
    return;
  }
  if (runStats.hpLost === 0) {
    grantMedal('flawless');
  }
  if (result.wrong === 0 && result.missed === 0 && result.correct > 0) {
    grantMedal('perfect');
  }
  if (result.stars === 3) {
    grantMedal('stars3');
  }
  medalsCheckTotals();
}

// ---------- Results screen: medals earned in this run ----------
function fillResultMedals() {
  clearChildren(resMedalsList);
  resMedals.hidden = runMedals.length === 0;
  for (var i = 0; i < runMedals.length; i++) {
    resMedalsList.appendChild(makeMedalRow(runMedals[i], true));
  }
}

// ---------- MEDALS screen ----------
function makeMedalRow(def, earned) {
  var row = makeEl('div', 'medal-row' + (earned ? ' is-earned' : ''));
  var icon = makeEl('span', 'medal-icon', earned ? def.icon : '?');
  icon.lang = 'ja';
  var body = makeEl('div', 'medal-body');
  body.appendChild(makeEl('span', 'medal-name', def.name));
  var desc = makeEl('span', 'medal-desc', def.desc);
  desc.lang = 'mn';
  body.appendChild(desc);
  row.appendChild(icon);
  row.appendChild(body);
  row.appendChild(makeEl('span', 'medal-reward', earned ? '+' + def.cr + ' CR' : def.cr + ' CR'));
  row.setAttribute('aria-label', def.name + ', ' + def.desc + (earned ? ', earned' : ', not earned yet') + ', ' + def.cr + ' credits');
  return row;
}

function buildMedals() {
  clearChildren(medalsList);
  for (var i = 0; i < MEDAL_DEFS.length; i++) {
    medalsList.appendChild(makeMedalRow(MEDAL_DEFS[i], hasMedal(MEDAL_DEFS[i].id)));
  }
  medalsSummary.textContent = 'EARNED ' + medalCount() + ' / ' + MEDAL_DEFS.length;
}

function showMedals() {
  medalsCheckTotals();
  buildMedals();
  showOnly(medalsSection, true);
  medalsList.scrollTop = 0;
}

function updateMedalsButton() {
  medalsButton.textContent = 'MEDALS ' + medalCount() + '/' + MEDAL_DEFS.length;
}

// RESET PROGRESS
function resetMedals() {
  medals = { v: 1, got: {} };
  runMedals = [];
  removeStorage(KEY_MEDALS);
  updateMedalsButton();
}

medalsButton.addEventListener('click', showMedals);
medalsBackButton.addEventListener('click', showMenu);
