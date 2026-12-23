// =========================================================================
// PIXEL-ART SKINS (CAT & DOG) + SEARCHABLE ANIMATED GIF LIBRARY
// =========================================================================
const SKINS = {};

function makePixelDataURL(grid, palette, scale = 8) {
  const h = grid.length;
  const w = grid[0].length;
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext('2d');
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const ch = grid[y][x];
      if (ch === '.') continue;
      ctx.fillStyle = palette[ch];
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c.toDataURL();
}

SKINS.cat = makePixelDataURL([
  'K.K..K.K',
  'KOK..KOK',
  'KOOOOOOK',
  'KOWKOWOK',
  'KOOOPOOK',
  'KOOOOOOK',
  '.KWWWWK.',
  '..KKKK..'
], { K: '#000000', O: '#ff9f43', W: '#ffffff', P: '#ff6b9d' });

SKINS.dog = makePixelDataURL([
  '.KKKKKK.',
  'KBBBBBBK',
  'KBKBBKBK',
  'KBBBBBBK',
  'KBLLLLBK',
  'KBLKKLBK',
  '.KLLLLK.',
  '..KKKK..'
], { K: '#000000', B: '#8d5524', L: '#d9a066' });

const GIF_CATALOG = [
  { tag: 'wave hello hi',   label: 'WAVE',  url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExaXJqOXQ2azV1eW9qMm16aXVzZ3h2c3M3Z2R3bGF1a2x4dTF1bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/xT9IgG50Fb7Mi0prBC/giphy.gif' },
  { tag: 'cat vibe dance',  label: 'VIBE',  url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExbGRrY212d255cTVnOHZ0bXlqY3N0cWJ1YTR2ZnB0Z3l2N2N0cCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/JIX9t2j0ZTN9S/giphy.gif' },
  { tag: 'dog happy smile', label: 'DOG',   url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExZ3p6aG52aTVmMXR4cWJ1YTR2ZnB0Z3l2N2N0cCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/4T7e4DmcrP9du/giphy.gif' },
  { tag: 'gg win party',    label: 'GG',    url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExbXJqOXQ2azV1eW9qMm16aXVzZ3h2c3M3Z2R3bGF1a2x4dTF1bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l0MYt5jPR6QX5pnqM/giphy.gif' }
];
