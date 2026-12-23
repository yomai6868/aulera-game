// =========================================================================
// 4. ORGANIC WEB AUDIO ENGINE + 8-PRESET TTS
// =========================================================================
const AudioSys = {
  ctx: null, muted: false, ttsMuted: false, master: null, noiseBuf: null, ambTimer: null, chordIdx: 0,
  init() {
    try {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(()=>{}); return; }
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.72;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(this.ctx.destination);
      const len = this.ctx.sampleRate * 1.1;
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.startAmbience();
    } catch (_) {}
  },
  toggleMute() { this.muted = !this.muted; if (this.master) this.master.gain.value = this.muted ? 0 : 0.72; return this.muted; },
  noise(dur, freq, q = 1.0, vol = 0.2, type = 'bandpass') {
    if (!this.ctx || this.muted || !this.noiseBuf) return;
    try {
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
      const filt = this.ctx.createBiquadFilter(); filt.type = type; filt.frequency.setValueAtTime(freq, now); filt.Q.setValueAtTime(q, now);
      const g = this.ctx.createGain(); g.gain.setValueAtTime(Math.max(0.0001, vol), now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(filt); filt.connect(g); g.connect(this.master);
      src.start(now); src.stop(now + dur + 0.02);
    } catch (_) {}
  },
  tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null) {
    if (!this.ctx || this.muted) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
      osc.type = type; osc.frequency.setValueAtTime(Math.max(25, freq), now);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), now + dur);
      g.gain.setValueAtTime(Math.max(0.0001, vol), now); g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(g); g.connect(this.master);
      osc.start(now); osc.stop(now + dur + 0.04);
    } catch (_) {}
  },
  punch() { this.tone(132, 0.14, 'sine', 0.4, 34); this.noise(0.09, 680, 0.9, 0.3, 'bandpass'); },
  step(mat = 'grass') {
    if (mat === 'stone') { this.noise(0.05, 1300, 2.4, 0.13, 'bandpass'); this.tone(175, 0.04, 'triangle', 0.07, 85); }
    else if (mat === 'snow') { this.noise(0.08, 2200, 0.7, 0.12, 'highpass'); }
    else if (mat === 'water') { this.noise(0.14, 620, 0.6, 0.16, 'lowpass'); }
    else { this.noise(0.06, 940, 0.8, 0.11, 'bandpass'); }
  },
  breakSound() { this.noise(0.12, 520, 0.9, 0.28, 'lowpass'); this.tone(115, 0.09, 'sine', 0.22, 50); },
  placeSound() { this.tone(185, 0.07, 'sine', 0.22, 95); this.noise(0.05, 420, 1.2, 0.15, 'lowpass'); },
  clang() { this.tone(1520, 0.16, 'sine', 0.2, 920); this.noise(0.05, 3200, 4.0, 0.12, 'highpass'); },
  swap() { this.noise(0.05, 1150, 1.5, 0.11, 'bandpass'); },
  pickup() { this.tone(520, 0.09, 'sine', 0.16, 780); },
  bundleRustle() { this.noise(0.09, 1500, 1.4, 0.22, 'bandpass'); this.tone(360, 0.08, 'triangle', 0.14, 520); },
  bounce(spd = 8) { const a = Math.min(1, spd / 12); this.tone(160, 0.16, 'sine', 0.32 * a, 380); this.noise(0.06, 420, 1.2, 0.16 * a, 'lowpass'); },
  startAmbience() {
    if (this.ambTimer) return;
    const dayChords = [[196,293.66,369.99,493.88],[220,329.63,415.3,523.25],[164.81,246.94,329.63,440]];
    const nightChords = [[130.81,196,233.08,311.13],[146.83,220,261.63,349.23]];
    const play = () => {
      if (!this.ctx || this.muted || gameState !== 'playing') return;
      const chord = (nightFactor > 0.5 ? nightChords : dayChords)[this.chordIdx++ % (nightFactor > 0.5 ? 2 : 3)];
      const now = this.ctx.currentTime;
      for (const f of chord) {
        const osc = this.ctx.createOscillator(), filt = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
        osc.type = 'sine'; osc.frequency.setValueAtTime(f + (hallucinationTimer > 0 ? Math.sin(now * 2) * 16 : 0), now);
        filt.type = 'lowpass'; filt.frequency.setValueAtTime(nightFactor > 0.5 ? 360 : 680, now);
        g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.032, now + 1.8); g.gain.exponentialRampToValueAtTime(0.0001, now + 5.6);
        osc.connect(filt); filt.connect(g); g.connect(this.master);
        osc.start(now); osc.stop(now + 5.8);
      }
    };
    play(); this.ambTimer = setInterval(play, 5200);
  },
  mobVoice(type, dist = 8) {
    if (!this.ctx || this.muted) return;
    const a = Math.max(0.18, 1 - dist / 36);
    if (type === 'baah') { this.tone(310, 0.34, 'sawtooth', 0.14 * a, 270); this.noise(0.24, 720, 3.0, 0.11 * a, 'bandpass'); }
    else if (type === 'juhaloo') { this.tone(76, 1.25, 'sine', 0.35 * a, 185); setTimeout(() => this.tone(185, 0.95, 'sine', 0.24 * a, 92), 420); }
    else if (type === 'strawberry_elephant') { this.tone(260, 0.48, 'sawtooth', 0.22 * a, 590); this.noise(0.35, 920, 2.2, 0.16 * a, 'bandpass'); }
    else if (type === 'flying_pig') { this.tone(190, 0.16, 'sawtooth', 0.16 * a, 110); this.noise(0.16, 420, 1.4, 0.16 * a, 'bandpass'); }
    else if (type === 'unicorn') { this.tone(680, 0.28, 'triangle', 0.16 * a, 1180); setTimeout(() => this.tone(1420, 0.3, 'sine', 0.12 * a, 980), 120); }
    else if (type === 'toy_monster') { this.tone(1120, 0.1, 'sine', 0.22 * a, 1680); this.noise(0.08, 2400, 3.5, 0.14 * a, 'highpass'); }
    else if (type === 'glungoo') { this.tone(150, 0.18, 'sine', 0.28 * a, 340); this.noise(0.14, 380, 2.5, 0.14 * a, 'bandpass'); }
    else if (type === 'pterodactyl') { this.tone(1750, 0.35, 'sawtooth', 0.16 * a, 680); this.noise(0.24, 2200, 1.8, 0.14 * a, 'bandpass'); }
    else if (type === 'jinn') { this.noise(0.5, 580, 1.6, 0.2 * a, 'bandpass'); this.tone(520, 0.6, 'sine', 0.14 * a, 780); }
    else if (type === 'aulerized') { this.tone(92, 0.42, 'sawtooth', 0.2 * a, 62); this.noise(0.3, 320, 1.2, 0.16 * a, 'lowpass'); }
    else if (type.startsWith('fish_')) { this.noise(0.12, 700, 1.4, 0.1 * a, 'lowpass'); }
    else { this.noise(0.16, 860, 2.0, 0.18 * a, 'bandpass'); this.tone(180, 0.16, 'triangle', 0.15 * a, 95); }
  },
  speakTTS(text, preset = 'classic') {
    if (this.muted || this.ttsMuted || !text) return;
    if (preset === 'retro8bit' || preset === 'frog') {
      const words = Math.min(12, Math.max(2, text.split(/\s+/).length));
      for (let i = 0; i < words; i++) {
        setTimeout(() => {
          if (preset === 'retro8bit') this.tone(240 + Math.random() * 520, 0.08, 'square', 0.1);
          else this.tone(140 + Math.random() * 90, 0.12, 'sine', 0.18, 280 + Math.random() * 90);
        }, i * 110);
      }
      return;
    }
    try {
      if (!('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      const p = {
        classic: { pitch: 1.0, rate: 1.0 },
        alien: { pitch: 1.55, rate: 1.15 },
        robot: { pitch: 0.72, rate: 0.92 },
        giant: { pitch: 0.35, rate: 0.76 },
        chipmunk: { pitch: 1.95, rate: 1.35 },
        ghost: { pitch: 0.6, rate: 0.7 }
      }[preset] || { pitch: 1.0, rate: 1.0 };
      u.pitch = p.pitch; u.rate = p.rate; u.volume = 0.85;
      if (preset === 'alien') this.tone(420, 0.18, 'sine', 0.08, 920);
      if (preset === 'ghost') this.noise(0.35, 520, 1.5, 0.09, 'bandpass');
      window.speechSynthesis.speak(u);
    } catch (_) {}
  }
};

