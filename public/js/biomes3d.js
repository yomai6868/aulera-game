/* ==========================================================================
   BLOCKBOARD 3D OVERRIDE — Biomes, Dynamic Boards & Voxel Environment Props
   Supports 4x4 (2p), 5x5, 6x6 (3p), and 10x10 (4p) boards.
   Four biomes: Garden, Desert, Snowy, Nether — strictly cubic voxel props.
   ========================================================================== */
(function (global) {
  'use strict';

  var geomCache = {};

  function boxGeom(w, h, d) {
    var k = w.toFixed(3) + 'x' + h.toFixed(3) + 'x' + d.toFixed(3);
    if (!geomCache[k]) geomCache[k] = new THREE.BoxGeometry(w, h, d);
    return geomCache[k];
  }

  function addBox(parent, w, h, d, hex, x, y, z, opts) {
    opts = opts || {};
    var mp = { color: hex, flatShading: true };
    if (opts.emissive !== undefined) {
      mp.emissive = opts.emissive;
      mp.emissiveIntensity = opts.ei !== undefined ? opts.ei : 0.85;
    }
    if (opts.opacity !== undefined && opts.opacity < 1) {
      mp.transparent = true;
      mp.opacity = opts.opacity;
    }
    var mat = new THREE.MeshLambertMaterial(mp);
    var mesh = new THREE.Mesh(boxGeom(w, h, d), mat);
    mesh.position.set(x || 0, y || 0, z || 0);
    if (opts.rx) mesh.rotation.x = opts.rx;
    if (opts.ry) mesh.rotation.y = opts.ry;
    if (opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = !opts.noShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var BIOME_CONFIG = {
    garden: {
      id: 'garden',
      label: 'Garden',
      tileA: 'garden_a',
      tileB: 'garden_b',
      side: 'garden_side',
      plinthColor: 0x4c3626,
      skirtColor: 0x568e3b,
      fogColor: 0xaad8e6,
      ambientTint: 0xf4f9ff
    },
    desert: {
      id: 'desert',
      label: 'Desert',
      tileA: 'desert_a',
      tileB: 'desert_b',
      side: 'desert_side',
      plinthColor: 0x997442,
      skirtColor: 0xd4b574,
      fogColor: 0xead4aa,
      ambientTint: 0xfff3dc
    },
    snowy: {
      id: 'snowy',
      label: 'Snowy',
      tileA: 'snowy_a',
      tileB: 'snowy_b',
      side: 'snowy_side',
      plinthColor: 0x445769,
      skirtColor: 0xcbe0f5,
      fogColor: 0xd2e4f5,
      ambientTint: 0xeaf4ff
    },
    castle: {
      id: 'castle', label: 'Castle', tileA: 'castle_a', tileB: 'castle_b', side: 'castle_side',
      plinthColor: 0x2b2a2e, skirtColor: 0x4a4f45, fogColor: 0x23222c, ambientTint: 0xb9b7c4
    },
    nether: {
      id: 'nether',
      label: 'Nether',
      tileA: 'nether_a',
      tileB: 'nether_b',
      side: 'nether_side',
      plinthColor: 0x2c161b,
      skirtColor: 0x521d20,
      fogColor: 0x3b1518,
      ambientTint: 0xffc6b8
    }
  };

  function sizeForPlayers(playerCount) {
    if (playerCount <= 2) return 4;
    if (playerCount === 3) return 6;
    return 10;
  }

  function normalizeBiome(name) {
    var s = String(name || 'garden').trim().toLowerCase();
    if (BIOME_CONFIG[s]) return s;
    if (s.indexOf('sand') >= 0 || s.indexOf('dune') >= 0) return 'desert';
    if (s.indexOf('snow') >= 0 || s.indexOf('ice') >= 0 || s.indexOf('tundra') >= 0) return 'snowy';
    if (s.indexOf('nether') >= 0 || s.indexOf('hell') >= 0 || s.indexOf('lava') >= 0) return 'nether';
    return 'garden';
  }

  // ------------------------------------------------------------------------
  // VOXEL PROP BUILDERS (Strictly cubic, feet at y = 0)
  // ------------------------------------------------------------------------
  function makeGardenTree(rng) {
    var g = new THREE.Group();
    var h = 1.0 + Math.floor(rng() * 3) * 0.25;
    addBox(g, 0.34, h, 0.34, 0x6b472b, 0, h / 2, 0);
    var leafA = rng() > 0.4 ? 0x4ca63c : 0x5ec248;
    var leafB = 0x3d8a30;
    addBox(g, 1.32, 0.56, 1.32, leafA, 0, h + 0.16, 0);
    addBox(g, 0.96, 0.46, 0.96, leafB, 0, h + 0.62, 0);
    addBox(g, 0.52, 0.28, 0.52, leafA, 0, h + 0.96, 0);
    return g;
  }

  function makeFlowerPatch(rng) {
    var g = new THREE.Group();
    addBox(g, 0.72, 0.08, 0.72, 0x5aa33c, 0, 0.04, 0, { noShadow: true });
    var colors = [0xff4f5e, 0xffd23f, 0xf2f4f7, 0x9b6cff];
    var count = 3 + Math.floor(rng() * 3);
    for (var i = 0; i < count; i++) {
      var fx = (rng() - 0.5) * 0.52;
      var fz = (rng() - 0.5) * 0.52;
      addBox(g, 0.06, 0.18, 0.06, 0x367d29, fx, 0.13, fz, { noShadow: true });
      addBox(g, 0.14, 0.10, 0.14, colors[Math.floor(rng() * colors.length)], fx, 0.24, fz, { noShadow: true });
    }
    return g;
  }

  function makeFenceRun(len) {
    var g = new THREE.Group();
    var wood = 0x9b6c3e, dark = 0x734b25;
    for (var i = 0; i < len; i++) {
      var px = (i - (len - 1) / 2) * 0.65;
      addBox(g, 0.14, 0.56, 0.14, wood, px, 0.28, 0);
    }
    var span = (len - 1) * 0.65;
    if (span > 0) {
      addBox(g, span, 0.08, 0.07, dark, 0, 0.42, 0);
      addBox(g, span, 0.08, 0.07, dark, 0, 0.22, 0);
    }
    return g;
  }

  function makePyramid(scale) {
    var g = new THREE.Group();
    var s = scale || 1.0;
    var sand = 0xd9b873, trim = 0xc29e57, cap = 0xf2c94c;
    addBox(g, 2.2 * s, 0.42 * s, 2.2 * s, sand, 0, 0.21 * s, 0);
    addBox(g, 1.65 * s, 0.42 * s, 1.65 * s, trim, 0, 0.63 * s, 0);
    addBox(g, 1.12 * s, 0.40 * s, 1.12 * s, sand, 0, 1.04 * s, 0);
    addBox(g, 0.60 * s, 0.36 * s, 0.60 * s, trim, 0, 1.42 * s, 0);
    addBox(g, 0.26 * s, 0.26 * s, 0.26 * s, cap, 0, 1.72 * s, 0, { emissive: 0x8a6914, ei: 0.35 });
    // Dark doorway recess
    addBox(g, 0.34 * s, 0.40 * s, 0.10 * s, 0x261d14, 0, 0.20 * s, 1.08 * s, { noShadow: true });
    return g;
  }

  function makeCactus(rng) {
    var g = new THREE.Group();
    var c = 0x3b8a3a, hi = 0x4ca34b;
    var h = 1.0 + Math.floor(rng() * 3) * 0.28;
    addBox(g, 0.30, h, 0.30, c, 0, h / 2, 0);
    addBox(g, 0.24, 0.08, 0.24, hi, 0, h + 0.04, 0);
    if (rng() > 0.25) {
      addBox(g, 0.24, 0.18, 0.22, c, -0.26, h * 0.56, 0);
      addBox(g, 0.20, 0.36, 0.20, hi, -0.34, h * 0.56 + 0.22, 0);
    }
    if (rng() > 0.35) {
      addBox(g, 0.22, 0.18, 0.22, c, 0.25, h * 0.42, 0);
      addBox(g, 0.18, 0.30, 0.18, hi, 0.33, h * 0.42 + 0.20, 0);
    }
    return g;
  }

  function makeSkull() {
    var g = new THREE.Group();
    var bone = 0xe8e2d0, hole = 0x26211c;
    addBox(g, 0.34, 0.28, 0.34, bone, 0, 0.14, 0);
    addBox(g, 0.24, 0.10, 0.18, bone, 0, 0.05, 0.18);
    addBox(g, 0.08, 0.08, 0.04, hole, -0.08, 0.16, 0.17, { noShadow: true });
    addBox(g, 0.08, 0.08, 0.04, hole, 0.08, 0.16, 0.17, { noShadow: true });
    addBox(g, 0.06, 0.05, 0.04, hole, 0, 0.09, 0.17, { noShadow: true });
    return g;
  }

  function makeDeadBush() {
    var g = new THREE.Group();
    var twig = 0x6b4e2e;
    addBox(g, 0.08, 0.38, 0.08, twig, 0, 0.19, 0, { rz: 0.25 });
    addBox(g, 0.07, 0.32, 0.07, twig, 0.08, 0.16, 0.04, { rz: -0.45, rx: 0.2 });
    addBox(g, 0.07, 0.28, 0.07, twig, -0.10, 0.15, -0.05, { rz: 0.52, rx: -0.25 });
    addBox(g, 0.06, 0.22, 0.06, twig, -0.02, 0.28, 0.08, { rx: 0.5 });
    return g;
  }

  function makePineTree(rng) {
    var g = new THREE.Group();
    var h = 0.8 + rng() * 0.35;
    addBox(g, 0.28, h, 0.28, 0x4f3522, 0, h / 2, 0);
    var pine = 0x265c4b, snow = 0xedf6ff;
    addBox(g, 1.24, 0.42, 1.24, pine, 0, h + 0.16, 0);
    addBox(g, 1.26, 0.10, 1.26, snow, 0, h + 0.41, 0, { noShadow: true });
    addBox(g, 0.88, 0.44, 0.88, pine, 0, h + 0.66, 0);
    addBox(g, 0.90, 0.10, 0.90, snow, 0, h + 0.92, 0, { noShadow: true });
    addBox(g, 0.50, 0.42, 0.50, pine, 0, h + 1.16, 0);
    addBox(g, 0.52, 0.12, 0.52, snow, 0, h + 1.42, 0, { noShadow: true });
    return g;
  }

  function makeIceSpike(rng) {
    var g = new THREE.Group();
    var ice = 0x7fd1ff, tip = 0xc9eeff;
    var h = 1.1 + rng() * 1.1;
    addBox(g, 0.54, h * 0.45, 0.54, ice, 0, h * 0.225, 0, { opacity: 0.86, emissive: 0x2b7cb3, ei: 0.25 });
    addBox(g, 0.34, h * 0.38, 0.34, ice, 0, h * 0.62, 0, { opacity: 0.88, emissive: 0x3b96d1, ei: 0.30 });
    addBox(g, 0.18, h * 0.30, 0.18, tip, 0, h * 0.92, 0, { opacity: 0.92, emissive: 0x7fd1ff, ei: 0.45 });
    return g;
  }

  function makeSnowman() {
    var g = new THREE.Group();
    var snow = 0xf2f7fc, coal = 0x1b1f26, carrot = 0xff7b1c, wood = 0x5c3e26;
    addBox(g, 0.52, 0.44, 0.52, snow, 0, 0.22, 0);
    addBox(g, 0.40, 0.36, 0.40, snow, 0, 0.60, 0);
    addBox(g, 0.30, 0.30, 0.30, snow, 0, 0.92, 0);
    // Coal buttons & eyes
    addBox(g, 0.06, 0.06, 0.04, coal, 0, 0.66, 0.21, { noShadow: true });
    addBox(g, 0.06, 0.06, 0.04, coal, 0, 0.52, 0.21, { noShadow: true });
    addBox(g, 0.05, 0.05, 0.04, coal, -0.07, 0.96, 0.155, { noShadow: true });
    addBox(g, 0.05, 0.05, 0.04, coal, 0.07, 0.96, 0.155, { noShadow: true });
    // Carrot nose + twig arms
    addBox(g, 0.06, 0.06, 0.18, carrot, 0, 0.90, 0.22);
    addBox(g, 0.34, 0.06, 0.06, wood, -0.34, 0.64, 0, { rz: 0.3 });
    addBox(g, 0.34, 0.06, 0.06, wood, 0.34, 0.64, 0, { rz: -0.3 });
    return g;
  }

  function makeNetherFungus(isWarped, rng) {
    var g = new THREE.Group();
    var stem = isWarped ? 0x2a7d76 : 0x7d2932;
    var cap = isWarped ? 0x1ea896 : 0xb82735;
    var wart = isWarped ? 0x3ef0d8 : 0xff9f1c;
    var h = 0.85 + rng() * 0.55;
    addBox(g, 0.26, h, 0.26, stem, 0, h / 2, 0);
    addBox(g, 1.06, 0.34, 1.06, cap, 0, h + 0.12, 0);
    addBox(g, 0.72, 0.26, 0.72, cap, 0, h + 0.38, 0);
    // Glowing shroomlight flecks underneath
    addBox(g, 0.20, 0.16, 0.20, wart, 0.26, h - 0.04, 0.24, { emissive: wart, ei: 0.85, noShadow: true });
    addBox(g, 0.16, 0.14, 0.16, wart, -0.24, h - 0.02, -0.18, { emissive: wart, ei: 0.85, noShadow: true });
    return g;
  }

  function makeLavaPool(rng, animatedList) {
    var g = new THREE.Group();
    addBox(g, 1.36, 0.14, 1.36, 0x2e1717, 0, 0.07, 0);
    var lavaTex = global.BlockboardTextures3D ? global.BlockboardTextures3D.getTileTexture('lava') : null;
    var lavaMat = new THREE.MeshLambertMaterial({
      color: 0xff6b1a,
      emissive: 0xd93f00,
      emissiveIntensity: 0.9,
      map: lavaTex || null,
      flatShading: true
    });
    var surface = new THREE.Mesh(boxGeom(1.06, 0.08, 1.06), lavaMat);
    surface.position.set(0, 0.12, 0);
    g.add(surface);
    animatedList.push({ type: 'lava', mesh: surface, mat: lavaMat, phase: rng() * Math.PI * 2 });
    return g;
  }

  function makeGlowstoneCluster(rng) {
    var g = new THREE.Group();
    var c1 = 0xffcf54, c2 = 0xff9f2e;
    var m1 = addBox(g, 0.42, 0.56, 0.42, c1, 0, 0.28, 0, { emissive: c2, ei: 0.95, noShadow: true });
    addBox(g, 0.28, 0.34, 0.28, c2, 0.28, 0.17, 0.18, { emissive: c2, ei: 0.85, noShadow: true });
    addBox(g, 0.24, 0.28, 0.24, c1, -0.24, 0.14, -0.14, { emissive: c1, ei: 0.85, noShadow: true });
    if (rng() > 0.45) {
      addBox(g, 0.22, 0.38, 0.22, c1, -0.16, 0.52, 0.10, { emissive: c1, ei: 0.9, noShadow: true });
    }
    g.userData.glowMesh = m1;
    return g;
  }

  function makeNetherFire(rng, animatedList) {
    var g = new THREE.Group();
    addBox(g, 0.54, 0.14, 0.54, 0x3b2220, 0, 0.07, 0);
    var flameA = addBox(g, 0.32, 0.42, 0.32, 0xff7b1c, 0, 0.32, 0, { emissive: 0xff5a00, ei: 1.0, opacity: 0.9, noShadow: true });
    var flameB = addBox(g, 0.18, 0.28, 0.18, 0xffe066, 0, 0.50, 0, { emissive: 0xffb703, ei: 1.0, noShadow: true });
    animatedList.push({ type: 'fire', meshes: [flameA, flameB], phase: rng() * Math.PI * 2 });
    return g;
  }

  function makeMedievalProp(roll) {
    var g = new THREE.Group();
    var box = function (w, h, d, color, x, y, z) { addBox(g, w, h, d, color, x, y, z); };
    if (roll < 0.28) { // ruined wall
      box(1.3, 0.5, 0.35, 0x66666c, 0, 0.25, 0);
      [-0.5, 0, 0.5].forEach(function (x, i) { box(0.28, 0.22 + i * 0.1, 0.35, 0x57575e, x, 0.6, 0); });
    } else if (roll < 0.45) { // watchtower
      box(0.7, 1.5, 0.7, 0x5c5c64, 0, 0.75, 0);
      box(0.9, 0.2, 0.9, 0x47474f, 0, 1.6, 0);
      box(0.55, 0.45, 0.55, 0x5e2a2e, 0, 1.92, 0);
    } else if (roll < 0.65) { // banner
      box(0.09, 1.5, 0.09, 0x3f342a, 0, 0.75, 0);
      box(0.5, 0.7, 0.05, 0x6e2b32, 0.28, 1.1, 0);
      box(0.16, 0.16, 0.07, 0xa8925a, 0.28, 1.15, 0);
    } else if (roll < 0.82) { // torch
      box(0.12, 0.7, 0.12, 0x3f342a, 0, 0.35, 0);
      box(0.2, 0.22, 0.2, 0xd9822b, 0, 0.8, 0);
      box(0.1, 0.16, 0.1, 0xf2c14e, 0, 0.98, 0);
    } else { // dead tree
      box(0.22, 1.1, 0.22, 0x3b332d, 0, 0.55, 0);
      box(0.7, 0.1, 0.1, 0x3b332d, 0.3, 0.85, 0);
      box(0.55, 0.1, 0.1, 0x3b332d, -0.25, 1.1, 0);
    }
    return g;
  }

  function buildPropsRing(biomeId, boardSize, animatedList) {
    var rng = mulberry32(boardSize * 101 + biomeId.charCodeAt(0) * 17 + biomeId.charCodeAt(1) * 31);
    var group = new THREE.Group();
    var half = boardSize / 2;
    var minDist = half + 1.15;
    var maxDist = half + 4.4;
    var propCount = Math.min(34, 16 + boardSize * 2);

    var placed = [];
    for (var i = 0; i < propCount; i++) {
      var angle = (i / propCount) * Math.PI * 2 + (rng() - 0.5) * 0.22;
      var ringDist = minDist + rng() * (maxDist - minDist);
      var x = Math.cos(angle) * ringDist;
      var z = Math.sin(angle) * ringDist;

      // Avoid crowding directly in front of default camera line-of-sight
      if (z > half + 0.6 && Math.abs(x) < half * 0.72) continue;

      var tooClose = false;
      for (var j = 0; j < placed.length; j++) {
        var dx = placed[j].x - x;
        var dz = placed[j].z - z;
        if (dx * dx + dz * dz < 2.2) { tooClose = true; break; }
      }
      if (tooClose) continue;
      placed.push({ x: x, z: z });

      var prop;
      var roll = rng();
      if (biomeId === 'castle') {
        prop = makeMedievalProp(roll);
      } else if (biomeId === 'garden') {
        if (roll < 0.45) prop = makeGardenTree(rng);
        else if (roll < 0.78) prop = makeFlowerPatch(rng);
        else prop = makeFenceRun(3);
      } else if (biomeId === 'desert') {
        if (roll < 0.18) prop = makePyramid(0.8 + rng() * 0.35);
        else if (roll < 0.56) prop = makeCactus(rng);
        else if (roll < 0.78) prop = makeSkull();
        else prop = makeDeadBush();
      } else if (biomeId === 'snowy') {
        if (roll < 0.48) prop = makePineTree(rng);
        else if (roll < 0.76) prop = makeIceSpike(rng);
        else prop = makeSnowman();
      } else {
        if (roll < 0.34) prop = makeNetherFungus(rng > 0.52, rng);
        else if (roll < 0.56) prop = makeLavaPool(rng, animatedList);
        else if (roll < 0.78) prop = makeGlowstoneCluster(rng);
        else prop = makeNetherFire(rng, animatedList);
      }

      prop.position.set(x, -0.06, z);
      prop.rotation.y = Math.floor(rng() * 4) * (Math.PI / 2);
      group.add(prop);
    }

    // Guarantee at least one iconic landmark per biome at back-corner
    if (biomeId === 'desert') {
      var pyr = makePyramid(1.15);
      pyr.position.set(-(half + 3.0), -0.06, -(half + 3.0));
      group.add(pyr);
    } else if (biomeId === 'snowy') {
      var sp = makeIceSpike(rng);
      sp.scale.set(1.25, 1.35, 1.25);
      sp.position.set(half + 2.6, -0.06, -(half + 2.6));
      group.add(sp);
    } else if (biomeId === 'nether') {
      var lf = makeLavaPool(rng, animatedList);
      lf.scale.set(1.2, 1.0, 1.2);
      lf.position.set(-(half + 2.4), -0.06, -(half + 2.4));
      group.add(lf);
    }

    return group;
  }

  // ------------------------------------------------------------------------
  // BOARD BUILDER
  // ------------------------------------------------------------------------
  function tileToWorld(x, z, boardSize) {
    var offset = (boardSize - 1) / 2;
    return { x: x - offset, z: z - offset };
  }

  function createBiomeBoard(biomeName, boardSize) {
    var biomeId = normalizeBiome(biomeName);
    var cfg = BIOME_CONFIG[biomeId];
    var size = boardSize || 4;
    var root = new THREE.Group();
    root.name = 'bb3d-biome-' + biomeId + '-' + size;

    var texApi = global.BlockboardTextures3D;
    var texA = texApi.getTileTexture(cfg.tileA);
    var texB = texApi.getTileTexture(cfg.tileB);
    var texSide = texApi.getTileTexture(cfg.side);

    var sideMat = new THREE.MeshLambertMaterial({ map: texSide, flatShading: true });
    var topMatA = new THREE.MeshLambertMaterial({ map: texA, flatShading: true });
    var topMatB = new THREE.MeshLambertMaterial({ map: texB, flatShading: true });

    var tileHeight = 0.36;
    var tileGeom = boxGeom(0.985, tileHeight, 0.985);
    var hlGeom = boxGeom(0.94, 0.03, 0.94);

    var tileMeshes = [];
    var tilesByKey = {};
    var animatedList = [];

    for (var gz = 0; gz < size; gz++) {
      for (var gx = 0; gx < size; gx++) {
        var pos = tileToWorld(gx, gz, size);
        var isEven = ((gx + gz) % 2) === 0;
        var topMat = isEven ? topMatA : topMatB;
        // BoxGeometry material order: +x, -x, +y, -y, +z, -z
        var mats = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
        var mesh = new THREE.Mesh(tileGeom, mats);
        mesh.position.set(pos.x, -tileHeight / 2, pos.z);
        mesh.receiveShadow = true;
        mesh.castShadow = false;
        mesh.userData.isBoardTile = true;
        mesh.userData.gx = gx;
        mesh.userData.gz = gz;
        root.add(mesh);
        tileMeshes.push(mesh);

        // Per-tile crisp highlight slab (hidden until active)
        var hlMat = new THREE.MeshBasicMaterial({
          color: 0x2ed86c,
          transparent: true,
          opacity: 0.42
        });
        var hl = new THREE.Mesh(hlGeom, hlMat);
        hl.position.set(pos.x, 0.016, pos.z);
        hl.visible = false;
        hl.userData.gx = gx;
        hl.userData.gz = gz;
        root.add(hl);

        tilesByKey[gx + ',' + gz] = { gx: gx, gz: gz, mesh: mesh, highlight: hl, worldX: pos.x, worldZ: pos.z };
      }
    }

    // Solid stepped wooden/stone plinth border beneath the grid
    var boardSpan = size + 0.34;
    addBox(root, boardSpan, 0.46, boardSpan, cfg.plinthColor, 0, -0.56, 0, { noShadow: true });
    // Surrounding terrain apron for props
    var skirtSpan = size + 12.0;
    addBox(root, skirtSpan, 0.28, skirtSpan, cfg.skirtColor, 0, -0.20, 0, { noShadow: true });

    // Outer biome voxel props
    var propsGroup = buildPropsRing(biomeId, size, animatedList);
    root.add(propsGroup);

    var HIGHLIGHT_COLORS = {
      move: 0x2f8bff,
      attack: 0xff1f2f,
      select: 0xffd23f,
      hover: 0x3ee8ff,
      spawn: 0x52a8ff
    };

    function clearHighlights(kind) {
      for (var k in tilesByKey) {
        var entry = tilesByKey[k];
        if (!kind || entry.hlKind === kind) {
          entry.highlight.visible = false;
          entry.hlKind = null;
        }
      }
    }

    function setTileHighlight(gx, gz, kind) {
      var entry = tilesByKey[gx + ',' + gz];
      if (!entry) return;
      if (!kind) {
        entry.highlight.visible = false;
        entry.hlKind = null;
        return;
      }
      entry.hlKind = kind;
      entry.highlight.material.color.setHex(HIGHLIGHT_COLORS[kind] || 0xffffff);
      entry.highlight.material.opacity = kind === 'hover' ? 0.30 : kind === 'attack' ? 0.8 : 0.5;
      entry.highlight.visible = true;
    }

    function updateProps(t) {
      for (var i = 0; i < animatedList.length; i++) {
        var item = animatedList[i];
        if (item.type === 'lava') {
          item.mat.emissiveIntensity = 0.72 + Math.sin(t * 2.4 + item.phase) * 0.24;
        } else if (item.type === 'fire') {
          var s = 0.85 + Math.abs(Math.sin(t * 9.0 + item.phase)) * 0.35;
          item.meshes[0].scale.set(1, s, 1);
          item.meshes[1].scale.set(1, 0.8 + Math.abs(Math.cos(t * 11.0 + item.phase)) * 0.4, 1);
        }
      }
    }

    return {
      root: root,
      biomeId: biomeId,
      config: cfg,
      boardSize: size,
      tileMeshes: tileMeshes,
      tilesByKey: tilesByKey,
      tileToWorld: function (gx, gz) { return tileToWorld(gx, gz, size); },
      clearHighlights: clearHighlights,
      setTileHighlight: setTileHighlight,
      getTileHighlight: function (gx, gz) {
        var entry = tilesByKey[gx + ',' + gz];
        return entry ? (entry.hlKind || null) : null;
      },
      updateProps: updateProps
    };
  }

  global.BlockboardBiomes3D = {
    BIOME_CONFIG: BIOME_CONFIG,
    BIOME_LIST: ['garden', 'desert', 'snowy', 'nether'],
    BOARD_SIZES: [4, 5, 6, 10],
    sizeForPlayers: sizeForPlayers,
    normalizeBiome: normalizeBiome,
    tileToWorld: tileToWorld,
    createBiomeBoard: createBiomeBoard
  };
})(window);
