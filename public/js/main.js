// =========================================================================
// BLOCKBOARD UI, STACKED DECK BUILDER, TURN-BASED BOARD & BOTS
// =========================================================================
const PIXEL_EMOJI_DEFS = [
  { id: 'smile', label: 'Smile', rows: ['..YYYY..','.YYYYYY.','YYKYYKYY','YYKYYKYY','YYYYYYYY','YKYKKYYY','.YKKKKY.','..YYYY..'], colors: { Y: '#ffd54a', K: '#25202e' } },
  { id: 'laugh', label: 'Laugh', rows: ['..YYYY..','.YYYYYY.','YKKYYKKY','YKKYYKKY','YYYYYYYY','YKKKKKKY','.YKKKKY.','..YYYY..'], colors: { Y: '#ffd54a', K: '#25202e' } },
  { id: 'love', label: 'Love', rows: ['.RR..RR.','RRRRRRRR','RRRRRRRR','.RRRRRR.','..RRRR..','...RR...','....R...','........'], colors: { R: '#f04465' } },
  { id: 'cool', label: 'Cool', rows: ['..YYYY..','.YYYYYY.','YYKKKKYY','YKKKKKKY','YYYYYYYY','YKKKKKKY','.YKKKKY.','..YYYY..'], colors: { Y: '#ffd54a', K: '#171923' } },
  { id: 'cry', label: 'Cry', rows: ['..YYYY..','.YYYYYY.','YYKYYKYY','YYKYYKYY','YYYYYYYY','YYKKKKYY','.YYKKYY.','..YBBY..'], colors: { Y: '#ffd54a', K: '#25202e', B: '#43b8ff' } },
  { id: 'angry', label: 'Angry', rows: ['..RRRR..','.RRRRRR.','RRKKKKRR','RKKRRKKR','RRRRRRRR','RRKKKKRR','.RRRRRR.','..RRRR..'], colors: { R: '#ef5b4f', K: '#291b26' } },
  { id: 'ghost', label: 'Ghost', rows: ['..WWWW..','.WWWWWW.','WWKWWKWW','WWKWWKWW','WWWWWWWW','WWWWWWWW','WW.WW.WW','W..W..W.'], colors: { W: '#f6f7ff', K: '#242033' } },
  { id: 'skull', label: 'Skull', rows: ['..WWWW..','.WWWWWW.','WWKWWKWW','WWKWWKWW','.WWWWWW.','..WKKW..','..W..W..','..W..W..'], colors: { W: '#f1f1e8', K: '#25202e' } },
  { id: 'fire', label: 'Fire', rows: ['...R....','..ROR...','..ROR...','.ROOOR..','.ROYYOR.','ROYYYYOR','ROYYYYOR','.RR..RR.'], colors: { R: '#ef493c', O: '#ff9e35', Y: '#ffe05a' } },
  { id: 'spark', label: 'Sparkle', rows: ['...Y....','...Y....','Y..Y..Y.','.YYYYY..','..YYY...','.YYYYY..','Y..Y..Y.','...Y....'], colors: { Y: '#ffeb74' } },
  { id: 'thumbsup', label: 'Thumbs up', rows: ['....YY..','...YYY..','..YYYY..','..YYYY..','..YYYY..','YYYYYYY.','YKKKKKY.','.YYYYY..'], colors: { Y: '#ffd05a', K: '#5b392e' } },
  { id: 'cat', label: 'Cat', rows: ['K......K','KK....KK','KWW..WWK','KWW..WWK','K..KK..K','K.WWWW.K','.K....K.','..KKKK..'], colors: { K: '#292536', W: '#f4c9a8' } },
  { id: 'frog', label: 'Frog', rows: ['.GG..GG.','GGGGGGGG','GGWGGWGG','GGWGGWGG','GGGGGGGG','GKKKKKKG','.G....G.','..GGGG..'], colors: { G: '#63d46b', W: '#fff8d6', K: '#263b2b' } },
  { id: 'zap', label: 'Zap', rows: ['....YY..','...YYY..','..YYY...','.YYYYY..','...YYY..','..YYY...','.YY.....','YY......'], colors: { Y: '#ffe65b' } },
  { id: 'party', label: 'Party', rows: ['...PPP..','..PPPPP.','.PPPPPPP','..PPPPP.','...PPP..','..Y...Y.','.Y.....Y','Y.......'], colors: { P: '#e68aff', Y: '#ffe05a' } },
  { id: 'heart', label: 'Heart', rows: ['.RR..RR.','RRRRRRRR','RRRRRRRR','RRRRRRRR','.RRRRRR.','..RRRR..','...RR...','....R...'], colors: { R: '#f04465' } }
];

function makePixelEmojiSvg(def) {
  const rects = [];
  def.rows.forEach((row, y) => {
    Array.from(row).forEach((pixel, x) => {
      const color = def.colors[pixel];
      if (color) rects.push(`<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>`);
    });
  });
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" shape-rendering="crispEdges">${rects.join('')}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const PIXEL_EMOJIS = Object.fromEntries(PIXEL_EMOJI_DEFS.map(def => [def.id, {
  ...def,
  src: makePixelEmojiSvg(def),
  token: `:${def.id}:`
}]));
const DECK_LIMIT = 32;
const ownsCard = c => c.cls === 'neutral' || (typeof account !== 'undefined' && account.cards.includes(c.id));
const PATTERNS = { cross: 'Rhombus', cross2: 'Large rhombus', rook: 'Infinite rhombus', circle: 'Circular', square: 'Square',
  square2: 'Large square', diag2: 'Large diagonal', bishop: 'Infinite diagonal', all: 'Anywhere', none: 'None' };

const profile = {
  name: localStorage.getItem('bb_name') || 'PLAYER',
  skin: localStorage.getItem('bb_skin') || 'cat'
};

let deck = [];
try {
  const saved = JSON.parse(localStorage.getItem('bb_deck') || '[]');
  if (Array.isArray(saved)) deck = saved.slice(0, DECK_LIMIT);
} catch (e) { deck = []; }

let deckReturnScreen = 'main-screen';
let currentRoomCode = null;
let currentRoomInstanceId = null;
let myReady = false;

let gameState = null;
window.gameState = null;
let currentMatchId = null;
let myHand = [];
let selectedHandIndex = null;
let selectedUnitUid = null;
let lastTurnId = null;
let selectedCardCursorGhost = null;
let handCardDrag = null;
let pendingBoardAction = false;
let pendingPlacementPreview = null;
let lastUnitInspectClick = { uid: null, at: 0 };

function trackForScreen(screenId) {
  if (screenId === 'room-screen') return 'room';
  if (screenId === 'game-screen') return 'game';
  return 'menu';
}

function saveDeck() {
  localStorage.setItem('bb_deck', JSON.stringify(deck));
}

function getCardDef(id) {
  return CARD_CATALOG.find(c => c.id === id.split(':')[0]) || CARD_CATALOG[0];
}

function countInDeck(id) {
  return deck.filter(cid => cid === id).length;
}

function renderTurnTimer(seconds) {
  const el = document.getElementById('game-timer-text');
  if (!el) return;
  const s = Math.max(0, Number(seconds) || 0);
  el.textContent = `${s}s`;
  el.classList.toggle('urgent', s <= 10);
}

function isMyTurn() {
  return Boolean(gameState && gameState.currentTurnId === Network.getId());
}

// 3D flipping card widget (hover name above, left-click flips with animation)
function createCardElement(cardDef, { onClick, borderColor, hpOverride } = {}) {
  const el = document.createElement('div');
  el.className = 'bb-card';

  const hoverName = document.createElement('div');
  hoverName.className = 'bb-card-hover-name';
  hoverName.textContent = cardDef.name;

  const inner = document.createElement('div');
  inner.className = 'bb-card-inner';
  if (borderColor) inner.style.borderColor = borderColor;

  const currentHp = hpOverride ?? cardDef.health;
  const isDamaged = currentHp < cardDef.health;

  const front = document.createElement('div');
  front.className = 'bb-card-front';
  const fImg = document.createElement('img');
  fImg.src = cardDef.sprite;
  fImg.alt = cardDef.name;
  const frontStats = document.createElement('div');
  frontStats.className = 'card-front-stats';
  frontStats.innerHTML = `
    <div class="card-front-top">
      <span class="front-badge cost"><img src="${ICONS.emerald}" /><span>${cardDef.cost}</span></span>
    </div>
    <div class="card-front-bottom">
      <span class="front-badge atk"><img src="${ICONS.sword}" /><span>${cardDef.attack}</span></span>
      <span class="front-badge hp ${isDamaged ? 'damaged' : ''}"><img src="${ICONS.heart}" /><span>${currentHp}</span></span>
    </div>
  `;
  front.append(fImg, frontStats);

  const back = document.createElement('div');
  back.className = 'bb-card-back';
  back.innerHTML = `
    <div class="card-back-bottom">
      <div class="pattern-box">${patternGrid(cardDef.ap, 'atk')}</div>
      <div class="pattern-box">${patternGrid(cardDef.mp, 'move')}</div>
    </div>
  `;

  inner.append(front, back);
  if (cardDef.description) {
    const desc = document.createElement('div');
    desc.className = 'bb-card-hover-desc';
    desc.textContent = cardDef.description;
    hoverName.appendChild(desc);
  }
  el.classList.add(`cls-${cardDef.cls}`);
  el.append(hoverName, inner);

  el.addEventListener('click', (e) => {
    e.stopPropagation();
    // A pointer drag rotates the card; it must not also flip it on release.
    if (el.__bbSuppressFlipClick) {
      el.__bbSuppressFlipClick = false;
      e.preventDefault();
      return;
    }
    AudioEngine.playFlip();
    el.classList.toggle('flipped');
    if (onClick) onClick(el, e);
    // Board-unit inspection is handled by the board action controller (double-click),
    // so a normal click remains available for selecting, moving, and attacking.
  });
  return el;
}

// One shared interaction controller for the deck preview and the in-match inspector.
// Both screens render the exact same createCardElement() model, including its sprite,
// badges, card back, texture, and flip animation.
function attachCardPreviewRotation(stage, card, options = {}) {
  if (!stage || !card) return null;
  const inner = card.querySelector('.bb-card-inner');
  if (!inner) return null;

  let rotationX = Number(options.rotationX) || 0;
  let rotationY = Number(options.rotationY) || 0;
  let drag = null;
  let clickResetTimer = null;

  const apply = () => {
    const flip = card.classList.contains('flipped') ? 180 : 0;
    inner.style.transform = `rotateX(${rotationX}deg) rotateY(${rotationY + flip}deg)`;
  };

  card.querySelectorAll('img').forEach(img => { img.draggable = false; });
  stage.ondragstart = (event) => event.preventDefault();
  stage.style.userSelect = 'none';

  stage.onpointerdown = (event) => {
    if (event.button !== undefined && event.button !== 0) return;
    drag = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startX: event.clientX,
      startY: event.clientY,
      moved: false
    };
    event.preventDefault();
    try { card.setPointerCapture(event.pointerId); } catch (_) {}
  };

  stage.onpointermove = (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 4) return;
    drag.moved = true;
    drag.x = event.clientX;
    drag.y = event.clientY;
    inner.style.transition = 'none';
    rotationY += dx * 0.8;
    rotationX = Math.max(-60, Math.min(60, rotationX - dy * 0.65));
    apply();
    event.preventDefault();
  };

  const finishDrag = (event) => {
    if (!drag || drag.pointerId !== event.pointerId) return;
    const didMove = drag.moved;
    drag = null;
    inner.style.transition = '';
    if (card.hasPointerCapture && card.hasPointerCapture(event.pointerId)) {
      try { card.releasePointerCapture(event.pointerId); } catch (_) {}
    }
    if (didMove) {
      card.__bbSuppressFlipClick = true;
      if (clickResetTimer) clearTimeout(clickResetTimer);
      clickResetTimer = setTimeout(() => { card.__bbSuppressFlipClick = false; }, 450);
    }
  };

  stage.onpointerup = finishDrag;
  stage.onpointercancel = (event) => {
    if (drag && drag.pointerId === event.pointerId) { drag = null; inner.style.transition = ''; }
  };
  card.addEventListener('click', () => requestAnimationFrame(apply));
  stage.style.touchAction = 'none';
  apply();

  return {
    apply,
    reset(x = 0, y = 0) { rotationX = x; rotationY = y; apply(); }
  };
}
window.attachCardPreviewRotation = attachCardPreviewRotation;

// Full-screen, draggable 3D card inspector opened from a living board unit.
let inspectedCardIndex = -1;
let inspectedUnitSnapshot = null;

function renderCardInspector() {
  if (inspectedCardIndex < 0 || !CARD_CATALOG.length) return;
  const def = CARD_CATALOG[inspectedCardIndex];
  const liveUnit = inspectedUnitSnapshot && inspectedUnitSnapshot.cardId === def.id ? inspectedUnitSnapshot : null;
  const cardDefinition = liveUnit
    ? { ...def, health: liveUnit.maxHp || def.health, attack: liveUnit.attack ?? def.attack }
    : def;
  const stage = document.getElementById('card-inspect-stage');
  const title = document.getElementById('card-inspect-title');
  const subtitle = document.getElementById('card-inspect-subtitle');
  const description = document.getElementById('card-inspect-description');
  const counter = document.getElementById('card-inspect-counter');
  const category = document.getElementById('card-inspect-category');
  if (!stage || !title || !subtitle || !description) return;

  title.textContent = def.name;
  subtitle.textContent = `${def.rarity || 'CARD'}  •  ${def.cls || 'UNKNOWN'}`;
  description.textContent = def.description || 'A card in the Blockboard collection.';
  category.textContent = liveUnit ? `ON THE BOARD  •  ${liveUnit.hp} HP` : 'CARD COLLECTION';
  counter.textContent = `${inspectedCardIndex + 1} / ${CARD_CATALOG.length}`;

  const card = createCardElement(cardDefinition, {
    hpOverride: liveUnit ? liveUnit.hp : cardDefinition.health
  });
  card.classList.add('card-inspector-card');
  const hover = card.querySelector('.bb-card-hover-name');
  if (hover) hover.remove();
  stage.innerHTML = '';
  stage.appendChild(card);

  // Keep the in-match viewer on the exact same card model and drag/flip controls
  // as the deck preview.  The card is rebuilt only when browsing to another entry.
  attachCardPreviewRotation(stage, card, { rotationX: 0, rotationY: 0 });
}

function openCardViewer(cardId, unitSnapshot = null) {
  const cleanId = String(cardId || '').split(':')[0];
  const index = CARD_CATALOG.findIndex(card => card.id === cleanId);
  if (index < 0) return;
  inspectedCardIndex = index;
  inspectedUnitSnapshot = unitSnapshot ? { ...unitSnapshot } : null;
  renderCardInspector();
  document.getElementById('card-inspector').classList.remove('hidden');
  document.body.classList.add('card-inspector-open');
}

function closeCardViewer() {
  const overlay = document.getElementById('card-inspector');
  if (overlay) overlay.classList.add('hidden');
  document.body.classList.remove('card-inspector-open');
  inspectedUnitSnapshot = null;
}

window.closeCardViewer = closeCardViewer;

function stepCardViewer(direction) {
  if (!CARD_CATALOG.length) return;
  inspectedCardIndex = (inspectedCardIndex + direction + CARD_CATALOG.length) % CARD_CATALOG.length;
  inspectedUnitSnapshot = null;
  renderCardInspector();
}

window.openCardViewer = openCardViewer;

function resetLocalRoomSession() {
  closeCardViewer();
  currentRoomCode = null;
  currentRoomInstanceId = null;
  currentMatchId = null;
  if (typeof hitTimes !== 'undefined') hitTimes.clear();
  gameState = null;
  window.gameState = null;
  myHand = [];
  lastTurnId = null;
  selectedHandIndex = null;
  selectedUnitUid = null;
  pendingBoardAction = false;
  pendingPlacementPreview = null;
  lastUnitInspectClick = { uid: null, at: 0 };
  if (window.Blockboard3D && typeof window.Blockboard3D.resetMatch === 'function') window.Blockboard3D.resetMatch(null);
  const boardEl = document.getElementById('game-board');
  if (boardEl) boardEl.innerHTML = '';
  const playersEl = document.getElementById('game-players-strip');
  if (playersEl) playersEl.innerHTML = '';
  const gameChatEl = document.getElementById('game-chat-messages');
  if (gameChatEl) gameChatEl.innerHTML = '';
  renderGameHand();
  hideTurnBanner();
}

const deckSlots = () => deck.reduce((sum, id) => sum + getCardDef(id).slots, 0);

// Deck Builder: NO flip cards, full detailed stats, stacked counts
function renderDeck() {
  // drop whatever no longer fits (older decks were counted one slot per card)
  let used = 0;
  deck = deck.filter(id => (used += getCardDef(id).slots) <= DECK_LIMIT);
  document.getElementById('deck-count-text').textContent = `${deckSlots()}/${DECK_LIMIT}`;
  document.getElementById('deck-slot-count').textContent = deckSlots();

  const colGrid = document.getElementById('card-collection-grid');
  colGrid.innerHTML = '';
  CARD_CATALOG.filter(c => c.deckable).forEach(card => {
    const owned = countInDeck(card.id);
    const box = document.createElement('div');
    box.className = 'deck-catalog-card';
    box.innerHTML = `
      <div class="entry-title">${card.name} <span class="rar-${card.rarity}">(${card.rarity})</span> ${statIcon('cost', card.cost)}</div>
      <div class="deck-catalog-top">
        <div class="entry-art">
          <span class="card-art"><img class="card-img" src="${card.sprite}" alt="${card.name}" /></span>
        </div>
        <div class="entry-chips">
          <span class="stat cls">${card.cls === 'illwilled' ? 'ill-willed' : card.cls}</span>
          <span class="stat move" title="Movement">${PATTERNS[card.mp]}</span>
          <span class="stat reach" title="Attack">${PATTERNS[card.ap]}</span>
        </div>
      </div>
    `;
    box.dataset.card = card.id;
    box.classList.add(`cls-${card.cls}`);
    box.classList.toggle('locked', !ownsCard(card));

    const actions = document.createElement('div');
    actions.className = 'card-actions-row';

    const addBtn = document.createElement('button');
    addBtn.className = 'card-mini-btn add';
    addBtn.textContent = '+';
    addBtn.title = 'Add to deck';
    addBtn.addEventListener('click', () => {
      if (deckSlots() + card.slots <= DECK_LIMIT && owned < card.maxCopies) {
        AudioEngine.playClick();
        deck.push(card.id);
        saveDeck();
        renderDeck();
      }
    });

    const remBtn = document.createElement('button');
    remBtn.className = 'card-mini-btn rem';
    remBtn.textContent = '−';
    remBtn.title = 'Remove from deck';
    remBtn.addEventListener('click', () => {
      const idx = deck.lastIndexOf(card.id);
      if (idx !== -1) {
        AudioEngine.playType();
        deck.splice(idx, 1);
        saveDeck();
        renderDeck();
      }
    });

    if (!ownsCard(card)) {
      addBtn.disabled = true;
      addBtn.title = 'Locked: get it from a vault';
    }
    actions.insertAdjacentHTML('beforeend', `<div class="entry-stats">${statIcon('atk', card.attack)}${statIcon('hp', card.health)}</div>`);
    actions.append(remBtn, addBtn);
    box.appendChild(actions);
    colGrid.appendChild(box);
  });

  // Group deck into stacks by card id
  const counts = new Map();
  deck.forEach(id => counts.set(id, (counts.get(id) || 0) + 1));

  const stacksGrid = document.getElementById('deck-stacks-grid');
  stacksGrid.innerHTML = '';
  counts.forEach((total, id) => {
    const def = getCardDef(id);
    const stack = document.createElement('div');
    stack.className = `deck-stack cls-${def.cls}`;
    stack.dataset.card = id;
    stack.title = `Click to remove one ${def.name}`;

    if (total >= 3) {
      const l2 = document.createElement('div');
      l2.className = 'stack-layer back-2';
      stack.appendChild(l2);
    }
    if (total >= 2) {
      const l1 = document.createElement('div');
      l1.className = 'stack-layer back-1';
      stack.appendChild(l1);
    }

    const top = document.createElement('div');
    top.className = 'stack-layer top';
    const img = document.createElement('img');
    img.src = def.sprite;
    const lbl = document.createElement('div');
    lbl.className = 'stack-label';
    lbl.textContent = def.name;
    top.append(img, lbl);

    const badge = document.createElement('div');
    badge.className = 'stack-count-badge';
    badge.textContent = `x${total}`;

    stack.append(top, badge);
    stack.addEventListener('click', () => {
      AudioEngine.playType();
      const idx = deck.lastIndexOf(id);
      if (idx !== -1) {
        deck.splice(idx, 1);
        saveDeck();
        renderDeck();
      }
    });
    stacksGrid.appendChild(stack);
  });
}

// ---------- Combat effects ----------
const HIT_MS = 900;
const hitTimes = new Map();

// Effects live on <body> so re-rendering the board doesn't remove them
function addOverlay(rect, className, ms) {
  const el = document.createElement('div');
  el.className = className;
  Object.assign(el.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms);
  return el;
}

function playCombat({ type, uid, x, y }) {
  // The board is rendered as living 3D models now; death visuals and souls are
  // handled by the 3D scene using the authoritative tile coordinates.
  if (type === 'hit') {
    AudioEngine.playAttack();
    hitTimes.set(uid, Date.now());
  } else if (type === 'death') {
    AudioEngine.playKill();
  } else {
    AudioEngine.playMiss();
    const board = document.getElementById('game-board');
    const tile = board.querySelector(`[data-key="${x},${y}"]`);
    if (tile) addOverlay(tile.getBoundingClientRect(), 'fx-overlay miss-text', 900).textContent = 'MISS';
  }
}

// Scale the whole lawn so it always fits the space between the top bar and the deck
const boardViewport = document.querySelector('.board-viewport');
function fitBoard() {
  const lawn = document.getElementById('lawn');
  lawn.style.zoom = 1;
  const w = boardViewport.clientWidth - 16;
  const h = boardViewport.clientHeight - 16;
  if (w <= 0 || h <= 0 || !lawn.offsetWidth) return;
  lawn.style.zoom = Math.min(1.5, w / lawn.offsetWidth, h / lawn.offsetHeight);
}
new ResizeObserver(fitBoard).observe(boardViewport);

// Sound + big seesawing text when your turn begins
let bannerTimer = null;
function announceTurn(delay = 0) {
  clearTimeout(bannerTimer);
  const banner = document.getElementById('turn-banner');
  bannerTimer = setTimeout(() => {
    AudioEngine.playYourTurn();
    banner.classList.remove('hidden');
    bannerTimer = setTimeout(() => banner.classList.add('hidden'), 1800);
  }, delay);
}
function hideTurnBanner() {
  clearTimeout(bannerTimer);
  document.getElementById('turn-banner').classList.add('hidden');
}

function moveSelectedCardCursor(x, y) {
  if (!selectedCardCursorGhost) return;
  selectedCardCursorGhost.style.left = `${x}px`;
  selectedCardCursorGhost.style.top = `${y}px`;
}

function hideSelectedCardCursor() {
  if (selectedCardCursorGhost) selectedCardCursorGhost.remove();
  selectedCardCursorGhost = null;
}

function showSelectedCardCursor(sourceCard, x, y) {
  hideSelectedCardCursor();
  if (!sourceCard) return;
  const ghost = sourceCard.cloneNode(true);
  ghost.classList.remove('flipped', 'selected');
  ghost.classList.add('card-cursor-ghost');
  ghost.querySelectorAll('img').forEach(image => { image.draggable = false; });
  ghost.style.left = `${x}px`;
  ghost.style.top = `${y}px`;
  document.body.appendChild(ghost);
  selectedCardCursorGhost = ghost;
}

function getCardDropScreenPoint(x, y) {
  const point = window.Blockboard3D?.projectTileToScreen?.(x, y, 0.12);
  if (point && point.visible) return point;
  const tile = document.querySelector(`#game-board .board-tile[data-key="${x},${y}"]`);
  if (!tile) return null;
  const rect = tile.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, visible: true };
}

function pickBoardTileAtScreen(x, y) {
  const threeTile = window.Blockboard3D?.pickTileAtScreen?.(x, y);
  if (threeTile) return threeTile;
  const tiles = document.querySelectorAll('#game-board .board-tile[data-key]');
  for (const tile of tiles) {
    const rect = tile.getBoundingClientRect();
    if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom && !tile.classList.contains('void')) {
      const [gx, gz] = tile.dataset.key.split(',').map(Number);
      if (Number.isFinite(gx) && Number.isFinite(gz)) return { x: gx, y: gz };
    }
  }
  return null;
}

function animateCardDropPreview(handIndex, x, y) {
  const point = getCardDropScreenPoint(x, y);
  if (!point) return null;
  const hand = document.getElementById('game-hand');
  const source = hand && hand.children[handIndex];
  if (!source) return null;
  const preview = source.cloneNode(true);
  preview.classList.remove('flipped', 'selected');
  preview.classList.add('card-drop-preview');
  preview.querySelectorAll('img').forEach(image => { image.draggable = false; });
  preview.style.left = `${point.x}px`;
  preview.style.top = `${point.y}px`;
  document.body.appendChild(preview);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    if (preview.isConnected) preview.classList.add('card-drop-preview--fade');
  }));
  setTimeout(() => preview.remove(), 380);
  return preview;
}

function showGameActionNotice(message) {
  const viewport = document.querySelector('#game-screen .board-viewport') || document.getElementById('game-screen');
  if (!viewport) return;
  let notice = document.getElementById('game-action-notice');
  if (!notice) {
    notice = document.createElement('div');
    notice.id = 'game-action-notice';
    notice.style.cssText = [
      'position:fixed', 'left:50%', 'bottom:118px', 'transform:translateX(-50%)',
      'z-index:15000', 'max-width:min(90vw,520px)', 'padding:9px 14px',
      'border:3px solid #090d12', 'background:#182330', 'color:#fff',
      'font:14px/1.35 "VT323",monospace', 'box-shadow:0 4px 0 rgba(0,0,0,.55)',
      'pointer-events:none', 'text-align:center'
    ].join(';');
    document.body.appendChild(notice);
  }
  notice.textContent = String(message || 'ACTION UNAVAILABLE');
  notice.style.display = 'block';
  clearTimeout(notice._hideTimer);
  notice._hideTimer = setTimeout(() => { notice.style.display = 'none'; }, 2100);
}

function placeHandCardAt(handIndex, x, y) {
  if (!gameState || !isMyTurn() || handIndex === null || handIndex === undefined || pendingBoardAction) return;
  if (!Number.isInteger(x) || !Number.isInteger(y)) return;
  const key = `${x},${y}`;
  if (!gameState.layout.tiles.includes(key)) return;
  if (gameState.units.some(unit => unit.x === x && unit.y === y)) return;

  const cardId = myHand[handIndex];
  if (!cardId) {
    showGameActionNotice('THAT CARD IS NO LONGER IN YOUR HAND');
    selectedHandIndex = null;
    hideSelectedCardCursor();
    renderGameBoard();
    renderGameHand();
    return;
  }
  const def = getCardDef(cardId);
  const me = gameState.players.find(player => player.id === Network.getId());
  if (me && Number(me.emeralds || 0) < Number(def.cost || 0)) {
    showGameActionNotice(`NOT ENOUGH EMERALDS — ${def.cost} REQUIRED`);
    return;
  }

  pendingBoardAction = true;
  pendingPlacementPreview = animateCardDropPreview(handIndex, x, y);
  Network.placeCard(handIndex, x, y, (res) => {
    pendingBoardAction = false;
    if (res && res.ok) {
      selectedHandIndex = null;
      selectedUnitUid = null;
      hideSelectedCardCursor();
      pendingPlacementPreview = null;
      renderGameHand();
      renderGameBoard();
    } else {
      if (pendingPlacementPreview) pendingPlacementPreview.remove();
      pendingPlacementPreview = null;
      showGameActionNotice((res && res.error) || 'COULD NOT PLACE THAT CARD');
      renderGameBoard();
    }
  });
}

function submitSelectedUnitAction(x, y) {
  if (!gameState || !selectedUnitUid || pendingBoardAction) return;
  const selected = gameState.units.find(unit => String(unit.uid) === String(selectedUnitUid));
  if (!selected || selected.actedThisTurn) {
    selectedUnitUid = null;
    renderGameBoard();
    return;
  }
  pendingBoardAction = true;
  const uid = selectedUnitUid;
  Network.moveOrAttack(uid, x, y, (res) => {
    pendingBoardAction = false;
    if (res && res.ok) {
      selectedUnitUid = null;
      renderGameBoard();
    } else {
      showGameActionNotice((res && res.error) || 'MOVE OR ATTACK FAILED');
      renderGameBoard();
    }
  });
}

function shouldOpenUnitInspector(unit) {
  const now = Date.now();
  const sameUnit = lastUnitInspectClick.uid === String(unit.uid);
  const isDoubleClick = sameUnit && now - lastUnitInspectClick.at <= 360;
  lastUnitInspectClick = isDoubleClick ? { uid: null, at: 0 } : { uid: String(unit.uid), at: now };
  return isDoubleClick;
}

function handleGameBoardTileClick(x, y) {
  if (!gameState || !isMyTurn() || pendingBoardAction) return;
  if (!Number.isInteger(Number(x)) || !Number.isInteger(Number(y))) return;
  x = Number(x);
  y = Number(y);
  const key = `${x},${y}`;
  if (!gameState.layout.tiles.includes(key)) return;

  const target = gameState.units.find(unit => unit.x === x && unit.y === y) || null;
  if (target) {
    // Buying an item consumes the click before normal unit selection/combat.
    if (typeof giveItem === 'function' && giveItem(target)) return;

    if (target.ownerId === Network.getId()) {
      if (shouldOpenUnitInspector(target) && typeof window.openCardViewer === 'function') {
        window.openCardViewer(target.cardId, target);
        return;
      }
      selectedHandIndex = null;
      hideSelectedCardCursor();
      selectedUnitUid = selectedUnitUid === target.uid ? null : target.uid;
      renderGameBoard();
      renderGameHand();
      return;
    }

    if (selectedUnitUid) {
      // Clicking an enemy while one of your units is selected attempts an attack.
      lastUnitInspectClick = { uid: null, at: 0 };
      submitSelectedUnitAction(x, y);
      return;
    }

    if (shouldOpenUnitInspector(target) && typeof window.openCardViewer === 'function') {
      window.openCardViewer(target.cardId, target);
    } else {
      showGameActionNotice('SELECT ONE OF YOUR MOBS FIRST');
    }
    return;
  }

  // Placement mode takes priority over movement mode and always has its own highlights.
  if (selectedHandIndex !== null) {
    placeHandCardAt(selectedHandIndex, x, y);
    return;
  }
  if (selectedUnitUid) submitSelectedUnitAction(x, y);
}

window.handleGameBoardTileClick = handleGameBoardTileClick;

function onHandCardPointerMove(event) {
  if (handCardDrag) {
    const dx = event.clientX - handCardDrag.startX;
    const dy = event.clientY - handCardDrag.startY;
    if (!handCardDrag.dragging && Math.hypot(dx, dy) >= 6) {
      handCardDrag.dragging = true;
      selectedHandIndex = handCardDrag.index;
      selectedUnitUid = null;
      showSelectedCardCursor(handCardDrag.card, event.clientX, event.clientY);
      handCardDrag.card.classList.add('selected');
      renderGameBoard();
    }
    if (handCardDrag.dragging) {
      moveSelectedCardCursor(event.clientX, event.clientY);
      event.preventDefault();
      return;
    }
  }
  if (selectedHandIndex !== null) moveSelectedCardCursor(event.clientX, event.clientY);
}

function onHandCardPointerUp(event) {
  if (!handCardDrag) return;
  const drag = handCardDrag;
  handCardDrag = null;
  if (!drag.dragging) {
    if (!drag.wasSelected) hideSelectedCardCursor();
    return;
  }

  const tile = pickBoardTileAtScreen(event.clientX, event.clientY);
  if (tile) {
    placeHandCardAt(drag.index, tile.x, tile.y);
  } else {
    // Keep the card selected and attached to the cursor when released off-grid.
    moveSelectedCardCursor(event.clientX, event.clientY);
  }
  event.preventDefault();
}

window.addEventListener('pointermove', onHandCardPointerMove, { passive: false });
window.addEventListener('pointerup', onHandCardPointerUp);
window.addEventListener('pointercancel', () => { handCardDrag = null; });

function getBoardHighlightKinds(snapshot = gameState) {
  const highlights = Object.create(null);
  if (!snapshot || !snapshot.layout || !Array.isArray(snapshot.layout.tiles)) return highlights;
  if (snapshot.currentTurnId !== Network.getId()) return highlights;

  const units = Array.isArray(snapshot.units) ? snapshot.units : [];
  const occupied = new Map(units.map(unit => [`${unit.x},${unit.y}`, unit]));

  // While a hand card is selected, every playable empty lawn tile is highlighted.
  // Do not derive this from hover state or stale DOM classes: layout.tiles is the
  // server's authoritative set of real grass tiles.
  if (selectedHandIndex !== null) {
    for (const key of snapshot.layout.tiles) {
      if (!occupied.has(key)) highlights[key] = 'spawn';
    }
    return highlights;
  }

  const selected = units.find(unit => String(unit.uid) === String(selectedUnitUid));
  if (!selected || selected.actedThisTurn) return highlights;
  const def = getCardDef(selected.cardId);
  const taken = (x, y) => occupied.has(`${x},${y}`);
  for (const key of snapshot.layout.tiles) {
    const [x, y] = key.split(',').map(Number);
    const target = occupied.get(key);
    const canMove = !target && Cards.reach(def.mp, selected.x, selected.y, x, y, taken);
    const canAttack = target && target.ownerId !== Network.getId() && selected.attack > 0 &&
      Cards.reach(def.ap, selected.x, selected.y, x, y, taken);
    if (canMove) highlights[key] = 'move';
    else if (canAttack) highlights[key] = 'attack';
  }
  return highlights;
}
window.getBoardHighlightKinds = getBoardHighlightKinds;

function updateActionHint(kinds, myTurn) {
  let el = document.getElementById('action-hint');
  if (!el) {
    el = Object.assign(document.createElement('div'), { id: 'action-hint' });
    document.getElementById('game-screen').appendChild(el);
  }
  const list = Object.values(kinds);
  const unit = gameState.units.find(u => String(u.uid) === String(selectedUnitUid));
  let text = 'CLICK A CARD TO PLACE IT, OR CLICK YOUR MOB TO MOVE OR ATTACK';
  if (!myTurn) text = 'WAIT FOR YOUR TURN';
  else if (selectedHandIndex !== null) text = 'CLICK A BLUE TILE TO PLACE THE CARD';
  else if (unit && unit.actedThisTurn) text = 'THIS MOB HAS ALREADY ACTED THIS TURN';
  else if (unit) {
    const parts = [];
    if (list.includes('move')) parts.push('BLUE TILE: MOVE');
    if (list.includes('attack')) parts.push('RED TILE: ATTACK THAT MOB');
    text = parts.join('  •  ') || 'NOWHERE TO MOVE AND NOTHING IN RANGE';
  }
  el.textContent = text;
}

function renderGameBoard() {
  if (selectedHandIndex === null) hideSelectedCardCursor();
  if (!gameState) return;
  const { layout, units, players, currentTurnId, turnNumber } = gameState;
  const myTurn = currentTurnId === Network.getId();
  const turnPlayer = players.find(p => p.id === currentTurnId);
  const me = players.find(p => p.id === Network.getId());

  const strip = document.getElementById('game-players-strip');
  if (strip) {
    strip.innerHTML = '';
    players.forEach(p => {
      const chip = document.createElement('div');
      chip.className = 'game-player-chip' + (p.id === currentTurnId ? ' active-turn' : '');
      chip.style.borderColor = p.color || '#000';
      const img = document.createElement('img');
      img.src = SKINS[p.skin] || SKINS.cat;
      img.alt = p.name;
      const label = document.createElement('span');
      label.textContent = p.name;
      const souls = document.createElement('span');
      souls.className = 'chip-souls';
      souls.textContent = `${p.souls} SOULS`;
      chip.append(img, label, souls);
      strip.appendChild(chip);
    });
  }

  renderTurnTimer(gameState.timeLeft ?? 45);
  document.getElementById('hud-emerald-count').textContent = me ? me.emeralds : 0;
  document.getElementById('btn-done-turn').disabled = !myTurn;
  document.getElementById('game-status-text').textContent = myTurn
    ? `TURN ${turnNumber}: YOUR TURN`
    : `TURN ${turnNumber}: ${turnPlayer ? turnPlayer.name : 'WAITING'}`;

  applyRoomSkin(gameState.roomSkin);
  const TILE_SIZE = 78;
  const board = document.getElementById('game-board');
  board.innerHTML = '';
  board.style.gridTemplateColumns = `repeat(${layout.width}, ${TILE_SIZE}px)`;
  board.style.gridTemplateRows = `repeat(${layout.height}, ${TILE_SIZE}px)`;

  const tileSet = new Set(layout.tiles);
  const unitMap = new Map();
  units.forEach(u => unitMap.set(`${u.x},${u.y}`, u));
  const highlightKinds = getBoardHighlightKinds(gameState);
  updateActionHint(highlightKinds, myTurn);

  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      const tile = document.createElement('div');
      const key = `${x},${y}`;
      tile.dataset.key = key;
      if (!tileSet.has(key)) {
        tile.className = 'board-tile void';
        board.appendChild(tile);
        continue;
      }

      tile.className = 'board-tile ' + (((x + y) % 2 === 0) ? 'light' : 'dark');
      const u = unitMap.get(key);

      const highlightKind = highlightKinds[key];
      if (highlightKind === 'spawn') tile.classList.add('place-highlight');
      else if (highlightKind === 'move') tile.classList.add('move-highlight');
      else if (highlightKind === 'attack') tile.classList.add('attack-highlight');

      if (u) {
        const def = getCardDef(u.cardId);
        const cardEl = createCardElement({ ...def, health: u.maxHp, attack: u.attack }, {
          borderColor: u.color,
          hpOverride: u.cardId === 'creaking' && gameState.units.some(h => h.uid === u.heart) ? '∞' : u.hp,
          onClick: () => handleGameBoardTileClick(x, y)
        });
        if (selectedUnitUid === u.uid) cardEl.classList.add('selected');
        cardEl.dataset.uid = u.uid;
        const item = SOUL_ITEMS.find(i => i.id === u.item);
        if (item) {
          cardEl.appendChild(Object.assign(new Image(), { src: item.icon, className: 'card-item', title: item.name }));
        }
        // the board is rebuilt often, so resume a running hit effect where it was
        const elapsed = Date.now() - (hitTimes.get(u.uid) || 0);
        if (elapsed < HIT_MS) {
          cardEl.classList.add('hit');
          cardEl.style.setProperty('--fx-delay', `-${elapsed}ms`);
        }
        tile.appendChild(cardEl);
      }

      tile.addEventListener('click', () => handleGameBoardTileClick(x, y));

      board.appendChild(tile);
    }
  }
  fitBoard();
  if (window.Blockboard3D && typeof window.Blockboard3D.syncFromState === 'function') {
    window.Blockboard3D.syncFromState(gameState);
  }
}

function renderGameHand() {
  const handEl = document.getElementById('game-hand');
  handEl.innerHTML = '';
  const myTurn = isMyTurn();
  handEl.parentElement.classList.toggle('waiting', !myTurn);
  myHand.forEach((cardId, idx) => {
    const def = getCardDef(cardId);
    const el = createCardElement(def, {
      onClick: (clickedCard, event) => {
        if (!myTurn || handCardDrag?.dragging) return;
        selectedUnitUid = null;
        selectedHandIndex = (selectedHandIndex === idx) ? null : idx;
        renderGameHand();
        renderGameBoard();
        if (selectedHandIndex === idx) {
          showSelectedCardCursor(clickedCard, event.clientX, event.clientY);
        } else {
          hideSelectedCardCursor();
        }
      }
    });
    el.draggable = false;
    el.addEventListener('dragstart', event => event.preventDefault());
    el.addEventListener('pointerdown', event => {
      if (!myTurn || event.button !== 0) return;
      handCardDrag = {
        index: idx,
        card: el,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        wasSelected: selectedHandIndex === idx,
        dragging: false
      };
      // Show the held card immediately, even before the drag threshold is met.
      showSelectedCardCursor(el, event.clientX, event.clientY);
    });
    el.querySelectorAll('img').forEach(image => { image.draggable = false; });
    if (selectedHandIndex === idx) el.classList.add('selected');
    handEl.appendChild(el);
  });
}

function syncProfileUI() {
  document.getElementById('menu-profile-icon').src = SKINS[profile.skin];
  document.getElementById('room-skin-preview').src = SKINS[profile.skin];
  document.getElementById('room-player-name').textContent = profile.name;
  document.getElementById('profile-name-input').value = profile.name;
  document.querySelectorAll('.skin-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.skin === profile.skin);
  });
}

function syncReadyUI() {
  const btn = document.getElementById('btn-suit-up');
  btn.classList.toggle('ready', myReady);
  btn.textContent = myReady ? 'READY!' : 'SUIT UP';
}

function saveProfile(name, skin) {
  const cleanName = (name || '').trim().slice(0, 16) || 'PLAYER';
  profile.name = cleanName;
  profile.skin = SKINS[skin] ? skin : 'cat';
  localStorage.setItem('bb_name', profile.name);
  localStorage.setItem('bb_skin', profile.skin);
  syncProfileUI();
  Network.updateProfile(profile, deck);
}

function renderPlayers(players) {
  document.getElementById('player-count').textContent = players.length;
  document.getElementById('btn-add-bot').disabled = players.length >= 4;
  const list = document.getElementById('players-list');
  list.innerHTML = '';
  players.forEach(p => {
    const chip = document.createElement('div');
    chip.className = 'player-chip' + (p.ready ? ' ready' : '');
    const img = document.createElement('img');
    img.src = SKINS[p.skin] || SKINS.cat;
    const span = document.createElement('span');
    span.textContent = p.name;
    chip.append(img, span);
    if (p.isBot) {
      const rem = document.createElement('button');
      rem.className = 'bot-rem-btn';
      rem.textContent = 'X';
      rem.title = 'Remove Bot';
      rem.addEventListener('click', () => Network.removeBot(p.id));
      chip.appendChild(rem);
    } else if (p.ready) {
      const badge = document.createElement('span');
      badge.className = 'ready-badge';
      badge.textContent = '[READY]';
      chip.appendChild(badge);
    }
    list.appendChild(chip);
  });
}

function appendChatMessage(msg) {
  addChatRow(document.getElementById('chat-messages'), msg);
  addChatRow(document.getElementById('game-chat-messages'), msg);
}

function appendChatTextWithPixelEmojis(container, text) {
  const raw = String(text ?? '');
  const tokenPattern = /:([a-z0-9_]+):/gi;
  let cursor = 0;
  let match;
  while ((match = tokenPattern.exec(raw))) {
    if (match.index > cursor) container.appendChild(document.createTextNode(raw.slice(cursor, match.index)));
    const emoji = PIXEL_EMOJIS[match[1].toLowerCase()];
    if (emoji) {
      const image = document.createElement('img');
      image.className = 'chat-pixel-emoji';
      image.src = emoji.src;
      image.alt = `:${emoji.id}:`;
      image.title = emoji.label;
      image.draggable = false;
      container.appendChild(image);
    } else {
      container.appendChild(document.createTextNode(match[0]));
    }
    cursor = tokenPattern.lastIndex;
  }
  if (cursor < raw.length) container.appendChild(document.createTextNode(raw.slice(cursor)));
}

function addChatRow(box, msg) {
  if (!box) return;
  const row = document.createElement('div');
  row.className = 'chat-msg';
  const avatar = document.createElement('img');
  avatar.className = 'avatar';
  avatar.src = SKINS[msg.skin] || SKINS.cat;
  avatar.alt = '';
  const body = document.createElement('div');
  body.className = 'chat-message-body';
  const nameSpan = document.createElement('span');
  nameSpan.className = 'msg-name';
  nameSpan.textContent = `${msg.name}:`;
  body.appendChild(nameSpan);
  if (msg.type === 'text') {
    const content = document.createElement('span');
    content.className = 'chat-content';
    appendChatTextWithPixelEmojis(content, msg.content); // Keep original case and render custom pixel emoji tokens.
    body.appendChild(content);
  } else {
    const media = document.createElement('img');
    media.className = 'chat-media';
    media.src = msg.content;
    media.alt = msg.type === 'gif' ? 'Chat GIF' : 'Chat image';
    media.loading = 'lazy';
    body.appendChild(media);
  }
  row.append(avatar, body);
  box.appendChild(row);
  box.scrollTop = box.scrollHeight;
}

function appendSystemMessage(text) {
  const box = document.getElementById('chat-messages');
  const row = document.createElement('div');
  row.className = 'system-msg';
  row.textContent = `* ${text}`;
  box.appendChild(row);
  box.scrollTop = box.scrollHeight;
}

function renderGifs(query = '', gridId = 'gif-results', trayId = 'gif-tray') {
  const grid = document.getElementById(gridId);
  if (!grid) return;
  grid.innerHTML = '';
  const q = query.trim().toLowerCase();
  GIF_CATALOG.filter(g => !q || g.tag.includes(q) || g.label.toLowerCase().includes(q)).forEach(g => {
    const img = document.createElement('img');
    img.className = 'gif-item';
    img.src = g.url;
    img.alt = g.label + ' GIF';
    img.title = g.label;
    img.loading = 'lazy';
    img.addEventListener('click', () => {
      AudioEngine.playClick();
      Network.sendChat('gif', g.url);
      document.getElementById(trayId).classList.add('hidden');
    });
    grid.appendChild(img);
  });
}

document.getElementById('blockboard-title-img').src = TITLE_DATA_URL;
document.getElementById('hud-emerald-icon').src = ICONS.emerald;

window.addEventListener('pointerdown', () => AudioEngine.startMusic(), { once: true });
window.addEventListener('keydown', () => AudioEngine.startMusic(), { once: true });

document.querySelectorAll('[data-skin-img]').forEach(img => {
  img.src = SKINS[img.dataset.skinImg];
});

function populateEmojiTray(trayId, inputId) {
  const tray = document.getElementById(trayId);
  if (!tray) return;
  PIXEL_EMOJI_DEFS.forEach(def => {
    const emoji = PIXEL_EMOJIS[def.id];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'emoji-btn';
    button.title = def.label;
    button.setAttribute('aria-label', def.label);
    const image = document.createElement('img');
    image.src = emoji.src;
    image.alt = '';
    image.draggable = false;
    button.appendChild(image);
    button.addEventListener('click', () => {
      AudioEngine.playType();
      const input = document.getElementById(inputId);
      input.value += emoji.token;
      input.focus();
    });
    tray.appendChild(button);
  });
}

const emojiTray = document.getElementById('emoji-tray');
populateEmojiTray('emoji-tray', 'chat-input');
populateEmojiTray('game-chat-emoji-tray', 'game-chat-input');
['btn-emoji', 'btn-game-chat-emoji'].forEach((buttonId) => {
  const button = document.getElementById(buttonId);
  if (!button) return;
  const icon = document.createElement('img');
  icon.className = 'emoji-toggle-image';
  icon.src = PIXEL_EMOJIS.smile.src;
  icon.alt = '';
  icon.draggable = false;
  button.textContent = '';
  button.appendChild(icon);
});

// Room skin picker (only the room owner can click it)
const skinPicker = document.getElementById('room-skin-picker');
Object.entries(ROOM_SKINS).forEach(([id, skin]) => {
  const btn = document.createElement('button');
  btn.className = 'room-skin-btn';
  btn.dataset.roomSkin = id;
  btn.style.setProperty('--light', skin.light);
  btn.style.setProperty('--dark', skin.dark);
  const img = document.createElement('img');
  img.src = skin.props[0][0];
  img.alt = '';
  const label = document.createElement('span');
  label.textContent = skin.name;
  btn.append(img, label);
  btn.addEventListener('click', () => {
    AudioEngine.playClick();
    Network.setRoomSkin(id);
  });
  skinPicker.appendChild(btn);
});

Network.onRoomInfo(({ ownerId, skin }) => {
  const isOwner = ownerId === Network.getId();
  document.getElementById('room-skin-hint').textContent = isOwner ? '' : '(OWNER PICKS)';
  skinPicker.querySelectorAll('button').forEach(btn => {
    btn.disabled = !isOwner;
    btn.classList.toggle('selected', btn.dataset.roomSkin === skin);
  });
});

syncProfileUI();
syncReadyUI();
renderDeck();
renderGifs();

Network.onPlayersUpdated(renderPlayers);
Network.onChatMessage(appendChatMessage);
Network.onSystemMessage(appendSystemMessage);
Network.onMatchStarted((snap) => {
  // Do not let a delayed snapshot from a room we already left reopen its board.
  if (!snap || !currentRoomCode || snap.roomCode !== currentRoomCode || snap.roomInstanceId !== currentRoomInstanceId) return;
  if (window.Blockboard3D && typeof window.Blockboard3D.resetMatch === 'function') {
    window.Blockboard3D.resetMatch(snap.matchId);
  }
  currentMatchId = snap.matchId || null;
  hitTimes.clear();
  gameState = snap;
  window.gameState = snap;
  lastTurnId = snap.currentTurnId;
  myHand = [];
  selectedHandIndex = null;
  selectedUnitUid = null;
  pendingBoardAction = false;
  pendingPlacementPreview = null;
  lastUnitInspectClick = { uid: null, at: 0 };
  hideSelectedCardCursor();
  renderGameBoard();
  AudioEngine.setMusicTrack('game');
  if (snap.currentTurnId === Network.getId()) announceTurn(900);
  transitionToScreen('game-screen');
});
Network.onGameUpdated((snap) => {
  if (!snap || !currentRoomCode || snap.roomCode !== currentRoomCode || snap.roomInstanceId !== currentRoomInstanceId) return;
  // A new match must arrive through match-started; ignore snapshots from a different match.
  if (!currentMatchId || snap.matchId !== currentMatchId) return;
  const prevTurnId = lastTurnId;
  if (gameState && snap.units.some(u => !gameState.units.some(o => o.uid === u.uid))) {
    AudioEngine.playPlace();
  }
  gameState = snap;
  window.gameState = snap;
  lastTurnId = snap.currentTurnId;
  if (selectedUnitUid) {
    const selectedUnit = snap.units.find(unit => String(unit.uid) === String(selectedUnitUid));
    if (!selectedUnit || selectedUnit.actedThisTurn) selectedUnitUid = null;
  }
  if (snap.currentTurnId === Network.getId() && prevTurnId !== Network.getId()) announceTurn();
  if (!isMyTurn()) {
    hideTurnBanner();
    selectedHandIndex = null;
    selectedUnitUid = null;
    hideSelectedCardCursor();
  }
  renderGameBoard();
  renderGameHand();
});
Network.onCombat((payload) => {
  if (!payload || payload.roomCode !== currentRoomCode || payload.roomInstanceId !== currentRoomInstanceId || payload.matchId !== currentMatchId) return;
  window.playCombat(payload);
});
Network.onTurnTimer((data) => {
  if (!gameState || !data || data.roomCode !== currentRoomCode || data.roomInstanceId !== currentRoomInstanceId || data.matchId !== currentMatchId) return;
  if (data.turnNumber === gameState.turnNumber) gameState.timeLeft = data.timeLeft;
  renderTurnTimer(data.timeLeft);
});
Network.onYourHand((payload) => {
  // Private hands are tagged too, so a queued packet from the previous room
  // can never overwrite the newly-created match's hand.
  if (!payload || payload.roomCode !== currentRoomCode || payload.roomInstanceId !== currentRoomInstanceId || payload.matchId !== currentMatchId) return;
  myHand = Array.isArray(payload.hand) ? payload.hand : [];
  renderGameHand();
});

document.getElementById('btn-sound').addEventListener('click', (e) => {
  const on = AudioEngine.toggle();
  e.currentTarget.classList.toggle('off', !on);
});

document.getElementById('btn-create-room').addEventListener('click', () => {
  AudioEngine.playClick();
  resetLocalRoomSession();
  Network.createRoom(profile, deck, (res) => {
    if (!res || !res.ok) return;
    currentRoomCode = res.code;
    currentRoomInstanceId = res.roomInstanceId;
    currentMatchId = null;
    myReady = false;
    syncReadyUI();
    document.getElementById('room-code-text').textContent = res.code;
    document.getElementById('chat-messages').innerHTML = '';
    document.getElementById('game-chat-messages').innerHTML = '';
    renderPlayers(res.players);
    appendSystemMessage(`Room ${res.code} created. Add bots or share code!`);
    AudioEngine.setMusicTrack('room');
    transitionToScreen('room-screen');
  });
});

document.getElementById('btn-add-bot').addEventListener('click', () => {
  AudioEngine.playClick();
  Network.addBot((res) => {
    if (res && !res.ok) appendSystemMessage(res.error);
  });
});

document.getElementById('btn-done-turn').addEventListener('click', () => {
  if (!isMyTurn()) return;
  AudioEngine.playBellRing();
  selectedHandIndex = null;
  selectedUnitUid = null;
  Network.doneTurn();
});

document.getElementById('btn-join-room').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('room-code-input').value = '';
  document.getElementById('join-error').textContent = '';
  document.getElementById('btn-join-confirm').disabled = true;
  transitionToScreen('join-screen');
});

document.getElementById('btn-deck').addEventListener('click', () => {
  AudioEngine.playClick();
  deckReturnScreen = 'main-screen';
  renderDeck();
  transitionToScreen('deck-screen');
});

document.getElementById('btn-room-edit-deck').addEventListener('click', () => {
  AudioEngine.playClick();
  deckReturnScreen = 'room-screen';
  renderDeck();
  transitionToScreen('deck-screen');
});

document.getElementById('btn-deck-back').addEventListener('click', () => {
  AudioEngine.playClick();
  Network.updateProfile(profile, deck);
  AudioEngine.setMusicTrack(trackForScreen(deckReturnScreen));
  transitionToScreen(deckReturnScreen);
});

document.getElementById('btn-deck-clear').addEventListener('click', () => {
  AudioEngine.playClick();
  deck = [];
  saveDeck();
  renderDeck();
});

document.getElementById('btn-suit-up').addEventListener('click', () => {
  AudioEngine.playClick();
  Network.toggleReady((res) => {
    if (res && res.ok) {
      myReady = res.ready;
      syncReadyUI();
    }
  });
});

const codeInput = document.getElementById('room-code-input');
const joinConfirm = document.getElementById('btn-join-confirm');
codeInput.addEventListener('input', () => {
  const prevLen = codeInput.value.length;
  codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const ready = codeInput.value.length === 4;
  if (ready && prevLen < 4) AudioEngine.playChime();
  else AudioEngine.playType();
  joinConfirm.disabled = !ready;
  document.getElementById('join-error').textContent = '';
});

joinConfirm.addEventListener('click', () => {
  if (joinConfirm.disabled) return;
  AudioEngine.playClick();
  Network.joinRoom(codeInput.value, profile, deck, (res) => {
    if (!res || !res.ok) {
      document.getElementById('join-error').textContent = (res && res.error) || 'ROOM NOT FOUND';
      return;
    }
    resetLocalRoomSession();
    currentRoomCode = res.code;
    currentRoomInstanceId = res.roomInstanceId;
    currentMatchId = null;
    myReady = false;
    syncReadyUI();
    document.getElementById('room-code-text').textContent = res.code;
    document.getElementById('chat-messages').innerHTML = '';
    document.getElementById('game-chat-messages').innerHTML = '';
    renderPlayers(res.players);
    AudioEngine.setMusicTrack('room');
    transitionToScreen('room-screen');
  });
});

document.getElementById('btn-join-back').addEventListener('click', () => {
  AudioEngine.playClick();
  AudioEngine.setMusicTrack('menu');
  transitionToScreen('main-screen');
});

document.getElementById('btn-profile').addEventListener('click', () => {
  AudioEngine.playClick();
  syncProfileUI();
  document.getElementById('profile-modal').classList.remove('hidden');
});
document.getElementById('btn-profile-save').addEventListener('click', () => {
  AudioEngine.playClick();
  saveProfile(document.getElementById('profile-name-input').value, profile.skin);
  document.getElementById('profile-modal').classList.add('hidden');
});
document.getElementById('btn-profile-close').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('profile-modal').classList.add('hidden');
});

const chatInput = document.getElementById('chat-input');
function sendTextChat() {
  const txt = chatInput.value.trim();
  if (!txt) return;
  AudioEngine.playClick();
  Network.sendChat('text', txt);
  chatInput.value = '';
}
document.getElementById('btn-chat-send').addEventListener('click', sendTextChat);
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendTextChat();
});

document.getElementById('btn-emoji').addEventListener('click', (event) => {
  AudioEngine.playClick();
  document.getElementById('gif-tray').classList.add('hidden');
  emojiTray.classList.toggle('hidden');
  event.currentTarget.setAttribute('aria-expanded', String(!emojiTray.classList.contains('hidden')));
});
document.getElementById('btn-gif').addEventListener('click', () => {
  AudioEngine.playClick();
  emojiTray.classList.add('hidden');
  document.getElementById('gif-tray').classList.toggle('hidden');
});
document.getElementById('gif-search-input').addEventListener('input', (e) => renderGifs(e.target.value));

document.getElementById('btn-game-chat-emoji').addEventListener('click', (event) => {
  AudioEngine.playClick();
  document.getElementById('game-chat-gif-tray').classList.add('hidden');
  const tray = document.getElementById('game-chat-emoji-tray');
  tray.classList.toggle('hidden');
  event.currentTarget.setAttribute('aria-expanded', String(!tray.classList.contains('hidden')));
});
const gameChatInput = document.getElementById('game-chat-input');
function sendGameChat() {
  const message = gameChatInput.value.trim();
  if (!message) return;
  AudioEngine.playClick();
  Network.sendChat('text', message);
  gameChatInput.value = '';
  gameChatInput.focus();
}
document.getElementById('btn-game-chat-send').addEventListener('click', sendGameChat);
gameChatInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') sendGameChat();
});

document.getElementById('btn-game-chat-gif').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('game-chat-emoji-tray').classList.add('hidden');
  document.getElementById('game-chat-gif-tray').classList.toggle('hidden');
});
document.getElementById('game-gif-search-input').addEventListener('input', (e) => {
  renderGifs(e.target.value, 'game-gif-results', 'game-chat-gif-tray');
});
renderGifs('', 'game-gif-results', 'game-chat-gif-tray');

document.getElementById('chat-image-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    Network.sendChat('image', reader.result);
    e.target.value = '';
  };
  reader.readAsDataURL(file);
});

document.getElementById('btn-card-inspect-close').addEventListener('click', closeCardViewer);
document.getElementById('btn-card-inspect-prev').addEventListener('click', () => stepCardViewer(-1));
document.getElementById('btn-card-inspect-next').addEventListener('click', () => stepCardViewer(1));
document.getElementById('card-inspector').addEventListener('click', (event) => {
  if (event.target.id === 'card-inspector') closeCardViewer();
});
window.addEventListener('keydown', (event) => {
  const overlay = document.getElementById('card-inspector');
  if (!overlay || overlay.classList.contains('hidden')) return;
  if (event.key === 'Escape') closeCardViewer();
  else if (event.key === 'ArrowLeft') stepCardViewer(-1);
  else if (event.key === 'ArrowRight') stepCardViewer(1);
});

document.getElementById('btn-room-leave').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('leave-modal').classList.remove('hidden');
});
document.getElementById('btn-game-leave').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('leave-modal').classList.remove('hidden');
});
document.getElementById('btn-leave-no').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('leave-modal').classList.add('hidden');
});
document.getElementById('btn-leave-yes').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('leave-modal').classList.add('hidden');
  resetLocalRoomSession();
  Network.leaveRoom();
  myReady = false;
  syncReadyUI();
  AudioEngine.setMusicTrack('menu');
  transitionToScreen('main-screen');
});
