// =========================================================================
// 12. BULLETPROOF POINTER DRAG-AND-DROP, CLICK-PICKUP & BUNDLE TOOLTIP
// =========================================================================
let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}
function renderHearts() {
  const bar = document.getElementById('hearts-bar'); bar.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const full = player.hp >= (i + 1) * 2;
    const half = !full && player.hp === i * 2 + 1;
    bar.innerHTML += `<span>${full ? '❤️' : (half ? '💔' : '🖤')}</span>`;
  }
}

function makeSlotContent(s) {
  if (!s) return '';
  let html = `<img src="${stackSprite(s)}" draggable="false" alt=""/>`;
  if (s.qty > 1) html += `<span class="qty">${s.qty}</span>`;
  if (isBundle(s)) {
    const pct = Math.min(100, (bundleUsed(s) / bundleCap(s)) * 100);
    html += `<div class="bundle-bar"><div style="width:${pct}%"></div></div>`;
  }
  return html;
}

function renderHotbar() {
  const hb = document.getElementById('hotbar'); hb.innerHTML = '';
  for (let i = 0; i < 10; i++) {
    const s = player.inv[i];
    const d = document.createElement('div');
    d.className = 'slot' + (i === player.hotbarIdx ? ' selected' : '');
    d.dataset.slotGroup = 'inv'; d.dataset.slotIndex = String(i);
    d.innerHTML = `<span class="key-num">${(i + 1) % 10}</span>` + makeSlotContent(s);
    d.addEventListener('click', () => { if (!modalOpen) selectSlot(i); });
    hb.appendChild(d);
  }
}
function selectSlot(i) {
  const idx = ((i % 10) + 10) % 10;
  if (player.hotbarIdx !== idx) {
    player.hotbarIdx = idx; player.swapDip = 1.0; AudioSys.swap();
    const held = player.inv[idx];
    const hl = document.getElementById('held-label');
    if (held && ITEMS[held.id]) {
      hl.textContent = ITEMS[held.id].name; hl.style.opacity = '1';
      clearTimeout(hl._t); hl._t = setTimeout(() => hl.style.opacity = '0', 1400);
    }
  }
  renderHotbar(); updateHandVisual();
}

let modalOpen = null, cursorStack = null;
let invCraft = new Array(4).fill(null), wbCraft = new Array(9).fill(null);
let dragState = null; // { fromGroup, fromIdx, startX, startY, active }
let hoveredSlot = null;

const dragCursor = document.getElementById('drag-cursor');
const dragImg = document.getElementById('drag-img');
const dragQty = document.getElementById('drag-qty');

function updateDragCursor(x, y) {
  if (cursorStack) {
    dragCursor.style.display = 'flex';
    dragCursor.style.left = x + 'px'; dragCursor.style.top = y + 'px';
    dragImg.src = stackSprite(cursorStack);
    dragQty.textContent = cursorStack.qty > 1 ? cursorStack.qty : '';
  } else dragCursor.style.display = 'none';
}

function getSlotRef(group, idx) {
  if (group === 'inv') return player.inv[Number(idx)];
  if (group === 'invCraft') return invCraft[Number(idx)];
  if (group === 'wbCraft') return wbCraft[Number(idx)];
  if (group === 'chest' && activeChestKey) return getChest(activeChestKey)[Number(idx)];
  if (group === 'equip') {
    const id = player.equip[idx]; return id ? { id, qty: 1 } : null;
  }
  if (group === 'invOut') { const r = matchRecipe(invCraft); return r ? { id: r.out, qty: r.qty } : null; }
  if (group === 'wbOut') { const r = matchRecipe(wbCraft); return r ? { id: r.out, qty: r.qty } : null; }
  return null;
}
function setSlotRef(group, idx, val) {
  if (group === 'inv') player.inv[Number(idx)] = val;
  else if (group === 'invCraft') invCraft[Number(idx)] = val;
  else if (group === 'wbCraft') wbCraft[Number(idx)] = val;
  else if (group === 'chest' && activeChestKey) getChest(activeChestKey)[Number(idx)] = val;
  else if (group === 'equip') player.equip[idx] = val ? val.id : null;
}

function refreshActiveModal() {
  renderHotbar(); updateHandVisual();
  if (modalOpen === 'inventory-modal') openInventory(false);
  else if (modalOpen === 'workbench-modal') openWorkbench(false);
  else if (modalOpen === 'chest-modal' && activeChestKey) openChest(activeChestKey, false);
}

function handleSlotInteract(group, idx, button, shiftKey, altKey) {
  // Crafting output pull
  if (group === 'invOut' || group === 'wbOut') {
    const arr = group === 'invOut' ? invCraft : wbCraft;
    const r = matchRecipe(arr); if (!r) return;
    if (cursorStack && cursorStack.id !== r.out) return;
    const takeOne = () => {
      for (let i = 0; i < arr.length; i++) if (arr[i]) { arr[i].qty--; if (arr[i].qty <= 0) arr[i] = null; }
      if (ITEMS[r.out]?.isBundle) {
        addItem(r.out, 1, { contents: [], sel: 0 });
      } else if (cursorStack) cursorStack.qty += r.qty;
      else cursorStack = { id: r.out, qty: r.qty };
      AudioSys.pickup();
    };
    if (shiftKey) {
      let safety = 0;
      while (matchRecipe(arr) === r && safety++ < 32) {
        for (let i = 0; i < arr.length; i++) if (arr[i]) { arr[i].qty--; if (arr[i].qty <= 0) arr[i] = null; }
        addItem(r.out, r.qty);
      }
    } else takeOne();
    refreshActiveModal(); return;
  }

  const cur = getSlotRef(group, idx);

  // Shift-Click quick move
  if (shiftKey && cur && !cursorStack) {
    if (group === 'inv') {
      const slotType = ITEMS[cur.id]?.slot;
      if (slotType && !player.equip[slotType]) { player.equip[slotType] = cur.id; setSlotRef(group, idx, null); }
      else if (modalOpen === 'chest-modal' && activeChestKey) {
        const ch = getChest(activeChestKey);
        const empty = ch.findIndex(x => !x);
        if (empty >= 0) { ch[empty] = cur; setSlotRef(group, idx, null); }
      } else {
        const ni = Number(idx);
        const targetStart = ni < 10 ? 10 : 0, targetEnd = ni < 10 ? 30 : 10;
        for (let t = targetStart; t < targetEnd; t++) if (!player.inv[t]) { player.inv[t] = cur; setSlotRef(group, idx, null); break; }
      }
      AudioSys.swap(); refreshActiveModal(); return;
    } else if (group === 'chest' || group === 'equip') {
      if (addItem(cur.id, cur.qty, cur.meta)) { setSlotRef(group, idx, null); AudioSys.swap(); refreshActiveModal(); }
      return;
    }
  }

  // Alt-Click dumps a bundle into free inventory slots
  if (altKey && isBundle(cur) && !cursorStack) {
    ensureBundleMeta(cur);
    while (cur.meta.contents.length) {
      const top = cur.meta.contents[0];
      if (addItem(top.id, top.qty, top.meta)) cur.meta.contents.shift(); else break;
    }
    AudioSys.bundleRustle(); refreshActiveModal(); return;
  }

  // Equip slot filter
  if (group === 'equip' && cursorStack && ITEMS[cursorStack.id]?.slot !== idx) {
    showToast(`Only ${idx} items fit here!`); return;
  }

  // BUNDLE: Scoop cursor into Bundle slot (Left or Right click)
  if (cursorStack && isBundle(cur) && !isBundle(cursorStack)) {
    const moved = insertIntoBundle(cur, cursorStack);
    if (moved > 0) { cursorStack.qty -= moved; if (cursorStack.qty <= 0) cursorStack = null; refreshActiveModal(); return; }
    showToast('Bundle is full!'); return;
  }
  // BUNDLE: Holding Bundle, Right-Click onto item slot to vacuum it inside
  if (button === 2 && isBundle(cursorStack) && cur && !isBundle(cur)) {
    const moved = insertIntoBundle(cursorStack, cur);
    if (moved > 0) { cur.qty -= moved; if (cur.qty <= 0) setSlotRef(group, idx, null); refreshActiveModal(); return; }
  }
  // BUNDLE: Empty cursor Right-Click on Bundle pops selected item out
  if (button === 2 && !cursorStack && isBundle(cur)) {
    const popped = popFromBundle(cur);
    if (popped) { cursorStack = popped; refreshActiveModal(); return; }
  }

  // Standard Click / Right-Click stack split / swap / merge
  if (button === 2) {
    if (!cursorStack && cur) {
      const half = Math.ceil(cur.qty / 2);
      cursorStack = { id: cur.id, qty: half, meta: cur.meta ? JSON.parse(JSON.stringify(cur.meta)) : undefined };
      cur.qty -= half; if (cur.qty <= 0) setSlotRef(group, idx, null);
    } else if (cursorStack) {
      if (!cur) {
        setSlotRef(group, idx, { id: cursorStack.id, qty: 1, meta: cursorStack.meta ? JSON.parse(JSON.stringify(cursorStack.meta)) : undefined });
        cursorStack.qty--; if (cursorStack.qty <= 0) cursorStack = null;
      } else if (cur.id === cursorStack.id && !ITEMS[cur.id]?.nonStackable && !cur.meta && !cursorStack.meta) {
        cur.qty++; cursorStack.qty--; if (cursorStack.qty <= 0) cursorStack = null;
      }
    }
    refreshActiveModal(); return;
  }

  // Left click swap or merge
  if (cursorStack && cur && cur.id === cursorStack.id && !ITEMS[cur.id]?.nonStackable && !cur.meta && !cursorStack.meta) {
    cur.qty += cursorStack.qty; cursorStack = null;
  } else {
    setSlotRef(group, idx, cursorStack);
    cursorStack = cur;
  }
  refreshActiveModal();
}

// Global custom pointer state machine
const SLOT_SEL = '[data-slot-group][data-slot-index]';
function slotFromPoint(x, y, snap = 0) {
  const top = document.elementFromPoint(x, y); // topmost only: the HUD hotbar hides behind the modal
  const sl = top?.closest?.(SLOT_SEL); if (sl) return sl;
  if (!snap || !modalOpen) return null;
  // Forgiving drop: snap to the nearest real slot within `snap` px so a 1px gap never loses an item
  const modal = document.getElementById(modalOpen); if (!modal) return null;
  let best = null, bestD = snap;
  for (const sl of modal.querySelectorAll(SLOT_SEL)) {
    const g = sl.dataset.slotGroup; if (g === 'invOut' || g === 'wbOut') continue;
    const r = sl.getBoundingClientRect(); if (!r.width) continue;
    const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d < bestD) { bestD = d; best = sl; }
  }
  return best;
}
function pointOverPanel(x, y) {
  return !!document.elementFromPoint(x, y)?.closest?.('.modal-panel');
}
// Put whatever is on the cursor back where the drag started (or anywhere it fits)
function returnCursorToOrigin(ds) {
  if (!cursorStack) return;
  const ok = ds.fromGroup !== 'equip' || ITEMS[cursorStack.id]?.slot === ds.fromIdx;
  const here = ok ? getSlotRef(ds.fromGroup, ds.fromIdx) : null;
  if (ok && !here) { setSlotRef(ds.fromGroup, ds.fromIdx, cursorStack); cursorStack = null; }
  else if (ok && here.id === cursorStack.id && !ITEMS[here.id]?.nonStackable && !here.meta && !cursorStack.meta) { here.qty += cursorStack.qty; cursorStack = null; }
  else if (addItem(cursorStack.id, cursorStack.qty, cursorStack.meta)) cursorStack = null;
}
function endDrag(e, cancel = false) {
  const ds = dragState; if (!ds) return;
  dragState = null;
  if (!ds.active) {
    // Quick click (never moved far enough to count as a drag)
    if (!cancel) handleSlotInteract(ds.fromGroup, ds.fromIdx, 0, e.shiftKey, e.altKey);
    updateDragCursor(e.clientX, e.clientY); return;
  }
  const target = cancel ? null : slotFromPoint(e.clientX, e.clientY, 28);
  if (target) {
    handleSlotInteract(target.dataset.slotGroup, target.dataset.slotIndex, 0, false, false);
    // Dropping onto an occupied slot swaps: the displaced item goes back to where the drag began
    if (cursorStack) returnCursorToOrigin(ds);
  } else if (cursorStack) {
    const overBackdrop = !cancel && e.clientX >= 0 && !pointOverPanel(e.clientX, e.clientY);
    if (overBackdrop) {
      // Released outside the panel -> toss into the 3D world
      const d = getLookDir();
      spawnDrop(cursorStack.id, cursorStack.qty, player.pos.x + d.x * 1.2, player.pos.y - 0.2, player.pos.z + d.z * 1.2, cursorStack.meta);
      cursorStack = null;
    } else returnCursorToOrigin(ds);
  }
  refreshActiveModal();
  updateDragCursor(e.clientX, e.clientY);
}

window.addEventListener('pointerdown', e => {
  if (!modalOpen) return;
  // A pointer lock freezes the cursor position, which makes slots impossible to hit: never allow it here
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch (_) {} }
  const slotEl = e.target.closest?.(SLOT_SEL);
  if (!slotEl) return;
  e.preventDefault();
  const g = slotEl.dataset.slotGroup, idx = slotEl.dataset.slotIndex;
  if (e.button === 0 || e.button === 2) {
    if (!cursorStack && e.button === 0 && !e.shiftKey && !e.altKey) {
      const existing = getSlotRef(g, idx);
      if (existing && g !== 'invOut' && g !== 'wbOut') {
        dragState = { fromGroup: g, fromIdx: idx, startX: e.clientX, startY: e.clientY, active: false };
        return;
      }
    }
    handleSlotInteract(g, idx, e.button, e.shiftKey, e.altKey);
    updateDragCursor(e.clientX, e.clientY);
  }
});

window.addEventListener('pointermove', e => {
  if (modalOpen) {
    updateDragCursor(e.clientX, e.clientY);
    if (dragState && !(e.buttons & 1)) { endDrag(e); return; } // button was released where we couldn't see it
    if (dragState && !dragState.active && Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) > 4) {
      dragState.active = true;
      cursorStack = getSlotRef(dragState.fromGroup, dragState.fromIdx);
      setSlotRef(dragState.fromGroup, dragState.fromIdx, null);
      refreshActiveModal();
      updateDragCursor(e.clientX, e.clientY);
    }
    // Track hovered slot for tooltip & bundle wheel-cycling
    const el = slotFromPoint(e.clientX, e.clientY);
    hoveredSlot = el ? { group: el.dataset.slotGroup, idx: el.dataset.slotIndex, el } : null;
    if (hoveredSlot) showSlotTooltip(hoveredSlot.group, hoveredSlot.idx, e);
    else document.getElementById('tooltip').style.display = 'none';
  } else if (gameState === 'playing') {
    if (document.pointerLockElement === canvas) {
      const dx = Math.max(-120, Math.min(120, e.movementX || 0));
      const dy = Math.max(-120, Math.min(120, e.movementY || 0));
      player.yaw -= dx * 0.0024;
      player.pitch = Math.max(-Math.PI/2 + 0.03, Math.min(Math.PI/2 - 0.03, player.pitch - dy * 0.0024));
    } else if (draggingLook) {
      const dx = Math.max(-120, Math.min(120, e.clientX - lastDragX));
      const dy = Math.max(-120, Math.min(120, e.clientY - lastDragY));
      lastDragX = e.clientX; lastDragY = e.clientY;
      player.yaw -= dx * 0.004;
      player.pitch = Math.max(-Math.PI/2 + 0.03, Math.min(Math.PI/2 - 0.03, player.pitch - dy * 0.004));
    }
  }
});

window.addEventListener('pointerup', e => {
  draggingLook = false;
  if (e.button === 0) { mouseDownLeft = false; miningProg = 0; miningKey = null; crackMesh.visible = false; }
  endDrag(e);
});
window.addEventListener('pointercancel', e => { draggingLook = false; mouseDownLeft = false; endDrag(e, true); });
window.addEventListener('blur', () => { draggingLook = false; mouseDownLeft = false; if (dragState) endDrag({ clientX: -1, clientY: -1 }, true); });

function showSlotTooltip(group, idx, e) {
  const tt = document.getElementById('tooltip');
  const bBox = document.getElementById('tt-bundle');
  if (group === 'equip' && !getSlotRef(group, idx)) {
    const tips = { armor: 'Armors grant defense', artifact: 'Artifacts grant toggleable abilities when pressing G', talisman: 'Talismans grant special passive effects' };
    document.getElementById('tt-title').textContent = idx[0].toUpperCase() + idx.slice(1) + ' Slot';
    document.getElementById('tt-title').style.color = '#fff';
    document.getElementById('tt-rarity').textContent = '';
    document.getElementById('tt-desc').textContent = tips[idx] || '';
    bBox.style.display = 'none'; tt.style.display = 'block';
  } else {
    const s = getSlotRef(group, idx); if (!s || !ITEMS[s.id]) { tt.style.display = 'none'; return; }
    const it = ITEMS[s.id];
    document.getElementById('tt-title').textContent = it.name;
    document.getElementById('tt-title').style.color = RARITY_COLOR[it.rarity] || '#fff';
    document.getElementById('tt-rarity').textContent = it.rarity;
    document.getElementById('tt-rarity').style.color = RARITY_COLOR[it.rarity] || '#fff';
    document.getElementById('tt-desc').textContent = it.desc || '';
    if (isBundle(s)) {
      ensureBundleMeta(s);
      const used = bundleUsed(s), cap = bundleCap(s);
      const pct = Math.min(100, (used / cap) * 100);
      let grid = '<div class="tt-bgrid">';
      s.meta.contents.forEach((c, ci) => {
        grid += `<div class="tt-bcell ${ci === (s.meta.sel||0) ? 'sel' : ''}"><img src="${stackSprite(c)}"/><span>${c.qty}</span></div>`;
      });
      grid += '</div>';
      bBox.innerHTML = `<div style="font-size:13px;font-weight:700;margin-bottom:3px;">${used} / ${cap} capacity</div>`
        + `<div class="tt-bbar"><div style="width:${pct}%"></div></div>` + grid
        + `<div style="font-size:12px;color:#cbd5e1;">Drag/Click: store | R-Click: pull | Wheel: select</div>`;
      bBox.style.display = 'block';
    } else bBox.style.display = 'none';
    tt.style.display = 'block';
  }
  tt.style.left = Math.min(window.innerWidth - 320, e.clientX + 16) + 'px';
  tt.style.top = Math.min(window.innerHeight - 190, e.clientY + 14) + 'px';
}

function openModal(id) {
  closeAllModals(false);
  modalOpen = id;
  document.getElementById(id).style.display = 'flex';
  try { if (document.pointerLockElement) document.exitPointerLock(); } catch (_) {}
}
function closeAllModals(relock = false) {
  modalOpen = null; hoveredSlot = null; dragState = null;
  document.getElementById('tooltip').style.display = 'none';
  for (const id of ['inventory-modal','workbench-modal','pot-modal','chest-modal','sign-modal','world-modal']) {
    document.getElementById(id).style.display = 'none';
  }
  if (cursorStack) {
    if (!addItem(cursorStack.id, cursorStack.qty, cursorStack.meta)) {
      const d = getLookDir(); spawnDrop(cursorStack.id, cursorStack.qty, player.pos.x + d.x, player.pos.y, player.pos.z + d.z, cursorStack.meta);
    }
    cursorStack = null; updateDragCursor(0, 0);
  }
  camera.up.set(0, 1, 0); camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  if (relock && gameState === 'playing') safeRequestPointerLock();
}

function matchRecipe(arr) {
  const counts = {};
  for (const s of arr) if (s) counts[s.id] = (counts[s.id] || 0) + 1;
  const keys = Object.keys(counts); if (!keys.length) return null;
  for (const r of RECIPES) {
    const rk = Object.keys(r.ing);
    if (rk.length === keys.length && rk.every(k => counts[k] === r.ing[k])) return r;
  }
  return null;
}
function renderSlotList(cid, group, start, end, arr) {
  const el = document.getElementById(cid); el.innerHTML = '';
  for (let i = start; i < end; i++) {
    const d = document.createElement('div'); d.className = 'slot';
    d.dataset.slotGroup = group; d.dataset.slotIndex = String(i);
    d.innerHTML = makeSlotContent(arr[i]);
    el.appendChild(d);
  }
}
function populateRecipeBook(elId, gridArr) {
  const rb = document.getElementById(elId); rb.innerHTML = '';
  for (const r of RECIPES) {
    const can = Object.entries(r.ing).every(([k, v]) => countItem(k) >= v);
    const row = document.createElement('div'); row.className = 'recipe-item'; row.style.opacity = can ? '1' : '0.48';
    row.innerHTML = `<img src="${ITEM_SPRITES[r.out] || ''}"/><span>${ITEMS[r.out]?.name || r.out}</span>`;
    row.onclick = () => {
      if (!can) return;
      const need = Object.values(r.ing).reduce((a,b)=>a+b, 0);
      if (need > gridArr.length) { showToast('Use a Workbench for this recipe!'); return; }
      for (let i = 0; i < gridArr.length; i++) if (gridArr[i]) { addItem(gridArr[i].id, gridArr[i].qty, gridArr[i].meta); gridArr[i] = null; }
      let idx = 0;
      for (const [k, v] of Object.entries(r.ing)) for (let q = 0; q < v && idx < gridArr.length; q++) { consumeItem(k, 1); gridArr[idx++] = { id: k, qty: 1 }; }
      refreshActiveModal();
    };
    rb.appendChild(row);
  }
}
function drawPlayerPreview() {
  const pc = document.getElementById('player-preview-canvas'), ctx = pc.getContext('2d');
  ctx.clearRect(0, 0, pc.width, pc.height);
  ctx.fillStyle = '#f1c27d'; ctx.fillRect(46, 20, 36, 36);
  ctx.fillStyle = '#111'; ctx.fillRect(54, 34, 6, 6); ctx.fillRect(68, 34, 6, 6);
  ctx.fillStyle = player.equip.armor ? '#ff8811' : '#38bdf8'; ctx.fillRect(42, 58, 44, 52);
  ctx.fillStyle = '#f1c27d'; ctx.fillRect(24, 58, 16, 48); ctx.fillRect(88, 58, 16, 48);
  ctx.fillStyle = '#334155'; ctx.fillRect(44, 112, 18, 44); ctx.fillRect(66, 112, 18, 44);
}
function openInventory(switchModal = true) {
  if (switchModal) openModal('inventory-modal');
  ['armor','artifact','talisman'].forEach(slot => {
    document.getElementById(`slot-${slot}`).innerHTML = player.equip[slot] ? `<img src="${ITEM_SPRITES[player.equip[slot]] || ''}"/>` : '';
  });
  drawPlayerPreview();
  renderSlotList('inv-craft-grid', 'invCraft', 0, 4, invCraft);
  const out = matchRecipe(invCraft);
  document.getElementById('inv-craft-out').innerHTML = out ? makeSlotContent({ id: out.out, qty: out.qty }) : '';
  populateRecipeBook('inv-recipe-book', invCraft);
  renderSlotList('inv-pack-grid', 'inv', 10, 30, player.inv);
  renderSlotList('inv-hotbar-grid', 'inv', 0, 10, player.inv);
}
function openWorkbench(switchModal = true) {
  if (switchModal) openModal('workbench-modal');
  renderSlotList('wb-craft-grid', 'wbCraft', 0, 9, wbCraft);
  const out = matchRecipe(wbCraft);
  document.getElementById('wb-craft-out').innerHTML = out ? makeSlotContent({ id: out.out, qty: out.qty }) : '';
  populateRecipeBook('wb-recipe-book', wbCraft);
  renderSlotList('wb-pack-grid', 'inv', 10, 30, player.inv);
  renderSlotList('wb-hotbar-grid', 'inv', 0, 10, player.inv);
}
function openCookingPot() {
  openModal('pot-modal');
  const box = document.getElementById('pot-recipes'); box.innerHTML = '';
  for (const r of COOKING_RECIPES) {
    const can = Object.entries(r.ing).every(([k, v]) => countItem(k) >= v);
    const b = document.createElement('button'); b.className = 'ui-btn'; b.style.opacity = can ? '1' : '0.48';
    b.textContent = `Cook ${ITEMS[r.out].name}`;
    b.onclick = () => { if (!can) return; for (const [k, v] of Object.entries(r.ing)) consumeItem(k, v); addItem(r.out, 1); AudioSys.pickup(); openCookingPot(); };
    box.appendChild(b);
  }
}
function openChest(key, switchModal = true) {
  activeChestKey = key; if (switchModal) openModal('chest-modal');
  renderSlotList('chest-grid', 'chest', 0, 20, getChest(key));
  renderSlotList('chest-pack-grid', 'inv', 10, 30, player.inv);
  renderSlotList('chest-hotbar-grid', 'inv', 0, 10, player.inv);
}
function openSignEditor(key) {
  activeSignKey = key; document.getElementById('sign-input').value = signTexts.get(key) || '';
  openModal('sign-modal');
}
function openWorldMenu() {
  document.getElementById('wm-code').textContent = currentWorldCode;
  openModal('world-modal');
}

document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => closeAllModals(true));
document.getElementById('toggle-inv-rb').onclick = () => document.getElementById('inv-recipe-book').classList.toggle('open');
document.getElementById('toggle-wb-rb').onclick = () => document.getElementById('wb-recipe-book').classList.toggle('open');
document.getElementById('sign-save-btn').onclick = () => {
  if (activeSignKey) { const [x,y,z] = activeSignKey.split(',').map(Number); updateSignLabel(x, y, z, document.getElementById('sign-input').value); }
  closeAllModals(true);
};
document.getElementById('open-world-menu-btn').onclick = openWorldMenu;
document.getElementById('copy-code-btn').onclick = () => {
  const ta = document.createElement('textarea'); ta.value = currentWorldCode; document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); } catch (_) {} document.body.removeChild(ta); showToast('World Code copied!');
};
document.getElementById('rd-slider').oninput = e => {
  renderRadius = Number(e.target.value); document.getElementById('rd-val').textContent = renderRadius; updateChunkStreaming();
};
document.getElementById('save-world-btn').onclick = saveCurrentWorld;
document.getElementById('fullscreen-lock-btn').onclick = () => {
  try {
    if (document.fullscreenElement) { document.exitFullscreen?.(); showToast('Left fullscreen'); }
    else { lockEscapeKey(); showToast('Fullscreen: Esc now only closes windows'); }
  } catch (_) {}
};
document.getElementById('wm-mute-btn').onclick = e => e.target.textContent = `Audio: ${AudioSys.toggleMute() ? 'OFF' : 'ON'}`;
document.getElementById('wm-respawn-btn').onclick = () => { respawnPlayer(); closeAllModals(true); };
document.getElementById('leave-title-btn').onclick = () => {
  netSend({ t: 'leave', name: player.name });
  saveCurrentWorld();
  closeAllModals(false); gameState = 'menu';
  document.getElementById('hud').style.display = 'none';
  document.getElementById('main-menu').style.display = 'flex';
};
document.querySelectorAll('.modal-backdrop').forEach(el => el.addEventListener('contextmenu', e => e.preventDefault()));

