// =========================================================================
// 6. SPARSE `worldDeltas` & DYNAMIC CHUNK STREAMING (24x24 Chunks!)
// =========================================================================
// "x,y,z" -> blockId. Indexed per chunk so generating a chunk never scans every edit in the world.
class DeltaMap extends Map {
  constructor() { super(); this.byChunk = new Map(); }
  _ck(k) { const p = k.split(','); return Math.floor(p[0] / CHUNK_SIZE) + ',' + Math.floor(p[2] / CHUNK_SIZE); }
  set(k, v) {
    super.set(k, v);
    const ck = this._ck(k); let st = this.byChunk.get(ck);
    if (!st) this.byChunk.set(ck, st = new Set());
    st.add(k); return this;
  }
  delete(k) { const had = super.delete(k); if (had) { const st = this.byChunk.get(this._ck(k)); if (st) st.delete(k); } return had; }
  clear() { super.clear(); this.byChunk.clear(); }
  forChunk(cx, cz, fn) {
    const st = this.byChunk.get(cx + ',' + cz); if (!st) return;
    for (const k of st) { const p = k.split(','); fn(+p[0], +p[1], +p[2], this.get(k)); }
  }
}
const worldDeltas = new DeltaMap();
const activeChunks = new Map();      // "cx,cz" -> { group, data: Uint8Array }

function cKey(cx, cz) { return `${cx},${cz}`; }
function chunkCoord(w) { return Math.floor(w / CHUNK_SIZE); }

function getBiome(wx, wz) {
  // Wide noise scales for grand regions across the huge world
  const temp = fbm(wx, wz, 110, 3, 11);
  const moist = fbm(wx, wz, 95, 3, 29);
  const ocean = fbm(wx, wz, 130, 2, 47);
  if (Math.hypot(wx, wz) < 28) return 0; // Plane around spawn
  if (ocean > 0.68 && Math.hypot(wx, wz) > 32) return 4; // Ocean
  if (temp > 0.62) return 2; // Peaks
  if (moist < 0.34) return 1; // Sunder
  if (moist > 0.60) return 3; // Verdant Forest
  return 0; // Plane
}

function getTerrainHeight(wx, wz, biome) {
  const base = Math.floor(18 + fbm(wx, wz, 48, 3, 101) * 7);
  if (biome === 2) return Math.min(48, base + 9 + Math.floor(fbm(wx, wz, 28, 3, 19) * 14));
  if (biome === 4) return 11;
  return base;
}

function generateChunkData(cx, cz) {
  const data = new Uint8Array(CHUNK_SIZE * WORLD_HEIGHT * CHUNK_SIZE);
  const idx = (lx, y, lz) => (y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx;
  const set = (lx, y, lz, b) => {
    if (lx >= 0 && lx < CHUNK_SIZE && y >= 0 && y < WORLD_HEIGHT && lz >= 0 && lz < CHUNK_SIZE) data[idx(lx, y, lz)] = b;
  };
  const wx0 = cx * CHUNK_SIZE, wz0 = cz * CHUNK_SIZE;

  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const wx = wx0 + lx, wz = wz0 + lz;
      if (wx < WORLD_MIN || wx >= WORLD_MAX || wz < WORLD_MIN || wz >= WORLD_MAX) continue;
      const biome = getBiome(wx, wz);
      const h = getTerrainHeight(wx, wz, biome);
      set(lx, 0, lz, B.BEDROCK);
      for (let y = 1; y <= h; y++) {
        let b = B.ASTRITE;
        if (y === h) b = [B.GRASS, B.SUNDER_GRASS, B.AULERIC_SNOW, B.VERDANT_GRASS, B.DREAMSOIL][biome];
        else if (y >= h - 3) b = B.DREAMSOIL;
        else if (hash2D(wx + y, wz - y, 303) < 0.04) b = B.ASTRITE_ORE;
        set(lx, y, lz, b);
      }
      if (biome === 4) for (let wy = h + 1; wy <= SEA_LEVEL; wy++) set(lx, wy, lz, B.WATER);
      if (biome === 1 && hash2D(wx, wz, 404) < 0.05 && h <= 21) set(lx, h, lz, B.TAR);

      const r = hash2D(wx, wz, 707);
      if (biome === 0) {
        if (r < 0.025) set(lx, h + 1, lz, B.CORTEXSHROOM);
        else if (r > 0.05 && r < 0.07) set(lx, h + 1, lz, B.ALIEN_WHEAT);
        else if (r > 0.08 && r < 0.095) set(lx, h + 1, lz, B.STRAWBERRY_BUSH);
        else if (r > 0.992 && lx >= 2 && lx <= 13 && lz >= 2 && lz <= 13) {
          const mh = 4 + Math.floor(hash2D(wx, wz, 55) * 2);
          for (let i = 1; i <= mh; i++) set(lx, h + i, lz, B.CORTEXSTEM);
          for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            set(lx + dx, h + mh + 1, lz + dz, B.CORTEXCAP);
          }
        }
      } else if (biome === 1) {
        if (r < 0.03) set(lx, h + 1, lz, B.SUNDER_SHROOM);
        else if (r > 0.992 && lx >= 2 && lx <= 13 && lz >= 2 && lz <= 13) {
          const mh = 4;
          for (let i = 1; i <= mh; i++) set(lx, h + i, lz, B.SUNDER_STEM);
          for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            set(lx + dx, h + mh + 1, lz + dz, B.SUNDER_CAP);
          }
        }
      } else if (biome === 2 && r < 0.025) {
        set(lx, h + 1, lz, B.BLACK_ICE); set(lx, h + 2, lz, B.BLACK_ICE);
      } else if (biome === 3) {
        if (r > 0.986 && lx >= 2 && lx <= 13 && lz >= 2 && lz <= 13) {
          const mh = 5;
          for (let i = 1; i <= mh; i++) set(lx, h + i, lz, B.VERDANT_STEM);
          for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) {
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2) continue;
            set(lx + dx, h + mh + 1, lz + dz, B.VERDANT_CAP);
          }
        } else if (r < 0.14) {
          const vp = [B.GLOWFERN, B.NEON_REED, B.BUBBLEBULB, B.TWISTVINE, B.STARBLOOM];
          set(lx, h + 1, lz, vp[Math.floor(r * 500) % vp.length]);
        }
      }
    }
  }

  // Deterministic chunk structures (Amethyst Geode, Temple, Pod, Dungeon)
  const sr = hash2D(cx, cz, 888);
  if (sr < 0.08) {
    const gx = 8, gy = 9, gz = 8;
    for (let x=-3;x<=3;x++) for (let y=-3;y<=3;y++) for (let z=-3;z<=3;z++) {
      const d = Math.hypot(x, y, z);
      if (d < 2.2) set(gx+x, gy+y, gz+z, B.AIR);
      else if (d < 3.4) set(gx+x, gy+y, gz+z, B.AMETHYST);
    }
  } else if (sr > 0.94 && cx !== 0 && cz !== 0) {
    const tx = 8, tz = 8, ty = getTerrainHeight(wx0 + tx, wz0 + tz, getBiome(wx0 + tx, wz0 + tz));
    for (let x=-2;x<=2;x++) for (let z=-2;z<=2;z++) set(tx+x, ty, tz+z, B.ASTRITE_BRICKS);
    for (let y=1;y<=3;y++) { set(tx-2,ty+y,tz-2,B.ASTRITE_CHISELED); set(tx+2,ty+y,tz-2,B.ASTRITE_CHISELED); set(tx-2,ty+y,tz+2,B.ASTRITE_CHISELED); set(tx+2,ty+y,tz+2,B.ASTRITE_CHISELED); }
    set(tx, ty + 1, tz, B.CHEST);
  }

  // Apply sparse player deltas for this chunk
  worldDeltas.forChunk(cx, cz, (x, y, z, b) => set(x - wx0, y, z - wz0, b));
  return data;
}

function getBlock(wx, wy, wz) {
  const x = Math.floor(wx), y = Math.floor(wy), z = Math.floor(wz);
  if (x < WORLD_MIN || x >= WORLD_MAX || y < 0 || y >= WORLD_HEIGHT || z < WORLD_MIN || z >= WORLD_MAX) return B.AIR;
  const dk = `${x},${y},${z}`;
  if (worldDeltas.has(dk)) return worldDeltas.get(dk);
  const cx = chunkCoord(x), cz = chunkCoord(z);
  const ch = activeChunks.get(cKey(cx, cz));
  if (ch) {
    const lx = x - cx * CHUNK_SIZE, lz = z - cz * CHUNK_SIZE;
    return ch.data[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx];
  }
  const h = getTerrainHeight(x, z, getBiome(x, z));
  return y <= h ? B.ASTRITE : B.AIR;
}
function isSolid(wx, wy, wz) { return !!BLOCK_META[getBlock(wx, wy, wz)]?.solid; }
function getSurfaceY(wx, wz) {
  const b = getBiome(wx, wz);
  const h = getTerrainHeight(wx, wz, b);
  for (let y = Math.min(WORLD_HEIGHT - 1, h + 10); y >= 0; y--) if (isSolid(wx, y, wz)) return y;
  return Math.max(SEA_LEVEL, h);
}

const DIRS = [
  { d: [1,0,0], c: [[1,0,1],[1,0,0],[1,1,0],[1,1,1]], shade: 0.88 },
  { d: [-1,0,0], c: [[0,0,0],[0,0,1],[0,1,1],[0,1,0]], shade: 0.82 },
  { d: [0,1,0], c: [[0,1,1],[1,1,1],[1,1,0],[0,1,0]], shade: 1.0 },
  { d: [0,-1,0], c: [[0,0,0],[1,0,0],[1,0,1],[0,0,1]], shade: 0.65 },
  { d: [0,0,1], c: [[0,0,1],[1,0,1],[1,1,1],[0,1,1]], shade: 0.92 },
  { d: [0,0,-1], c: [[1,0,0],[0,0,0],[0,1,0],[1,1,0]], shade: 0.78 }
];
const matCache = {};
function getBlockMat(b) {
  if (matCache[b]) return matCache[b];
  const meta = BLOCK_META[b] || {};
  const m = new THREE.MeshLambertMaterial({
    map: BLOCK_TEX[b] || BLOCK_TEX[B.ASTRITE],
    vertexColors: true,
    transparent: !!meta.transparent || !!meta.liquid,
    opacity: b === B.WATER ? 0.68 : (b === B.TAR ? 0.88 : 1.0),
    side: meta.cross ? THREE.DoubleSide : THREE.FrontSide
  });
  matCache[b] = m; return m;
}

function buildChunkMesh(cx, cz, data) {
  const group = new THREE.Group();
  const buckets = new Map();
  const getBk = b => { if (!buckets.has(b)) buckets.set(b, { pos:[], norm:[], uv:[], col:[], idx:[] }); return buckets.get(b); };
  const wx0 = cx * CHUNK_SIZE, wz0 = cz * CHUNK_SIZE;
  const at = (lx, y, lz) => {
    if (lx < 0 || lx >= CHUNK_SIZE || lz < 0 || lz >= CHUNK_SIZE) return getBlock(wx0 + lx, y, wz0 + lz);
    if (y < 0 || y >= WORLD_HEIGHT) return B.AIR;
    return data[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx];
  };
  for (let lx = 0; lx < CHUNK_SIZE; lx++) {
    for (let lz = 0; lz < CHUNK_SIZE; lz++) {
      const x = wx0 + lx, z = wz0 + lz;
      for (let y = 0; y < WORLD_HEIGHT; y++) {
        const b = data[(y * CHUNK_SIZE + lz) * CHUNK_SIZE + lx];
        if (b === B.AIR || b === B.FROZEN_STATUE) continue;
        const meta = BLOCK_META[b] || {};
        const bk = getBk(b);
        if (meta.cross) {
          const q = (p1,p2,p3,p4) => {
            const i0 = bk.pos.length / 3;
            bk.pos.push(...p1,...p2,...p3,...p4);
            for (let k=0;k<4;k++){ bk.norm.push(0,1,0); bk.col.push(1,1,1); }
            bk.uv.push(0,0, 1,0, 1,1, 0,1);
            bk.idx.push(i0,i0+1,i0+2, i0,i0+2,i0+3);
          };
          q([x+0.15,y,z+0.15],[x+0.85,y,z+0.85],[x+0.85,y+0.92,z+0.85],[x+0.15,y+0.92,z+0.15]);
          q([x+0.85,y,z+0.15],[x+0.15,y,z+0.85],[x+0.15,y+0.92,z+0.85],[x+0.85,y+0.92,z+0.15]);
          continue;
        }
        const hTop = meta.half ? 0.5 : 1.0;
        for (const f of DIRS) {
          const nb = at(lx + f.d[0], y + f.d[1], lz + f.d[2]);
          const nMeta = BLOCK_META[nb] || {};
          if (nb !== B.AIR && !nMeta.transparent && nb !== b) continue;
          if (nb === b) continue;
          const i0 = bk.pos.length / 3;
          for (const c of f.c) {
            bk.pos.push(x + c[0], y + (c[1] ? hTop : 0), z + c[2]);
            bk.norm.push(f.d[0], f.d[1], f.d[2]);
            bk.col.push(f.shade, f.shade, f.shade);
          }
          bk.uv.push(0,0, 1,0, 1,1, 0,1);
          bk.idx.push(i0,i0+1,i0+2, i0,i0+2,i0+3);
        }
      }
    }
  }
  for (const [b, bk] of buckets) {
    if (!bk.pos.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(bk.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(bk.norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(bk.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(bk.col, 3));
    geo.setIndex(bk.idx);
    const mesh = new THREE.Mesh(geo, getBlockMat(b));
    mesh.receiveShadow = true;
    mesh.castShadow = !BLOCK_META[b]?.liquid && !BLOCK_META[b]?.cross;
    group.add(mesh);
  }
  return group;
}

function loadChunk(cx, cz) {
  const k = cKey(cx, cz);
  if (activeChunks.has(k)) return false;
  if (cx * CHUNK_SIZE < WORLD_MIN || cx * CHUNK_SIZE >= WORLD_MAX || cz * CHUNK_SIZE < WORLD_MIN || cz * CHUNK_SIZE >= WORLD_MAX) return false;
  const data = generateChunkData(cx, cz);
  const group = buildChunkMesh(cx, cz, data);
  scene.add(group);
  activeChunks.set(k, { group, data });
  return true;
}
function unloadChunk(k) {
  const ch = activeChunks.get(k); if (!ch) return;
  scene.remove(ch.group);
  ch.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  activeChunks.delete(k);
}
function rebuildChunk(cx, cz) {
  const k = cKey(cx, cz); if (!activeChunks.has(k)) return;
  unloadChunk(k); loadChunk(cx, cz);
}
let streamOrderR = -1, streamOrder = [];
function updateChunkStreaming() {
  const pcx = chunkCoord(player.pos.x), pcz = chunkCoord(player.pos.z);
  for (const [k] of activeChunks) {
    const [cx, cz] = k.split(',').map(Number);
    if (Math.abs(cx - pcx) > renderRadius + 1 || Math.abs(cz - pcz) > renderRadius + 1) unloadChunk(k);
  }
  // Nearest chunks first. Chunks outside the world are skipped WITHOUT using up this tick's build budget
  // (they used to, which stalled streaming completely whenever the player stood near a world edge).
  if (streamOrderR !== renderRadius) {
    streamOrderR = renderRadius; streamOrder = [];
    for (let dx = -renderRadius; dx <= renderRadius; dx++) for (let dz = -renderRadius; dz <= renderRadius; dz++) streamOrder.push([dx, dz]);
    streamOrder.sort((a, b) => (a[0] * a[0] + a[1] * a[1]) - (b[0] * b[0] + b[1] * b[1]));
  }
  let built = 0;
  for (const [dx, dz] of streamOrder) {
    if (loadChunk(pcx + dx, pcz + dz)) {
      built++;
      if (built >= 3 && gameState === 'playing') return; // Smooth 60fps streaming
    }
  }
  scene.fog.density = 0.011 * (4 / renderRadius);
}

function setWorldBlock(wx, wy, wz, b, broadcast = true) {
  const x = Math.floor(wx), y = Math.floor(wy), z = Math.floor(wz);
  if (x < WORLD_MIN || x >= WORLD_MAX || y < 1 || y >= WORLD_HEIGHT || z < WORLD_MIN || z >= WORLD_MAX) return;
  worldDeltas.set(`${x},${y},${z}`, b);
  const cx = chunkCoord(x), cz = chunkCoord(z);
  rebuildChunk(cx, cz);
  const lx = x - cx * CHUNK_SIZE, lz = z - cz * CHUNK_SIZE;
  if (lx === 0) rebuildChunk(cx - 1, cz);
  if (lx === CHUNK_SIZE - 1) rebuildChunk(cx + 1, cz);
  if (lz === 0) rebuildChunk(cx, cz - 1);
  if (lz === CHUNK_SIZE - 1) rebuildChunk(cx, cz + 1);
  if (b !== B.FROZEN_STATUE) removeFrozenStatue(x, y, z);
  if (b !== B.SIGN) removeSignLabel(x, y, z);
  if (broadcast) netSend({ t: 'blk', x, y, z, b });
}

function getSafeSpawnPosition(wx = 0, wz = 0) {
  const sy = getSurfaceY(wx, wz);
  for (let dx=-1;dx<=1;dx++) for (let dz=-1;dz<=1;dz++) for (let dy=1;dy<=4;dy++) {
    worldDeltas.set(`${wx+dx},${sy+dy},${wz+dz}`, B.AIR);
  }
  return new THREE.Vector3(wx + 0.5, sy + 1.05 + 1.62, wz + 0.5);
}

