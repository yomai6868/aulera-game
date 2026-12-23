// =========================================================================
// CHILL 8-BIT MUSIC & SFX ENGINE (Web Audio API)
// =========================================================================
const AudioEngine = (() => {
  let ctx = null;
  let master = null;
  let enabled = true;
  let playing = false;
  let timer = null;
  let step = 0;

  // Cmaj7 - Am7 - Fmaj7 - G6 progression
  const CHORDS = [
    [261.63, 329.63, 392.00, 493.88],
    [220.00, 261.63, 329.63, 392.00],
    [174.61, 220.00, 261.63, 329.63],
    [196.00, 246.94, 293.66, 329.63]
  ];
  const BASS = [130.81, 110.00, 87.31, 98.00];
  const LEAD = [
    523.25, 0, 493.88, 392.00, 440.00, 0, 392.00, 0,
    349.23, 0, 392.00, 440.00, 392.00, 0, 329.63, 0
  ];

  function ensureCtx() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = enabled ? 0.22 : 0;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
  }

  function note(freq, type, dur, vol, detune = 0) {
    if (!ctx || !enabled) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = type === 'square' ? 1400 : 2200;

    osc.type = type;
    osc.frequency.value = freq;
    osc.detune.value = detune;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function tick() {
    if (!enabled || !ctx) return;
    const bar = Math.floor(step / 8) % 4;
    const beat = step % 8;

    // Warm pad on downbeat
    if (beat === 0) {
      CHORDS[bar].forEach((f, i) => note(f, 'triangle', 1.7, 0.055, i % 2 ? 4 : -4));
    }
    // Gentle bass pulse
    if (beat % 2 === 0) {
      note(BASS[bar], 'triangle', 0.36, 0.16);
    }
    // Soft arpeggio
    const arpFreq = CHORDS[bar][beat % 4] * (beat >= 4 ? 2 : 1);
    note(arpFreq, 'sine', 0.22, 0.055);
    // Lead melody
    const leadFreq = LEAD[step % LEAD.length];
    if (leadFreq) note(leadFreq, 'square', 0.26, 0.032);

    step++;
  }

  function startMusic() {
    ensureCtx();
    if (playing) return;
    playing = true;
    timer = setInterval(tick, 365); // ~82 BPM chill groove
  }

  function toggle() {
    ensureCtx();
    enabled = !enabled;
    master.gain.value = enabled ? 0.22 : 0;
    if (enabled) playClick();
    return enabled;
  }

  function playClick() {
    ensureCtx();
    note(920, 'square', 0.07, 0.14);
    setTimeout(() => note(1320, 'square', 0.06, 0.09), 30);
  }

  function playType() {
    ensureCtx();
    note(680 + Math.random() * 140, 'triangle', 0.04, 0.08);
  }

  function playChime() {
    ensureCtx();
    note(659.25, 'square', 0.1, 0.1);
    setTimeout(() => note(987.77, 'square', 0.16, 0.1), 70);
  }

  return { startMusic, toggle, playClick, playType, playChime, isEnabled: () => enabled };
})();
