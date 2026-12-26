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
    // two quick pickups, then a held chord: louder than the music so it stands out
    [[523.25, 0, 0.12], [659.25, 0.12, 0.12], [1046.5, 0.26, 0.55], [783.99, 0.26, 0.55], [659.25, 0.26, 0.55]]
      .forEach(([freq, delay, dur]) => {
        playTone(freq, dur, 'square', 0.09, delay);
        playTone(freq * 2, dur, 'triangle', 0.08, delay);
      });
  }

  // breathy noise for the darker vaults
  function whisper(delay, duration) {
    const c = ensureContext();
    if (!c || !enabled) return;
    const at = c.currentTime + delay;
    const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate);
    buffer.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
    const src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    src.buffer = buffer;
    filter.type = 'bandpass';
    filter.Q.value = 6;
    filter.frequency.setValueAtTime(900, at);
    filter.frequency.linearRampToValueAtTime(2600, at + duration);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.18, at + duration / 2);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(at);
  }

  let lastVault = 0;
  function playVault(kind) {
    if (Date.now() - lastVault < 900) return;
    lastVault = Date.now();
    if (kind === 'trial') {
      [392, 587, 784, 1175].forEach((f, i) => playTone(f, 0.25, 'triangle', 0.09, i * 0.07));
      return;
    }
    const low = kind === 'sinister' ? 55 : 98;
    playTone(low, 1.4, 'sawtooth', 0.08);
    playTone(low * 1.06, 1.4, 'sine', 0.12);
    whisper(0.1, 0.6);
    whisper(0.6, 0.7);
    if (kind === 'sinister') {
      // "ha ha ha ha", each one lower
      [330, 300, 270, 235, 200].forEach((f, i) => {
        playTone(f, 0.12, 'sawtooth', 0.12, 0.7 + i * 0.17);
        playTone(f * 0.75, 0.1, 'square', 0.05, 0.76 + i * 0.17);
      });
    }
  }

  // filtered noise burst, used for swishes, thuds and the shaker
  function noise(from, to, duration, peak, delay = 0) {
    const c = ensureContext();
    if (!c || !enabled) return;
    const at = c.currentTime + delay;
    const buffer = c.createBuffer(1, Math.ceil(c.sampleRate * duration), c.sampleRate);
    buffer.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
    const src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    src.buffer = buffer;
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(from, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + duration);
    gain.gain.setValueAtTime(peak, at);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(at);
  }

  function playFlip() { noise(900, 4000, 0.12, 0.25); playTone(700, 0.05, 'triangle', 0.04, 0.08); }
  function playPlace() { noise(500, 120, 0.14, 0.5); playTone(130, 0.16, 'sine', 0.22); }
  function playAttack() { noise(3000, 400, 0.16, 0.4); playTone(180, 0.1, 'square', 0.09, 0.1); }
  function playMiss() { noise(600, 3500, 0.3, 0.25); }
  function playKill() {
    playAttack();
    noise(2500, 200, 0.45, 0.4, 0.14);
    [330, 247, 165, 98].forEach((f, i) => playTone(f, 0.14, 'sawtooth', 0.08, 0.16 + i * 0.08));
  }

  // Mall music: a soft bossa nova with electric piano chords, walking bass, melody and shaker
  const MALL_CHORDS = [ // [bass root, bass fifth, chord notes]
    [130.81, 196.00, [329.63, 392.00, 493.88]], // Cmaj7
    [110.00, 164.81, [261.63, 329.63, 392.00]], // Am7
    [146.83, 220.00, [261.63, 349.23, 440.00]], // Dm7
    [98.00, 146.83, [246.94, 349.23, 440.00]],  // G9
    [164.81, 246.94, [293.66, 392.00, 493.88]], // Em7
    [110.00, 164.81, [277.18, 329.63, 392.00]], // A7
    [146.83, 220.00, [261.63, 349.23, 440.00]], // Dm7
    [98.00, 146.83, [246.94, 329.63, 349.23]]   // G13
  ];
  // one bar per line, eight eighth notes each (0 = rest)
  const MALL_MELODY = [
    659,0,0,784, 0,659,587,0,  523,0,0,0, 440,523,659,0,
    698,0,659,0, 587,0,523,0,  587,0,0,0, 0,0,0,0,
    784,0,0,659, 0,784,988,0,  880,0,784,0, 659,0,0,0,
    698,0,880,0, 784,698,659,0, 587,0,0,494, 523,0,0,0
  ];
  function mallStep(i) {
    const [root, fifth, chord] = MALL_CHORDS[Math.floor(i / 8) % 8];
    const beat = i % 8;
    if (beat === 0 || beat === 3 || beat === 6) chord.forEach(f => playTone(f, 0.55, 'sine', 0.018));
    if (beat === 0 || beat === 3) playTone(root, 0.5, 'sine', 0.06);
    if (beat === 4 || beat === 7) playTone(fifth, 0.35, 'sine', 0.05);
    noise(7000, 6000, 0.05, beat % 2 ? 0.035 : 0.015);
    const note = MALL_MELODY[i % 64];
    if (note) playTone(note, 0.5, 'triangle', 0.028);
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
      if (!enabled || !musicStarted || ensureContext()?.state !== 'running') return;
      if (currentTrack === 'game') {
        mallStep(step);
        step += 1;
        return;
      }
      const freq = track.notes[step % track.notes.length];
      playTone(freq, (track.tempoMs / 1000) * 0.85, track.type, track.gain);
      step += 1;
    };

    tick();
    loopTimer = setInterval(tick, currentTrack === 'game' ? 270 : track.tempoMs);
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

  function playResult(won) {
    stopLoop();
    if (!enabled) return;
    const notes = won ? [523, 659, 784, 1047, 784, 1047, 1319] : [392, 370, 349, 330, 262, 196];
    notes.forEach((f, i) => playTone(f, won ? 0.22 : 0.4, won ? 'square' : 'triangle', 0.1, i * (won ? 0.16 : 0.32)));
  }

  return {
    playResult,
    playClick,
    playType,
    playBellRing,
    playChime,
    playYourTurn,
    playVault,
    playFlip,
    playPlace,
    playAttack,
    playMiss,
    playKill,
    setMusicTrack,
    startMusic,
    toggle
  };
})();
