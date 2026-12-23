/* ==========================================================================
   BLOCKBOARD 3D OVERRIDE — All 35 Simplistic Cubic Voxel Mob Models
   Rodeo Stampede-inspired hard geometric voxel silhouettes (zero roundness).
   Feet rest cleanly at y = 0; models face +Z.
   ========================================================================== */
(function (global) {
  'use strict';

  var geomCache = {};

  function getBoxGeom(w, h, d) {
    var k = w.toFixed(3) + 'x' + h.toFixed(3) + 'x' + d.toFixed(3);
    if (!geomCache[k]) {
      geomCache[k] = new THREE.BoxGeometry(w, h, d);
    }
    return geomCache[k];
  }

  function makeMat(hex, opts) {
    opts = opts || {};
    var p = { color: hex, flatShading: true };
    if (opts.emissive !== undefined) {
      p.emissive = opts.emissive;
      p.emissiveIntensity = opts.ei !== undefined ? opts.ei : 0.85;
    }
    if (opts.opacity !== undefined && opts.opacity < 1) {
      p.transparent = true;
      p.opacity = opts.opacity;
    }
    var m = new THREE.MeshLambertMaterial(p);
    m.userData.baseColorHex = hex;
    m.userData.baseEmissiveHex = opts.emissive !== undefined ? opts.emissive : 0x000000;
    m.userData.baseEmissiveInt = opts.emissive !== undefined ? (opts.ei !== undefined ? opts.ei : 0.85) : 0;
    return m;
  }

  function addBox(parent, w, h, d, hex, x, y, z, opts) {
    var mesh = new THREE.Mesh(getBoxGeom(w, h, d), makeMat(hex, opts));
    mesh.position.set(x || 0, y || 0, z || 0);
    if (opts && opts.rx) mesh.rotation.x = opts.rx;
    if (opts && opts.ry) mesh.rotation.y = opts.ry;
    if (opts && opts.rz) mesh.rotation.z = opts.rz;
    mesh.castShadow = !(opts && opts.noShadow);
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addEyes(parent, eyeW, eyeH, spacingX, y, z, color, pupilColor) {
    addBox(parent, eyeW, eyeH, 0.03, color, -spacingX, y, z, { noShadow: true });
    addBox(parent, eyeW, eyeH, 0.03, color, spacingX, y, z, { noShadow: true });
    if (pupilColor !== undefined) {
      addBox(parent, eyeW * 0.55, eyeH * 0.65, 0.032, pupilColor, -spacingX, y, z + 0.008, { noShadow: true });
      addBox(parent, eyeW * 0.55, eyeH * 0.65, 0.032, pupilColor, spacingX, y, z + 0.008, { noShadow: true });
    }
  }

  function makeGroup(parent, x, y, z) {
    var g = new THREE.Group();
    g.position.set(x || 0, y || 0, z || 0);
    if (parent) parent.add(g);
    return g;
  }

  // Helper: standard 4-legged blocky animal builder
  function addQuadLegs(rig, w, h, d, xOff, zOff, hex) {
    var legs = [];
    var coords = [
      [-xOff, h / 2, zOff],
      [xOff, h / 2, zOff],
      [-xOff, h / 2, -zOff],
      [xOff, h / 2, -zOff]
    ];
    for (var i = 0; i < coords.length; i++) {
      var l = makeGroup(rig, coords[i][0], h, coords[i][2]);
      addBox(l, w, h, d, hex, 0, -h / 2, 0);
      legs.push(l);
    }
    return legs;
  }

  // Helper: standard biped base builder
  function addBipedLegs(rig, w, h, d, xOff, hex) {
    var legs = [];
    for (var i = 0; i < 2; i++) {
      var s = i === 0 ? -1 : 1;
      var l = makeGroup(rig, s * xOff, h, 0);
      addBox(l, w, h, d, hex, 0, -h / 2, 0);
      legs.push(l);
    }
    return legs;
  }

  // ------------------------------------------------------------------------
  // 35 DESIGN-ACCURATE VOXEL MOB BUILDERS
  // ------------------------------------------------------------------------
  var BUILDERS = {
    pig: function (rig, parts) {
      var pink = 0xf4a4b4, darkPink = 0xd97d91, snout = 0xe88ca0;
      parts.legs = addQuadLegs(rig, 0.14, 0.22, 0.14, 0.15, 0.18, pink);
      addBox(rig, 0.44, 0.34, 0.56, pink, 0, 0.37, 0);
      addBox(rig, 0.10, 0.10, 0.08, darkPink, 0, 0.42, -0.30); // tail
      var head = makeGroup(rig, 0, 0.45, 0.32);
      addBox(head, 0.34, 0.32, 0.32, pink, 0, 0, 0.06);
      addBox(head, 0.18, 0.12, 0.08, snout, 0, -0.05, 0.24);
      addBox(head, 0.04, 0.04, 0.02, 0x73303e, -0.045, -0.05, 0.285, { noShadow: true });
      addBox(head, 0.04, 0.04, 0.02, 0x73303e, 0.045, -0.05, 0.285, { noShadow: true });
      addEyes(head, 0.06, 0.05, 0.11, 0.03, 0.22, 0xffffff, 0x16161d);
      addBox(head, 0.09, 0.09, 0.06, darkPink, -0.17, 0.09, 0.04, { rz: 0.35 });
      addBox(head, 0.09, 0.09, 0.06, darkPink, 0.17, 0.09, 0.04, { rz: -0.35 });
      parts.head = head;
      return { anim: 'sway', primaryColor: pink, scale: 0.96 };
    },

    cow: function (rig, parts) {
      var brown = 0x5c3c28, white = 0xebe6dc, hoof = 0x261d18;
      parts.legs = addQuadLegs(rig, 0.14, 0.34, 0.14, 0.17, 0.20, brown);
      addBox(rig, 0.145, 0.08, 0.145, hoof, -0.17, 0.04, 0.20);
      addBox(rig, 0.145, 0.08, 0.145, hoof, 0.17, 0.04, 0.20);
      addBox(rig, 0.145, 0.08, 0.145, hoof, -0.17, 0.04, -0.20);
      addBox(rig, 0.145, 0.08, 0.145, hoof, 0.17, 0.04, -0.20);
      addBox(rig, 0.48, 0.42, 0.62, brown, 0, 0.54, 0);
      // Patches
      addBox(rig, 0.50, 0.18, 0.22, white, 0, 0.60, 0.08);
      addBox(rig, 0.24, 0.16, 0.24, white, 0.12, 0.67, -0.14);
      addBox(rig, 0.20, 0.07, 0.20, 0xf2b5c4, 0, 0.31, -0.14); // udder
      var head = makeGroup(rig, 0, 0.68, 0.36);
      addBox(head, 0.34, 0.32, 0.28, brown, 0, 0, 0.06);
      addBox(head, 0.22, 0.12, 0.07, 0xd8a6a6, 0, -0.09, 0.22);
      addBox(head, 0.04, 0.04, 0.02, 0x3b261b, -0.06, -0.08, 0.26, { noShadow: true });
      addBox(head, 0.04, 0.04, 0.02, 0x3b261b, 0.06, -0.08, 0.26, { noShadow: true });
      addEyes(head, 0.06, 0.06, 0.11, 0.04, 0.20, 0x16161d);
      addBox(head, 0.06, 0.13, 0.06, 0xd4cfc5, -0.18, 0.18, 0.04, { rz: 0.25 });
      addBox(head, 0.06, 0.13, 0.06, 0xd4cfc5, 0.18, 0.18, 0.04, { rz: -0.25 });
      parts.head = head;
      return { anim: 'sway', primaryColor: brown, scale: 0.94 };
    },

    chicken: function (rig, parts) {
      var white = 0xf5f5f5, beak = 0xf5b327, red = 0xd9383a;
      parts.legs = [
        addBox(rig, 0.05, 0.22, 0.05, beak, -0.09, 0.11, 0),
        addBox(rig, 0.05, 0.22, 0.05, beak, 0.09, 0.11, 0)
      ];
      addBox(rig, 0.10, 0.03, 0.12, beak, -0.09, 0.015, 0.03);
      addBox(rig, 0.10, 0.03, 0.12, beak, 0.09, 0.015, 0.03);
      addBox(rig, 0.34, 0.30, 0.38, white, 0, 0.34, 0);
      var wl = makeGroup(rig, -0.20, 0.42, 0);
      addBox(wl, 0.07, 0.20, 0.28, 0xe2e6eb, 0, -0.08, 0);
      var wr = makeGroup(rig, 0.20, 0.42, 0);
      addBox(wr, 0.07, 0.20, 0.28, 0xe2e6eb, 0, -0.08, 0);
      parts.wings = [wl, wr];
      var head = makeGroup(rig, 0, 0.56, 0.14);
      addBox(head, 0.22, 0.24, 0.20, white, 0, 0, 0);
      addBox(head, 0.10, 0.09, 0.12, beak, 0, -0.02, 0.14);
      addBox(head, 0.07, 0.08, 0.06, red, 0, -0.10, 0.12); // wattle
      addBox(head, 0.05, 0.08, 0.14, red, 0, 0.15, 0.02);  // comb
      addEyes(head, 0.04, 0.05, 0.08, 0.04, 0.10, 0x16161d);
      parts.head = head;
      return { anim: 'bounce', primaryColor: white, scale: 0.92 };
    },

    villager: function (rig, parts) {
      var robe = 0x734a2f, robeDark = 0x54341e, skin = 0xba8b6a;
      parts.legs = addBipedLegs(rig, 0.16, 0.34, 0.18, 0.09, robeDark);
      addBox(rig, 0.38, 0.44, 0.24, robe, 0, 0.56, 0);
      // Crossed arms
      var arms = makeGroup(rig, 0, 0.56, 0.12);
      addBox(arms, 0.44, 0.14, 0.16, robeDark, 0, 0, 0.04, { rx: 0.35 });
      parts.arms = [arms];
      var head = makeGroup(rig, 0, 0.96, 0);
      addBox(head, 0.30, 0.38, 0.28, skin, 0, 0, 0);
      addBox(head, 0.28, 0.04, 0.03, 0x3f291c, 0, 0.05, 0.15, { noShadow: true }); // unibrow
      addEyes(head, 0.05, 0.05, 0.08, -0.01, 0.14, 0xffffff, 0x2d7d46);
      addBox(head, 0.09, 0.16, 0.10, 0xa87654, 0, -0.10, 0.17); // big nose
      parts.head = head;
      return { anim: 'sway', primaryColor: robe, scale: 0.92 };
    },

    salmon: function (rig, parts) {
      var red = 0xd95f52, teal = 0x3c6f65, fin = 0xc77d70;
      var body = makeGroup(rig, 0, 0.52, 0);
      addBox(body, 0.20, 0.24, 0.30, teal, 0, 0, 0.26); // head
      addBox(body, 0.22, 0.26, 0.38, red, 0, 0, -0.05);
      addBox(body, 0.04, 0.12, 0.22, fin, 0, 0.18, -0.05); // dorsal
      addBox(body, 0.03, 0.10, 0.14, fin, -0.12, -0.08, 0.08, { rz: -0.5 });
      addBox(body, 0.03, 0.10, 0.14, fin, 0.12, -0.08, 0.08, { rz: 0.5 });
      var tail = makeGroup(body, 0, 0, -0.26);
      addBox(tail, 0.14, 0.18, 0.22, red, 0, 0, -0.09);
      addBox(tail, 0.04, 0.26, 0.16, fin, 0, 0, -0.24);
      addEyes(body, 0.04, 0.04, 0.10, 0.04, 0.33, 0xf3f5f8, 0x16161d);
      parts.tail = tail;
      parts.body = body;
      return { anim: 'swim', primaryColor: red, scale: 0.98 };
    },

    rabbit: function (rig, parts) {
      var fur = 0xd8c3a5, white = 0xf5f2ec, nose = 0xe88ca0;
      parts.legs = [
        addBox(rig, 0.11, 0.10, 0.24, 0xc4ae90, -0.12, 0.05, -0.02),
        addBox(rig, 0.11, 0.10, 0.24, 0xc4ae90, 0.12, 0.05, -0.02)
      ];
      addBox(rig, 0.32, 0.26, 0.36, fur, 0, 0.22, -0.02, { rx: -0.12 });
      addBox(rig, 0.11, 0.11, 0.11, white, 0, 0.22, -0.24); // fluffy tail
      addBox(rig, 0.08, 0.14, 0.08, fur, -0.09, 0.10, 0.14);
      addBox(rig, 0.08, 0.14, 0.08, fur, 0.09, 0.10, 0.14);
      var head = makeGroup(rig, 0, 0.42, 0.12);
      addBox(head, 0.24, 0.22, 0.22, fur, 0, 0, 0);
      addBox(head, 0.06, 0.04, 0.03, nose, 0, -0.04, 0.12, { noShadow: true });
      addEyes(head, 0.045, 0.045, 0.075, 0.02, 0.11, 0x2b1e16);
      var eL = makeGroup(head, -0.065, 0.12, -0.02);
      addBox(eL, 0.06, 0.22, 0.05, fur, 0, 0.10, 0);
      addBox(eL, 0.035, 0.15, 0.02, nose, 0, 0.10, 0.022, { noShadow: true });
      var eR = makeGroup(head, 0.065, 0.12, -0.02);
      addBox(eR, 0.06, 0.22, 0.05, fur, 0, 0.10, 0);
      addBox(eR, 0.035, 0.15, 0.02, nose, 0, 0.10, 0.022, { noShadow: true });
      parts.ears = [eL, eR];
      parts.head = head;
      return { anim: 'bounce', primaryColor: fur, scale: 0.94 };
    },

    llama: function (rig, parts) {
      var wool = 0xe8ddc8, carpet = 0x1ea896, gold = 0xf4c430;
      parts.legs = addQuadLegs(rig, 0.12, 0.40, 0.12, 0.14, 0.18, wool);
      addBox(rig, 0.40, 0.36, 0.56, wool, 0, 0.56, -0.02);
      // Colorful saddle carpet
      addBox(rig, 0.43, 0.24, 0.32, carpet, 0, 0.63, -0.04);
      addBox(rig, 0.44, 0.05, 0.33, gold, 0, 0.53, -0.04);
      var head = makeGroup(rig, 0, 0.86, 0.22);
      addBox(head, 0.20, 0.42, 0.20, wool, 0, -0.02, 0); // tall neck
      addBox(head, 0.24, 0.22, 0.24, wool, 0, 0.24, 0.04);
      addBox(head, 0.16, 0.12, 0.16, 0xcebca0, 0, 0.20, 0.20); // snout
      addEyes(head, 0.04, 0.04, 0.08, 0.28, 0.16, 0x1f1916);
      addBox(head, 0.06, 0.14, 0.05, wool, -0.08, 0.40, 0.02);
      addBox(head, 0.06, 0.14, 0.05, wool, 0.08, 0.40, 0.02);
      parts.head = head;
      return { anim: 'sway', primaryColor: wool, scale: 0.90 };
    },

    goat: function (rig, parts) {
      var wool = 0xeff2f5, horn = 0x4b4744;
      parts.legs = addQuadLegs(rig, 0.11, 0.30, 0.11, 0.14, 0.18, 0xccd2d9);
      addBox(rig, 0.38, 0.34, 0.52, wool, 0, 0.46, 0);
      addBox(rig, 0.08, 0.12, 0.08, wool, 0, 0.50, -0.28);
      var head = makeGroup(rig, 0, 0.62, 0.28);
      addBox(head, 0.24, 0.24, 0.34, wool, 0, 0, 0.06, { rx: 0.2 });
      addBox(head, 0.08, 0.12, 0.06, 0xd8dee6, 0, -0.17, 0.10); // beard
      addEyes(head, 0.06, 0.04, 0.09, 0.03, 0.21, 0xe8b83a, 0x141418);
      addBox(head, 0.055, 0.22, 0.055, horn, -0.075, 0.18, -0.02, { rx: -0.45 });
      addBox(head, 0.055, 0.22, 0.055, horn, 0.075, 0.18, -0.02, { rx: -0.45 });
      parts.head = head;
      return { anim: 'bounce', primaryColor: wool, scale: 0.92 };
    },

    panda: function (rig, parts) {
      var white = 0xf0f2f4, black = 0x1c1e24;
      parts.legs = addQuadLegs(rig, 0.17, 0.24, 0.17, 0.17, 0.20, black);
      addBox(rig, 0.50, 0.40, 0.58, white, 0, 0.42, 0);
      addBox(rig, 0.52, 0.34, 0.18, black, 0, 0.44, 0.16); // chest band
      addBox(rig, 0.10, 0.10, 0.08, white, 0, 0.38, -0.31);
      var head = makeGroup(rig, 0, 0.56, 0.34);
      addBox(head, 0.42, 0.34, 0.32, white, 0, 0, 0.06);
      // Black eye patches + white glints
      addBox(head, 0.11, 0.10, 0.03, black, -0.10, 0.03, 0.225, { noShadow: true });
      addBox(head, 0.11, 0.10, 0.03, black, 0.10, 0.03, 0.225, { noShadow: true });
      addBox(head, 0.04, 0.04, 0.032, 0xffffff, -0.10, 0.03, 0.23, { noShadow: true });
      addBox(head, 0.04, 0.04, 0.032, 0xffffff, 0.10, 0.03, 0.23, { noShadow: true });
      addBox(head, 0.10, 0.07, 0.05, black, 0, -0.08, 0.23);
      addBox(head, 0.10, 0.10, 0.06, black, -0.18, 0.18, 0.04);
      addBox(head, 0.10, 0.10, 0.06, black, 0.18, 0.18, 0.04);
      parts.head = head;
      return { anim: 'sway', primaryColor: white, scale: 0.90 };
    },

    nautilus: function (rig, parts) {
      var shell = 0xd9c2a3, stripe = 0x9c603e, hood = 0xe8cfb4;
      var body = makeGroup(rig, 0, 0.54, 0);
      // Stepped spiral cubic shell
      addBox(body, 0.34, 0.44, 0.44, shell, 0, 0.04, -0.04);
      addBox(body, 0.36, 0.14, 0.34, stripe, 0, 0.17, -0.04);
      addBox(body, 0.36, 0.10, 0.16, stripe, 0, -0.12, -0.14);
      addBox(body, 0.28, 0.20, 0.26, hood, 0, 0.08, 0.18);
      addEyes(body, 0.07, 0.07, 0.15, -0.02, 0.18, 0x1e2430, 0xffffff);
      var tents = [];
      for (var i = -1; i <= 1; i++) {
        var t = makeGroup(body, i * 0.08, -0.10, 0.18);
        addBox(t, 0.055, 0.24, 0.055, 0xc2937c, 0, -0.12, 0);
        tents.push(t);
      }
      parts.wings = tents;
      parts.body = body;
      return { anim: 'float', primaryColor: shell, scale: 0.96 };
    },

    camel: function (rig, parts) {
      var tan = 0xd4a45a, darkTan = 0xb5833d;
      parts.legs = addQuadLegs(rig, 0.11, 0.48, 0.11, 0.15, 0.22, darkTan);
      addBox(rig, 0.42, 0.30, 0.64, tan, 0, 0.62, 0);
      addBox(rig, 0.28, 0.20, 0.28, tan, 0, 0.84, -0.02); // hump
      var head = makeGroup(rig, 0, 0.64, 0.32);
      addBox(head, 0.20, 0.16, 0.26, tan, 0, -0.02, 0.12);
      addBox(head, 0.18, 0.36, 0.18, tan, 0, 0.18, 0.24);
      addBox(head, 0.22, 0.20, 0.34, tan, 0, 0.34, 0.34);
      addBox(head, 0.09, 0.05, 0.07, darkTan, -0.14, 0.38, 0.24);
      addBox(head, 0.09, 0.05, 0.07, darkTan, 0.14, 0.38, 0.24);
      addEyes(head, 0.05, 0.035, 0.08, 0.36, 0.46, 0x261d14);
      parts.head = head;
      return { anim: 'sway', primaryColor: tan, scale: 0.88 };
    },

    allay: function (rig, parts) {
      var cyan = 0x5be8ff, bright = 0xbef9ff;
      var body = makeGroup(rig, 0, 0.62, 0);
      addBox(body, 0.22, 0.26, 0.14, cyan, 0, -0.08, 0, { emissive: 0x25a9e0, ei: 0.45 });
      addBox(body, 0.18, 0.16, 0.10, 0x3ec8f0, 0, -0.22, -0.02, { emissive: 0x1a82b5, ei: 0.35, opacity: 0.88 });
      var head = makeGroup(body, 0, 0.16, 0);
      addBox(head, 0.28, 0.26, 0.26, cyan, 0, 0, 0, { emissive: 0x25a9e0, ei: 0.45 });
      addEyes(head, 0.06, 0.08, 0.07, -0.01, 0.13, bright);
      var wl = makeGroup(body, -0.11, 0.0, -0.06);
      addBox(wl, 0.28, 0.18, 0.03, bright, -0.14, 0.02, -0.04, { opacity: 0.72, emissive: 0x5be8ff, ei: 0.35 });
      var wr = makeGroup(body, 0.11, 0.0, -0.06);
      addBox(wr, 0.28, 0.18, 0.03, bright, 0.14, 0.02, -0.04, { opacity: 0.72, emissive: 0x5be8ff, ei: 0.35 });
      parts.wings = [wl, wr];
      parts.head = head;
      parts.body = body;
      return { anim: 'float', primaryColor: cyan, scale: 0.96 };
    },

    zombie: function (rig, parts) {
      var green = 0x5f8f54, shirt = 0x2d9ba8, pants = 0x363e82;
      parts.legs = addBipedLegs(rig, 0.15, 0.38, 0.15, 0.085, pants);
      addBox(rig, 0.36, 0.38, 0.20, shirt, 0, 0.56, 0);
      var aL = makeGroup(rig, -0.24, 0.68, 0);
      addBox(aL, 0.13, 0.13, 0.38, green, 0, 0, 0.16);
      var aR = makeGroup(rig, 0.24, 0.68, 0);
      addBox(aR, 0.13, 0.13, 0.38, green, 0, 0, 0.16);
      parts.arms = [aL, aR];
      var head = makeGroup(rig, 0, 0.90, 0);
      addBox(head, 0.32, 0.32, 0.32, green, 0, 0, 0);
      addEyes(head, 0.07, 0.045, 0.08, 0.01, 0.16, 0x1a2618);
      addBox(head, 0.12, 0.04, 0.03, 0x2d4a26, 0, -0.07, 0.16, { noShadow: true });
      parts.head = head;
      return { anim: 'sway', primaryColor: green, scale: 0.92 };
    },

    creeper: function (rig, parts) {
      var lime = 0x52bd48, dark = 0x111411;
      parts.legs = addQuadLegs(rig, 0.16, 0.20, 0.16, 0.10, 0.14, lime);
      addBox(rig, 0.34, 0.54, 0.22, lime, 0, 0.45, 0);
      var head = makeGroup(rig, 0, 0.88, 0);
      addBox(head, 0.36, 0.36, 0.36, lime, 0, 0, 0);
      // Iconic creeper face
      addBox(head, 0.08, 0.08, 0.03, dark, -0.085, 0.05, 0.185, { noShadow: true });
      addBox(head, 0.08, 0.08, 0.03, dark, 0.085, 0.05, 0.185, { noShadow: true });
      addBox(head, 0.08, 0.10, 0.03, dark, 0, -0.04, 0.185, { noShadow: true });
      addBox(head, 0.16, 0.08, 0.03, dark, 0, -0.08, 0.185, { noShadow: true });
      addBox(head, 0.05, 0.07, 0.03, dark, -0.06, -0.12, 0.185, { noShadow: true });
      addBox(head, 0.05, 0.07, 0.03, dark, 0.06, -0.12, 0.185, { noShadow: true });
      parts.head = head;
      return { anim: 'pulse', primaryColor: lime, scale: 0.92 };
    },

    spider: function (rig, parts) {
      var bodyHex = 0x2d2624, red = 0xe82a2a;
      addBox(rig, 0.44, 0.28, 0.44, bodyHex, 0, 0.26, -0.16);
      var head = makeGroup(rig, 0, 0.26, 0.20);
      addBox(head, 0.30, 0.24, 0.28, 0x3b312d, 0, 0, 0);
      // Red eyes cluster
      addBox(head, 0.05, 0.05, 0.03, red, -0.09, 0.03, 0.145, { emissive: red, ei: 0.9, noShadow: true });
      addBox(head, 0.05, 0.05, 0.03, red, 0.09, 0.03, 0.145, { emissive: red, ei: 0.9, noShadow: true });
      addBox(head, 0.04, 0.04, 0.03, red, -0.035, 0.01, 0.145, { emissive: red, ei: 0.9, noShadow: true });
      addBox(head, 0.04, 0.04, 0.03, red, 0.035, 0.01, 0.145, { emissive: red, ei: 0.9, noShadow: true });
      var legs = [];
      for (var side = -1; side <= 1; side += 2) {
        for (var i = 0; i < 4; i++) {
          var ang = (i - 1.5) * 0.34;
          var leg = makeGroup(rig, side * 0.18, 0.24, -0.04 + (1.5 - i) * 0.10);
          addBox(leg, 0.28, 0.06, 0.06, 0x1e1917, side * 0.13, 0.05, 0, { rz: side * 0.42 });
          addBox(leg, 0.06, 0.24, 0.06, 0x1e1917, side * 0.26, -0.09, 0, { rz: side * -0.18 });
          leg.rotation.y = side * ang;
          legs.push(leg);
        }
      }
      parts.legs = legs;
      parts.head = head;
      return { anim: 'scurry', primaryColor: bodyHex, scale: 0.92 };
    },

    warden: function (rig, parts) {
      var slate = 0x172b34, bone = 0xd2cfb8, cyan = 0x26e8e8;
      parts.legs = addBipedLegs(rig, 0.20, 0.38, 0.20, 0.16, slate);
      addBox(rig, 0.62, 0.56, 0.34, slate, 0, 0.66, 0);
      // Glowing ribcage core
      addBox(rig, 0.32, 0.28, 0.05, 0x0b161b, 0, 0.66, 0.165, { noShadow: true });
      var core = addBox(rig, 0.22, 0.18, 0.06, cyan, 0, 0.66, 0.18, { emissive: cyan, ei: 1.0, noShadow: true });
      parts.glow = core;
      // Huge arms
      var aL = makeGroup(rig, -0.42, 0.84, 0);
      addBox(aL, 0.20, 0.66, 0.22, 0x213b47, 0, -0.26, 0.04);
      var aR = makeGroup(rig, 0.42, 0.84, 0);
      addBox(aR, 0.20, 0.66, 0.22, 0x213b47, 0, -0.26, 0.04);
      parts.arms = [aL, aR];
      var head = makeGroup(rig, 0, 1.08, 0);
      addBox(head, 0.46, 0.36, 0.32, bone, 0, 0, 0);
      addBox(head, 0.48, 0.14, 0.34, slate, 0, 0.12, -0.01);
      // Sculpt antlers / tendrils
      addBox(head, 0.08, 0.22, 0.06, cyan, -0.26, 0.14, 0.02, { emissive: 0x168d94, ei: 0.75, rz: 0.38 });
      addBox(head, 0.08, 0.22, 0.06, cyan, 0.26, 0.14, 0.02, { emissive: 0x168d94, ei: 0.75, rz: -0.38 });
      addBox(head, 0.20, 0.07, 0.04, 0x0b161b, 0, -0.06, 0.165, { noShadow: true });
      parts.head = head;
      return { anim: 'pulse', primaryColor: slate, scale: 0.86 };
    },

    vampire: function (rig, parts) {
      var suit = 0x1e1a24, cape = 0x7d1729, skin = 0xd6d2e0, red = 0xff2f4a;
      parts.legs = addBipedLegs(rig, 0.13, 0.34, 0.14, 0.08, 0x141118);
      addBox(rig, 0.34, 0.40, 0.19, suit, 0, 0.56, 0);
      // High collar cape
      var cp = makeGroup(rig, 0, 0.66, -0.10);
      addBox(cp, 0.46, 0.62, 0.06, cape, 0, -0.20, -0.03);
      addBox(cp, 0.42, 0.18, 0.10, suit, 0, 0.14, 0.02);
      parts.wings = [cp];
      var head = makeGroup(rig, 0, 0.90, 0);
      addBox(head, 0.28, 0.30, 0.26, skin, 0, 0, 0);
      addBox(head, 0.30, 0.10, 0.28, 0x15121a, 0, 0.14, -0.01); // slicked hair
      addEyes(head, 0.055, 0.045, 0.075, 0.02, 0.135, red);
      addBox(head, 0.03, 0.05, 0.03, 0xffffff, -0.045, -0.07, 0.138, { noShadow: true });
      addBox(head, 0.03, 0.05, 0.03, 0xffffff, 0.045, -0.07, 0.138, { noShadow: true });
      parts.head = head;
      return { anim: 'float', primaryColor: cape, scale: 0.94 };
    },

    camel_husk: function (rig, parts) {
      var husk = 0x7c7458, bone = 0xcac3a8, wrap = 0x998e70;
      parts.legs = addQuadLegs(rig, 0.10, 0.46, 0.10, 0.15, 0.22, 0x5c5541);
      addBox(rig, 0.40, 0.28, 0.62, husk, 0, 0.60, 0);
      // Ribcage stripes + tattered bandage
      addBox(rig, 0.42, 0.06, 0.07, bone, 0, 0.66, 0.12);
      addBox(rig, 0.42, 0.06, 0.07, bone, 0, 0.66, -0.02);
      addBox(rig, 0.42, 0.06, 0.07, bone, 0, 0.66, -0.16);
      addBox(rig, 0.26, 0.18, 0.26, wrap, 0, 0.80, -0.02);
      var head = makeGroup(rig, 0, 0.62, 0.30);
      addBox(head, 0.18, 0.14, 0.24, husk, 0, -0.02, 0.12);
      addBox(head, 0.16, 0.34, 0.16, husk, 0, 0.18, 0.24);
      addBox(head, 0.22, 0.20, 0.32, husk, 0, 0.33, 0.34);
      addEyes(head, 0.05, 0.04, 0.08, 0.36, 0.45, 0xd8f052);
      parts.head = head;
      return { anim: 'twitch', primaryColor: husk, scale: 0.88 };
    },

    zombie_nautilus: function (rig, parts) {
      var moss = 0x526e51, rot = 0x38523d, glow = 0x9cf048;
      var body = makeGroup(rig, 0, 0.54, 0);
      addBox(body, 0.34, 0.44, 0.44, moss, 0, 0.04, -0.04);
      addBox(body, 0.36, 0.14, 0.30, rot, 0, 0.16, -0.06);
      addBox(body, 0.28, 0.20, 0.26, 0x628c5c, 0, 0.08, 0.18);
      addEyes(body, 0.07, 0.06, 0.15, -0.02, 0.18, glow);
      var tents = [];
      for (var i = -1; i <= 1; i++) {
        var t = makeGroup(body, i * 0.08, -0.10, 0.18);
        addBox(t, 0.055, 0.24, 0.055, 0x456b43, 0, -0.12, 0);
        tents.push(t);
      }
      parts.wings = tents;
      parts.body = body;
      return { anim: 'float', primaryColor: moss, scale: 0.96 };
    },

    piglin: function (rig, parts) {
      var skin = 0xe8a496, leather = 0x523426, gold = 0xf5c336;
      parts.legs = addBipedLegs(rig, 0.14, 0.34, 0.14, 0.08, leather);
      addBox(rig, 0.34, 0.36, 0.20, leather, 0, 0.52, 0);
      addBox(rig, 0.14, 0.09, 0.22, gold, 0, 0.40, 0.01); // gold buckle
      var aR = makeGroup(rig, 0.24, 0.66, 0);
      addBox(aR, 0.12, 0.30, 0.12, skin, 0, -0.10, 0.04);
      addBox(aR, 0.05, 0.42, 0.09, gold, 0, -0.12, 0.24, { rx: 1.0 }); // gold sword
      var aL = makeGroup(rig, -0.24, 0.66, 0);
      addBox(aL, 0.12, 0.30, 0.12, skin, 0, -0.10, 0);
      parts.arms = [aL, aR];
      var head = makeGroup(rig, 0, 0.86, 0);
      addBox(head, 0.34, 0.30, 0.28, skin, 0, 0, 0);
      addBox(head, 0.16, 0.11, 0.07, 0xd48577, 0, -0.05, 0.17);
      addBox(head, 0.04, 0.07, 0.04, 0xfff5db, -0.09, -0.07, 0.17); // tusks
      addBox(head, 0.04, 0.07, 0.04, 0xfff5db, 0.09, -0.07, 0.17);
      addEyes(head, 0.045, 0.045, 0.08, 0.03, 0.145, 0x16161d, 0xffffff);
      addBox(head, 0.09, 0.18, 0.05, 0xcf8476, -0.20, 0.01, 0.02, { rz: 0.35 });
      addBox(head, 0.09, 0.18, 0.05, 0xcf8476, 0.20, 0.01, 0.02, { rz: -0.35 });
      parts.head = head;
      return { anim: 'sway', primaryColor: skin, scale: 0.94 };
    },

    piglin_brute: function (rig, parts) {
      var skin = 0xd68c7c, armor = 0x241e21, gold = 0xf7be2a;
      parts.legs = addBipedLegs(rig, 0.16, 0.36, 0.16, 0.10, armor);
      addBox(rig, 0.44, 0.40, 0.24, armor, 0, 0.56, 0);
      addBox(rig, 0.46, 0.10, 0.26, gold, 0, 0.68, 0); // shoulder trim
      var aR = makeGroup(rig, 0.30, 0.70, 0);
      addBox(aR, 0.14, 0.34, 0.14, skin, 0, -0.10, 0.06);
      // Golden Battleaxe
      addBox(aR, 0.05, 0.46, 0.05, 0x5c3c24, 0, -0.06, 0.24, { rx: 1.05 });
      addBox(aR, 0.06, 0.20, 0.18, gold, 0, 0.08, 0.38, { rx: 0.35 });
      var aL = makeGroup(rig, -0.30, 0.70, 0);
      addBox(aL, 0.14, 0.34, 0.14, skin, 0, -0.10, 0);
      parts.arms = [aL, aR];
      var head = makeGroup(rig, 0, 0.92, 0);
      addBox(head, 0.36, 0.32, 0.30, skin, 0, 0, 0);
      addBox(head, 0.18, 0.12, 0.07, 0xb86f60, 0, -0.05, 0.18);
      addBox(head, 0.045, 0.08, 0.045, 0xfff5db, -0.10, -0.08, 0.18);
      addBox(head, 0.045, 0.08, 0.045, 0xfff5db, 0.10, -0.08, 0.18);
      addEyes(head, 0.05, 0.045, 0.085, 0.04, 0.155, 0xffffff, 0x261212);
      addBox(head, 0.10, 0.19, 0.05, 0xb86f60, -0.21, 0.01, 0.02, { rz: 0.35 });
      addBox(head, 0.10, 0.19, 0.05, 0xb86f60, 0.21, 0.01, 0.02, { rz: -0.35 });
      parts.head = head;
      return { anim: 'sway', primaryColor: armor, scale: 0.92 };
    },

    zombified_piglin: function (rig, parts) {
      var rot = 0x628c4e, skin = 0xde9a8e, leather = 0x523426, gold = 0xf5c336;
      parts.legs = addBipedLegs(rig, 0.14, 0.34, 0.14, 0.08, leather);
      addBox(rig, 0.34, 0.36, 0.20, rot, 0, 0.52, 0);
      addBox(rig, 0.35, 0.14, 0.21, leather, 0, 0.42, 0);
      var aR = makeGroup(rig, 0.24, 0.66, 0);
      addBox(aR, 0.12, 0.12, 0.34, rot, 0, 0, 0.15);
      addBox(aR, 0.05, 0.38, 0.08, gold, 0, 0.10, 0.30, { rx: 0.2 });
      var aL = makeGroup(rig, -0.24, 0.66, 0);
      addBox(aL, 0.12, 0.12, 0.34, skin, 0, 0, 0.15);
      parts.arms = [aL, aR];
      var head = makeGroup(rig, 0, 0.86, 0);
      addBox(head, 0.34, 0.30, 0.28, skin, 0, 0, 0);
      // Exposed rotting green + ivory skull side
      addBox(head, 0.16, 0.28, 0.29, rot, 0.095, 0.01, 0.005);
      addBox(head, 0.10, 0.09, 0.04, 0xe8e2cc, 0.11, -0.05, 0.145, { noShadow: true });
      addEyes(head, 0.05, 0.045, 0.08, 0.03, 0.15, 0x16161d, 0xffffff);
      parts.head = head;
      return { anim: 'twitch', primaryColor: rot, scale: 0.94 };
    },

    witch: function (rig, parts) {
      var purple = 0x52306b, skin = 0xb5917a, hat = 0x1d1b24, potion = 0x3bf08c;
      parts.legs = addBipedLegs(rig, 0.15, 0.32, 0.16, 0.08, 0x341c45);
      addBox(rig, 0.38, 0.44, 0.24, purple, 0, 0.54, 0);
      addBox(rig, 0.42, 0.14, 0.16, 0x3d2252, 0, 0.58, 0.14, { rx: 0.3 });
      // Glowing potion flask in hand
      addBox(rig, 0.12, 0.14, 0.12, potion, 0.18, 0.64, 0.24, { emissive: 0x1ba85a, ei: 0.85 });
      var head = makeGroup(rig, 0, 0.92, 0);
      addBox(head, 0.30, 0.34, 0.28, skin, 0, 0, 0);
      addBox(head, 0.09, 0.16, 0.10, 0x9c765e, 0, -0.08, 0.17);
      addEyes(head, 0.05, 0.045, 0.075, 0.02, 0.145, 0x261233);
      // Tall crooked wizard hat
      addBox(head, 0.46, 0.05, 0.46, hat, 0, 0.18, 0);
      addBox(head, 0.30, 0.16, 0.30, purple, 0, 0.28, -0.02);
      addBox(head, 0.20, 0.16, 0.20, hat, 0, 0.42, -0.06, { rx: -0.18 });
      addBox(head, 0.11, 0.12, 0.11, hat, 0, 0.54, -0.12, { rx: -0.35 });
      addBox(head, 0.09, 0.07, 0.04, 0x38d97c, 0, 0.24, 0.15, { noShadow: true });
      parts.head = head;
      return { anim: 'sway', primaryColor: purple, scale: 0.90 };
    },

    large_slime: function (rig, parts) {
      var green = 0x62d952, core = 0x2d8f28;
      var body = makeGroup(rig, 0, 0.36, 0);
      addBox(body, 0.72, 0.72, 0.72, green, 0, 0, 0, { opacity: 0.70, emissive: 0x1e6b1b, ei: 0.25 });
      addBox(body, 0.44, 0.44, 0.44, core, 0, -0.02, -0.02);
      addBox(body, 0.12, 0.12, 0.08, 0x142613, -0.16, 0.10, 0.32, { noShadow: true });
      addBox(body, 0.12, 0.12, 0.08, 0x142613, 0.16, 0.10, 0.32, { noShadow: true });
      addBox(body, 0.08, 0.08, 0.07, 0x142613, 0, -0.12, 0.32, { noShadow: true });
      parts.body = body;
      return { anim: 'bounce', primaryColor: green, scale: 0.95 };
    },

    tropical_slime: function (rig, parts) {
      var aqua = 0x24d1cc, coral = 0xff774a, gold = 0xffd24c;
      var body = makeGroup(rig, 0, 0.30, 0);
      addBox(body, 0.56, 0.56, 0.56, aqua, 0, 0, 0, { opacity: 0.68, emissive: 0x107a7c, ei: 0.30 });
      addBox(body, 0.32, 0.32, 0.32, coral, 0, -0.02, -0.02);
      addBox(body, 0.12, 0.09, 0.06, gold, 0.05, 0.05, 0.08); // tiny tropical fish speck
      addBox(body, 0.10, 0.10, 0.06, 0x0b2d30, -0.12, 0.08, 0.25, { noShadow: true });
      addBox(body, 0.10, 0.10, 0.06, 0x0b2d30, 0.12, 0.08, 0.25, { noShadow: true });
      parts.body = body;
      return { anim: 'bounce', primaryColor: aqua, scale: 0.95 };
    },

    pillager: function (rig, parts) {
      var gray = 0x929b9c, coat = 0x3d3834, red = 0x992e2e;
      parts.legs = addBipedLegs(rig, 0.15, 0.34, 0.15, 0.085, 0x26292e);
      addBox(rig, 0.36, 0.40, 0.22, coat, 0, 0.54, 0);
      addBox(rig, 0.38, 0.10, 0.24, red, 0, 0.44, 0); // sash
      var aR = makeGroup(rig, 0.22, 0.64, 0.08);
      addBox(aR, 0.12, 0.12, 0.30, coat, 0, 0, 0.12);
      // Crossbow
      addBox(aR, 0.38, 0.06, 0.06, 0x6b472b, -0.08, 0.01, 0.32);
      addBox(aR, 0.06, 0.06, 0.30, 0x80878f, -0.08, 0.01, 0.26);
      parts.arms = [aR];
      var head = makeGroup(rig, 0, 0.92, 0);
      addBox(head, 0.30, 0.36, 0.28, gray, 0, 0, 0);
      addBox(head, 0.28, 0.045, 0.03, 0x26292e, 0, 0.05, 0.15, { noShadow: true });
      addEyes(head, 0.05, 0.05, 0.075, -0.01, 0.14, 0x16161d);
      addBox(head, 0.09, 0.15, 0.10, 0x7a8284, 0, -0.10, 0.17);
      parts.head = head;
      return { anim: 'sway', primaryColor: gray, scale: 0.92 };
    },

    evoker: function (rig, parts) {
      var gray = 0x8c9496, coat = 0x23252b, gold = 0xf2b72c, emerald = 0x2ee678;
      parts.legs = addBipedLegs(rig, 0.15, 0.32, 0.16, 0.085, 0x191a1f);
      addBox(rig, 0.40, 0.46, 0.24, coat, 0, 0.54, 0);
      addBox(rig, 0.42, 0.08, 0.26, gold, 0, 0.38, 0);
      addBox(rig, 0.10, 0.42, 0.26, gold, 0, 0.54, 0);
      // Raised casting arms + floating spark cube
      var aL = makeGroup(rig, -0.26, 0.72, 0);
      addBox(aL, 0.12, 0.34, 0.12, coat, 0, 0.12, 0.08, { rx: -0.5 });
      var aR = makeGroup(rig, 0.26, 0.72, 0);
      addBox(aR, 0.12, 0.34, 0.12, coat, 0, 0.12, 0.08, { rx: -0.5 });
      var spark = addBox(rig, 0.14, 0.14, 0.14, emerald, 0, 1.04, 0.26, { emissive: emerald, ei: 1.0, noShadow: true });
      parts.arms = [aL, aR];
      parts.glow = spark;
      var head = makeGroup(rig, 0, 0.94, 0);
      addBox(head, 0.30, 0.36, 0.28, gray, 0, 0, 0);
      addBox(head, 0.28, 0.045, 0.03, 0x1c1d21, 0, 0.05, 0.15, { noShadow: true });
      addEyes(head, 0.05, 0.05, 0.075, -0.01, 0.14, 0x26e692);
      addBox(head, 0.09, 0.15, 0.10, 0x767f82, 0, -0.10, 0.17);
      parts.head = head;
      return { anim: 'float', primaryColor: coat, scale: 0.92 };
    },

    creaking_heart: function (rig, parts) {
      var bark = 0x5c5b59, darkBark = 0x3b3a38, orange = 0xff7b1c;
      var body = makeGroup(rig, 0, 0.42, 0);
      // Heavy outer split bark logs
      addBox(body, 0.62, 0.78, 0.62, bark, 0, 0, 0);
      addBox(body, 0.64, 0.18, 0.64, darkBark, 0, 0.30, 0);
      addBox(body, 0.64, 0.18, 0.64, darkBark, 0, -0.30, 0);
      // Pulsing orange resin core & cracks
      var core = addBox(body, 0.46, 0.34, 0.65, orange, 0, 0, 0, { emissive: orange, ei: 1.0, noShadow: true });
      addBox(body, 0.65, 0.10, 0.14, orange, 0, 0.04, 0.06, { emissive: orange, ei: 0.9, noShadow: true });
      parts.glow = core;
      parts.body = body;
      return { anim: 'twitch', primaryColor: orange, scale: 0.92 };
    },

    enderman: function (rig, parts) {
      var blk = 0x16161c, mag = 0xd84dff;
      parts.legs = addBipedLegs(rig, 0.08, 0.62, 0.08, 0.09, blk);
      addBox(rig, 0.28, 0.38, 0.14, blk, 0, 0.80, 0);
      var aL = makeGroup(rig, -0.20, 0.96, 0);
      addBox(aL, 0.075, 0.66, 0.075, blk, 0, -0.30, 0);
      var aR = makeGroup(rig, 0.20, 0.96, 0);
      addBox(aR, 0.075, 0.66, 0.075, blk, 0, -0.30, 0);
      parts.arms = [aL, aR];
      var head = makeGroup(rig, 0, 1.15, 0);
      addBox(head, 0.28, 0.28, 0.28, blk, 0, 0, 0);
      addEyes(head, 0.08, 0.038, 0.075, 0.01, 0.145, mag);
      parts.head = head;
      return { anim: 'shimmer', primaryColor: mag, scale: 0.88 };
    },

    small_slime: function (rig, parts) {
      var green = 0x76e85c, core = 0x2e9e27;
      var body = makeGroup(rig, 0, 0.20, 0);
      addBox(body, 0.38, 0.38, 0.38, green, 0, 0, 0, { opacity: 0.72, emissive: 0x1c6b1a, ei: 0.25 });
      addBox(body, 0.22, 0.22, 0.22, core, 0, -0.02, -0.02);
      addBox(body, 0.07, 0.07, 0.05, 0x112410, -0.08, 0.05, 0.17, { noShadow: true });
      addBox(body, 0.07, 0.07, 0.05, 0x112410, 0.08, 0.05, 0.17, { noShadow: true });
      parts.body = body;
      return { anim: 'bounce', primaryColor: green, scale: 0.98 };
    },

    vex: function (rig, parts) {
      var pale = 0x8ea7ba, glow = 0x52f2ff;
      var body = makeGroup(rig, 0, 0.62, 0);
      addBox(body, 0.20, 0.22, 0.14, pale, 0, -0.06, 0);
      addBox(body, 0.14, 0.14, 0.10, 0x627c91, 0, -0.20, -0.03, { opacity: 0.85 });
      var head = makeGroup(body, 0, 0.14, 0);
      addBox(head, 0.24, 0.24, 0.24, pale, 0, 0, 0);
      addEyes(head, 0.06, 0.045, 0.06, 0.01, 0.125, glow);
      // Oversized translucent wings
      var wl = makeGroup(body, -0.10, 0.02, -0.08);
      addBox(wl, 0.34, 0.20, 0.03, 0xd8f3ff, -0.17, 0.02, -0.03, { opacity: 0.62, emissive: 0x3ec8f0, ei: 0.25 });
      var wr = makeGroup(body, 0.10, 0.02, -0.08);
      addBox(wr, 0.34, 0.20, 0.03, 0xd8f3ff, 0.17, 0.02, -0.03, { opacity: 0.62, emissive: 0x3ec8f0, ei: 0.25 });
      // Tiny iron sword
      addBox(body, 0.045, 0.32, 0.07, 0xcad6e0, 0.18, -0.08, 0.18, { rx: 0.75 });
      parts.wings = [wl, wr];
      parts.head = head;
      parts.body = body;
      return { anim: 'float', primaryColor: pale, scale: 0.96 };
    },

    creaking: function (rig, parts) {
      var bark = 0x5c5b59, dark = 0x363432, orange = 0xff7b1c;
      parts.legs = [
        addBox(rig, 0.09, 0.56, 0.09, dark, -0.11, 0.28, 0),
        addBox(rig, 0.09, 0.64, 0.09, bark, 0.12, 0.32, 0)
      ];
      addBox(rig, 0.30, 0.42, 0.20, bark, 0, 0.72, 0, { rz: 0.08 });
      var core = addBox(rig, 0.12, 0.16, 0.06, orange, 0.02, 0.72, 0.10, { emissive: orange, ei: 0.9, noShadow: true });
      parts.glow = core;
      var aL = makeGroup(rig, -0.22, 0.88, 0);
      addBox(aL, 0.09, 0.58, 0.09, bark, 0, -0.24, 0.05, { rx: -0.2 });
      var aR = makeGroup(rig, 0.22, 0.94, 0);
      addBox(aR, 0.09, 0.68, 0.09, dark, 0, -0.28, 0.02, { rx: -0.35 });
      parts.arms = [aL, aR];
      var head = makeGroup(rig, 0.02, 1.08, 0.02);
      addBox(head, 0.28, 0.30, 0.24, bark, 0, 0, 0, { rz: -0.09 });
      // Three eerie glowing orange slit eyes
      addBox(head, 0.07, 0.03, 0.03, orange, -0.06, 0.06, 0.125, { emissive: orange, ei: 1.0, noShadow: true });
      addBox(head, 0.07, 0.03, 0.03, orange, 0.07, 0.02, 0.125, { emissive: orange, ei: 1.0, noShadow: true });
      addBox(head, 0.06, 0.03, 0.03, orange, -0.02, -0.05, 0.125, { emissive: orange, ei: 1.0, noShadow: true });
      parts.head = head;
      return { anim: 'twitch', primaryColor: bark, scale: 0.90 };
    },

    blub: function (rig, parts) {
      var bodyHex = 0x5ea6ff, belly = 0xb5e2ff, cheek = 0xff8ab8;
      var body = makeGroup(rig, 0, 0.30, 0);
      addBox(body, 0.52, 0.44, 0.46, bodyHex, 0, 0, 0, { opacity: 0.88, emissive: 0x1b529e, ei: 0.2 });
      addBox(body, 0.36, 0.22, 0.08, belly, 0, -0.08, 0.22, { noShadow: true });
      // Flippers
      addBox(body, 0.16, 0.08, 0.16, 0x3b80db, -0.32, -0.14, 0.02, { rz: 0.3 });
      addBox(body, 0.16, 0.08, 0.16, 0x3b80db, 0.32, -0.14, 0.02, { rz: -0.3 });
      addBox(body, 0.08, 0.12, 0.12, 0x3b80db, 0, 0.24, -0.04); // cute head tuft
      addEyes(body, 0.10, 0.10, 0.13, 0.08, 0.225, 0x121824, 0xffffff);
      addBox(body, 0.07, 0.04, 0.03, cheek, -0.18, -0.02, 0.23, { noShadow: true });
      addBox(body, 0.07, 0.04, 0.03, cheek, 0.18, -0.02, 0.23, { noShadow: true });
      parts.body = body;
      return { anim: 'bounce', primaryColor: bodyHex, scale: 0.96 };
    },

    harmonizer: function (rig, parts) {
      var ivory = 0xf2ebd9, gold = 0xf7be36, teal = 0x2de0c8;
      var body = makeGroup(rig, 0, 0.62, 0);
      var core = addBox(body, 0.26, 0.26, 0.26, teal, 0, 0, 0, { emissive: teal, ei: 0.85 });
      addBox(body, 0.32, 0.08, 0.32, ivory, 0, 0.22, 0);
      addBox(body, 0.32, 0.08, 0.32, ivory, 0, -0.22, 0);
      // Orbiting tuning bars made of thin crisp cubes
      var ring = makeGroup(body, 0, 0, 0);
      for (var i = 0; i < 4; i++) {
        var ang = i * (Math.PI / 2);
        addBox(ring, 0.09, 0.22, 0.09, gold, Math.cos(ang) * 0.32, 0, Math.sin(ang) * 0.32, { emissive: 0x996d10, ei: 0.4 });
      }
      parts.orbit = ring;
      parts.glow = core;
      parts.body = body;
      return { anim: 'float', primaryColor: teal, scale: 0.94 };
    },

    singer: function (rig, parts) {
      var plum = 0x623596, gold = 0xf7cc48, cream = 0xfff3db;
      var body = makeGroup(rig, 0, 0.56, 0);
      addBox(body, 0.34, 0.44, 0.24, plum, 0, -0.10, 0);
      addBox(body, 0.46, 0.14, 0.30, 0x452070, 0, 0.08, 0); // mantle
      var head = makeGroup(body, 0, 0.30, 0);
      addBox(head, 0.28, 0.28, 0.26, cream, 0, 0, 0);
      addBox(head, 0.10, 0.10, 0.04, 0x2a1442, 0, -0.05, 0.135, { noShadow: true }); // open choir mouth
      addEyes(head, 0.05, 0.04, 0.075, 0.04, 0.135, 0x2a1442);
      // Floating golden musical chime cubes around head
      var chimes = makeGroup(head, 0, 0.06, 0);
      addBox(chimes, 0.08, 0.08, 0.08, gold, -0.26, 0.12, 0.10, { emissive: gold, ei: 0.85 });
      addBox(chimes, 0.06, 0.10, 0.06, gold, 0.28, 0.18, -0.04, { emissive: gold, ei: 0.85 });
      addBox(chimes, 0.07, 0.07, 0.07, 0x3ee8ff, 0.02, 0.28, -0.14, { emissive: 0x3ee8ff, ei: 0.85 });
      parts.orbit = chimes;
      parts.head = head;
      parts.body = body;
      return { anim: 'float', primaryColor: plum, scale: 0.94 };
    }
  };

  var ALL_CARDS = [
    'Pig', 'Cow', 'Chicken', 'Villager', 'Salmon', 'Rabbit', 'Llama', 'Goat', 'Panda', 'Nautilus', 'Camel', 'Allay',
    'Zombie', 'Creeper', 'Spider', 'Warden', 'Vampire', 'Camel Husk', 'Zombie Nautilus',
    'Piglin', 'Piglin Brute', 'Zombified Piglin',
    'Witch', 'Large Slime', 'Tropical Slime',
    'Pillager', 'Evoker', 'Creaking Heart',
    'Enderman', 'Small Slime', 'Vex', 'Creaking',
    'Blub', 'Harmonizer', 'Singer'
  ];

  function toSlug(name) {
    return String(name || 'pig').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  }

  var OWNER_COLORS = ['#2ed86c', '#e64553', '#3aa0ff', '#f5a623'];

  function createModel(cardName, opts) {
    opts = opts || {};
    var slug = toSlug(cardName);
    if (!BUILDERS[slug]) {
      // Soft fuzzy fallback check
      var match = Object.keys(BUILDERS).find(function (k) { return slug.indexOf(k) >= 0 || k.indexOf(slug) >= 0; });
      slug = match || 'pig';
    }

    var root = new THREE.Group();
    root.userData.cardName = cardName || slug;
    root.userData.slug = slug;

    // Owner square base ring (strictly cubic, zero roundness!)
    var ownerIdx = opts.ownerIndex !== undefined ? opts.ownerIndex : 0;
    var ownerHex = opts.ownerColor || OWNER_COLORS[ownerIdx % OWNER_COLORS.length];
    var ring = makeGroup(root, 0, 0.015, 0);
    var rMat = new THREE.MeshBasicMaterial({ color: ownerHex });
    var t = 0.055;
    var s = 0.41;
    var fBar = new THREE.Mesh(getBoxGeom(s * 2 + t, 0.025, t), rMat); fBar.position.z = s;
    var bBar = new THREE.Mesh(getBoxGeom(s * 2 + t, 0.025, t), rMat); bBar.position.z = -s;
    var lBar = new THREE.Mesh(getBoxGeom(t, 0.025, s * 2 - t), rMat); lBar.position.x = -s;
    var rBar = new THREE.Mesh(getBoxGeom(t, 0.025, s * 2 - t), rMat); rBar.position.x = s;
    ring.add(fBar, bBar, lBar, rBar);
    root.add(ring);

    var rig = new THREE.Group();
    var parts = { legs: [], arms: [], wings: [], ears: [], head: null, body: null, tail: null, orbit: null, glow: null };
    var meta = BUILDERS[slug](rig, parts);

    var scale = (opts.scale !== undefined ? opts.scale : 1.0) * (meta.scale || 1.0);
    rig.scale.set(scale, scale, scale);
    root.add(rig);

    // Collect materials inside rig for clean hurt-flash tinting
    var rigMaterials = [];
    rig.traverse(function (obj) {
      if (obj.isMesh && obj.material && obj.material.isMeshLambertMaterial) {
        rigMaterials.push(obj.material);
      }
    });

    // Optional diegetic pixel HP/ATK badge sprite
    var badge = null;
    if (opts.hp !== undefined && opts.atk !== undefined) {
      var bTex = global.BlockboardTextures3D.makeBadgeTexture(opts.hp, opts.atk, ownerHex);
      var bMat = new THREE.SpriteMaterial({ map: bTex, depthTest: false, transparent: true });
      badge = new THREE.Sprite(bMat);
      badge.scale.set(0.98, 0.23, 1);
      badge.position.set(0, 1.48 * scale, 0);
      badge.renderOrder = 20;
      root.add(badge);
    }

    return {
      root: root,
      rig: rig,
      ring: ring,
      badge: badge,
      parts: parts,
      slug: slug,
      cardName: cardName || slug,
      primaryColor: meta.primaryColor || 0x88cc88,
      anim: meta.anim || 'sway',
      baseScale: scale,
      materials: rigMaterials,
      phase: Math.random() * Math.PI * 2,
      hurtTimer: 0,
      setStats: function (hp, atk) {
        if (!badge) return;
        if (badge.material.map) badge.material.map.dispose();
        badge.material.map = global.BlockboardTextures3D.makeBadgeTexture(hp, atk, ownerHex);
      }
    };
  }

  function updateModelAnim(model, t, dt) {
    var rig = model.rig;
    var parts = model.parts;
    var p = t + model.phase;
    var bs = model.baseScale;

    // Hurt flash recovery
    if (model.hurtTimer > 0) {
      model.hurtTimer = Math.max(0, model.hurtTimer - dt);
      var flash = model.hurtTimer > 0.04;
      for (var i = 0; i < model.materials.length; i++) {
        var m = model.materials[i];
        if (flash) {
          m.color.setHex(0xff4242);
          m.emissive.setHex(0xaa0000);
          m.emissiveIntensity = 0.72;
        } else {
          m.color.setHex(m.userData.baseColorHex);
          m.emissive.setHex(m.userData.baseEmissiveHex);
          m.emissiveIntensity = m.userData.baseEmissiveInt;
        }
      }
    }

    // Idle animation modes
    if (model.anim === 'bounce') {
      var h = Math.abs(Math.sin(p * 3.4));
      rig.position.y = h * 0.14;
      var sq = 1 + (h < 0.18 ? -0.14 : 0.06 * h);
      rig.scale.set(bs / Math.sqrt(sq), bs * sq, bs / Math.sqrt(sq));
    } else if (model.anim === 'float') {
      rig.position.y = Math.sin(p * 2.6) * 0.10 + 0.08;
      rig.rotation.z = Math.sin(p * 1.4) * 0.04;
    } else if (model.anim === 'swim') {
      rig.position.y = Math.sin(p * 2.8) * 0.08 + 0.06;
      if (parts.body) parts.body.rotation.y = Math.sin(p * 4.5) * 0.09;
      if (parts.tail) parts.tail.rotation.y = Math.sin(p * 9.0) * 0.34;
    } else if (model.anim === 'twitch') {
      rig.position.y = 0;
      var tw = Math.sin(p * 14) > 0.92 ? (Math.sin(p * 31) * 0.10) : 0;
      rig.rotation.y = tw;
      if (parts.head) parts.head.rotation.z = Math.sin(p * 2.0) * 0.06 + tw * 1.6;
    } else if (model.anim === 'shimmer') {
      rig.position.y = Math.sin(p * 3.0) * 0.03;
      rig.position.x = (Math.sin(p * 19) > 0.96) ? ((Math.random() - 0.5) * 0.04) : 0;
    } else if (model.anim === 'pulse') {
      var ps = 1 + Math.sin(p * 3.6) * 0.035;
      rig.scale.set(bs * ps, bs * (2 - ps), bs * ps);
    } else if (model.anim === 'scurry') {
      rig.position.y = Math.abs(Math.sin(p * 6.0)) * 0.025;
      for (var j = 0; j < parts.legs.length; j++) {
        parts.legs[j].rotation.z = Math.sin(p * 9 + j * 1.1) * 0.12;
      }
    } else {
      // Gentle breathing sway
      rig.position.y = Math.abs(Math.sin(p * 2.2)) * 0.03;
      rig.rotation.z = Math.sin(p * 1.9) * 0.025;
    }

    // Secondary appendage motion
    if (parts.wings && parts.wings.length >= 2) {
      var flap = Math.sin(p * 10) * 0.42;
      parts.wings[0].rotation.z = flap;
      parts.wings[1].rotation.z = -flap;
    }
    if (parts.orbit) {
      parts.orbit.rotation.y = p * 1.8;
      parts.orbit.rotation.x = Math.sin(p * 1.2) * 0.18;
    }
    if (parts.glow && parts.glow.material) {
      parts.glow.material.emissiveIntensity = 0.65 + Math.abs(Math.sin(p * 3.2)) * 0.55;
    }
    if (parts.ears && parts.ears.length === 2) {
      parts.ears[0].rotation.x = Math.sin(p * 4.0) * 0.06;
      parts.ears[1].rotation.x = -Math.sin(p * 4.0) * 0.06;
    }
  }

  function triggerHurtFlash(model, duration) {
    model.hurtTimer = duration || 0.24;
  }

  global.BlockboardModels3D = {
    ALL_CARDS: ALL_CARDS,
    OWNER_COLORS: OWNER_COLORS,
    toSlug: toSlug,
    hasCard: function (name) { return !!BUILDERS[toSlug(name)]; },
    createModel: createModel,
    updateModelAnim: updateModelAnim,
    triggerHurtFlash: triggerHurtFlash
  };
})(window);
