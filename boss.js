// BOSS MODE: players team up against the Red Dragon.
const { CARDS } = require('./public/js/cards');
const ID = 'dragon';
const rand = (list) => list[Math.floor(Math.random() * list.length)];
const humans = (g) => g.turnOrder.filter(id => id !== ID);
const side = (g, id) => (g.boss && id !== ID ? 'team' : id);
const unitAt = (g, x, y) => [...g.units.values()].find(u => u.x === x && u.y === y);
const near = (a, b, r = 1) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= r;
const troops = (g) => [...g.units.values()].filter(u => u.ownerId === ID);
const freeTiles = (g) => [...g.tileSet].filter(k => !g.lava.has(k) && !g.books.some(b => `${b.x},${b.y}` === k))
  .map(k => k.split(',').map(Number)).filter(([x, y]) => !unitAt(g, x, y)).map(([x, y]) => ({ x, y }));

// called when the dragon's turn begins
function startTurn(g, { makeUnit, hurt }) {
  g.lava.clear();
  const n = humans(g).length;
  const round = Math.ceil(g.turnNumber / g.turnOrder.length);
  g.emeralds[ID] = Math.min(10 * n, round * n);
  troops(g).forEach((u) => {
    if (!g.units.has(u.uid)) return;
    if (u.cardId === 'crimson_crystal') [...g.units.values()].filter(e => e.ownerId !== ID && near(u, e, 2)).forEach(e => hurt(e, u.attack, u));
    if (u.cardId === 'crimson_priest') troops(g).forEach(a => { a.hp = Math.min(a.maxHp, a.hp + 1); });
    if (u.cardId === 'crimson_prince') {
      const spot = rand(freeTiles(g).filter(t => near(u, t)));
      if (spot) makeUnit('crimson_draconian', spot);
    }
  });
  // hard troops get likelier every round
  const hardChance = Math.min(0.85, round * 0.1);
  const pool = Object.values(CARDS).filter(c => c.cls === 'dragon');
  while (troops(g).length < 4 + 3 * n) {
    const hard = Math.random() < hardChance;
    let can = pool.filter(c => c.cost <= g.emeralds[ID] && (c.cost >= 3) === hard);
    if (!can.length) can = pool.filter(c => c.cost <= g.emeralds[ID] && c.cost < 3);
    // the dragon's side is the far (castle) half of the board
    const open = freeTiles(g);
    const far = open.filter(t => t.y < g.layout.height / 2);
    if (!can.length || !open.length) break;
    const card = rand(can);
    g.emeralds[ID] -= card.cost;
    makeUnit(card.id, rand(far.length ? far : open));
  }
  // soul shop
  const plain = troops(g).filter(u => !u.item);
  if ((g.souls[ID] || 0) >= 1 && plain.length && Math.random() < 0.4) {
    const u = rand(plain);
    g.souls[ID] -= 1;
    u.item = 'amethyst_amulet'; u.hp += 1; u.maxHp += 1;
  }
}

// called when the dragon's turn ends
function endTurn(g) {
  if (!g.mods.enchant) return;
  const n = humans(g).length;
  const open = freeTiles(g);
  for (let i = 0; i < n && open.length && g.books.length < 2 * n; i++) {
    const spot = open.splice(Math.floor(Math.random() * open.length), 1)[0];
    g.books.push({ ...spot, type: rand(['sharpness', 'protection', 'thorns']) });
  }
}

// a mob that walks onto a book takes its enchantment (once per kind)
function pickUp(g, u) {
  const i = g.books ? g.books.findIndex(b => b.x === u.x && b.y === u.y) : -1;
  if (i < 0) return;
  const { type } = g.books.splice(i, 1)[0];
  u.enchants = u.enchants || [];
  if (u.enchants.includes(type)) return;
  u.enchants.push(type);
  if (type === 'sharpness') u.attack *= 2;
  if (type === 'protection') { u.hp *= 2; u.maxHp *= 2; }
}

// returns true when lava erupted
function onTroopDeath(g) {
  if (!g.mods.lava || Math.random() >= 0.1) return false;
  const open = freeTiles(g);
  for (let i = 0; i <= humans(g).length && open.length; i++) {
    const t = open.splice(Math.floor(Math.random() * open.length), 1)[0];
    g.lava.add(`${t.x},${t.y}`);
  }
  return true;
}

function winner(g) {
  if (humans(g).reduce((sum, id) => sum + (g.souls[id] || 0), 0) >= g.quota) return 'team';
  return (g.souls[ID] || 0) >= g.quota ? ID : null;
}

module.exports = { ID, side, humans, startTurn, endTurn, pickUp, onTroopDeath, winner };
