/* ==========================================================================
   BLOCKBOARD 3D OVERRIDE — Interactive 3D Loot Vaults
   Trial (green/orange), Ominous (blue), Sinister (dark/menacing).
   Carved pillars, cage bars, menacing brow keyhole, pulsing core,
   orbiting wisps, hinged 3D lid, drop-in bounce, and click-to-reveal cards.
   ========================================================================== */
(function (global) {
  'use strict';

  var VAULT_PALETTES = {
    trial: {
      id: 'trial',
      label: 'Trial Vault',
      bodyDark: '#2f4739',
      bodyAccent: '#e67e22',
      trimHex: '#27ae60',
      metalHex: '#355c47',
      metalHi: '#5cd68d',
      plateHex: '#28362e',
      eyeHex: '#ff9f1c',
      coreHex: 0xff9f1c,
      coreEmissive: 0xe67e22,
      wispColor: 0x52ff9b,
      hasWisps: false,
      defaultCost: 15,
      pillarHex: 0x264234
    },
    ominous: {
      id: 'ominous',
      label: 'Ominous Vault',
      bodyDark: '#1c304a',
      bodyAccent: '#38b6ff',
      trimHex: '#2466a8',
      metalHex: '#203b5c',
      metalHi: '#62d4ff',
      plateHex: '#152538',
      eyeHex: '#3ee8ff',
      coreHex: 0x3ee8ff,
      coreEmissive: 0x168fe6,
      wispColor: 0x3ee8ff,
      hasWisps: true,
      defaultCost: 30,
      pillarHex: 0x162a42
    },
    sinister: {
      id: 'sinister',
      label: 'Sinister Vault',
      bodyDark: '#1b141e',
      bodyAccent: '#e62e52',
      trimHex: '#4f1e3a',
      metalHex: '#211926',
      metalHi: '#a83c5e',
      plateHex: '#120d14',
      eyeHex: '#ff2f55',
      coreHex: 0xff2f55,
      coreEmissive: 0xb8002e,
      wispColor: 0xd938ff,
      hasWisps: true,
      defaultCost: 50,
      pillarHex: 0x150f17
    }
  };

  function normalizeType(t) {
    var s = String(t || 'trial').trim().toLowerCase();
    if (s.indexOf('sin') >= 0) return 'sinister';
    if (s.indexOf('omi') >= 0) return 'ominous';
    return 'trial';
  }

  function createVaultModel(vaultType) {
    var type = normalizeType(vaultType);
    var p = VAULT_PALETTES[type];
    var tex = global.BlockboardTextures3D;

    var root = new THREE.Group();
    root.name = 'bb3d-vault-' + type;

    var sideTex = tex.getVaultSideTex('vside_' + type, p.bodyDark, p.bodyAccent, p.trimHex, type.length * 13);
    var cageTex = tex.getCageBarTex('vcage_' + type, p.metalHex, p.metalHi);
    var keyTex = tex.getKeyholeTex('vkey_' + type, p.plateHex, p.trimHex, p.eyeHex, p.bodyAccent);

    var solidMat = new THREE.MeshLambertMaterial({ map: sideTex, flatShading: true });
    var pillarMat = new THREE.MeshLambertMaterial({ color: p.pillarHex, flatShading: true });
    var trimMat = new THREE.MeshLambertMaterial({ color: p.trimHex, flatShading: true });
    var cageMat = new THREE.MeshLambertMaterial({
      map: cageTex,
      transparent: true,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
      flatShading: true
    });
    var keyMat = new THREE.MeshLambertMaterial({ map: keyTex, flatShading: true });

    // Heavy stone base pedestal
    var base = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.24, 1.54), solidMat);
    base.position.set(0, 0.12, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    root.add(base);

    // 4 Carved cubic corner pillars
    var pillarGeom = new THREE.BoxGeometry(0.24, 1.12, 0.24);
    var capGeom = new THREE.BoxGeometry(0.30, 0.12, 0.30);
    var corners = [
      [-0.64, -0.64],
      [0.64, -0.64],
      [-0.64, 0.64],
      [0.64, 0.64]
    ];
    for (var i = 0; i < corners.length; i++) {
      var pil = new THREE.Mesh(pillarGeom, pillarMat);
      pil.position.set(corners[i][0], 0.80, corners[i][1]);
      pil.castShadow = true;
      pil.receiveShadow = true;
      root.add(pil);

      var cap = new THREE.Mesh(capGeom, trimMat);
      cap.position.set(corners[i][0], 1.38, corners[i][1]);
      cap.castShadow = true;
      root.add(cap);
    }

    // Back wall solid panel & side/front vertical cage bars
    var backWall = new THREE.Mesh(new THREE.BoxGeometry(1.10, 1.06, 0.14), solidMat);
    backWall.position.set(0, 0.77, -0.62);
    backWall.castShadow = true;
    root.add(backWall);

    var sideCageGeom = new THREE.PlaneGeometry(1.10, 1.06);
    var cageL = new THREE.Mesh(sideCageGeom, cageMat);
    cageL.rotation.y = Math.PI / 2;
    cageL.position.set(-0.62, 0.77, 0);
    root.add(cageL);

    var cageR = new THREE.Mesh(sideCageGeom, cageMat);
    cageR.rotation.y = -Math.PI / 2;
    cageR.position.set(0.62, 0.77, 0);
    root.add(cageR);

    var cageF = new THREE.Mesh(sideCageGeom, cageMat);
    cageF.position.set(0, 0.77, 0.62);
    root.add(cageF);

    // Front Keyhole Plate with menacing brow eyes
    var plate = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.64, 0.12), keyMat);
    plate.position.set(0, 0.74, 0.67);
    plate.castShadow = true;
    root.add(plate);

    // Pulsing glowing internal core
    var coreMat = new THREE.MeshLambertMaterial({
      color: p.coreHex,
      emissive: p.coreEmissive,
      emissiveIntensity: 1.15,
      flatShading: true
    });
    var core = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 0.56), coreMat);
    core.position.set(0, 0.76, 0);
    root.add(core);

    var coreLight = new THREE.PointLight(p.coreHex, type === 'sinister' ? 2.4 : 1.8, 6.5);
    coreLight.position.set(0, 0.90, 0.35);
    root.add(coreLight);

    // Hinged 3D Lid (pivots cleanly at back edge z = -0.68, y = 1.40)
    var lidPivot = new THREE.Group();
    lidPivot.position.set(0, 1.40, -0.68);
    var lidSlab = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.24, 1.58), solidMat);
    lidSlab.position.set(0, 0.12, 0.68);
    lidSlab.castShadow = true;
    lidSlab.receiveShadow = true;
    lidPivot.add(lidSlab);

    var lidCrown = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 1.06), trimMat);
    lidCrown.position.set(0, 0.30, 0.68);
    lidCrown.castShadow = true;
    lidPivot.add(lidCrown);

    // Front brass/iron latch on lid
    var latch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.12), trimMat);
    latch.position.set(0, 0.04, 1.48);
    lidPivot.add(latch);
    root.add(lidPivot);

    // Orbiting wisp particles (Ominous & Sinister; subtle sparks on Trial when open)
    var wispGroup = new THREE.Group();
    var wisps = [];
    var wispCount = p.hasWisps ? (type === 'sinister' ? 10 : 7) : 4;
    var wispGeom = new THREE.BoxGeometry(0.11, 0.11, 0.11);
    for (var w = 0; w < wispCount; w++) {
      var wm = new THREE.MeshBasicMaterial({
        color: w % 3 === 0 && type === 'sinister' ? 0xff2f55 : p.wispColor,
        transparent: true,
        opacity: p.hasWisps ? 0.9 : 0.0
      });
      var cube = new THREE.Mesh(wispGeom, wm);
      cube.userData.radius = 1.02 + (w % 3) * 0.18;
      cube.userData.angle = (w / wispCount) * Math.PI * 2;
      cube.userData.yBase = 0.55 + (w % 4) * 0.28;
      cube.userData.speed = (w % 2 === 0 ? 1 : -1) * (1.2 + (w % 3) * 0.35);
      wispGroup.add(cube);
      wisps.push(cube);
    }
    root.add(wispGroup);

    // Staged floating reveal card container
    var cardsGroup = new THREE.Group();
    cardsGroup.position.set(0, 1.15, 0);
    root.add(cardsGroup);

    return {
      root: root,
      type: type,
      palette: p,
      lidPivot: lidPivot,
      core: core,
      coreLight: coreLight,
      wisps: wisps,
      cardsGroup: cardsGroup,
      state: 'idle', // idle | dropping | closed | opening | open
      stateTime: 0,
      lidAngle: 0,
      targetLidAngle: 0,
      revealedCards: [],
      pendingCards: [],
      poppedMeshes: []
    };
  }

  function updateVault(vault, t, dt) {
    vault.stateTime += dt;

    // Core pulse & slow cubic spin
    var pulse = 1 + Math.sin(t * (vault.state === 'open' ? 7.5 : 3.2)) * 0.09;
    vault.core.scale.set(pulse, pulse, pulse);
    vault.core.rotation.y = t * (vault.state === 'open' ? 2.4 : 0.85);
    vault.core.rotation.x = Math.sin(t * 1.4) * 0.22;
    vault.core.material.emissiveIntensity = (vault.state === 'open' ? 1.55 : 0.95) + Math.sin(t * 4.5) * 0.28;
    vault.coreLight.intensity = (vault.state === 'open' ? 3.2 : 1.7) + Math.sin(t * 4.2) * 0.35;

    // Drop-in bounce animation
    if (vault.state === 'dropping') {
      var u = Math.min(1, vault.stateTime / 0.55);
      // Gravity drop with crisp single bounce
      var y;
      if (u < 0.62) {
        var f = u / 0.62;
        y = 5.2 * (1 - f * f);
      } else {
        var b = (u - 0.62) / 0.38;
        y = Math.sin(b * Math.PI) * 0.45 * (1 - b * 0.25);
      }
      vault.root.position.y = y;
      if (u >= 1) {
        vault.root.position.y = 0;
        vault.state = 'closed';
        vault.stateTime = 0;
      }
    } else if (vault.state === 'opening') {
      var s = Math.min(1, vault.stateTime / 0.55);
      // Slight anticipation rumble then lid swings wide open (-1.92 rad backward)
      if (s < 0.28) {
        vault.root.rotation.z = Math.sin(s * 55) * 0.05;
      } else {
        vault.root.rotation.z = 0;
        var k = (s - 0.28) / 0.72;
        var eased = 1 - Math.pow(1 - k, 3);
        vault.lidAngle = -eased * 1.92;
        vault.lidPivot.rotation.x = vault.lidAngle;
      }
      if (s >= 1) {
        vault.state = 'open';
        vault.stateTime = 0;
      }
    } else if (vault.state === 'open') {
      vault.lidPivot.rotation.x = -1.92 + Math.sin(t * 2.2) * 0.03;
    }

    // Orbiting wisps
    var showWisps = vault.palette.hasWisps || vault.state === 'open' || vault.state === 'opening';
    for (var i = 0; i < vault.wisps.length; i++) {
      var w = vault.wisps[i];
      var a = w.userData.angle + t * w.userData.speed * (vault.state === 'open' ? 1.8 : 1.0);
      var rad = w.userData.radius + (vault.state === 'open' ? 0.24 : 0);
      w.position.set(
        Math.cos(a) * rad,
        w.userData.yBase + Math.sin(t * 2.8 + i) * 0.16,
        Math.sin(a) * rad
      );
      w.rotation.y = a * 2;
      w.material.opacity = showWisps ? (0.55 + Math.sin(t * 5 + i) * 0.3) : 0.0;
    }

    // Floating popped cards fan arc
    for (var c = 0; c < vault.poppedMeshes.length; c++) {
      var pm = vault.poppedMeshes[c];
      pm.userData.age += dt;
      var prog = Math.min(1, pm.userData.age / 0.34);
      var ease = 1 - Math.pow(1 - prog, 3);
      var tx = pm.userData.targetX;
      var ty = pm.userData.targetY;
      var tz = pm.userData.targetZ;
      pm.position.set(
        tx * ease,
        ty * ease + Math.sin(t * 2.8 + c) * 0.06,
        tz * ease
      );
      pm.scale.setScalar(0.25 + 0.75 * ease);
      pm.rotation.y = Math.sin(t * 1.4 + c * 0.7) * 0.14;
    }
  }

  function clearPoppedCards(vault) {
    for (var i = 0; i < vault.poppedMeshes.length; i++) {
      var m = vault.poppedMeshes[i];
      vault.cardsGroup.remove(m);
      if (m.material && m.material.map) m.material.map.dispose();
      if (m.material) m.material.dispose();
      if (m.geometry) m.geometry.dispose();
    }
    vault.poppedMeshes = [];
    vault.revealedCards = [];
  }

  function popNextCard(vault) {
    if (!vault.pendingCards.length) return null;
    var card = vault.pendingCards.shift();
    var idx = vault.revealedCards.length;
    var total = idx + vault.pendingCards.length + 1;
    var spread = Math.min(1.05, 3.6 / Math.max(2, total));
    var tx = (idx - (total - 1) / 2) * spread;
    var ty = 1.05 + (idx % 2) * 0.18;
    var tz = 0.55 + Math.abs(idx - (total - 1) / 2) * 0.08;

    var cardName = typeof card === 'string' ? card : (card.name || 'Pig');
    var rarity = typeof card === 'object' && card.rarity ? card.rarity : 'common';

    var cTex = global.BlockboardTextures3D.makeCardTileTexture(cardName, rarity);
    var cMat = new THREE.MeshBasicMaterial({ map: cTex, side: THREE.DoubleSide });
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.00, 0.05), cMat);
    mesh.position.set(0, 0, 0);
    mesh.userData = { targetX: tx, targetY: ty, targetZ: tz, age: 0, card: card };
    vault.cardsGroup.add(mesh);

    vault.poppedMeshes.push(mesh);
    vault.revealedCards.push(card);
    if (global.BlockboardAudio3D) global.BlockboardAudio3D.playCardReveal(rarity);
    return { name: cardName, rarity: rarity, remaining: vault.pendingCards.length };
  }

  // Interactive Modal Overlay Controller
  function createVaultOverlay() {
    var overlay = document.getElementById('bb3d-vault-overlay');
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'bb3d-vault-overlay';
    overlay.innerHTML =
      '<div class="bb3d-vault-cards" id="bb3d-vault-cards"></div>' +
      '<div class="bb3d-vault-hud">' +
      '  <div>' +
      '    <div class="bb3d-vault-title" id="bb3d-vault-title">TRIAL VAULT</div>' +
      '    <div class="bb3d-vault-sub" id="bb3d-vault-sub">Click the vault or button to unlock.</div>' +
      '  </div>' +
      '  <div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '    <button type="button" class="bb3d-btn bb3d-btn--emerald" id="bb3d-vault-action">OPEN VAULT</button>' +
      '    <button type="button" class="bb3d-btn" id="bb3d-vault-close">CLOSE</button>' +
      '  </div>' +
      '</div>';
    document.body.appendChild(overlay);
    return overlay;
  }

  global.BlockboardVaults3D = {
    VAULT_PALETTES: VAULT_PALETTES,
    VAULT_LIST: ['trial', 'ominous', 'sinister'],
    normalizeType: normalizeType,
    createVaultModel: createVaultModel,
    updateVault: updateVault,
    clearPoppedCards: clearPoppedCards,
    popNextCard: popNextCard,
    ensureOverlay: createVaultOverlay
  };
})(window);
