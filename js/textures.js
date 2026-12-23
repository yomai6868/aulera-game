// =========================================================================
// 3. PROCEDURAL 16x16 PIXEL TEXTURES (Incl. Empty/Filled Bundles & Fish)
// =========================================================================
const BLOCK_TEX = {};
const ITEM_SPRITES = {};
const CRACK_TEX = [];

function makeCanvas(w = 16, h = 16) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function texFromCanvas(c) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  t.encoding = THREE.sRGBEncoding; t.generateMipmaps = false; return t;
}
function pxNoise(ctx, c1, c2, density = 0.28, seed = 1) {
  ctx.fillStyle = c1; ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = c2;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (hash2D(x, y, seed) < density) ctx.fillRect(x, y, 1, 1);
}
function regBlock(id, key, fn) {
  const c = makeCanvas(); const ctx = c.getContext('2d'); fn(ctx);
  BLOCK_TEX[id] = texFromCanvas(c);
  if (key) ITEM_SPRITES[key] = c.toDataURL();
}

function buildTextures() {
  regBlock(B.BEDROCK, null, c => pxNoise(c, '#1e2028', '#111318', 0.45, 99));
  regBlock(B.GRASS, 'auleric_grass', c => { pxNoise(c, '#4ea86d', '#3b8c57', 0.35, 1); c.fillStyle='#86efac'; for(let i=0;i<14;i++) c.fillRect((i*5)%16,(i*3)%16,1,2); });
  regBlock(B.SUNDER_GRASS, null, c => { pxNoise(c, '#43255c', '#2c173d', 0.35, 2); c.fillStyle='#a855f7'; for(let i=0;i<12;i++) c.fillRect((i*7)%16,(i*5)%16,1,2); });
  regBlock(B.VERDANT_GRASS, null, c => { pxNoise(c, '#1e7a4b', '#145936', 0.35, 3); c.fillStyle='#5ef29e'; for(let i=0;i<14;i++) c.fillRect((i*3)%16,(i*7)%16,1,2); });
  regBlock(B.DREAMSOIL, 'dreamsoil', c => { pxNoise(c, '#6e4e63', '#593e50', 0.4, 4); c.fillStyle='#87637a'; for(let i=0;i<10;i++) c.fillRect((i*4)%16,(i*6)%16,2,1); });
  regBlock(B.ASTRITE, 'astrite', c => { pxNoise(c, '#73798c', '#5e6375', 0.42, 5); c.fillStyle='#969db3'; for(let i=0;i<8;i++) c.fillRect((i*5)%15,(i*7)%15,2,1); });
  regBlock(B.ASTRITE_BRICKS, 'astrite_bricks', c => { pxNoise(c, '#7e8599', '#676d80', 0.3, 6); c.fillStyle='#3c404d'; c.fillRect(0,7,16,1); c.fillRect(0,15,16,1); c.fillRect(7,0,1,8); c.fillRect(15,8,1,8); });
  regBlock(B.ASTRITE_CHISELED, 'astrite_chiseled', c => { pxNoise(c, '#8b92a8', '#6f7587', 0.25, 7); c.strokeStyle='#3c404d'; c.strokeRect(1.5,1.5,13,13); c.fillStyle='#ffd95c'; c.fillRect(6,6,4,4); });
  regBlock(B.ASTRITE_ORE, null, c => { pxNoise(c, '#73798c', '#5e6375', 0.4, 8); c.fillStyle='#ff8811'; c.fillRect(3,3,3,3); c.fillRect(10,6,3,3); c.fillRect(5,11,3,3); c.fillStyle='#ffe066'; c.fillRect(4,4,1,1); c.fillRect(11,7,1,1); });
  regBlock(B.AMETHYST, 'amethyst_block', c => { pxNoise(c, '#9933ff', '#6b1ab8', 0.4, 9); c.fillStyle='#e5a3ff'; c.fillRect(2,2,4,2); c.fillRect(9,10,3,3); });
  regBlock(B.AULERIC_SNOW, 'auleric_snow', c => { pxNoise(c, '#fff394', '#f2de5c', 0.3, 10); c.fillStyle='#fffbd1'; for(let i=0;i<10;i++) c.fillRect((i*6)%16,(i*5)%16,2,1); });
  regBlock(B.BLACK_ICE, null, c => { pxNoise(c, '#182436', '#0e1726', 0.35, 11); c.fillStyle='#5eead4'; c.fillRect(2,2,2,10); c.fillRect(11,4,2,8); });
  regBlock(B.TAR, null, c => { pxNoise(c, '#12081c', '#260d3d', 0.35, 12); c.fillStyle='#8b33ff'; c.fillRect(4,5,2,2); c.fillRect(11,10,2,2); });
  regBlock(B.WATER, null, c => { pxNoise(c, '#0ea5e9', '#38bdf8', 0.35, 13); c.fillStyle='#bae6fd'; c.fillRect(2,4,5,1); c.fillRect(9,11,5,1); });
  regBlock(B.PLASTIC_BLOCK, 'plastic_block', c => { pxNoise(c, '#ff66c4', '#ff47b8', 0.14, 16); c.fillStyle='#ffffff'; c.fillRect(2,2,5,2); });
  regBlock(B.CORTEXSTEM, 'cortexstem', c => { pxNoise(c, '#d9c5e8', '#bfa3d4', 0.28, 17); c.fillStyle='#8e6aa8'; c.fillRect(3,0,1,16); c.fillRect(11,0,1,16); });
  regBlock(B.CORTEXCAP, 'cortexcap', c => { const g = c.createLinearGradient(0,0,16,16); g.addColorStop(0,'#ff55cc'); g.addColorStop(0.5,'#55ffee'); g.addColorStop(1,'#ffee55'); c.fillStyle=g; c.fillRect(0,0,16,16); c.fillStyle='rgba(255,255,255,0.65)'; c.fillRect(3,3,3,3); c.fillRect(10,9,3,3); });
  regBlock(B.CORTEXPLANKS, 'cortexplanks', c => { pxNoise(c, '#9f72b0', '#895f99', 0.25, 18); c.fillStyle='#53385e'; c.fillRect(0,3,16,1); c.fillRect(0,7,16,1); c.fillRect(0,11,16,1); c.fillRect(0,15,16,1); });
  regBlock(B.CORTEX_STAIRS, 'cortex_stairs', c => { pxNoise(c, '#9f72b0', '#895f99', 0.25, 18); c.fillStyle='#53385e'; c.fillRect(0,7,16,1); });
  regBlock(B.CORTEX_SLAB, 'cortex_slab', c => { pxNoise(c, '#9f72b0', '#895f99', 0.25, 18); c.fillStyle='#53385e'; c.fillRect(0,12,16,1); });
  regBlock(B.CORTEX_FENCE, 'cortex_fence', c => { c.clearRect(0,0,16,16); c.fillStyle='#895f99'; c.fillRect(6,1,4,14); c.fillRect(1,4,14,2); c.fillRect(1,10,14,2); });
  regBlock(B.CORTEX_DOOR, 'cortex_door', c => { pxNoise(c, '#895f99', '#6f4c7d', 0.2, 18); c.strokeStyle='#3d2847'; c.strokeRect(1.5,1.5,13,13); c.fillStyle='#fde047'; c.fillRect(11,8,2,2); });
  regBlock(B.SUNDER_STEM, 'sunder_stem', c => { pxNoise(c, '#581c87', '#3b0764', 0.3, 19); c.fillStyle='#a855f7'; c.fillRect(4,0,1,16); });
  regBlock(B.SUNDER_CAP, 'sunder_cap', c => { pxNoise(c, '#7e22ce', '#581c87', 0.35, 20); c.fillStyle='#e879f9'; c.fillRect(3,4,3,3); c.fillRect(10,10,2,2); });
  regBlock(B.SUNDER_PLANKS, 'sunder_planks', c => { pxNoise(c, '#6b21a8', '#521a82', 0.28, 21); c.fillStyle='#2e1065'; c.fillRect(0,4,16,1); c.fillRect(0,9,16,1); c.fillRect(0,14,16,1); });
  regBlock(B.VERDANT_STEM, 'verdant_stem', c => { pxNoise(c, '#166534', '#14532d', 0.3, 22); c.fillStyle='#4ade80'; c.fillRect(5,0,1,16); });
  regBlock(B.VERDANT_CAP, 'verdant_cap', c => { pxNoise(c, '#22c55e', '#16a34a', 0.32, 23); c.fillStyle='#bbf7d0'; c.fillRect(2,3,3,3); c.fillRect(9,8,3,3); });
  regBlock(B.VERDANT_PLANKS, 'verdant_planks', c => { pxNoise(c, '#15803d', '#116932', 0.25, 24); c.fillStyle='#052e16'; c.fillRect(0,4,16,1); c.fillRect(0,9,16,1); c.fillRect(0,14,16,1); });

  const plant = (id, key, fn) => regBlock(id, key, c => { c.clearRect(0,0,16,16); fn(c); });
  plant(B.CORTEXSHROOM, 'cortexshroom', c => { c.fillStyle='#e9d5ff'; c.fillRect(6,9,4,7); c.fillStyle='#ff55cc'; c.fillRect(3,4,10,5); c.fillStyle='#ffee55'; c.fillRect(5,5,2,2); c.fillRect(10,6,2,2); });
  plant(B.SUNDER_SHROOM, 'sunder_shroom', c => { c.fillStyle='#581c87'; c.fillRect(6,9,4,7); c.fillStyle='#c026d3'; c.fillRect(3,4,10,5); c.fillStyle='#f0abfc'; c.fillRect(5,5,2,2); });
  plant(B.GLOWFERN, 'glowfern', c => { c.fillStyle='#22c55e'; c.fillRect(7,5,2,11); c.fillRect(4,7,3,2); c.fillRect(9,6,3,2); c.fillStyle='#86efac'; c.fillRect(6,3,4,3); });
  plant(B.NEON_REED, 'neon_reed', c => { c.fillStyle='#10b981'; c.fillRect(7,2,2,14); c.fillStyle='#6ee7b7'; c.fillRect(5,4,6,3); });
  plant(B.BUBBLEBULB, 'bubblebulb', c => { c.fillStyle='#16a34a'; c.fillRect(7,9,2,7); c.fillStyle='#38bdf8'; c.fillRect(5,3,6,6); c.fillStyle='#e0f2fe'; c.fillRect(6,4,2,2); });
  plant(B.TWISTVINE, 'twistvine', c => { c.fillStyle='#059669'; c.fillRect(7,2,2,14); c.fillRect(4,5,3,2); c.fillRect(9,9,3,2); });
  plant(B.STARBLOOM, 'starbloom', c => { c.fillStyle='#16a34a'; c.fillRect(7,8,2,8); c.fillStyle='#fde047'; c.fillRect(4,4,8,4); c.fillRect(6,2,4,8); });
  plant(B.ALIEN_WHEAT, 'alien_wheat', c => { c.fillStyle='#facc15'; c.fillRect(3,4,2,12); c.fillRect(7,2,2,14); c.fillRect(11,5,2,11); });
  plant(B.STRAWBERRY_BUSH, null, c => { c.fillStyle='#15803d'; c.fillRect(2,6,12,9); c.fillStyle='#f43f5e'; c.fillRect(4,7,3,3); c.fillRect(9,9,3,3); c.fillStyle='#fde047'; c.fillRect(5,8,1,1); });

  regBlock(B.WORKBENCH, 'workbench', c => { pxNoise(c, '#9f72b0', '#7c528c', 0.25, 30); c.strokeStyle='#2e1a36'; c.strokeRect(0.5,0.5,15,15); c.fillStyle='#ffee55'; c.fillRect(3,3,10,1); c.fillRect(3,7,10,1); c.fillRect(3,11,10,1); c.fillRect(6,3,1,9); c.fillRect(10,3,1,9); });
  regBlock(B.COOKING_POT, 'cooking_pot', c => { pxNoise(c, '#383e4a', '#282c36', 0.3, 31); c.fillStyle='#ff6b1a'; c.fillRect(4,12,8,3); c.fillStyle='#38bdf8'; c.fillRect(3,3,10,3); });
  regBlock(B.FURNACE, 'furnace', c => { pxNoise(c, '#6b7280', '#4b5563', 0.35, 36); c.fillStyle='#1f2937'; c.fillRect(4,8,8,6); c.fillStyle='#f97316'; c.fillRect(6,10,4,3); });
  regBlock(B.CHEST, 'chest', c => { pxNoise(c, '#a16207', '#854d0e', 0.25, 32); c.strokeStyle='#3b240f'; c.strokeRect(0.5,0.5,15,15); c.fillStyle='#fde047'; c.fillRect(7,6,2,4); });
  regBlock(B.SIGN, 'sign', c => { pxNoise(c, '#b08456', '#946b42', 0.25, 33); c.fillStyle='#6e4e2e'; c.fillRect(7,10,2,6); c.strokeStyle='#3b240f'; c.strokeRect(1.5,1.5,13,9); });
  regBlock(B.AULERIC_BED, 'auleric_bed', c => { c.fillStyle='#53385e'; c.fillRect(0,10,16,6); c.fillStyle='#ff4fd8'; c.fillRect(0,4,16,6); c.fillStyle='#ffee55'; c.fillRect(1,2,5,3); });
  regBlock(B.BULLAFOOBLE, 'bullafooble', c => { pxNoise(c, '#ff8fd6', '#e067b4', 0.25, 34); c.fillStyle='#ffd6f0'; c.fillRect(2,2,12,3); });
  regBlock(B.GRAVESTONE, null, c => { pxNoise(c, '#64748b', '#475569', 0.35, 37); c.fillStyle='#e2e8f0'; c.fillRect(5,4,6,2); c.fillRect(7,2,2,7); });
  regBlock(B.FROZEN_STATUE, 'frozen_statue', c => { pxNoise(c, '#67e8f9', '#06b6d4', 0.25, 35); c.fillStyle='#ffffff'; c.fillRect(5,4,6,8); });

  const d = (k, fn) => { const c = makeCanvas(); fn(c.getContext('2d')); ITEM_SPRITES[k] = c.toDataURL(); };
  const tool = (k, handle, head, kind) => d(k, c => {
    c.fillStyle = handle; for (let i=2;i<11;i++) c.fillRect(i,14-i,2,2);
    c.fillStyle = head;
    if (kind==='pick'){ c.fillRect(6,2,8,2); c.fillRect(11,3,2,5); }
    if (kind==='axe'){ c.fillRect(7,2,6,5); c.fillRect(11,5,3,3); }
    if (kind==='shovel'){ c.fillRect(10,2,4,4); }
    if (kind==='sword'){ for(let i=5;i<14;i++) c.fillRect(i,14-i,2,2); c.fillStyle='#fde047'; c.fillRect(4,9,5,2); }
    if (kind==='rod'){ c.fillStyle='#e2e8f0'; c.fillRect(12,3,1,9); c.fillStyle='#f43f5e'; c.fillRect(11,11,3,2); }
  });
  // Empty & Filled Bundle sprites
  d('bundle', c => { c.fillStyle='#b45309'; c.fillRect(4,6,8,8); c.fillStyle='#d97706'; c.fillRect(5,7,6,6); c.fillStyle='#fde047'; c.fillRect(5,5,6,2); c.fillRect(7,2,2,3); });
  d('bundle_full', c => { c.fillStyle='#92400e'; c.fillRect(3,5,10,9); c.fillStyle='#f59e0b'; c.fillRect(4,6,8,7); c.fillStyle='#fde047'; c.fillRect(4,4,8,2); c.fillRect(6,2,4,2); });
  d('void_bundle', c => { c.fillStyle='#4c1d95'; c.fillRect(4,6,8,8); c.fillStyle='#7c3aed'; c.fillRect(5,7,6,6); c.fillStyle='#e879f9'; c.fillRect(5,5,6,2); c.fillRect(7,2,2,3); });
  d('void_bundle_full', c => { c.fillStyle='#3b0764'; c.fillRect(3,5,10,9); c.fillStyle='#9333ea'; c.fillRect(4,6,8,7); c.fillStyle='#f0abfc'; c.fillRect(4,4,8,2); c.fillRect(6,2,4,2); });

  d('cortexrod', c => { c.fillStyle='#c4a3d9'; for(let i=2;i<14;i++) c.fillRect(i,14-i,2,2); c.fillRect(5,6,2,2); c.fillRect(9,10,2,2); });
  d('philosophy_stone', c => { c.fillStyle='#ff8811'; c.fillRect(5,3,6,10); c.fillRect(4,5,8,6); c.fillStyle='#ffee55'; c.fillRect(6,5,3,3); });
  d('amethyst_dust', c => { c.fillStyle='#d946ef'; c.fillRect(5,6,6,6); c.fillRect(4,8,8,3); c.fillStyle='#f5d0fe'; c.fillRect(6,7,2,2); });
  d('black_ice_crystal', c => { c.fillStyle='#0f172a'; c.fillRect(6,2,4,12); c.fillStyle='#22d3ee'; c.fillRect(7,3,2,10); c.fillStyle='#cffafe'; c.fillRect(7,4,1,4); });
  d('baahfluff', c => { c.fillStyle='#ffd6f0'; c.fillRect(3,5,10,7); c.fillRect(5,3,6,9); c.fillStyle='#fff'; c.fillRect(5,5,4,3); });
  d('plastic', c => { c.fillStyle='#f8fafc'; c.fillRect(3,4,10,8); c.fillStyle='#38bdf8'; c.fillRect(4,5,8,2); });
  d('cream', c => { c.fillStyle='#fefce8'; c.fillRect(4,3,8,10); c.fillStyle='#cbd5e1'; c.fillRect(3,11,10,3); });
  d('strawberry', c => { c.fillStyle='#f43f5e'; c.fillRect(4,5,8,8); c.fillStyle='#fde047'; c.fillRect(6,7,1,1); c.fillRect(9,9,1,1); c.fillStyle='#22c55e'; c.fillRect(5,3,6,2); });
  d('raw_pork', c => { c.fillStyle='#fda4af'; c.fillRect(3,5,10,7); c.fillStyle='#ffe4e6'; c.fillRect(5,7,6,3); });
  d('cooked_pork', c => { c.fillStyle='#92400e'; c.fillRect(3,5,10,7); c.fillStyle='#d97706'; c.fillRect(5,7,6,3); });
  d('bread', c => { c.fillStyle='#d97706'; c.fillRect(2,6,12,7); c.fillStyle='#fde047'; c.fillRect(4,5,8,3); });
  d('ice_cream', c => { c.fillStyle='#d97706'; c.fillRect(6,9,4,6); c.fillStyle='#f472b6'; c.fillRect(4,5,8,4); c.fillStyle='#67e8f9'; c.fillRect(5,2,6,3); });
  d('burger', c => { c.fillStyle='#d97706'; c.fillRect(3,3,10,3); c.fillStyle='#22c55e'; c.fillRect(2,6,12,2); c.fillStyle='#78350f'; c.fillRect(3,8,10,2); c.fillStyle='#fde047'; c.fillRect(3,10,10,1); c.fillStyle='#d97706'; c.fillRect(3,11,10,3); });
  d('lasagna', c => { c.fillStyle='#f59e0b'; c.fillRect(2,4,12,9); c.fillStyle='#ef4444'; c.fillRect(2,6,12,2); c.fillStyle='#fef08a'; c.fillRect(2,9,12,2); });
  d('cooked_cortexshroom', c => { c.fillStyle='#fde047'; c.fillRect(6,9,4,6); c.fillStyle='#ff55cc'; c.fillRect(3,4,10,5); c.fillStyle='#55ffee'; c.fillRect(5,5,2,2); });
  d('raw_glowfish', c => { c.fillStyle='#22d3ee'; c.fillRect(3,5,9,6); c.fillRect(12,6,2,4); c.fillStyle='#111'; c.fillRect(4,6,2,2); });
  d('cooked_glowfish', c => { c.fillStyle='#38bdf8'; c.fillRect(3,5,9,6); c.fillRect(12,6,2,4); c.fillStyle='#fde047'; c.fillRect(4,6,2,2); });
  d('raw_snapper', c => { c.fillStyle='#a855f7'; c.fillRect(3,5,9,6); c.fillRect(12,6,2,4); c.fillStyle='#facc15'; c.fillRect(4,6,2,2); });
  d('cooked_snapper', c => { c.fillStyle='#c026d3'; c.fillRect(3,5,9,6); c.fillRect(12,6,2,4); c.fillStyle='#fff'; c.fillRect(4,6,2,2); });
  d('sunfin', c => { c.fillStyle='#facc15'; c.fillRect(3,5,9,6); c.fillRect(12,6,2,4); c.fillStyle='#ff55cc'; c.fillRect(4,6,2,2); });
  d('sunfin_feast', c => { c.fillStyle='#f59e0b'; c.fillRect(2,5,12,7); c.fillStyle='#fef08a'; c.fillRect(4,6,8,4); c.fillStyle='#ff55cc'; c.fillRect(6,4,4,2); });
  d('bouncy_ball', c => { c.fillStyle='#ff4fd8'; c.fillRect(4,3,8,10); c.fillRect(3,4,10,8); c.fillStyle='#ffee55'; c.fillRect(4,6,8,3); c.fillStyle='#fff'; c.fillRect(5,4,2,2); });
  d('boat', c => { c.fillStyle='#8f699e'; c.fillRect(2,8,12,5); c.fillStyle='#6f4c7d'; c.fillRect(3,6,10,2); c.fillStyle='#ffee55'; c.fillRect(10,4,2,6); });
  d('auleric_saddle', c => { c.fillStyle='#b45309'; c.fillRect(3,5,10,6); c.fillStyle='#fde047'; c.fillRect(6,10,4,2); });
  d('amethyst_wand', c => { c.fillStyle='#7c528c'; for(let i=2;i<11;i++) c.fillRect(i,14-i,2,2); c.fillStyle='#e879f9'; c.fillRect(10,2,4,4); c.fillStyle='#fff'; c.fillRect(11,3,1,1); });
  d('philosophy_armor', c => { c.fillStyle='#ff8811'; c.fillRect(3,3,10,10); c.fillStyle='#ffee55'; c.fillRect(6,5,4,4); });
  d('philosophy_necklace', c => { c.fillStyle='#fde047'; c.fillRect(4,3,8,2); c.fillRect(3,4,2,4); c.fillRect(11,4,2,4); c.fillStyle='#ff8811'; c.fillRect(6,8,4,5); });
  d('philosophy_sigil', c => { c.fillStyle='#ff8811'; c.fillRect(4,4,8,8); c.fillStyle='#1e1b4b'; c.fillRect(6,6,4,4); c.fillStyle='#ffee55'; c.fillRect(7,7,2,2); });
  tool('cortaxe', '#c4a3d9', '#9f72b0', 'axe');
  tool('cortpickaxe', '#c4a3d9', '#9f72b0', 'pick');
  tool('cortvel', '#c4a3d9', '#9f72b0', 'shovel');
  tool('cortword', '#c4a3d9', '#9f72b0', 'sword');
  tool('fishing_rod', '#c4a3d9', '#e2e8f0', 'rod');

  for (let s = 0; s < 10; s++) {
    const c = makeCanvas(); const ctx = c.getContext('2d');
    ctx.strokeStyle = 'rgba(0,0,0,0.88)'; ctx.lineWidth = 1.25;
    for (let i = 0; i <= s * 2; i++) {
      const x1 = hash2D(i, s, 901) * 16, y1 = hash2D(s, i, 902) * 16;
      const x2 = x1 + (hash2D(i, s, 903) - 0.5) * 8, y2 = y1 + (hash2D(i, s, 904) - 0.5) * 8;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    CRACK_TEX.push(texFromCanvas(c));
  }
}
buildTextures();

