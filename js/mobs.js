// =========================================================================
// 9. 12 ARTICULATED EYED MOBS + 4 SWIMMING ALIEN FISHES
// =========================================================================
const MOB_STATS = {
  infester: { name: 'Infester', hp: 15, hostile: true, speed: 2.3, drop: 'philosophy_stone' },
  fiester: { name: 'Fiester', hp: 2, hostile: true, speed: 4.4, drop: 'baahfluff' },
  aulerized: { name: 'Aulerized', hp: 7, hostile: true, speed: 1.9, drop: 'philosophy_stone' },
  baah: { name: 'Baah', hp: 4, hostile: false, speed: 2.2, drop: 'baahfluff' },
  juhaloo: { name: 'Juhaloo', hp: 30, hostile: false, speed: 1.7, drop: 'baahfluff' },
  glungoo: { name: 'Glungoo', hp: 5, hostile: false, speed: 2.4, drop: 'amethyst_dust' },
  pterodactyl: { name: 'Pterodactyl', hp: 10, hostile: true, speed: 3.9, drop: 'black_ice_crystal' },
  jinn: { name: 'Jinn', hp: 12, hostile: true, speed: 2.6, drop: 'amethyst_dust' },
  toy_monster: { name: 'Toy Monster', hp: 8, hostile: true, speed: 2.5, drop: 'plastic' },
  flying_pig: { name: 'Flying Pig', hp: 6, hostile: false, speed: 2.7, drop: 'raw_pork' },
  unicorn: { name: 'Unicorn', hp: 14, hostile: false, speed: 3.2, drop: 'cream' },
  strawberry_elephant: { name: 'Strawberry Elephant', hp: 20, hostile: false, speed: 1.8, drop: 'strawberry' },
  fish_glowfish: { name: 'Glowfish', hp: 3, hostile: false, speed: 2.0, aquatic: true, drop: 'raw_glowfish' },
  fish_pufferbloop: { name: 'Pufferbloop', hp: 4, hostile: false, speed: 1.5, aquatic: true, drop: 'raw_glowfish' },
  fish_snapper: { name: 'Void Snapper', hp: 5, hostile: false, speed: 2.6, aquatic: true, drop: 'raw_snapper' },
  fish_sunfin: { name: 'Golden Sunfin', hp: 4, hostile: false, speed: 2.4, aquatic: true, drop: 'sunfin' }
};

function makeMobMat(c1, c2, drawFace = null) {
  const c = makeCanvas(); const ctx = c.getContext('2d');
  pxNoise(ctx, c1, c2, 0.25, Math.floor(Math.random()*999));
  if (drawFace) drawFace(ctx);
  return new THREE.MeshLambertMaterial({ map: texFromCanvas(c) });
}
function drawEyes(ctx, white = '#ffffff', pupil = '#111111') {
  ctx.fillStyle = white; ctx.fillRect(3, 5, 3, 3); ctx.fillRect(10, 5, 3, 3);
  ctx.fillStyle = pupil; ctx.fillRect(4, 6, 2, 2); ctx.fillRect(11, 6, 2, 2);
}
function makeNameplate(name, hp, maxHp) {
  const c = makeCanvas(256, 68); const ctx = c.getContext('2d');
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false }));
  sp.scale.set(2.35, 0.62, 1); sp.renderOrder = 20;
  const np = { sp, c, ctx, name }; updateNameplate(np, hp, maxHp); return np;
}
function updateNameplate(np, hp, maxHp) {
  np.ctx.clearRect(0, 0, 256, 68);
  np.ctx.fillStyle = 'rgba(25,28,36,0.82)'; np.ctx.fillRect(8, 6, 240, 56);
  np.ctx.fillStyle = '#fff'; np.ctx.font = 'bold 26px sans-serif'; np.ctx.textAlign = 'center';
  np.ctx.fillText(np.name, 128, 34);
  np.ctx.fillStyle = '#334155'; np.ctx.fillRect(28, 42, 200, 12);
  np.ctx.fillStyle = hp / maxHp > 0.4 ? '#4ade80' : '#f43f5e';
  np.ctx.fillRect(28, 42, Math.max(0, (hp / maxHp) * 200), 12);
  np.sp.material.map.needsUpdate = true;
}

function buildMobMesh(type) {
  const g = new THREE.Group(); const legs = [];
  if (type.startsWith('fish_')) {
    const col = type === 'fish_sunfin' ? '#facc15' : (type === 'fish_snapper' ? '#a855f7' : (type === 'fish_pufferbloop' ? '#f472b6' : '#22d3ee'));
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.72), makeMobMat(col, '#ffffff', c => drawEyes(c, '#fff', '#111')));
    body.position.y = 0.22; g.add(body);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.28), makeMobMat(col, col));
    tail.position.set(0, 0.22, -0.5); tail.name = 'tail'; g.add(tail);
  } else if (type === 'baah') {
    const wool = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.88), makeMobMat('#ffd6f0', '#f5b8e1'));
    wool.position.y = 0.52; wool.name = 'wool'; g.add(wool);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), makeMobMat('#593b53', '#422a3d', c => drawEyes(c, '#fff', '#111')));
    head.position.set(0, 0.66, 0.54); g.add(head);
    for (const sx of [-0.24, 0.24]) for (const sz of [-0.32, 0, 0.32]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.12), makeMobMat('#4a3044', '#382233'));
      l.position.set(sx, 0.18, sz); g.add(l); legs.push(l);
    }
  } else if (type === 'juhaloo') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 1.6), makeMobMat('#fde047', '#f59e0b'));
    body.position.y = 1.6; g.add(body);
    const neck = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.1, 0.45), makeMobMat('#facc15', '#eab308'));
    neck.position.set(0, 2.8, 0.55); g.add(neck);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.48, 0.72), makeMobMat('#fde047', '#f59e0b', c => drawEyes(c, '#fff', '#111')));
    head.position.set(0, 3.85, 0.78); g.add(head);
    const lw = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.9), makeMobMat('#e0f2fe', '#bae6fd'));
    lw.position.set(-1.3, 1.9, 0); lw.name = 'lwing'; g.add(lw);
    const rw = lw.clone(); rw.position.x = 1.3; rw.name = 'rwing'; g.add(rw);
    for (const sx of [-0.38, 0.38]) for (const sz of [-0.55, 0.55]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.15, 0.24), makeMobMat('#d97706', '#b45309'));
      l.position.set(sx, 0.58, sz); g.add(l); legs.push(l);
    }
  } else if (type === 'strawberry_elephant') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.35, 1.9), makeMobMat('#f43f5e', '#e11d48', c => drawEyes(c, '#fff', '#111')));
    body.position.y = 1.25; g.add(body);
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.3, 1.3), makeMobMat('#16a34a', '#22c55e'));
    crown.position.y = 2.05; g.add(crown);
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.0, 0.36), makeMobMat('#e11d48', '#be123c'));
    trunk.position.set(0, 0.95, 1.1); g.add(trunk);
    for (const sx of [-0.52, 0.52]) for (const sz of [-0.65, 0.65]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.85, 0.4), makeMobMat('#be123c', '#9f1239'));
      l.position.set(sx, 0.42, sz); g.add(l); legs.push(l);
    }
  } else if (type === 'flying_pig') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.68, 1.1), makeMobMat('#f9a8d4', '#f472b6', c => drawEyes(c, '#fff', '#111')));
    body.position.y = 0.6; g.add(body);
    const lw = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.55), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    lw.position.set(-0.85, 0.85, 0); lw.name = 'lwing'; g.add(lw);
    const rw = lw.clone(); rw.position.x = 0.85; rw.name = 'rwing'; g.add(rw);
  } else if (type === 'unicorn') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 1.5), makeMobMat('#ffffff', '#e2e8f0'));
    body.position.y = 1.05; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.72), makeMobMat('#ffffff', '#f1f5f9', c => drawEyes(c, '#f472b6', '#111')));
    head.position.set(0, 1.85, 0.72); g.add(head);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 6), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
    horn.position.set(0, 2.3, 0.9); horn.rotation.x = 0.35; g.add(horn);
    for (const sx of [-0.3, 0.3]) for (const sz of [-0.52, 0.52]) {
      const l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.2), makeMobMat('#e2e8f0', '#cbd5e1'));
      l.position.set(sx, 0.35, sz); g.add(l); legs.push(l);
    }
  } else if (type === 'toy_monster') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.95, 0.75), makeMobMat('#ef4444', '#3b82f6', c => { drawEyes(c, '#fff', '#000'); c.fillStyle='#fde047'; c.fillRect(4,11,8,2); }));
    body.position.y = 0.68; g.add(body);
    for (const sx of [-0.28, 0.28]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.24), makeMobMat('#22c55e', '#16a34a')); l.position.set(sx, 0.19, 0); g.add(l); legs.push(l); }
  } else if (type === 'infester') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.85, 1.4), makeMobMat('#5b21b6', '#1e40af', c => drawEyes(c, '#facc15', '#dc2626')));
    body.position.y = 0.7; g.add(body);
    for (const sx of [-0.55, 0.55]) for (const sz of [-0.45, 0.45]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.18), makeMobMat('#312e81', '#1e1b4b')); l.position.set(sx, 0.28, sz); g.add(l); legs.push(l); }
  } else if (type === 'fiester') {
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 0.5), makeMobMat('#a855f7', '#6b21a8', c => drawEyes(c, '#ffee55', '#111'))));
  } else if (type === 'glungoo') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.55, 0.75), makeMobMat('#22c55e', '#15803d', c => drawEyes(c, '#fef08a', '#000')));
    body.position.y = 0.35; g.add(body);
  } else if (type === 'pterodactyl') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 1.2), makeMobMat('#d97706', '#b45309', c => drawEyes(c, '#fff', '#000')));
    body.position.y = 0.6; g.add(body);
    const lw = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.7), makeMobMat('#f59e0b', '#d97706'));
    lw.position.set(-1.1, 0.65, 0); lw.name = 'lwing'; g.add(lw);
    const rw = lw.clone(); rw.position.x = 1.1; rw.name = 'rwing'; g.add(rw);
  } else if (type === 'jinn') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 0.8), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72 }));
    body.position.y = 1.1; g.add(body);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.9, 0.35), makeMobMat('#4c1d95', '#3b0764'));
    body.position.y = 1.05; g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), makeMobMat('#6d28d9', '#4c1d95', c => drawEyes(c, '#ff5555', '#111')));
    head.position.set(0, 1.78, 0); g.add(head);
    for (const sx of [-0.18, 0.18]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.6, 0.24), makeMobMat('#2e1065', '#1e1b4b')); l.position.set(sx, 0.3, 0); g.add(l); legs.push(l); }
  }
  const outline = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.6, 1.3), new THREE.MeshBasicMaterial({ color: 0xff8800, wireframe: true, transparent: true, opacity: 0 }));
  outline.position.y = 0.85; outline.name = 'outline'; g.add(outline);
  g.userData.legs = legs;
  return g;
}

const mobs = []; let mobIdSeq = 1;
function spawnMob(type, x, z, parentId = null) {
  const st = MOB_STATS[type]; if (!st) return null;
  const mesh = buildMobMesh(type);
  const y = st.aquatic ? (SEA_LEVEL - 2.0) : (getSurfaceY(x, z) + (type === 'flying_pig' || type === 'pterodactyl' ? 6.0 : 1.0));
  const np = makeNameplate(st.name, st.hp, st.hp);
  np.sp.position.y = type === 'juhaloo' ? 4.9 : (type === 'strawberry_elephant' ? 3.2 : (st.aquatic ? 1.1 : 2.3));
  mesh.add(np.sp); mesh.position.set(x, y, z); scene.add(mesh);
  const m = {
    id: mobIdSeq++, type, name: st.name, mesh, np,
    pos: new THREE.Vector3(x, y, z),
    hp: st.hp, maxHp: st.hp, hostile: st.hostile, speed: st.speed, aquatic: !!st.aquatic,
    yaw: 0, wanderDir: null, animPhase: Math.random() * 6,
    soundTimer: 2 + Math.random() * 4, hurtTimer: 0, attackCd: 0,
    wool: true, woolTimer: 0, panicTimer: 0, saddled: false, parentId
  };
  mobs.push(m); return m;
}

function populateMobs() {
  spawnMob('baah', -4, 4); spawnMob('baah', 2, 5); spawnMob('baah', 5, -2);
  spawnMob('juhaloo', 9, -4); spawnMob('flying_pig', -2, -6);
  spawnMob('unicorn', 6, 7); spawnMob('strawberry_elephant', -9, -2);
  spawnMob('glungoo', -12, -10); spawnMob('pterodactyl', -18, -14);
  spawnMob('toy_monster', 8, 16); spawnMob('infester', -20, 18); spawnMob('aulerized', -24, 15);
  spawnMob('fish_glowfish', 34, 8); spawnMob('fish_pufferbloop', 38, 12);
  spawnMob('fish_snapper', 32, 16); spawnMob('fish_sunfin', 40, 6);
}

// The world is far bigger than the starter meadow, so mobs stream in around the player and fade out behind them.
const NIGHT_HOSTILES = ['infester', 'aulerized', 'toy_monster', 'jinn'];
const MOB_POOLS = {
  0: ['baah', 'baah', 'unicorn', 'flying_pig', 'glungoo', 'strawberry_elephant', 'juhaloo', 'toy_monster'],
  1: ['infester', 'aulerized', 'pterodactyl', 'jinn', 'glungoo'],
  2: ['pterodactyl', 'jinn', 'unicorn', 'baah'],
  3: ['baah', 'flying_pig', 'strawberry_elephant', 'glungoo', 'juhaloo', 'toy_monster']
};
const FISH_TYPES = ['fish_glowfish', 'fish_pufferbloop', 'fish_snapper', 'fish_sunfin'];
let mobSpawnTimer = 3;
function updateMobSpawns(dt) {
  mobSpawnTimer -= dt; if (mobSpawnTimer > 0) return; mobSpawnTimer = 2.5;
  let removedFiester = false;
  for (let i = mobs.length - 1; i >= 0; i--) {
    const m = mobs[i];
    if (m.pos.distanceTo(player.pos) > 125 && player.ridingMobId !== m.id && !m.saddled) {
      if (m.type === 'fiester') removedFiester = true;
      scene.remove(m.mesh); mobs.splice(i, 1);
    }
  }
  if (removedFiester) updateFiesterOverlay();
  let near = 0;
  for (const m of mobs) if (m.pos.distanceTo(player.pos) < 75) near++;
  if (near >= 14) return;
  const a = Math.random() * Math.PI * 2, r = 24 + Math.random() * 30;
  const x = player.pos.x + Math.cos(a) * r, z = player.pos.z + Math.sin(a) * r;
  if (x < WORLD_MIN + 6 || x > WORLD_MAX - 6 || z < WORLD_MIN + 6 || z > WORLD_MAX - 6) return;
  if (!activeChunks.has(cKey(chunkCoord(x), chunkCoord(z)))) return;
  const biome = getBiome(x, z);
  let type;
  if (biome === 4) type = FISH_TYPES[Math.floor(Math.random() * FISH_TYPES.length)];
  else if (nightFactor > 0.5 && Math.random() < 0.55) type = NIGHT_HOSTILES[Math.floor(Math.random() * NIGHT_HOSTILES.length)];
  else { const pool = MOB_POOLS[biome] || MOB_POOLS[0]; type = pool[Math.floor(Math.random() * pool.length)]; }
  spawnMob(type, x, z);
}

function flashMobRed(mob) {
  mob.hurtTimer = 0.28;
  mob.mesh.traverse(o => {
    if (!o.isMesh || !o.material || o.name === 'outline') return;
    if (!o.userData.origCol && o.material.color) o.userData.origCol = o.material.color.clone();
    if (o.material.color) o.material.color.setHex(0xff2222);
  });
}
function damageMob(mob, amount) {
  if (!mob || mob.hp <= 0) return;
  AudioSys.punch(); flashMobRed(mob);
  if (player.grabbedByMobId === mob.id) { player.grabbedByMobId = null; showToast('Broke free!'); }
  if (mob.type === 'baah' && mob.wool) {
    mob.wool = false; mob.woolTimer = 25;
    const w = mob.mesh.getObjectByName('wool'); if (w) w.scale.set(0.7, 0.7, 0.7);
    spawnDrop('baahfluff', 1, mob.pos.x, mob.pos.y + 0.6, mob.pos.z);
    for (const other of mobs) if (other.type === 'baah' && other.pos.distanceTo(mob.pos) < 12) other.panicTimer = 5.0;
    AudioSys.mobVoice('baah', mob.pos.distanceTo(player.pos)); return;
  }
  if (mob.type === 'infester') spawnMob('fiester', mob.pos.x + (Math.random()-0.5)*2, mob.pos.z + (Math.random()-0.5)*2, mob.id);
  mob.hp -= amount; updateNameplate(mob.np, mob.hp, mob.maxHp);
  AudioSys.mobVoice(mob.type, mob.pos.distanceTo(player.pos));
  if (mob.hp <= 0) {
    if (mob.type === 'infester') {
      for (let i = mobs.length - 1; i >= 0; i--) if (mobs[i].parentId === mob.id) { scene.remove(mobs[i].mesh); mobs.splice(i, 1); }
      updateFiesterOverlay();
    }
    spawnDrop(MOB_STATS[mob.type].drop || 'philosophy_stone', 1, mob.pos.x, mob.pos.y + 0.5, mob.pos.z);
    scene.remove(mob.mesh); mobs.splice(mobs.indexOf(mob), 1);
  }
}

let fiesterClingCount = 0;
function updateFiesterOverlay() {
  const alive = mobs.filter(m => m.type === 'fiester' && m.parentId !== null).length;
  fiesterClingCount = Math.min(alive, fiesterClingCount);
  document.getElementById('fiester-overlay').style.display = fiesterClingCount > 0 ? 'flex' : 'none';
  const box = document.getElementById('fiester-bugs'); box.innerHTML = '';
  for (let i = 0; i < fiesterClingCount; i++) {
    const b = document.createElement('div'); b.className = 'fiester-bug';
    b.style.left = (25 + (i * 22) % 50) + '%'; b.style.top = (25 + (i * 17) % 40) + '%';
    box.appendChild(b);
  }
}
function damagePlayer(amount) {
  const def = player.equip.armor ? (ITEMS[player.equip.armor]?.defense || 0) : 0;
  player.hp = Math.max(0, player.hp - Math.max(1, amount - def)); AudioSys.punch(); renderHearts();
  if (player.hp <= 0) {
    for (let i = 0; i < 30; i++) {
      if (player.inv[i] && Math.random() < 0.5) {
        spawnDrop(player.inv[i].id, player.inv[i].qty, player.pos.x, player.pos.y, player.pos.z, player.inv[i].meta);
        player.inv[i] = null;
      }
    }
    renderHotbar(); updateHandVisual(); respawnPlayer();
    showToast('You died! Half your items dropped.');
  }
}
function respawnPlayer() {
  player.hp = player.maxHp; renderHearts();
  fiesterClingCount = 0; updateFiesterOverlay();
  player.grabbedByMobId = null; player.ridingMobId = null; player.sittingAt = null;
  player.pos.copy(player.bedPos ? player.bedPos : getSafeSpawnPosition(0, 0));
  player.vel.set(0, 0, 0);
  camera.up.set(0, 1, 0); camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
}

