// =========================================================================
// PURE PIXEL-ART BITMAPS: TITLE LOGO, SKINS, CARDS, ICONS & GIF CATALOG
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

const BITMAP_FONT = {
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  D: ['11110','10001','10001','10001','10001','10001','11110']
};

function makeCubicTitleDataURL(text, scale = 8) {
  const letterW = 5, letterH = 7, gap = 1, pad = 1;
  const gridW = text.length * (letterW + gap) - gap + pad * 2;
  const gridH = letterH + pad * 2;
  const filled = Array.from({ length: gridH }, () => Array(gridW).fill(0));
  for (let i = 0; i < text.length; i++) {
    const ch = BITMAP_FONT[text[i]];
    if (!ch) continue;
    const ox = pad + i * (letterW + gap);
    for (let y = 0; y < letterH; y++) {
      for (let x = 0; x < letterW; x++) {
        if (ch[y][x] === '1') filled[pad + y][ox + x] = 1;
      }
    }
  }
  const c = document.createElement('canvas');
  c.width = gridW * scale;
  c.height = gridH * scale;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#000000';
  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      if (filled[y][x]) continue;
      let touch = false;
      for (let dy = -1; dy <= 1 && !touch; dy++) {
        for (let dx = -1; dx <= 1 && !touch; dx++) {
          const ny = y + dy, nx = x + dx;
          if (ny >= 0 && ny < gridH && nx >= 0 && nx < gridW && filled[ny][nx]) touch = true;
        }
      }
      if (touch) ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  ctx.fillStyle = '#ffffff';
  for (let y = 0; y < gridH; y++) {
    for (let x = 0; x < gridW; x++) {
      if (filled[y][x]) ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c.toDataURL();
}

const TITLE_DATA_URL = makeCubicTitleDataURL('BLOCKBOARD', 8);

const ICONS = {
  emerald: makePixelDataURL([
    '..KKK..',
    '.KGGGK.',
    'KGLGGGK',
    'KGGGGDK',
    'KGGDDDK',
    '.KDDDK.',
    '..KKK..'
  ], { K: '#000', G: '#22c55e', L: '#86efac', D: '#15803d' }, 4),

  sword: makePixelDataURL([
    '....KKK',
    '...KWWK',
    '..KWWK.',
    '.KWWK..',
    'KBBK...',
    'KDK....',
    'KK.....'
  ], { K: '#000', W: '#e5e7eb', B: '#92400e', D: '#78350f' }, 4),

  heart: makePixelDataURL([
    '.KK.KK.',
    'KRRKRRK',
    'KRWRRRK',
    'KRRRRRK',
    '.KRRRK.',
    '..KRK..',
    '...K...'
  ], { K: '#000', R: '#ef4444', W: '#fecaca' }, 4),

  crossRed: makePixelDataURL([
    '..KKK..',
    '..KRK..',
    'KKKRKKK',
    'KRRRRRK',
    'KKKRKKK',
    '..KRK..',
    '..KKK..'
  ], { K: '#000', R: '#ef4444' }, 4),

  crossBlue: makePixelDataURL([
    '..KKK..',
    '..KBK..',
    'KKKBKKK',
    'KBBBBBK',
    'KKKBKKK',
    '..KBK..',
    '..KKK..'
  ], { K: '#000', B: '#3b82f6' }, 4)
};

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

// Minecraft-themed Cards Catalog
const CARD_CATALOG = [
  {
    id: 'pig',
    name: 'PIG',
    rarity: 'COMMON',
    maxCopies: 40,
    cost: 1,
    attack: 1,
    health: 1,
    moveRange: 1,
    attackRange: 1,
    sprite: makePixelDataURL([
      'PPPPPPPP',
      'PPPPPPPP',
      'PPPPPPPP',
      'KWKPPKWK',
      'PPDDDDPP',
      'PPDKDKPP',
      'PPDDDDPP',
      'PPPPPPPP'
    ], { K: '#000000', P: '#f39cb2', D: '#e56d92', W: '#ffffff' })
  },
  {
    id: 'cow',
    name: 'COW',
    description: 'Has 50% chance to miss attack',
    rarity: 'COMMON',
    maxCopies: 40,
    cost: 1,
    attack: 2,
    health: 2,
    moveRange: 1,
    attackRange: 1,
    sprite: makePixelDataURL([
      'HBBBBBBH',
      'BWWBBBBB',
      'BWBBBBWB',
      'KWKBBKWK',
      'BBBWWBBB',
      'BPPPPPPB',
      'BPKPPKPB',
      'BPPPPPPB'
    ], { K: '#000000', B: '#4a3222', W: '#ffffff', H: '#bdbdbd', P: '#e8a5a5' })
  }
];

const GIF_CATALOG = [
  { tag: 'wave hello hi',   label: 'WAVE',  url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExaXJqOXQ2azV1eW9qMm16aXVzZ3h2c3M3Z2R3bGF1a2x4dTF1bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/xT9IgG50Fb7Mi0prBC/giphy.gif' },
  { tag: 'cat vibe dance',  label: 'VIBE',  url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExbGRrY212d255cTVnOHZ0bXlqY3N0cWJ1YTR2ZnB0Z3l2N2N0cCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/JIX9t2j0ZTN9S/giphy.gif' },
  { tag: 'dog happy smile', label: 'DOG',   url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExZ3p6aG52aTVmMXR4cWJ1YTR2ZnB0Z3l2N2N0cCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/4T7e4DmcrP9du/giphy.gif' },
  { tag: 'gg win party',    label: 'GG',    url: 'https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExbXJqOXQ2azV1eW9qMm16aXVzZ3h2c3M3Z2R3bGF1a2x4dTF1bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l0MYt5jPR6QX5pnqM/giphy.gif' }
];

// More profile pictures (8x8 pixel faces)
[
  ['chicken', '.KKKKKK.|KWWWWWWK|KWKWWKWK|KWYYYYWK|KWYYYYWK|KWWRRWWK|KWWRRWWK|.KKKKKK.'],
  ['cow', 'HKKKKKKH|KBWWBBBK|KWKBBKWK|KBBWWBBK|KPPPPPPK|KPKPPKPK|KPPPPPPK|.KKKKKK.'],
  ['llama', 'KK....KK|KTKKKKTK|KTTTTTTK|KKWTTWKK|KTWWWWTK|KTWKKWTK|KTWWWWTK|.KKKKKK.'],
  ['horse', 'KB....BK|KBKKKKBK|KBBWWBBK|KKBWWBKK|KBBWWBBK|KBTTTTBK|KTKTTKTK|.KKKKKK.'],
  ['creeper', 'GGLGGGLG|GKKGGKKG|LKKGGKKG|GGGKKGGL|GGKKKKGG|LGKKKKGG|GGKGGKGL|GLGGGGGG'],
  ['charged_creeper', 'CCWCCCWC|CKKCCKKC|WKKCCKKC|CCCKKCCW|CCKKKKCC|WCKKKKCC|CCKCCKCW|CWCCCCCC'],
  ['enderman', 'KKKKKKKK|KKKKKKKK|KKKKKKKK|MVMKKMVM|KKKKKKKK|KKKKKKKK|KKKKKKKK|KKKKKKKK'],
  ['strider', 'D.D..D.D|.KKKKKK.|KRRRRRRK|KWKRRKWK|KRRRRRRK|KRDDDDRK|KRRRRRRK|.KKKKKK.'],
  ['villager', 'KTTTTTTK|TTTTTTTT|TBBBBBBT|TWGTTGWT|TTTNNTTT|TTTNNTTT|TKKNNKKT|KTTNNTTK'],
  ['vindicator', 'KSSSSSSK|SSSSSSSS|SKKKKKKS|SWGSSGWS|SSSNNSSS|SSSNNSSS|SSKNNKSS|KSSNNSSK'],
  ['evoker', 'KSSSSSSK|SSSSSSSS|SSKSSKSS|SWGSSGWS|SSSNNSSS|SYSNNSYS|DDDNNDDD|DDDYYDDD']
].forEach(([id, rows]) => {
  SKINS[id] = makePixelDataURL(rows.split('|'), {
    K: '#000', W: '#fff', Y: '#fbbf24', R: '#c0392b', H: '#bbb', B: '#6b4423', P: '#e8a5a5', T: '#c69c6d',
    G: id === 'villager' || id === 'vindicator' || id === 'evoker' ? '#15803d' : '#3fae3f',
    L: '#86d672', C: '#38bdf8', M: '#c026d3', V: '#f5d0fe', D: id === 'evoker' ? '#27272a' : '#7f1d1d',
    N: id === 'villager' ? '#a97c50' : '#7c858c', S: '#9aa5ab'
  });
});
