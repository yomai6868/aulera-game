// =========================================================================
// 11. RAYCASTING, MINING, INTERACTIONS & FISHING
// =========================================================================
function getLookDir() {
  return new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(player.pitch, player.yaw, 0, 'YXZ')).normalize();
}
function raycastBlock(maxDist = 6) {
  const dir = getLookDir(), pos = camera.position.clone(); let prev = null;
  for (let t = 0; t < maxDist; t += 0.08) {
    const p = pos.clone().addScaledVector(dir, t);
    const bx = Math.floor(p.x), by = Math.floor(p.y), bz = Math.floor(p.z);
    const b = getBlock(bx, by, bz);
    if (b !== B.AIR && !BLOCK_META[b]?.liquid) return { x: bx, y: by, z: bz, b, placePos: prev };
    prev = { x: bx, y: by, z: bz };
  }
  return null;
}
function raycastMob(maxDist = 4.5) {
  const dir = getLookDir(), origin = camera.position; let best = null, bestD = maxDist;
  for (const m of mobs) {
    const to = m.pos.clone().add(new THREE.Vector3(0, 0.7, 0)).sub(origin);
    const d = to.length();
    if (d < bestD && to.normalize().dot(dir) > 0.85) { best = m; bestD = d; }
  }
  return best;
}

function doLeftClickAction() {
  player.swingTime = 0.22;
  const hm = raycastMob(4.2);
  if (hm) { const held = player.inv[player.hotbarIdx]; damageMob(hm, (held && ITEMS[held.id]?.damage) || 1); return; }
  for (const ball of balls) {
    if (ball.pos.distanceTo(player.pos) < 3.5) {
      ball.vel.addScaledVector(getLookDir(), 12).add(new THREE.Vector3(0, 3.5, 0)); AudioSys.bounce(11); return;
    }
  }
}

function doRightClickAction() {
  const held = player.inv[player.hotbarIdx];
  // Pop top item from Bundle in-world
  if (isBundle(held)) {
    const popped = popFromBundle(held);
    if (popped) {
      if (!addItem(popped.id, popped.qty, popped.meta)) {
        const d = getLookDir(); spawnDrop(popped.id, popped.qty, player.pos.x + d.x, player.pos.y, player.pos.z + d.z, popped.meta);
      }
      showToast(`Pulled ${ITEMS[popped.id]?.name || popped.id}`);
      renderHotbar(); updateHandVisual();
    } else showToast('Bundle is empty!');
    return;
  }
  if (held && held.id === 'fishing_rod') {
    if (bobber) {
      scene.remove(bobber.mesh); bobber = null;
      const loot = ['raw_glowfish', 'raw_glowfish', 'raw_snapper', 'sunfin'][Math.floor(Math.random()*4)];
      addItem(loot, 1); AudioSys.pickup(); showToast(`Caught ${ITEMS[loot].name}!`);
    } else {
      const d = getLookDir();
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      m.position.copy(camera.position).addScaledVector(d, 4.5); m.position.y = SEA_LEVEL + 0.1;
      scene.add(m); bobber = { mesh: m }; AudioSys.step('water'); showToast('Bobber cast! Right-click to reel!');
    }
    return;
  }
  const hm = raycastMob(5.0);
  if (hm) {
    if (held && held.id === 'black_ice_crystal') {
      const bx = Math.floor(hm.pos.x), by = Math.floor(hm.pos.y), bz = Math.floor(hm.pos.z);
      setWorldBlock(bx, by, bz, B.FROZEN_STATUE, true);
      placeFrozenStatue(bx, by, bz, hm.type, hm.yaw);
      scene.remove(hm.mesh); mobs.splice(mobs.indexOf(hm), 1);
      consumeItem('black_ice_crystal', 1); showToast(`Froze ${hm.name} into a bare statue!`); return;
    }
    if (hm.type === 'juhaloo') {
      if (held && held.id === 'auleric_saddle' && !hm.saddled) { hm.saddled = true; consumeItem('auleric_saddle', 1); showToast('Juhaloo saddled!'); return; }
      if (hm.saddled) { player.ridingMobId = hm.id; showToast('Riding Juhaloo! Press Space to glide!'); return; }
    }
    if (hm.type === 'baah' || hm.type === 'unicorn') { addItem('cream', 1); showToast('Gathered Alien Cream!'); return; }
  }
  if (held && held.id === 'amethyst_wand') {
    const d = getLookDir();
    const proj = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshBasicMaterial({ color: 0xe879f9 }));
    proj.position.copy(camera.position).addScaledVector(d, 0.8); scene.add(proj);
    projectiles.push({ mesh: proj, pos: proj.position.clone(), vel: d.multiplyScalar(22), life: 2.5 });
    AudioSys.tone(920, 0.16, 'sine', 0.18, 380); return;
  }
  if (held && held.id === 'bouncy_ball') {
    const d = getLookDir();
    spawnBall(camera.position.clone().addScaledVector(d, 0.9), d.multiplyScalar(14).add(new THREE.Vector3(0, 4.5, 0)));
    consumeItem('bouncy_ball', 1); AudioSys.bounce(10); return;
  }
  if (held && held.id === 'boat') {
    const hit = raycastBlock(6);
    spawnBoat(hit ? new THREE.Vector3(hit.x+0.5, hit.y+1.1, hit.z+0.5) : player.pos.clone().addScaledVector(getLookDir(), 2.5));
    consumeItem('boat', 1); AudioSys.placeSound(); return;
  }
  if (held && ITEMS[held.id]?.heal) {
    player.hp = Math.min(player.maxHp, player.hp + ITEMS[held.id].heal); renderHearts();
    if (ITEMS[held.id].speed) player.speedTimer = ITEMS[held.id].speed;
    if (ITEMS[held.id].hallucinate) {
      hallucinationTimer = 22; document.getElementById('hallucination-overlay').style.display = 'block';
      showToast('Everything feels wavy...');
    }
    consumeItem(held.id, 1); AudioSys.pickup(); return;
  }
  const hit = raycastBlock(6); if (!hit) return;
  if (hit.b === B.WORKBENCH) { openWorkbench(); return; }
  if (hit.b === B.COOKING_POT) { openCookingPot(); return; }
  if (hit.b === B.CHEST) { openChest(`${hit.x},${hit.y},${hit.z}`); return; }
  if (hit.b === B.SIGN) { openSignEditor(`${hit.x},${hit.y},${hit.z}`); return; }
  if (hit.b === B.BULLAFOOBLE) { player.sittingAt = new THREE.Vector3(hit.x+0.5, hit.y+1.55, hit.z+0.5); showToast('Sitting — Press Space to stand'); return; }
  if (hit.b === B.AULERIC_BED) { player.bedPos = new THREE.Vector3(hit.x+0.5, hit.y+1.05+1.62, hit.z+0.5); showToast('Respawn point set!'); return; }
  if (held && ITEMS[held.id]?.block && hit.placePos) {
    const { x, y, z } = hit.placePos;
    setWorldBlock(x, y, z, ITEMS[held.id].block, true);
    consumeItem(held.id, 1); AudioSys.placeSound();
    if (ITEMS[held.id].block === B.SIGN) openSignEditor(`${x},${y},${z}`);
  }
}

function triggerArtifact() {
  if (player.artCd > 0) return;
  if (player.equip.artifact === 'philosophy_necklace') {
    const d = getLookDir(); d.y = 0.15; d.normalize();
    player.vel.addScaledVector(d, 18); player.artCd = 2.0; AudioSys.noise(0.2, 1100, 0.8, 0.25); showToast('Dash!');
  } else showToast('Equip an Artifact to use [G]');
}

