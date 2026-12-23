// =========================================================================
// BLOCKBOARD UI, STACKED DECK BUILDER, TURN-BASED BOARD & BOTS
// =========================================================================
const EMOJIS = ['😀','😂','😊','🥹','😍','😎','🤔','😭','💀','🥳','🙌','👏','👀','👍','👎','❤️','💜','🔥','✨','⭐','🎮','🐱','🐶','🐸','🦊','👻'];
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
let myReady = false;

let gameState = null;
let myHand = [];
let selectedHandIndex = null;
let selectedUnitUid = null;
let lastTurnId = null;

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
    AudioEngine.playFlip();
    el.classList.toggle('flipped');
    if (onClick) onClick(el);
  });
  return el;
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

function renderGameBoard() {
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
  const selUnit = selectedUnitUid ? units.find(u => u.uid === selectedUnitUid) : null;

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

      if (myTurn && selUnit) {
        const def = getCardDef(selUnit.cardId);
        const taken = (a, b) => unitMap.has(`${a},${b}`);
        const inMove = Cards.reach(def.mp, selUnit.x, selUnit.y, x, y, taken);
        const inAtk = selUnit.attack > 0 && Cards.reach(def.ap, selUnit.x, selUnit.y, x, y, taken);
        if (!selUnit.actedThisTurn) {
          if (!u && inMove) tile.classList.add('move-highlight');
          if (u && u.ownerId !== Network.getId() && inAtk) tile.classList.add('attack-highlight');
        }
      } else if (myTurn && selectedHandIndex !== null && !u) {
        tile.classList.add('place-highlight');
      }

      if (u) {
        const def = getCardDef(u.cardId);
        const cardEl = createCardElement({ ...def, health: u.maxHp, attack: u.attack }, {
          borderColor: u.color,
          hpOverride: u.cardId === 'creaking' && gameState.units.some(h => h.uid === u.heart) ? '∞' : u.hp,
          onClick: () => {
            if (!myTurn || giveItem(u)) return;
            if (u.ownerId === Network.getId()) {
              selectedHandIndex = null;
              selectedUnitUid = (selectedUnitUid === u.uid) ? null : u.uid;
              renderGameBoard();
              renderGameHand();
            } else if (selectedUnitUid) {
              Network.moveOrAttack(selectedUnitUid, x, y, (res) => {
                if (res && res.ok) selectedUnitUid = null;
              });
            }
          }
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

      tile.addEventListener('click', () => {
        if (!myTurn) return;
        if (selectedHandIndex !== null && !u) {
          Network.placeCard(selectedHandIndex, x, y, (res) => {
            if (res && res.ok) {
              selectedHandIndex = null;
              renderGameHand();
            }
          });
        } else if (selectedUnitUid && !u) {
          Network.moveOrAttack(selectedUnitUid, x, y, (res) => {
            if (res && res.ok) selectedUnitUid = null;
          });
        }
      });

      board.appendChild(tile);
    }
  }
  fitBoard();
}

function renderGameHand() {
  const handEl = document.getElementById('game-hand');
  handEl.innerHTML = '';
  const myTurn = isMyTurn();
  handEl.parentElement.classList.toggle('waiting', !myTurn);
  myHand.forEach((cardId, idx) => {
    const def = getCardDef(cardId);
    const el = createCardElement(def, {
      onClick: () => {
        if (!myTurn) return;
        selectedUnitUid = null;
        selectedHandIndex = (selectedHandIndex === idx) ? null : idx;
        renderGameHand();
        renderGameBoard();
      }
    });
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

function addChatRow(box, msg) {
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
    content.textContent = msg.content; // Keep the sender's original upper/lower case.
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
  EMOJIS.forEach(emoji => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'emoji-btn';
    button.textContent = emoji;
    button.addEventListener('click', () => {
      AudioEngine.playType();
      const input = document.getElementById(inputId);
      input.value += emoji;
      input.focus();
    });
    tray.appendChild(button);
  });
}

const emojiTray = document.getElementById('emoji-tray');
populateEmojiTray('emoji-tray', 'chat-input');
populateEmojiTray('game-chat-emoji-tray', 'game-chat-input');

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
  gameState = snap;
  lastTurnId = snap ? snap.currentTurnId : null;
  selectedHandIndex = null;
  selectedUnitUid = null;
  renderGameBoard();
  AudioEngine.setMusicTrack('game');
  if (snap && snap.currentTurnId === Network.getId()) {
    announceTurn(900);
  }
  transitionToScreen('game-screen');
});
Network.onGameUpdated((snap) => {
  const prevTurnId = lastTurnId;
  // a card we haven't seen before was just put down (by anyone, bots included)
  if (gameState && snap && snap.units.some(u => !gameState.units.some(o => o.uid === u.uid))) {
    AudioEngine.playPlace();
  }
  gameState = snap;
  lastTurnId = snap ? snap.currentTurnId : null;
  if (snap && snap.currentTurnId === Network.getId() && prevTurnId !== Network.getId()) {
    announceTurn();
  }
  if (!isMyTurn()) {
    hideTurnBanner();
    selectedHandIndex = null;
    selectedUnitUid = null;
  }
  renderGameBoard();
  renderGameHand();
});
Network.onCombat((payload) => window.playCombat(payload));
Network.onTurnTimer((data) => {
  if (gameState && data && data.turnNumber === gameState.turnNumber) {
    gameState.timeLeft = data.timeLeft;
  }
  renderTurnTimer(data ? data.timeLeft : 0);
});
Network.onYourHand((hand) => {
  myHand = hand || [];
  renderGameHand();
});

document.getElementById('btn-sound').addEventListener('click', (e) => {
  const on = AudioEngine.toggle();
  e.currentTarget.classList.toggle('off', !on);
});

document.getElementById('btn-create-room').addEventListener('click', () => {
  AudioEngine.playClick();
  Network.createRoom(profile, deck, (res) => {
    if (!res || !res.ok) return;
    currentRoomCode = res.code;
    myReady = false;
    syncReadyUI();
    document.getElementById('room-code-text').textContent = res.code;
    document.getElementById('chat-messages').innerHTML = '';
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
    currentRoomCode = res.code;
    myReady = false;
    syncReadyUI();
    document.getElementById('room-code-text').textContent = res.code;
    document.getElementById('chat-messages').innerHTML = '';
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

document.getElementById('btn-emoji').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('gif-tray').classList.add('hidden');
  emojiTray.classList.toggle('hidden');
});
document.getElementById('btn-gif').addEventListener('click', () => {
  AudioEngine.playClick();
  emojiTray.classList.add('hidden');
  document.getElementById('gif-tray').classList.toggle('hidden');
});
document.getElementById('gif-search-input').addEventListener('input', (e) => renderGifs(e.target.value));

document.getElementById('btn-game-chat-emoji').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('game-chat-gif-tray').classList.add('hidden');
  document.getElementById('game-chat-emoji-tray').classList.toggle('hidden');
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
  Network.leaveRoom();
  hideTurnBanner();
  currentRoomCode = null;
  gameState = null;
  myHand = [];
  lastTurnId = null;
  selectedHandIndex = null;
  selectedUnitUid = null;
  myReady = false;
  syncReadyUI();
  AudioEngine.setMusicTrack('menu');
  transitionToScreen('main-screen');
});
