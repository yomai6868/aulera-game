// =========================================================================
// 14. INIT & MAIN LOOP
// =========================================================================
for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) loadChunk(dx, dz);
populateMobs();

let lastTime = performance.now(), streamTick = 0;
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000); lastTime = now;

  // Day/Night cycle
  cycleTime = (cycleTime + dt) % DAY_LENGTH;
  const angle = (cycleTime / DAY_LENGTH) * Math.PI * 2;
  const sunY = Math.sin(angle);
  nightFactor = Math.max(0, Math.min(1, (-sunY + 0.15) * 1.4));
  const skyCol = new THREE.Color(0xc91e3a).lerp(new THREE.Color(0x0b2919), nightFactor);
  scene.background = skyCol; scene.fog.color.copy(skyCol);
  cloudMat.color.setHex(nightFactor > 0.5 ? 0x1e2e26 : 0xffd1e6);
  cloudDrift += dt * 1.3;
  for (const cm of cloudGroup.children) {
    cm.position.x = player.pos.x + wrapRange(cm.userData.bx + cloudDrift - player.pos.x, 170);
    cm.position.z = player.pos.z + wrapRange(cm.userData.bz - player.pos.z, 170);
  }
  stars.position.copy(player.pos);
  sunLight.target.position.copy(player.pos); sunLight.target.updateMatrixWorld();
  moonLight.target.position.copy(player.pos); moonLight.target.updateMatrixWorld();
  sunMesh.position.set(player.pos.x + Math.cos(angle) * 90, sunY * 72 + 22, player.pos.z - 28);
  sunLight.position.copy(sunMesh.position); sunLight.intensity = Math.max(0, 1.85 * (1 - nightFactor));
  moonMesh.position.set(player.pos.x - Math.cos(angle) * 90, -sunY * 72 + 22, player.pos.z + 28);
  moonLight.position.copy(moonMesh.position); moonLight.intensity = 1.0 * nightFactor;
  stars.rotation.y += dt * 0.01; stars.material.opacity = 0.72 + Math.sin(now * 0.005) * 0.25;
  for (const w of windStreaks) {
    w.visible = nightFactor < 0.5; w.position.x += dt * 11;
    w.position.x = player.pos.x + wrapRange(w.position.x - player.pos.x, 76);
    w.position.z = player.pos.z + wrapRange(w.position.z - player.pos.z, 76);
  }

  if (hallucinationTimer > 0) {
    hallucinationTimer -= dt;
    if (hallucinationTimer <= 0) document.getElementById('hallucination-overlay').style.display = 'none';
  }

  if (gameState !== 'playing') {
    const pAng = now * 0.00018;
    camera.up.set(0, 1, 0);
    camera.position.set(Math.cos(pAng) * 34, 34, Math.sin(pAng) * 34);
    camera.lookAt(0, 18, 0);
    renderer.render(scene, camera); return;
  }

  // Dynamic chunk streaming
  streamTick -= dt;
  if (streamTick <= 0) { streamTick = 0.15; updateChunkStreaming(); }

  // World Barrier glow when within 28 blocks of the world edge
  const edgeDist = Math.min(WORLD_MAX - Math.abs(player.pos.x), WORLD_MAX - Math.abs(player.pos.z));
  barrierMat.opacity = edgeDist < 28 ? Math.max(0, (1 - edgeDist / 28) * 0.35) : 0;

  document.getElementById('time-label').textContent = nightFactor > 0.5 ? 'Night' : 'Day';
  if (player.artCd > 0) player.artCd -= dt;
  if (player.speedTimer > 0) player.speedTimer -= dt;

  if (!modalOpen && chatInput.style.display !== 'block') {
    player.crouching = !!keys['ShiftLeft'] || !!keys['ShiftRight'];
    const eyeH = player.crouching ? 1.25 : 1.62;
    const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
    const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    const mv = new THREE.Vector3();
    if (keys['KeyW']) mv.add(fwd); if (keys['KeyS']) mv.sub(fwd);
    if (keys['KeyD']) mv.add(right); if (keys['KeyA']) mv.sub(right);
    const moving = mv.lengthSq() > 0; if (moving) mv.normalize();
    const spd = player.crouching ? 2.6 : (player.ridingMobId ? 6.2 : (player.speedTimer > 0 ? 8.2 : 5.8));

    if (player.sittingAt) { player.pos.copy(player.sittingAt); player.vel.set(0, 0, 0); }
    else {
      let feetY = player.pos.y - eyeH;
      if (boxCollides(player.pos.x, feetY, player.pos.z)) feetY = getSurfaceY(player.pos.x, player.pos.z) + 1.1;
      player.vel.x = mv.x * spd; player.vel.z = mv.z * spd;
      if (player.onGround) player.coyoteTimer = COYOTE_TIME; else player.coyoteTimer = Math.max(0, player.coyoteTimer - dt);
      if (player.jumpBuffer > 0) player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
      if (player.jumpBuffer > 0 && player.coyoteTimer > 0) { player.vel.y = JUMP_VELOCITY; player.onGround = false; player.coyoteTimer = 0; player.jumpBuffer = 0; }
      const grav = player.ridingMobId && player.vel.y < 0 ? 6.2 : GRAVITY * (player.vel.y < 0 ? FALL_MULT : 1.0);
      player.vel.y -= grav * dt;

      const nx = Math.max(WORLD_MIN + 0.6, Math.min(WORLD_MAX - 0.6, player.pos.x + player.vel.x * dt));
      if (!boxCollides(nx, feetY, player.pos.z) && !(player.crouching && player.onGround && !isSolid(nx, feetY - 0.25, player.pos.z))) player.pos.x = nx;
      const nz = Math.max(WORLD_MIN + 0.6, Math.min(WORLD_MAX - 0.6, player.pos.z + player.vel.z * dt));
      if (!boxCollides(player.pos.x, feetY, nz) && !(player.crouching && player.onGround && !isSolid(player.pos.x, feetY - 0.25, nz))) player.pos.z = nz;
      const ny = feetY + player.vel.y * dt;
      if (boxCollides(player.pos.x, ny, player.pos.z)) { if (player.vel.y < 0) player.onGround = true; player.vel.y = 0; }
      else { feetY = ny; player.onGround = false; }
      player.pos.y = feetY + eyeH;

      if (getBlock(player.pos.x, feetY + 0.1, player.pos.z) === B.TAR && Math.random() < dt * 1.4) { damagePlayer(2); showToast('Ouch! Tar hurts!'); }
      if (moving && player.onGround) {
        player.walkPhase += dt * (player.crouching ? 5 : 10);
        player.stepTimer -= dt;
        if (player.stepTimer <= 0) {
          const u = getBlock(player.pos.x, feetY - 0.15, player.pos.z);
          AudioSys.step(u === B.ASTRITE ? 'stone' : (u === B.AULERIC_SNOW ? 'snow' : (u === B.WATER ? 'water' : 'grass')));
          player.stepTimer = player.crouching ? 0.44 : 0.3;
        }
      }
    }

    // Mining & 10-stage crack overlay
    const hit = raycastBlock(6);
    if (hit && hit.b !== B.AIR && !BLOCK_META[hit.b]?.unbreakable) {
      selectBox.visible = true; selectBox.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
      if (mouseDownLeft) {
        const k = `${hit.x},${hit.y},${hit.z}`;
        const meta = BLOCK_META[hit.b] || {};
        const held = player.inv[player.hotbarIdx];
        const toolInfo = held ? ITEMS[held.id] : null;
        const speed = (toolInfo && toolInfo.tool === meta.tool) ? (toolInfo.power || 3.5) : 1.0;
        if (miningKey !== k) { miningKey = k; miningProg = 0; }
        miningProg += (dt * speed) / (meta.time || 1.0);
        crackMesh.visible = true; crackMesh.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
        crackMesh.material.map = CRACK_TEX[Math.min(9, Math.floor(miningProg * 10))];
        if (miningProg >= 1.0) {
          if (meta.reqPick && (!toolInfo || toolInfo.tool !== 'pickaxe')) { AudioSys.clang(); showToast('Needs Pickaxe!'); }
          else {
            if (hit.b === B.AMETHYST) spawnDrop(Math.random() < 0.1 ? 'amethyst_dust' : 'amethyst_block', 1, hit.x+0.5, hit.y+0.5, hit.z+0.5);
            else if (meta.item) spawnDrop(meta.item, meta.dropQty ? meta.dropQty[0] + Math.floor(Math.random() * 2) : 1, hit.x+0.5, hit.y+0.5, hit.z+0.5);
            AudioSys.breakSound();
          }
          setWorldBlock(hit.x, hit.y, hit.z, B.AIR, true);
          crackMesh.visible = false; miningProg = 0; miningKey = null;
        }
      } else crackMesh.visible = false;
    } else { selectBox.visible = false; crackMesh.visible = false; }
  }

  // Strictly level camera
  const bob = Math.sin(player.walkPhase) * 0.045;
  avatar.position.set(player.pos.x, player.pos.y - 1.62, player.pos.z);
  avatar.rotation.y = player.yaw; avatar.visible = player.viewMode !== 0; handGroup.visible = player.viewMode === 0;
  camera.up.set(0, 1, 0);
  if (player.viewMode === 0) {
    camera.position.set(player.pos.x, player.pos.y + bob, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  } else {
    const dist = player.viewMode === 1 ? 4.4 : -4.4;
    camera.position.set(player.pos.x + Math.sin(player.yaw) * dist, player.pos.y + 1.0, player.pos.z + Math.cos(player.yaw) * dist);
    camera.lookAt(player.pos.x, player.pos.y - 0.1, player.pos.z);
  }
  if (player.swingTime > 0) player.swingTime = Math.max(0, player.swingTime - dt);
  if (player.swapDip > 0) player.swapDip = Math.max(0, player.swapDip - dt * 4.5);
  handGroup.rotation.x = -Math.sin(player.swingTime * 14) * 0.65;
  handGroup.position.y = -player.swapDip * 0.18 + bob * 0.4;
  document.getElementById('biome-name').textContent = BIOME_NAMES[getBiome(player.pos.x, player.pos.z)] || 'Auleric Plane';

  // Drops
  for (let i = drops.length - 1; i >= 0; i--) {
    const dr = drops[i]; dr.delay -= dt;
    dr.vel.y -= GRAVITY * 0.65 * dt; dr.pos.addScaledVector(dr.vel, dt);
    if (isSolid(dr.pos.x, dr.pos.y - 0.22, dr.pos.z)) {
      dr.pos.y = Math.floor(dr.pos.y - 0.22) + 1.22;
      dr.vel.y = Math.abs(dr.vel.y) > 1.2 ? Math.abs(dr.vel.y) * 0.3 : 0; dr.vel.x *= 0.85; dr.vel.z *= 0.85;
    }
    dr.mesh.position.copy(dr.pos); if (dr.mesh.isMesh) dr.mesh.rotation.y += dt * 1.8;
    if (dr.delay <= 0 && dr.pos.distanceTo(player.pos) < 1.65) {
      if (addItem(dr.id, dr.qty, dr.meta)) { AudioSys.pickup(); scene.remove(dr.mesh); drops.splice(i, 1); }
    }
  }

  // Bouncy Balls
  for (const ball of balls) {
    ball.vel.y -= GRAVITY * 0.72 * dt; ball.pos.addScaledVector(ball.vel, dt);
    if (isSolid(ball.pos.x, ball.pos.y - 0.28, ball.pos.z)) {
      ball.pos.y = Math.floor(ball.pos.y - 0.28) + 1.28;
      if (Math.abs(ball.vel.y) > 1.2) AudioSys.bounce(Math.abs(ball.vel.y));
      ball.vel.y = Math.abs(ball.vel.y) * 0.78; ball.vel.x *= 0.94; ball.vel.z *= 0.94;
    }
    if (ball.pos.distanceTo(player.pos) < 1.35) {
      const kick = ball.pos.clone().sub(player.pos); kick.y = 0.45; kick.normalize();
      ball.vel.addScaledVector(kick, 9.5); AudioSys.bounce(9);
    }
    ball.mesh.position.copy(ball.pos);
  }

  // Projectiles
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const pr = projectiles[i]; pr.life -= dt; pr.pos.addScaledVector(pr.vel, dt); pr.mesh.position.copy(pr.pos);
    const hm = mobs.find(m => m.pos.distanceTo(pr.pos) < 1.2);
    if (hm) { damageMob(hm, 2); pr.life = 0; }
    if (pr.life <= 0) { scene.remove(pr.mesh); projectiles.splice(i, 1); }
  }

  updateMobSpawns(dt);

  // Mob & Fish AI
  const hasSigil = player.equip.talisman === 'philosophy_sigil';
  for (let i = mobs.length - 1; i >= 0; i--) {
    const m = mobs[i];
    if (m.hurtTimer > 0) {
      m.hurtTimer -= dt;
      if (m.hurtTimer <= 0) m.mesh.traverse(o => { if (o.isMesh && o.userData.origCol && o.material.color) o.material.color.copy(o.userData.origCol); });
    }
    if (m.woolTimer > 0) {
      m.woolTimer -= dt;
      if (m.woolTimer <= 0 && m.type === 'baah') { m.wool = true; const w = m.mesh.getObjectByName('wool'); if (w) w.scale.set(1,1,1); }
    }
    m.animPhase += dt * (m.panicTimer > 0 ? 11 : 6);
    const dist = m.pos.distanceTo(player.pos);
    m.soundTimer -= dt;
    if (m.soundTimer <= 0 && dist < 32) { AudioSys.mobVoice(m.type, dist); m.soundTimer = 4 + Math.random() * 5; }

    if (player.ridingMobId === m.id) { m.pos.set(player.pos.x, player.pos.y - 2.3, player.pos.z); m.yaw = player.yaw; }
    else if (m.aquatic || !m.hostile) {
      if (!m.wanderDir || Math.random() < dt * 0.45) { const a = Math.random() * Math.PI * 2; m.wanderDir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); }
      const s = m.panicTimer > 0 ? 4.4 : m.speed; if (m.panicTimer > 0) m.panicTimer -= dt;
      m.pos.x = Math.max(WORLD_MIN + 2, Math.min(WORLD_MAX - 2, m.pos.x + m.wanderDir.x * s * dt));
      m.pos.z = Math.max(WORLD_MIN + 2, Math.min(WORLD_MAX - 2, m.pos.z + m.wanderDir.z * s * dt));
      m.yaw = Math.atan2(m.wanderDir.x, m.wanderDir.z);
      if (m.aquatic) { m.pos.y = SEA_LEVEL - 2.0 + Math.sin(m.animPhase * 0.6) * 0.45; const tail = m.mesh.getObjectByName('tail'); if (tail) tail.rotation.y = Math.sin(m.animPhase * 2) * 0.5; }
    } else if (dist < 15) {
      const toP = new THREE.Vector3(player.pos.x - m.pos.x, m.type==='jinn'||m.type==='pterodactyl' ? player.pos.y - m.pos.y : 0, player.pos.z - m.pos.z).normalize();
      m.pos.addScaledVector(toP, m.speed * dt); m.yaw = Math.atan2(toP.x, toP.z);
      m.attackCd -= dt;
      if (dist < 1.8 && m.attackCd <= 0) {
        if (m.type === 'fiester') { fiesterClingCount++; updateFiesterOverlay(); }
        else if (m.type === 'pterodactyl') { player.grabbedByMobId = m.id; setTimeout(() => player.grabbedByMobId = null, 2200); }
        else damagePlayer(m.type === 'aulerized' ? 4 : 2);
        m.attackCd = 1.4;
      }
    }
    if (!m.aquatic && m.type !== 'jinn' && m.type !== 'pterodactyl' && m.type !== 'flying_pig') {
      // Ground mobs hug the terrain
      const gy = getSurfaceY(m.pos.x, m.pos.z) + 1.0;
      m.pos.y += (gy - m.pos.y) * Math.min(1, dt * 10);
    } else if (m.type === 'flying_pig') {
      m.pos.y = getSurfaceY(m.pos.x, m.pos.z) + 6.0 + Math.sin(m.animPhase * 0.5) * 0.6;
    } else if (m.type === 'pterodactyl' || m.type === 'jinn') {
      if (dist >= 15) m.pos.y += (getSurfaceY(m.pos.x, m.pos.z) + 6.0 + Math.sin(m.animPhase * 0.4) - m.pos.y) * Math.min(1, dt * 2);
    }
    // A grabbing pterodactyl carries the player upward until the grab times out
    if (player.grabbedByMobId === m.id) {
      m.pos.set(player.pos.x, player.pos.y - 0.6, player.pos.z);
      player.vel.y = Math.max(player.vel.y, 4.5);
    }
    m.pos.x = Math.max(WORLD_MIN + 1, Math.min(WORLD_MAX - 1, m.pos.x));
    m.pos.z = Math.max(WORLD_MIN + 1, Math.min(WORLD_MAX - 1, m.pos.z));

    // Sync mesh, leg swing and sigil glow
    m.mesh.position.copy(m.pos); m.mesh.rotation.y = m.yaw;
    const legs = m.mesh.userData.legs || [];
    for (let li = 0; li < legs.length; li++) legs[li].rotation.x = Math.sin(m.animPhase + (li % 2) * Math.PI) * 0.55;
    const outline = m.mesh.getObjectByName('outline');
    if (outline) outline.material.opacity = (hasSigil && m.hostile) ? 0.75 : 0;
  }

  // Multiplayer position broadcast (10 Hz)
  netTimer -= dt;
  if (netTimer <= 0) {
    netTimer = 0.1;
    netSend({ t: 'pos', name: player.name, x: player.pos.x, y: player.pos.y, z: player.pos.z, yaw: player.yaw });
  }

  renderer.render(scene, camera);
}
requestAnimationFrame(animate);
