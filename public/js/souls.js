// SOULS: soul shop (right side), items, and in-match chat (left side)
ICONS.soul = makePixelDataURL(['..KKKKKK..', '.KKWWWWKK.', 'KKWCCCCWKK', 'KWDDCCDDWK', 'KWDDCCDDWK', 'KWCCCCCCWK',
  'KWCCDDCCWK', 'KWCCDDCCWK', 'KCCCDDCCCK', 'KKCCDDCCKK', '.KKCDDCKK.', '..KKKKKK..'], { K: '#000', W: '#fff', C: '#00d2ff', D: '#0059bd' });
ICONS.amulet = makePixelDataURL(['..KKKK..', '.K....K.', '.K....K.', '..KYYK..', '...KK...', '..KLPK..', '.KLPPDK.', '..KPDK..', '...KK...'],
  { K: '#000', Y: '#fbbf24', L: '#e9d5ff', P: '#a855f7', D: '#6b21a8' });

// add future items here (and in ITEMS in server.js)
const SOUL_ITEMS = [{ id: 'amethyst_amulet', name: 'AMETHYST AMULET', cost: 1, desc: 'Grants your card +1 HP', icon: ICONS.amulet }];
let buyingItem = null;

const mySouls = () => gameState?.players.find(p => p.id === Network.getId())?.souls || 0;

function renderSoulShop() {
  if (!gameState) return;
  const souls = mySouls(), myTurn = isMyTurn();
  const freeCard = gameState.units.some(u => u.ownerId === Network.getId() && !u.item);
  if (!myTurn || souls < 1 || !freeCard) buyingItem = null;
  document.getElementById('hud-soul-count').textContent = `${souls}/${gameState.soulQuota}`;
  const list = document.getElementById('soul-items');
  list.innerHTML = '';
  SOUL_ITEMS.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'soul-item' + (buyingItem === item.id ? ' picking' : '');
    btn.disabled = !myTurn || souls < item.cost || !freeCard;
    btn.innerHTML = `<img src="${item.icon}"><strong>${item.name}</strong><small>${item.desc}</small>
      <span><img src="${ICONS.soul}">${item.cost}</span>`;
    btn.onclick = () => {
      AudioEngine.playClick();
      buyingItem = buyingItem === item.id ? null : item.id;
      selectedHandIndex = selectedUnitUid = null;
      renderGameBoard();
      renderGameHand();
      renderSoulShop();
    };
    list.appendChild(btn);
  });
  CARD_CATALOG.filter(c => c.souls).forEach(card => {
    const btn = document.createElement('button');
    btn.className = `soul-item cls-${card.cls}`;
    btn.disabled = !myTurn || souls < card.souls;
    btn.title = card.description;
    btn.innerHTML = `<img class="card-img" src="${card.sprite}"><strong>${card.name}</strong><small>${card.health} HP, ${card.attack} ATK card</small>
      <span><img src="${ICONS.soul}">${card.souls}</span>`;
    btn.onclick = () => Network.send('buy-card', card.id, res => res.ok && AudioEngine.playChime());
    list.appendChild(btn);
  });
  document.getElementById('soul-hint').textContent = buyingItem ? 'CLICK ONE OF YOUR CARDS'
    : !myTurn ? 'WAIT FOR YOUR TURN' : !freeCard ? 'PUT DOWN A CARD WITHOUT AN ITEM' : souls < 1 ? 'TAKE DOWN CARDS TO GET SOULS' : 'ONE ITEM PER CARD';
}

// returns true when the click was used to hand over an item
function giveItem(unit) {
  if (!buyingItem || unit.ownerId !== Network.getId() || unit.item) return false;
  Network.send('buy-item', { uid: unit.uid, item: buyingItem }, res => {
    if (res.ok) AudioEngine.playChime();
  });
  buyingItem = null;
  return true;
}

// a soul drifting up out of a fallen card
function floatSoul(rect) {
  const el = addOverlay(rect, 'fx-overlay soul-drop', 1200);
  el.style.backgroundImage = `url(${ICONS.soul})`;
}

document.getElementById('hud-soul-icon').src = ICONS.soul;
const soulPanel = document.getElementById('soul-shop');
for (let i = 0; i < 12; i++) {
  const s = Object.assign(new Image(), { src: ICONS.soul, className: 'rising-soul', alt: '' });
  s.style.cssText = `left:${(i * 37) % 85}%; width:${16 + (i % 4) * 6}px; animation-duration:${5 + (i % 5)}s; animation-delay:-${i * 0.8}s`;
  soulPanel.prepend(s);
}
document.getElementById('btn-soul-shop').onclick = () => {
  AudioEngine.playClick();
  soulPanel.classList.toggle('hidden');
  buyingItem = null;
  renderSoulShop();
};

const gameChatInput = document.getElementById('game-chat-input');
function sendGameChat() {
  const text = gameChatInput.value.trim();
  if (!text) return;
  Network.sendChat('text', text);
  gameChatInput.value = '';
}
document.getElementById('btn-game-chat-send').onclick = sendGameChat;
gameChatInput.onkeydown = e => { if (e.key === 'Enter') sendGameChat(); };

const quotaInput = document.getElementById('quota-input');
quotaInput.oninput = () => document.getElementById('quota-value').textContent = quotaInput.value;
quotaInput.onchange = () => Network.send('set-quota', Number(quotaInput.value));
Network.on('room-info', ({ ownerId, quota }) => {
  quotaInput.value = quota;
  quotaInput.disabled = ownerId !== Network.getId();
  document.getElementById('quota-value').textContent = quota;
});
Network.on('match-started', () => {
  buyingItem = null;
  document.getElementById('game-chat-messages').innerHTML = '';
  soulPanel.classList.add('hidden');
  renderSoulShop();
});
Network.on('game-updated', renderSoulShop);
