// =========================================================================
// 7. PLAYER, BUNDLES LOGIC, EMPTY FIST & 3RD-PERSON AVATAR
// =========================================================================
const player = {
  id: 'p_' + Math.random().toString(36).slice(2, 8),
  name: localStorage.getItem('aulera_player_name') || ('Explorer' + Math.floor(Math.random()*90+10)),
  ttsPreset: 'classic',
  pos: new THREE.Vector3(0.5, 24, 0.5),
  vel: new THREE.Vector3(),
  yaw: 0, pitch: 0,
  hp: 20, maxHp: 20,
  onGround: false, coyoteTimer: 0, jumpBuffer: 0,
  crouching: false, viewMode: 0,
  walkPhase: 0, swingTime: 0, swapDip: 0, stepTimer: 0,
  hotbarIdx: 0,
  inv: new Array(30).fill(null), // Starts EMPTY
  equip: { armor: null, artifact: null, talisman: null },
  sittingAt: null, ridingMobId: null, grabbedByMobId: null,
  artCd: 0, speedTimer: 0, bedPos: null
};
const unlockedRecipes = new Set();

function cloneStack(s) { return s ? JSON.parse(JSON.stringify(s)) : null; }
function itemWeight(id) { return ITEMS[id]?.nonStackable ? 8 : 1; }
function isBundle(s) { return !!(s && ITEMS[s.id]?.isBundle); }
function bundleUsed(b) {
  const arr = b?.meta?.contents || [];
  return arr.reduce((sum, e) => sum + itemWeight(e.id) * e.qty, 0);
}
function bundleCap(b) { return ITEMS[b?.id]?.cap || 64; }
function ensureBundleMeta(b) {
  if (!b.meta) b.meta = { contents: [], sel: 0 };
  if (!Array.isArray(b.meta.contents)) b.meta.contents = [];
  if (typeof b.meta.sel !== 'number') b.meta.sel = 0;
}
function insertIntoBundle(bundle, stack) {
  if (!isBundle(bundle) || !stack || isBundle(stack)) return 0;
  ensureBundleMeta(bundle);
  const w = itemWeight(stack.id);
  const free = bundleCap(bundle) - bundleUsed(bundle);
  const fit = Math.min(stack.qty, Math.floor(free / w));
  if (fit <= 0) return 0;
  const existing = !ITEMS[stack.id]?.nonStackable ? bundle.meta.contents.find(e => e.id === stack.id && !e.meta) : null;
  if (existing) existing.qty += fit;
  else bundle.meta.contents.push({ id: stack.id, qty: fit, meta: stack.meta ? JSON.parse(JSON.stringify(stack.meta)) : undefined });
  AudioSys.bundleRustle();
  return fit;
}
function popFromBundle(bundle) {
  if (!isBundle(bundle)) return null;
  ensureBundleMeta(bundle);
  const arr = bundle.meta.contents;
  if (!arr.length) return null;
  const idx = Math.max(0, Math.min(arr.length - 1, bundle.meta.sel || 0));
  const [item] = arr.splice(idx, 1);
  bundle.meta.sel = Math.max(0, Math.min(arr.length - 1, idx));
  AudioSys.bundleRustle();
  return item;
}
function stackSprite(s) {
  if (!s) return '';
  if (s.id === 'bundle') return ITEM_SPRITES[bundleUsed(s) > 0 ? 'bundle_full' : 'bundle'];
  if (s.id === 'void_bundle') return ITEM_SPRITES[bundleUsed(s) > 0 ? 'void_bundle_full' : 'void_bundle'];
  return ITEM_SPRITES[s.id] || '';
}

// First-person empty fist + held item sprite
const handGroup = new THREE.Group();
const fistMesh = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.52), new THREE.MeshLambertMaterial({ color: 0xe6b89c }));
fistMesh.position.set(0.42, -0.34, -0.58); handGroup.add(fistMesh);
const heldSprite = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide }));
heldSprite.position.set(0.42, -0.28, -0.56); heldSprite.visible = false; handGroup.add(heldSprite);
camera.add(handGroup);

// 3rd-person avatar
const avatar = new THREE.Group();
const avBody = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.72, 0.28), new THREE.MeshLambertMaterial({ color: 0x38bdf8 }));
avBody.position.y = 1.08; avatar.add(avBody);
const avHead = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.48), new THREE.MeshLambertMaterial({ color: 0xf1c27d }));
avHead.position.y = 1.68; avatar.add(avHead);
const avLegL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.24), new THREE.MeshLambertMaterial({ color: 0x334155 }));
avLegL.position.set(-0.14, 0.36, 0); avatar.add(avLegL);
const avLegR = avLegL.clone(); avLegR.position.x = 0.14; avatar.add(avLegR);
avatar.visible = false; scene.add(avatar);

function updateHandVisual() {
  const held = player.inv[player.hotbarIdx];
  if (!held) { fistMesh.visible = true; heldSprite.visible = false; return; }
  fistMesh.visible = false; heldSprite.visible = true;
  const url = stackSprite(held);
  if (url) {
    const tex = new THREE.TextureLoader().load(url);
    tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.encoding = THREE.sRGBEncoding;
    heldSprite.material.map = tex; heldSprite.material.needsUpdate = true;
  }
}
function addItem(id, qty = 1, meta = undefined) {
  if (!ITEMS[id]) return true;
  for (const r of RECIPES) if (r.ing[id]) unlockedRecipes.add(r.out);
  const nonStack = !!ITEMS[id].nonStackable || !!meta;
  if (!nonStack) {
    for (let i = 0; i < 30; i++) {
      if (player.inv[i] && player.inv[i].id === id && !player.inv[i].meta) {
        player.inv[i].qty += qty; renderHotbar(); return true;
      }
    }
  }
  for (let i = 0; i < 30; i++) {
    if (!player.inv[i]) {
      const s = { id, qty: nonStack ? 1 : qty };
      if (meta) s.meta = JSON.parse(JSON.stringify(meta));
      else if (ITEMS[id].isBundle) s.meta = { contents: [], sel: 0 };
      player.inv[i] = s;
      renderHotbar(); updateHandVisual(); return true;
    }
  }
  return false;
}
function countItem(id) { let t = 0; for (const s of player.inv) if (s && s.id === id) t += s.qty; return t; }
function consumeItem(id, qty = 1) {
  for (let i = 0; i < 30 && qty > 0; i++) {
    const s = player.inv[i];
    if (s && s.id === id) { const d = Math.min(s.qty, qty); s.qty -= d; qty -= d; if (s.qty <= 0) player.inv[i] = null; }
  }
  renderHotbar(); updateHandVisual();
}

