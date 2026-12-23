const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 5e6 // ~5MB max for base64 image uploads in chat
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const rooms = new Map();
const CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const PLAYER_COLORS = ['#3b82f6', '#ef4444', '#22c55e', '#eab308']; // Blue, Red, Green, Yellow

// Server-side card definitions (matches public/js/sprites.js)
const CARD_DEFS = {
  pig: {
    id: 'pig',
    name: 'PIG',
    cost: 1,
    attack: 1,
    health: 1,
    moveRange: 1,   // 1x1 crosshair (orthogonal 1 tile)
    attackRange: 1  // 1x1 crosshair (orthogonal 1 tile)
  }
};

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

// Build valid tile coordinates for 2, 3, or 4 players
// Each player gets at least an 8x8 area in front of them:
// - 2 players: vertical rectangle (8 wide x 16 tall)
// - 3 players: T-shape (top 16x8 + bottom-center 8x8)
// - 4 players: + cross (center 8x8 + 4 arms of 8x8 = 24x24 bounding box)
function buildBoardLayout(playerCount) {
  const tiles = new Set();
  const addRect = (x0, y0, w, h) => {
    for (let y = y0; y < y0 + h; y++) {
      for (let x = x0; x < x0 + w; x++) {
        tiles.add(`${x},${y}`);
      }
    }
  };

  if (playerCount <= 2) {
    // 2 players: 8x16 rectangle (Blue bottom, Red top)
    addRect(0, 0, 8, 16);
    return {
      width: 8,
      height: 16,
      tiles: Array.from(tiles),
      seats: [
        { side: 'bottom', x: 3.5, y: 16 },
        { side: 'top', x: 3.5, y: -1 }
      ]
    };
  } else if (playerCount === 3) {
    // 3 players: T-shape (Blue bottom, Red left, Green right)
    addRect(0, 0, 16, 8);   // Top bar (left + right arms)
    addRect(4, 8, 8, 8);    // Bottom center stem
    return {
      width: 16,
      height: 16,
      tiles: Array.from(tiles),
      seats: [
        { side: 'bottom', x: 7.5, y: 16 },
        { side: 'left', x: -1, y: 3.5 },
        { side: 'right', x: 16, y: 3.5 }
      ]
    };
  } else {
    // 4 players: Plus (+) cross shape (Blue bottom, Red left, Green right, Yellow top)
    addRect(8, 0, 8, 24);   // Vertical bar
    addRect(0, 8, 24, 8);   // Horizontal bar
    return {
      width: 24,
      height: 24,
      tiles: Array.from(tiles),
      seats: [
        { side: 'bottom', x: 11.5, y: 24 },
        { side: 'left', x: -1, y: 11.5 },
        { side: 'right', x: 24, y: 11.5 },
        { side: 'top', x: 11.5, y: -1 }
      ]
    };
  }
}

function getGameSnapshot(room) {
  const g = room.game;
  if (!g) return null;
  return {
    layout: g.layout,
    players: g.turnOrder.map((id, idx) => {
      const p = room.players.get(id);
      return {
        id,
        name: p ? p.name : 'Player',
        skin: p ? p.skin : 'cat',
        color: PLAYER_COLORS[idx % PLAYER_COLORS.length],
        emeralds: g.emeralds[id] ?? 1,
        handCount: (g.hands[id] || []).length,
        seat: g.layout.seats[idx] || { side: 'bottom', x: 0, y: 0 }
      };
    }),
    turnIndex: g.turnIndex,
    currentTurnId: g.turnOrder[g.turnIndex],
    units: Array.from(g.units.values())
  };
}

function sendPrivateHands(room) {
  const g = room.game;
  if (!g) return;
  g.turnOrder.forEach((id) => {
    io.to(id).emit('your-hand', g.hands[id] || []);
  });
}

function startMatch(code) {
  const room = rooms.get(code);
  if (!room) return;
  const turnOrder = Array.from(room.players.keys()).slice(0, 4);
  const layout = buildBoardLayout(turnOrder.length);

  const emeralds = {};
  const hands = {};
  turnOrder.forEach((id) => {
    emeralds[id] = 1; // Starts at 1 emerald; rises +1 each time you make a move
    // Starting hand of 5 Pigs (or from player's saved deck if sent)
    const p = room.players.get(id);
    const deck = (p && Array.isArray(p.deck) && p.deck.length > 0) ? p.deck : Array(40).fill('pig');
    hands[id] = deck.slice(0, 8).map((cardId) => CARD_DEFS[cardId] ? cardId : 'pig');
  });

  room.game = {
    layout,
    tileSet: new Set(layout.tiles),
    turnOrder,
    turnIndex: 0,
    emeralds,
    hands,
    units: new Map(), // unitId -> { uid, cardId, ownerId, color, x, y, hp, maxHp, attack }
    nextUid: 1
  };

  io.to(code).emit('match-started', getGameSnapshot(room));
  sendPrivateHands(room);
}

function isOrthogonalStep(x1, y1, x2, y2, range) {
  const dx = Math.abs(x1 - x2);
  const dy = Math.abs(y1 - y2);
  return (dx === 0 && dy > 0 && dy <= range) || (dy === 0 && dx > 0 && dx <= range);
}

function getUnitAt(g, x, y) {
  for (const u of g.units.values()) {
    if (u.x === x && u.y === y) return u;
  }
  return null;
}

function leaveCurrentRoom(socket) {
  const code = socket.data.roomCode;
  if (!code || !rooms.has(code)) return;

  const room = rooms.get(code);
  const player = room.players.get(socket.id);
  room.players.delete(socket.id);
  socket.leave(code);
  socket.data.roomCode = null;

  if (room.players.size === 0) {
    rooms.delete(code);
  } else {
    io.to(code).emit('players-updated', getPlayers(code));
    if (player) {
      io.to(code).emit('system-message', `${player.name} left the room.`);
    }
  }
}

io.on('connection', (socket) => {
  socket.on('create-room', ({ name, skin, deck } = {}, ack) => {
    leaveCurrentRoom(socket);
    const code = generateRoomCode();
    const player = {
      id: socket.id,
      name: String(name || 'Player').trim().slice(0, 16) || 'Player',
      skin: skin === 'dog' ? 'dog' : 'cat',
      ready: false,
      deck: Array.isArray(deck) ? deck.slice(0, 40) : ['pig']
    };

    rooms.set(code, {
      players: new Map([[socket.id, player]]),
      game: null
    });
    socket.join(code);
    socket.data.roomCode = code;

    if (ack) ack({ ok: true, code, players: getPlayers(code) });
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
      skin: skin === 'dog' ? 'dog' : 'cat',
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
    if (skin === 'cat' || skin === 'dog') player.skin = skin;
    if (Array.isArray(deck)) player.deck = deck.slice(0, 40);

    io.to(code).emit('players-updated', getPlayers(code));
  });

  socket.on('toggle-ready', (cb) => {
    const code = socket.data.roomCode;
    if (!code || !rooms.has(code)) return;
    const room = rooms.get(code);
    const player = room.players.get(socket.id);
    if (!player) return;

    player.ready = !player.ready;
    const players = getPlayers(code);
    io.to(code).emit('players-updated', players);

    const allReady = players.length >= 1 && players.every(p => p.ready);
    if (allReady) {
      io.to(code).emit('system-message', 'EVERYONE IS SUITED UP! STARTING MATCH...');
      startMatch(code);
    } else if (player.ready) {
      io.to(code).emit('system-message', `${player.name} is suited up!`);
    }

    if (cb) cb({ ok: true, ready: player.ready, allReady });
  });

  // Place a card from your hand onto ANY empty board tile (costs emeralds)
  socket.on('place-card', ({ handIndex, x, y } = {}, cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !room.game) return;
    const g = room.game;

    const hand = g.hands[socket.id];
    if (!hand || handIndex < 0 || handIndex >= hand.length) {
      if (cb) cb({ ok: false, error: 'Invalid card' });
      return;
    }
    const cardId = hand[handIndex];
    const def = CARD_DEFS[cardId];
    if (!def) return;

    if (!g.tileSet.has(`${x},${y}`) || getUnitAt(g, x, y)) {
      if (cb) cb({ ok: false, error: 'Tile occupied or invalid' });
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
      attack: def.attack
    });

    io.to(code).emit('game-updated', getGameSnapshot(room));
    socket.emit('your-hand', hand);
    if (cb) cb({ ok: true });
  });

  // Make a move: move a unit OR attack an enemy unit within its crosshair pattern.
  // Making a move grants +1 emerald (PvZ Heroes style).
  socket.on('move-or-attack', ({ uid, tx, ty } = {}, cb) => {
    const code = socket.data.roomCode;
    const room = rooms.get(code);
    if (!room || !room.game) return;
    const g = room.game;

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

    if (target) {
      if (target.ownerId === socket.id) {
        if (cb) cb({ ok: false, error: 'Cannot attack your own card' });
        return;
      }
      if (!isOrthogonalStep(unit.x, unit.y, tx, ty, def.attackRange)) {
        if (cb) cb({ ok: false, error: 'Out of attack range' });
        return;
      }
      // Beat target if attack >= health, otherwise deal damage
      if (unit.attack >= target.hp) {
        g.units.delete(target.uid);
        unit.x = tx;
        unit.y = ty;
      } else {
        target.hp -= unit.attack;
      }
      g.emeralds[socket.id] = (g.emeralds[socket.id] || 0) + 1;
    } else {
      if (!isOrthogonalStep(unit.x, unit.y, tx, ty, def.moveRange)) {
        if (cb) cb({ ok: false, error: 'Out of movement range' });
        return;
      }
      unit.x = tx;
      unit.y = ty;
      g.emeralds[socket.id] = (g.emeralds[socket.id] || 0) + 1;
    }

    // Advance turn
    g.turnIndex = (g.turnIndex + 1) % g.turnOrder.length;
    io.to(code).emit('game-updated', getGameSnapshot(room));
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
