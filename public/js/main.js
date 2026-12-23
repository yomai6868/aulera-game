// =========================================================================
// BLOCKBOARD UI, DECK BUILDER & BOARD GAME WIRING
// =========================================================================
const EMOJIS = ['😀','😂','😍','😎','🤔','😭','🔥','✨','👍','🎮','🐱','🐶','💜','⭐'];
const DECK_LIMIT = 40;

const profile = {
  name: localStorage.getItem('bb_name') || 'PLAYER',
  skin: localStorage.getItem('bb_skin') === 'dog' ? 'dog' : 'cat'
};

let deck = [];
try {
  const saved = JSON.parse(localStorage.getItem('bb_deck') || '[]');
  if (Array.isArray(saved)) deck = saved.slice(0, DECK_LIMIT);
} catch (e) { deck = []; }

let deckReturnScreen = 'main-screen';
let currentRoomCode = null;
let myReady = false;

// Game state
let gameState = null;
let myHand = [];
let selectedHandIndex = null;
let selectedUnitUid = null;

function saveDeck() {
  localStorage.setItem('bb_deck', JSON.stringify(deck));
}

function getCardDef(id) {
  return CARD_CATALOG.find(c => c.id === id) || CARD_CATALOG[0];
}

function countInDeck(id) {
  return deck.filter(cid => cid === id).length;
}

// Reusable card DOM builder: hover shows name above, left-click flips to show stats
function createCardElement(cardDef, { onClick, borderColor, hpOverride } = {}) {
  const el = document.createElement('div');
  el.className = 'bb-card';
  if (borderColor) el.style.borderColor = borderColor;

  const hoverName = document.createElement('div');
  hoverName.className = 'bb-card-hover-name';
  hoverName.textContent = cardDef.name;

  const front = document.createElement('div');
  front.className = 'bb-card-front';
  const fImg = document.createElement('img');
  fImg.src = cardDef.sprite;
  fImg.alt = cardDef.name;
  front.appendChild(fImg);

  const back = document.createElement('div');
  back.className = 'bb-card-back';
  back.innerHTML = `
    <div class="card-back-top">
      <div class="stat-emerald"><img src="${ICONS.emerald}" /><span>${cardDef.cost}</span></div>
      <div class="stat-pair">
        <div class="stat-chip"><img src="${ICONS.sword}" /><span>${cardDef.attack}</span></div>
        <div class="stat-chip"><img src="${ICONS.heart}" /><span>${hpOverride ?? cardDef.health}</span></div>
      </div>
    </div>
    <div class="card-back-bottom">
      <div class="pattern-box" title="Attack Pattern"><img src="${ICONS.crossRed}" /></div>
      <div class="pattern-box" title="Move Pattern"><img src="${ICONS.crossBlue}" /></div>
    </div>
  `;

  el.append(hoverName, front, back);
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    AudioEngine.playClick();
    el.classList.toggle('flipped');
    if (onClick) onClick(el);
  });
  return el;
}

function renderDeck() {
  document.getElementById('deck-count-text').textContent = `${deck.length}/${DECK_LIMIT}`;
  document.getElementById('deck-slot-count').textContent = deck.length;

  const colGrid = document.getElementById('card-collection-grid');
  colGrid.innerHTML = '';
  CARD_CATALOG.forEach(card => {
    const owned = countInDeck(card.id);
    const wrap = document.createElement('div');
    wrap.className = 'card-tile-wrap';

    const cardEl = createCardElement(card);
    const rarity = document.createElement('div');
    rarity.className = 'card-rarity';
    rarity.textContent = `${card.rarity} (${owned}/${card.maxCopies})`;

    const actions = document.createElement('div');
    actions.className = 'card-actions-row';

    const addBtn = document.createElement('button');
    addBtn.className = 'card-mini-btn add';
    addBtn.textContent = '+';
    addBtn.addEventListener('click', () => {
      if (deck.length < DECK_LIMIT && countInDeck(card.id) < card.maxCopies) {
        AudioEngine.playClick();
        deck.push(card.id);
        saveDeck();
        renderDeck();
      }
    });

    const remBtn = document.createElement('button');
    remBtn.className = 'card-mini-btn rem';
    remBtn.textContent = '-';
    remBtn.addEventListener('click', () => {
      const idx = deck.lastIndexOf(card.id);
      if (idx !== -1) {
        AudioEngine.playType();
        deck.splice(idx, 1);
        saveDeck();
        renderDeck();
      }
    });

    actions.append(remBtn, addBtn);
    wrap.append(cardEl, rarity, actions);
    colGrid.appendChild(wrap);
  });

  const slotsGrid = document.getElementById('deck-slots-grid');
  slotsGrid.innerHTML = '';
  for (let i = 0; i < DECK_LIMIT; i++) {
    const slot = document.createElement('div');
    const cardId = deck[i];
    if (cardId) {
      const def = getCardDef(cardId);
      slot.className = 'deck-slot filled';
      slot.title = 'Click to remove';
      const img = document.createElement('img');
      img.src = def.sprite;
      const label = document.createElement('div');
      label.textContent = def.name;
      slot.append(img, label);
      slot.addEventListener('click', () => {
        AudioEngine.playType();
        deck.splice(i, 1);
        saveDeck();
        renderDeck();
      });
    } else {
      slot.className = 'deck-slot empty';
      slot.textContent = i + 1;
    }
    slotsGrid.appendChild(slot);
  }
}

function renderGameBoard() {
  if (!gameState) return;
  const { layout, units, players } = gameState;
  const me = players.find(p => p.id === Network.getId());
  document.getElementById('hud-emerald-count').textContent = me ? me.emeralds : 0;

  const board = document.getElementById('game-board');
  board.innerHTML = '';
  board.style.gridTemplateColumns = `repeat(${layout.width}, 40px)`;
  board.style.gridTemplateRows = `repeat(${layout.height}, 40px)`;

  const tileSet = new Set(layout.tiles);
  const unitMap = new Map();
  units.forEach(u => unitMap.set(`${u.x},${u.y}`, u));

  const selUnit = selectedUnitUid ? units.find(u => u.uid === selectedUnitUid) : null;

  for (let y = 0; y < layout.height; y++) {
    for (let x = 0; x < layout.width; x++) {
      const tile = document.createElement('div');
      const key = `${x},${y}`;
      if (!tileSet.has(key)) {
        tile.className = 'board-tile void';
        board.appendChild(tile);
        continue;
      }

      const isLight = (x + y) % 2 === 0;
      tile.className = 'board-tile ' + (isLight ? 'light' : 'dark');
      const u = unitMap.get(key);

      if (selUnit) {
        const def = getCardDef(selUnit.cardId);
        const dx = Math.abs(selUnit.x - x);
        const dy = Math.abs(selUnit.y - y);
        const inMove = (dx === 0 && dy > 0 && dy <= def.moveRange) || (dy === 0 && dx > 0 && dx <= def.moveRange);
        const inAtk = (dx === 0 && dy > 0 && dy <= def.attackRange) || (dy === 0 && dx > 0 && dx <= def.attackRange);
        if (!u && inMove) tile.classList.add('move-highlight');
        if (u && u.ownerId !== Network.getId() && inAtk) tile.classList.add('attack-highlight');
      } else if (selectedHandIndex !== null && !u) {
        tile.classList.add('place-highlight');
      }

      if (u) {
        const def = getCardDef(u.cardId);
        const cardEl = createCardElement(def, {
          borderColor: u.color,
          hpOverride: u.hp,
          onClick: () => {
            if (u.ownerId === Network.getId()) {
              selectedHandIndex = null;
              selectedUnitUid = (selectedUnitUid === u.uid) ? null : u.uid;
              document.getElementById('game-status-text').textContent = selectedUnitUid ? 'SELECT BLUE/RED TILE' : 'SELECT A CARD';
              renderGameBoard();
              renderGameHand();
            } else if (selectedUnitUid) {
              Network.moveOrAttack(selectedUnitUid, x, y, (res) => {
                if (res && res.ok) {
                  selectedUnitUid = null;
                  document.getElementById('game-status-text').textContent = 'ATTACKED! +1 EMERALD';
                }
              });
            }
          }
        });
        if (selectedUnitUid === u.uid) cardEl.classList.add('selected');
        tile.appendChild(cardEl);
      }

      tile.addEventListener('click', () => {
        if (selectedHandIndex !== null && !u) {
          Network.placeCard(selectedHandIndex, x, y, (res) => {
            if (res && res.ok) {
              selectedHandIndex = null;
              document.getElementById('game-status-text').textContent = 'CARD PLACED!';
              renderGameHand();
            } else if (res && res.error) {
              document.getElementById('game-status-text').textContent = res.error.toUpperCase();
            }
          });
        } else if (selectedUnitUid && !u) {
          Network.moveOrAttack(selectedUnitUid, x, y, (res) => {
            if (res && res.ok) {
              selectedUnitUid = null;
              document.getElementById('game-status-text').textContent = 'MOVED! +1 EMERALD';
            }
          });
        }
      });

      board.appendChild(tile);
    }
  }
}

function renderGameHand() {
  const handEl = document.getElementById('game-hand');
  handEl.innerHTML = '';
  myHand.forEach((cardId, idx) => {
    const def = getCardDef(cardId);
    const el = createCardElement(def, {
      onClick: () => {
        selectedUnitUid = null;
        selectedHandIndex = (selectedHandIndex === idx) ? null : idx;
        document.getElementById('game-status-text').textContent = selectedHandIndex !== null ? 'CLICK ANY EMPTY TILE TO PLACE' : 'SELECT A CARD';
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
  profile.skin = skin === 'dog' ? 'dog' : 'cat';
  localStorage.setItem('bb_name', profile.name);
  localStorage.setItem('bb_skin', profile.skin);
  syncProfileUI();
  Network.updateProfile(profile, deck);
}

function renderPlayers(players) {
  document.getElementById('player-count').textContent = players.length;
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
    if (p.ready) {
      const badge = document.createElement('span');
      badge.className = 'ready-badge';
      badge.textContent = '[READY]';
      chip.appendChild(badge);
    }
    list.appendChild(chip);
  });
}

function appendChatMessage(msg) {
  const box = document.getElementById('chat-messages');
  const row = document.createElement('div');
  row.className = 'chat-msg';
  const avatar = document.createElement('img');
  avatar.className = 'avatar';
  avatar.src = SKINS[msg.skin] || SKINS.cat;
  const body = document.createElement('div');
  const nameSpan = document.createElement('span');
  nameSpan.className = 'msg-name';
  nameSpan.textContent = msg.name + ':';
  body.appendChild(nameSpan);
  if (msg.type === 'text') {
    body.appendChild(document.createTextNode(msg.content));
  } else {
    const media = document.createElement('img');
    media.className = 'chat-media';
    media.src = msg.content;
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

function renderGifs(query = '') {
  const grid = document.getElementById('gif-results');
  grid.innerHTML = '';
  const q = query.trim().toLowerCase();
  GIF_CATALOG.filter(g => !q || g.tag.includes(q) || g.label.toLowerCase().includes(q)).forEach(g => {
    const img = document.createElement('img');
    img.className = 'gif-item';
    img.src = g.url;
    img.title = g.label;
    img.addEventListener('click', () => {
      AudioEngine.playClick();
      Network.sendChat('gif', g.url);
      document.getElementById('gif-tray').classList.add('hidden');
    });
    grid.appendChild(img);
  });
}

// Init icons & title
document.getElementById('blockboard-title-img').src = TITLE_DATA_URL;
document.getElementById('hud-emerald-icon').src = ICONS.emerald;

window.addEventListener('pointerdown', () => AudioEngine.startMusic(), { once: true });
window.addEventListener('keydown', () => AudioEngine.startMusic(), { once: true });

document.querySelectorAll('[data-skin-img]').forEach(img => {
  img.src = SKINS[img.dataset.skinImg];
});

const emojiTray = document.getElementById('emoji-tray');
EMOJIS.forEach(e => {
  const b = document.createElement('button');
  b.className = 'emoji-btn';
  b.textContent = e;
  b.addEventListener('click', () => {
    AudioEngine.playType();
    const inp = document.getElementById('chat-input');
    inp.value += e;
    inp.focus();
  });
  emojiTray.appendChild(b);
});

syncProfileUI();
syncReadyUI();
renderDeck();
renderGifs();

// Live server events
Network.onPlayersUpdated(renderPlayers);
Network.onChatMessage(appendChatMessage);
Network.onSystemMessage(appendSystemMessage);
Network.onMatchStarted((snap) => {
  gameState = snap;
  selectedHandIndex = null;
  selectedUnitUid = null;
  renderGameBoard();
  transitionToScreen('game-screen');
});
Network.onGameUpdated((snap) => {
  gameState = snap;
  renderGameBoard();
});
Network.onYourHand((hand) => {
  myHand = hand || [];
  renderGameHand();
});

// Sound toggle
document.getElementById('btn-sound').addEventListener('click', (e) => {
  const on = AudioEngine.toggle();
  e.currentTarget.textContent = `SOUND: ${on ? 'ON' : 'OFF'}`;
});

// Main menu navigation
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
    appendSystemMessage(`Room ${res.code} created. Share the code!`);
    transitionToScreen('room-screen');
  });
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

// Join room code input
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
    transitionToScreen('room-screen');
  });
});

document.getElementById('btn-join-back').addEventListener('click', () => {
  AudioEngine.playClick();
  transitionToScreen('main-screen');
});

document.querySelectorAll('.skin-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    AudioEngine.playClick();
    saveProfile(document.getElementById('profile-name-input').value || profile.name, btn.dataset.skin);
  });
});

// Profile modal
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

// Chat send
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

// Emoji & GIF trays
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

// Image upload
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

// Leave room & game confirmation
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
  currentRoomCode = null;
  gameState = null;
  myReady = false;
  syncReadyUI();
  transitionToScreen('main-screen');
});
