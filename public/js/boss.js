// BOSS MODE (browser): lobby switches, flames, castle map, books and lava
(() => {
  const MODS = [['enchant', 'ENCHANTMENTS'], ['lava', 'LAVA PITS']];
  let boss = false, mods = {}, owner = false;
  SKINS.dragon = makePixelDataURL(['K......K', 'KK....KK', '.KRRRRK.', 'KRYRRYRK', 'KRRRRRRK', '.KRKKRK.', '.KRRRRK.', '..KKKK..'], { K: '#000', R: '#c1121f', Y: '#fde047' }, 8);

  const panel = document.createElement('div');
  panel.className = 'boss-panel';
  document.querySelector('.room-skins').appendChild(panel);
  const send = () => Network.send('set-boss', { boss, mods });
  function drawPanel() {
    panel.innerHTML = '';
    const add = (text, on, click) => {
      const b = Object.assign(document.createElement('button'), { className: 'small-pixel-btn boss-btn' + (on ? ' on' : ''), textContent: text, disabled: !owner, onclick: () => { AudioEngine.playClick(); click(); send(); } });
      panel.appendChild(b);
    };
    add('BOSS MODE', boss, () => { boss = !boss; });
    if (boss) MODS.forEach(([k, label]) => add(label, mods[k], () => { mods[k] = !mods[k]; }));
  }
  Network.on('room-info', (info) => {
    boss = !!info.boss; mods = info.mods || {}; owner = info.ownerId === Network.getId();
    document.getElementById('room-screen').classList.toggle('boss', boss);
    drawPanel();
  });

  // pixel flames: a tiny canvas scaled up without smoothing
  const fire = Object.assign(document.createElement('canvas'), { className: 'boss-fire', width: 96, height: 54 });
  document.getElementById('room-screen').appendChild(fire);
  const ctx = fire.getContext('2d');
  setInterval(() => {
    if (!boss || !fire.offsetParent) return;
    ctx.clearRect(0, 0, 96, 54);
    const flame = (x, y, w, h) => ['#7f1d1d', '#ea580c', '#fde047'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x, y + i, w, Math.max(0, h - i * 2)); });
    for (let x = 0; x < 96; x++) {
      const h = 1 + Math.random() * 2.5;
      flame(x, 54 - h, 1, h * 2);
    }
    for (let y = 0; y < 54; y++) {
      const w = 1 + Math.random() * 1.5;
      ['#7f1d1d', '#ea580c'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, y, w - i * 2, 1); ctx.fillRect(96 - Math.max(0, w - i * 2), y, w, 1); });
    }
  }, 110);

  // crimson troop models: an existing body, tinted, plus gear
  const base = { draconian: 'piglin', archer: 'pillager', knight: 'brute', crystal: 'vex', skeleton: 'zombie', shieldbearer: 'brute', prince: 'villager', priest: 'evoker' };
  const box = (w, h, d, color, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
    m.position.set(x, y, z);
    return m;
  };
  const create = window.BlockboardModels3D.createModel;
  BlockboardModels3D.createModel = (name, opts) => {
    const kind = /^crimson[ _](\w+)/i.exec(name)?.[1].toLowerCase();
    if (!base[kind]) return create(name, opts);
    const model = create(base[kind], opts);
    if (kind === 'crystal') model.rig.clear();
    else model.rig.traverse(o => {
      if (!o.isMesh || Array.isArray(o.material)) return;
      o.material = o.material.clone();
      o.material.color.lerp(new THREE.Color(kind === 'skeleton' ? 0xffd9d9 : 0xb00020), 0.6);
    });
    const gear = {
      crystal: [[0.34, 0.34, 0.34, 0xff2b4d, 0, 0.55, 0], [0.2, 0.62, 0.2, 0xff6b81, 0, 0.55, 0], [0.5, 0.12, 0.5, 0x444450, 0, 0.08, 0]],
      knight: [[0.08, 0.6, 0.08, 0xd1d5db, 0.34, 0.55, 0.1], [0.3, 0.14, 0.3, 0x6b7280, 0, 1.0, 0]],
      shieldbearer: [[0.44, 0.5, 0.08, 0x6b7280, 0, 0.45, 0.34]],
      prince: [[0.34, 0.12, 0.34, 0xfde047, 0, 1.12, 0]],
      archer: [[0.06, 0.55, 0.06, 0x78350f, -0.34, 0.55, 0.15]],
      priest: [[0.08, 0.7, 0.08, 0xfde047, 0.34, 0.6, 0.1]]
    }[kind] || [];
    gear.forEach(g => model.rig.add(box(...g)));
    return model;
  };

  // castle, dragon, books and lava
  let framed = null, scenery = null, marks = null, dragon = null;
  function buildCastle() {
    const g = new THREE.Group();
    [[5, 2, 2, 0x6b6b73, 0, 1, 0], [1.4, 3.6, 1.6, 0x5a5a63, -2.8, 1.8, 0], [1.4, 3.6, 1.6, 0x5a5a63, 2.8, 1.8, 0], [1, 1.2, 0.1, 0x1c1917, 0, 0.6, 1.05],
      [0.5, 0.5, 0.5, 0x6b6b73, -2, 2.25, 0.7], [0.5, 0.5, 0.5, 0x6b6b73, 2, 2.25, 0.7], [1.6, 0.6, 1.6, 0x7f1d1d, -2.8, 3.9, 0], [1.6, 0.6, 1.6, 0x7f1d1d, 2.8, 3.9, 0]]
      .forEach(b => g.add(box(...b)));
    dragon = new THREE.Group();
    [[1.5, 0.9, 1, 0xb00020, 0, 0.45, 0], [0.45, 0.9, 0.45, 0xb00020, 0, 1.1, 0.4], [0.75, 0.55, 0.8, 0xc1121f, 0, 1.75, 0.6], [0.14, 0.12, 0.05, 0xfde047, -0.2, 1.85, 1.02],
      [0.14, 0.12, 0.05, 0xfde047, 0.2, 1.85, 1.02], [0.12, 0.4, 0.12, 0x111111, -0.25, 2.2, 0.4], [0.12, 0.4, 0.12, 0x111111, 0.25, 2.2, 0.4]].forEach(b => dragon.add(box(...b)));
    [-1, 1].forEach(s => { const w = box(1.9, 0.1, 0.9, 0x6a040f, s * 1.6, 0.9, -0.2); w.name = String(s); dragon.add(w); });
    dragon.position.y = 2;
    dragon.children.forEach(m => m.material.emissive.copy(m.material.color).multiplyScalar(0.7));
    g.add(dragon);
    return g;
  }
  function decorate(gs) {
    const engine = window.Blockboard3D?.engine();
    const canvas = document.getElementById('board-3d-canvas');
    if (canvas) canvas.style.filter = gs.boss ? 'brightness(1.1)' : '';
    if (!engine) return;
    if (scenery) engine.scene.remove(scenery, marks);
    if (!gs.boss) { engine.setSky('day'); scenery = null; return; }
    engine.setSky('medieval');
    const board = engine.getBoard();
    if (!board) return;
    // frame the castle once per board; after that the camera belongs to the player
    if (framed !== board) { framed = board; engine.resetCamera(gs.layout.width + 5); }
    scenery = scenery || buildCastle();
    const first = board.tileToWorld(0, 0), last = board.tileToWorld(gs.layout.width - 1, gs.layout.height - 1);
    scenery.position.set((first.x + last.x) / 2, 0, first.z - 3);
    scenery.scale.setScalar(0.7);
    marks = new THREE.Group();
    const at = (x, y, ...b) => { const p = board.tileToWorld(x, y); const m = box(...b); m.position.x = p.x; m.position.z = p.z; marks.add(m); return m; };
    (gs.lava || []).forEach(k => { const [x, y] = k.split(',').map(Number); at(x, y, 0.92, 0.08, 0.92, 0xff5a00, 0, 0.04, 0).material.emissive.set(0xff3b00); });
    const colors = { sharpness: 0x38bdf8, protection: 0x4ade80, thorns: 0xc084fc };
    (gs.books || []).forEach(b => at(b.x, b.y, 0.4, 0.14, 0.5, colors[b.type], 0, 0.12, 0).material.emissive.set(colors[b.type]).multiplyScalar(0.5));
    engine.scene.add(scenery, marks);
  }
  setInterval(() => dragon?.children.forEach(w => { if (w.name) w.rotation.z = Number(w.name) * Math.sin(Date.now() / 260) * 0.35; }), 50);

  function onState(gs) {
    decorate(gs);
    if (!gs.boss) return;
    const team = gs.players.filter(p => p.id !== 'dragon').reduce((s, p) => s + p.souls, 0);
    const foe = gs.players.find(p => p.id === 'dragon')?.souls || 0;
    document.getElementById('game-status-text').textContent += `\nTEAM ${team}/${gs.soulQuota} VS DRAGON ${foe}/${gs.soulQuota}`;
  }
  Network.on('match-started', onState);
  Network.on('game-updated', onState);

  Network.on('boss-roar', () => {
    const audio = new AudioContext();
    [70, 104, 147].forEach(f => {
      const o = audio.createOscillator(), v = audio.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f * 1.7, audio.currentTime);
      o.frequency.exponentialRampToValueAtTime(f * 0.6, audio.currentTime + 1.2);
      v.gain.setValueAtTime(0.12, audio.currentTime);
      v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 1.3);
      o.connect(v).connect(audio.destination);
      o.start(); o.stop(audio.currentTime + 1.3);
    });
    setTimeout(() => audio.close(), 1500);
    window.Blockboard3D?.engine()?.addScreenShake(0.6);
  });
})();
