/* ==========================================================================
   BLOCKBOARD 3D OVERRIDE — Core Three.js Scene, Camera, Skybox & Combat FX
   Zero-dependency damped orbit/pan/zoom camera, bird's-eye reset, raycasting,
   day/crimson/night skybox + stars + cyan moon, wind particles, screen shake,
   and cubic voxel debris shatter on death.
   ========================================================================== */
(function (global) {
  'use strict';

  var SKY_PRESETS = {
    day: {
      bg: 0x8dc9eb,
      fog: 0xaad8e6,
      sunColor: 0xfff5dc,
      sunInt: 1.15,
      hemiSky: 0xcbeeff,
      hemiGround: 0x5c5346,
      hemiInt: 0.72,
      showStars: false,
      sunMeshColor: 0xffe066,
      moonVisible: false,
      windColor: 0xffffff,
      windOpacity: 0.42
    },
    crimson: {
      bg: 0x9e2330,
      fog: 0x7d1c26,
      sunColor: 0xff6b8b,
      sunInt: 1.05,
      hemiSky: 0xff8fa3,
      hemiGround: 0x3b181d,
      hemiInt: 0.62,
      showStars: false,
      sunMeshColor: 0xff4fa3,
      moonVisible: false,
      windColor: 0xffcdd6,
      windOpacity: 0.36
    },
    night: {
      bg: 0x0b211a,
      fog: 0x0f2a22,
      sunColor: 0x62f2ff,
      sunInt: 0.68,
      hemiSky: 0x1c4a3c,
      hemiGround: 0x0b1713,
      hemiInt: 0.56,
      showStars: true,
      sunMeshColor: 0x3ee8ff,
      moonVisible: true,
      windColor: 0x87f5e8,
      windOpacity: 0.28
    }
  };

  function createEngine(canvas, opts) {
    opts = opts || {};
    var width = canvas.clientWidth || opts.width || 800;
    var height = canvas.clientHeight || opts.height || 520;

    var renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: false, // Crisp pixel edges
      alpha: false,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    if ('outputColorSpace' in renderer && THREE.SRGBColorSpace) {
      renderer.outputColorSpace = THREE.SRGBColorSpace;
    }

    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0xaad8e6, 22, 62);

    var camera = new THREE.PerspectiveCamera(42, Math.max(0.5, width / height), 0.1, 120);

    // Lighting
    var hemi = new THREE.HemisphereLight(0xcbeeff, 0x5c5346, 0.72);
    scene.add(hemi);

    var sun = new THREE.DirectionalLight(0xfff5dc, 1.15);
    sun.position.set(11, 18, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 48;
    var sd = 12;
    sun.shadow.camera.left = -sd;
    sun.shadow.camera.right = sd;
    sun.shadow.camera.top = sd;
    sun.shadow.camera.bottom = -sd;
    sun.shadow.bias = -0.001;
    scene.add(sun);

    // Cubic Celestial Bodies (sun/moon + shimmering square pixel stars)
    var celestialGroup = new THREE.Group();
    var sunCube = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 3.2, 3.2),
      new THREE.MeshBasicMaterial({ color: 0xffe066 })
    );
    sunCube.position.set(18, 22, -24);
    celestialGroup.add(sunCube);

    var moonCube = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.8, 2.8),
      new THREE.MeshBasicMaterial({ color: 0x3ee8ff })
    );
    moonCube.position.set(-18, 20, -24);
    moonCube.visible = false;
    celestialGroup.add(moonCube);

    // Starfield (square points for zero-roundness aesthetic)
    var starCount = 140;
    var starPositions = new Float32Array(starCount * 3);
    for (var s = 0; s < starCount; s++) {
      var ang = Math.random() * Math.PI * 2;
      var rad = 28 + Math.random() * 24;
      starPositions[s * 3] = Math.cos(ang) * rad;
      starPositions[s * 3 + 1] = 10 + Math.random() * 24;
      starPositions[s * 3 + 2] = Math.sin(ang) * rad;
    }
    var starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    var starMat = new THREE.PointsMaterial({ color: 0xeaf8ff, size: 0.48, sizeAttenuation: true });
    var stars = new THREE.Points(starGeom, starMat);
    stars.visible = false;
    celestialGroup.add(stars);
    scene.add(celestialGroup);

    // Wind particle streaks
    var windCount = 42;
    var windGroup = new THREE.Group();
    var windStreaks = [];
    var wGeom = new THREE.BoxGeometry(0.95, 0.05, 0.05);
    var windMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.42 });
    for (var wi = 0; wi < windCount; wi++) {
      var wm = new THREE.Mesh(wGeom, windMat);
      wm.position.set(
        (Math.random() - 0.5) * 26,
        1.2 + Math.random() * 8.5,
        (Math.random() - 0.5) * 26
      );
      wm.userData.speed = 3.2 + Math.random() * 2.8;
      windGroup.add(wm);
      windStreaks.push(wm);
    }
    scene.add(windGroup);

    // Containers
    var boardGroup = new THREE.Group();
    var unitsGroup = new THREE.Group();
    var debrisGroup = new THREE.Group();
    var vaultStageGroup = new THREE.Group();
    scene.add(boardGroup, unitsGroup, debrisGroup, vaultStageGroup);

    // Camera state (damped spherical orbit + pan target)
    var camState = {
      yaw: 0.62,
      pitch: 0.76,
      dist: 10.5,
      targetX: 0,
      targetY: 0.25,
      targetZ: 0,
      curYaw: 0.62,
      curPitch: 0.76,
      curDist: 10.5,
      curTargetX: 0,
      curTargetY: 0.25,
      curTargetZ: 0,
      minDist: 3.2,
      maxDist: 28,
      minPitch: 0.24,
      maxPitch: 1.46,
      shakeAmt: 0
    };

    var boardRef = null;
    var units = {};      // id -> { id, model, gx, gz, anim }
    var activeVault = null;
    var debris = [];
    var mode = 'board';  // 'board' | 'vault'
    var skyMode = opts.skyMode || 'day';
    var autoCycle = false;
    var cycleTimer = 0;
    var rafId = 0;
    var lastTime = performance.now();
    var elapsed = 0;
    var onTileClick = null;
    var onTileHover = null;
    var onVaultClick = null;

    function setSky(presetName) {
      if (presetName === 'auto') {
        autoCycle = true;
        return;
      }
      autoCycle = false;
      var p = SKY_PRESETS[presetName] || SKY_PRESETS.day;
      skyMode = SKY_PRESETS[presetName] ? presetName : 'day';
      scene.background = new THREE.Color(p.bg);
      scene.fog.color.setHex(p.fog);
      sun.color.setHex(p.sunColor);
      sun.intensity = p.sunInt;
      hemi.color.setHex(p.hemiSky);
      hemi.groundColor.setHex(p.hemiGround);
      hemi.intensity = p.hemiInt;
      stars.visible = p.showStars;
      sunCube.visible = !p.moonVisible;
      sunCube.material.color.setHex(p.sunMeshColor);
      moonCube.visible = p.moonVisible;
      windMat.color.setHex(p.windColor);
      windMat.opacity = p.windOpacity;
    }

    setSky(skyMode);

    function resetCamera(boardSize) {
      var s = boardSize || (boardRef ? boardRef.boardSize : 4);
      camState.targetX = 0;
      camState.targetY = mode === 'vault' ? 1.05 : 0.25;
      camState.targetZ = 0;
      if (mode === 'vault') {
        camState.yaw = 0.0;
        camState.pitch = 0.34;
        camState.dist = 5.4;
      } else {
        camState.yaw = 0.62;
        camState.pitch = 0.78;
        camState.dist = Math.max(6.8, s * 1.48 + 1.8);
      }
    }

    function setBirdsEye() {
      var s = boardRef ? boardRef.boardSize : 4;
      camState.targetX = 0;
      camState.targetY = 0;
      camState.targetZ = 0;
      camState.yaw = 0;
      camState.pitch = 1.42;
      camState.dist = Math.max(8.0, s * 1.55 + 2.2);
    }

    function addScreenShake(amt) {
      camState.shakeAmt = Math.min(0.65, camState.shakeAmt + (amt || 0.22));
    }

    function setBiomeBoard(biomeName, boardSize) {
      while (boardGroup.children.length) boardGroup.remove(boardGroup.children[0]);
      boardRef = global.BlockboardBiomes3D.createBiomeBoard(biomeName, boardSize);
      boardGroup.add(boardRef.root);

      // Re-ground existing units onto new board coordinates
      for (var uid in units) {
        var u = units[uid];
        var p = boardRef.tileToWorld(u.gx, u.gz);
        u.model.root.position.set(p.x, 0, p.z);
      }

      if (skyMode === 'day' && boardRef.biomeId === 'nether') {
        scene.background = new THREE.Color(0x3b1518);
        scene.fog.color.setHex(0x3b1518);
      } else {
        setSky(skyMode);
      }
      resetCamera(boardSize);
      return boardRef;
    }

    // ----------------------------------------------------------------------
    // UNIT MANAGEMENT & COMBAT FX
    // ----------------------------------------------------------------------
    function clearUnits() {
      for (var uid in units) {
        unitsGroup.remove(units[uid].model.root);
      }
      units = {};
    }

    function spawnUnit(id, cardName, gx, gz, unitOpts) {
      unitOpts = unitOpts || {};
      if (units[id]) removeUnit(id, false);
      var m = global.BlockboardModels3D.createModel(cardName, unitOpts);
      var world = boardRef ? boardRef.tileToWorld(gx, gz) : { x: gx, z: gz };
      m.root.position.set(world.x, 0, world.z);
      if (unitOpts.facing !== undefined) m.root.rotation.y = unitOpts.facing;
      unitsGroup.add(m.root);

      var entry = {
        id: id,
        cardName: cardName,
        model: m,
        gx: gx,
        gz: gz,
        moveAnim: null,
        lungeAnim: null
      };
      units[id] = entry;
      return entry;
    }

    function moveUnit(id, toGx, toGz) {
      var u = units[id];
      if (!u || !boardRef) return;
      var from = { x: u.model.root.position.x, z: u.model.root.position.z };
      var to = boardRef.tileToWorld(toGx, toGz);
      u.gx = toGx;
      u.gz = toGz;
      u.moveAnim = { fromX: from.x, fromZ: from.z, toX: to.x, toZ: to.z, t: 0, dur: 0.28 };
      u.model.root.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
      if (global.BlockboardAudio3D) global.BlockboardAudio3D.playHop();
    }

    function attackUnit(attackerId, targetId, damage, died) {
      var atk = units[attackerId];
      var tgt = units[targetId];
      if (atk && tgt) {
        var dx = tgt.model.root.position.x - atk.model.root.position.x;
        var dz = tgt.model.root.position.z - atk.model.root.position.z;
        atk.model.root.rotation.y = Math.atan2(dx, dz);
        atk.lungeAnim = {
          origX: atk.model.root.position.x,
          origZ: atk.model.root.position.z,
          dx: dx * 0.58,
          dz: dz * 0.58,
          t: 0,
          dur: 0.24
        };
      }
      if (tgt) {
        global.BlockboardModels3D.triggerHurtFlash(tgt.model, 0.28);
        addScreenShake(0.18);
        if (global.BlockboardAudio3D) global.BlockboardAudio3D.playHit();
        if (died) {
          setTimeout(function () { removeUnit(targetId, true); }, 140);
        }
      }
    }

    function spawnDebris(x, y, z, colorHex, count) {
      var n = count || 18;
      var g = new THREE.BoxGeometry(0.14, 0.14, 0.14);
      for (var i = 0; i < n; i++) {
        var m = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : colorHex });
        var cube = new THREE.Mesh(g, m);
        cube.position.set(x + (Math.random() - 0.5) * 0.4, y + 0.35 + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.4);
        debrisGroup.add(cube);
        debris.push({
          mesh: cube,
          vx: (Math.random() - 0.5) * 5.2,
          vy: 2.2 + Math.random() * 4.4,
          vz: (Math.random() - 0.5) * 5.2,
          rx: (Math.random() - 0.5) * 9,
          ry: (Math.random() - 0.5) * 9,
          life: 0.65 + Math.random() * 0.35
        });
      }
    }

    function removeUnit(id, shatter) {
      var u = units[id];
      if (!u) return;
      if (shatter) {
        var p = u.model.root.position;
        spawnDebris(p.x, 0.1, p.z, u.model.primaryColor, 20);
        addScreenShake(0.28);
        if (global.BlockboardAudio3D) global.BlockboardAudio3D.playShatter();
      }
      unitsGroup.remove(u.model.root);
      delete units[id];
    }

    // ----------------------------------------------------------------------
    // VAULT STAGE MODE
    // ----------------------------------------------------------------------
    function showVault(vaultType, cards) {
      clearVault();
      mode = 'vault';
      boardGroup.visible = false;
      unitsGroup.visible = false;
      activeVault = global.BlockboardVaults3D.createVaultModel(vaultType);
      activeVault.pendingCards = (cards || []).slice();
      activeVault.state = 'dropping';
      activeVault.stateTime = 0;
      activeVault.root.position.set(0, 5.2, 0);
      vaultStageGroup.add(activeVault.root);
      resetCamera();
      if (global.BlockboardAudio3D) global.BlockboardAudio3D.playVaultDrop();
      return activeVault;
    }

    function openActiveVault() {
      if (!activeVault) return false;
      if (activeVault.state === 'closed' || activeVault.state === 'idle' || activeVault.state === 'dropping') {
        activeVault.root.position.y = 0;
        activeVault.state = 'opening';
        activeVault.stateTime = 0;
        addScreenShake(0.16);
        if (global.BlockboardAudio3D) {
          global.BlockboardAudio3D.playVaultCreak();
          setTimeout(function () {
            global.BlockboardAudio3D.playVaultOpen(activeVault.type);
          }, 180);
        }
        return true;
      }
      return false;
    }

    function revealNextVaultCard() {
      if (!activeVault || activeVault.state !== 'open') return null;
      addScreenShake(0.08);
      return global.BlockboardVaults3D.popNextCard(activeVault);
    }

    function clearVault() {
      if (activeVault) {
        global.BlockboardVaults3D.clearPoppedCards(activeVault);
        vaultStageGroup.remove(activeVault.root);
        activeVault = null;
      }
      mode = 'board';
      boardGroup.visible = true;
      unitsGroup.visible = true;
      resetCamera();
    }

    // ----------------------------------------------------------------------
    // POINTER CONTROLS (Orbit / Pan / Zoom) & RAYCASTING
    // ----------------------------------------------------------------------
    var raycaster = new THREE.Raycaster();
    var pointer = new THREE.Vector2();
    var dragging = false;
    var dragButton = 0;
    var downX = 0, downY = 0;
    var prevX = 0, prevY = 0;
    var hoveredKey = null;

    function getNDC(ev) {
      var rect = canvas.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    }

    function onPointerDown(ev) {
      dragging = true;
      dragButton = ev.button;
      downX = prevX = ev.clientX;
      downY = prevY = ev.clientY;
    }

    function onPointerMove(ev) {
      if (dragging) {
        var dx = ev.clientX - prevX;
        var dy = ev.clientY - prevY;
        prevX = ev.clientX;
        prevY = ev.clientY;

        if (dragButton === 2 || ev.shiftKey) {
          // Pan across XZ ground plane
          var panSpeed = camState.dist * 0.0022;
          var cos = Math.cos(camState.curYaw);
          var sin = Math.sin(camState.curYaw);
          camState.targetX -= (dx * cos + dy * sin) * panSpeed;
          camState.targetZ -= (-dx * sin + dy * cos) * panSpeed;
        } else {
          // Orbit
          camState.yaw -= dx * 0.0075;
          camState.pitch = Math.max(camState.minPitch, Math.min(camState.maxPitch, camState.pitch + dy * 0.0065));
        }
        return;
      }

      if (mode === 'board' && boardRef) {
        getNDC(ev);
        raycaster.setFromCamera(pointer, camera);
        var hits = raycaster.intersectObjects(boardRef.tileMeshes, false);
        if (hits.length) {
          var t = hits[0].object.userData;
          var k = t.gx + ',' + t.gz;
          if (hoveredKey !== k) {
            hoveredKey = k;
            if (onTileHover) onTileHover(t.gx, t.gz, ev);
          }
        } else if (hoveredKey !== null) {
          hoveredKey = null;
          if (onTileHover) onTileHover(null, null, ev);
        }
      }
    }

    function onPointerUp(ev) {
      if (!dragging) return;
      dragging = false;
      var moveDist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (moveDist < 6 && ev.button === 0) {
        getNDC(ev);
        raycaster.setFromCamera(pointer, camera);
        if (mode === 'vault' && activeVault) {
          var vHits = raycaster.intersectObjects(activeVault.root.children, true);
          if (vHits.length && onVaultClick) onVaultClick(activeVault);
        } else if (mode === 'board' && boardRef) {
          var hits = raycaster.intersectObjects(boardRef.tileMeshes, false);
          if (hits.length) {
            var u = hits[0].object.userData;
            if (global.BlockboardAudio3D) global.BlockboardAudio3D.playTileClick();
            if (onTileClick) onTileClick(u.gx, u.gz, ev);
          }
        }
      }
    }

    function onWheel(ev) {
      ev.preventDefault();
      var delta = ev.deltaY * 0.008;
      camState.dist = Math.max(camState.minDist, Math.min(camState.maxDist, camState.dist + delta));
    }

    function onContextMenu(ev) { ev.preventDefault(); }

    canvas.addEventListener('pointerdown', onPointerDown);
    global.addEventListener('pointermove', onPointerMove);
    global.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('contextmenu', onContextMenu);

    function resize() {
      var w = canvas.clientWidth || canvas.parentElement.clientWidth || 800;
      var h = canvas.clientHeight || canvas.parentElement.clientHeight || 520;
      if (w < 10 || h < 10) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }

    var resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (resizeObserver) resizeObserver.observe(canvas);
    global.addEventListener('resize', resize);

    // ----------------------------------------------------------------------
    // RENDER LOOP
    // ----------------------------------------------------------------------
    function tick(now) {
      rafId = requestAnimationFrame(tick);
      var dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (autoCycle) {
        cycleTimer += dt;
        if (cycleTimer > 18) {
          cycleTimer = 0;
          var next = skyMode === 'day' ? 'crimson' : (skyMode === 'crimson' ? 'night' : 'day');
          setSky(next);
          autoCycle = true;
        }
      }

      // Smooth damped camera
      var damp = 1 - Math.exp(-10 * dt);
      camState.curYaw += (camState.yaw - camState.curYaw) * damp;
      camState.curPitch += (camState.pitch - camState.curPitch) * damp;
      camState.curDist += (camState.dist - camState.curDist) * damp;
      camState.curTargetX += (camState.targetX - camState.curTargetX) * damp;
      camState.curTargetY += (camState.targetY - camState.curTargetY) * damp;
      camState.curTargetZ += (camState.targetZ - camState.curTargetZ) * damp;

      var sx = 0, sy = 0;
      if (camState.shakeAmt > 0.002) {
        sx = (Math.random() - 0.5) * camState.shakeAmt;
        sy = (Math.random() - 0.5) * camState.shakeAmt;
        camState.shakeAmt *= Math.exp(-12 * dt);
      } else {
        camState.shakeAmt = 0;
      }

      var cosP = Math.cos(camState.curPitch);
      camera.position.set(
        camState.curTargetX + Math.sin(camState.curYaw) * cosP * camState.curDist + sx,
        camState.curTargetY + Math.sin(camState.curPitch) * camState.curDist + sy,
        camState.curTargetZ + Math.cos(camState.curYaw) * cosP * camState.curDist
      );
      camera.lookAt(camState.curTargetX, camState.curTargetY, camState.curTargetZ);

      // Update wind streaks
      for (var wi = 0; wi < windStreaks.length; wi++) {
        var ws = windStreaks[wi];
        ws.position.x += ws.userData.speed * dt;
        if (ws.position.x > 13) ws.position.x = -13;
      }

      if (stars.visible) {
        starMat.size = 0.42 + Math.sin(elapsed * 2.5) * 0.10;
      }

      // Update board props
      if (boardRef && boardRef.updateProps) boardRef.updateProps(elapsed);

      // Update units & hop/lunge animations
      for (var uid in units) {
        var u = units[uid];
        global.BlockboardModels3D.updateModelAnim(u.model, elapsed, dt);

        if (u.moveAnim) {
          u.moveAnim.t += dt;
          var mp = Math.min(1, u.moveAnim.t / u.moveAnim.dur);
          u.model.root.position.x = u.moveAnim.fromX + (u.moveAnim.toX - u.moveAnim.fromX) * mp;
          u.model.root.position.z = u.moveAnim.fromZ + (u.moveAnim.toZ - u.moveAnim.fromZ) * mp;
          u.model.root.position.y = Math.sin(mp * Math.PI) * 0.85;
          if (mp >= 1) {
            u.model.root.position.y = 0;
            u.moveAnim = null;
            if (global.BlockboardAudio3D) global.BlockboardAudio3D.playLand();
          }
        }

        if (u.lungeAnim) {
          u.lungeAnim.t += dt;
          var lp = Math.min(1, u.lungeAnim.t / u.lungeAnim.dur);
          var arc = Math.sin(lp * Math.PI);
          u.model.root.position.x = u.lungeAnim.origX + u.lungeAnim.dx * arc;
          u.model.root.position.z = u.lungeAnim.origZ + u.lungeAnim.dz * arc;
          if (lp >= 1) {
            u.model.root.position.x = u.lungeAnim.origX;
            u.model.root.position.z = u.lungeAnim.origZ;
            u.lungeAnim = null;
          }
        }
      }

      // Update active vault
      if (activeVault) {
        global.BlockboardVaults3D.updateVault(activeVault, elapsed, dt);
      }

      // Update shattering voxel debris
      for (var di = debris.length - 1; di >= 0; di--) {
        var d = debris[di];
        d.life -= dt;
        d.vy -= 14.0 * dt;
        d.mesh.position.x += d.vx * dt;
        d.mesh.position.y += d.vy * dt;
        d.mesh.position.z += d.vz * dt;
        if (d.mesh.position.y < 0.07) {
          d.mesh.position.y = 0.07;
          d.vy *= -0.32;
          d.vx *= 0.65;
          d.vz *= 0.65;
        }
        d.mesh.rotation.x += d.rx * dt;
        d.mesh.rotation.y += d.ry * dt;
        if (d.life <= 0) {
          debrisGroup.remove(d.mesh);
          d.mesh.material.dispose();
          debris.splice(di, 1);
        }
      }

      renderer.render(scene, camera);
    }

    rafId = requestAnimationFrame(tick);

    function destroy() {
      cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointerdown', onPointerDown);
      global.removeEventListener('pointermove', onPointerMove);
      global.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('contextmenu', onContextMenu);
      global.removeEventListener('resize', resize);
      if (resizeObserver) resizeObserver.disconnect();
      renderer.dispose();
    }

    return {
      scene: scene,
      camera: camera,
      renderer: renderer,
      setBiomeBoard: setBiomeBoard,
      getBoard: function () { return boardRef; },
      spawnUnit: spawnUnit,
      moveUnit: moveUnit,
      attackUnit: attackUnit,
      removeUnit: removeUnit,
      clearUnits: clearUnits,
      getUnits: function () { return units; },
      showVault: showVault,
      openActiveVault: openActiveVault,
      revealNextVaultCard: revealNextVaultCard,
      clearVault: clearVault,
      getActiveVault: function () { return activeVault; },
      setSky: setSky,
      getSky: function () { return skyMode; },
      resetCamera: resetCamera,
      setBirdsEye: setBirdsEye,
      addScreenShake: addScreenShake,
      setOnTileClick: function (fn) { onTileClick = fn; },
      setOnTileHover: function (fn) { onTileHover = fn; },
      setOnVaultClick: function (fn) { onVaultClick = fn; },
      resize: resize,
      destroy: destroy
    };
  }

  global.BlockboardCore3D = {
    SKY_PRESETS: SKY_PRESETS,
    createEngine: createEngine
  };
})(window);
