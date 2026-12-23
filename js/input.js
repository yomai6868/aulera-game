// =========================================================================
// 13. COLLISION, CAPTURE-PHASE ESC (NEVER PAUSES!), POINTER LOCK & WHEEL
// =========================================================================
function boxCollides(px, feetY, pz, r = 0.28, h = 1.72) {
  for (const dx of [-r, r]) for (const dz of [-r, r]) for (const dy of [0.05, h * 0.5, h]) {
    if (isSolid(px + dx, feetY + dy, pz + dz)) return true;
  }
  return false;
}
function chatOpen() { return chatInput.style.display === 'block'; }
function updateLockPill() {
  const locked = document.pointerLockElement === canvas;
  document.getElementById('lock-pill').style.display = (gameState === 'playing' && !locked && !modalOpen && !chatOpen()) ? 'block' : 'none';
}
// Never lock the mouse while a window/chat is open (a locked mouse can't hit inventory slots)
function safeRequestPointerLock() {
  if (gameState !== 'playing' || modalOpen || chatOpen()) return;
  try { const p = canvas.requestPointerLock?.(); if (p && p.catch) p.catch(() => {}); } catch (_) {}
}

// Non-blocking lock hint pill only! Never auto-pauses!
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement && (modalOpen || chatOpen())) { try { document.exitPointerLock(); } catch (_) {} }
  updateLockPill();
});
document.addEventListener('pointerlockerror', updateLockPill);

// Esc normally makes the browser release the mouse (and leave fullscreen). The Keyboard Lock API
// (Chrome / Edge, needs fullscreen) hands Esc to the page so it can just close the inventory.
function lockEscapeKey() {
  try {
    const root = document.documentElement;
    const fs = (!document.fullscreenElement && root.requestFullscreen) ? root.requestFullscreen({ navigationUI: 'hide' }) : Promise.resolve();
    Promise.resolve(fs).then(() => navigator.keyboard?.lock?.(['Escape'])).catch(() => {});
  } catch (_) {}
}

// CAPTURE-PHASE ESC: ONLY closes open overlays. Never pauses or leaves!
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' || e.code === 'Escape') {
    e.preventDefault(); e.stopPropagation();
    if (chatOpen()) { chatInput.style.display = 'none'; chatInput.blur(); safeRequestPointerLock(); return; }
    if (modalOpen) closeAllModals(true);
    return;
  }
}, { capture: true });
window.addEventListener('keyup', e => {
  if (e.key === 'Escape' || e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); }
}, { capture: true });

const keys = {};
let gameState = 'menu';
let cycleTime = 35, nightFactor = 0, hallucinationTimer = 0, netTimer = 0;
let miningKey = null, miningProg = 0, mouseDownLeft = false, draggingLook = false, lastDragX = 0, lastDragY = 0;

function startGame(opts = {}) {
  const nameIn = document.getElementById('name-input').value.trim();
  if (nameIn) { player.name = nameIn; try { localStorage.setItem('aulera_player_name', nameIn); } catch (_) {} }
  currentWorldCode = (opts.code || makeWorldCode()).toUpperCase();
  currentWorldName = opts.name || `World ${currentWorldCode}`;
  worldSeed = opts.seed || hashCodeStr(currentWorldCode);
  isHost = opts.asHost !== false;
  worldDeltas.clear();
  if (opts.saved) {
    for (const [k, v] of (opts.saved.deltas || [])) worldDeltas.set(k, v);
    if (Array.isArray(opts.saved.inv)) player.inv = opts.saved.inv;
    if (opts.saved.equip) player.equip = opts.saved.equip;
    if (typeof opts.saved.time === 'number') cycleTime = opts.saved.time;
  } else {
    player.inv = new Array(30).fill(null);
    player.equip = { armor: null, artifact: null, talisman: null };
  }
  for (const [k] of activeChunks) unloadChunk(k);
  // Instant spawn chunk 3x3 load
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) loadChunk(dx, dz);
  player.pos.copy(getSafeSpawnPosition(0, 0));
  player.vel.set(0, 0, 0); player.yaw = 0; player.pitch = 0;
  camera.up.set(0, 1, 0); camera.rotation.set(0, 0, 0);
  document.getElementById('world-code-badge').textContent = `Code: ${currentWorldCode}`;
  document.getElementById('main-menu').style.display = 'none';
  document.getElementById('hud').style.display = 'block';
  gameState = 'playing';
  renderHearts(); renderHotbar(); updateHandVisual();
  AudioSys.init();
  initMultiplayer(currentWorldCode, isHost);
  safeRequestPointerLock();
  lockEscapeKey();
}

document.getElementById('name-input').value = player.name;
renderSavedWorlds();
document.getElementById('create-world-btn').onclick = () => startGame({ code: makeWorldCode(), asHost: true });
document.getElementById('join-code-btn').onclick = () => {
  const code = document.getElementById('code-input').value.trim().toUpperCase();
  if (!code) { showToast('Enter a World Code first!'); return; }
  startGame({ code, asHost: false });
};
document.getElementById('join-btn').onclick = () => startGame({ code: 'AULERA', asHost: true });

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener('keydown', e => {
  if (document.activeElement === chatInput) {
    if (e.code === 'Enter') {
      const txt = chatInput.value.trim(); chatInput.value = ''; chatInput.style.display = 'none'; chatInput.blur(); safeRequestPointerLock();
      if (txt) {
        appendChat(player.name, txt);
        AudioSys.speakTTS(txt, player.ttsPreset);
        netSend({ t: 'chat', name: player.name, text: txt, preset: player.ttsPreset });
      }
    }
    return;
  }
  if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (gameState !== 'playing') return;
  if (e.code === 'KeyT' && !modalOpen) {
    e.preventDefault(); chatInput.style.display = 'block'; chatInput.focus();
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) {}
  } else if (e.code === 'KeyE') { if (modalOpen === 'inventory-modal') closeAllModals(true); else if (!modalOpen) openInventory(); }
  else if (e.code === 'KeyP') { if (modalOpen === 'world-modal') closeAllModals(true); else openWorldMenu(); }
  else if (e.code === 'KeyM') showToast(AudioSys.toggleMute() ? 'Audio OFF' : 'Audio ON');
  else if (e.code === 'F5') {
    e.preventDefault(); player.viewMode = (player.viewMode + 1) % 3;
    camera.up.set(0, 1, 0); camera.rotation.z = 0;
    document.getElementById('view-label').textContent = ['1st', '3rd Back', '3rd Front'][player.viewMode];
  } else if (e.code === 'KeyG' && !modalOpen) triggerArtifact();
  else if (e.code === 'KeyQ' && !modalOpen) {
    const s = player.inv[player.hotbarIdx];
    if (s) {
      const d = getLookDir(); spawnDrop(s.id, 1, player.pos.x + d.x * 1.1, player.pos.y - 0.3, player.pos.z + d.z * 1.1, s.meta);
      consumeItem(s.id, 1);
    }
  } else if (e.code === 'Space' && !modalOpen) {
    if (player.sittingAt) { player.sittingAt = null; return; }
    player.jumpBuffer = JUMP_BUFFER;
  } else if (e.code.startsWith('Digit') && !modalOpen) {
    const n = parseInt(e.code.slice(5), 10); selectSlot(n === 0 ? 9 : n - 1);
  }
});
window.addEventListener('keyup', e => { keys[e.code] = false; });

// Non-passive wheel: cycles bundle items when hovering a bundle in Inventory, OR hotbar 0..9 in play
let scrollAccum = 0;
window.addEventListener('wheel', e => {
  if (gameState !== 'playing') return;
  if (modalOpen) {
    if (hoveredSlot) {
      const s = getSlotRef(hoveredSlot.group, hoveredSlot.idx);
      if (isBundle(s) && s.meta?.contents?.length) {
        e.preventDefault();
        const len = s.meta.contents.length;
        s.meta.sel = (((s.meta.sel || 0) + (e.deltaY > 0 ? 1 : -1)) % len + len) % len;
        showSlotTooltip(hoveredSlot.group, hoveredSlot.idx, e);
      }
    }
    return;
  }
  e.preventDefault();
  const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (d === 0) return;
  let step = 0;
  if (Math.abs(d) >= 40) { step = Math.sign(d); scrollAccum = 0; }
  else { scrollAccum += d; if (Math.abs(scrollAccum) >= 20) { step = Math.sign(scrollAccum); scrollAccum = 0; } }
  if (step !== 0) selectSlot(player.hotbarIdx + step);
}, { passive: false });

canvas.addEventListener('mousedown', e => {
  if (gameState !== 'playing' || modalOpen) return;
  AudioSys.init();
  if (document.pointerLockElement !== canvas) {
    safeRequestPointerLock();
    draggingLook = true; lastDragX = e.clientX; lastDragY = e.clientY;
  }
  if (e.button === 0) { mouseDownLeft = true; doLeftClickAction(); }
  if (e.button === 2) doRightClickAction();
});
canvas.addEventListener('contextmenu', e => e.preventDefault());

