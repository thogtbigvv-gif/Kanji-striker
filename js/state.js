'use strict';
/* js/state.js - page elements and every variable that changes while the game runs.
   Load after config.js. */

// ---------- Page elements ----------
var appFooter = document.getElementById('appFooter');
var mainMenuSection = document.getElementById('mainMenuSection');
var gameSection = document.getElementById('gameSection');
var hangarSection = document.getElementById('hangarSection');
var hangarButton = document.getElementById('hangarButton');

var startGameButton = document.getElementById('startGameButton');
var kanjiCollectionButton = document.getElementById('kanjiCollectionButton');
var settingsButton = document.getElementById('settingsButton');
var pauseButton = document.getElementById('pauseButton');
var backToMenuButton = document.getElementById('backToMenuButton');

var collectionSection = document.getElementById('collectionSection');
var collectionSummary = document.getElementById('collectionSummary');
var collectionGrid = document.getElementById('collectionGrid');
var collectionReview = document.getElementById('collectionReview');
var collectionBackButton = document.getElementById('collectionBackButton');

var kanjiCardSection = document.getElementById('kanjiCardSection');
var kcardBody = document.getElementById('kcardBody');
var kcardPrevButton = document.getElementById('kcardPrevButton');
var kcardBackButton = document.getElementById('kcardBackButton');
var kcardNextButton = document.getElementById('kcardNextButton');

var settingsSection = document.getElementById('settingsSection');
var soundToggleButton = document.getElementById('soundToggleButton');
var resetProgressButton = document.getElementById('resetProgressButton');
var settingsMessage = document.getElementById('settingsMessage');
var settingsBackButton = document.getElementById('settingsBackButton');

var menuStars = document.getElementById('menuStars');
var menuXp = document.getElementById('menuXp');
var menuBest = document.getElementById('menuBest');
var menuNext = document.getElementById('menuNext');
var galaxyMapButton = document.getElementById('galaxyMapButton');
var howToButton = document.getElementById('howToButton');
var howSection = document.getElementById('howSection');
var howBackButton = document.getElementById('howBackButton');
var hpBarFill = document.getElementById('hpBarFill');
var questionMeaning = document.getElementById('questionMeaning');
var questionBar = document.getElementById('questionBar');
var questionReading = document.getElementById('questionReading'); // small reading line under a sentence question

var galaxySection = document.getElementById('galaxySection');
var galaxySummary = document.getElementById('galaxySummary');
var galaxyMeterFill = document.getElementById('galaxyMeterFill');
var galaxyList = document.getElementById('galaxyList');
var galaxyContinueButton = document.getElementById('galaxyContinueButton');
var galaxyBackButton = document.getElementById('galaxyBackButton');

var modeSection = document.getElementById('modeSection');
var modeCampaignButton = document.getElementById('modeCampaignButton');
var modeReviewButton = document.getElementById('modeReviewButton');
var modeReviewMeta = document.getElementById('modeReviewMeta');
var modeEndlessButton = document.getElementById('modeEndlessButton');
var modeBackButton = document.getElementById('modeBackButton');
var modeCampaignMeta = document.getElementById('modeCampaignMeta');
var modeCampaignStars = document.getElementById('modeCampaignStars');
var modeEndlessMeta = document.getElementById('modeEndlessMeta');
var modeMessage = document.getElementById('modeMessage');
var questionLabel = document.getElementById('questionLabel');

var resultsSection = document.getElementById('resultsSection');
var resultsKicker = document.getElementById('resultsKicker');
var resultsTitle = document.getElementById('resultsTitle');
var resultsStageName = document.getElementById('resultsStageName');
var resultsStars = document.getElementById('resultsStars');
var resultsBadge = document.getElementById('resultsBadge');
var resStatScore = document.getElementById('resStatScore');
var resStatDefeated = document.getElementById('resStatDefeated');
var resStatAccuracy = document.getElementById('resStatAccuracy');
var resStatCorrect = document.getElementById('resStatCorrect');
var resStatIncorrect = document.getElementById('resStatIncorrect');
var resStatCombo = document.getElementById('resStatCombo');
var resStatHp = document.getElementById('resStatHp');
var resXpClearLabel = document.getElementById('resXpClearLabel');
var resXpBonusLabel = document.getElementById('resXpBonusLabel');
var resXpClear = document.getElementById('resXpClear');
var resXpAnswersLabel = document.getElementById('resXpAnswersLabel');
var resXpAnswers = document.getElementById('resXpAnswers');
var resXpWavesLabel = document.getElementById('resXpWavesLabel');
var resXpWaves = document.getElementById('resXpWaves');
var resXpBonus = document.getElementById('resXpBonus');
var resXpTotal = document.getElementById('resXpTotal');
var resXpOverall = document.getElementById('resXpOverall');
var learnNewChips = document.getElementById('learnNewChips');
var learnCorrectChips = document.getElementById('learnCorrectChips');
var learnWrongChips = document.getElementById('learnWrongChips');
var learnReviewChips = document.getElementById('learnReviewChips');
var resultsNext = document.getElementById('resultsNext');
var resultsNote = document.getElementById('resultsNote');
var resultsNextButton = document.getElementById('resultsNextButton');
var resultsRetryButton = document.getElementById('resultsRetryButton');
var resultsMapButton = document.getElementById('resultsMapButton');

var hpDisplay = document.getElementById('hpDisplay');
var scoreDisplay = document.getElementById('scoreDisplay');
var comboDisplay = document.getElementById('comboDisplay');
var hpBarLag = document.getElementById('hpBarLag');
var hudHp = document.getElementById('hudHp');
var hudCombo = document.getElementById('hudCombo');
var resCredits = document.getElementById('resCredits');
var resCreditsTotal = document.getElementById('resCreditsTotal');
var resPilotLevel = document.getElementById('resPilotLevel');
var resPilotFill = document.getElementById('resPilotFill');
var resPilotXp = document.getElementById('resPilotXp');
var resLevelUp = document.getElementById('resLevelUp');

var canvas = document.getElementById('gameCanvas');
var ctx = canvas.getContext('2d');

// ---------- Game state ----------
var currentState = STATE_MENU;
var animationFrameId = null;
var lastTime = 0;
var totalTime = 0;
var questionSerial = 0; // changes for every new question, so old enemies can never match a new one
var answered = 0;       // correct answers in this run

var viewWidth = 0;
var viewHeight = 0;

var hp = 100;
var score = 0;
var combo = 0;

var player = {
  x: 0,
  y: 0,
  targetX: 0,
  isDragging: false,
  pointerId: null,
  dragPointerX: 0, // finger position when the touch started (relative control)
  dragShipX: 0,    // ship target position when the touch started (relative control)
  aimX: 0,         // finger position where it last rested (anchor of the aim lock)
  aimTimer: 0,     // seconds the finger has rested on the anchor
  fireHeld: false, // true while shooting is allowed (finger resting for at least AIM_DELAY)
  lastPointerX: 0, // latest finger position (used to re-anchor the control after a dash)
  bank: 0,         // -1..1: how far the ship leans into its movement (drawing only)
  prevX: 0         // x of the previous frame (to measure the ship's speed for the lean)
};

var keysDown = {};            // keyboard: keys held right now (arrows / A / D move, Z / J / Enter fire)
var keyFireHeld = false;      // true while a keyboard fire key is held
var overlayTime = 0;          // seconds since the STAGE CLEAR / GAME OVER overlay appeared (for its animation)
var floaters = [];            // floating texts: { x, y, text, color, life }
var shakeTime = 0;            // seconds of screen shake left
var shakeTotal = 0.01;        // length of the current shake (for the fade out)
var shakeMag = 0;             // strength of the current shake in pixels
var reduceMotion = false;     // true when the device asks for less motion: no screen shake
try {
  reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
} catch {
  /* ignore: shake stays allowed */
}

// Numbers of one run (added to the stage result)
function newRunStats() {
  return { correct: 0, wrong: 0, missed: 0, maxCombo: 0, shotsFired: 0, shotsHit: 0, bombsUsed: 0, crits: 0, hpLost: 0 };
}

var question = KANJI_LIST[0];
var challenge = null;          // the learning challenge of the current question (reading / vocab / context), null = plain kanji question
var questionPool = KANJI_LIST; // kanji that can become the question (replaced by the stage's own kanji)
var decoyPool = KANJI_LIST;    // kanji that can appear as wrong answers (stage kanji + its review kanji)
var enemies = [];
var bullets = [];
var particles = [];
var powerups = [];      // falling capsules: { type, x, y, dead }
var shieldActive = false; // true while the ship carries a shield
var shieldBuffer = 0;     // points left of the permanent shield upgrade (see combatStats.shieldCapacity)
var runCredits = 0;       // credits earned by the run that just ended (shown later on the results screen)
var creditsAwarded = false; // true once this run has paid its credits (a run pays only once)
var slowTimer = 0;        // seconds of SLOW left (0 = not active)
var runStats = newRunStats(); // numbers of the current run (see newRunStats)
var waveHpLost = false;   // true when the ship took damage during the current wave (no PERFECT bonus)
var perfectWaves = 0;     // waves of this run cleared without losing HP
var bonusScore = 0;       // total points of wave / stage bonuses in this run
var powerLevel = 0;       // weapon levels from P capsules (one is lost when the ship takes real damage)
var bombs = 0;            // bombs in stock
var bombFlash = 0;        // seconds left of the white bomb flash
var enemyBullets = [];    // shots of the enemies and the boss: { x, y, vx, vy, dead }
var boss = null;          // the boss of a Boss Gate stage (null = none): see spawnBoss()
var tapStart = null;      // the touch that may become a tap: { id, t, x }
var lastTapAt = 0;        // time of the last tap (0 = none), for the double tap bomb
var dashTimer = 0;        // seconds of dash movement left (0 = not dashing)
var dashInvuln = 0;       // seconds of ghost time left (dash + grace): nothing can hurt the ship
var dashCooldown = 0;     // seconds until the next dash is possible
var dashDir = 0;          // -1 = left, 1 = right
var dashGhosts = [];      // afterimages of the dash: { x, y, life }
var flickTrail = [];      // recent finger positions: { t, x } (to detect a flick)
var lastKeyDir = 1;       // last direction pressed on the keyboard (a Space dash goes this way)
var fireTimer = 0;
var damageFlash = 0;
var missedSerial = -1;   // questionSerial of the last question that got a wrong hit or a missed target (no critical then)
var wrongSerial = -1;   // serial of the last question that got a wrong shot (a second one costs more)
var critLock = 0;       // correct answers left without a critical hit after a mistake (CRIT_FOCUS_ANSWERS)
var gameOverAt = 0;
var bestScore = 0;
var gameMode = MODE_CAMPAIGN; // MODE_CAMPAIGN, MODE_REVIEW or MODE_ENDLESS (set when a run starts)
var endlessBest = 0;          // best score of the endless mode (saved separately from bestScore)
var endlessKills = 0;         // ships shot down in the current endless run
var newBest = false;
var toast = { text: '', color: '#ffffff', time: 0, lines: [] }; // lines = optional smaller lines under the text
var progress = {};
var totalXp = 0;              // total XP from all stage results (saved)
var runKanji = {};            // kanji -> { correct, wrong } counted during the current run
var priorHits = {};           // kanji -> hits saved before the current run started (to find NEW kanji)
var howPlayAfter = false;     // true when the help screen was opened by the first PLAY: GOT IT then starts the game
var quitArmed = false;        // true after the first tap on MENU during a stage (second tap quits)
var quitTimer = null;
var lastQuestionText = '';
var resultsTimer = null;      // timer that opens the results screen after the STAGE COMPLETE text
var campaign = null;          // saved campaign progress (see storage.js)
var campaignReadOnly = false; // true if the saved campaign data comes from a newer version
var soundEnabled = true;
var audioContext = null;
var audioOutput = null;      // where the sounds are sent (see buildAudioOutput in audio.js)

// ---------- Stage / wave state ----------
var currentStageId = null;     // id of the stage being played, e.g. "w1-s1"
var currentStage = null;       // its entry in CAMPAIGN_STAGES (world, number, kanji, ...)
var stageWaves = [];           // the waves of the stage being played
var stageCompleteFired = false; // makes sure the completion happens only once per run
var stageResult = null;        // filled when the last wave is cleared; read by the later Stage Clear step
var targetLost = false;        // true after the correct target was missed and no new target has spawned yet
var rescueTimer = -1;          // countdown for the rescue ship (-1 = not running)
// phase: 'none' | 'intro' (banner) | 'spawning' | 'clearing' (all spawned, waiting) | 'gap' (between waves)
var waveState = { index: 0, phase: 'none', timer: 0, groupIndex: 0, groupTimer: 0 };

// Test hook: open the page with ?stage=w1-s5 and START GAME plays that stage even if it is still locked
var debugStageId = null;
try {
  var debugParam = new URLSearchParams(window.location.search).get('stage');
  if (debugParam && CAMPAIGN_STAGES[debugParam]) {
    debugStageId = debugParam;
  }
} catch {
  /* ignore: no test hook */
}

// Test hook: &boss=raijin (or oni / kitsune) makes every boss wave use that boss (see BOSS_TYPES)
var debugBossId = null;
try {
  debugBossId = new URLSearchParams(window.location.search).get('boss');
} catch {
  /* ignore: no test hook */
}

var START_BUTTON_LABEL = startGameButton.textContent;
var startLabelTimer = null;
