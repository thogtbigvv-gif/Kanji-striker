'use strict';
/* js/hangar.js - HANGAR screen (v0.14.0): spend credits on the six ship upgrades.
   Uses only the existing progression API (progression.js): getCredits, getUpgradeLevel, getUpgradeCost,
   getUpgradeRequirement, buyUpgrade, respecUpgrades, getLevelInfo. Saved data and prices are unchanged.
   Load after render.js (it uses makeEl / clearChildren / showOnly). */

var hangarList = document.getElementById('hangarList');
var hangarLevel = document.getElementById('hangarLevel');
var hangarCredits = document.getElementById('hangarCredits');
var hangarXp = document.getElementById('hangarXp');
var hangarXpFill = document.getElementById('hangarXpFill');
var hangarMessage = document.getElementById('hangarMessage');
var hangarBackButton = document.getElementById('hangarBackButton');
var hangarRespecButton = document.getElementById('hangarRespecButton');
var hangarBadge = document.getElementById('hangarBadge');
var hangarMessageTimer = null;

// What every upgrade is called and what one level does. stat(level) = the value shown for that level.
var HANGAR_UPGRADES = {
  hull: { name: 'HULL PLATING', tag: 'HP', color: '#5dff8a',
    desc: 'More max HP for every run.',
    stat: function (l) { return 'MAX HP ' + (MAX_HP + l * UPG_HULL_HP); } },
  shield: { name: 'DEFLECTOR', tag: 'SH', color: '#66e0ff',
    desc: 'Absorbs crashes and enemy shots. Never blocks a wrong answer.',
    stat: function (l) { return l === 0 ? 'NO DEFLECTOR' : 'ABSORBS ' + (l * UPG_SHIELD_BUFFER) + ' DMG'; } },
  engine: { name: 'ENGINES', tag: 'EN', color: '#ffb347',
    desc: 'Sharper steering and a faster dash recharge.',
    stat: function (l) {
      return 'DASH ' + Math.max(DASH_COOLDOWN_MIN, DASH_COOLDOWN - l * UPG_ENGINE_DASH).toFixed(2) + 's  STEER +' + Math.round(l * UPG_ENGINE_FOLLOW * 100) + '%';
    } },
  weaponPower: { name: 'PLASMA CORE', tag: 'PW', color: '#ff6b86',
    desc: 'Your shots hit the boss harder.',
    stat: function (l) { return 'BOSS DMG +' + Math.round(l * UPG_WEAPON_DAMAGE * 100) + '%'; } },
  fireRate: { name: 'AUTOLOADER', tag: 'RF', color: '#ffd21f',
    desc: 'Less time between shots.',
    stat: function (l) { return (1 / (FIRE_INTERVAL * (1 - l * UPG_FIRE_RATE))).toFixed(1) + ' SHOTS/s'; } },
  energy: { name: 'BOMB BAY', tag: 'BM', color: '#c58bff',
    desc: '+1 bomb at the start of every run for each 2 levels.',
    stat: function (l) { return 'START BOMBS ' + Math.min(MAX_BOMBS, BOMB_START + Math.floor(l / UPG_ENERGY_BOMB_EVERY)); } }
};

function hangarSay(text, isError) {
  hangarMessage.textContent = text;
  hangarMessage.classList.toggle('is-error', !!isError);
  if (hangarMessageTimer !== null) {
    clearTimeout(hangarMessageTimer);
  }
  hangarMessageTimer = setTimeout(function () {
    hangarMessage.textContent = '';
    hangarMessageTimer = null;
  }, 2600);
}

// True when at least one upgrade can be bought right now (the HANGAR button on the menu shows a marker)
function anyUpgradeAffordable() {
  var credits = getCredits();
  var level = getPlayerLevel();
  for (var i = 0; i < UPGRADE_IDS.length; i++) {
    var id = UPGRADE_IDS[i];
    var cost = getUpgradeCost(id);
    if (cost > 0 && credits >= cost && level >= getUpgradeRequirement(id)) {
      return true;
    }
  }
  return false;
}

function updateHangarBadge() {
  var credits = getCredits();
  hangarBadge.hidden = false;
  hangarBadge.textContent = credits + ' CR';
  hangarButton.classList.toggle('has-upgrade', anyUpgradeAffordable());
  hangarButton.setAttribute('aria-label', 'Hangar, ' + credits + ' credits' + (anyUpgradeAffordable() ? ', upgrade available' : ''));
}

function makeHangarRow(id) {
  var info = HANGAR_UPGRADES[id];
  var level = getUpgradeLevel(id);
  var cost = getUpgradeCost(id);
  var need = getUpgradeRequirement(id);
  var maxed = level >= UPGRADE_MAX_LEVEL;
  var levelOk = getPlayerLevel() >= need;
  var afford = getCredits() >= cost;

  var row = makeEl('div', 'upgrade-row' + (maxed ? ' is-max' : ''));
  row.setAttribute('role', 'listitem');
  row.style.setProperty('--up-color', info.color);

  var tag = makeEl('span', 'upgrade-tag', info.tag);
  tag.setAttribute('aria-hidden', 'true');
  row.appendChild(tag);

  var body = makeEl('div', 'upgrade-body');
  var head = makeEl('div', 'upgrade-head');
  head.appendChild(makeEl('span', 'upgrade-name', info.name));
  var pips = makeEl('span', 'upgrade-pips');
  pips.setAttribute('aria-label', 'level ' + level + ' of ' + UPGRADE_MAX_LEVEL);
  for (var p = 0; p < UPGRADE_MAX_LEVEL; p++) {
    pips.appendChild(makeEl('i', p < level ? 'is-on' : ''));
  }
  head.appendChild(pips);
  body.appendChild(head);
  body.appendChild(makeEl('span', 'upgrade-desc', info.desc));
  body.appendChild(makeEl('span', 'upgrade-stat', maxed ? info.stat(level) + '  (MAX)' : info.stat(level) + '  ▶  ' + info.stat(level + 1)));
  row.appendChild(body);

  var button = makeEl('button', 'upgrade-buy');
  button.type = 'button';
  if (maxed) {
    button.textContent = 'MAX';
    button.disabled = true;
  } else if (!levelOk) {
    button.textContent = 'LV ' + need;
    button.disabled = true;
    button.title = 'Reach pilot level ' + need + ' (earn XP by clearing stages)';
  } else {
    button.textContent = cost + ' CR';
    button.classList.toggle('is-ready', afford);
    button.disabled = false;
  }
  button.setAttribute('aria-label', info.name + ': ' + button.textContent);
  button.addEventListener('click', function () {
    var result = buyUpgrade(id);
    if (result.ok) {
      playPowerupSound();
      medalsOnUpgrade();
      hangarSay(info.name + ' LEVEL ' + result.level + '!', false);
      buildHangar(id);
    } else if (result.reason === 'insufficient') {
      playWrongSound();
      hangarSay('NOT ENOUGH CREDITS: NEED ' + result.cost + ' CR. PLAY STAGES TO EARN MORE.', true);
    } else if (result.reason === 'level') {
      hangarSay('REACH PILOT LEVEL ' + result.need + ' FIRST.', true);
    } else if (result.reason === 'readonly') {
      hangarSay('SAVE IS READ-ONLY (WRITTEN BY A NEWER VERSION).', true);
    } else {
      hangarSay('COULD NOT SAVE. TRY AGAIN.', true);
    }
  });
  row.appendChild(button);
  return row;
}

// boughtId (optional): the row that was just upgraded flashes
function buildHangar(boughtId) {
  var pilot = getLevelInfo(totalXp);
  hangarLevel.textContent = 'PILOT LV ' + pilot.level;
  hangarCredits.textContent = getCredits() + ' CR';
  hangarXp.textContent = pilot.maxed ? 'MAX LEVEL' : pilot.xpIntoLevel + ' / ' + pilot.xpForNext + ' XP TO LEVEL ' + (pilot.level + 1);
  hangarXpFill.style.width = Math.round(pilot.progress * 100) + '%';
  var scroll = hangarList.scrollTop;
  clearChildren(hangarList);
  var owned = 0;
  for (var i = 0; i < UPGRADE_IDS.length; i++) {
    var row = makeHangarRow(UPGRADE_IDS[i]);
    if (UPGRADE_IDS[i] === boughtId) {
      row.className += ' is-bought';
    }
    owned += getUpgradeLevel(UPGRADE_IDS[i]);
    hangarList.appendChild(row);
  }
  hangarList.scrollTop = scroll;
  hangarRespecButton.disabled = owned === 0;
}

function showHangar() {
  hangarMessage.textContent = '';
  buildHangar(null);
  showOnly(hangarSection, true);
  hangarList.scrollTop = 0;
}

hangarButton.addEventListener('click', showHangar);
hangarBackButton.addEventListener('click', showMenu);
hangarRespecButton.addEventListener('click', function () {
  if (!window.confirm('Refund every upgrade for its full price?')) {
    return;
  }
  var result = respecUpgrades();
  if (result.ok) {
    hangarSay('REFUNDED ' + result.refund + ' CR', false);
    buildHangar(null);
  } else {
    hangarSay('COULD NOT SAVE. TRY AGAIN.', true);
  }
});
