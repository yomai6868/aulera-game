// =========================================================================
// 8. DROPS, BALLS, BOATS, BOBBER, STATUES, SIGNS & CHESTS
// =========================================================================
const drops = [], balls = [], boats = [], projectiles = [];
const frozenStatues = new Map(), signTexts = new Map(), signMeshes = new Map(), chestData = new Map();
let activeSignKey = null, activeChestKey = null, bobber = null;

function spawnDrop(id, qty, x, y, z, meta = undefined, broadcast = true) {
  const def = ITEMS[id] || {};
  let mesh;
  if (def.block && !def.isPlant) {
    mesh = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), new THREE.MeshLambertMaterial({ map: BLOCK_TEX[def.block] || BLOCK_TEX[B.ASTRITE] }));
  } else {
    const url = (def.isBundle && meta?.contents?.length) ? ITEM_SPRITES[id === 'void_bundle' ? 'void_bundle_full' : 'bundle_full'] : (ITEM_SPRITES[id] || '');
    const tex = new THREE.TextureLoader().load(url);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.encoding = THREE.sRGBEncoding;
    mesh = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
    mesh.scale.set(0.45, 0.45, 1);
  }
  mesh.position.set(x, y, z); scene.add(mesh);
  drops.push({ id, qty, meta, mesh, pos: new THREE.Vector3(x,y,z), vel: new THREE.Vector3((Math.random()-0.5)*2.4, 3.8, (Math.random()-0.5)*2.4), delay: 0.5 });
  if (broadcast) netSend({ t: 'drop', id, qty, x, y, z, meta });
}

function spawnBall(pos, vel, broadcast = true) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshLambertMaterial({ color: 0xff4fd8, emissive: 0x330824 }));
  m.position.copy(pos); m.castShadow = true; scene.add(m);
  balls.push({ mesh: m, pos: pos.clone(), vel: vel.clone() });
  if (broadcast) netSend({ t: 'ball', x: pos.x, y: pos.y, z: pos.z, vx: vel.x, vy: vel.y, vz: vel.z });
}
function spawnBoat(pos) {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.35, 2.0), new THREE.MeshLambertMaterial({ color: 0x8f699e }));
  hull.position.y = 0.18; g.add(hull);
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.25, 1.6), new THREE.MeshLambertMaterial({ color: 0x53385e }));
  rim.position.y = 0.35; g.add(rim);
  g.position.copy(pos); scene.add(g); boats.push({ mesh: g, pos: pos.clone() });
}
function placeFrozenStatue(x, y, z, mobType, yaw) {
  removeFrozenStatue(x, y, z);
  const m = buildMobMesh(mobType);
  m.position.set(x + 0.5, y, z + 0.5); m.rotation.y = yaw;
  scene.add(m); frozenStatues.set(`${x},${y},${z}`, m);
}
function removeFrozenStatue(x, y, z) {
  const k = `${x},${y},${z}`, old = frozenStatues.get(k);
  if (old) { scene.remove(old); frozenStatues.delete(k); }
}
function updateSignLabel(x, y, z, text) {
  const k = `${x},${y},${z}`; signTexts.set(k, text); removeSignLabel(x, y, z);
  const c = makeCanvas(256, 96); const ctx = c.getContext('2d');
  ctx.fillStyle = '#6e4e2e'; ctx.fillRect(0,0,256,96);
  ctx.strokeStyle = '#3b240f'; ctx.lineWidth = 6; ctx.strokeRect(3,3,250,90);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(text || 'Sign', 128, 56, 232);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c) }));
  sp.position.set(x + 0.5, y + 0.9, z + 0.5); sp.scale.set(1.4, 0.55, 1);
  scene.add(sp); signMeshes.set(k, sp);
}
function removeSignLabel(x, y, z) {
  const k = `${x},${y},${z}`, old = signMeshes.get(k);
  if (old) { scene.remove(old); signMeshes.delete(k); }
}
function getChest(k) {
  if (!chestData.has(k)) {
    const a = new Array(20).fill(null);
    a[0] = { id: 'philosophy_stone', qty: 3 }; a[1] = { id: 'amethyst_dust', qty: 2 };
    a[2] = { id: 'black_ice_crystal', qty: 1 }; a[3] = { id: 'bread', qty: 2 };
    chestData.set(k, a);
  }
  return chestData.get(k);
}

