const express = require('express');
const http = require('http');
const path = require('path');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  maxHttpBufferSize: 5e6 // ~5MB max for base64 image uploads in chat
});

// Serve everything inside /public (index.html, style.css, js/*)
app.use(express.static(path.join(__dirname, 'public')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// In-memory room registry: code -> Map<socketId, { id, name, skin }>
const rooms = new Map();
const CODE_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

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
  return room ? Array.from(room.values()) : [];
}

function leaveCurrentRoom(socket) {
  const code = socket.data.roomCode;
  if (!code || !rooms.has(code)) return;

  const room = rooms.get(code);
  const player = room.get(socket.id);
  room.delete(socket.id);
  socket.leave(code);
  socket.data.roomCode = null;

  if (room.size === 0) {
    rooms.delete(code);
  } else {
    io.to(code).emit('players-updated', getPlayers(code));
    if (player) {
      io.to(code).emit('system-message', `${player.name} left the room.`);
    }
  }
}

io.on('connection', (socket) => {
  socket.on('create-room', ({ name, skin } = {}, ack) => {
    leaveCurrentRoom(socket);
    const code = generateRoomCode();
    const player = {
      id: socket.id,
      name: String(name || 'Player').trim().slice(0, 16) || 'Player',
      skin: skin === 'dog' ? 'dog' : 'cat'
    };

    rooms.set(code, new Map([[socket.id, player]]));
    socket.join(code);
    socket.data.roomCode = code;

    const players = getPlayers(code);
    if (ack) ack({ ok: true, code, players });
  });

  socket.on('join-room', ({ code, name, skin } = {}, ack) => {
    const cleanCode = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (cleanCode.length !== 4 || !rooms.has(cleanCode)) {
      if (ack) ack({ ok: false, error: 'ROOM NOT FOUND' });
      return;
    }

    leaveCurrentRoom(socket);
    const player = {
      id: socket.id,
      name: String(name || 'Player').trim().slice(0, 16) || 'Player',
      skin: skin === 'dog' ? 'dog' : 'cat'
    };

    rooms.get(cleanCode).set(socket.id, player);
    socket.join(cleanCode);
    socket.data.roomCode = cleanCode;

    const players = getPlayers(cleanCode);
    io.to(cleanCode).emit('players-updated', players);
    io.to(cleanCode).emit('system-message', `${player.name} joined the room.`);
    if (ack) ack({ ok: true, code: cleanCode, players });
  });

  socket.on('update-profile', ({ name, skin } = {}) => {
    const code = socket.data.roomCode;
    if (!code || !rooms.has(code)) return;
    const player = rooms.get(code).get(socket.id);
    if (!player) return;

    if (typeof name === 'string') {
      const clean = name.trim().slice(0, 16);
      if (clean) player.name = clean;
    }
    if (skin === 'cat' || skin === 'dog') player.skin = skin;

    io.to(code).emit('players-updated', getPlayers(code));
  });

  socket.on('chat-message', (msg = {}) => {
    const code = socket.data.roomCode;
    if (!code || !rooms.has(code)) return;
    const player = rooms.get(code).get(socket.id);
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
