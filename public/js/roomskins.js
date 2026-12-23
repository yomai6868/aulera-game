// ROOM SKINS: PvZ 2 style lawns (themed tiles, ground and big props around the board)
const ROOM_SKINS = (() => {
  const art = (rows, pal) => makePixelDataURL(rows, pal);
  const K = '#000000';

  const cactus = art(['....KK....','...KGGK...','...KGLK.KK','KK.KGGKKGK','KGKKGLKKGK','KGKKGGGGGK','KGGGGLKKK.','.KKKGGK...','...KGLK...','...KGGK...','...KGLK...','..KKGGKK..'], { K, G: '#2f9e44', L: '#69db7c' });
  const pyramid = art(['......KK......','.....KYDK.....','....KYYDDK....','...KYYYDDDK...','..KYYYYDDDDK..','.KYYYYYDDDDDK.','KYYYYYYDDDDDDK','KKKKKKKKKKKKKK'], { K, Y: '#f2c66d', D: '#b9853f' });
  const skull = art(['.KKKKKK.','KWWWWWWK','KWKWWKWK','KWKWWKWK','KWWKKWWK','.KWWWWK.','.KWKWKK.','..KKKK..'], { K, W: '#f1ead7' });
  const pine = art(['.....WW.....','....KWWK....','...KGWWGK...','..KWWGGWWK..','...KGGGGK...','..KGWWGGGK..','.KWWGGGWWWK.','..KGGGGGGK..','.KGWWGGGGGK.','KWWGGGGWWWWK','KKKKKBBKKKKK','....KBBK....'], { K, W: '#ffffff', G: '#1c6b4a', B: '#7a4a21' });
  const snowman = art(['...KKKK...','...KKKK...','..KKKKKK..','..KWWWWK..','..KWKWKK..','..KWWOOOK.','..KRRRRK..','.KWWWKWWK.','KWWWWWWWWK','KWWWWKWWWK','.KWWWWWWK.','..KKKKKK..'], { K, W: '#ffffff', O: '#ff922b', R: '#e03131' });
  const ice = art(['....KK....','..KKIWK...','.KIIIWWKK.','.KIDIIWIIK','KIIDIIIIIK','KDIIIDIIDK','KKKKKKKKKK'], { K, I: '#a5d8ff', W: '#ffffff', D: '#4dabf7' });
  const tree = art(['...KKKKKK...','..KGGLLGGK..','.KGLLGGGGGK.','KGGGGGRGGLGK','KGRGGGGGGGGK','KGGGLGGDGRGK','.KGGGGDDGGK.','..KKDGGDKK..','....KBBK....','....KBBK....','....KBBK....','...KBBBBK...'], { K, G: '#2b8a3e', L: '#51cf66', D: '#1b5e2b', R: '#fa5252', B: '#8d5524' });
  const flower = art(['..KKK...','.KPPPK..','KPPYPPK.','.KPPPK..','..KGK...','.GKGKGG.','..GGGG..','...KG...'], { K, P: '#ff6b9d', Y: '#ffe066', G: '#2f9e44' });
  const fence = art(['.KK..KK..','KWWKKWWK.','KWWKKWWKK','KWWWWWWWW','KWWKKWWKK','KWWWWWWWW','KWWKKWWKK','KKKKKKKK.'], { K, W: '#f8f9fa' });
  const lava = art(['...KKKKKK...','.KKOOYOOOKK.','KOOYYOOOROOK','KOROOOYYOOOK','KOOOORROOYOK','.KKOOOOOOKK.','...KKKKKK...'], { K, O: '#ff7b00', Y: '#ffd43b', R: '#e8590c' });
  const fire = art(['....R...','...RR...','..RRORR.','.RROORR.','RROYOORR','ROYYYYOR','ROYWWYOR','.ROYYOR.','KKKKKKKK'], { K, R: '#e03131', O: '#ff7b00', Y: '#ffd43b', W: '#fff3bf' });
  const fungus = art(['...KKKK...','.KKRRRRKK.','KRRORRRRRK','KRRRRRORRK','KKKKSSKKKK','...KSSK...','...KSSK...','..KSSSSK..'], { K, R: '#c2255c', O: '#ffa94d', S: '#e8c4a0' });
  const glow = art(['KKKKKKKK','KYYDYYWK','KYWYYDYK','KDYYWYYK','KYYDYYDK','KWYYYWYK','KYDYDYYK','KKKKKKKK'], { K, Y: '#ffd43b', D: '#c77c02', W: '#fff3bf' });

  // props: [image, side, position % from top, size multiplier]
  return {
    garden: { name: 'GARDEN', bg: 'bg-blue', light: '#7ccf4f', dark: '#62b73a', ground: '#8a5a34', edge: '#3f7d25',
      props: [[tree, 'left', 0, 1], [flower, 'left', 45, .6], [fence, 'left', 78, .8], [tree, 'right', 55, 1], [flower, 'right', 4, .6], [fence, 'right', 30, .8]] },
    desert: { name: 'DESERT', bg: 'bg-brown', light: '#f4d58d', dark: '#e3bc6a', ground: '#c99752', edge: '#8a5a2b',
      props: [[pyramid, 'left', 0, 1.1], [cactus, 'left', 42, .9], [skull, 'left', 82, .55], [cactus, 'right', 4, .9], [skull, 'right', 45, .55], [pyramid, 'right', 72, 1.1]] },
    snowy: { name: 'SNOWY', bg: 'bg-blue', light: '#f1f8ff', dark: '#cbe3f7', ground: '#dbeafe', edge: '#7ba7d0',
      props: [[pine, 'left', 0, 1], [ice, 'left', 45, .75], [snowman, 'left', 68, .85], [snowman, 'right', 0, .85], [pine, 'right', 38, 1], [ice, 'right', 80, .75]] },
    nether: { name: 'NETHER', bg: 'bg-darkred', light: '#8f3b3b', dark: '#6e2a2c', ground: '#3d1517', edge: '#1d0809',
      props: [[fungus, 'left', 0, .95], [lava, 'left', 46, 1], [fire, 'left', 74, .7], [glow, 'right', 0, .65], [fire, 'right', 34, .7], [lava, 'right', 72, 1]] }
  };
})();

function applyRoomSkin(skinId) {
  const skin = ROOM_SKINS[skinId] || ROOM_SKINS.garden;
  const screen = document.getElementById('game-screen');
  screen.classList.remove('bg-purple', 'bg-blue', 'bg-brown', 'bg-darkred');
  screen.classList.add(skin.bg);
  const lawn = document.getElementById('lawn');
  if (lawn.dataset.skin === skinId) return;
  lawn.dataset.skin = skinId;
  ['light', 'dark', 'ground', 'edge'].forEach(k => lawn.style.setProperty(`--${k}`, skin[k]));
  lawn.querySelectorAll('.lawn-prop').forEach(p => p.remove());
  skin.props.forEach(([src, side, top, size]) => {
    const img = document.createElement('img');
    img.src = src;
    img.alt = '';
    img.className = `lawn-prop ${side}`;
    img.style.top = `calc(${top}% - ${top / 100} * var(--prop) * ${size})`;
    img.style.width = `calc(var(--prop) * ${size})`;
    img.style.maxHeight = `calc(var(--prop) * ${size})`;
    lawn.appendChild(img);
  });
}
