// pixel art for every card, added to the browser catalog
(() => {
  const P = { K: '#000', W: '#fff', R: '#dc2626', O: '#f97316', Y: '#facc15', G: '#4d9a3f', L: '#8fd16f', D: '#1f5130',
    B: '#7a4a24', T: '#d9a066', P: '#f39cb2', M: '#a855f7', C: '#38bdf8', U: '#1e40af', S: '#9ca3af', N: '#4b5563' };
  const ART = {
    salmon: '........|..KKK...|.KRRRKKK|KWKRRRRK|KRRPPRKK|.KPPPK.K|..KKK...|........',
    rabbit: '.KK..KK.|.KPKKPK.|.KTTTTK.|KTKTTKTK|KTTPPTTK|KTWWWWTK|.KTTTTK.|..KKKK..',
    goat: 'YK....KY|KYKKKKYK|KWWWWWWK|KKWWWWKK|KWYWWYWK|KWWWWWWK|.KWPPWK.|..KSSK..',
    panda: 'KK....KK|KKKKKKKK|KWWWWWWK|KKKWWKKK|KKWWWWKK|KWWKKWWK|KWWWWWWK|.KKKKKK.',
    nautilus: '..KKKK..|.KOWOWK.|KWOWOWOK|KOWTTOWK|KWTKTWOK|KTTTTOK.|KPPKKK..|K.K.....',
    camel: '.KK.....|KTTK....|KKTK.KK.|..KTKTTK|..KTTTTK|..KTTTTK|..KBKKBK|..KK..KK',
    allay: '..KKKK..|.KCCCCK.|KCUCCUCK|KCCCCCCK|WKCCCCKW|WWKCCKWW|W.KCCK.W|...KK...',
    zombie: 'KKKKKKKK|KGGGGGGK|KGGGGGGK|KKKGGKKK|KGGDDGGK|KGDGGDGK|KGGGGGGK|KKKKKKKK',
    spider: '........|K.KKKK.K|KKNNNNKK|.NRNNRN.|KNNRRNNK|K.NNNN.K|K.K..K.K|........',
    warden: 'C......C|CKKKKKKC|KUUUUUUK|KUKKKKUK|KUUCCUUK|KUWCCWUK|KUUCCUUK|.KKKKKK.',
    vampire: 'KKKKKKKK|KKWWWWKK|KWWWWWWK|KRKWWKRK|KWWWWWWK|KWKKKKWK|KWWRWRWK|.KKKKKK.',
    camel_husk: '.KK.....|KGGK....|KRGK.KK.|..KGKGGK|..KGDGGK|..KGGDGK|..KDKKDK|..KK..KK',
    zombie_nautilus: '..KKKK..|.KGDGDK.|KDGDGDGK|KGDLLGDK|KDLRLDGK|KLLLLGK.|KGGKKK..|K.K.....',
    piglin: 'KKKKKKKK|KPPPPPPK|PKPPPPKP|PWKPPKWP|PPPPPPPP|KPKTTKPK|WPTTTTPW|.KKKKKK.',
    brute: 'KKKKKKKK|KBBBBBBK|BKPPPPKB|PRKPPKRP|PPPPPPPP|KPKTTKPK|WYTTTTYW|.KKKKKK.',
    zpiglin: 'KKKKKKKK|KPPPGGGK|PKPPGGKG|PWKPGKKG|PPPPGGGG|KPKTTKGK|WPTTLLGW|.KKKKKK.',
    witch: '...KK...|..KMMK..|.KNNNNK.|KNNGGNNK|.KSSSSK.|.KUSSUK.|.KSSDSK.|..KSSK..',
    large_slime: 'KKKKKKKK|KLLLLLLK|KLDDLDDK|KLDDLDDK|KLLLLLLK|KLLLDDLK|KLLLLLLK|KKKKKKKK',
    small_slime: '........|........|.KKKKKK.|.KLDLDK.|.KLLLLK.|.KLLDLK.|.KKKKKK.|........',
    tropical_slime: 'KKKKKKKK|KOOOOOOK|KOWWOWWK|KOWKOWKK|KOOOOOOK|KCCCKKCK|KCCCCCCK|KKKKKKKK',
    pillager: 'KKKKKKKK|KSSSSSSK|SNNNNNNS|SGWSSWGS|SSSNNSSS|KSSNNSSK|BKSNNSKB|BBKKKKBB',
    vex: 'W......W|WWKKKKWW|WKCCCCKW|.KCKCKK.|.KCCCCK.|..KCCKS.|...KK.S.|.......S',
    creaking_heart: 'KKKKKKKK|KBTBBTBK|KBBKKBBK|KTKOOKTK|KBKOYKBK|KBBKKBBK|KBTBBTBK|KKKKKKKK',
    creaking: 'B..BB..B|BKKKKKKB|KNBNNBNK|KOONNOOK|KNNNNNNK|KBNKKNBK|.KBNNBK.|..KKKK..',
    blub: '........|..KKKK..|.KCCCCK.|KCWCCWCK|KCKCCKCK|KCCCCCCK|.KKKKKK.|........',
    harmonizer: 'Y.YYYY.Y|YKKKKKKY|KMMMMMMK|KMYMMYMK|KMMMMMMK|KMKWWKMK|KMMKKMMK|.KKKKKK.',
    singer: '......YY|.KKKK.Y.|KPPPPKY.|KPKPKPK.|KPPPPPK.|KPPKKPK.|.KPPPK..|..KKK...'
  };
  const reuse = { chicken: 'chicken', villager: 'villager', creeper: 'creeper', llama: 'llama', evoker: 'evoker', enderman: 'enderman' };
  const old = Object.fromEntries(CARD_CATALOG.map(c => [c.id, c.sprite]));
  CARD_CATALOG.splice(0, CARD_CATALOG.length, ...Object.values(Cards.CARDS).map(c => ({
    ...c, sprite: old[c.id] || SKINS[reuse[c.id]] || (ART[c.id] ? makePixelDataURL(ART[c.id].split('|'), P) : makePixelDataURL(['K......K', 'KRKKKKRK', '.KRRRRK.', 'KRYRRYRK', 'KRRRRRRK', '.KRWWRK.', '..KRRK..', '...KK...'], { K: '#000', R: '#b00020', Y: '#fde047', W: '#fff' }, 8))
  })));
})();

// ---------- shared symbols ----------
const PIX = (rows, c) => makePixelDataURL(rows.split('|'), { K: '#000', C: c }, 8);
const STAT_ICONS = {
  cost: PIX('..KKKK..|.KCCCCK.|KCCCCCCK|KCCCCCCK|KCCCCCCK|KCCCCCCK|.KCCCCK.|..KKKK..', '#22c55e'),
  atk: PIX('KK....KK|KCK..KCK|.KCKKCK.|..KCCK..|..KCCK..|.KCKKCK.|KCK..KCK|KK....KK', '#eab308'),
  hp: PIX('.KK..KK.|KCCKKCCK|KCCCCCCK|KCCCCCCK|KCCCCCCK|.KCCCCK.|..KCCK..|...KK...', '#dc2626')
};
const statIcon = (kind, value) => `<span class="num-icon" title="${kind.toUpperCase()}" style="background-image:url(${STAT_ICONS[kind]})">${value}</span>`;
// 7x7 diagram: the card is the white tile, coloured tiles are where it can go
function patternGrid(pattern, kind) {
  let cells = '';
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
    const on = Cards.reach(pattern, 3, 3, x, y, () => false);
    cells += `<i class="${x === 3 && y === 3 ? 'me' : on ? 'on' : ''}"></i>`;
  }
  return `<div class="pattern-grid ${kind}" title="${kind === 'move' ? 'Movement' : 'Attack'}">${cells}</div>`;
}
