// Accounts (keys, skins, cards), shop, stakes and match results. Saved to accounts.json.
const fs = require('fs');
const path = require('path');
const FILE = path.join(__dirname, 'accounts.json');
let db = {};
try { db = JSON.parse(fs.readFileSync(FILE, 'utf8')); } catch (e) {}
const save = () => fs.writeFileSync(FILE, JSON.stringify(db));

const FREE_SKINS = ['cat', 'dog', 'chicken', 'cow', 'llama', 'horse'];
const SKIN_PRICES = { creeper: 5, charged_creeper: 10, enderman: 10, strider: 5, villager: 5, vindicator: 5, evoker: 10 };
const VAULTS = {
  trial: { cost: 2, rarities: ['COMMON', 'RARE'] },
  ominous: { cost: 5, rarities: ['RARE', 'EPIC'] },
  sinister: { cost: 20, rarities: ['EPIC', 'LEGENDARY'] }
};
// Neutral cards are owned by everyone, the rest drop from vaults.
const { CARDS } = require('./public/js/cards');
const isNeutral = (id) => CARDS[id].cls === 'neutral';
const CARD_RARITY = Object.fromEntries(Object.values(CARDS).filter(c => c.deckable && !isNeutral(c.id)).map(c => [c.id, c.rarity]));
const STARTER_CARDS = ['pig', 'cow'];
const ownsCard = (token, id) => isNeutral(id) || account(token).cards.includes(id);

function account(token) {
  if (!db[token]) { db[token] = { keys: 5, skins: [], cards: [...STARTER_CARDS] }; save(); }
  return db[token];
}
const ownsSkin = (token, s) => FREE_SKINS.includes(s) || account(token).skins.includes(s);
const send = (socket) => socket.emit('account', account(socket.data.token));

function attach(socket) {
  const t = socket.handshake.auth && socket.handshake.auth.token;
  socket.data.token = typeof t === 'string' && /^[a-z0-9-]{8,64}$/i.test(t) ? t : `guest-${socket.id}`;
  socket.on('get-account', () => send(socket));
  socket.on('buy-skin', (id, cb = () => {}) => {
    const a = account(socket.data.token), price = SKIN_PRICES[id];
    if (!price || ownsSkin(socket.data.token, id) || a.keys < price) return cb({ ok: false });
    a.keys -= price; a.skins.push(id); save(); send(socket); cb({ ok: true });
  });
  socket.on('open-vault', (id, cb = () => {}) => {
    const a = account(socket.data.token), v = VAULTS[id];
    if (!v || a.keys < v.cost) return cb({ ok: false });
    const pool = Object.keys(CARD_RARITY).filter(c => v.rarities.includes(CARD_RARITY[c]) && !a.cards.includes(c));
    if (!pool.length) return cb({ ok: false });
    const cards = pool.sort(() => Math.random() - 0.5).slice(0, 3);
    a.keys -= v.cost; a.cards.push(...cards); save(); send(socket); cb({ ok: true, cards });
  });
}

// winners get the stake, everyone else loses it
function settle(io, id, won, stake) {
  const s = io.sockets.sockets.get(id);
  if (!s || !stake) return;
  const a = account(s.data.token);
  a.keys = Math.max(0, a.keys + (won ? stake : -stake));
  save(); send(s);
}

module.exports = { attach, account, ownsSkin, ownsCard, settle };
