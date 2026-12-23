// =========================================================================
// SOCKET.IO MULTIPLAYER CLIENT HOOKUP
// =========================================================================
const Network = (() => {
  let token = localStorage.getItem('bb_token');
  if (!token) {
    token = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
    localStorage.setItem('bb_token', token);
  }
  const socket = io({ auth: { token } });
  const send = (event, ...args) => socket.emit(event, ...args);
  const on = (event, cb) => socket.on(event, cb);

  function getId() { return socket.id; }
  function createRoom(profile, deck, cb) { socket.emit('create-room', { ...profile, deck }, cb); }
  function joinRoom(code, profile, deck, cb) { socket.emit('join-room', { code, name: profile.name, skin: profile.skin, deck }, cb); }
  function addBot(cb) { socket.emit('add-bot', cb); }
  function removeBot(botId, cb) { socket.emit('remove-bot', botId, cb); }
  function updateProfile(profile, deck) { socket.emit('update-profile', { ...profile, deck }); }
  function toggleReady(cb) { socket.emit('toggle-ready', cb); }
  function placeCard(handIndex, x, y, cb) { socket.emit('place-card', { handIndex, x, y }, cb); }
  function moveOrAttack(uid, tx, ty, cb) { socket.emit('move-or-attack', { uid, tx, ty }, cb); }
  function doneTurn(cb) { socket.emit('done-turn', cb); }
  function sendChat(type, content) { socket.emit('chat-message', { type, content }); }
  function leaveRoom() { socket.emit('leave-room'); }

  function onPlayersUpdated(cb) { socket.on('players-updated', cb); }
  function onChatMessage(cb) { socket.on('chat-message', cb); }
  function onSystemMessage(cb) { socket.on('system-message', cb); }
  function onMatchStarted(cb) { socket.on('match-started', cb); }
  function onGameUpdated(cb) { socket.on('game-updated', cb); }
  function onYourHand(cb) { socket.on('your-hand', cb); }
  function setRoomSkin(skin) { socket.emit('set-room-skin', skin); }
  function onRoomInfo(cb) { socket.on('room-info', cb); }
  function onCombat(cb) { socket.on('combat', cb); }
  function onTurnTimer(cb) { socket.on('turn-timer', cb); }

  return {
    send, on, getId, createRoom, joinRoom, addBot, removeBot, updateProfile, toggleReady,
    placeCard, moveOrAttack, doneTurn, sendChat, leaveRoom,
    onPlayersUpdated, onChatMessage, onSystemMessage,
    onMatchStarted, onGameUpdated, onYourHand, onTurnTimer, onCombat, setRoomSkin, onRoomInfo
  };
})();
