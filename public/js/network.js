// =========================================================================
// SOCKET.IO MULTIPLAYER CLIENT HOOKUP
// =========================================================================
const Network = (() => {
  const socket = io();

  function createRoom(profile, cb) {
    socket.emit('create-room', profile, cb);
  }

  function joinRoom(code, profile, cb) {
    socket.emit('join-room', { code, name: profile.name, skin: profile.skin }, cb);
  }

  function updateProfile(profile) {
    socket.emit('update-profile', profile);
  }

  function sendChat(type, content) {
    socket.emit('chat-message', { type, content });
  }

  function leaveRoom() {
    socket.emit('leave-room');
  }

  function onPlayersUpdated(cb) {
    socket.on('players-updated', cb);
  }

  function onChatMessage(cb) {
    socket.on('chat-message', cb);
  }

  function onSystemMessage(cb) {
    socket.on('system-message', cb);
  }

  return {
    createRoom,
    joinRoom,
    updateProfile,
    sendChat,
    leaveRoom,
    onPlayersUpdated,
    onChatMessage,
    onSystemMessage
  };
})();
