'use strict';
/* js/config.js - tuning numbers, sprites, enemy kinds and wave plans.
   Load after data.js. To change how the game FEELS, edit the numbers here. */

// ---------- Game state names ----------
var STATE_MENU = 'MENU';
var STATE_PLAYING = 'PLAYING';
var STATE_PAUSED = 'PAUSED';
var STATE_GAME_OVER = 'GAME_OVER';
var STATE_STAGE_COMPLETE = 'STAGE_COMPLETE'; // every wave of the stage was cleared

// ---------- Saved data keys (never change the old ones) ----------
var KEY_BEST = 'kanjiStrikerBestScore';
var KEY_PROGRESS = 'kanjiStrikerProgress';
var KEY_SOUND = 'kanjiStrikerSound';
var KEY_CAMPAIGN = 'kanjiStrikerCampaign'; // new key; the keys above are never changed
var KEY_HELP = 'kanjiStrikerHelpSeen';       // set after the HOW TO PLAY screen was shown once
var KEY_XP = 'kanjiStrikerXp';             // total XP earned from stage results (added in v0.4.0)
var KEY_ENDLESS_BEST = 'kanjiStrikerEndlessBest'; // best score of the ENDLESS mode (added in v0.7.0)
var KEY_MUSIC = 'kanjiStrikerMusic';         // 'on' / 'off': the soundtrack (added in v0.17.0)
var KEY_VIBRATION = 'kanjiStrikerVibration'; // 'on' / 'off': phone vibration (added in v0.17.0)
var KEY_MEDALS = 'kanjiStrikerMedals';       // earned medals (added in v0.17.0)
var KEY_DAILY = 'kanjiStrikerDaily';         // daily review streak (added in v0.19.0, versioned)

// ---------- Game modes (v0.7.0) ----------
var MODE_CAMPAIGN = 'campaign'; // galaxy stages, one correct kanji per question
var MODE_REVIEW = 'review';     // daily review: a short run of the kanji that are due (js/review.js)
var MODE_ENDLESS = 'endless';   // waves never stop; every ship can be shot down for points

// ---------- Gameplay tuning ----------
var FIRE_INTERVAL = 0.2;   // seconds between shots
var BULLET_SPEED = 900;    // pixels per second (fast enough to hit a swaying ship before it moves away)
var BULLET_HIT_PADDING = 3; // extra pixels on each side of an enemy where a bullet still counts as a hit
var BULLET_OFFSCREEN_Y = -10; // a bullet higher than this has left the screen and is removed
var ARMOR_HIT_FLASH = 0.12;   // seconds an armored ship flashes after a hit that only cracks its armor
var MAX_FRAME_TIME = 0.05;    // longest time step (seconds) simulated in one frame, so a lag spike never skips ahead
var PLAYER_FOLLOW = 16;    // how fast the ship follows the finger (per second)
var RELATIVE_CONTROL = true;   // true: the ship moves by how far the finger moved (finger can be anywhere)
                               // false: the ship goes to the exact spot where the finger is
// Aim lock: the ship shoots ONLY while the finger rests on one spot. Touching the screen does not shoot
// at once: the finger must stay still for AIM_DELAY seconds first. Moving the finger further than
// AIM_TOLERANCE pixels stops shooting immediately, and the finger must rest again before the next shot.
// So moving the ship never shoots, and a wrong kanji can be passed (or dodged) safely.
var AIM_DELAY = 0.2;     // seconds the finger must rest before the ship starts shooting
var AIM_TOLERANCE = 10;  // pixels the finger may wobble while still counting as resting
var AIM_TRACK_SPEED = 170; // px/s: once the ship is shooting, a finger that moves slower than this keeps shooting (so a swaying ship can be followed); faster = stop. 0 = off (old behaviour)
var AIM_TRACK_WINDOW = 0.05; // seconds: shortest time window used to measure the finger speed (so a tiny wobble is not read as a fast move)
var CONTROL_SENSITIVITY = 1.2; // relative control only: 1 = ship moves as far as the finger, 1.2 = a bit more
// Weapon power-up: the ship shoots more bullets side by side while the combo is high.
// Any damage resets the combo, so it also drops the weapon back to a single shot.
// (A P capsule level is lost only to contact damage - a crash or an enemy shot - not to a wrong answer or a missed target.)
var DOUBLE_SHOT_COMBO = 3;  // combo needed for 2 bullets (a learner with a few mistakes still reaches it)
var TRIPLE_SHOT_COMBO = 7;  // combo needed for 3 bullets
var BULLET_SPREAD = 7;      // pixels between bullets that are fired side by side

// Dash: a quick flick of the finger (touch / mouse) or Space / Shift (keyboard) throws the ship sideways.
// While the dash lasts (and a moment after it) the ship is a ghost: enemy ships and enemy bullets pass through it
// without any damage. Dashing is a pure dodge: it does not shoot, and it needs DASH_COOLDOWN seconds to recharge.
var DASH_DISTANCE = 150;      // pixels the ship travels during one dash
var DASH_TIME = 0.16;         // seconds the dash movement lasts
var DASH_GRACE = 0.1;         // extra seconds of ghost time after the movement ends
var DASH_COOLDOWN = 0.9;      // seconds from the start of a dash until the next dash is possible
var DASH_FLICK_DIST = 70;     // the finger must move this many pixels ...
var DASH_FLICK_TIME = 0.1;    // ... within this many seconds to count as a flick
var DASH_MIN_ROOM = 25;       // no dash when the screen edge is closer than this in the flick direction (pixels)
var DASH_GHOST_LIFE = 0.25;   // seconds an afterimage of the dash takes to fade out

// Smart questions: kanji the player struggles with are asked and shown more often,
// new kanji sooner, and well-known kanji less often.
var WEIGHT_PER_STRUGGLE = 0.8; // extra chance for each time (misses - hits) the player got a kanji wrong
var MAX_STRUGGLE = 5;          // limit of that bonus, so one hard kanji cannot take over the game
var NEW_KANJI_WEIGHT = 2;      // a kanji the player has never seen yet
var MASTERED_WEIGHT = 0.5;     // a kanji answered correctly many times without trouble

// Score / HP balance
var MAX_HP = 100;
var MAX_SCORE_MULTIPLIER = 5; // points = 10 x min(combo, this), so a long streak cannot make the score explode
var COMBO_HEAL_EVERY = 5;     // every this many correct answers in a row heal the ship
var HEAL_AMOUNT = 5;          // HP restored by one streak reward (never above MAX_HP)
var WRONG_HIT_DAMAGE = 10;    // shooting a wrong kanji
var TARGET_ESCAPE_DAMAGE = 10; // the correct kanji reached the bottom
var TARGET_CRASH_DAMAGE = 10;  // the correct kanji crashed into the ship (same as letting it reach the bottom)
var DECOY_CRASH_DAMAGE = 5;    // a wrong kanji crashed into the ship (a dodging mistake costs less than a learning mistake)
var HIT_INVULN_TIME = 1.0;     // seconds the ship is a ghost after a crash or an enemy shot, so one mistake cannot chain into three hits
var REF_HEIGHT = 640;      // screen height the enemy speed is tuned for
var MAX_DPR = 3;           // limits canvas size on very dense Android screens
var MAX_PARTICLES = 240;   // most sparks on screen at once, so a bomb in a busy endless wave cannot slow down a weak phone

// Power-up capsules: every POWERUP_EVERY-th correct answer drops a capsule where the target was destroyed.
// Fly the ship into it to collect it. Bullets pass through capsules, and missed capsules just fall away.
//   SHIELD = blocks the next damage completely (HP and combo are both kept)
//   SLOW   = every enemy moves slower for SLOW_DURATION seconds
//   REPAIR = restores REPAIR_AMOUNT HP (at full HP it gives bonus points instead)
// The capsule type is not fully random: REPAIR is likely when HP is low, SHIELD never drops while a
// shield is already carried, SLOW is rare while it is still running.
var POWERUP_EVERY = 3;       // a capsule drops every this many correct answers (answered counter of the run)
var POWERUP_FALL_SPEED = 90; // pixels per second (at the reference screen height)
var POWERUP_SIZE = 22;       // capsule size in pixels
var SLOW_DURATION = 5;       // seconds the SLOW effect lasts
var SLOW_FACTOR = 0.5;       // enemy speed while SLOW is active (0.5 = half speed)
var REPAIR_AMOUNT = 20;      // HP restored by a REPAIR capsule (never above MAX_HP)
var REPAIR_FULL_HP_SCORE = 50; // points given when a REPAIR capsule is collected at full HP
var LOW_HP_LIMIT = 50;       // at or below this HP, REPAIR capsules become much more likely
var REPAIR_LOW_HP_WEIGHT = 3;  // chance weight of REPAIR when HP is low (SHIELD = 1)
var REPAIR_HURT_WEIGHT = 0.5;  // chance weight of REPAIR when HP is below max but not low (0 at full HP)
var SLOW_ACTIVE_WEIGHT = 0.3;  // chance weight of SLOW while a SLOW is still running
var POWERUP_TYPES = ['shield', 'slow', 'repair', 'power', 'bomb'];
var POWERUP_STYLE = {
  shield: { color: '#66e0ff', letter: 'S' },
  slow:   { color: '#c58bff', letter: 'T' },
  repair: { color: '#5dff8a', letter: 'R' },
  power:  { color: '#ffb347', letter: 'P' },
  bomb:   { color: '#ff6b86', letter: 'B' }
};

// ---------- Arcade: weapon power, bombs, shooting enemies, boss ----------
// POWER (P) = +1 weapon level (max MAX_POWER_LEVEL from capsules). The weapon level is the combo bonus
// (1 / 2 / 3 bullets) plus the power level, at most MAX_WEAPON_LEVEL bullets. Real damage costs one power level.
// BOMB (B) = +1 bomb (max MAX_BOMBS). Double tap the screen (or press B) to use one: every WRONG ship and every
// enemy bullet is destroyed, the boss takes damage, but the CORRECT kanji ship survives (you still have to answer).
var MAX_WEAPON_LEVEL = 5;
var MAX_POWER_LEVEL = 2;
var POWER_WEIGHT = 1.5;      // capsule chance weight of POWER (SHIELD = 1); 0 when the power level is already max
var BOMB_WEIGHT = 0.6;       // capsule chance weight of BOMB; 0 when the bomb stock is full
var MAX_BOMBS = 3;
var BOMB_START = 1;          // bombs at the start of every stage
var BOMB_SCORE_PER_SHIP = 10;
var BOMB_BOSS_DAMAGE = 12;
var TAP_MAX_TIME = 0.18;     // a touch shorter than this (and without moving) is a tap; below AIM_DELAY so a tap never shoots
var TAP_MAX_MOVE = 14;       // pixels the finger may move during a tap
var DOUBLE_TAP_TIME = 0.35;  // two taps within this many seconds = bomb
var WEAPON_NAMES = ['', 'SINGLE SHOT', 'DOUBLE SHOT', 'TRIPLE SHOT', 'QUAD SHOT', 'MAX SHOT'];
var WEAPON_COLORS = ['', '#ffd21f', '#ffd21f', '#ff6b86', '#ff9a3c', '#c58bff'];

// Enemy fire: ships of the shooting kinds (normal / fast / big) may carry a gun (a small red bar under the kanji plate,
// it flashes white just before the shot). STAGE_FIRE = chance per ship, only from wave 2 on. Bullets fly straight down.
var ENEMY_BULLET_SPEED = 190;   // pixels per second at the reference screen height
var ENEMY_BULLET_DAMAGE = 10;
var ENEMY_FIRE_INTERVAL = 2.4;  // seconds between two shots of one ship
var ENEMY_FIRE_FIRST_MIN = 0.5; // first shot comes this many seconds after the ship is in the firing zone (random up to MAX)
var ENEMY_FIRE_FIRST_MAX = 1.3;
var ENEMY_FIRE_MIN_Y = 30;      // ships shoot only when their top is below this y ...
var ENEMY_FIRE_MAX_Y = 0.55;    // ... and above this part of the screen height (so a shot can always be dodged)
var ENEMY_BULLET_W = 6;
var ENEMY_BULLET_H = 12;
var STAGE_FIRE = { 1: 0, 2: 0.2, 3: 0.3, 4: 0.4, 5: 0.3 };

// Boss (the Boss Gate stage, stage 5 of every world): a boss fight is the last wave. Kanji ships keep coming
// while the boss shoots. Damage: a correct answer = BOSS_ANSWER_DAMAGE, one bullet = BOSS_SHOT_DAMAGE, bomb = BOMB_BOSS_DAMAGE.
var BOSS_PIXEL = 5;
var BOSS_HP = 150;
var BOSS_ANSWER_DAMAGE = 10;
var BOSS_SHOT_DAMAGE = 0.25;
var BOSS_DEFEAT_BONUS = 1000;
var BOSS_REST_Y = 64;           // top of the boss when it is in position
var BOSS_ENTER_SPEED = 70;      // pixels per second while it flies in
var BOSS_DYING_TIME = 1.8;      // seconds of chain explosions before the stage is complete
var BOSS_FIRE_INTERVAL = [2.2, 1.9, 1.6]; // seconds between attacks in phase 1 / 2 / 3
var BOSS_SWAY_SPEED = [0.7, 1.0, 1.3];    // sideways speed (radians per second) in phase 1 / 2 / 3
var BOSS_WAVE_SPEED = 70;       // speed of the kanji ships during the boss fight (slower: you also have to dodge)
var BOSS_FIRST_GROUP_DELAY = 2.6;
// The ONI SENTINEL mothership (v0.14.0): bridge dome on top, glowing core (C) in the middle, two armoured
// wings with cannons (G / Y) pointing down. 23 x 13 pixels, symmetric.
var BOSS_PIXELS = [
  '.........GGGGG.........',
  '........GLLLLLG........',
  '.......GLLWWWLLG.......',
  '..D...GRRLLLLLRRG...D..',
  '.DRD..GRRRRRRRRRG..DRD.',
  'DRRRDGRRDDDCDDDRRGDRRRD',
  'DRLRRRRDDCCWCCDDRRRRLRD',
  'DRRRRRRDDCCCCCDDRRRRRRD',
  '.DRRRDRRRDDDDDRRRDRRRD.',
  '..GRD.DRRDRRRDRRD.DRG..',
  '..GD...DRDRDRDRD...DG..',
  '..Y.....DGGDGGD.....Y..',
  '.........Y...Y.........'
];
var BOSS_W = BOSS_PIXELS[0].length * BOSS_PIXEL;
var BOSS_H = BOSS_PIXELS.length * BOSS_PIXEL;
var BOSS_CANNON_X = [-9, 9];    // wing cannons: pixel columns from the centre (the laser comes from here)
var BOSS_COLORS = [
  { R: '#9b6bff', D: '#4b2a9a', L: '#cbb0ff', W: '#ffffff', C: '#ff4df0', G: '#8a93a8', Y: '#ffd21f' },   // phase 1
  { R: '#ff7a1f', D: '#8a3a0a', L: '#ffc08a', W: '#ffe36b', C: '#ffe36b', G: '#9a8a7a', Y: '#ffffff' },   // phase 2
  { R: '#ff4d6d', D: '#7a0a26', L: '#ff9db0', W: '#ffffff', C: '#ffffff', G: '#6a5a66', Y: '#ff2d55' }    // phase 3
];
var BOSS_FLASH_COLORS = { R: '#ffffff', D: '#cfd6e6', L: '#ffffff', W: '#ffffff', C: '#ffffff', G: '#ffffff', Y: '#ffffff' };

// Score bonuses (added to the score when the wave / stage is cleared)
var WAVE_CLEAR_BONUS = 200;    // every cleared wave
var PERFECT_WAVE_BONUS = 100;  // extra, when the ship lost no HP during that wave
var STAGE_CLEAR_BONUS = 500;   // extra, for clearing the last wave of the stage
var WAVE_CLEAR_HEAL = 10;       // HP restored when a wave is cleared (campaign only, not after the last wave: stars use the HP left). 0 = off

// ---------- Sizes and fonts ----------
var ENEMY_WIDTH = 44;
var ENEMY_HEIGHT = 54;
var KANJI_VISIBLE_Y = 12; // an enemy can be hit only after its kanji is below the question banner
var KANJI_FONT = '"Hiragino Sans", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", "MS Gothic", sans-serif';

// ---------- Pixel ship drawing ----------
var PIXEL = 3;
var SHIP_COLORS = {
  R: '#e0123c', // body
  L: '#ff6b86', // light red highlight (nose and spine)
  D: '#8a0a26', // dark red shade
  C: '#66e0ff', // canopy
  B: '#d8f8ff', // canopy glint
  W: '#ffffff', // nose tip
  G: '#aeb6c6', // metal wing edge
  M: '#5b6578', // engine nozzle
  Y: '#ffd21f'  // wing tip light
};
// The shape is symmetric. Keep it 11 pixels wide and 10 rows high: the size is used for collisions.
// Twin cannons on the wings (W tip, G barrel), a wider wing with dark panel shading, and the nozzles under columns 3 and 7.
var SHIP_PIXELS = [
  '.....W.....',
  '....RLR....',
  '..W.RBR.W..',
  '..G.RCR.G..',
  '.GRRRCRRRG.',
  'GRRDRCRDRRG',
  'GRDRRLRRDRG',
  'YG.DRLRD.GY',
  'Y..RRDRR..Y',
  '...M...M...'
];
// Engine flame under each nozzle (columns 3 and 7): hot core first, cooler tip last (the last colour flickers)
var SHIP_FLAME_COLORS = ['#ffd21f', '#ff7a1f', '#d4143c'];
var SHIP_WIDTH = SHIP_PIXELS[0].length * PIXEL;
var SHIP_HEIGHT = SHIP_PIXELS.length * PIXEL;
// Crash hitbox: only the core of the ship counts (a classic shmup rule), so a ship that merely grazes the wing tip is not a hit
var SHIP_HIT_W = SHIP_WIDTH * 0.55;
var SHIP_HIT_H = SHIP_HEIGHT * 0.65;

var ENEMY_PIXEL = 4;
var ENEMY_PIXELS = [
  'B.......B',
  'BB.YYY.BB',
  'BBBYYYBBB',
  '.BBDDDBB.',
  '..B.D.B..'
];

// ---------- Enemy kinds ----------
// Every kind carries a kanji, exactly like the normal ship. The kind only changes how the ship behaves:
//   normal = the standard blue ship
//   fast   = orange, flies much faster (speedMult, capped by maxSpeed), worth more points
//   big    = purple, large and slow, takes 2 hits (armor) before the answer counts, worth double points
//   split  = green, ALWAYS a wrong answer: when it reaches SPLIT_AT_Y of the screen it breaks into 2 mini ships
//   mini   = small green ship made by a split, always a wrong answer, drifts sideways
// scale = size compared to the normal ship, score = points multiplier for a correct answer
var SPLIT_AT_Y = 0.35;  // the splitter breaks apart when its top is below this part of the screen height
var MINI_DRIFT = 70;    // sideways speed of the mini ships (pixels per second)
var ENEMY_KINDS = {
  normal: { scale: 1,    armor: 1, speedMult: 1,    maxSpeed: 0,   score: 1,   border: '#ffd21f',
            colors: { B: '#2f7bff', D: '#123a8a', Y: '#ffd21f', L: '#7fb2ff', W: '#ffffff' },
            sprite: [ // wings up, wings down (the ship flaps)
              ['B.......B', 'BB.LYL.BB', 'BBBYWYBBB', '.BBDDDBB.', '..B.D.B..'],
              ['.........', 'B..LYL..B', 'BBBYWYBBB', 'BBBDDDBBB', '.B..D..B.']
            ] },
  fast:   { scale: 1,    armor: 1, speedMult: 1.6,  maxSpeed: 170, score: 1.5, border: '#ff9a3c',
            colors: { B: '#ff7a1f', D: '#8a3a0a', Y: '#ffe36b', L: '#ffb36b', W: '#ffffff' },
            sprite: [ // a dart that points down; the wing tips sweep back and forth
              ['B.BBBBB.B', '.BBLYLBB.', '..BBYBB..', '...BDB...', '....D....'],
              ['.B.BBB.B.', 'B.BLYLB.B', '..BBYBB..', '...BDB...', '....D....']
            ] },
  big:    { scale: 1.5,  armor: 2, speedMult: 0.75, maxSpeed: 0,   score: 2,   border: '#b99bff',
            colors: { B: '#9b6bff', D: '#4b2a9a', Y: '#ffd21f', L: '#cbb0ff', W: '#ffffff' },
            sprite: [ // heavy armored hull with plating
              ['DBBBBBBBD', 'BBLLYLLBB', 'BDBYWYBDB', 'BBDDDDDBB', '.D.B.B.D.'],
              ['DBBBBBBBD', 'BBLLYLLBB', 'BDBYWYBDB', 'BBDDDDDBB', 'D..B.B..D']
            ] },
  split:  { scale: 1.25, armor: 1, speedMult: 0.9,  maxSpeed: 0,   score: 1,   border: '#5dff8a',
            colors: { B: '#3ddc84', D: '#1a7a46', Y: '#eaffb0', L: '#9bffbf', W: '#ffffff' },
            sprite: [ // two halves with a seam that opens and closes: it is about to break apart
              ['.BBB.BBB.', 'BLBYDYBLB', 'BBBBDBBBB', '.BBBDBBB.', '..B.D.B..'],
              ['.BBB.BBB.', 'BLBY.YBLB', 'BBBBDBBBB', '.BBBDBBB.', '..B.D.B..']
            ] },
  mini:   { scale: 0.75, armor: 1, speedMult: 1.1,  maxSpeed: 0,   score: 1,   border: '#5dff8a',
            colors: { B: '#3ddc84', D: '#1a7a46', Y: '#eaffb0', L: '#9bffbf', W: '#ffffff' },
            sprite: [ // a compact little bug
              ['.........', 'B.BBBBB.B', 'BBBYWYBBB', '.BBBDBBB.', '..B...B..'],
              ['.........', '.BBBBBBB.', 'BBBYWYBBB', 'B.BBDBB.B', '.........']
            ] }
};
// ---------- Enemy movement paths ----------
// A normal single ship (never a row / V, never a special kind) may fly a special path instead of falling straight.
// Which paths a stage uses, and how often, is set in STAGE_TUNING (paths / pathChance). The Introduction wave never uses them.
//   zigzag = sharp left-right turns (a triangle wave, not a smooth sway)
//   circle = loops around while it falls
//   side   = enters from the left or right edge, flies in diagonally, then falls straight
var PATH_ZIGZAG_AMP = 58;      // pixels from the centre line to each turn
var PATH_ZIGZAG_PERIOD = 2.0;  // seconds for one full left-right-left
var PATH_CIRCLE_RADIUS = 30;   // pixels
var PATH_CIRCLE_PERIOD = 3.0;  // seconds per loop
var PATH_SIDE_SPEED = 170;     // sideways speed (pixels per second) while flying in from the edge
var PATH_SIDE_START_MIN = 70;  // the side ship appears this far from the top (pixels) ...
var PATH_SIDE_START_RANGE = 70; // ... plus a random amount up to this
// Orderly movement: ships appear in fixed LANES (columns) instead of random x positions, every swaying ship moves
// in sync (same clock, same direction), and ships never fly through each other.
var LANE_GAP = 14;        // free space (pixels) between two neighbouring lanes, next to the ship width
var LANE_SWAY_PAD = 30;   // the lanes keep this much room to the screen edge; it is also the biggest sway distance
var LANE_CLEAR_Y = 130;   // a lane counts as busy while a ship is still above this y (pixels)
var SEP_GAP = 6;          // minimum free space (pixels) between a ship and the ship in front of it
var PATH_CLEAR_Y = 0.45;  // special paths (zigzag / circle / side) start only when every ship is below this part of the screen
var PATH_WAIT_MAX = 2.5;  // seconds a special-path ship may wait for that clear space; after that it flies a normal way
var ENEMY_FLASH_COLORS = { B: '#ffffff', D: '#cfd6e6', Y: '#ffffff', L: '#ffffff', W: '#ffffff' }; // shown for a moment when an armor hit lands

// ---------- Stage Wave System: timings and wave plans ----------
// A stage is played as a sequence of waves. Each wave is a fixed list of enemy groups (a single ship,
// a row or a V formation) that appear one after another. The next wave starts ONLY when every enemy of
// the current wave is defeated or has left the screen. When the last wave is cleared the game enters
// STATE_STAGE_COMPLETE, stores the result in stageResult and fires one "kanjiStriker:stageComplete" event.
var WAVE_INTRO_TIME = 1.6;  // seconds the "WAVE n" banner is shown (nothing spawns during it)
var WAVE_GAP_TIME = 0.5;    // short quiet pause after a wave is cleared, before the next banner
var V_FORMATION_LIFT = 40;  // how much higher the outer ships of a V start (pixels)
var PROMOTE_MIN_TIME = 3.0; // seconds: a ship that becomes the next question must still need at least this long to reach the player (a low ship leaves no time to answer, so a fresh ship comes from the top instead)
var EMPTY_SCREEN_GAP = 0.35; // when the screen is empty, the next group comes after this many seconds
var RESCUE_DELAY = 0.8;      // a missed correct target comes back after this many seconds (last group only)
var STAGE_COMPLETE_EVENT = 'kanjiStriker:stageComplete';

// Stage result screen: stars and XP
var STAGE_RESULTS_DELAY = 2.4; // seconds the STAGE CLEAR celebration (stars appear one by one) stays on the canvas before the results screen opens
var STAR_2_ACCURACY = 70;      // 2 stars: accuracy at least this many percent
var STAR_3_ACCURACY = 90;      // 3 stars: accuracy at least this many percent ...
var STAR_3_MIN_HP = 50;        // ... and at least this much HP left
var XP_STAGE_CLEAR = 50;       // XP for clearing a stage
var XP_PER_ANSWER = 5;         // XP for each correct answer
var XP_PER_WAVE = 10;          // XP for each wave cleared
var XP_THREE_STAR_BONUS = 25;  // extra XP for 3 stars

// speed = enemy speed in pixels per second (at the reference screen height), groupGap = seconds between groups
var WAVE_DEFS = [
  {
    name: 'Introduction',
    speed: 62,
    groupGap: 1.6,
    groups: [
      { count: 1, shape: 'single' },
      { count: 1, shape: 'single' },
      { count: 2, shape: 'row' },
      { count: 1, shape: 'single' }
    ]
  },
  {
    name: 'Formation Attack',
    speed: 74,
    groupGap: 2.4,
    groups: [
      { count: 2, shape: 'row' },
      { count: 3, shape: 'v' },
      { count: 3, shape: 'row' }
    ]
  },
  {
    name: 'Mixed Attack',
    speed: 86,
    groupGap: 2.0,
    sway: { chance: 0.5, amplitude: 26, period: 2.6 }, // half of the groups sway left and right
    groups: [
      { count: 1, shape: 'single' },
      { count: 2, shape: 'row' },
      { count: 3, shape: 'v' },
      { count: 1, shape: 'single' },
      { count: 3, shape: 'row' }
    ]
  },
  {
    name: 'Final Wave',
    speed: 98,
    groupGap: 1.7,
    sway: { chance: 0.7, amplitude: 34, period: 2.2 }, // most groups sway left and right
    groups: [
      { count: 2, shape: 'row' },
      { count: 3, shape: 'v' },
      { count: 1, shape: 'single' },
      { count: 3, shape: 'row' },
      { count: 2, shape: 'row' },
      { count: 1, shape: 'single' }
    ]
  }
];

// Difficulty per stage number (1-4). speed and gap multiply the wave values above:
// speed 1.1 = enemies 10% faster, gap 0.9 = the next group comes 10% sooner.
// sway multiplies how far swaying groups move sideways (0 = no swaying in that stage). In a wave with sway EVERY ship sways
// together, at most LANE_SWAY_PAD pixels (the chance value in WAVE_DEFS is no longer used).
// extraGroups are added to the end of every wave of that stage.
// paths = special movement paths (see Enemy movement paths) that single ships of that stage may use; pathChance = chance per single ship.
// specials = enemy kinds (see Enemy kinds) added as single ships to every wave EXCEPT the first one
// (Introduction); the Final Wave gets them twice. Stage 1 has none, so the first stage stays gentle.
var STAGE_TUNING = {
  1: { speed: 0.9, gap: 1.15, sway: 0, extraGroups: [], specials: [], paths: [], pathChance: 0 },                                  // New Kanji: gentle start
  2: { speed: 1.0, gap: 1.0, sway: 0.6, extraGroups: [], specials: ['fast'], paths: ['zigzag'], pathChance: 0.35 },                           // Review Run: fast ships appear
  3: { speed: 1.1, gap: 0.9, sway: 1.0, extraGroups: [{ count: 2, shape: 'row' }], specials: ['fast', 'big'],
       paths: ['zigzag', 'side'], pathChance: 0.4 }, // Big Waves: + armored big ships
  4: { speed: 1.2, gap: 0.8, sway: 1.3, extraGroups: [{ count: 3, shape: 'v' }, { count: 1, shape: 'single' }],
       specials: ['fast', 'big', 'split'], paths: ['zigzag', 'side', 'circle'], pathChance: 0.5 }                                                              // Hard Fight: + splitters
};
// The Boss Gate stage (5): normal waves 1-2 with these values, then the boss fight
STAGE_TUNING[5] = { speed: 1.1, gap: 0.9, sway: 1.0, extraGroups: [], specials: ['fast', 'big'], paths: ['zigzag', 'side'], pathChance: 0.35 };
var DEFAULT_TUNING = { speed: 1.0, gap: 1.0, sway: 1.0, extraGroups: [], specials: [], paths: [], pathChance: 0 };

// ---------- Endless mode (v0.7.0) ----------
// The ship that carries the kanji of the question bar is the BONUS target. Other ships may be shot when no BONUS kanji is waiting.
// Waves never stop: speed, group size, special ships and enemy fire all grow with the wave number.
var ENDLESS_ESCAPE_DAMAGE = 10;    // HP lost when the BONUS kanji reaches the bottom (other ships may pass for free, as in the campaign)
var ENDLESS_KILL_POINTS = 4;      // base points of a normal ship (x combo multiplier x ship kind); a BONUS kanji gives 10
var ENDLESS_POWERUP_EVERY = 8;    // a capsule drops every this many ordinary kills (BONUS kanji use POWERUP_EVERY)
var ENDLESS_BOSS_EVERY = 5;       // every 5th wave is a boss wave
var ENDLESS_SPEED_START = 62;     // ship speed of wave 1 (pixels per second at the reference height)
var ENDLESS_SPEED_STEP = 7;       // speed added by every wave
var ENDLESS_SPEED_MAX = 210;      // the speed never grows past this
var ENDLESS_WAVE_NAMES = ['Warm Up', 'Rush Hour', 'Swarm', 'Crossfire', 'Meteor Storm', 'Overdrive'];

// ---------- Polish: screen shake, floating points, master volume (v0.7.1) ----------
var SHAKE_ENABLED = true;     // false = never shake the screen (it is also off when the device asks for reduced motion)
var SHAKE_HURT = 6;           // pixels of shake when the ship takes real damage ...
var SHAKE_HURT_TIME = 0.25;   // ... for this many seconds (the shake fades out)
var SHAKE_BOMB = 9;
var SHAKE_BOMB_TIME = 0.35;
var SHAKE_BOSS_DOWN = 10;
var SHAKE_BOSS_DOWN_TIME = 0.7;
var FLOATER_LIFE = 0.9;       // seconds a floating "+points" text stays on screen
var FLOATER_RISE = 46;        // pixels per second it floats upwards
var MASTER_VOLUME = 0.85;     // 0-1, all sounds go through one volume control and a limiter

// ---------- Learning challenges (Phase 2) ----------
// Besides the normal "shoot the kanji for this meaning" question, a question can also be a READING, a VOCABULARY
// or a CONTEXT challenge (see js/challenges.js). The ships, the shooting and the scoring stay exactly the same: only
// the question bar and the text on the ship plates change. Everything here can be tuned without touching the code.
var CHALLENGE_ENABLED = true;               // false = the game plays exactly like before (kanji questions only)
var CHALLENGE_IN_ENDLESS = false;           // the ENDLESS mode keeps the plain kanji questions
var CHALLENGE_SKIP_STAGE_KINDS = ['learn']; // the "New Kanji" stage only introduces kanji
var CHALLENGE_WEIGHTS = { kanji: 5, reading: 2, vocab: 2, context: 1.5 }; // relative chance of every question type
var CHALLENGE_MIN_HITS = 3;                 // a kanji must have been answered correctly this often before it gets a harder question (3 = the mastered level: plain recall first, then reading / vocabulary / context)
var LEARN_HINT_HITS = 2;                    // campaign: a kanji answered correctly fewer times than this is SHOWN in the question bar (kanji = meaning), so a new kanji is learned by matching first and recalled from memory afterwards. 0 = never show the hint
var CHALLENGE_MAX_STREAK = 2;               // the same question type is never asked more than this many times in a row (new types: once)
var CHALLENGE_RECENT_MEMORY = 6;            // the last few asked words / sentences are not repeated
var CHALLENGE_MIN_OPTIONS = 8;              // fewer wrong options than this = fall back to the plain kanji question
var CHALLENGE_MAX_OPTIONS = 24;             // wrong options prepared per question (more than enough for one screen)
var CHALLENGE_LABEL_MAX_CHARS = { reading: 8, vocab: 22, context: 22 }; // longer answers do not fit on a ship plate
var CHALLENGE_PLATE_WIDTH = 52;             // drawn width of a ship plate that carries a text answer (the hitbox stays ENEMY_WIDTH)
var CHALLENGE_PLATE_MIN_FONT = 9;           // smallest font used on a plate
var CHALLENGE_WRONG_TOAST_TIME = 3.0;       // seconds the explanation of a wrong answer stays on screen (it never pauses the game)

// ---------- Spaced repetition (Phase 3) ----------
// Every kanji is tracked in four categories (kanji recognition, reading, vocabulary, context). Each category gets its own
// review schedule (js/srs.js). The learning data is saved under its own key; the old progress key is never changed.
var KEY_LEARNING = 'kanjiStrikerLearning'; // added in Phase 3 (versioned)
var SRS_ENABLED = true;                    // false = no review priorities (answers are still recorded)
// Scheduling (a modified SM-2). Intervals are in days.
var SRS_AGAIN_MINUTES = 10;                // wrong answer: review again after this many minutes
var SRS_FIRST_HARD_DAYS = 1;               // first success after "new" or after a mistake: hard / good / easy
var SRS_FIRST_GOOD_DAYS = 3;
var SRS_FIRST_EASY_DAYS = 7;
var SRS_SPACED_MIN = 0.1;                  // an answer earlier than this part of the interval changes nothing in the schedule
var SRS_RELEARN_DAYS = 1;                  // first success after a mistake: check again tomorrow, however fast the answer was
var SRS_HARD_FACTOR = 1.2;                 // later successes: interval x 1.2 (hard), x ease (good), x ease x 1.3 (easy)
var SRS_EASY_BONUS = 1.3;
var SRS_EASE_START = 2.5;
var SRS_EASE_MIN = 1.3;                    // a kanji that keeps failing never grows faster than x1.3 per review
var SRS_EASE_MAX = 3.0;
var SRS_EASE_AGAIN = -0.2;                 // ease change after a wrong answer / hard / easy answer
var SRS_EASE_HARD = -0.15;
var SRS_EASE_EASY = 0.15;
var SRS_MAX_DAYS = 180;                    // longest interval
// The game only knows right / wrong. A right answer counts as: easy = fast, hard = very slow, otherwise good.
var SRS_EASY_MS = 5000;
var SRS_HARD_MS = 20000;
var SRS_MAX_ANSWER_MS = 60000;             // slower than this (pause, waiting for a ship) = no information = good
// Mastery (per category and overall)
var MASTERY_MIN_ATTEMPTS = 5;              // a category cannot be mastered with fewer attempts
var MASTERY_MIN_STREAK = 3;                // ... or with a shorter streak of correct answers
var MASTERY_MIN_ACCURACY = 0.8;
var MASTERY_MIN_INTERVAL_DAYS = 14;        // ... or while the next review is closer than this
var MASTERY_OTHER_CATEGORIES = 2;          // a kanji is mastered when recognition AND this many other categories are
var MASTERY_REVIEWING_ACCURACY = 0.6;
// Weak kanji / categories (one wrong answer is never enough)
var WEAK_MIN_ATTEMPTS = 3;
var WEAK_ACCURACY = 0.6;
var WEAK_LAPSES = 2;                       // 2+ wrong answers and the last answer wrong also counts when accuracy < WEAK_LAPSE_ACCURACY
var WEAK_LAPSE_ACCURACY = 0.75;
var FORGOTTEN_DAYS = 7;                    // overdue by more than max(this, 3 x interval) = probably forgotten
var RECENT_WRONG_MS = 30 * 60 * 1000;      // "recently incorrect"
// How strongly the review state changes the chance that a kanji / question type is asked (1 = normal)
var SRS_W_OVERDUE = 3;
var SRS_W_RECENT_WRONG = 2.5;
var SRS_W_WEAK = 2;
var SRS_W_NOT_DUE = 0.7;
var SRS_W_MAINTENANCE = 0.4;               // mastered and not due: only an occasional maintenance review
var SRS_W_JUST_ASKED = 0.25;               // one of the last SRS_RECENT_KANJI kanji
var SRS_RECENT_KANJI = 3;
var SRS_W_CAT_NEW = 1.5;                   // a question type this kanji has not been asked in yet
var SRS_W_CAT_WEAK = 3;
var SRS_W_CAT_DUE = 2;
var SRS_W_CAT_MASTERED = 0.4;
var SRS_W_CAT_OTHER_WHEN_WEAK = 0.6;       // kanji with a weak category: the other types are asked less (focus on the weakness)
var SRS_SAVE_DELAY_MS = 1500;              // learning data is saved at most this often (and when the page is hidden)

// Wave-linked review (v0.8.0): the review system also shapes WHICH kanji the waves ask, not only how often.
var SRS_REVIEW_INJECT = 0.25;        // campaign: chance that a question comes from an EARLIER stage's due / weak kanji
var SRS_REVIEW_INJECT_BOSS = 0.5;    // the same chance during a boss wave (the boss is the "exam")
var SRS_REVIEW_POOL_MAX = 12;        // at most this many review kanji per stage (most urgent first)
var SRS_REVIEW_WARMUP = 2;           // the first questions of a run only use the stage's own kanji
var SRS_REVIEW_MIN_GAP = 2;          // never two review questions in a row
var SRS_RETRY_GAP = 3;               // a kanji that was missed comes back after this many questions (same run)
var SRS_RETRY_MAX = 2;               // ... at most this many times per kanji per run
var SRS_CONFUSION_STEP = 0.8;        // a decoy the player confused with the question gets +this weight per mistake
var SRS_CONFUSION_MAX = 3.5;         // limit of that weight

// ---------- Daily review (v0.19.0) ----------
var REVIEW_SIZE = 12;          // at most this many kanji in one session (about two minutes)
var REVIEW_MIN = 8;            // fewer due kanji than this: filled up with the ones not seen for the longest time
var REVIEW_NEEDED = 4;         // a session needs at least this many kanji the player has met
var REVIEW_RETRY_MAX = 1;      // a missed kanji is asked this many times more
var REVIEW_SPEED = 62;         // ship speed (pixels per second at the reference height)
var REVIEW_GROUP_GAP = 2.4;    // seconds between two groups
var REVIEW_REPAIR = 0.4;       // the ship cannot be destroyed: at 0 HP it is repaired to this share of its hull
var REVIEW_DAILY_XP = 50;      // extra for the first finished review of a day
var REVIEW_DAILY_CREDITS = 40;

// Adaptive difficulty (v0.9.0): the campaign watches the last answers and eases or raises the pace a little.
// 1 = the stage's normal numbers. Endless mode has its own ramp and is not affected.
var ADAPT_ENABLED = true;
var ADAPT_WINDOW = 8;          // how many recent answers are looked at
var ADAPT_MIN_SAMPLES = 4;     // no change before this many answers
var ADAPT_UP_ACCURACY = 0.9;   // recent accuracy at or above this: the game gets a little faster
var ADAPT_DOWN_ACCURACY = 0.6; // recent accuracy at or below this: the game gets a little calmer
var ADAPT_STEP = 0.03;         // change per answer
var ADAPT_MIN = 0.85;          // slowest: ship speed x0.85, shooters x0.85, longer pauses between groups
var ADAPT_MAX = 1.2;           // fastest: ship speed x1.2, shooters x1.2, shorter pauses
var ADAPT_LOW_HP = 0.3;        // HP at or below this share of max HP: always ease off

// Ship upgrades and credits (v0.10.0). The six upgrade ids and their max level (5) live in progression.js.
// Effect per upgrade level (the numbers are added up in getCombatStats):
var UPG_HULL_HP = 10;          // hull:        +10 max HP per level (100 -> 150)
var UPG_SHIELD_BUFFER = 10;    // shield:      +10 points of permanent shield per level (it absorbs crashes and bullets, NEVER wrong answers)
var SHIELD_WAVE_REGEN = 0.5;   //              share of the shield that comes back when a wave is cleared
var UPG_ENGINE_FOLLOW = 0.06;  // engine:      ship follows the finger +6% faster per level ...
var UPG_ENGINE_DASH = 0.06;    //              ... and the dash cooldown is 0.06 s shorter per level (level 5 reaches the floor below)
var DASH_COOLDOWN_MIN = 0.6;   //              the dash cooldown never goes below this
var UPG_WEAPON_DAMAGE = 0.15;  // weaponPower: +15% damage against the boss per level
var UPG_FIRE_RATE = 0.06;      // fireRate:    6% shorter time between shots per level (0.20 s -> 0.14 s)
var UPG_ENERGY_BOMB_EVERY = 2; // energy:      +1 starting bomb for every 2 levels (never above MAX_BOMBS)
// Prices: the next level of an upgrade costs UPGRADE_BASE_COST[id] x (next level). All five levels = 15 x base.
var UPGRADE_BASE_COST = { hull: 80, shield: 120, engine: 80, weaponPower: 100, fireRate: 100, energy: 120 };
// Player level needed to buy level 1 / 2 / 3 / 4 / 5 of an upgrade (the player level comes from XP)
var UPGRADE_LEVEL_REQ = [1, 2, 3, 5, 7];
// Credits: earned at the end of a run (a run that ends in game over pays too, so no run is wasted)
var CREDITS_PER_ANSWER = 1;        // each correct answer
var CREDITS_ANSWER_CAP = 80;       // ... at most this many per run
var CREDITS_STAGE_CLEAR = 30;      // clearing a campaign stage
var CREDITS_PER_STAR = 15;         // per star of that clear
var CREDITS_FIRST_CLEAR = 60;      // extra, only the first time a stage is cleared
var CREDITS_BOSS_CLEAR = 50;       // extra for clearing a boss stage
var ENDLESS_CREDIT_SCORE_DIV = 150; // endless: 1 credit per this many points ...
var ENDLESS_CREDIT_CAP = 120;      // ... at most this many (on top of the answer credits)

// ---------- Arcade evolution (v0.14.0): game feel, effects, enemy identity, boss attacks ----------
// Hit-stop: the whole battle freezes for a few hundredths of a second when something important is hit,
// so a hit is FELT (a standard arcade trick). Effects and the HUD keep drawing.
var HITSTOP_KILL = 0.035;       // correct kanji destroyed
var HITSTOP_PHASE = 0.12;       // boss changes phase
var HITSTOP_BOSS_DOWN = 0.18;   // boss destroyed
var COMBO_MILESTONES = [5, 10, 15, 20, 30, 40, 50]; // combo values that get a big on-screen callout (then every 25)
var KEY_MOVE_SPEED = 430;       // px/s the ship moves while an arrow key (or A / D) is held
var SHOT_SOUND_GAP = 0.09;      // seconds: the player's shot sound plays at most this often (quiet, never tiring)
var PARTICLE_BUDGET_SOFT = 0.65; // above this share of MAX_PARTICLES, explosions use fewer pieces

// Fast ships JINK: once they reach FAST_JINK_Y of the screen they flash, then throw themselves sideways.
var FAST_JINK_Y = 0.24;          // share of the screen height where the jink happens
var FAST_JINK_WARN = 0.28;       // seconds of warning flash before the jink
var FAST_JINK_TIME = 0.22;       // seconds the sideways move lasts
var FAST_JINK_DIST = 64;         // pixels moved sideways
// Kind-specific guns: big ships fire a twin spread, fast ships a shot aimed at the player, normal ships straight down
var BIG_SHOT_SPREAD = 42;        // sideways speed of each half of the twin shot
var FAST_SHOT_MAX_VX = 110;      // the aimed shot never flies more sideways than this (always dodgeable)
var GUN_CHARGE_TIME = 0.45;      // seconds a gun visibly charges before it fires

// Boss attacks (on top of the volleys in BOSS_FIRE_INTERVAL)
var BOSS_SWEEP_COUNT = 7;        // phase 2+: a stream of bullets that sweeps across the screen
var BOSS_SWEEP_GAP = 0.09;       // seconds between two bullets of the sweep
var BOSS_LASER_EVERY = 3;        // phase 3: every 3rd attack is a laser
var BOSS_LASER_WARN = 1.1;       // seconds the red warning line is shown before the beam (always enough to move away)
var BOSS_LASER_TIME = 0.55;      // seconds the beam burns
var BOSS_LASER_WIDTH = 18;       // pixels
var BOSS_PHASE_PAUSE = 1.2;      // seconds the boss stops attacking while it changes phase (its bullets are cleared)
var BOSS_NAME = 'ONI SENTINEL';
var BOSS_GLYPH = '鬼';       // 鬼 shown on the boss health bar

// ---------- Combat feel (v0.15.0) ----------
// CRITICAL (quick recall): the correct kanji destroyed within CRIT_TIME seconds after its ship became readable,
// with no mistake on this question, is a critical hit: double points, more boss damage and a bigger blast.
// It rewards knowing the kanji by heart, never shooting faster at random (a wrong hit cancels it).
var CRIT_TIME = 2.4;          // seconds the target ship may have been on screen
var CRIT_SCORE_MULT = 2;      // points of a critical answer
var CRIT_BOSS_MULT = 1.5;     // boss damage of a critical answer (x BOSS_ANSWER_DAMAGE)
var HITSTOP_CRIT = 0.07;      // a slightly longer freeze than an ordinary kill
// After a wrong answer the correct ship is marked for a moment, so the mistake teaches the right kanji.
var REVEAL_TIME = 1.6;        // seconds the correct ship is marked
var BOSS_CHIP_TICK = 0.35;    // seconds: damage from ordinary bullets on the boss is shown as one number this often

// ---------- Boss identities (v0.15.0) ----------
// Three bosses, each with its own sprite (23 x 13 like BOSS_PIXELS, so BOSS_W / BOSS_H stay the same), colours,
// movement and attack list. attacks[phase - 1] is a cycle: the boss uses its entries in order, one per volley.
// Attack names (js/arcade.js): fan3, fan5, aimed2, aimed3, sweep, wave, laser, twinlaser, strike, strike2,
// strike3, ring, wall. Every attack is telegraphed or slow enough to read.
// Which boss: campaign world 1 / 2 / 3 / 4 / 5 = BOSS_ORDER[(world - 1) % 3]; endless: the 1st, 2nd, 3rd ... boss wave
// cycles through BOSS_ORDER. Test link: add &boss=raijin (or oni / kitsune) to the page address.
function mirrorBossRows(halves) {
  return halves.map(function (row) {
    return row + row.slice(0, row.length - 1).split('').reverse().join('');
  });
}
var BOSS_ORDER = ['oni', 'raijin', 'kitsune'];
var BOSS_TYPES = {
  oni: {
    id: 'oni', name: 'ONI SENTINEL', glyph: '鬼', down: 'SENTINEL DOWN',
    pixels: BOSS_PIXELS, colors: BOSS_COLORS, cannons: BOSS_CANNON_X,
    move: 'sway', sway: BOSS_SWAY_SPEED, interval: BOSS_FIRE_INTERVAL,
    attacks: [['fan3'], ['fan5', 'sweep'], ['fan5', 'aimed3', 'laser']],
    taunts: ['THE SENTINEL IS ENRAGED', 'FINAL FORM - WATCH THE LASER']
  },
  // The thunder drum battleship: slow and heavy, calls lightning down on the player's position
  raijin: {
    id: 'raijin', name: 'RAIJIN DREADNOUGHT', glyph: '雷', down: 'DREADNOUGHT SUNK',
    pixels: mirrorBossRows([
      '..GGG......D', '.GYYYG....DL', 'GYCWCYG..DLL', 'GYCCCYGDDRRW', '.GYYYGDRRRRL', '..GGGDRRDDRR',
      '....DRRDCCDD', '...DRRDCCWCC', '..DRRRDDCCDD', '.DRLRRRDDDRR', 'DRRRDGGRRDDR', 'DRD..YG.DRRD',
      '.D....Y..YD.'
    ]),
    colors: [
      { R: '#2f8fff', D: '#163a7a', L: '#9fd0ff', W: '#ffffff', C: '#ffe14d', G: '#5b6a88', Y: '#ffe14d' },
      { R: '#ffb020', D: '#7a4a08', L: '#ffe08a', W: '#ffffff', C: '#7af0ff', G: '#7a6a50', Y: '#7af0ff' },
      { R: '#e8f4ff', D: '#4a5a88', L: '#ffffff', W: '#ffe14d', C: '#ff4dc4', G: '#2a3050', Y: '#ff4dc4' }
    ],
    cannons: [-8, 8],
    move: 'sway', sway: [0.45, 0.65, 0.85], interval: [2.4, 2.0, 1.7],
    attacks: [['aimed2', 'strike'], ['wave', 'strike2', 'fan5'], ['strike3', 'wave', 'aimed3', 'strike2']],
    taunts: ['THE DRUMS ROLL - MIND THE LIGHTNING', 'STORM FORM - FIND THE GAP']
  },
  // The fox spirit: blinks across the screen and fills it with slow fox-fire walls and rings
  kitsune: {
    id: 'kitsune', name: 'KITSUNE PHANTOM', glyph: '狐', down: 'PHANTOM BANISHED',
    pixels: mirrorBossRows([
      '..L.........', '..LL........', '..LRL.......', '..LRRL....DD', '..DRRRLDDRRR', '...DRRRRRRRL',
      '...DRRYYDRRR', '....DRRRRRCC', '.....DRRRCCW', '..G..DDRRRCC', '.GLG..DDRRRD', 'GL.LG...DDRD',
      'L...LG....GD'
    ]),
    colors: [
      { R: '#f4ecff', D: '#8a6ab8', L: '#ffffff', W: '#ffffff', C: '#ff6bd5', G: '#ff6bd5', Y: '#ff2d8a' },
      { R: '#ff9a3c', D: '#8a3a0a', L: '#ffe0b0', W: '#ffffff', C: '#ffe14d', G: '#ffe14d', Y: '#ff2d2d' },
      { R: '#7a5cff', D: '#2a1a6a', L: '#c8b8ff', W: '#ffffff', C: '#4dfff0', G: '#4dfff0', Y: '#4dfff0' }
    ],
    cannons: [-8, 8],
    move: 'blink', sway: [0.3, 0.4, 0.5], interval: [2.1, 1.9, 1.7], blink: [3.4, 2.8, 2.2],
    attacks: [['ring', 'aimed3'], ['wall', 'ring', 'aimed3'], ['twinlaser', 'ring', 'wall']],
    taunts: ['THE FOX FIRE SPREADS', 'NINE TAILS - STAY BETWEEN THE BEAMS']
  }
};
var BOSS_STRIKE_WARN = 0.85;    // seconds a lightning column is marked before it strikes
var BOSS_STRIKE_TIME = 0.22;    // seconds the bolt burns
var BOSS_STRIKE_WIDTH = 26;     // pixels
var BOSS_STRIKE_SPACING = 100;  // pixels between columns of a double / triple strike
var BOSS_ORB_SPEED = 150;       // slow fox-fire bullets (ring / wall)
var BOSS_BLINK_FADE = 0.3;      // seconds the fox fades out (and again in) when it blinks

// ---------- Knowledge first (v0.18.0) ----------
// Play-tests with simulated players showed that shooting everything without reading a kanji could clear stages, beat a
// boss and out-score a good player in ENDLESS. These rules make the kanji the thing that decides.
// 1. Always a choice: a target never flies alone, a wrong ship comes with it (or the next group comes sooner).
var CHOICE_ENABLED = true;
var CHOICE_ZONE = 0.6;             // a wrong ship above this part of the screen counts as a choice
var CHOICE_ESCORT_LIFT = 26;       // pixels the escort starts above its target
// 2. Guessing: a second wrong shot at the SAME question (the right ship is already marked) costs more HP.
var WRONG_REPEAT_DAMAGE = 15;
// 3. A critical hit is recall, not luck: after a wrong or missed answer this many correct answers give no critical.
var CRIT_FOCUS_ANSWERS = 2;
// 4. Look-alikes: once a kanji is known, wrong ships often carry one that looks similar (see LOOKALIKE_GROUPS in data.js).
var LOOKALIKE_CHANCE = 0.4;
// 5. Boss core: the hull is armoured. A correct answer opens the core for a moment, and only then bullets really hurt.
var BOSS_CORE_TIME = 2.5;          // seconds the core stays open after a correct answer
var BOSS_CORE_SHOT_MULT = 1.6;     // bullet damage while the core is open
var BOSS_ARMOR_SHOT_MULT = 0.2;    // bullet damage while it is closed
var BOSS_SECOND_TRY_MULT = 0.4;    // strike damage of an answer that needed a second try (its core stays closed too)
var BOSS_WRONG_REPAIR = 8;         // HP the boss repairs after a wrong answer (never back into an earlier phase)
// 6. ENDLESS: only BONUS kanji build the combo (so also the weapon and the healing). A wrong ship shot while the bonus
//    kanji is on screen breaks the chain a little and costs ENDLESS_WRONG_DAMAGE HP, unless it was in the way or already
//    low (then it was self-defence). Ships that pass by cost nothing, only a lost BONUS kanji does.
var ENDLESS_CHAIN_BREAK = 2;
var ENDLESS_WRONG_DAMAGE = 5;
var ENDLESS_DAMAGE_GROWTH = 0.12;  // both losses grow by this share per wave, so even a very good run ends at some point
var ENDLESS_DEFENCE_Y = 0.55;      // below this part of the screen every ship may be shot without losing the chain
// 7. Later worlds are a little harder (the player has upgrades by then). Values multiply STAGE_TUNING / STAGE_FIRE / BOSS_HP.
var WORLD_TUNING = {
  1: { speed: 1,    gap: 1,    fire: 1,    bossHp: 0.8 },
  2: { speed: 1.04, gap: 0.97, fire: 1.1,  bossHp: 0.9 },
  3: { speed: 1.08, gap: 0.94, fire: 1.2,  bossHp: 1 }
};

function worldTuning(worldId) {
  return WORLD_TUNING[worldId] || WORLD_TUNING[3];
}
