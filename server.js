const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 5e6
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const shop = require('./shop');
const boss = require('./boss');
// soul shop items: cost in souls and the effect on the card
const ITEMS = { amethyst_amulet: { cost: 1, hp: 1 } };
const rooms = new Map();
const ROOM_SKIN_IDS = ['garden', 'desert', 'snowy', 'nether'];

// Tells everyone in the room which skin is picked and who owns the room
function sendRoomInfo(code) {
  const room = rooms.get(code);
  if (room) io.to(code).emit('room-info', { ownerId: room.ownerId, skin: room.skin, stake: room.stake, quota: room.quota, boss: room.boss, mods: room.mods });
}
const CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const PLAYER_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#eab308'];

const { CARDS: CARD_DEFS, reach } = require('./public/js/cards');
// souls a fallen card carries, by its class
const BEARS = { neutral: 1, monster: 0, netherborn: 2, magic: 1, illwilled: 0, ender: 0, sifter: 0, dragon: 1 };
const HAND_MAX = 10;
const pick = (list) => list[Math.floor(Math.random() * list.length)];

const canReach = (g, pattern, u, x, y) => reach(pattern, u.x, u.y, x, y, (a, b) => getUnitAt(g, a, b));

function makeUnit(g, ownerId, entry, x, y) {
  const [cardId, heart] = entry.split(':');
  const def = CARD_DEFS[cardId];
  const uid = `u_${g.nextUid++}`;
  const color = ownerId === boss.ID ? '#b00020' : PLAYER_COLORS[Math.max(0, g.turnOrder.indexOf(ownerId)) % 4];
  g.units.set(uid, { uid, cardId, heart, ownerId, color, x, y, hp: def.health, maxHp: def.health, attack: def.attack, actedThisTurn: false });
}

// put cards in a hand out of nothing
function conjure(g, ownerId, entry, count = 1) {
  const hand = g.hands[ownerId];
  for (let i = 0; hand && i < count && hand.length < HAND_MAX; i++) {
    hand.push(entry);
    rooms.forEach((r, code) => {
      if (r.game === g) io.to(code).emit('combat', { type: 'conjure', owner: ownerId, card: entry.split(':')[0], roomCode: code, roomInstanceId: r.instanceId, matchId: g.matchId });
    });
  }
}

function effect(code, type, unit, by, dmg = 0) {
  const room = rooms.get(code);
  const fx = by && room && room.players.get(by.ownerId)?.skin;
  io.to(code).emit('combat', {
    type, dmg, from: by && by.uid, uid: unit.uid, x: unit.x, y: unit.y, fx,
    roomCode: code, roomInstanceId: room ? room.instanceId : null,
    matchId: room && room.game ? room.game.matchId : null
  });
}

// damage from a card (attack or explosion). Returns true if the victim died.
function hurt(code, g, victim, amount, by) {
  if (!g.units.has(victim.uid)) return false;
  if (amount && victim.ownerId === boss.ID && [...g.units.values()].some(u => u !== victim && u.cardId === 'crimson_shieldbearer' && Math.max(Math.abs(u.x - victim.x), Math.abs(u.y - victim.y)) === 1)) amount -= 1;
  if (victim.cardId === 'creaking' && g.units.has(victim.heart)) amount = 0;
  if (amount && victim.cardId === 'zpiglin') {
    g.units.forEach((u) => { if (u.cardId === 'zpiglin' && u !== victim) u.attack = CARD_DEFS.zpiglin.attack + 1; });
  }
  victim.hp -= amount;
  if (victim.hp <= 0 && victim.cardId === 'crimson_skeleton' && !victim.revived) { victim.hp = 1; victim.revived = true; }
  const dead = victim.hp <= 0;
  effect(code, dead ? 'death' : 'hit', victim, by, amount);
  if (dead) die(code, g, victim, by);
  if (amount && by && victim.enchants?.includes('thorns') && !by.enchants?.includes('thorns')) hurt(code, g, by, amount, victim);
  return dead;
}

function die(code, g, victim, by) {
  g.units.delete(victim.uid);
  const owner = victim.ownerId;
  if (by && boss.side(g, by.ownerId) !== boss.side(g, owner)) {
    const cls = CARD_DEFS[by.cardId].cls;
    const gain = BEARS[CARD_DEFS[victim.cardId].cls] + (cls === 'magic' ? 1 : 0);
    g.souls[by.ownerId] = (g.souls[by.ownerId] || 0) + gain;
    const won = g.boss ? boss.winner(g) : (g.souls[by.ownerId] >= g.quota && by.ownerId);
    if (won) endMatch(code, won);
  }
  const id = victim.cardId;
  if (g.boss && owner === boss.ID && boss.onTroopDeath(g)) io.to(code).emit('boss-roar');
  if (id === 'vampire') conjure(g, owner, pick(g.decks[owner]));
  if (id === 'camel_husk') conjure(g, owner, 'camel');
  if (id === 'zombie_nautilus') conjure(g, owner, 'nautilus');
  if (id === 'large_slime') conjure(g, owner, 'small_slime', 4);
  if (id === 'tropical_slime') conjure(g, owner, 'salmon');
  if (id === 'creaking_heart') g.units.forEach((u) => { if (u.heart === victim.uid) u.hp = 1; });
  if (id === 'creeper') {
    Array.from(g.units.values())
      .filter(u => Math.max(Math.abs(u.x - victim.x), Math.abs(u.y - victim.y)) === 1)
      .forEach(u => hurt(code, g, u, 1, victim));
  }
}

function resolveAttack(code, g, attacker, target) {
  const def = CARD_DEFS[attacker.cardId];
  const foe = CARD_DEFS[target.cardId];
  if (Math.random() < def.missChance || Math.random() < foe.dodge) {
    effect(code, 'miss', target);
  } else {
    const pierce = def.id === 'witch' && target.item === 'amethyst_amulet' ? 1 : 0;
    const spot = { x: target.x, y: target.y };
    const dead = hurt(code, g, target, attacker.attack + pierce, attacker);
    if (def.id === 'evoker') conjure(g, attacker.ownerId, 'vex', 2);
    if (!dead && def.id === 'goat' && Math.random() < 0.25) {
      g.units.delete(target.uid);
      g.decks[target.ownerId].push(target.cardId);
    }
    // step into the emptied tile only if the card could have walked there
    if (dead && g.units.has(attacker.uid) && !getUnitAt(g, spot.x, spot.y) && canReach(g, def.mp, attacker, spot.x, spot.y)) {
      Object.assign(attacker, spot);
      boss.pickUp(g, attacker);
    }
  }
  if (def.id === 'chicken' && g.units.has(attacker.uid)) {
    const hops = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => ({ x: attacker.x + a, y: attacker.y + b }))
      .filter(t => g.tileSet.has(`${t.x},${t.y}`) && !g.lava?.has(`${t.x},${t.y}`) && !getUnitAt(g, t.x, t.y));
    if (hops.length) Object.assign(attacker, pick(hops));
  }
  sendPrivateHands(rooms.get(code));
}

// decks: owned cards only, rarity limits, 32 at most
function cleanDeck(socket, deck) {
  const count = {};
  let used = 0;
  const clean = (Array.isArray(deck) ? deck : []).filter((id) => {
    const def = Object.hasOwn(CARD_DEFS, id) && CARD_DEFS[id];
    if (!def || !def.deckable || !shop.ownsCard(socket.data.token, id)) return false;
    count[id] = (count[id] || 0) + 1;
    if (count[id] > def.maxCopies || used + def.slots > 32) return false;
    used += def.slots;
    return true;
  });
  return clean.length ? clean : Array(32).fill('pig');
}

function generateRoomCode() {
  let code = '';
  do {
    code = '';
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
  } while (rooms.has(code));
  return code;
}

function getPlayers(code) {
  const room = rooms.get(code);
  return room ? Array.from(room.players.values()) : [];
}

// Board sizes: 4x4 (2 players), 6x6 (3 players), 10x10 (4 players)
function buildBoardLayout(playerCount) {
  const size = playerCount <= 2 ? 4 : (playerCount === 3 ? 6 : 10);
  const tiles = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      tiles.push(`${x},${y}`);
    }
  }
  return { width: size, height: size, tiles };
}

const TURN_DURATION_SEC = 30;
const roomTimers = new Map();
let nextMatchId = 1;
let nextRoomInstanceId = 1;

function clearRoomTimer(code) {
  const existing = roomTimers.get(code);
  if (existing) {
    clearInterval(existing);
    roomTimers.delete(code);
  }
}

function startTurnTimer(code) {
  clearRoomTimer(code);
  const room = rooms.get(code);
  if (!room || !room.game) return;
  const g = room.game;
  g.turnDeadline = Date.now() + TURN_DURATION_SEC * 1000;
  g.timeLeft = TURN_DURATION_SEC;

  const interval = setInterval(() => {
    const r = rooms.get(code);
    if (!r || !r.game) {
      clearRoomTimer(code);
      return;
    }
    const game = r.game;
    const left = Math.max(0, Math.ceil((game.turnDeadline - Date.now()) / 1000));
    game.timeLeft = left;
    io.to(code).emit('turn-timer', { timeLeft: left, turnNumber: game.turnNumber, roomCode: code, roomInstanceId: r.instanceId, matchId: game.matchId });
    if (left <= 0) {
      clearRoomTimer(code);
      finishTurn(code, game.turnOrder[game.turnIndex]);
    }
  }, 500);

  roomTimers.set(code, interval);
}

function getGameSnapshot(room) {
  const g = room.game;
  if (!g) return null;
  const currentTurnId = g.turnOrder[g.turnIndex];
  return {
    roomCode: room.code,
    roomInstanceId: room.instanceId,
    matchId: g.matchId,
    layout: g.layout,
    roomSkin: g.boss ? 'castle' : room.skin,
    boss: g.boss, books: g.books, lava: [...g.lava],
    soulQuota: g.quota,
    turnNumber: g.turnNumber,
    timeLeft: g.timeLeft ?? TURN_DURATION_SEC,
    players: g.turnOrder.map((id, idx) => {
      const p = room.players.get(id);
      return {
        id,
        name: id === boss.ID ? 'RED DRAGON' : p ? p.name : 'Player',
        skin: id === boss.ID ? 'dragon' : p ? p.skin : 'cat',
        isBot: Boolean(p && p.isBot),
        color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
        emeralds: g.emeralds[id] ?? 1,
        souls: g.souls[id] || 0,
        handCount: (g.hands[id] || []).length
      };
    }),
    turnIndex: g.turnIndex,
    currentTurnId,
    units: Array.from(g.units.values())
  };
}

function sendPrivateHands(room) {
  const g = room.game;
  if (!g) return;
  g.turnOrder.forEach((id) => {
    const p = room.players.get(id);
    if (p && !p.isBot) {
      io.to(id).emit('your-hand', { hand: g.hands[id] || [], roomCode: room.code, roomInstanceId: room.instanceId, matchId: g.matchId });
    }
  });
}

function getUnitAt(g, x, y) {
  for (const u of g.units.values()) {
    if (u.x === x && u.y === y) return u;
  }
  return null;
}

function isOrthogonalStep(x1, y1, x2, y2, range) {
  const dx = Math.abs(x1 - x2);
  const dy = Math.abs(y1 - y2);
  return (dx === 0 && dy > 0 && dy <= range) || (dy === 0 && dx > 0 && dx <= range);
}

function endMatch(code, winnerId) {
  const room = rooms.get(code);
  const g = room && room.game;
  if (!g || g.over) return;
  g.over = true;
  clearRoomTimer(code);
  if (g.boss) {
    g.stake = winnerId === 'team' ? 5 + 2 * Object.values(g.mods).filter(Boolean).length : 0;
    boss.humans(g).forEach(id => shop.settle(io, id, true, g.stake));
  } else g.turnOrder.forEach(id => shop.settle(io, id, id === winnerId, g.stake));
  const winnerName = winnerId === boss.ID ? 'THE RED DRAGON' : room.players.get(winnerId)?.name || 'PLAYER';
  // wait for the takedown animation before closing the board
  setTimeout(() => {
    // The room code may be reused after a room is deleted. Never let a delayed
    // result from this match leak into a newer room with the same short code.
    if (rooms.get(code) !== room || room.game !== g) return;
    room.game = null;
    room.players.forEach((p) => { if (!p.isBot) p.ready = false; });
    io.to(code).emit('match-over', { winnerId, winnerName, stake: g.stake, roomCode: code, roomInstanceId: room.instanceId, matchId: g.matchId });
    io.to(code).emit('players-updated', getPlayers(code));
  }, 1000);
}

function finishTurn(code, actorId) {
  const room = rooms.get(code);
  if (!room || !room.game) return;
  const g = room.game;
  const currentId = g.turnOrder[g.turnIndex];
  if (g.over || (actorId && currentId !== actorId)) return;

  // healers act at the end of their owner's turn
  g.units.forEach((h) => {
    if (h.ownerId !== currentId || (h.cardId !== 'allay' && h.cardId !== 'singer')) return;
    g.units.forEach((u) => {
      const near = reach(h.cardId === 'allay' ? 'cross' : 'square', h.x, h.y, u.x, u.y);
      if (near && u.ownerId === currentId) u.hp = Math.min(u.maxHp, u.hp + 1);
    });
  });

  if (currentId === boss.ID) {
    boss.endTurn(g);
    io.to(code).emit('boss-roar');
  }
  const deck = g.decks[currentId];
  if (currentId !== boss.ID && (g.hands[currentId] || []).length < 8) {
    const drawId = deck[g.turnNumber % deck.length] || 'pig';
    g.hands[currentId].push(drawId);
  }

  // Advance turn & reset per-turn unit flags
  g.turnIndex = (g.turnIndex + 1) % g.turnOrder.length;
  g.turnNumber += 1;

  // PvZ Heroes style: the next player's emeralds refill to the round number (max 10)
  const round = Math.ceil(g.turnNumber / g.turnOrder.length);
  g.emeralds[g.turnOrder[g.turnIndex]] = Math.min(10, round);
  g.units.forEach((u) => {
    u.actedThisTurn = false;
    if (u.cardId === 'creaking_heart' && u.ownerId === g.turnOrder[g.turnIndex]) conjure(g, u.ownerId, `creaking:${u.uid}`);
  });

  if (g.turnOrder[g.turnIndex] === boss.ID) {
    boss.startTurn(g, {
      makeUnit: (id, t) => makeUnit(g, boss.ID, id, t.x, t.y),
      hurt: (victim, amount, by) => hurt(code, g, victim, amount, by)
    });
  }
  if (g.over) return io.to(code).emit('game-updated', getGameSnapshot(room));

  io.to(code).emit('game-updated', getGameSnapshot(room));
  sendPrivateHands(room);
  startTurnTimer(code);
  scheduleBotTurnIfNeeded(code);
}

function runBotStep(code, botId) {
  const room = rooms.get(code);
  if (!room || !room.game) return;
  const g = room.game;
  if (g.over || g.turnOrder[g.turnIndex] !== botId) return;

  const botUnits = Array.from(g.units.values()).filter(u => u.ownerId === botId);
  const enemies = Array.from(g.units.values()).filter(u => boss.side(g, u.ownerId) !== boss.side(g, botId));

  // 1. Moderately smart attack: prioritize killable enemies in range, else any enemy in range
  for (const u of botUnits) {
    if (u.actedThisTurn) continue;
    const def = CARD_DEFS[u.cardId];
    const targets = enemies.filter(e => u.attack && canReach(g, def.ap, u, e.x, e.y));
    if (targets.length > 0) {
      targets.sort((a, b) => (a.hp <= u.attack ? -1 : 1) - (b.hp <= u.attack ? -1 : 1));
      const target = targets[0];
      resolveAttack(code, g, u, target);
      u.actedThisTurn = true;
      boss.pickUp(g, u);
      io.to(code).emit('game-updated', getGameSnapshot(room));
      setTimeout(() => runBotStep(code, botId), 450);
      return;
    }
  }

  // 2. Moderately smart movement: step closer to nearest enemy if possible
  for (const u of botUnits) {
    if (u.actedThisTurn) continue;
    const def = CARD_DEFS[u.cardId];
    let bestTile = null;
    let bestDist = Infinity;
    for (const key of g.tileSet) {
      const [nx, ny] = key.split(',').map(Number);
      if (g.lava.has(key) || getUnitAt(g, nx, ny) || !canReach(g, def.mp, u, nx, ny)) continue;
      const d = enemies.length ? Math.min(...enemies.map(e => Math.abs(e.x - nx) + Math.abs(e.y - ny))) : 0;
      if (d < bestDist) {
        bestDist = d;
        bestTile = { x: nx, y: ny };
      }
    }

    if (bestTile) {
      u.x = bestTile.x;
      u.y = bestTile.y;
      u.actedThisTurn = true;
      io.to(code).emit('game-updated', getGameSnapshot(room));
      setTimeout(() => runBotStep(code, botId), 450);
      return;
    }
  }

  // 3. Place cards if emeralds allow, preferring tiles adjacent to enemies or center
  const hand = g.hands[botId] || [];
  for (let i = 0; i < hand.length; i++) {
    const entry = hand[i];
    const def = CARD_DEFS[entry.split(':')[0]];
    if (!def || (g.emeralds[botId] || 0) < def.cost) continue;

    let bestSpot = null;
    let bestScore = Infinity;
    for (const key of g.tileSet) {
      const [tx, ty] = key.split(',').map(Number);
      if (g.lava.has(key) || g.books.some(b => b.x === tx && b.y === ty) || getUnitAt(g, tx, ty)) continue;
      const dist = enemies.length > 0
        ? Math.min(...enemies.map(e => Math.abs(e.x - tx) + Math.abs(e.y - ty)))
        : Math.abs(tx - Math.floor(g.layout.width / 2)) + Math.abs(ty - Math.floor(g.layout.height / 2));
      if (dist < bestScore) {
        bestScore = dist;
        bestSpot = { x: tx, y: ty };
      }
    }

    if (bestSpot) {
      g.emeralds[botId] -= def.cost;
      hand.splice(i, 1);
      makeUnit(g, botId, entry, bestSpot.x, bestSpot.y);
      io.to(code).emit('game-updated', getGameSnapshot(room));
      setTimeout(() => runBotStep(code, botId), 450);
      return;
    }
  }

  // 4. End bot turn
  finishTurn(code, botId);
}

function scheduleBotTurnIfNeeded(code) {
  const room = rooms.get(code);
  if (!room || !room.game) return;
  const g = room.game;
  const currentId = g.turnOrder[g.turnIndex];
  const player = room.players.get(currentId);
  if (currentId === boss.ID || (player && player.isBot)) {
    setTimeout(() => runBotStep(code, currentId), 650);
  }
}

function startMatch(code) {
  const room = rooms.get(code);
  if (!room) return;
  const turnOrder = Array.from(room.players.keys()).slice(0, 4);
  const layout = buildBoardLayout(room.boss ? (turnOrder.length <= 2 ? 3 : 4) : turnOrder.length);

  const emeralds = {};
  const hands = {};
  turnOrder.forEach((id) => {
    if (id === boss.ID) return;
    emeralds[id] = 1;
    const p = room.players.get(id);
    const deck = (p && Array.isArray(p.deck) && p.deck.length > 0) ? p.deck : Array(8).fill('pig');
    hands[id] = deck.slice(0, 5);
  });

  if (room.boss) turnOrder.push(boss.ID);
  const ranked = !room.boss && turnOrder.every(id => !room.players.get(id)?.isBot);
  room.game = {
    matchId: `${room.instanceId}:${nextMatchId++}`,
    stake: ranked ? room.stake : 0,
    souls: {},
    decks: Object.fromEntries(turnOrder.map(id => [id, [...(room.players.get(id)?.deck || ['pig'])]])),
    quota: room.quota,
    boss: !!room.boss,
    mods: { ...room.mods },
    books: [],
    lava: new Set(),
    layout,
    tileSet: new Set(layout.tiles),
    turnOrder,
    turnIndex: 0,
    turnNumber: 1,
    emeralds,
    hands,
    units: new Map(),
    nextUid: 1
  };

  io.to(code).emit('match-started', getGameSnapshot(room));
  sendPrivateHands(room);
  startTurnTimer(code);
  scheduleBotTurnIfNeeded(code);
}

function leaveCurrentRoom(socket) {
  const code = socket.data.roomCode;
  if (!code || !rooms.has(code)) return;

  const room = rooms.get(code);
  const player = room.players.get(socket.id);
  const g = room.game;
  const forfeitedMatch = Boolean(g && !g.over && g.turnOrder.includes(socket.id));

  // Detach first so the forfeiting socket cannot receive the final game snapshot
  // and accidentally restore stale match state in its client.
  room.players.delete(socket.id);
  socket.leave(code);
  socket.data.roomCode = null;

  if (forfeitedMatch) {
    // Leaving an active match is an immediate forfeit. In a duel the opponent
    // wins; in a larger match the leaver is eliminated and cannot rejoin it.
    shop.settle(io, socket.id, false, g.stake);
    const wasTurn = g.turnOrder[g.turnIndex] === socket.id;
    const currentId = g.turnOrder[g.turnIndex];
    g.turnOrder = g.turnOrder.filter(id => id !== socket.id);
    g.units.forEach((u) => { if (u.ownerId === socket.id) g.units.delete(u.uid); });

    if (g.turnOrder.length === 1) {
      g.turnIndex = 0;
      endMatch(code, g.turnOrder[0]);
    } else if (g.turnOrder.length > 1) {
      g.turnIndex = wasTurn ? (g.turnIndex % g.turnOrder.length) : Math.max(0, g.turnOrder.indexOf(currentId));
      if (wasTurn) { startTurnTimer(code); scheduleBotTurnIfNeeded(code); }
      io.to(code).emit('game-updated', getGameSnapshot(room));
    } else {
      clearRoomTimer(code);
      room.game = null;
    }
  }
  const humansLeft = Array.from(room.players.values()).filter(p => !p.isBot);
  if (humansLeft.length === 0) {
    clearRoomTimer(code);
    rooms.delete(code);
  } else {
    // if the owner left, the next human becomes the owner
    if (room.ownerId === socket.id) {
      room.ownerId = humansLeft[0].id;
      sendRoomInfo(code);
    }
    io.to(code).emit('players-updated', getPlayers(code));
    if (player) {
      io.to(code).emit('system-message', forfeitedMatch
        ? `${player.name} forfeited the match and left the room.`
        : `${player.name} left the room.`);
    }
  }
}

io.on('connection', (socket) => {
  shop.attach(socket);

  socket.on('set-stake', (value) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.game || room.ownerId !== socket.id || !Number.isInteger(value) || value < 0 || value > 50) return;
    room.stake = Math.max(5, value); // 5 is the minimum, and anyone can play it
    // the price changed, so humans must ready up again
    room.players.forEach((p) => { if (!p.isBot) p.ready = false; });
    io.to(code).emit('unready');
    io.to(code).emit('players-updated', getPlayers(code));
    sendRoomInfo(code);
  });

  socket.on('create-room', ({ name, skin, deck } = {}, ack) => {
    leaveCurrentRoom(socket);
    const code = generateRoomCode();
    const player = {
      id: socket.id,
      name: String(name || 'Player').trim().slice(0, 16) || 'Player',
      skin: shop.ownsSkin(socket.data.token, skin) ? skin : 'cat',
      isBot: false,
      ready: false,
      deck: cleanDeck(socket, deck)
    };

    rooms.set(code, {
      code,
      instanceId: `room-${nextRoomInstanceId++}`,
      players: new Map([[socket.id, player]]),
      ownerId: socket.id,
      skin: 'garden',
      stake: 5,
      quota: 10,
      game: null
    });
    socket.join(code);
    socket.data.roomCode = code;

    if (ack) ack({ ok: true, code, roomInstanceId: rooms.get(code).instanceId, players: getPlayers(code) });
    sendRoomInfo(code);
  });

  socket.on('join-room', ({ code, name, skin, deck } = {}, ack) => {
    const cleanCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (cleanCode.length !== 4 || !rooms.has(cleanCode)) {
      if (ack) ack({ ok: false, error: 'ROOM NOT FOUND' });
      return;
    }
    const room = rooms.get(cleanCode);
    if (room.game) {
      if (ack) ack({ ok: false, error: 'MATCH IN PROGRESS - JOIN AFTER IT ENDS' });
      return;
    }
    if (room.players.size >= 4) {
      if (ack) ack({ ok: false, error: 'ROOM IS FULL (MAX 4)' });
      return;
    }

    leaveCurrentRoom(socket);
    const player = {
      id: socket.id,
      name: String(name || 'Player').trim().slice(0, 16) || 'Player',
      skin: shop.ownsSkin(socket.data.token, skin) ? skin : 'cat',
      isBot: false,
      ready: false,
      deck: cleanDeck(socket, deck)
    };

    room.players.set(socket.id, player);
    socket.join(cleanCode);
    socket.data.roomCode = cleanCode;

    const players = getPlayers(cleanCode);
    io.to(cleanCode).emit('players-updated', players);
    io.to(cleanCode).emit('system-message', `${player.name} joined the room.`);
    if (ack) ack({ ok: true, code: cleanCode, roomInstanceId: room.instanceId, players });
    sendRoomInfo(cleanCode);
  });

  socket.on('set-room-skin', (skin) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    // owner only, and only before the match starts
    if (!room || room.game || room.ownerId !== socket.id || !ROOM_SKIN_IDS.includes(skin)) return;
    room.skin = skin;
    sendRoomInfo(code);
  });

  socket.on('set-quota', (value) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.game || room.ownerId !== socket.id || !Number.isInteger(value) || value < 5 || value > 30) return;
    room.quota = value;
    room.players.forEach((p) => { if (!p.isBot) p.ready = false; });
    io.to(code).emit('unready');
    io.to(code).emit('players-updated', getPlayers(code));
    sendRoomInfo(code);
  });

  socket.on('buy-item', ({ uid, item } = {}, cb = () => {}) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    const g = room && room.game;
    const def = Object.hasOwn(ITEMS, item) ? ITEMS[item] : null;
    const unit = g && g.units.get(uid);
    if (!def || !unit || g.over || g.turnOrder[g.turnIndex] !== socket.id
      || unit.ownerId !== socket.id || unit.item || (g.souls[socket.id] || 0) < def.cost) return cb({ ok: false });
    g.souls[socket.id] -= def.cost;
    unit.item = item;
    unit.hp += def.hp;
    unit.maxHp += def.hp;
    io.to(code).emit('game-updated', getGameSnapshot(room));
    cb({ ok: true });
  });

  socket.on('buy-card', (id, cb = () => {}) => {
    const room = rooms.get(socket.data.roomCode);
    const g = room && room.game;
    const def = Object.hasOwn(CARD_DEFS, id) && CARD_DEFS[id];
    if (!g || g.over || !def || !def.souls || g.turnOrder[g.turnIndex] !== socket.id
      || (g.souls[socket.id] || 0) < def.souls || g.hands[socket.id].length >= HAND_MAX) return cb({ ok: false });
    g.souls[socket.id] -= def.souls;
    g.hands[socket.id].push(id);
    socket.emit('your-hand', { hand: g.hands[socket.id], roomCode: room.code, roomInstanceId: room.instanceId, matchId: g.matchId });
    io.to(socket.data.roomCode).emit('game-updated', getGameSnapshot(room));
    cb({ ok: true });
  });

  socket.on('set-boss', ({ boss: on, mods } = {}) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.game || room.ownerId !== socket.id) return;
    room.boss = !!on;
    room.mods = { enchant: !!mods?.enchant, lava: !!mods?.lava };
    room.players.forEach((p) => { if (!p.isBot) p.ready = false; });
    sendRoomInfo(code);
    io.to(code).emit('unready');
    io.to(code).emit('players-updated', getPlayers(code));
  });

  socket.on('add-bot', (cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.players.size >= 4) {
      if (cb) cb({ ok: false, error: 'Room full (max 4)' });
      return;
    }
    const botIndex = Array.from(room.players.values()).filter(p => p.isBot).length + 1;
    const botId = `bot_${Date.now()}_${botIndex}`;
    const bot = {
      id: botId,
      name: `BOT ${botIndex}`,
      skin: botIndex % 2 === 0 ? 'dog' : 'cat',
      isBot: true,
      ready: true,
      deck: Array(12).fill('pig')
    };
    room.players.set(botId, bot);
    const players = getPlayers(code);
    io.to(code).emit('players-updated', players);
    io.to(code).emit('system-message', `${bot.name} joined the room.`);
    if (cb) cb({ ok: true, players });
  });

  socket.on('remove-bot', (botId, cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room) return;
    const target = room.players.get(botId);
    if (target && target.isBot) {
      room.players.delete(botId);
      const players = getPlayers(code);
      io.to(code).emit('players-updated', players);
      io.to(code).emit('system-message', `${target.name} was removed.`);
      if (cb) cb({ ok: true, players });
    }
  });

  socket.on('update-profile', ({ name, skin, deck } = {}) => {
    const code = socket.data.roomCode;
    if (!code || !rooms.has(code)) return;
    const player = rooms.get(code).players.get(socket.id);
    if (!player) return;

    if (typeof name === 'string') {
      const clean = name.trim().slice(0, 16);
      if (clean) player.name = clean;
    }
    if (shop.ownsSkin(socket.data.token, skin)) player.skin = skin;
    if (Array.isArray(deck)) player.deck = cleanDeck(socket, deck);

    io.to(code).emit('players-updated', getPlayers(code));
  });

  socket.on('toggle-ready', (cb) => {
    const code = socket.data.roomCode;
    if (!code || !rooms.has(code)) return;
    const room = rooms.get(code);
    const player = room.players.get(socket.id);
    if (!player) return;

    // ranked = no bots: every human needs the stake, and each needs their own account
    const humans = Array.from(room.players.values()).filter(p => !p.isBot);
    if (!room.boss && !player.ready && humans.length === room.players.size) {
      const tokens = humans.map(p => io.sockets.sockets.get(p.id)?.data.token);
      const error = shop.account(socket.data.token).keys < room.stake && room.stake > 5 ? `YOU NEED ${room.stake} KEYS TO PLAY`
        : tokens.indexOf(socket.data.token) !== tokens.lastIndexOf(socket.data.token) ? 'SAME BROWSER CANNOT PLAY ITSELF FOR KEYS' : null;
      if (error) {
        socket.emit('system-message', error);
        return;
      }
    }

    player.ready = !player.ready;
    const players = getPlayers(code);
    io.to(code).emit('players-updated', players);

    const allReady = players.length >= (room.boss ? 1 : 2) && players.every(p => p.ready);
    if (allReady) {
      io.to(code).emit('system-message', 'EVERYONE IS SUITED UP! STARTING MATCH...');
      startMatch(code);
    } else if (player.ready) {
      io.to(code).emit('system-message', `${player.name} is suited up!`);
    }

    if (cb) cb({ ok: true, ready: player.ready, allReady });
  });

  socket.on('place-card', ({ handIndex, x, y } = {}, cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !room.game) return;
    const g = room.game;

    if (g.over || g.turnOrder[g.turnIndex] !== socket.id) {
      if (cb) cb({ ok: false, error: 'Not your turn' });
      return;
    }

    const hand = g.hands[socket.id];
    if (!hand || handIndex < 0 || handIndex >= hand.length) {
      if (cb) cb({ ok: false, error: 'Invalid card' });
      return;
    }
    const cardId = hand[handIndex];
    const def = CARD_DEFS[cardId.split(':')[0]];
    if (!def) return;

    if (!g.tileSet.has(`${x},${y}`) || getUnitAt(g, x, y) || g.lava.has(`${x},${y}`) || g.books.some(b => b.x === x && b.y === y)) {
      if (cb) cb({ ok: false, error: 'That tile is blocked' });
      return;
    }
    if ((g.emeralds[socket.id] || 0) < def.cost) {
      if (cb) cb({ ok: false, error: 'Not enough emeralds' });
      return;
    }

    g.emeralds[socket.id] -= def.cost;
    hand.splice(handIndex, 1);
    makeUnit(g, socket.id, cardId, x, y);

    io.to(code).emit('game-updated', getGameSnapshot(room));
    socket.emit('your-hand', { hand: hand, roomCode: code, roomInstanceId: room.instanceId, matchId: g.matchId });
    if (cb) cb({ ok: true });
  });

  socket.on('move-or-attack', ({ uid, tx, ty } = {}, cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !room.game) return;
    const g = room.game;

    if (g.over || g.turnOrder[g.turnIndex] !== socket.id) {
      if (cb) cb({ ok: false, error: 'Not your turn' });
      return;
    }

    const unit = g.units.get(uid);
    if (!unit || unit.ownerId !== socket.id) {
      if (cb) cb({ ok: false, error: 'Not your card' });
      return;
    }
    if (!g.tileSet.has(`${tx},${ty}`)) {
      if (cb) cb({ ok: false, error: 'Invalid tile' });
      return;
    }

    const def = CARD_DEFS[unit.cardId];
    const target = getUnitAt(g, tx, ty);

    if (unit.actedThisTurn) {
      if (cb) cb({ ok: false, error: 'Card already acted this turn' });
      return;
    }

    if (target) {
      if (boss.side(g, target.ownerId) === boss.side(g, socket.id)) {
        if (cb) cb({ ok: false, error: 'Cannot attack your own side' });
        return;
      }
      if (!unit.attack || !canReach(g, def.ap, unit, tx, ty)) {
        if (cb) cb({ ok: false, error: 'Out of attack range' });
        return;
      }
      resolveAttack(code, g, unit, target);
      unit.actedThisTurn = true;
    } else {
      if (g.lava.has(`${tx},${ty}`) || !canReach(g, def.mp, unit, tx, ty)) {
        if (cb) cb({ ok: false, error: 'Out of movement range' });
        return;
      }
      unit.x = tx;
      unit.y = ty;
      unit.actedThisTurn = true;
      boss.pickUp(g, unit);
    }

    io.to(code).emit('game-updated', getGameSnapshot(room));
    if (cb) cb({ ok: true });
  });

  socket.on('done-turn', (cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !room.game) return;
    const g = room.game;
    if (g.over || g.turnOrder[g.turnIndex] !== socket.id) {
      if (cb) cb({ ok: false, error: 'Not your turn' });
      return;
    }
    finishTurn(code, socket.id);
    if (cb) cb({ ok: true });
  });

  socket.on('chat-message', (msg = {}) => {
    const code = socket.data.roomCode;
    if (!code || !rooms.has(code)) return;
    const player = rooms.get(code).players.get(socket.id);
    if (!player) return;

    const type = ['text', 'gif', 'image'].includes(msg.type) ? msg.type : 'text';
    const content = typeof msg.content === 'string' ? msg.content : '';
    if (!content) return;

    io.to(code).emit('chat-message', {
      senderId: socket.id,
      name: player.name,
      skin: player.skin,
      type,
      content: type === 'text' ? content.slice(0, 240) : content,
      timestamp: Date.now()
    });
  });

  socket.on('leave-room', () => {
    leaveCurrentRoom(socket);
  });

  socket.on('disconnect', () => {
    leaveCurrentRoom(socket);
  });
});

const PORT = process.env.PORT || 3000;
shop.load().then(() => {
  server.listen(PORT, () => {
    console.log(`BLOCKBOARD server listening on port ${PORT}`);
  });
}).catch(e => {
  console.error('Could not load accounts:', e.message);
  process.exit(1);
});
