'use strict';
/* js/audio.js - simple beeps (no sound files needed). Load after storage.js. */

function getAudio() {
  if (!soundEnabled) {
    return null;
  }
  if (!audioContext) {
    var AudioClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioClass) {
      return null;
    }
    try {
      audioContext = new AudioClass();
    } catch {
      return null;
    }
    buildAudioOutput();
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume();
  }
  return audioContext;
}

// All sounds go through one volume control and a compressor, so many sounds at once (a busy endless wave)
// never clip or crackle. If the browser cannot do that, the sounds go straight to the speakers.
function buildAudioOutput() {
  audioOutput = audioContext.destination;
  try {
    var master = audioContext.createGain();
    master.gain.value = MASTER_VOLUME;
    if (typeof audioContext.createDynamicsCompressor === 'function') {
      var limiter = audioContext.createDynamicsCompressor();
      limiter.threshold.value = -12;
      limiter.ratio.value = 8;
      master.connect(limiter);
      limiter.connect(audioContext.destination);
    } else {
      master.connect(audioContext.destination);
    }
    audioOutput = master;
  } catch {
    audioOutput = audioContext.destination;
  }
}

function playTone(frequency, duration, type, volume, delay, endFrequency) {
  var audio = getAudio();
  if (!audio) {
    return;
  }
  var startAt = audio.currentTime + (delay || 0);
  var oscillator = audio.createOscillator();
  var gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startAt);
  if (endFrequency) {
    oscillator.frequency.linearRampToValueAtTime(endFrequency, startAt + duration);
  }
  gain.gain.setValueAtTime(volume, startAt);
  gain.gain.linearRampToValueAtTime(0.0001, startAt + duration);
  oscillator.connect(gain);
  gain.connect(audioOutput || audio.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + duration + 0.02);
}

// ---------- Noise sounds (v0.14.0): explosions, impacts, whooshes ----------
// One second of white noise is made once and reused by every noise sound.
var noiseBuffer = null;

function getNoiseBuffer(audio) {
  if (noiseBuffer === null) {
    try {
      noiseBuffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    } catch {
      noiseBuffer = null;
    }
  }
  return noiseBuffer;
}

// Filtered noise: filterType 'lowpass' / 'bandpass' / 'highpass', the filter sweeps from freq to endFreq
function playNoise(duration, volume, filterType, freq, endFreq, delay) {
  var audio = getAudio();
  if (!audio) {
    return;
  }
  var buffer = getNoiseBuffer(audio);
  if (!buffer) {
    return;
  }
  try {
    var startAt = audio.currentTime + (delay || 0);
    var src = audio.createBufferSource();
    src.buffer = buffer;
    var filter = audio.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, startAt);
    if (endFreq) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startAt + duration);
    }
    var gain = audio.createGain();
    gain.gain.setValueAtTime(volume, startAt);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audioOutput || audio.destination);
    src.start(startAt, Math.random() * 0.5);
    src.stop(startAt + duration + 0.02);
  } catch {
    /* ignore: a missing sound never stops the game */
  }
}

// The player's cannon: a short, quiet blip (rate limited, so holding fire never becomes tiring)
var lastShotSoundAt = 0;
function playShotSound(level) {
  var audio = soundEnabled ? audioContext : null;
  if (!audio) {
    return;
  }
  if (audio.currentTime - lastShotSoundAt < SHOT_SOUND_GAP) {
    return;
  }
  lastShotSoundAt = audio.currentTime;
  playTone(1250 + (level || 1) * 60, 0.05, 'square', 0.018, 0, 520);
}

// size: 0 small (mini / impact), 1 normal ship, 2 big ship, 3 boss
function playExplosionSound(size) {
  var s = size || 1;
  playNoise(0.18 + s * 0.12, 0.08 + s * 0.04, 'lowpass', 2400 + s * 400, 120, 0);
  playTone(110 - s * 15, 0.16 + s * 0.08, 'sine', 0.09 + s * 0.03, 0, 40);
}

function playArmorSound() {
  playTone(1600, 0.05, 'square', 0.035, 0, 900);
  playNoise(0.06, 0.05, 'highpass', 3000, 0, 0);
}

function playDashSound() {
  playNoise(0.16, 0.07, 'bandpass', 800, 3200, 0);
}

function playComboSound(level) {
  var base = 523 * Math.pow(1.06, Math.min(level, 10));
  playTone(base, 0.08, 'square', 0.05, 0);
  playTone(base * 1.26, 0.08, 'square', 0.05, 0.07);
  playTone(base * 1.5, 0.08, 'square', 0.05, 0.14);
  playTone(base * 2, 0.18, 'square', 0.05, 0.21);
}

// Critical hit: a bright metallic ping over the explosion
function playCritSound() {
  playTone(1568, 0.05, 'square', 0.05, 0, 2093);
  playTone(2093, 0.12, 'triangle', 0.06, 0.04, 3136);
  playNoise(0.08, 0.05, 'highpass', 4000, 8000, 0);
}

function playPowerupSound() {
  playTone(660, 0.06, 'square', 0.05, 0, 990);
  playTone(990, 0.06, 'square', 0.05, 0.06, 1320);
  playTone(1320, 0.14, 'triangle', 0.06, 0.12, 1760);
}

function playBossWarningSound() {
  for (var i = 0; i < 3; i++) {
    playTone(440, 0.22, 'sawtooth', 0.045, i * 0.5, 660);
    playTone(660, 0.22, 'sawtooth', 0.045, i * 0.5 + 0.24, 440);
  }
}

function playLaserChargeSound() {
  playTone(180, BOSS_LASER_WARN, 'sawtooth', 0.03, 0, 900);
}

function playLaserFireSound() {
  playNoise(BOSS_LASER_TIME, 0.08, 'bandpass', 1200, 400, 0);
  playTone(90, BOSS_LASER_TIME, 'square', 0.05, 0, 70);
}

function playBombSound() {
  playNoise(0.7, 0.16, 'lowpass', 3000, 80, 0);
  playTone(70, 0.6, 'sine', 0.14, 0, 30);
}

function playCorrectSound() {
  playTone(660, 0.1, 'square', 0.08, 0);
  playTone(990, 0.16, 'square', 0.08, 0.09);
}

function playWrongSound() {
  playTone(220, 0.25, 'sawtooth', 0.08, 0, 90);
}

function playHurtSound() {
  playTone(150, 0.2, 'square', 0.08, 0, 60);
  playNoise(0.2, 0.08, 'lowpass', 1800, 200, 0);
}

function playGameOverSound() {
  playTone(440, 0.2, 'triangle', 0.1, 0);
  playTone(330, 0.2, 'triangle', 0.1, 0.2);
  playTone(220, 0.4, 'triangle', 0.1, 0.4);
}

function playWaveSound() {
  playTone(520, 0.1, 'square', 0.06, 0);
  playTone(780, 0.14, 'square', 0.06, 0.1);
}

function playStageCompleteSound() {
  playTone(523, 0.12, 'square', 0.08, 0);
  playTone(659, 0.12, 'square', 0.08, 0.12);
  playTone(784, 0.12, 'square', 0.08, 0.24);
  playTone(1047, 0.3, 'square', 0.08, 0.36);
}

function updateSoundButton() {
  soundToggleButton.textContent = soundEnabled ? 'SOUND: ON' : 'SOUND: OFF';
}
