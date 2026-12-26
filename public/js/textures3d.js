/* ==========================================================================
   BLOCKBOARD 3D OVERRIDE — Procedural 16x16 Crisp Voxel Texture Atlas
   Strict nearest-neighbor pixel art: zero mixels, zero blur, zero roundness.
   ========================================================================== */
(function (global) {
  'use strict';

  var cache = {};

  function hash2(x, y, seed) {
    var n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function hexToRgb(hex) {
    var h = hex.replace('#', '');
    var n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function clampByte(v) {
    return Math.max(0, Math.min(255, v | 0));
  }

  function shadeHex(hex, delta) {
    var c = hexToRgb(hex);
    return 'rgb(' + clampByte(c.r + delta) + ',' + clampByte(c.g + delta) + ',' + clampByte(c.b + delta) + ')';
  }

  function makeCanvas(size) {
    var cv = document.createElement('canvas');
    cv.width = size;
    cv.height = size;
    return cv;
  }

  function configureTex(cv, repeatX, repeatY) {
    var tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    if ('colorSpace' in tex && THREE.SRGBColorSpace) {
      tex.colorSpace = THREE.SRGBColorSpace;
    } else if ('encoding' in tex && THREE.sRGBEncoding) {
      tex.encoding = THREE.sRGBEncoding;
    }
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    } else {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    }
    tex.needsUpdate = true;
    return tex;
  }

  function makeNoisyTile(key, baseHex, variance, borderDelta, seed, accentHex, accentRate) {
    if (cache[key]) return cache[key];
    var size = 16;
    var cv = makeCanvas(size);
    var ctx = cv.getContext('2d');

    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var r = hash2(x, y, seed);
        var d = Math.round((r - 0.5) * 2 * variance);
        var isBorder = x === 0 || y === 0 || x === size - 1 || y === size - 1;
        var isTopLeft = x === 0 || y === 0;
        var color = shadeHex(baseHex, d + (isBorder ? (isTopLeft ? borderDelta : -borderDelta) : 0));
        if (accentHex && hash2(x + 13, y + 7, seed + 19) > (1 - (accentRate || 0.08))) {
          color = accentHex;
        }
        ctx.fillStyle = color;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    cache[key] = configureTex(cv);
    return cache[key];
  }

  function makeStripedPlank(key, baseHex, lineHex, seed) {
    if (cache[key]) return cache[key];
    var size = 16;
    var cv = makeCanvas(size);
    var ctx = cv.getContext('2d');
    for (var y = 0; y < size; y++) {
      var seam = (y % 4 === 0);
      for (var x = 0; x < size; x++) {
        var n = Math.round((hash2(x, y, seed) - 0.5) * 14);
        ctx.fillStyle = seam ? lineHex : shadeHex(baseHex, n);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    cache[key] = configureTex(cv);
    return cache[key];
  }

  function makeCageBarTex(key, metalHex, highlightHex) {
    if (cache[key]) return cache[key];
    var size = 16;
    var cv = makeCanvas(size);
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, size, size);

    // Top & bottom frame bars
    ctx.fillStyle = metalHex;
    ctx.fillRect(0, 0, size, 2);
    ctx.fillRect(0, size - 2, size, 2);
    ctx.fillStyle = highlightHex;
    ctx.fillRect(0, 0, size, 1);

    // Vertical cage bars
    var cols = [2, 7, 12];
    for (var i = 0; i < cols.length; i++) {
      var cx = cols[i];
      ctx.fillStyle = metalHex;
      ctx.fillRect(cx, 0, 2, size);
      ctx.fillStyle = highlightHex;
      ctx.fillRect(cx, 0, 1, size);
    }
    cache[key] = configureTex(cv);
    return cache[key];
  }

  function makeKeyholeTex(key, plateHex, trimHex, eyeHex, coreHex) {
    if (cache[key]) return cache[key];
    var size = 16;
    var cv = makeCanvas(size);
    var ctx = cv.getContext('2d');

    ctx.fillStyle = plateHex;
    ctx.fillRect(0, 0, size, size);

    // Outer metallic border
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 0, size, 2);
    ctx.fillRect(0, size - 2, size, 2);
    ctx.fillRect(0, 0, 2, size);
    ctx.fillRect(size - 2, 0, 2, size);

    // Menacing brow ridges
    ctx.fillStyle = '#0c0d12';
    ctx.fillRect(3, 4, 4, 1);
    ctx.fillRect(9, 4, 4, 1);
    ctx.fillRect(4, 5, 3, 1);
    ctx.fillRect(9, 5, 3, 1);

    // Glowing menacing eyes under brows
    ctx.fillStyle = eyeHex;
    ctx.fillRect(4, 6, 2, 2);
    ctx.fillRect(10, 6, 2, 2);

    // Recessed keyhole slot
    ctx.fillStyle = '#07080b';
    ctx.fillRect(6, 9, 4, 3);
    ctx.fillRect(7, 12, 2, 3);

    // Inner glow sliver
    ctx.fillStyle = coreHex;
    ctx.fillRect(7, 10, 2, 1);

    cache[key] = configureTex(cv);
    return cache[key];
  }

  function makeVaultSideTex(key, darkHex, accentHex, trimHex, seed) {
    if (cache[key]) return cache[key];
    var size = 16;
    var cv = makeCanvas(size);
    var ctx = cv.getContext('2d');
    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var n = Math.round((hash2(x, y, seed) - 0.5) * 16);
        ctx.fillStyle = shadeHex(darkHex, n);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    // Carved geometric trim
    ctx.fillStyle = trimHex;
    ctx.fillRect(0, 0, size, 2);
    ctx.fillRect(0, size - 2, size, 2);
    ctx.fillRect(0, 0, 2, size);
    ctx.fillRect(size - 2, 0, 2, size);

    ctx.fillStyle = accentHex;
    ctx.fillRect(3, 3, 2, 2);
    ctx.fillRect(11, 3, 2, 2);
    ctx.fillRect(3, 11, 2, 2);
    ctx.fillRect(11, 11, 2, 2);

    cache[key] = configureTex(cv);
    return cache[key];
  }

  function makeBadgeTexture(hp, atk, ownerColor) {
    var cv = makeCanvas(128);
    cv.height = 30;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, 128, 30);

    function panel(x, fill, highlight) {
      ctx.fillStyle = '#080b10';
      ctx.fillRect(x, 1, 61, 28);
      ctx.fillStyle = highlight;
      ctx.fillRect(x + 2, 2, 57, 2);
      ctx.fillStyle = fill;
      ctx.fillRect(x + 2, 4, 57, 22);
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(x + 2, 23, 57, 3);
    }

    panel(1, '#bf8422', '#ffe08a');
    panel(66, '#b9364e', '#ff9aaa');

    // Tiny pixel sword on the attack panel.
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(8, 7, 3, 3);
    ctx.fillRect(11, 10, 3, 3);
    ctx.fillRect(14, 13, 3, 3);
    ctx.fillStyle = '#4b3117';
    ctx.fillRect(6, 16, 8, 3);
    ctx.fillRect(9, 14, 3, 7);

    // Tiny pixel heart on the health panel.
    ctx.fillStyle = '#ffe1e7';
    ctx.fillRect(74, 7, 5, 4);
    ctx.fillRect(83, 7, 5, 4);
    ctx.fillRect(71, 10, 20, 5);
    ctx.fillRect(74, 15, 14, 4);
    ctx.fillRect(77, 19, 8, 3);

    ctx.font = 'bold 16px monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fffdf3';
    ctx.fillText(String(atk), 25, 16);
    ctx.fillText(String(hp), 96, 16);

    var tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  function makeCardTileTexture(cardName, rarity) {
    var cv = makeCanvas(64);
    cv.height = 84;
    var ctx = cv.getContext('2d');
    var borderMap = {
      common: '#96a0b0',
      rare: '#3aa0ff',
      epic: '#b45cff',
      legendary: '#ffb830',
      conjured: '#ff6b81',
      soul: '#3ee8ff'
    };
    var border = borderMap[(rarity || 'common').toLowerCase()] || '#96a0b0';
    ctx.fillStyle = '#0a0d12';
    ctx.fillRect(0, 0, 64, 84);
    ctx.fillStyle = border;
    ctx.fillRect(2, 2, 60, 80);
    ctx.fillStyle = '#1f2633';
    ctx.fillRect(5, 5, 54, 74);

    // Inner art box
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(8, 10, 48, 38);
    ctx.fillStyle = border;
    ctx.fillRect(18, 18, 28, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(24, 24, 16, 10);

    // Title
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 8px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    var label = (cardName || 'CARD').toUpperCase();
    if (label.length > 10) label = label.slice(0, 10);
    ctx.fillText(label, 32, 60);

    ctx.fillStyle = border;
    ctx.font = 'bold 7px monospace';
    ctx.fillText((rarity || 'COMMON').toUpperCase(), 32, 72);

    var tex = new THREE.CanvasTexture(cv);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  function makeBoxMaterial(hex, opts) {
    opts = opts || {};
    var p = {
      color: hex,
      flatShading: true
    };
    if (opts.transparent) {
      p.transparent = true;
      p.opacity = opts.opacity !== undefined ? opts.opacity : 0.72;
    }
    if (opts.emissive) {
      p.emissive = opts.emissive;
      p.emissiveIntensity = opts.emissiveIntensity !== undefined ? opts.emissiveIntensity : 0.85;
    }
    if (opts.map) p.map = opts.map;
    if (opts.alphaTest) p.alphaTest = opts.alphaTest;
    if (opts.side) p.side = opts.side;
    return new THREE.MeshLambertMaterial(p);
  }

  function disposeAll() {
    for (var k in cache) {
      if (cache[k] && cache[k].dispose) cache[k].dispose();
    }
    cache = {};
  }

  global.BlockboardTextures3D = {
    getTileTexture: function (type) {
      switch (type) {
        case 'garden_a': return makeNoisyTile('garden_a', '#6eb84c', 12, 8, 1, '#5ca13c', 0.14);
        case 'garden_b': return makeNoisyTile('garden_b', '#60a642', 12, 8, 2, '#78c953', 0.10);
        case 'garden_side': return makeNoisyTile('garden_side', '#6f4e37', 10, 6, 3, '#573c2a', 0.14);
        case 'desert_a': return makeNoisyTile('desert_a', '#e3c78a', 10, 7, 4, '#d1b06e', 0.10);
        case 'desert_b': return makeNoisyTile('desert_b', '#d4b574', 10, 7, 5, '#e8ce95', 0.10);
        case 'desert_side': return makeNoisyTile('desert_side', '#b89457', 10, 6, 6, '#a07d44', 0.12);
        case 'snowy_a': return makeNoisyTile('snowy_a', '#eaf4ff', 8, 6, 7, '#d4e5f7', 0.12);
        case 'snowy_b': return makeNoisyTile('snowy_b', '#d8e9fa', 8, 6, 8, '#eef6ff', 0.10);
        case 'snowy_side': return makeNoisyTile('snowy_side', '#5a6e82', 9, 6, 9, '#7a94ad', 0.14);
        case 'castle_a': return makeNoisyTile('castle_a', '#77767c', 12, 8, 13, '#66656c', 0.14);
        case 'castle_b': return makeNoisyTile('castle_b', '#68676e', 12, 8, 14, '#7f7e84', 0.12);
        case 'castle_side': return makeNoisyTile('castle_side', '#45444b', 10, 6, 15, '#37363d', 0.14);
        case 'nether_a': return makeNoisyTile('nether_a', '#7c2b2c', 14, 9, 10, '#5c1d1f', 0.16);
        case 'nether_b': return makeNoisyTile('nether_b', '#662225', 14, 9, 11, '#8e3434', 0.12);
        case 'nether_side': return makeNoisyTile('nether_side', '#3c1f24', 10, 6, 12, '#5e2329', 0.15);
        case 'planks': return makeStripedPlank('planks', '#9b6c3e', '#6f4924', 14);
        case 'lava': return makeNoisyTile('lava', '#f26419', 20, 4, 21, '#ffd166', 0.22);
        default: return makeNoisyTile('default', '#8c94a3', 10, 6, 99);
      }
    },
    getCageBarTex: makeCageBarTex,
    getKeyholeTex: makeKeyholeTex,
    getVaultSideTex: makeVaultSideTex,
    makeBadgeTexture: makeBadgeTexture,
    makeCardTileTexture: makeCardTileTexture,
    makeBoxMaterial: makeBoxMaterial,
    disposeAll: disposeAll
  };
})(window);
