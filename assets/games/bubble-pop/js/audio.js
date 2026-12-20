/* audio.js — all sounds are synthesised with WebAudio. No audio files, no copyright issues. */
(function () {
  'use strict';
  var ctx = null, master = null, sfxGain = null, musicGain = null;
  var sfxOn = true, musicOn = true, fever = false;
  var musicTimer = null, step = 0, nextStepTime = 0;

  function ensure() {
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch (e) { return null; }
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.85; sfxGain.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.55; musicGain.connect(master);
    }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) { /* ignore */ } }
    return ctx;
  }

  function tone(freq, dur, type, vol, when, slideTo, dest) {
    if (!ensure()) return;
    var t0 = (when || ctx.currentTime);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, vol), t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.03);
  }
  function noise(dur, vol, freq, when, dest) {
    if (!ensure()) return;
    var t0 = when || ctx.currentTime;
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = 0.9;
    var g = ctx.createGain(); g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(dest || sfxGain);
    src.start(t0);
  }
  var NOTES = { C3: 130.81, G2: 98.0, A2: 110.0, F2: 87.31, C4: 261.63, D4: 293.66, E4: 329.63, G4: 392.0, A4: 440.0, C5: 523.25, D5: 587.33, E5: 659.25 };
  var MELODY = ['C4', 'E4', 'G4', 'E4', 'A4', 'G4', 'E4', 'D4', 'C4', 'E4', 'G4', 'A4', 'G4', 'E4', 'D4', 'E4',
                'C4', 'E4', 'G4', 'E4', 'C5', 'A4', 'G4', 'E4', 'D4', 'E4', 'G4', 'E4', 'D4', 'C4', 'D4', 'E4'];
  var BASS = ['C3', 'C3', 'A2', 'A2', 'F2', 'F2', 'G2', 'G2'];
  var FIVE = [0, 2, 4, 7, 9, 12, 9, 7, 4, 2, 4, 7, 9, 12, 14, 12]; // pentatonic steps for combo pops

  function play(name, arg) {
    if (!sfxOn) return;
    if (!ensure()) return;
    var t = ctx.currentTime;
    switch (name) {
      case 'ui': tone(520, 0.07, 'triangle', 0.16); break;
      case 'open': tone(440, 0.06, 'triangle', 0.14); tone(660, 0.07, 'triangle', 0.12, t + 0.05); break;
      case 'back': tone(420, 0.07, 'triangle', 0.14, t, 300); break;
      case 'pop': {
        var skin = window.BubbleState ? window.BubbleState.data.equip.sound : 'pop';
        var combo = Math.min(14, arg || 0);
        if (skin === 'chime') { var f0 = 660 * Math.pow(1.06, combo); tone(f0, 0.22, 'sine', 0.24); tone(f0 * 1.5, 0.16, 'sine', 0.1, t + 0.02); }
        else if (skin === 'boing') { tone(200, 0.16, 'triangle', 0.22, t, 480 + combo * 20); }
        else { var f = 440 * Math.pow(2, FIVE[combo % FIVE.length] / 12); tone(f, 0.11, 'sine', 0.3, t, f * 1.5); noise(0.05, 0.09, 2200); }
        break;
      }
      case 'golden': tone(880, 0.1, 'sine', 0.22); tone(1174.7, 0.1, 'sine', 0.22, t + 0.08); tone(1568, 0.22, 'sine', 0.22, t + 0.16); break;
      case 'chain': tone(700, 0.08, 'square', 0.08); tone(900, 0.08, 'square', 0.08, t + 0.06); tone(1200, 0.14, 'square', 0.08, t + 0.12); break;
      case 'crack': noise(0.07, 0.2, 700); tone(180, 0.08, 'triangle', 0.18, t, 120); break;
      case 'wrong': tone(160, 0.22, 'sawtooth', 0.16, t, 90); noise(0.16, 0.14, 320); break;
      case 'escape': tone(330, 0.14, 'sine', 0.1, t, 220); break;
      case 'shield': tone(520, 0.1, 'triangle', 0.2); tone(780, 0.22, 'sine', 0.2, t + 0.08); break;
      case 'freeze': tone(1300, 0.3, 'sine', 0.14, t, 420); noise(0.25, 0.08, 4200); break;
      case 'bomb': noise(0.35, 0.28, 240); tone(110, 0.35, 'sine', 0.3, t, 45); break;
      case 'magnet': tone(220, 0.35, 'sine', 0.18, t, 520); break;
      case 'double': tone(520, 0.09, 'triangle', 0.2); tone(660, 0.09, 'triangle', 0.2, t + 0.07); tone(880, 0.16, 'triangle', 0.2, t + 0.14); break;
      case 'hint': tone(980, 0.1, 'sine', 0.16); tone(1320, 0.2, 'sine', 0.16, t + 0.09); break;
      case 'fever': tone(523, 0.1, 'square', 0.1); tone(659, 0.1, 'square', 0.1, t + 0.08); tone(784, 0.1, 'square', 0.1, t + 0.16); tone(1046, 0.3, 'square', 0.1, t + 0.24); break;
      case 'star': tone(784, 0.16, 'triangle', 0.18, t); tone(988, 0.2, 'triangle', 0.16, t + 0.1); break;
      case 'win': [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.26, 'triangle', 0.2, t + i * 0.11); }); break;
      case 'fail': [392, 349, 294, 262].forEach(function (f, i) { tone(f, 0.26, 'sine', 0.16, t + i * 0.13); }); break;
      case 'buy': tone(659, 0.1, 'triangle', 0.2); tone(880, 0.12, 'triangle', 0.2, t + 0.08); tone(1318, 0.22, 'triangle', 0.16, t + 0.17); break;
      case 'equip': tone(587, 0.08, 'triangle', 0.18); tone(784, 0.14, 'triangle', 0.18, t + 0.07); break;
      case 'deny': tone(200, 0.14, 'square', 0.1); tone(180, 0.16, 'square', 0.1, t + 0.1); break;
      case 'chest': [523, 659, 784, 1046, 1318].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.18, t + i * 0.08); }); break;
      case 'levelup': [392, 523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.2, 'triangle', 0.16, t + i * 0.07); }); break;
    }
  }

  /* ---- simple looping music (16th-note steps, scheduled) ---- */
  function scheduleStep(i, time) {
    var spb = fever ? 0.235 : 0.27; // seconds per step
    var m = NOTES[MELODY[i % MELODY.length]];
    // melody: soft triangle, every step
    tone(m, 0.22, 'triangle', 0.055, time, null, musicGain);
    if (i % 4 === 0) {
      tone(NOTES[BASS[Math.floor(i / 4) % BASS.length]], 0.5, 'sine', 0.11, time, null, musicGain);
    }
    if (i % 8 === 4) noise(0.04, 0.02, 5200, time, musicGain);
    if (fever && i % 2 === 0) tone(m * 2, 0.1, 'square', 0.02, time, null, musicGain);
    return spb;
  }
  function tick() {
    if (!ctx || !musicOn) return;
    var spb = fever ? 0.235 : 0.27;
    while (nextStepTime < ctx.currentTime + 0.25) {
      spb = scheduleStep(step, Math.max(nextStepTime, ctx.currentTime + 0.02));
      step++;
      nextStepTime = Math.max(nextStepTime, ctx.currentTime) + spb;
    }
  }
  function startMusic() {
    if (!musicOn) return;
    if (!ensure()) return;
    if (musicTimer) return;
    nextStepTime = ctx.currentTime + 0.1;
    musicTimer = setInterval(tick, 60);
  }
  function stopMusic() {
    if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  }
  function setMusic(on) {
    musicOn = !!on;
    if (musicOn) startMusic(); else stopMusic();
  }
  function setSfx(on) { sfxOn = !!on; }
  function setFever(on) { fever = !!on; }
  function duck(on) { if (musicGain && ctx) musicGain.gain.setTargetAtTime(on ? 0.2 : 0.55, ctx.currentTime, 0.15); }

  window.BubbleAudio = {
    unlock: function () { ensure(); if (musicOn) startMusic(); },
    play: play,
    setSfx: setSfx,
    setMusic: setMusic,
    setFever: setFever,
    duck: duck,
    pauseAll: function () { stopMusic(); if (ctx && ctx.state === 'running') { try { ctx.suspend(); } catch (e) { /* ignore */ } } },
    resumeAll: function () { if (!ensure()) return; if (sfxOn || musicOn) { try { ctx.resume(); } catch (e) { /* ignore */ } } if (musicOn) startMusic(); }
  };
})();
