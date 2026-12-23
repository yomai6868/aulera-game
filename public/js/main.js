// =========================================================================
// BLOCKBOARD UI & STATE WIRING
// =========================================================================
const EMOJIS = ['😀','😂','😍','😎','🤔','😭','🔥','✨','👍','🎮','🐱','🐶','💜','⭐'];

const profile = {
  name: localStorage.getItem('bb_name') || 'PLAYER',
  skin: localStorage.getItem('bb_skin') === 'dog' ? 'dog' : 'cat'
};

let currentRoomCode = null;

function syncProfileUI() {
  document.getElementById('menu-profile-icon').src = SKINS[profile.skin];
  document.getElementById('room-skin-preview').src = SKINS[profile.skin];
  document.getElementById('room-player-name').textContent = profile.name;
  document.getElementById('profile-name-input').value = profile.name;

  document.querySelectorAll('.skin-btn').forEach(btn => {
    btn.classList.toggle('selected', btn.dataset.skin === profile.skin);
  });
}

function saveProfile(name, skin) {
  const cleanName = (name || '').trim().slice(0, 16) || 'PLAYER';
  profile.name = cleanName;
  profile.skin = skin === 'dog' ? 'dog' : 'cat';
  localStorage.setItem('bb_name', profile.name);
  localStorage.setItem('bb_skin', profile.skin);
  syncProfileUI();
  Network.updateProfile(profile);
}

function renderPlayers(players) {
  document.getElementById('player-count').textContent = players.length;
  const list = document.getElementById('players-list');
  list.innerHTML = '';
  players.forEach(p => {
    const chip = document.createElement('div');
    chip.className = 'player-chip';
    const img = document.createElement('img');
    img.src = SKINS[p.skin] || SKINS.cat;
    const span = document.createElement('span');
    span.textContent = p.name;
    chip.append(img, span);
    list.appendChild(chip);
  });
}

function appendChatMessage(msg) {
  const box = document.getElementById('chat-messages');
  const row = document.createElement('div');
  row.className = 'chat-msg';

  const avatar = document.createElement('img');
  avatar.className = 'avatar';
  avatar.src = SKINS[msg.skin] || SKINS.cat;

  const body = document.createElement('div');
  const nameSpan = document.createElement('span');
  nameSpan.className = 'msg-name';
  nameSpan.textContent = msg.name + ':';
  body.appendChild(nameSpan);

  if (msg.type === 'text') {
    body.appendChild(document.createTextNode(msg.content));
  } else {
    const media = document.createElement('img');
    media.className = 'chat-media';
    media.src = msg.content;
    body.appendChild(media);
  }

  row.append(avatar, body);
  box.appendChild(row);
  box.scrollTop = box.scrollHeight;
}

function appendSystemMessage(text) {
  const box = document.getElementById('chat-messages');
  const row = document.createElement('div');
  row.className = 'system-msg';
  row.textContent = `* ${text}`;
  box.appendChild(row);
  box.scrollTop = box.scrollHeight;
}

function renderGifs(query = '') {
  const grid = document.getElementById('gif-results');
  grid.innerHTML = '';
  const q = query.trim().toLowerCase();
  GIF_CATALOG.filter(g => !q || g.tag.includes(q) || g.label.toLowerCase().includes(q)).forEach(g => {
    const img = document.createElement('img');
    img.className = 'gif-item';
    img.src = g.url;
    img.title = g.label;
    img.addEventListener('click', () => {
      AudioEngine.playClick();
      Network.sendChat('gif', g.url);
      document.getElementById('gif-tray').classList.add('hidden');
    });
    grid.appendChild(img);
  });
}

// Start chill 8-bit music on first interaction
window.addEventListener('pointerdown', () => AudioEngine.startMusic(), { once: true });
window.addEventListener('keydown', () => AudioEngine.startMusic(), { once: true });

// Populate skin thumbnails & emoji tray
document.querySelectorAll('[data-skin-img]').forEach(img => {
  img.src = SKINS[img.dataset.skinImg];
});

const emojiTray = document.getElementById('emoji-tray');
EMOJIS.forEach(e => {
  const b = document.createElement('button');
  b.className = 'emoji-btn';
  b.textContent = e;
  b.addEventListener('click', () => {
    AudioEngine.playType();
    const inp = document.getElementById('chat-input');
    inp.value += e;
    inp.focus();
  });
  emojiTray.appendChild(b);
});

syncProfileUI();
renderGifs();

// Live server events
Network.onPlayersUpdated(renderPlayers);
Network.onChatMessage(appendChatMessage);
Network.onSystemMessage(appendSystemMessage);

// Sound toggle
document.getElementById('btn-sound').addEventListener('click', (e) => {
  const on = AudioEngine.toggle();
  e.currentTarget.textContent = `SOUND: ${on ? 'ON' : 'OFF'}`;
});

// Main menu -> CREATE ROOM
document.getElementById('btn-create-room').addEventListener('click', () => {
  AudioEngine.playClick();
  Network.createRoom(profile, (res) => {
    if (!res || !res.ok) return;
    currentRoomCode = res.code;
    document.getElementById('room-code-text').textContent = res.code;
    document.getElementById('chat-messages').innerHTML = '';
    renderPlayers(res.players);
    appendSystemMessage(`Room ${res.code} created. Share the code!`);
    transitionToScreen('room-screen');
  });
});

// Main menu -> JOIN ROOM
document.getElementById('btn-join-room').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('room-code-input').value = '';
  document.getElementById('join-error').textContent = '';
  document.getElementById('btn-join-confirm').disabled = true;
  transitionToScreen('join-screen');
});

// Join room code input (A-Z and 0-9)
const codeInput = document.getElementById('room-code-input');
const joinConfirm = document.getElementById('btn-join-confirm');
codeInput.addEventListener('input', () => {
  const prevLen = codeInput.value.length;
  codeInput.value = codeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  const ready = codeInput.value.length === 4;
  if (ready && prevLen < 4) AudioEngine.playChime();
  else AudioEngine.playType();
  joinConfirm.disabled = !ready;
  document.getElementById('join-error').textContent = '';
});

joinConfirm.addEventListener('click', () => {
  if (joinConfirm.disabled) return;
  AudioEngine.playClick();
  Network.joinRoom(codeInput.value, profile, (res) => {
    if (!res || !res.ok) {
      document.getElementById('join-error').textContent = (res && res.error) || 'ROOM NOT FOUND';
      return;
    }
    currentRoomCode = res.code;
    document.getElementById('room-code-text').textContent = res.code;
    document.getElementById('chat-messages').innerHTML = '';
    renderPlayers(res.players);
    transitionToScreen('room-screen');
  });
});

document.getElementById('btn-join-back').addEventListener('click', () => {
  AudioEngine.playClick();
  transitionToScreen('main-screen');
});

// Skin switching inside room & profile modal
document.querySelectorAll('.skin-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    AudioEngine.playClick();
    saveProfile(document.getElementById('profile-name-input').value || profile.name, btn.dataset.skin);
  });
});

// Profile modal
document.getElementById('btn-profile').addEventListener('click', () => {
  AudioEngine.playClick();
  syncProfileUI();
  document.getElementById('profile-modal').classList.remove('hidden');
});
document.getElementById('btn-profile-save').addEventListener('click', () => {
  AudioEngine.playClick();
  saveProfile(document.getElementById('profile-name-input').value, profile.skin);
  document.getElementById('profile-modal').classList.add('hidden');
});
document.getElementById('btn-profile-close').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('profile-modal').classList.add('hidden');
});

// Chat send
const chatInput = document.getElementById('chat-input');
function sendTextChat() {
  const txt = chatInput.value.trim();
  if (!txt) return;
  AudioEngine.playClick();
  Network.sendChat('text', txt);
  chatInput.value = '';
}
document.getElementById('btn-chat-send').addEventListener('click', sendTextChat);
chatInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') sendTextChat();
});

// Emoji & GIF trays
document.getElementById('btn-emoji').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('gif-tray').classList.add('hidden');
  emojiTray.classList.toggle('hidden');
});
document.getElementById('btn-gif').addEventListener('click', () => {
  AudioEngine.playClick();
  emojiTray.classList.add('hidden');
  document.getElementById('gif-tray').classList.toggle('hidden');
});
document.getElementById('gif-search-input').addEventListener('input', (e) => renderGifs(e.target.value));

// Image upload
document.getElementById('chat-image-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    Network.sendChat('image', reader.result);
    e.target.value = '';
  };
  reader.readAsDataURL(file);
});

// Leave room confirmation
document.getElementById('btn-room-leave').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('leave-modal').classList.remove('hidden');
});
document.getElementById('btn-leave-no').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('leave-modal').classList.add('hidden');
});
document.getElementById('btn-leave-yes').addEventListener('click', () => {
  AudioEngine.playClick();
  document.getElementById('leave-modal').classList.add('hidden');
  Network.leaveRoom();
  currentRoomCode = null;
  transitionToScreen('main-screen');
});
