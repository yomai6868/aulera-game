/* ==========================================================================
   BLOCKBOARD 3D OVERRIDE — Organic Web Audio SFX Enhancer
   Soft non-chiptune foley for hops, lunges, hits, debris, and vault unlocks.
   ========================================================================== */
(function (global) {
  'use strict';

  var ctx = null;
  var muted = false;
  var noiseBuffer = null;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    if (!noiseBuffer && ctx) {
      var len = Math.floor(ctx.sampleRate * 0.4);
      noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
      var data = noiseBuffer.getChannelData(0);
      for (var i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function playNoiseBurst(dur, filterFreq, gainAmt, q) {
    var ac = ensureCtx();
    if (!ac || !noiseBuffer) return;
    var src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    var filt = ac.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(filterFreq, ac.currentTime);
    filt.Q.setValueAtTime(q || 1.2, ac.currentTime);
    var g = ac.createGain();
    g.gain.setValueAtTime(gainAmt, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(ac.destination);
    src.start();
    src.stop(ac.currentTime + dur + 0.02);
  }

  function playTone(freqStart, freqEnd, dur, type, gainAmt, delay) {
    var ac = ensureCtx();
    if (!ac) return;
    var t0 = ac.currentTime + (delay || 0);
    var osc = ac.createOscillator();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(freqStart, t0);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), t0 + dur);
    }
    var g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gainAmt || 0.14, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  global.BlockboardAudio3D = {
    setMuted: function (m) { muted = !!m; },
    isMuted: function () { return muted; },
    toggleMute: function () { muted = !muted; return muted; },

    playHop: function () {
      playTone(130, 210, 0.08, 'sine', 0.09);
      playNoiseBurst(0.06, 620, 0.05, 1.8);
    },
    playLand: function () {
      playTone(115, 58, 0.10, 'triangle', 0.13);
      playNoiseBurst(0.08, 420, 0.08, 1.1);
    },
    playHit: function () {
      playTone(180, 62, 0.14, 'sawtooth', 0.11);
      playNoiseBurst(0.11, 900, 0.14, 0.9);
    },
    playShatter: function () {
      playNoiseBurst(0.24, 1500, 0.16, 0.8);
      playNoiseBurst(0.20, 480, 0.14, 1.0);
      playTone(220, 75, 0.22, 'triangle', 0.10);
    },
    playVaultDrop: function () {
      playTone(95, 38, 0.26, 'triangle', 0.24);
      playNoiseBurst(0.18, 280, 0.22, 0.9);
    },
    playVaultCreak: function () {
      playTone(240, 195, 0.22, 'sawtooth', 0.05, 0);
      playTone(295, 250, 0.18, 'sawtooth', 0.04, 0.14);
    },
    playVaultOpen: function (vaultType) {
      var notes = vaultType === 'sinister'
        ? [196, 233, 293, 392]
        : vaultType === 'ominous'
          ? [220, 261, 330, 440]
          : [261, 329, 392, 523];
      for (var i = 0; i < notes.length; i++) {
        playTone(notes[i], notes[i] * 1.01, 0.42, 'triangle', 0.09, i * 0.065);
      }
      playNoiseBurst(0.22, 2200, 0.07, 1.6);
    },
    playCardReveal: function (rarity) {
      var base = rarity === 'legendary' ? 523 : rarity === 'epic' ? 440 : rarity === 'soul' ? 494 : 392;
      playTone(base, base * 1.25, 0.18, 'triangle', 0.12);
      playTone(base * 1.5, base * 1.5, 0.26, 'sine', 0.08, 0.07);
    },
    playTileClick: function () {
      if (typeof global.playClick === 'function') {
        try { global.playClick(); return; } catch (_) {}
      }
      playTone(340, 260, 0.05, 'triangle', 0.07);
    },
    playBellBounce: function () {
      if (typeof global.playBellRing === 'function') {
        try { global.playBellRing(); return; } catch (_) {}
      }
      playTone(980, 960, 0.45, 'sine', 0.11);
      playTone(1960, 1940, 0.22, 'sine', 0.05);
    }
  };
})(window);
