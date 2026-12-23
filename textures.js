// =========================================================================
// 3. PROCEDURAL 16x16 MINECRAFT-STYLED PIXEL TEXTURES
// =========================================================================
const BLOCK_TEX = {};
const ITEM_SPRITES = {};
const CRACK_TEX = [];

function makeCanvas(w = 16, h = 16) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function texFromCanvas(c) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestFilter;
  t.encoding = THREE.sRGBEncoding;
  t.generateMipmaps = false;
  return t;
}

// Consistent pixel helpers (used by both textures.js and mobs.js)
function pxNoise(ctx, c1, c2, density = 0.28, seed = 1) {
  ctx.fillStyle = c1; ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = c2;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (hash2D(x, y, seed) < density) ctx.fillRect(x, y, 1, 1);
    }
  }
}

// Map a 4-tone palette (0=dark, 1=mid-dark, 2=base, 3=light) using clustered noise
function fillStone(ctx, pal, seed = 1) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      // Slightly stretched horizontal strata like Minecraft stone
      const n1 = hash2D((x >> 1), y, seed);
      const n2 = hash2D(x, y, seed + 17);
      const v = n1 * 0.65 + n2 * 0.35;
      let idx = 2;
      if (v < 0.2) idx = 0;
      else if (v < 0.45) idx = 1;
      else if (v > 0.82) idx = 3;
      ctx.fillStyle = pal[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Subtle horizontal fracture lines
  ctx.fillStyle = pal[0];
  for (let i = 0; i < 4; i++) {
    const lx = Math.floor(hash2D(i, 3, seed + 50) * 11);
    const ly = Math.floor(hash2D(i, 7, seed + 50) * 15);
    const lw = 2 + Math.floor(hash2D(i, 11, seed + 50) * 4);
    ctx.fillRect(lx, ly, lw, 1);
    ctx.fillStyle = pal[3];
    if (ly > 0) ctx.fillRect(lx, ly - 1, Math.max(1, lw - 1), 1);
    ctx.fillStyle = pal[0];
  }
}

// Minecraft-style soil/turf with varied pebbles and tufts
function fillSoil(ctx, pal, seed = 1) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = hash2D(x, y, seed);
      ctx.fillStyle = n < 0.16 ? pal[0] : (n < 0.42 ? pal[1] : (n > 0.86 ? pal[3] : pal[2]));
      ctx.fillRect(x, y, 1, 1);
    }
  }
  // Tiny organic flecks
  for (let i = 0; i < 10; i++) {
    const fx = Math.floor(hash2D(i, 1, seed + 9) * 15);
    const fy = Math.floor(hash2D(i, 2, seed + 9) * 15);
    ctx.fillStyle = i % 2 === 0 ? pal[0] : pal[3];
    ctx.fillRect(fx, fy, 1, 1);
    ctx.fillRect(fx + 1, fy, 1, 1);
  }
}

// Consistent grass-top with subtle directional blade clusters
function fillTurf(ctx, pal, seed = 1) {
  fillSoil(ctx, pal, seed);
  for (let i = 0; i < 18; i++) {
    const x = Math.floor(hash2D(i, 5, seed + 33) * 16);
    const y = Math.floor(hash2D(i, 8, seed + 33) * 14);
    ctx.fillStyle = i % 3 === 0 ? pal[3] : pal[1];
    ctx.fillRect(x, y, 1, 2);
  }
}

// Horizontal wood planks with 4 boards, bevel highlights, end joints & grain
function fillPlanks(ctx, pal, seed = 1) {
  const joints = [
    Math.floor(hash2D(1, 0, seed) * 10) + 2,
    Math.floor(hash2D(2, 0, seed) * 10) + 4,
    Math.floor(hash2D(3, 0, seed) * 10) + 1,
    Math.floor(hash2D(4, 0, seed) * 10) + 5
  ];
  for (let board = 0; board < 4; board++) {
    const y0 = board * 4;
    // Base board
    ctx.fillStyle = pal[2];
    ctx.fillRect(0, y0, 16, 4);
    // Top bevel highlight
    ctx.fillStyle = pal[3];
    ctx.fillRect(0, y0, 16, 1);
    // Bottom groove shadow
    ctx.fillStyle = pal[0];
    ctx.fillRect(0, y0 + 3, 16, 1);
    // Horizontal grain variation
    for (let x = 0; x < 16; x++) {
      const n = hash2D(x, board, seed + 12);
      if (n < 0.28) { ctx.fillStyle = pal[1]; ctx.fillRect(x, y0 + 1, 1, 1); }
      else if (n > 0.72) { ctx.fillStyle = pal[1]; ctx.fillRect(x, y0 + 2, 1, 1); }
    }
    // Vertical plank joint
    const jx = joints[board] % 16;
    ctx.fillStyle = pal[0];
    ctx.fillRect(jx, y0, 1, 4);
    if (jx + 1 < 16) {
      ctx.fillStyle = pal[3];
      ctx.fillRect(jx + 1, y0 + 1, 1, 2);
    }
  }
}

// Vertical ribbed mushroom stem bark
function fillStem(ctx, pal, seed = 1) {
  for (let x = 0; x < 16; x++) {
    const rib = (x % 4 === 0) ? 0 : ((x % 4 === 1) ? 3 : ((x % 2 === 0) ? 1 : 2));
    for (let y = 0; y < 16; y++) {
      const n = hash2D(x, y, seed);
      let idx = rib;
      if (n < 0.14) idx = Math.max(0, idx - 1);
      else if (n > 0.88) idx = Math.min(3, idx + 1);
      ctx.fillStyle = pal[idx];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

// Classic Minecraft mushroom cap with shaded edges and rounded spots
function fillCap(ctx, pal, spotCol, seed = 1, spotHi = null) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const n = hash2D(x, y, seed);
      const edge = x === 0 || x === 15 || y === 0 || y === 15;
      ctx.fillStyle = edge ? pal[0] : (n < 0.25 ? pal[1] : (n > 0.8 ? pal[3] : pal[2]));
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const spots = [[3, 3, 3], [10, 2, 2], [2, 10, 2], [9, 9, 3], [6, 6, 2], [12, 12, 2]];
  for (const [sx, sy, sz] of spots) {
    ctx.fillStyle = spotCol;
    ctx.fillRect(sx, sy, sz, sz);
    if (sz >= 3) {
      ctx.fillStyle = spotHi || '#ffffff';
      ctx.fillRect(sx, sy, 1, 1);
    }
  }
}

// Crisp staggered brick masonry with mortar, bevel & shadow
function fillBricks(ctx, pal, mortar, seed = 1) {
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, 16, 16);
  const rows = 4, bh = 4;
  for (let r = 0; r < rows; r++) {
    const y = r * bh;
    const off = (r % 2 === 1) ? 4 : 0;
    for (let bx = -off; bx < 16; bx += 8) {
      const x0 = Math.max(0, bx);
      const x1 = Math.min(16, bx + 7);
      const w = x1 - x0;
      if (w <= 0) continue;
      ctx.fillStyle = pal[2];
      ctx.fillRect(x0, y, w, bh - 1);
      // Top bevel highlight
      ctx.fillStyle = pal[3];
      ctx.fillRect(x0, y, w, 1);
      // Bottom shade
      ctx.fillStyle = pal[1];
      ctx.fillRect(x0, y + bh - 2, w, 1);
      // Subtle speckle
      for (let px = x0; px < x1; px++) {
        const n = hash2D(px, y + 1, seed + r * 5);
        if (n < 0.22) { ctx.fillStyle = pal[1]; ctx.fillRect(px, y + 1, 1, 1); }
        else if (n > 0.85) { ctx.fillStyle = pal[3]; ctx.fillRect(px, y + 1, 1, 1); }
      }
      // Side shadow inside brick
      if (bx >= 0 && x1 <= 16) {
        ctx.fillStyle = pal[0];
        ctx.fillRect(x1 - 1, y + 1, 1, bh - 2);
      }
    }
  }
}

// Shaded crystal/gem facet pattern
function fillCrystal(ctx, pal, seed = 1) {
  fillStone(ctx, [pal[0], pal[1], pal[1], pal[2]], seed);
  // Diagonal crystal facets
  const drawFacet = (x, y, w, h, hi, mid, lo) => {
    ctx.fillStyle = lo; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = mid; ctx.fillRect(x, y, w - 1, h - 1);
    ctx.fillStyle = hi; ctx.fillRect(x, y, Math.max(1, w - 2), 1); ctx.fillRect(x, y, 1, Math.max(1, h - 2));
  };
  drawFacet(1, 1, 5, 5, pal[3], pal[2], pal[0]);
  drawFacet(7, 2, 6, 4, pal[3], pal[2], pal[0]);
  drawFacet(2, 8, 6, 6, pal[3], pal[2], pal[0]);
  drawFacet(10, 8, 5, 6, pal[3], pal[2], pal[0]);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(2, 2, 1, 1);
  ctx.fillRect(8, 3, 1, 1);
  ctx.fillRect(3, 9, 1, 1);
}

// Framed block border for craftables / chiseled stone
function drawBorder(ctx, hi, lo) {
  ctx.fillStyle = hi;
  ctx.fillRect(0, 0, 16, 1);
  ctx.fillRect(0, 0, 1, 16);
  ctx.fillStyle = lo;
  ctx.fillRect(0, 15, 16, 1);
  ctx.fillRect(15, 0, 1, 16);
}

// Auto 1px dark outline around any drawn item sprite (gives crisp Minecraft item feel!)
function applyOutline(ctx, outlineCol = '#1b1624') {
  const img = ctx.getImageData(0, 0, 16, 16);
  const d = img.data;
  const r = parseInt(outlineCol.slice(1, 3), 16);
  const g = parseInt(outlineCol.slice(3, 5), 16);
  const b = parseInt(outlineCol.slice(5, 7), 16);
  const out = new Uint8ClampedArray(d);
  const alpha = (x, y) => (x < 0 || y < 0 || x >= 16 || y >= 16) ? 0 : d[(y * 16 + x) * 4 + 3];
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (alpha(x, y) === 0 && (alpha(x - 1, y) > 0 || alpha(x + 1, y) > 0 || alpha(x, y - 1) > 0 || alpha(x, y + 1) > 0)) {
        const i = (y * 16 + x) * 4;
        out[i] = r; out[i + 1] = g; out[i + 2] = b; out[i + 3] = 255;
      }
    }
  }
  img.data.set(out);
  ctx.putImageData(img, 0, 0);
}

function regBlock(id, key, fn) {
  const c = makeCanvas();
  const ctx = c.getContext('2d');
  fn(ctx);
  BLOCK_TEX[id] = texFromCanvas(c);
  if (key) ITEM_SPRITES[key] = c.toDataURL();
}

function buildTextures() {
  // === TERRAIN & STONE ===
  regBlock(B.BEDROCK, null, c => {
    fillStone(c, ['#0b0d12', '#1a1e29', '#2b303f', '#42485c'], 99);
    c.fillStyle = '#07080b';
    for (let i = 0; i < 6; i++) c.fillRect(Math.floor(hash2D(i, 1, 99) * 14), Math.floor(hash2D(i, 2, 99) * 14), 2, 2);
  });
  regBlock(B.GRASS, 'auleric_grass', c => fillTurf(c, ['#24663c', '#358550', '#4ca667', '#7ee69e'], 1));
  regBlock(B.SUNDER_GRASS, null, c => fillTurf(c, ['#241136', '#3a1d54', '#582e7d', '#a855f7'], 2));
  regBlock(B.VERDANT_GRASS, null, c => fillTurf(c, ['#0b3d24', '#135c38', '#1e8250', '#5ef29e'], 3));
  regBlock(B.DREAMSOIL, 'dreamsoil', c => fillSoil(c, ['#3f2b38', '#543a4b', '#6d4c61', '#8c667e'], 4));
  regBlock(B.ASTRITE, 'astrite', c => fillStone(c, ['#484d5e', '#5d6378', '#737a91', '#959db5'], 5));
  regBlock(B.ASTRITE_BRICKS, 'astrite_bricks', c => fillBricks(c, ['#4a4f61', '#60667a', '#787f96', '#9ca4bd'], '#343845', 6));
  regBlock(B.ASTRITE_CHISELED, 'astrite_chiseled', c => {
    fillStone(c, ['#525769', '#676d82', '#7e869e', '#a1a9c2'], 7);
    drawBorder(c, '#b3bbd4', '#393d4d');
    c.fillStyle = '#393d4d'; c.fillRect(3, 3, 10, 10);
    c.fillStyle = '#8b93ab'; c.fillRect(4, 4, 8, 8);
    c.fillStyle = '#d98a1c'; c.fillRect(5, 5, 6, 6);
    c.fillStyle = '#ffd95c'; c.fillRect(6, 6, 4, 4);
    c.fillStyle = '#fff6b8'; c.fillRect(6, 6, 2, 2);
  });
  regBlock(B.ASTRITE_ORE, null, c => {
    fillStone(c, ['#484d5e', '#5d6378', '#737a91', '#959db5'], 8);
    const veins = [[2, 3, 3, 2], [9, 5, 4, 3], [4, 10, 3, 3], [11, 11, 2, 2]];
    for (const [vx, vy, vw, vh] of veins) {
      c.fillStyle = '#8f3f00'; c.fillRect(vx, vy, vw, vh);
      c.fillStyle = '#ff8811'; c.fillRect(vx, vy, vw, Math.max(1, vh - 1));
      c.fillStyle = '#ffe066'; c.fillRect(vx, vy, 1, 1);
    }
  });
  regBlock(B.AMETHYST, 'amethyst_block', c => fillCrystal(c, ['#47127a', '#6d21b5', '#a347ff', '#e8b5ff'], 9));
  regBlock(B.AULERIC_SNOW, 'auleric_snow', c => {
    fillSoil(c, ['#c9b232', '#e0ca4a', '#f7e66d', '#fffbd1'], 10);
    c.fillStyle = '#fffef0';
    for (let i = 0; i < 6; i++) c.fillRect((i * 5 + 1) % 14, (i * 3 + 2) % 14, 2, 1);
  });
  regBlock(B.BLACK_ICE, null, c => {
    fillCrystal(c, ['#0b1220', '#132036', '#1e3554', '#5eead4'], 11);
    c.fillStyle = '#ccfbf1';
    c.fillRect(3, 1, 1, 7); c.fillRect(4, 2, 1, 4);
    c.fillRect(11, 6, 1, 6);
  });
  regBlock(B.TAR, null, c => {
    fillStone(c, ['#09040f', '#140821', '#210d36', '#5b21b6'], 12);
    c.fillStyle = '#a855f7';
    c.fillRect(3, 4, 2, 1); c.fillRect(10, 10, 2, 1);
    c.fillStyle = '#e879f9';
    c.fillRect(3, 4, 1, 1);
  });
  regBlock(B.WATER, null, c => {
    fillStone(c, ['#0369a1', '#0284c7', '#0ea5e9', '#7dd3fc'], 13);
    c.fillStyle = '#bae6fd';
    c.fillRect(2, 3, 5, 1); c.fillRect(9, 8, 5, 1); c.fillRect(1, 13, 4, 1);
    c.fillStyle = '#e0f2fe';
    c.fillRect(3, 3, 2, 1); c.fillRect(10, 8, 2, 1);
  });
  regBlock(B.PLASTIC_BLOCK, 'plastic_block', c => {
    c.fillStyle = '#e0369f'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#ff66c4'; c.fillRect(1, 1, 14, 14);
    drawBorder(c, '#ffa3db', '#b81d7d');
    // Glossy molded sheen
    c.fillStyle = '#ffd1ed'; c.fillRect(3, 3, 5, 2); c.fillRect(3, 5, 2, 2);
    c.fillStyle = '#ffffff'; c.fillRect(3, 3, 3, 1);
    // Subtle stud circle in center
    c.fillStyle = '#d62f96'; c.fillRect(6, 6, 4, 4);
    c.fillStyle = '#ff7acc'; c.fillRect(6, 6, 3, 3);
  });

  // === WOODS, STEMS, CAPS & PLANKS ===
  regBlock(B.CORTEXSTEM, 'cortexstem', c => fillStem(c, ['#6c4c85', '#906cb0', '#b894d6', '#e0c8f5'], 17));
  regBlock(B.CORTEXCAP, 'cortexcap', c => {
    const g = c.createLinearGradient(0, 0, 16, 16);
    g.addColorStop(0, '#c02699'); g.addColorStop(0.5, '#0891b2'); g.addColorStop(1, '#ca8a04');
    c.fillStyle = g; c.fillRect(0, 0, 16, 16);
    const g2 = c.createLinearGradient(0, 0, 16, 16);
    g2.addColorStop(0, '#ff55cc'); g2.addColorStop(0.5, '#55ffee'); g2.addColorStop(1, '#ffee55');
    c.fillStyle = g2; c.fillRect(1, 1, 14, 14);
    const spots = [[2, 2, 3], [10, 3, 2], [3, 9, 2], [9, 9, 3], [6, 6, 2]];
    for (const [sx, sy, sz] of spots) {
      c.fillStyle = '#fff5fe'; c.fillRect(sx, sy, sz, sz);
      if (sz >= 3) { c.fillStyle = '#ffffff'; c.fillRect(sx, sy, 1, 1); }
    }
  });
  regBlock(B.CORTEXPLANKS, 'cortexplanks', c => fillPlanks(c, ['#4a3057', '#734d85', '#9f72b5', '#c59ad9'], 18));
  regBlock(B.CORTEX_STAIRS, 'cortex_stairs', c => {
    c.clearRect(0, 0, 16, 16);
    fillPlanks(c, ['#4a3057', '#734d85', '#9f72b5', '#c59ad9'], 18);
    c.clearRect(0, 0, 8, 8);
    c.fillStyle = '#c59ad9'; c.fillRect(0, 8, 8, 1);
    c.fillStyle = '#4a3057'; c.fillRect(8, 0, 1, 8);
  });
  regBlock(B.CORTEX_SLAB, 'cortex_slab', c => {
    c.clearRect(0, 0, 16, 16);
    fillPlanks(c, ['#4a3057', '#734d85', '#9f72b5', '#c59ad9'], 18);
    c.clearRect(0, 0, 16, 8);
    c.fillStyle = '#c59ad9'; c.fillRect(0, 8, 16, 1);
  });
  regBlock(B.CORTEX_FENCE, 'cortex_fence', c => {
    c.clearRect(0, 0, 16, 16);
    // Posts with bevel
    c.fillStyle = '#4a3057'; c.fillRect(6, 0, 4, 16);
    c.fillStyle = '#9f72b5'; c.fillRect(7, 1, 2, 14);
    c.fillStyle = '#c59ad9'; c.fillRect(7, 1, 1, 14);
    // Crossbars
    c.fillStyle = '#4a3057'; c.fillRect(0, 4, 16, 3); c.fillRect(0, 10, 16, 3);
    c.fillStyle = '#9f72b5'; c.fillRect(1, 5, 14, 1); c.fillRect(1, 11, 14, 1);
    c.fillStyle = '#c59ad9'; c.fillRect(0, 4, 16, 1); c.fillRect(0, 10, 16, 1);
  });
  regBlock(B.CORTEX_DOOR, 'cortex_door', c => {
    fillPlanks(c, ['#4a3057', '#734d85', '#9f72b5', '#c59ad9'], 18);
    drawBorder(c, '#c59ad9', '#362040');
    // Recessed window/panels
    c.fillStyle = '#362040'; c.fillRect(3, 2, 10, 5); c.fillRect(3, 9, 10, 5);
    c.fillStyle = '#734d85'; c.fillRect(4, 10, 8, 3);
    c.fillStyle = '#b9e8ff'; c.fillRect(4, 3, 8, 3);
    c.fillStyle = '#ffffff'; c.fillRect(5, 3, 2, 1);
    // Brass handle
    c.fillStyle = '#b45309'; c.fillRect(11, 7, 2, 2);
    c.fillStyle = '#fde047'; c.fillRect(11, 7, 1, 1);
  });

  regBlock(B.SUNDER_STEM, 'sunder_stem', c => fillStem(c, ['#24073d', '#42116e', '#63209e', '#934ad4'], 19));
  regBlock(B.SUNDER_CAP, 'sunder_cap', c => fillCap(c, ['#320b52', '#551787', '#7e22ce', '#a855f7'], '#f0abfc', 20, '#ffffff'));
  regBlock(B.SUNDER_PLANKS, 'sunder_planks', c => fillPlanks(c, ['#240b3d', '#461870', '#6b21a8', '#9443d6'], 21));

  regBlock(B.VERDANT_STEM, 'verdant_stem', c => fillStem(c, ['#072914', '#0f4725', '#196938', '#339c5b'], 22));
  regBlock(B.VERDANT_CAP, 'verdant_cap', c => fillCap(c, ['#0c4220', '#166534', '#22a352', '#4ade80'], '#bbf7d0', 23, '#f0fdf4'));
  regBlock(B.VERDANT_PLANKS, 'verdant_planks', c => fillPlanks(c, ['#052412', '#0f542c', '#187a41', '#38a866'], 24));

  // === PLANTS (Crisp silhouettes with 1px dark outlines) ===
  const plant = (id, key, fn) => regBlock(id, key, c => { c.clearRect(0, 0, 16, 16); fn(c); applyOutline(c, '#15121d'); });
  plant(B.CORTEXSHROOM, 'cortexshroom', c => {
    c.fillStyle = '#c4b5d6'; c.fillRect(6, 9, 4, 6);
    c.fillStyle = '#efe6fa'; c.fillRect(7, 9, 2, 6);
    c.fillStyle = '#c0268d'; c.fillRect(3, 5, 10, 4);
    c.fillStyle = '#ff55cc'; c.fillRect(4, 3, 8, 5);
    c.fillStyle = '#ffee55'; c.fillRect(5, 5, 2, 2); c.fillRect(9, 4, 2, 2);
  });
  plant(B.SUNDER_SHROOM, 'sunder_shroom', c => {
    c.fillStyle = '#4c1d95'; c.fillRect(6, 9, 4, 6);
    c.fillStyle = '#7e22ce'; c.fillRect(7, 9, 2, 6);
    c.fillStyle = '#9333ea'; c.fillRect(3, 5, 10, 4);
    c.fillStyle = '#d946ef'; c.fillRect(4, 3, 8, 5);
    c.fillStyle = '#fae8ff'; c.fillRect(5, 5, 2, 1); c.fillRect(9, 4, 2, 2);
  });
  plant(B.GLOWFERN, 'glowfern', c => {
    c.fillStyle = '#15803d'; c.fillRect(7, 6, 2, 9);
    c.fillStyle = '#22c55e'; c.fillRect(4, 7, 3, 2); c.fillRect(9, 6, 3, 2); c.fillRect(3, 11, 4, 2); c.fillRect(9, 10, 4, 2);
    c.fillStyle = '#86efac'; c.fillRect(6, 3, 4, 3); c.fillRect(7, 2, 2, 1);
  });
  plant(B.NEON_REED, 'neon_reed', c => {
    c.fillStyle = '#047857'; c.fillRect(6, 2, 2, 13); c.fillRect(9, 6, 2, 9);
    c.fillStyle = '#10b981'; c.fillRect(6, 2, 1, 13); c.fillRect(9, 6, 1, 9);
    c.fillStyle = '#6ee7b7'; c.fillRect(5, 4, 4, 2); c.fillRect(8, 8, 4, 2);
  });
  plant(B.BUBBLEBULB, 'bubblebulb', c => {
    c.fillStyle = '#15803d'; c.fillRect(7, 9, 2, 6);
    c.fillStyle = '#0284c7'; c.fillRect(5, 3, 6, 6);
    c.fillStyle = '#38bdf8'; c.fillRect(5, 3, 5, 5);
    c.fillStyle = '#e0f2fe'; c.fillRect(6, 4, 2, 2);
  });
  plant(B.TWISTVINE, 'twistvine', c => {
    c.fillStyle = '#047857';
    c.fillRect(7, 1, 2, 3); c.fillRect(5, 4, 2, 3); c.fillRect(7, 7, 2, 3); c.fillRect(9, 10, 2, 3); c.fillRect(7, 13, 2, 2);
    c.fillStyle = '#34d399';
    c.fillRect(4, 5, 2, 2); c.fillRect(10, 10, 2, 2); c.fillRect(8, 2, 2, 2);
  });
  plant(B.STARBLOOM, 'starbloom', c => {
    c.fillStyle = '#15803d'; c.fillRect(7, 8, 2, 7);
    c.fillStyle = '#eab308'; c.fillRect(4, 4, 8, 3); c.fillRect(6, 2, 4, 7);
    c.fillStyle = '#fef08a'; c.fillRect(5, 4, 6, 2); c.fillRect(7, 3, 2, 4);
    c.fillStyle = '#ffffff'; c.fillRect(7, 4, 2, 2);
  });
  plant(B.ALIEN_WHEAT, 'alien_wheat', c => {
    const drawStalk = (x, topY) => {
      c.fillStyle = '#ca8a04'; c.fillRect(x, topY, 2, 15 - topY);
      c.fillStyle = '#facc15'; c.fillRect(x, topY, 1, 12 - topY);
      c.fillStyle = '#fef08a'; c.fillRect(x, topY, 1, 2);
    };
    drawStalk(3, 5); drawStalk(7, 2); drawStalk(11, 6);
  });
  plant(B.STRAWBERRY_BUSH, null, c => {
    c.fillStyle = '#14532d'; c.fillRect(2, 6, 12, 9);
    c.fillStyle = '#16a34a'; c.fillRect(3, 5, 10, 8);
    c.fillStyle = '#4ade80'; c.fillRect(4, 5, 4, 2); c.fillRect(9, 7, 3, 2);
    c.fillStyle = '#e11d48'; c.fillRect(4, 8, 3, 3); c.fillRect(9, 10, 3, 3);
    c.fillStyle = '#fde047'; c.fillRect(5, 9, 1, 1); c.fillRect(10, 11, 1, 1);
  });

  // === UTILITY & DECORATION BLOCKS ===
  regBlock(B.WORKBENCH, 'workbench', c => {
    fillPlanks(c, ['#4a3057', '#734d85', '#9f72b5', '#c59ad9'], 30);
    drawBorder(c, '#d8b4fe', '#2e1a36');
    // Crafting 3x3 inlaid grid on top
    c.fillStyle = '#2e1a36'; c.fillRect(2, 2, 12, 12);
    for (let gy = 0; gy < 3; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        c.fillStyle = '#8b5ea1'; c.fillRect(3 + gx * 4, 3 + gy * 4, 2, 2);
        c.fillStyle = '#ffee55'; c.fillRect(3 + gx * 4, 3 + gy * 4, 1, 1);
      }
    }
  });
  regBlock(B.COOKING_POT, 'cooking_pot', c => {
    fillStone(c, ['#1f242e', '#323847', '#485063', '#6b758c'], 31);
    drawBorder(c, '#788299', '#14171f');
    // Glowing stew basin
    c.fillStyle = '#0f172a'; c.fillRect(2, 2, 12, 4);
    c.fillStyle = '#0284c7'; c.fillRect(3, 3, 10, 2);
    c.fillStyle = '#7dd3fc'; c.fillRect(4, 3, 3, 1);
    // Warm hearth fire below
    c.fillStyle = '#111827'; c.fillRect(4, 10, 8, 5);
    c.fillStyle = '#ea580c'; c.fillRect(5, 11, 6, 4);
    c.fillStyle = '#fde047'; c.fillRect(6, 12, 4, 3);
  });
  regBlock(B.FURNACE, 'furnace', c => {
    fillStone(c, ['#3b404a', '#525966', '#6b7382', '#949cad'], 36);
    drawBorder(c, '#a5aebf', '#262930');
    // Upper vent
    c.fillStyle = '#1e2229'; c.fillRect(3, 3, 10, 3);
    c.fillStyle = '#404754'; c.fillRect(4, 4, 8, 1);
    // Lower firebox
    c.fillStyle = '#1e2229'; c.fillRect(3, 8, 10, 6);
    c.fillStyle = '#c2410c'; c.fillRect(4, 10, 8, 4);
    c.fillStyle = '#fb923c'; c.fillRect(5, 11, 6, 3);
    c.fillStyle = '#fef08a'; c.fillRect(7, 12, 2, 2);
  });
  regBlock(B.CHEST, 'chest', c => {
    fillPlanks(c, ['#5c3806', '#85530c', '#b07117', '#d99632'], 32);
    drawBorder(c, '#e6ab4c', '#3b2404');
    // Lid seam
    c.fillStyle = '#3b2404'; c.fillRect(0, 6, 16, 1);
    // Iron/gold latch
    c.fillStyle = '#78350f'; c.fillRect(6, 4, 4, 5);
    c.fillStyle = '#facc15'; c.fillRect(7, 5, 2, 3);
    c.fillStyle = '#fef9c3'; c.fillRect(7, 5, 1, 1);
  });
  regBlock(B.SIGN, 'sign', c => {
    c.clearRect(0, 0, 16, 16);
    c.fillStyle = '#4d3219'; c.fillRect(6, 10, 4, 6);
    c.fillStyle = '#754e29'; c.fillRect(7, 10, 2, 5);
    c.fillStyle = '#4d3219'; c.fillRect(1, 2, 14, 9);
    c.fillStyle = '#b88b5a'; c.fillRect(2, 3, 12, 7);
    c.fillStyle = '#d4a673'; c.fillRect(2, 3, 12, 1);
    c.fillStyle = '#634121'; c.fillRect(4, 5, 8, 1); c.fillRect(4, 7, 6, 1);
  });
  regBlock(B.AULERIC_BED, 'auleric_bed', c => {
    c.fillStyle = '#3b2445'; c.fillRect(0, 11, 16, 5);
    c.fillStyle = '#6e4580'; c.fillRect(1, 11, 14, 3);
    // Blanket
    c.fillStyle = '#be185d'; c.fillRect(0, 5, 16, 6);
    c.fillStyle = '#ff4fd8'; c.fillRect(1, 5, 14, 5);
    c.fillStyle = '#ff99e8'; c.fillRect(1, 5, 14, 1);
    // Pillow
    c.fillStyle = '#e6c229'; c.fillRect(1, 2, 5, 4);
    c.fillStyle = '#ffee55'; c.fillRect(1, 2, 4, 3);
    c.fillStyle = '#fffbd1'; c.fillRect(2, 2, 2, 1);
  });
  regBlock(B.BULLAFOOBLE, 'bullafooble', c => {
    c.fillStyle = '#b83987'; c.fillRect(0, 0, 16, 16);
    c.fillStyle = '#e868b6'; c.fillRect(1, 1, 14, 14);
    drawBorder(c, '#ffbde5', '#8f2566');
    c.fillStyle = '#ffd6f0'; c.fillRect(3, 3, 10, 4);
    c.fillStyle = '#ffffff'; c.fillRect(4, 3, 4, 1);
    // Quilted button dimples
    c.fillStyle = '#9e2e73'; c.fillRect(4, 9, 2, 2); c.fillRect(10, 9, 2, 2);
  });
  regBlock(B.GRAVESTONE, null, c => {
    fillStone(c, ['#334155', '#475569', '#64748b', '#94a3b8'], 37);
    drawBorder(c, '#cbd5e1', '#1e293b');
    c.fillStyle = '#1e293b'; c.fillRect(7, 3, 2, 8); c.fillRect(4, 5, 8, 2);
    c.fillStyle = '#e2e8f0'; c.fillRect(7, 3, 1, 7); c.fillRect(4, 5, 7, 1);
  });
  regBlock(B.FROZEN_STATUE, 'frozen_statue', c => {
    fillCrystal(c, ['#0e7490', '#06b6d4', '#67e8f9', '#cffafe'], 35);
    drawBorder(c, '#ecfeff', '#155e75');
    c.fillStyle = '#e0f2fe'; c.fillRect(6, 3, 4, 4); c.fillRect(5, 7, 6, 6);
  });

  // === ITEM SPRITES (Auto-outlined for crisp Minecraft inventory look) ===
  const d = (k, fn, outline = '#1a1524') => {
    const c = makeCanvas();
    const ctx = c.getContext('2d');
    fn(ctx);
    applyOutline(ctx, outline);
    ITEM_SPRITES[k] = c.toDataURL();
  };

  const tool = (k, handleDark, handleLight, headDark, headMid, headLight, kind) => d(k, c => {
    // Diagonal wooden shaft
    for (let i = 2; i < 11; i++) {
      c.fillStyle = handleDark; c.fillRect(i, 13 - i, 2, 2);
      c.fillStyle = handleLight; c.fillRect(i, 13 - i, 1, 1);
    }
    if (kind === 'pick') {
      c.fillStyle = headDark; c.fillRect(6, 2, 8, 3); c.fillRect(11, 3, 3, 6);
      c.fillStyle = headMid; c.fillRect(7, 2, 6, 2); c.fillRect(12, 3, 2, 5);
      c.fillStyle = headLight; c.fillRect(8, 2, 4, 1); c.fillRect(12, 3, 1, 2);
    } else if (kind === 'axe') {
      c.fillStyle = headDark; c.fillRect(7, 2, 6, 5); c.fillRect(10, 5, 4, 4);
      c.fillStyle = headMid; c.fillRect(8, 2, 4, 4); c.fillRect(11, 5, 2, 3);
      c.fillStyle = headLight; c.fillRect(8, 2, 3, 1); c.fillRect(12, 5, 1, 2);
    } else if (kind === 'shovel') {
      c.fillStyle = headDark; c.fillRect(9, 2, 5, 5);
      c.fillStyle = headMid; c.fillRect(10, 2, 3, 4);
      c.fillStyle = headLight; c.fillRect(11, 2, 2, 2);
    } else if (kind === 'sword') {
      for (let i = 5; i < 14; i++) {
        c.fillStyle = headDark; c.fillRect(i, 13 - i, 2, 2);
        c.fillStyle = headMid; c.fillRect(i, 13 - i, 1, 1);
        if (i > 7) { c.fillStyle = headLight; c.fillRect(i, 12 - i, 1, 1); }
      }
      // Crossguard
      c.fillStyle = '#a16207'; c.fillRect(4, 9, 4, 2); c.fillRect(5, 8, 2, 4);
      c.fillStyle = '#fde047'; c.fillRect(5, 9, 2, 1);
    } else if (kind === 'rod') {
      c.fillStyle = '#cbd5e1'; c.fillRect(12, 3, 1, 9);
      c.fillStyle = '#b91c1c'; c.fillRect(11, 11, 3, 2);
      c.fillStyle = '#f87171'; c.fillRect(11, 11, 2, 1);
    }
  });

  // Bundles (empty & full)
  d('bundle', c => {
    c.fillStyle = '#78350f'; c.fillRect(4, 6, 8, 8);
    c.fillStyle = '#b45309'; c.fillRect(5, 7, 6, 6);
    c.fillStyle = '#d97706'; c.fillRect(5, 7, 4, 3);
    c.fillStyle = '#fde047'; c.fillRect(5, 5, 6, 2);
    c.fillStyle = '#92400e'; c.fillRect(6, 3, 4, 2);
    c.fillStyle = '#d97706'; c.fillRect(7, 2, 2, 2);
  });
  d('bundle_full', c => {
    c.fillStyle = '#78350f'; c.fillRect(3, 5, 10, 9);
    c.fillStyle = '#d97706'; c.fillRect(4, 6, 8, 7);
    c.fillStyle = '#f59e0b'; c.fillRect(4, 6, 6, 4);
    c.fillStyle = '#fef08a'; c.fillRect(4, 4, 8, 2);
    c.fillStyle = '#b45309'; c.fillRect(5, 2, 6, 2);
    c.fillStyle = '#f59e0b'; c.fillRect(6, 2, 4, 1);
  });
  d('void_bundle', c => {
    c.fillStyle = '#2e1065'; c.fillRect(4, 6, 8, 8);
    c.fillStyle = '#5b21b6'; c.fillRect(5, 7, 6, 6);
    c.fillStyle = '#7c3aed'; c.fillRect(5, 7, 4, 3);
    c.fillStyle = '#e879f9'; c.fillRect(5, 5, 6, 2);
    c.fillStyle = '#4c1d95'; c.fillRect(6, 3, 4, 2);
    c.fillStyle = '#a855f7'; c.fillRect(7, 2, 2, 2);
  });
  d('void_bundle_full', c => {
    c.fillStyle = '#2e1065'; c.fillRect(3, 5, 10, 9);
    c.fillStyle = '#6d28d9'; c.fillRect(4, 6, 8, 7);
    c.fillStyle = '#9333ea'; c.fillRect(4, 6, 6, 4);
    c.fillStyle = '#f5d0fe'; c.fillRect(4, 4, 8, 2);
    c.fillStyle = '#581c87'; c.fillRect(5, 2, 6, 2);
    c.fillStyle = '#c084fc'; c.fillRect(6, 2, 4, 1);
  });

  // Materials
  d('cortexrod', c => {
    for (let i = 2; i < 13; i++) {
      c.fillStyle = '#7a5a94'; c.fillRect(i, 13 - i, 2, 2);
      c.fillStyle = '#d4b8eb'; c.fillRect(i, 13 - i, 1, 1);
    }
    c.fillStyle = '#7a5a94'; c.fillRect(5, 5, 2, 2); c.fillRect(9, 9, 2, 2);
  });
  d('philosophy_stone', c => {
    c.fillStyle = '#b45309'; c.fillRect(5, 2, 6, 12); c.fillRect(3, 4, 10, 8);
    c.fillStyle = '#ff8811'; c.fillRect(5, 3, 6, 10); c.fillRect(4, 5, 8, 6);
    c.fillStyle = '#fde047'; c.fillRect(6, 4, 3, 5);
    c.fillStyle = '#ffffff'; c.fillRect(6, 4, 1, 2);
  });
  d('amethyst_dust', c => {
    c.fillStyle = '#7e22ce'; c.fillRect(4, 7, 8, 5); c.fillRect(5, 5, 6, 7);
    c.fillStyle = '#c026d3'; c.fillRect(5, 6, 6, 5);
    c.fillStyle = '#f5d0fe'; c.fillRect(6, 6, 2, 2); c.fillRect(9, 8, 1, 1);
    c.fillStyle = '#e879f9'; c.fillRect(3, 9, 1, 1); c.fillRect(11, 5, 1, 1);
  });
  d('black_ice_crystal', c => {
    c.fillStyle = '#0f172a'; c.fillRect(6, 2, 4, 12); c.fillRect(5, 5, 6, 6);
    c.fillStyle = '#0891b2'; c.fillRect(6, 3, 4, 10);
    c.fillStyle = '#22d3ee'; c.fillRect(7, 3, 2, 9);
    c.fillStyle = '#cffafe'; c.fillRect(7, 3, 1, 4);
  });
  d('baahfluff', c => {
    c.fillStyle = '#d69ac4'; c.fillRect(3, 5, 10, 7); c.fillRect(5, 3, 6, 10);
    c.fillStyle = '#ffd6f0'; c.fillRect(4, 4, 8, 7);
    c.fillStyle = '#ffffff'; c.fillRect(5, 4, 4, 3); c.fillRect(8, 6, 2, 2);
  });
  d('plastic', c => {
    c.fillStyle = '#cbd5e1'; c.fillRect(3, 4, 10, 8);
    c.fillStyle = '#f8fafc'; c.fillRect(4, 5, 8, 6);
    c.fillStyle = '#38bdf8'; c.fillRect(4, 5, 8, 2);
    c.fillStyle = '#bae6fd'; c.fillRect(5, 5, 4, 1);
  });
  d('cream', c => {
    c.fillStyle = '#94a3b8'; c.fillRect(3, 10, 10, 4);
    c.fillStyle = '#e2e8f0'; c.fillRect(4, 10, 8, 3);
    c.fillStyle = '#fef08a'; c.fillRect(4, 5, 8, 6);
    c.fillStyle = '#fefce8'; c.fillRect(5, 3, 6, 7);
    c.fillStyle = '#ffffff'; c.fillRect(6, 3, 2, 3);
  });

  // Foods & Fish
  d('strawberry', c => {
    c.fillStyle = '#be123c'; c.fillRect(4, 5, 8, 7); c.fillRect(5, 12, 6, 1);
    c.fillStyle = '#f43f5e'; c.fillRect(5, 5, 6, 6);
    c.fillStyle = '#fda4af'; c.fillRect(5, 6, 2, 2);
    c.fillStyle = '#fde047'; c.fillRect(6, 8, 1, 1); c.fillRect(9, 7, 1, 1); c.fillRect(8, 10, 1, 1);
    c.fillStyle = '#16a34a'; c.fillRect(4, 3, 8, 2);
    c.fillStyle = '#4ade80'; c.fillRect(6, 2, 4, 2);
  });
  d('raw_pork', c => {
    c.fillStyle = '#e11d48'; c.fillRect(3, 5, 10, 7);
    c.fillStyle = '#fda4af'; c.fillRect(4, 6, 8, 5);
    c.fillStyle = '#ffe4e6'; c.fillRect(5, 7, 5, 2);
  });
  d('cooked_pork', c => {
    c.fillStyle = '#5c2606'; c.fillRect(3, 5, 10, 7);
    c.fillStyle = '#92400e'; c.fillRect(4, 6, 8, 5);
    c.fillStyle = '#d97706'; c.fillRect(5, 7, 5, 2);
    c.fillStyle = '#fde68a'; c.fillRect(6, 7, 2, 1);
  });
  d('bread', c => {
    c.fillStyle = '#92400e'; c.fillRect(2, 6, 12, 7);
    c.fillStyle = '#d97706'; c.fillRect(3, 5, 10, 7);
    c.fillStyle = '#facc15'; c.fillRect(4, 5, 8, 3);
    c.fillStyle = '#fef08a'; c.fillRect(5, 5, 2, 1); c.fillRect(9, 5, 2, 1);
  });
  d('ice_cream', c => {
    c.fillStyle = '#b45309'; c.fillRect(6, 9, 4, 5); c.fillRect(7, 14, 2, 1);
    c.fillStyle = '#f59e0b'; c.fillRect(7, 9, 2, 4);
    c.fillStyle = '#db2777'; c.fillRect(4, 5, 8, 4);
    c.fillStyle = '#f472b6'; c.fillRect(5, 5, 6, 3);
    c.fillStyle = '#22d3ee'; c.fillRect(5, 2, 6, 4);
    c.fillStyle = '#cffafe'; c.fillRect(6, 2, 2, 2);
  });
  d('burger', c => {
    c.fillStyle = '#b45309'; c.fillRect(3, 3, 10, 3);
    c.fillStyle = '#f59e0b'; c.fillRect(4, 3, 8, 2);
    c.fillStyle = '#22c55e'; c.fillRect(2, 6, 12, 2);
    c.fillStyle = '#78350f'; c.fillRect(3, 8, 10, 2);
    c.fillStyle = '#fde047'; c.fillRect(3, 10, 10, 1);
    c.fillStyle = '#d97706'; c.fillRect(3, 11, 10, 3);
    c.fillStyle = '#fef08a'; c.fillRect(5, 3, 1, 1); c.fillRect(9, 3, 1, 1);
  });
  d('lasagna', c => {
    c.fillStyle = '#b45309'; c.fillRect(2, 4, 12, 9);
    c.fillStyle = '#f59e0b'; c.fillRect(3, 5, 10, 7);
    c.fillStyle = '#dc2626'; c.fillRect(3, 6, 10, 2);
    c.fillStyle = '#fef08a'; c.fillRect(3, 9, 10, 2);
    c.fillStyle = '#facc15'; c.fillRect(3, 4, 10, 1);
  });
  d('cooked_cortexshroom', c => {
    c.fillStyle = '#ca8a04'; c.fillRect(6, 9, 4, 6);
    c.fillStyle = '#fde047'; c.fillRect(7, 9, 2, 5);
    c.fillStyle = '#db2777'; c.fillRect(3, 5, 10, 4);
    c.fillStyle = '#ff55cc'; c.fillRect(4, 3, 8, 5);
    c.fillStyle = '#55ffee'; c.fillRect(5, 5, 2, 2); c.fillRect(9, 4, 2, 2);
  });
  d('raw_glowfish', c => {
    c.fillStyle = '#0891b2'; c.fillRect(3, 5, 9, 6); c.fillRect(12, 6, 2, 4);
    c.fillStyle = '#22d3ee'; c.fillRect(4, 6, 7, 4);
    c.fillStyle = '#cffafe'; c.fillRect(5, 6, 4, 1);
    c.fillStyle = '#111827'; c.fillRect(5, 7, 1, 1);
  });
  d('cooked_glowfish', c => {
    c.fillStyle = '#0369a1'; c.fillRect(3, 5, 9, 6); c.fillRect(12, 6, 2, 4);
    c.fillStyle = '#38bdf8'; c.fillRect(4, 6, 7, 4);
    c.fillStyle = '#fde047'; c.fillRect(5, 6, 4, 1);
    c.fillStyle = '#111827'; c.fillRect(5, 7, 1, 1);
  });
  d('raw_snapper', c => {
    c.fillStyle = '#6b21a8'; c.fillRect(3, 5, 9, 6); c.fillRect(12, 6, 2, 4);
    c.fillStyle = '#a855f7'; c.fillRect(4, 6, 7, 4);
    c.fillStyle = '#facc15'; c.fillRect(5, 7, 1, 1); c.fillRect(8, 6, 2, 1);
  });
  d('cooked_snapper', c => {
    c.fillStyle = '#701a75'; c.fillRect(3, 5, 9, 6); c.fillRect(12, 6, 2, 4);
    c.fillStyle = '#d946ef'; c.fillRect(4, 6, 7, 4);
    c.fillStyle = '#ffffff'; c.fillRect(5, 6, 4, 1);
  });
  d('sunfin', c => {
    c.fillStyle = '#ca8a04'; c.fillRect(3, 5, 9, 6); c.fillRect(12, 6, 2, 4);
    c.fillStyle = '#facc15'; c.fillRect(4, 6, 7, 4);
    c.fillStyle = '#fef08a'; c.fillRect(5, 6, 4, 1);
    c.fillStyle = '#ff55cc'; c.fillRect(6, 4, 3, 1); c.fillRect(5, 7, 1, 1);
  });
  d('sunfin_feast', c => {
    c.fillStyle = '#92400e'; c.fillRect(2, 6, 12, 7);
    c.fillStyle = '#f59e0b'; c.fillRect(3, 5, 10, 7);
    c.fillStyle = '#fef08a'; c.fillRect(4, 6, 8, 3);
    c.fillStyle = '#ff55cc'; c.fillRect(6, 4, 4, 2);
    c.fillStyle = '#ffffff'; c.fillRect(5, 6, 2, 1);
  });

  // Gear, Toys & Equipment
  d('bouncy_ball', c => {
    c.fillStyle = '#be185d'; c.fillRect(4, 3, 8, 10); c.fillRect(3, 4, 10, 8);
    c.fillStyle = '#ff4fd8'; c.fillRect(4, 4, 8, 8);
    c.fillStyle = '#ffee55'; c.fillRect(3, 7, 10, 2);
    c.fillStyle = '#ffffff'; c.fillRect(5, 4, 2, 2);
  });
  d('boat', c => {
    c.fillStyle = '#53385e'; c.fillRect(2, 8, 12, 5);
    c.fillStyle = '#8f699e'; c.fillRect(3, 7, 10, 4);
    c.fillStyle = '#c59ad9'; c.fillRect(3, 6, 10, 2);
    c.fillStyle = '#fde047'; c.fillRect(10, 4, 2, 6);
  });
  d('auleric_saddle', c => {
    c.fillStyle = '#78350f'; c.fillRect(3, 5, 10, 6);
    c.fillStyle = '#b45309'; c.fillRect(4, 6, 8, 4);
    c.fillStyle = '#d97706'; c.fillRect(5, 6, 6, 2);
    c.fillStyle = '#fde047'; c.fillRect(6, 10, 4, 2);
  });
  d('amethyst_wand', c => {
    for (let i = 2; i < 11; i++) {
      c.fillStyle = '#4a3057'; c.fillRect(i, 13 - i, 2, 2);
      c.fillStyle = '#9f72b5'; c.fillRect(i, 13 - i, 1, 1);
    }
    c.fillStyle = '#9333ea'; c.fillRect(9, 2, 5, 5);
    c.fillStyle = '#e879f9'; c.fillRect(10, 3, 3, 3);
    c.fillStyle = '#ffffff'; c.fillRect(11, 3, 1, 1);
  });
  d('philosophy_armor', c => {
    c.fillStyle = '#9a3412'; c.fillRect(2, 3, 12, 10);
    c.fillStyle = '#ff8811'; c.fillRect(3, 3, 10, 9);
    c.fillStyle = '#fb923c'; c.fillRect(4, 4, 8, 7);
    c.fillStyle = '#ffee55'; c.fillRect(6, 5, 4, 4);
    c.fillStyle = '#ffffff'; c.fillRect(6, 5, 2, 1);
  });
  d('philosophy_necklace', c => {
    c.fillStyle = '#ca8a04'; c.fillRect(4, 2, 8, 2); c.fillRect(3, 4, 2, 4); c.fillRect(11, 4, 2, 4);
    c.fillStyle = '#fde047'; c.fillRect(5, 2, 6, 1);
    c.fillStyle = '#c2410c'; c.fillRect(5, 7, 6, 6);
    c.fillStyle = '#ff8811'; c.fillRect(6, 8, 4, 4);
    c.fillStyle = '#fef08a'; c.fillRect(7, 9, 2, 2);
  });
  d('philosophy_sigil', c => {
    c.fillStyle = '#c2410c'; c.fillRect(3, 3, 10, 10);
    c.fillStyle = '#ff8811'; c.fillRect(4, 4, 8, 8);
    c.fillStyle = '#1e1b4b'; c.fillRect(6, 6, 4, 4);
    c.fillStyle = '#ffee55'; c.fillRect(7, 7, 2, 2);
  });

  // Tools
  tool('cortaxe', '#7a5a94', '#d4b8eb', '#53385e', '#9f72b5', '#e9d5ff', 'axe');
  tool('cortpickaxe', '#7a5a94', '#d4b8eb', '#53385e', '#9f72b5', '#e9d5ff', 'pick');
  tool('cortvel', '#7a5a94', '#d4b8eb', '#53385e', '#9f72b5', '#e9d5ff', 'shovel');
  tool('cortword', '#7a5a94', '#d4b8eb', '#53385e', '#9f72b5', '#f3e8ff', 'sword');
  tool('fishing_rod', '#7a5a94', '#d4b8eb', '#cbd5e1', '#e2e8f0', '#ffffff', 'rod');

  // === 10-STAGE MINING CRACK OVERLAY ===
  for (let s = 0; s < 10; s++) {
    const c = makeCanvas();
    const ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i <= s * 2; i++) {
      const x1 = hash2D(i, s, 901) * 16, y1 = hash2D(s, i, 902) * 16;
      const x2 = x1 + (hash2D(i, s, 903) - 0.5) * 8, y2 = y1 + (hash2D(i, s, 904) - 0.5) * 8;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    CRACK_TEX.push(texFromCanvas(c));
  }
}
buildTextures();
