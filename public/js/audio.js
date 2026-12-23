// =========================================================================
// PROCEDURAL WEB AUDIO SFX & CONTEXTUAL MUSIC ENGINE
// =========================================================================
const AudioEngine = (() => {
  let ctx = null;
  let enabled = true;
  let musicStarted = false;
  let currentTrack = null; // 'menu' | 'room' | 'game'
  let loopTimer = null;
  let step = 0;

  const TRACKS = {
    menu: {
      tempoMs: 260,
      notes: [261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 392.00],
      type: 'triangle',
      gain: 0.032
    },
    room: {
      tempoMs: 340,
      notes: [220.00, 261.63, 329.63, 293.66, 246.94, 293.66, 329.63, 392.00],
      type: 'sine',
      gain: 0.034
    },
    game: {
      tempoMs: 210,
      notes: [196.00, 246.94, 293.66, 392.00, 349.23, 293.66, 246.94, 329.63],
      type: 'square',
      gain: 0.022
    }
  };

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration = 0.09, type = 'square', gainPeak = 0.06, delay = 0) {
    if (!enabled) return;
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playClick() {
    playTone(520, 0.06, 'square', 0.06);
    playTone(780, 0.07, 'square', 0.05, 0.045);
  }

  function playType() {
    playTone(420 + Math.random() * 140, 0.045, 'triangle', 0.05);
  }

  function playBellRing() {
    if (!enabled) return;
    playTone(1318.51, 0.28, 'sine', 0.12, 0.00);
    playTone(1975.53, 0.34, 'triangle', 0.08, 0.02);
    playTone(2637.02, 0.22, 'sine', 0.05, 0.05);
  }

  function playChime() {
    playTone(587.33, 0.08, 'triangle', 0.07, 0);
    playTone(880.00, 0.14, 'triangle', 0.07, 0.07);
  }

  function playYourTurn() {
    if (!enabled) return;
    playTone(523.25, 0.11, 'triangle', 0.09, 0.00);
    playTone(659.25, 0.11, 'triangle', 0.09, 0.10);
    playTone(783.99, 0.12, 'triangle', 0.10, 0.20);
    playTone(1046.50, 0.24, 'square', 0.06, 0.30);
  }

  function stopLoop() {
    if (loopTimer) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
  }

  function startLoopForCurrentTrack() {
    stopLoop();
    if (!enabled || !musicStarted || !currentTrack) return;
    const track = TRACKS[currentTrack] || TRACKS.menu;
    step = 0;

    const tick = () => {
      if (!enabled || !musicStarted) return;
      const freq = track.notes[step % track.notes.length];
      playTone(freq, (track.tempoMs / 1000) * 0.85, track.type, track.gain);
      step += 1;
    };

    tick();
    loopTimer = setInterval(tick, track.tempoMs);
  }

  function setMusicTrack(trackName) {
    if (!TRACKS[trackName]) return;
    if (currentTrack === trackName && loopTimer) return;
    currentTrack = trackName;
    if (musicStarted && enabled) {
      startLoopForCurrentTrack();
    }
  }

  function startMusic() {
    musicStarted = true;
    ensureContext();
    if (!currentTrack) currentTrack = 'menu';
    if (enabled && !loopTimer) {
      startLoopForCurrentTrack();
    }
  }

  function toggle() {
    enabled = !enabled;
    if (!enabled) {
      stopLoop();
    } else {
      ensureContext();
      musicStarted = true;
      startLoopForCurrentTrack();
    }
    return enabled;
  }

  return {
    playClick,
    playType,
    playBellRing,
    playChime,
    playYourTurn,
    setMusicTrack,
    startMusic,
    toggle
  };
})();
