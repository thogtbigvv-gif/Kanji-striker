'use strict';
/* js/music.js - generated chiptune soundtrack (v0.17.0). No music files: every note is made with WebAudio.
   Load after audio.js. Three tracks:
     menu   - calm arpeggios in a Japanese "in" scale
     battle - driving bass, arpeggio lead and drums; busier on later waves
     boss   - faster, darker, with a 16th-note bass
   The music has its own on / off switch (MUSIC in Settings, key kanjiStrikerMusic) and is silent whenever
   SOUND is off. Notes are scheduled a little ahead of time (a "lookahead" timer), so the beat stays steady even
   when a frame is late. */

var MUSIC_VOLUME = 0.32;        // relative to the sound effects (both go through the same master volume)
var MUSIC_DUCK = 0.35;          // volume while the game is paused
var MUSIC_LOOKAHEAD = 0.15;     // seconds of notes scheduled ahead
var MUSIC_TICK_MS = 30;         // how often the scheduler looks for notes to schedule

var musicEnabled = readStorage(KEY_MUSIC) !== 'off'; // on by default
var musicTrack = null;          // name of the track that should play (null = silence)
var musicGain = null;
var musicTimer = null;
var musicStep = 0;              // 16th-note counter of the current track
var musicNextTime = 0;          // audio time of the next 16th note
var musicIntensity = 0;         // 0..1: battle gets busier with the wave number

// MIDI note number -> frequency
function midiHz(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// A bar of chords: each entry = [bass root (MIDI), arpeggio notes]. D "in" / minor colours.
var MUSIC_TRACKS = {
  menu: {
    bpm: 84,
    bars: [
      [38, [62, 63, 67, 69, 70, 69, 67, 63]],
      [34, [58, 62, 65, 70, 69, 65, 62, 58]],
      [36, [60, 63, 67, 72, 70, 67, 63, 60]],
      [33, [57, 62, 64, 69, 67, 64, 62, 57]]
    ],
    lead: 'triangle', leadVol: 0.05, bassVol: 0.06, drums: false
  },
  battle: {
    bpm: 132,
    bars: [
      [38, [62, 65, 69, 74, 69, 65, 62, 65]],
      [34, [58, 62, 65, 70, 65, 62, 58, 62]],
      [36, [60, 64, 67, 72, 67, 64, 60, 64]],
      [33, [57, 61, 64, 69, 64, 61, 57, 61]]
    ],
    lead: 'square', leadVol: 0.022, bassVol: 0.07, drums: true
  },
  boss: {
    bpm: 150,
    bars: [
      [38, [62, 63, 69, 74, 69, 63, 62, 63]],
      [39, [63, 67, 70, 75, 70, 67, 63, 67]],
      [38, [62, 65, 69, 74, 69, 65, 62, 65]],
      [37, [61, 64, 68, 73, 68, 64, 61, 64]]
    ],
    lead: 'sawtooth', leadVol: 0.018, bassVol: 0.075, drums: true, fastBass: true
  }
};

function musicOutput(audio) {
  if (!musicGain) {
    musicGain = audio.createGain();
    musicGain.gain.value = MUSIC_VOLUME;
    musicGain.connect(audioOutput || audio.destination);
  }
  return musicGain;
}

function musicNote(audio, freq, at, length, type, volume) {
  var osc = audio.createOscillator();
  var gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, at);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain);
  gain.connect(musicOutput(audio));
  osc.start(at);
  osc.stop(at + length + 0.02);
}

// kick = sine drop, snare / hat = filtered noise
function musicDrum(audio, kind, at) {
  if (kind === 'kick') {
    var osc = audio.createOscillator();
    var gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, at);
    osc.frequency.exponentialRampToValueAtTime(45, at + 0.12);
    gain.gain.setValueAtTime(0.16, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
    osc.connect(gain);
    gain.connect(musicOutput(audio));
    osc.start(at);
    osc.stop(at + 0.18);
    return;
  }
  var buffer = getNoiseBuffer(audio);
  if (!buffer) {
    return;
  }
  var src = audio.createBufferSource();
  src.buffer = buffer;
  var filter = audio.createBiquadFilter();
  var g = audio.createGain();
  var hat = kind === 'hat';
  filter.type = hat ? 'highpass' : 'bandpass';
  filter.frequency.value = hat ? 7000 : 1800;
  var len = hat ? 0.04 : 0.12;
  g.gain.setValueAtTime(hat ? 0.035 : 0.07, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + len);
  src.connect(filter);
  filter.connect(g);
  g.connect(musicOutput(audio));
  src.start(at, Math.random() * 0.5);
  src.stop(at + len + 0.02);
}

// Schedules one 16th note of the current track
function musicScheduleStep(audio, track, step, at, sixteenth) {
  var bar = track.bars[Math.floor(step / 16) % track.bars.length];
  var inBar = step % 16;
  // bass: 8ths (boss: 16ths), the root, an octave jump on the off-beats
  if (track.fastBass || inBar % 2 === 0) {
    var root = bar[0] + (inBar % 4 === 2 ? 12 : 0);
    musicNote(audio, midiHz(root), at, sixteenth * (track.fastBass ? 0.9 : 1.8), 'triangle', track.bassVol);
  }
  // lead arpeggio on 8ths; the menu plays only every other 8th, so it breathes
  if (inBar % 2 === 0 && (track.drums || inBar % 4 === 0)) {
    var note = bar[1][(inBar / 2) % bar[1].length];
    musicNote(audio, midiHz(note + (track.drums ? 12 : 0)), at, sixteenth * 1.6, track.lead, track.leadVol);
  }
  if (!track.drums) {
    return;
  }
  if (inBar % 8 === 0 || (track.fastBass && inBar % 8 === 6)) {
    musicDrum(audio, 'kick', at);
  }
  if (inBar % 8 === 4) {
    musicDrum(audio, 'snare', at);
  }
  var busy = track.fastBass || musicIntensity > 0.5;
  if (busy ? true : inBar % 2 === 0) {
    musicDrum(audio, 'hat', at);
  }
}

function musicTick() {
  var audio = audioContext;
  var track = musicTrack ? MUSIC_TRACKS[musicTrack] : null;
  if (!audio || !track || audio.state !== 'running') {
    return;
  }
  var sixteenth = 60 / track.bpm / 4;
  if (musicNextTime < audio.currentTime) {
    musicNextTime = audio.currentTime + 0.05; // after a pause or a late tab: start again from now, no burst
  }
  while (musicNextTime < audio.currentTime + MUSIC_LOOKAHEAD) {
    musicScheduleStep(audio, track, musicStep, musicNextTime, sixteenth);
    musicStep += 1;
    musicNextTime += sixteenth;
  }
}

// Starts a track (or keeps it playing when it already is). name = 'menu' | 'battle' | 'boss' | null (silence)
function musicPlay(name) {
  if (name === musicTrack && (musicTimer !== null || !name)) {
    return;
  }
  musicTrack = name;
  musicStep = 0;
  musicNextTime = 0;
  if (musicTimer !== null) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
  if (!name || !musicEnabled || !soundEnabled) {
    return;
  }
  var audio = getAudio(); // created on the first tap; until then the scheduler waits (browsers block autoplay)
  if (audio) {
    musicOutput(audio);
    musicDuck(currentState === STATE_PAUSED);
  }
  musicTimer = setInterval(musicTick, MUSIC_TICK_MS);
}

function musicStop() {
  musicPlay(null);
}

// Quieter while paused, normal otherwise
function musicDuck(ducked) {
  if (!musicGain || !audioContext) {
    return;
  }
  var target = MUSIC_VOLUME * (ducked ? MUSIC_DUCK : 1);
  musicGain.gain.setTargetAtTime(target, audioContext.currentTime, 0.08);
}

// Battle intensity: 0 on the first wave, 1 from wave 5 on
function musicSetIntensity(waveIndex) {
  musicIntensity = Math.max(0, Math.min(1, waveIndex / 4));
}

// MUSIC switch in Settings. Turning it on starts the track the current screen wants.
function setMusicEnabled(on) {
  musicEnabled = on;
  writeStorage(KEY_MUSIC, on ? 'on' : 'off');
  var wanted = musicTrack;
  musicTrack = null;
  if (musicTimer !== null) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
  musicPlay(wanted);
}

// Sound turned on / off in Settings: the music follows
function musicSoundChanged() {
  setMusicEnabled(musicEnabled);
}

// The browser only allows sound after the first tap: wake the audio then, so the menu music can start
document.addEventListener('pointerdown', function () {
  if (soundEnabled && musicEnabled && musicTrack) {
    var audio = getAudio();
    if (audio) {
      musicOutput(audio);
    }
  }
}, { passive: true });

// ---------- Haptics (v0.17.0) ----------
// A short vibration on phones that support it (most Android browsers; iPhone Safari ignores it).
// VIBRATION in Settings, key kanjiStrikerVibration (on by default).
var vibrationEnabled = readStorage(KEY_VIBRATION) !== 'off';

function buzz(pattern) {
  if (!vibrationEnabled || currentState !== STATE_PLAYING && currentState !== STATE_GAME_OVER) {
    return;
  }
  try {
    if (navigator.vibrate) {
      navigator.vibrate(pattern);
    }
  } catch {
    /* not supported */
  }
}

function canVibrate() {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

var musicToggleButton = document.getElementById('musicToggleButton');
var vibrationToggleButton = document.getElementById('vibrationToggleButton');

function updateFeelButtons() {
  musicToggleButton.textContent = musicEnabled ? 'MUSIC: ON' : 'MUSIC: OFF';
  if (!canVibrate()) {
    vibrationToggleButton.textContent = 'VIBRATION: NOT SUPPORTED';
    vibrationToggleButton.disabled = true;
  } else {
    vibrationToggleButton.textContent = vibrationEnabled ? 'VIBRATION: ON' : 'VIBRATION: OFF';
  }
}
