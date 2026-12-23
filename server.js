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
// soul shop items: cost in souls and the effect on the card
const ITEMS = { amethyst_amulet: { cost: 1, hp: 1 } };
const rooms = new Map();
const ROOM_SKIN_IDS = ['garden', 'desert', 'snowy', 'nether'];

// Tells everyone in the room which skin is picked and who owns the room
function sendRoomInfo(code) {
  const room = rooms.get(code);
  if (room) io.to(code).emit('room-info', { ownerId: room.ownerId, skin: room.skin, stake: room.stake, quota: room.quota });
}
const CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const PLAYER_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#eab308'];

const CARD_DEFS = {
  pig: {
    id: 'pig',
    name: 'PIG',
    cost: 1,
    attack: 1,
    health: 1,
    moveRange: 1,
    attackRange: 1
  },
  cow: {
    id: 'cow',
    name: 'COW',
    cost: 1,
    attack: 2,
    health: 2,
    moveRange: 1,
    attackRange: 1,
    missChance: 0.5
  }
};

// Returns true if the target died. Emits the effect before the board update.
function resolveAttack(code, g, attacker, target) {
  const missed = Math.random() < (CARD_DEFS[attacker.cardId].missChance || 0);
  const dead = !missed && target.hp - attacker.attack <= 0;
  const fx = rooms.get(code).players.get(attacker.ownerId)?.skin;
  io.to(code).emit('combat', { type: missed ? 'miss' : dead ? 'death' : 'hit', uid: target.uid, x: target.x, y: target.y, fx });
  if (dead) {
    g.units.delete(target.uid);
    attacker.x = target.x;
    attacker.y = target.y;
    g.souls[attacker.ownerId] = (g.souls[attacker.ownerId] || 0) + 1;
    if (g.souls[attacker.ownerId] >= g.quota) endMatch(code, attacker.ownerId);
  } else if (!missed) {
    target.hp -= attacker.attack;
  }
  return dead;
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

const TURN_DURATION_SEC = 45;
const roomTimers = new Map();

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
    io.to(code).emit('turn-timer', { timeLeft: left, turnNumber: game.turnNumber });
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
    layout: g.layout,
    roomSkin: room.skin,
    soulQuota: g.quota,
    turnNumber: g.turnNumber,
    timeLeft: g.timeLeft ?? TURN_DURATION_SEC,
    players: g.turnOrder.map((id, idx) => {
      const p = room.players.get(id);
      return {
        id,
        name: p ? p.name : 'Player',
        skin: p ? p.skin : 'cat',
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
      io.to(id).emit('your-hand', g.hands[id] || []);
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
  g.turnOrder.forEach(id => shop.settle(io, id, id === winnerId, g.stake));
  const winnerName = room.players.get(winnerId)?.name || 'PLAYER';
  // wait for the takedown animation before closing the board
  setTimeout(() => {
    room.game = null;
    room.players.forEach((p) => { if (!p.isBot) p.ready = false; });
    io.to(code).emit('match-over', { winnerId, winnerName, stake: g.stake });
    io.to(code).emit('players-updated', getPlayers(code));
  }, 1000);
}

function finishTurn(code, actorId) {
  const room = rooms.get(code);
  if (!room || !room.game) return;
  const g = room.game;
  const currentId = g.turnOrder[g.turnIndex];
  if (g.over || (actorId && currentId !== actorId)) return;

  // Draw 1 card if deck/hand allows
  const p = room.players.get(currentId);
  const deck = (p && Array.isArray(p.deck) && p.deck.length > 0) ? p.deck : ['pig'];
  if ((g.hands[currentId] || []).length < 8) {
    const drawId = deck[g.turnNumber % deck.length] || 'pig';
    g.hands[currentId].push(CARD_DEFS[drawId] ? drawId : 'pig');
  }

  // Advance turn & reset per-turn unit flags
  g.turnIndex = (g.turnIndex + 1) % g.turnOrder.length;
  g.turnNumber += 1;

  // PvZ Heroes style: the next player's emeralds refill to the round number (max 10)
  const round = Math.ceil(g.turnNumber / g.turnOrder.length);
  g.emeralds[g.turnOrder[g.turnIndex]] = Math.min(10, round);
  g.units.forEach((u) => {
    u.actedThisTurn = false;
  });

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
  const enemies = Array.from(g.units.values()).filter(u => u.ownerId !== botId);

  // 1. Moderately smart attack: prioritize killable enemies in range, else any enemy in range
  for (const u of botUnits) {
    if (u.actedThisTurn) continue;
    const def = CARD_DEFS[u.cardId];
    const targets = enemies.filter(e => isOrthogonalStep(u.x, u.y, e.x, e.y, def.attackRange));
    if (targets.length > 0) {
      targets.sort((a, b) => (a.hp <= u.attack ? -1 : 1) - (b.hp <= u.attack ? -1 : 1));
      const target = targets[0];
      resolveAttack(code, g, u, target);
      u.actedThisTurn = true;
      io.to(code).emit('game-updated', getGameSnapshot(room));
      setTimeout(() => runBotStep(code, botId), 450);
      return;
    }
  }

  // 2. Moderately smart movement: step closer to nearest enemy if possible
  for (const u of botUnits) {
    if (u.actedThisTurn) continue;
    const def = CARD_DEFS[u.cardId];
    const dirs = [
      [1, 0], [-1, 0], [0, 1], [0, -1]
    ];
    let bestTile = null;
    let bestDist = Infinity;

    for (const [dx, dy] of dirs) {
      const nx = u.x + dx;
      const ny = u.y + dy;
      if (!g.tileSet.has(`${nx},${ny}`) || getUnitAt(g, nx, ny)) continue;
      const minEnemyDist = enemies.length > 0
        ? Math.min(...enemies.map(e => Math.abs(e.x - nx) + Math.abs(e.y - ny)))
        : 0;
      if (minEnemyDist < bestDist) {
        bestDist = minEnemyDist;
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
    const def = CARD_DEFS[hand[i]];
    if (!def || (g.emeralds[botId] || 0) < def.cost) continue;

    let bestSpot = null;
    let bestScore = Infinity;
    for (const key of g.tileSet) {
      const [tx, ty] = key.split(',').map(Number);
      if (getUnitAt(g, tx, ty)) continue;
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
      const colorIdx = g.turnOrder.indexOf(botId);
      const uid = `u_${g.nextUid++}`;
      g.units.set(uid, {
        uid,
        cardId: def.id,
        ownerId: botId,
        color: PLAYER_COLORS[colorIdx >= 0 ? colorIdx % 4 : 0],
        x: bestSpot.x,
        y: bestSpot.y,
        hp: def.health,
        maxHp: def.health,
        attack: def.attack,
        actedThisTurn: false
      });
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
  if (player && player.isBot) {
    setTimeout(() => runBotStep(code, currentId), 650);
  }
}

function startMatch(code) {
  const room = rooms.get(code);
  if (!room) return;
  const turnOrder = Array.from(room.players.keys()).slice(0, 4);
  const layout = buildBoardLayout(turnOrder.length);

  const emeralds = {};
  const hands = {};
  turnOrder.forEach((id) => {
    emeralds[id] = 1;
    const p = room.players.get(id);
    const deck = (p && Array.isArray(p.deck) && p.deck.length > 0) ? p.deck : Array(8).fill('pig');
    hands[id] = deck.slice(0, 5).map((cardId) => CARD_DEFS[cardId] ? cardId : 'pig');
  });

  const ranked = turnOrder.every(id => !room.players.get(id).isBot);
  room.game = {
    stake: ranked ? room.stake : 0,
    souls: {},
    quota: room.quota,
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
  if (g && !g.over && g.turnOrder.includes(socket.id)) {
    shop.settle(io, socket.id, false, g.stake);
    const wasTurn = g.turnOrder[g.turnIndex] === socket.id;
    const currentId = g.turnOrder[g.turnIndex];
    g.turnOrder = g.turnOrder.filter(id => id !== socket.id);
    g.units.forEach((u) => { if (u.ownerId === socket.id) g.units.delete(u.uid); });
    g.turnIndex = wasTurn ? g.turnIndex % g.turnOrder.length : g.turnOrder.indexOf(currentId);
    if (g.turnOrder.length === 1) endMatch(code, g.turnOrder[0]);
    else if (g.turnOrder.length) {
      if (wasTurn) { startTurnTimer(code); scheduleBotTurnIfNeeded(code); }
      io.to(code).emit('game-updated', getGameSnapshot(room));
    }
  }
  room.players.delete(socket.id);
  socket.leave(code);
  socket.data.roomCode = null;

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
      io.to(code).emit('system-message', `${player.name} left the room.`);
    }
  }
}

io.on('connection', (socket) => {
  shop.attach(socket);

  socket.on('set-stake', (value) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || room.game || room.ownerId !== socket.id || !Number.isInteger(value) || value < 0 || value > 50) return;
    room.stake = value;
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
      deck: Array.isArray(deck) ? deck.slice(0, 40) : ['pig']
    };

    rooms.set(code, {
      players: new Map([[socket.id, player]]),
      ownerId: socket.id,
      skin: 'garden',
      stake: 5,
      quota: 10,
      game: null
    });
    socket.join(code);
    socket.data.roomCode = code;

    if (ack) ack({ ok: true, code, players: getPlayers(code) });
    sendRoomInfo(code);
  });

  socket.on('join-room', ({ code, name, skin, deck } = {}, ack) => {
    const cleanCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (cleanCode.length !== 4 || !rooms.has(cleanCode)) {
      if (ack) ack({ ok: false, error: 'ROOM NOT FOUND' });
      return;
    }
    const room = rooms.get(cleanCode);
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
      deck: Array.isArray(deck) ? deck.slice(0, 40) : ['pig']
    };

    room.players.set(socket.id, player);
    socket.join(cleanCode);
    socket.data.roomCode = cleanCode;

    const players = getPlayers(cleanCode);
    io.to(cleanCode).emit('players-updated', players);
    io.to(cleanCode).emit('system-message', `${player.name} joined the room.`);
    if (ack) ack({ ok: true, code: cleanCode, players });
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
    if (Array.isArray(deck)) player.deck = deck.slice(0, 40);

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
    if (!player.ready && humans.length === room.players.size) {
      const tokens = humans.map(p => io.sockets.sockets.get(p.id)?.data.token);
      const error = shop.account(socket.data.token).keys < room.stake ? `YOU NEED ${room.stake} KEYS TO PLAY`
        : tokens.indexOf(socket.data.token) !== tokens.lastIndexOf(socket.data.token) ? 'SAME BROWSER CANNOT PLAY ITSELF FOR KEYS' : null;
      if (error) {
        socket.emit('system-message', error);
        return;
      }
    }

    player.ready = !player.ready;
    const players = getPlayers(code);
    io.to(code).emit('players-updated', players);

    const allReady = players.length >= 2 && players.every(p => p.ready);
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
    const def = CARD_DEFS[cardId];
    if (!def) return;

    if (!g.tileSet.has(`${x},${y}`) || getUnitAt(g, x, y)) {
      if (cb) cb({ ok: false, error: 'Tile occupied' });
      return;
    }
    if ((g.emeralds[socket.id] || 0) < def.cost) {
      if (cb) cb({ ok: false, error: 'Not enough emeralds' });
      return;
    }

    g.emeralds[socket.id] -= def.cost;
    hand.splice(handIndex, 1);
    const colorIdx = g.turnOrder.indexOf(socket.id);
    const uid = `u_${g.nextUid++}`;
    g.units.set(uid, {
      uid,
      cardId,
      ownerId: socket.id,
      color: PLAYER_COLORS[colorIdx >= 0 ? colorIdx % 4 : 0],
      x,
      y,
      hp: def.health,
      maxHp: def.health,
      attack: def.attack,
      actedThisTurn: false
    });

    io.to(code).emit('game-updated', getGameSnapshot(room));
    socket.emit('your-hand', hand);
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
      if (target.ownerId === socket.id) {
        if (cb) cb({ ok: false, error: 'Cannot attack own card' });
        return;
      }
      if (!isOrthogonalStep(unit.x, unit.y, tx, ty, def.attackRange)) {
        if (cb) cb({ ok: false, error: 'Out of attack range' });
        return;
      }
      resolveAttack(code, g, unit, target);
      unit.actedThisTurn = true;
    } else {
      if (!isOrthogonalStep(unit.x, unit.y, tx, ty, def.moveRange)) {
        if (cb) cb({ ok: false, error: 'Out of movement range' });
        return;
      }
      unit.x = tx;
      unit.y = ty;
      unit.actedThisTurn = true;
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
server.listen(PORT, () => {
  console.log(`BLOCKBOARD server listening on port ${PORT}`);
});
