'use strict';

window.addEventListener('error', e => { console.warn('Aulera guard:', e.message); });
window.addEventListener('unhandledrejection', e => { console.warn('Aulera promise guard:', e.reason); });

if (typeof THREE === 'undefined') {
  document.getElementById('error-banner').style.display = 'flex';
  throw new Error('Three.js failed to load');
}

// =========================================================================
// 1. CONSTANTS, HUGE 1024x1024 WORLD (±512) & SEEDED NOISE
// =========================================================================
const WORLD_MIN = -512;
const WORLD_MAX = 512;
const WORLD_SIZE = WORLD_MAX - WORLD_MIN;
const WORLD_HEIGHT = 64;
const CHUNK_SIZE = 16;
const SEA_LEVEL = 18;
const GRAVITY = 31.0;
const JUMP_VELOCITY = 9.6;
const FALL_MULT = 1.12;
const COYOTE_TIME = 0.12;
const JUMP_BUFFER = 0.12;
const DAY_LENGTH = 260;

let renderRadius = 4; // Configurable 3..6 in P menu
let worldSeed = 20261220;
let currentWorldCode = 'AULERA';
let currentWorldName = 'Auleric Realm';
let isHost = true;

const BIOME_NAMES = [
  'Auleric Plane',
  'Auleric Sunder',
  'Auleric Peaks',
  'Verdant Cortex Forest',
  'Auleric Ocean'
];

function hash2D(x, z, s = 0) {
  let n = Math.imul(x | 0, 374761393) + Math.imul(z | 0, 668265263) + Math.imul((s + worldSeed) | 0, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function smoothNoise(x, z, scale, seed = 0) {
  const sx = x / scale, sz = z / scale;
  const x0 = Math.floor(sx), z0 = Math.floor(sz);
  const fx = sx - x0, fz = sz - z0;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(x0, z0, seed), b = hash2D(x0 + 1, z0, seed);
  const c = hash2D(x0, z0 + 1, seed), d = hash2D(x0 + 1, z0 + 1, seed);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
function fbm(x, z, scale, octaves = 3, seed = 0) {
  let val = 0, amp = 0.5, freq = 1, max = 0;
  for (let i = 0; i < octaves; i++) {
    val += smoothNoise(x * freq, z * freq, scale, seed + i * 31) * amp;
    max += amp; amp *= 0.5; freq *= 2;
  }
  return val / max;
}
function hashCodeStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) || 123456;
}

