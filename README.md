# 🚀 KANJI STRIKER

> **Learn Japanese. Fight through the galaxy.**

**KANJI STRIKER** is a mobile-first Japanese Kanji learning arcade game built around a classic vertical 2D space shooter. It combines retro pixel-art arcade action with Japanese kanji practice (JLPT N5–N1 focus). Meanings are shown in Mongolian.

---

## ✨ Features

- **Arcade shooter gameplay:** Drag to move your ship. Hold your finger still for a moment and the ship starts shooting, so you never fire by accident while moving.
- **Learning challenges (Phase 2):** From the second stage on, a question can also be a **Reading** challenge (read a word, shoot the right reading), a **Vocabulary** challenge (shoot the Mongolian meaning of a word) or a **Context** challenge (shoot the translation of a sentence). All settings are in `config.js` ("Learning challenges"); `CHALLENGE_ENABLED = false` turns them off.
- **Learn while you play:** A Mongolian meaning is shown as the question. Shoot the enemy ship that carries the matching kanji. Shooting a wrong kanji costs HP and resets your combo.
- **Campaign:** 5 galaxies (JLPT N5 → N1), each with 5 stages: New Kanji, Review Run, Big Waves, Hard Fight and Boss Gate. Progress is saved by stage.
- **Wave system:** Every stage is played in waves (introduction, formation attack, mixed attack, final wave).
- **Enemy types:** Normal, fast, big (armored), and splitting ships.
- **Boss fights (v0.15.0: three bosses):** Every boss has its own ship, colours, movement and three phases of attacks, a warning siren, a phase break and a chain-explosion death. Kanji ships keep coming during the fight.
  - **ONI SENTINEL** 鬼 (World 1): fan shots, a sweeping volley, a telegraphed laser.
  - **RAIJIN DREADNOUGHT** 雷 (World 2): calls marked lightning columns down on your position, swinging bullet streams.
  - **KITSUNE PHANTOM** 狐 (World 3): blinks across the screen, rings and walls of slow fox-fire with a gap, twin lasers.
  - Worlds 4 and 5 repeat the order. ENDLESS cycles through all three boss waves.
- **Critical hits (v0.15.0):** Destroy the correct kanji within 2.4 seconds of its ship appearing, without a mistake on that question, for a **CRITICAL**: double points and 1.5x boss damage. It rewards knowing a kanji by heart.
- **Mistakes teach (v0.15.0):** After a wrong answer the ship with the right answer is marked with green brackets for a moment. Lost HP is shown as a number at the ship.
- **Power-up capsules:** Shield (S), Slow time (T), Repair (R), Power (P) and Bomb (B). Fly into a capsule to collect it.
- **Bombs:** Double tap the screen (or press `B`) to destroy every wrong ship and enemy bullet. The correct kanji ship survives, so you still have to answer.
- **Dash:** Flick your finger sideways (or press `Space` / `Shift`) to dash. The ship is a ghost during the dash. Cooldown 1.2 s.
- **Stage results screen:** Score, accuracy, best combo, XP, 1–3 stars and a kanji learning summary (new, correct, incorrect, needs review).
- **Kanji collection and kanji cards (v0.11.0):** See which kanji you have discovered. Tap a collected kanji to open its **kanji card**: meaning, on / kun readings, common words, example sentences and the review state (mastery bar, next review time) of every question type. PREV / NEXT move through the collected kanji.
- **Hangar (v0.14.0):** Spend the credits you earn on six ship upgrades (hull, deflector, engines, plasma core, autoloader, bomb bay). Higher upgrade levels need a higher pilot level. REFUND ALL gives every credit back.
- **Arcade feel (v0.14.0):** Explosions with debris, smoke and shock rings, hit-stop on kills, muzzle flashes, kanji pop-ups, combo banners, a layered parallax space backdrop that changes per wave, and an animated HUD. All extra motion is reduced when the device asks for reduced motion.
- **Soundtrack (v0.17.0):** Generated chiptune music in a Japanese scale, no audio files: a calm menu track, a driving battle track that gets busier on later waves, and a faster, darker boss track. It goes quieter while paused. MUSIC in Settings (off also when SOUND is off).
- **Medals (v0.17.0):** 19 medals (combos, critical hits, flawless and perfect stages, each boss, clearing a world, kanji collected, endless waves, pilot level, first upgrade). Each pays credits once (1875 CR in total). New MEDALS screen in the menu; medals earned in a run are listed on the results screen.
- **Vibration (v0.17.0):** Short vibrations on hits, bombs, critical hits and boss phases on phones that support it (most Android browsers; iPhone Safari does not). VIBRATION in Settings.
- **Sound effects:** Generated sounds (no audio files): shots, explosions, armor hits, dash, power-ups, boss siren and laser. Can be turned off in Settings.
- **Daily review (v0.19.0):** A two-minute run of the kanji that are due today, asked in the type you know least (meaning, reading, word or sentence). The answer is never shown, missed kanji come back, the ship cannot be destroyed, and finishing once a day builds a streak.
- **Three game modes:** PRESS START opens a mode screen. **CAMPAIGN** is the galaxy stage game. **ENDLESS** never stops: shoot the BONUS kanji to build your combo (v0.18.0), the waves get harder, and every 5th wave is a boss.
- **Mobile-first design:** Optimized for portrait smartphone browsers with responsive Canvas rendering.
- **Zero dependencies:** Pure **HTML5, CSS3 and Vanilla JavaScript**. No frameworks, no npm, no build tools.

> Note: **World 1 (N5)**, **World 2 (N4)** and **World 3 (N3)** have kanji data (40 kanji each, 10 new kanji in each of stages 1–4; stage 5 is the Boss Gate). Worlds 4–5 are marked "not ready" until their kanji are added. A world uses the kanji of its own JLPT level only (`WORLD_KANJI` in `js/data.js`).

---

## 🎮 Controls

| Action | Touch / mouse | Keyboard |
| --- | --- | --- |
| Move ship | Drag your finger or mouse | Hold `←` / `→` (or `A` / `D`) |
| Shoot | Hold still for a moment | Hold `Z`, `J` or `Enter` (or hold the mouse button still) |
| Bomb | Double tap | `B` |
| Dash | Flick sideways | `Space` / `Shift` |
| Pause | PAUSE button | `P` / `Esc` |

---

## 📂 Project Structure

```text
Kanji-striker/
│
├── index.html        # Page structure and all screens (menu, collection, kanji card, settings, game, results)
├── css/              # Retro pixel-art styling and mobile layout, one file per part (v0.11.1)
│   ├── base.css          # Colour palette (:root), reset, app frame, footer, keyboard focus
│   ├── buttons.css       # .menu-button family (used on every screen)
│   ├── menu.css          # Main menu: layout and v0.6.0 additions
│   ├── menu-attract.css  # Main menu: arcade attract look (v0.7.0), overrides menu.css
│   ├── game.css          # Game screen: HUD, canvas, controls, HP bar, question bar
│   ├── panels.css        # Kanji collection and settings
│   ├── how-to.css        # HOW TO PLAY screen
│   ├── results.css       # Stage results screen
│   ├── galaxy.css        # Galaxy map
│   ├── mode-select.css   # CAMPAIGN / ENDLESS screen
│   ├── kanji-card.css    # Kanji card
│   ├── polish.css        # UX/UI polish layer (v0.13.0)
│   ├── arcade.css        # Arcade HUD, hangar menu button, pilot/credits results (v0.14.0)
│   ├── hangar.css        # HANGAR screen (v0.14.0)
│   └── medals.css        # MEDALS screen and button (v0.17.0)
├── manifest.webmanifest  # App name, colours and icons (install as an app)
├── sw.js             # Service worker: offline play and install. Must stay in the project root (v0.14.0 moved it out of js/)
├── icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png   # App icons (project root)
└── js/
    ├── data.js       # Kanji list (meaning, readings, vocabulary, example sentences, JLPT), worlds and stages
    ├── kanji-info.js # Safe helper functions to read the kanji learning data
    ├── srs.js        # Spaced repetition: review schedule, mastery, weak kanji, review queue (Phase 3)
    ├── challenges.js # Reading / Vocabulary / Context questions (text on ships, question bar, feedback)
    ├── config.js     # Tuning numbers, sprites, enemy kinds, wave plans
    ├── state.js      # Page elements and game variables
    ├── storage.js    # localStorage: best score, kanji progress, campaign progress
    ├── progression.js # Player level, progression save, credit API, combat stats
    ├── audio.js      # Sound effects (tones and filtered noise)
    ├── music.js      # Generated soundtrack (menu / battle / boss) and phone vibration (v0.17.0)
    ├── fx.js         # Particles, explosions, rings, hit-stop, screen flash, kanji pops, banners, sprite cache (v0.14.0)
    ├── backdrop.js   # Parallax space backdrop: nebula, planet, star layers (v0.14.0)
    ├── waves.js      # Wave system, stage plan, stage complete
    ├── enemies.js    # Questions, enemy spawning, damage and answer rules
    ├── arcade.js     # Enemy fire, boss, bombs, power-up capsules
    ├── endless.js    # Endless mode: wave generator, kill rules, start
    ├── game.js       # Start / pause / menu, gameplay update, game loop
    ├── render.js     # Screens, HUD, canvas size, drawing
    ├── hangar.js     # HANGAR screen: buy and refund upgrades (v0.14.0)
    ├── review.js     # DAILY REVIEW mode and streak (v0.19.0)
    ├── medals.js     # Medals and the MEDALS screen (v0.17.0)
    ├── input.js      # Touch / mouse / keyboard, buttons, window events
    ├── script.js     # Startup
    └── pwa.js        # Service worker registration and the INSTALL APP button (v0.11.2)
```

The stylesheets are plain `<link>` files. **The load order in `index.html` matters** (later rules override earlier ones of the same strength): `base → buttons → menu → menu-attract → game → panels → how-to → results → galaxy → mode-select → kanji-card → polish → arcade → hangar → medals`. To change a colour, edit `:root` in `css/base.css`.

The scripts are plain `<script>` files (not ES modules) that share global variables, so **the load order in `index.html` matters**. Keep it exactly as listed above: `data → kanji-info → config → state → storage → progression → audio → music → fx → backdrop → waves → challenges → srs → enemies → arcade → endless → review → game → render → hangar → medals → input → script → pwa`.

---

## ▶️ How to Run

1. Download or clone the repository.
2. Open `index.html` in a browser. No install is needed. Offline play and INSTALL APP need the page to be served over http(s), for example `python3 -m http.server` in the project folder and then `http://localhost:8000`.
3. For the best experience, open it on a phone in portrait mode.

---

## 💾 Saved Data

Progress is stored in the browser with `localStorage`. These keys must never be renamed, or players lose their saved progress:

- `kanjiStrikerBestScore`
- `kanjiStrikerProgress`
- `kanjiStrikerSound`
- `kanjiStrikerCampaign`
- `kanjiStrikerXp`
- `kanjiStrikerEndlessBest` (added in v0.7.0)
- `kanjiStrikerHelpSeen` (HOW TO PLAY was shown once)
- `kanjiStrikerLearning` (review / SRS data)
- `kanjiStrikerProgressionV1` (credits and ship upgrades)
- `kanjiStrikerMedals` (earned medals, added in v0.17.0)
- `kanjiStrikerDaily` (daily review streak, added in v0.19.0): `{ v: 1, last: 'YYYY-MM-DD', streak, best, total }`. `last` is the local day of the last finished review.
- `kanjiStrikerMusic`, `kanjiStrikerVibration` (`on` / `off` settings, added in v0.17.0)
- `kanjiStrikerCampaignCorrupt`, `kanjiStrikerLearningCorrupt`, `kanjiStrikerProgressionV1Corrupt` (backup copies kept if a save could not be read)

Settings → **RESET PROGRESS** clears all saved progress (credits, upgrades, medals and the review streak included). The sound, music and vibration settings are kept.

---

## 🧪 Test Links

Add a stage id to the page address to play a locked stage while testing:

- `index.html?stage=w1-s4` – World 1, stage 4 (shooter enemies)
- `index.html?stage=w1-s5` – World 1, stage 5 (boss fight)
- `index.html?stage=w1-s5&boss=raijin` – the same fight against another boss (`oni`, `raijin` or `kitsune`)

---

## 🛠️ Tuning the Game

To change how the game feels (speeds, damage, fire rate, power-up drop rate, wave plans), edit the numbers in `js/config.js`. To add kanji, edit `js/data.js`.

---

## 📜 Changelog

### v0.4.0

- Clearing a stage now saves campaign progress (stage unlocks, best score, best stars, plays). Game over counts as an attempt.
- Stage results screen is connected: stars, XP, kanji learning summary, NEXT STAGE / RETRY / MENU.
- Total XP is saved in `kanjiStrikerXp` and cleared by RESET PROGRESS.

### v0.5.0

- New **Galaxy Map** screen: START GAME opens it. All worlds and stages are listed with stars, the next stage is highlighted, locked stages are greyed, worlds without kanji show COMING SOON. Tap a stage to play it, or press CONTINUE.
- The results screen's GALAXY MAP button now opens this screen.

### v0.6.0 – UX / UI

- Main menu: progress strip (stars, XP, best score), a "next stage" line, **PLAY** continues straight into the next stage, separate **GALAXY MAP**, **KANJI**, **HELP**, **SETTINGS**. Slow starfield drift.
- **How to play** screen (Mongolian text). Shown automatically the first time you press PLAY. New key `kanjiStrikerHelpSeen`.
- Game screen: the question is now a large bar above the playfield (new highlight when it changes). HP is a bar that turns yellow and red (pulsing) when low.
- **MENU** during a stage needs a second tap (the first tap pauses), so a slip cannot throw away a run.
- Galaxy Map rows show kanji count or best score. Collection screen has a legend.
- Accessibility: visible keyboard focus, touch targets at least 48px, brighter small text, reduced-motion support.

### v0.7.0 – ENDLESS mode

- **Mode screen** after PRESS START: CAMPAIGN (as before) or ENDLESS. The old PLAY-straight-into-the-next-stage is now the CAMPAIGN button.
- **ENDLESS rules:** every ship can be shot down for points and combo, and shooting a "wrong" kanji costs nothing. The ship that carries the kanji of the question bar is the **BONUS** target (more points, saved to your kanji progress). A ship that reaches the bottom costs 4 HP. 10 kills in a row heal a little, and capsules drop every 8 kills.
- **Difficulty** grows with each wave: faster ships, bigger groups, fast / armored / splitting ships, enemy fire and special flight paths. Every 5th wave is a boss wave.
- ENDLESS has its **own best score** (`kanjiStrikerEndlessBest`). It gives no stars, XP or stage unlocks. All numbers are in `js/config.js` under "Endless mode".

### v0.7.1 – Polish, no new gameplay

- **Game feel:** short screen shake when the ship is hit, when a bomb goes off and when a boss falls (off automatically if the device asks for reduced motion, or set `SHAKE_ENABLED = false`). Floating "+points" texts where a ship was shot down. Sparks now fade out.
- **Sound:** every sound now goes through one master volume and a limiter, so busy moments (a full endless wave) no longer clip or crackle. Volume: `MASTER_VOLUME` in `js/config.js`.
- **Install as an app:** added `manifest.webmanifest`, icons and phone meta tags. On a phone use "Add to Home Screen" and the game opens full screen without the browser bar.
- Fix: a ship escaping in ENDLESS no longer plays the hurt sound twice.

---

### v0.19.0 – Long-term memory

- **Fix: the review schedule only counts spaced answers.** Before, four quick right answers in one run pushed the next review 180 days away, and a right answer seconds after a mistake waited 3 days. Now an interval grows by the share of it that has really passed, several answers in one sitting count as one review, and a kanji that was missed is checked again the next day.
- An answer given while the question bar shows the kanji itself ("NEW KANJI") only counts as *seen*: the first real recall is due 10 minutes later.
- New mode **DAILY REVIEW** (`js/review.js`, settings in `config.js` "Daily review"): up to 12 due, missed or weak kanji, filled up to 8 with the ones not seen for the longest time. Needs 4 kanji the player has met. The first finished review of a day gives +50 XP and +40 CR.
- The main menu shows how many kanji are due.
- Save data: new key `kanjiStrikerDaily`. `kanjiStrikerLearning` keeps its format and content. Long intervals saved by older versions are not rewritten: they correct themselves at the next answer, and DAILY REVIEW fills short sessions with the kanji not seen for the longest time.

### v0.18.0 – World 3 (N3), knowledge first

- **World 3 "Advanced Galaxy" is playable:** 40 N3 kanji with Mongolian meaning, readings, 3 words and an example sentence each. Stage 1: feelings (愛 悲 喜 怒 笑 夢 幸 恐 感 想); stage 2: body and nature (顔 頭 歯 髪 声 雪 光 葉 石 草); stage 3: actions (泳 飛 投 打 乗 落 洗 忘 守 助); stage 4: ideas and qualities (神 福 美 静 深 若 危 勝 負 命). Its Boss Gate is the KITSUNE PHANTOM. New medal N3 CLEARED.
- **Why the rules changed:** simulated players (from "knows every kanji" to "holds fire and never reads") showed that shooting without reading could win stages and bosses and gave the best ENDLESS score. The numbers are in `js/config.js` ("Knowledge first").
- **Always a choice:** a target no longer flies alone, a wrong ship comes with it (except the first wave of stage 1-1).
- **Look-alikes:** once a kanji is known, wrong ships often carry a similar one (持 / 投 / 打, 若 / 葉 / 草, `LOOKALIKE_GROUPS` in `js/data.js`).
- **Guessing costs more:** a second wrong shot at the same question costs 15 HP. After a mistake the next correct answers give no critical hit.
- **Boss core:** the hull is armoured. A correct first answer opens the core for 2.5 seconds, and only then bullets hurt. A wrong answer repairs the boss a little.
- **ENDLESS:** only BONUS kanji build the combo (weapon, healing, score). Shooting another ship while the BONUS kanji is on screen costs 5 HP and 2 combo, losing a BONUS kanji costs 10 HP, other ships may pass for free. Both losses grow with the wave number, and late waves are faster. Critical hits now work here too.
- **Worlds get harder:** World 2 and 3 are a little faster and shoot more (`WORLD_TUNING`).
- **Fix:** vocabulary questions no longer offer a word that shares a kanji with the asked word (it could be a synonym and also right). The rescue ship follows the adaptive difficulty.
- Saved keys: nothing changed.

### v0.17.0 – Music, medals, vibration

- **Soundtrack:** `js/music.js` schedules chiptune notes with WebAudio a little ahead of time (steady beat even when a frame is late). Tracks: menu (84 BPM), battle (132 BPM, hi-hats double from wave 3), boss (150 BPM, 16th-note bass). Switches automatically: every screen outside the game plays the menu track, a run plays battle, a boss wave plays boss, game over / stage clear / boss defeat stop it for their jingles, pause ducks it. Settings → MUSIC.
- **Medals:** `js/medals.js`, 18 medals with credit rewards paid once each (transaction id `medal:<id>`, so a reward can never be paid twice). MEDALS button on the main menu (shows earned / total), MEDALS screen, NEW MEDALS block on the results screen, a banner and jingle when one is earned during play. Medals an existing save already deserves (kanji collected, pilot level, worlds cleared) are given at start-up. Locked stages opened with a `?stage=` test link earn none.
- **Vibration:** short patterns on damage, game over, bombs, critical hits, boss phases and boss defeat. Settings → VIBRATION (shows NOT SUPPORTED where the browser has no vibration).
- New saved keys: `kanjiStrikerMedals`, `kanjiStrikerMusic`, `kanjiStrikerVibration`. No old key changed. RESET PROGRESS also clears the medals.
- Files: new `js/music.js`, `js/medals.js`, `css/medals.css`; changed `index.html`, `sw.js` (file list and cache name), `js/config.js`, `js/state.js`, `js/enemies.js`, `js/arcade.js`, `js/fx.js`, `js/waves.js`, `js/game.js`, `js/render.js`, `js/hangar.js`, `js/input.js`, `js/script.js`.

### v0.16.0 – World 2 (N4)

- **World 2 "Rising Galaxy" is playable:** 40 N4 kanji with meaning (Mongolian), on / kun readings, 3 common words and an example sentence each. Stage 1: time and seasons (春 夏 秋 冬 朝 昼 夜 夕 早 明); stage 2: colours and nature (赤 青 黒 色 海 風 牛 鳥 肉 茶); stage 3: everyday verbs (歩 走 起 帰 売 持 借 貸 歌 写); stage 4: places and qualities (家 店 町 館 病 医 新 古 近 遠). Its Boss Gate is the RAIJIN DREADNOUGHT.
- No meaning appears twice in the whole list (World 1 included), so every question has exactly one right answer.
- World 1 now takes only the N5 kanji, so N4 kanji never appear in World 1 stages. ENDLESS uses the kanji of every unlocked stage, as before.
- The kanji collection shows a heading for each world.
- Files: `js/data.js` (kanji and `WORLD_KANJI`), `js/render.js` and `css/arcade.css` (collection headings), `index.html` (version), `sw.js` (cache name). Saved data is unchanged; World 1 progress carries over and World 2 opens after the World 1 Boss Gate.

### v0.15.0 – Combat and bosses

- **Three bosses** instead of one: ONI SENTINEL, RAIJIN DREADNOUGHT (lightning strikes marked on the floor before they fall, pendulum streams) and KITSUNE PHANTOM (blinks, fox-fire rings, walls with a gap, twin lasers). Each has its own sprite, colours, movement, attack cycle per phase and phase messages. The boss of a campaign world is `BOSS_ORDER[(world - 1) % 3]`; ENDLESS cycles through them. All boss settings are in `BOSS_TYPES` in `js/config.js`.
- **Critical hits** for a quick correct answer (`CRIT_TIME`, `CRIT_SCORE_MULT`, `CRIT_BOSS_MULT`): star-burst effect, ping sound, double points. A wrong hit on the question cancels it.
- **After a wrong answer** the correct ship is marked for `REVEAL_TIME` seconds (green brackets, "ANSWER").
- **Damage numbers:** "-10 HP" at the ship when hurt; bullet damage on a boss is shown as one number every `BOSS_CHIP_TICK` seconds.
- **Mobile:** the game screen ignores browser gestures (no pinch zoom, double-tap zoom or pull-to-refresh while playing); `overscroll-behavior: none` on the page.
- **Look:** the HANGAR is a spec-sheet list (colour tick, hairline dividers, angled buttons) and the results screen is a readout on rules instead of a grid of boxes.
- Files: `js/config.js`, `js/arcade.js` (boss attack library), `js/render.js`, `js/game.js`, `js/enemies.js`, `js/fx.js`, `js/audio.js`, `js/state.js`, `css/base.css`, `css/arcade.css`, `css/hangar.css`, `index.html`, `sw.js` (cache name). No new files; saved data keys are unchanged.

### v0.14.0 – Arcade evolution

- **Fix (offline / install):** the service worker file was in `js/` but was registered as `sw.js` from the page, so it was never found and offline play did not work. It is now `sw.js` in the project root.
- **Fix:** the dash cooldown ring used the base cooldown, not the one changed by the ENGINES upgrade.
- **Hangar:** new HANGAR screen (menu button with credit balance and an `UP!` badge when something is affordable). Credits and upgrades existed in the game logic since v0.10.0 but had no screen. The results screen now shows credits earned, the balance, the pilot level bar and LEVEL UP.
- **Keyboard:** holding an arrow key now moves the ship smoothly, and the ship can shoot from the keyboard (`Z` / `J` / `Enter`). `P` / `Esc` pause.
- **Combat feel:** explosions with debris, smoke, embers and shock rings; a short hit-stop on kills, phase changes and the boss's fall; muzzle flash; armor hits spark; wrong hits show the kanji you shot and its meaning; combo milestones (5, 10, 15, 20, 30…) show a banner; "COMBO LOST" when a big combo breaks.
- **Enemies:** big ships fire a twin spread, fast ships fire aimed shots and make one telegraphed sideways jink, damaged big ships smoke, guns glow while they charge. Ships are drawn as armored plates with engines instead of a box.
- **Boss:** new 23×13 ONI SENTINEL sprite with three colour phases, HP 150, a warning siren and hazard banner, phase 2 sweep volley, phase 3 telegraphed laser (dodge it or break it with a bomb), a pause between phases, a named HP bar with phase marks and a chain-explosion death.
- **Visuals:** layered parallax backdrop (dithered nebula, pixel planet, three star layers) with a theme per wave and a red theme for the boss; warp streaks between waves; ship banks and has engine flames; lock-on reticle on the target; animated HUD (HP lag trail, score roll-up, combo tiers); new stage clear and game over screens.
- **Sound:** shot, explosion (3 sizes), armor, dash, combo, power-up, bomb, boss siren and laser sounds, made from tones and filtered noise.
- **Performance:** sprites are drawn once into a cache; particles, floaters and dash ghosts are removed without `splice`; a particle budget keeps busy moments smooth.
- **New files:** `js/fx.js`, `js/backdrop.js`, `js/hangar.js`, `css/arcade.css`, `css/hangar.css`. Moved: `js/sw.js` → `sw.js`. Saved data keys are unchanged; existing saves load as before.

### v0.12.0 – Galaxy map

- The GALAXY MAP is now a real map. Each world has a header with its own planet (a lit ball with a tilted ring), its JLPT level and a star meter. A world with kanji data shows its five stages as round **nodes on a winding dotted path** instead of a list.
- Node states: **done** = gold with its stars underneath and the best score; **next stage** = pink with a pulsing ring and our ship hovering above it; **locked** = dark and not tappable; **boss** = bigger and purple with a slow glow. Tap a node to play that stage.
- The path you have opened is gold; the road into the next stage has dashes that run toward it. Nodes pop in one after another when the map opens, and the stars drift slowly behind it.
- A star meter under the title shows total progress. The map scrolls so the next stage is in the middle of the screen.
- Worlds without kanji data yet stay compact ("COMING SOON"). All motion stops with `prefers-reduced-motion`.
- Files: `index.html` (meter), `css/galaxy.css` (rewritten), `js/render.js` (map drawing), `js/state.js`, `sw.js` (cache name). Stage rules, saved data and the CONTINUE button are unchanged.

---

### v0.11.3 – Select mode screen

- The SELECT MODE screen got an arcade look. Each mode is a card with a pixel emblem: CAMPAIGN (our ship hovers and fires) and ENDLESS (a boss alien flaps its wings), inside a slowly turning dashed ring.
- Effects (CSS only): drifting stars behind the cards, a title with a glow and a line that draws itself, cards that fly in from the sides one after another, a breathing glow inside the border, a light streak that sweeps across, corner brackets (they open up on mouse hover), a blinking arrow and a press flash. All motion stops with `prefers-reduced-motion`.
- The CAMPAIGN card now also shows your star total (for example `★ 3 / 15`) next to the next stage; ENDLESS shows your best score.
- Smaller layout for short screens (height up to 700px) and very narrow screens (width up to 340px).
- Files: `index.html` (new markup), `css/mode-select.css` (rewritten), `js/state.js` and `js/render.js` (star total), `sw.js` (cache name). Gameplay and saved data are unchanged.

---

### v0.11.2 – Install on a phone and play offline

- **Fix:** the icons were linked as `icons/...` but the files are in the project root, so the app icons returned 404 and a phone could not offer to install the game. `manifest.webmanifest` and `index.html` now point at the root files.
- **New:** `sw.js` (service worker) saves the whole game on the phone at the first visit, so it opens with no internet. A file is shown from the saved copy and refreshed in the background, so an update appears the next time the game is opened. Progress is in `localStorage` and is never touched by an update.
- **New:** SETTINGS → **INSTALL APP**. On Android (Chrome, Edge, Samsung Internet) it opens the install prompt; on iPhone it explains Share → Add to Home Screen; other browsers get a short hint. The button hides itself once the game runs as an installed app.
- **New file:** `js/pwa.js` (registers the service worker, runs the install button).
- Release rule: when a file is added or renamed, list it in `APP_FILES` in `sw.js` and change the number in `CACHE_NAME`.
- The game must be opened over **https** (for example GitHub Pages) for install and offline to work; opening `index.html` as a local file still plays normally.

---

### v0.11.1 – Stylesheet split

- `style.css` is now 11 files in the `css/` folder (see Project Structure). Same rules, same look: every element of every screen was compared before and after at 6 screen sizes with no difference.
- The old `style.css` was removed; `index.html` links the new files in the required order.

---

### v0.11.0 – Kanji card

- **New screen:** tap a collected kanji in KANJI COLLECTION to open its card. It shows the meaning, JLPT level, on / kun readings, words, example sentences (Japanese, hiragana reading, Mongolian meaning) and a MASTERY box: overall mastery and one bar per question type (Recognition, Reading, Vocabulary, Context) with correct / attempts, WEAK marker and the next review time (`due now`, `in 3 d`).
- PREV / NEXT step through the collected kanji; BACK returns to the collection at the same scroll position. Keyboard: `←` / `→` / `Esc`.
- Locked kanji stay closed. Collected cells are now real buttons (keyboard and screen-reader friendly).
- Only reads existing data (`kanji-info.js`, `srs.js`). Gameplay, saved data and balance are unchanged.

---

### v0.10.1 – Logic audit fixes

- **Fix:** a stage could leave the player with a question that had no ship to shoot (about 45% of the time in a headless test). When no ship of the stage's own kanji is flying, a review-kanji ship now becomes the target.
- **Fix:** RESET PROGRESS now also clears the review (SRS) data.
- **Fix:** a locked stage opened with `?stage=` no longer pays credits.
- **Fix:** adaptive difficulty counts a question once (the first result), not every wrong shot.

---

### v0.10.0 – Ship upgrades and credits (game logic; no shop screen yet)

- **Credits:** every run pays when it ends: 1 per correct answer (max 80), plus for a cleared campaign stage 30 + 15 per star, +60 the first time, +50 for a boss stage. A game over still pays the answer credits. Endless adds 1 credit per 150 points (max 120). A run pays only once.
- **Six upgrades, 5 levels each** (`getCombatStats()` adds them up): hull +10 max HP, shield +10 permanent shield points, engine +6% steering and -0.1 s dash cooldown, weaponPower +15% boss damage, fireRate -6% shot interval, energy +1 starting bomb every 2 levels.
- **Price:** next level = base price x level (see `UPGRADE_BASE_COST`). **Player level gate:** levels 1-5 need player level 1 / 2 / 3 / 5 / 7 (from XP).
- **Learning stays fair:** the permanent shield absorbs crashes and enemy bullets but NEVER the penalty for a wrong answer or a missed kanji. Stars use HP in percent, so a bigger hull is no free star.
- **Respec:** `respecUpgrades()` gives every upgrade back for the full price.
- API (progression.js): `buyUpgrade(id)`, `getUpgradeCost(id)`, `getUpgradeRequirement(id)`, `getUpgradeLevel(id)`, `respecUpgrades()`. Without a shop screen, test in the browser console, e.g. `buyUpgrade('hull')`. Numbers: `config.js`, "Ship upgrades and credits".

---

### v0.9.0 – Adaptive difficulty (game logic, no UI change)

- The campaign looks at the last 8 answers. Accuracy of 90% or more makes ships up to 20% faster, shooters up to 20% more common and the pauses between groups shorter. Accuracy of 60% or less (or HP at 30% or lower) eases everything down to 85%. The change is gradual (3% per answer).
- ENDLESS mode keeps its own ramp. Set `ADAPT_ENABLED = false` in `config.js` to switch it off. All numbers are under "Adaptive difficulty".

---

### v0.8.0 – Wave-linked review (learning logic, no UI change)

- **Review injection (campaign):** kanji of EARLIER stages that are overdue, recently wrong or weak (from `srs.js`) now come back as questions: about 25% of questions, 50% during a boss wave. The first 2 questions of a run and two in a row are never review questions, so the stage's own new kanji come first.
- **In-run retry:** a kanji that was shot wrong or missed is asked again 3 questions later in the same run (at most 2 retries per kanji per run).
- **Confusion memory:** when the player shoots kanji B while kanji A was asked, B appears as a decoy next to A more often (session memory, not saved).
- A flying ship only takes over a forced kanji while its kanji is still hidden above the screen, so a kanji never changes in front of the player.
- ENDLESS mode is unchanged. Saved data and keys are unchanged. All numbers: `config.js`, "Wave-linked review".

---

### v0.7.2 – Cleanup, no new gameplay

- **Fix:** the `icons/` folder was missing from the repository, so installing the game as an app and the iPhone home-screen icon did not work. The four icons (192, 512, maskable, Apple touch) are now included.
- **Accessibility:** button names now match the text you see on them (needed for voice control and screen readers), Mongolian texts are marked as Mongolian, and the placeholder `STRPB` symbol in HOW TO PLAY is replaced by a proper icon.
- **Stylesheet:** the colour palette now lives in one place (`:root` at the top of `css/base.css`), so a colour is changed once instead of in 30 places. Looks exactly the same.
- **Kanji display:** the kanji in the Collection and in the result chips are marked as Japanese (`lang="ja"`), so a phone with a Chinese system language still draws the Japanese shape of each character. The kanji font list is defined once (`--font-kanji` in `css/base.css`).
- **Performance:** at most `MAX_PARTICLES` sparks exist at once (`js/config.js`), so a bomb in a busy ENDLESS wave cannot slow down an older phone.
- **Code:** removed unused leftovers (`BANNER_HEIGHT`, `ENEMY_COLORS`, `pickSpawnX`). Gameplay, saved data and balance are unchanged.

---

## 📌 Version

Current version: **v0.19.0** (shown in the footer of the menu).
