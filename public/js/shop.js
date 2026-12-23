// SHOP, KEYS, VAULTS, UNLOCK ANIMATION, MATCH RESULTS
const SKIN_SHOP = [['cat'], ['dog'], ['chicken'], ['cow'], ['llama'], ['horse'],
  ['creeper', 5], ['charged_creeper', 10, 'RARE: lightning on takedown'], ['enderman', 10], ['strider', 5],
  ['villager', 5, 'RARE: emeralds on takedown'], ['vindicator', 5], ['evoker', 10, 'RARE: fangs on takedown']];
const VAULT_SHOP = [['trial', 'TRIAL VAULT', 2, 'Common to rare'], ['ominous', 'OMINOUS VAULT', 5, 'Rare to epic'], ['sinister', 'SINISTER VAULT', 20, 'Epic to legendary']];
// cards that exist, by rarity, that you don't own yet decide whether a vault can open
const VAULT_RARITIES = { trial: ['COMMON', 'RARE'], ominous: ['RARE', 'EPIC'], sinister: ['EPIC', 'LEGENDARY'] };
let account = { keys: '…', skins: [], cards: ['pig', 'cow'] };
const skinName = id => id.replace('_', ' ').toUpperCase();
const hasSkin = ([id, price]) => !price || account.skins.includes(id);
const make = (tag, cls, text) => Object.assign(document.createElement(tag), { className: cls, textContent: text || '' });

const vaultModel = id => `<div class="vault-stage ${id}"><i class="aura"></i><div class="vault-bob"><div class="vault-cube">
  <b class="f1"></b><b class="f2"></b><b class="f3"></b><b class="f4"></b><b class="top"></b></div></div></div>`;

function renderSkinPickers() {
  document.querySelectorAll('.skin-picker').forEach(box => {
    box.innerHTML = '';
    SKIN_SHOP.filter(hasSkin).forEach(([id]) => {
      const b = make('button', 'skin-btn' + (id === profile.skin ? ' selected' : ''));
      b.append(Object.assign(new Image(), { src: SKINS[id], alt: id }), make('span', '', skinName(id)));
      b.onclick = () => {
        AudioEngine.playClick();
        saveProfile(document.getElementById('profile-name-input').value || profile.name, id);
        renderSkinPickers();
      };
      box.appendChild(b);
    });
  });
}

function renderShop() {
  document.querySelectorAll('.key-count').forEach(e => e.textContent = account.keys);
  const vaults = document.getElementById('vault-row');
  if (!vaults.children.length) VAULT_SHOP.forEach(([id, name, cost, desc]) => {
    const box = make('div', 'panel-box vault-box');
    box.dataset.vault = id;
    box.innerHTML = `${vaultModel(id)}<h2 class="panel-title">${name}</h2><div>${desc}</div><button class="small-pixel-btn send-btn"></button>`;
    box.querySelector('.vault-stage').onmouseenter = () => AudioEngine.playVault(id);
    box.querySelector('button').onclick = () => Network.send('open-vault', id, res => res.ok && playUnlock(id, res.cards));
    vaults.appendChild(box);
  });
  VAULT_SHOP.forEach(([id, , cost]) => {
    const btn = vaults.querySelector(`[data-vault="${id}"] button`);
    const anything = CARD_CATALOG.some(c => VAULT_RARITIES[id].includes(c.rarity) && c.deckable && !ownsCard(c));
    btn.disabled = !anything || account.keys < cost;
    btn.textContent = anything ? `OPEN: ${cost} KEYS` : `LOCKED: NO NEW CARDS (${cost} KEYS)`;
  });
  const grid = document.getElementById('skin-shop');
  grid.innerHTML = '';
  SKIN_SHOP.forEach(item => {
    const [id, price, perk] = item, owned = hasSkin(item);
    const box = make('div', 'skin-item' + (perk ? ' rare' : ''));
    const btn = make('button', 'small-pixel-btn', !owned ? `${price} KEYS` : id === profile.skin ? 'EQUIPPED' : 'EQUIP');
    btn.disabled = owned ? id === profile.skin : account.keys < price;
    btn.onclick = () => {
      AudioEngine.playClick();
      if (!owned) return Network.send('buy-skin', id);
      saveProfile(profile.name, id);
      renderShop();
    };
    box.append(Object.assign(new Image(), { src: SKINS[id] }), make('strong', '', skinName(id)), make('small', '', perk), btn);
    grid.appendChild(box);
  });
}

// vault drops onto your skin, then cards pop out one click at a time
function playUnlock(vaultId, cardIds) {
  const box = make('div', 'unlock');
  box.innerHTML = `<div class="unlock-card"></div><div class="unlock-drop">${vaultModel(vaultId)}</div><img class="unlock-skin" src="${SKINS[profile.skin]}"><div>CLICK TO CONTINUE</div>`;
  document.body.appendChild(box);
  AudioEngine.playVault(vaultId);
  let i = 0, ready = false;
  const show = () => {
    const def = getCardDef(cardIds[i]), slot = box.querySelector('.unlock-card');
    slot.innerHTML = `<div class="unlock-pop cls-${def.cls}"><img class="card-img" src="${def.sprite}"><strong>${def.name}</strong><small>${def.rarity}</small></div>`;
    AudioEngine.playChime();
    ready = true;
  };
  setTimeout(show, 1100);
  box.onclick = () => {
    if (!ready) return;
    if (++i < cardIds.length) show(); else box.remove();
  };
}

// takedown effects for the rare skins
function playSkinFx(fx, rect) {
  const el = addOverlay(rect, `fx-overlay fx-${fx}`, 1100);
  const count = { charged_creeper: 1, villager: 8, evoker: 3 }[fx] || 0;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('i');
    p.style.setProperty('--i', i - (count - 1) / 2);
    if (fx === 'villager') p.style.backgroundImage = `url(${ICONS.emerald})`;
    el.appendChild(p);
  }
}

document.getElementById('btn-shop').onclick = () => { AudioEngine.playClick(); renderShop(); transitionToScreen('shop-screen'); };
document.getElementById('btn-shop-back').onclick = () => { AudioEngine.playClick(); transitionToScreen('main-screen'); };
document.getElementById('btn-preview-unlock').onclick = () => playUnlock('trial', ['pig', 'cow']);

const stakeInput = document.getElementById('stake-input');
stakeInput.oninput = () => document.getElementById('stake-value').textContent = stakeInput.value;
stakeInput.onchange = () => Network.send('set-stake', Number(stakeInput.value));
Network.on('room-info', ({ ownerId, stake }) => {
  stakeInput.value = stake;
  stakeInput.disabled = ownerId !== Network.getId();
  document.getElementById('stake-value').textContent = stake;
});
Network.on('unready', () => { myReady = false; syncReadyUI(); });

Network.on('account', a => {
  account = a;
  if (!hasSkin(SKIN_SHOP.find(s => s[0] === profile.skin))) saveProfile(profile.name, 'cat');
  renderSkinPickers();
  renderShop();
  renderDeck();
});

Network.on('match-over', ({ winnerId, winnerName, stake, roomCode, roomInstanceId, matchId }) => {
  // Ignore late results from a room/match the player has already left.
  if (!roomCode || roomCode !== currentRoomCode || roomInstanceId !== currentRoomInstanceId || !matchId || matchId !== currentMatchId) return;
  if (typeof window.closeCardViewer === 'function') window.closeCardViewer();
  const won = winnerId === Network.getId();
  const box = make('div', 'unlock');
  box.append(make('h1', '', won ? 'YOU WIN!' : `${winnerName} WINS!`), make('div', '', stake ? `${won ? '+' : '-'}${stake} KEYS` : 'NO KEYS AT STAKE'), make('div', '', 'CLICK TO CONTINUE'));
  hideTurnBanner();
  document.body.appendChild(box);
  box.onclick = () => {
    box.remove();
    gameState = null;
    window.gameState = null;
    currentMatchId = null;
    if (Array.isArray(myHand)) myHand = [];
    selectedHandIndex = null;
    selectedUnitUid = null;
    const board = document.getElementById('game-board');
    if (board) board.innerHTML = '';
    const playersStrip = document.getElementById('game-players-strip');
    if (playersStrip) playersStrip.innerHTML = '';
    if (window.Blockboard3D && typeof window.Blockboard3D.resetMatch === 'function') window.Blockboard3D.resetMatch(null);
    myReady = false;
    syncReadyUI();
    AudioEngine.setMusicTrack('room');
    transitionToScreen('room-screen');
  };
});
Network.send('get-account');
renderSkinPickers();
