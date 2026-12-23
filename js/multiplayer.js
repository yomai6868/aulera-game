// =========================================================================
// 10. PEERJS WEBRTC + BROADCASTCHANNEL MULTIPLAYER & SAVED WORLDS
// =========================================================================
const peers = new Map();
let peerObj = null, hostConn = null, guestConns = [], bc = null;

function makeWorldCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = ''; for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
function loadSavedWorlds() { try { return JSON.parse(localStorage.getItem('aulera_worlds') || '[]'); } catch (_) { return []; } }
function saveCurrentWorld() {
  const list = loadSavedWorlds();
  const obj = {
    code: currentWorldCode, name: currentWorldName, seed: worldSeed,
    deltas: Array.from(worldDeltas.entries()),
    inv: player.inv, equip: player.equip,
    time: cycleTime
  };
  const idx = list.findIndex(w => w.code === currentWorldCode);
  if (idx >= 0) list[idx] = obj; else list.unshift(obj);
  try { localStorage.setItem('aulera_worlds', JSON.stringify(list.slice(0, 8))); } catch (_) {}
  renderSavedWorlds(); showToast(`Saved world ${currentWorldCode}!`);
}
function renderSavedWorlds() {
  const el = document.getElementById('saved-worlds-list'); el.innerHTML = '';
  for (const w of loadSavedWorlds()) {
    const row = document.createElement('div'); row.className = 'saved-world-item';
    row.innerHTML = `<span>${w.name} (${w.code})</span>`;
    const btn = document.createElement('button'); btn.className = 'mini-btn'; btn.textContent = 'Load';
    btn.onclick = () => startGame({ code: w.code, name: w.name, seed: w.seed, saved: w, asHost: true });
    row.appendChild(btn); el.appendChild(row);
  }
}

function initMultiplayer(code, asHost) {
  try { if (bc) bc.close(); } catch (_) {}
  try { bc = new BroadcastChannel('aulera_realm_' + code); bc.onmessage = e => handleNet(e.data); } catch (_) {}
  try {
    if (peerObj) peerObj.destroy();
    if (typeof Peer === 'undefined') return;
    if (asHost) {
      peerObj = new Peer('aulera-realm-' + code);
      peerObj.on('connection', conn => {
        guestConns.push(conn);
        conn.on('open', () => conn.send({ t: 'init', seed: worldSeed, deltas: Array.from(worldDeltas.entries()) }));
        conn.on('data', d => { handleNet(d); guestConns.forEach(gc => { if (gc !== conn && gc.open) gc.send(d); }); });
        conn.on('close', () => { guestConns = guestConns.filter(c => c !== conn); });
      });
    } else {
      peerObj = new Peer();
      peerObj.on('open', () => {
        hostConn = peerObj.connect('aulera-realm-' + code);
        hostConn.on('data', d => handleNet(d));
      });
    }
  } catch (_) {}
}

function netSend(msg) {
  msg.from = player.id;
  try { if (bc) bc.postMessage(msg); } catch (_) {}
  try { if (hostConn && hostConn.open) hostConn.send(msg); } catch (_) {}
  for (const gc of guestConns) { try { if (gc.open) gc.send(msg); } catch (_) {} }
}

function handleNet(m) {
  if (!m || m.from === player.id) return;
  if (m.t === 'init') {
    worldSeed = m.seed;
    worldDeltas.clear();
    for (const [k, v] of (m.deltas || [])) worldDeltas.set(k, v);
    for (const [k] of activeChunks) unloadChunk(k);
    updateChunkStreaming();
  } else if (m.t === 'pos') {
    let p = peers.get(m.from);
    if (!p) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 0.35), new THREE.MeshLambertMaterial({ color: 0xff55cc }));
      body.position.y = 0.75; g.add(body);
      const np = makeNameplate(m.name || 'Player', 20, 20); np.sp.position.y = 2.1; g.add(np.sp);
      scene.add(g); p = { mesh: g, pos: new THREE.Vector3(), name: m.name }; peers.set(m.from, p);
    }
    p.mesh.position.set(m.x, m.y - 1.62, m.z); p.mesh.rotation.y = m.yaw || 0; p.pos.set(m.x, m.y, m.z);
    document.getElementById('online-count').textContent = `Players: ${1 + peers.size}`;
  } else if (m.t === 'blk') setWorldBlock(m.x, m.y, m.z, m.b, false);
  else if (m.t === 'drop') spawnDrop(m.id, m.qty, m.x, m.y, m.z, m.meta, false);
  else if (m.t === 'ball') spawnBall(new THREE.Vector3(m.x,m.y,m.z), new THREE.Vector3(m.vx,m.vy,m.vz), false);
  else if (m.t === 'chat') { appendChat(m.name, m.text); AudioSys.speakTTS(m.text, m.preset || 'classic'); }
  else if (m.t === 'leave') {
    const p = peers.get(m.from);
    if (p) {
      setWorldBlock(p.pos.x, getSurfaceY(p.pos.x, p.pos.z) + 1, p.pos.z, B.GRAVESTONE, false);
      scene.remove(p.mesh); peers.delete(m.from);
      document.getElementById('online-count').textContent = `Players: ${1 + peers.size}`;
      appendChat('Realm', `${m.name || 'A player'} left a gravestone behind.`);
    }
  }
}

// Chat UI & TTS controls
const chatInput = document.getElementById('chat-input');
function appendChat(sender, text) {
  const log = document.getElementById('chat-log');
  const row = document.createElement('div'); row.className = 'chat-line';
  row.textContent = `${sender}: ${text}`;
  log.appendChild(row); log.scrollTop = log.scrollHeight;
}
document.getElementById('tts-select').onchange = e => { player.ttsPreset = e.target.value; };
document.getElementById('tts-test-btn').onclick = () => AudioSys.speakTTS('Hello from Aulera', player.ttsPreset);
document.getElementById('tts-mute-btn').onclick = e => {
  AudioSys.ttsMuted = !AudioSys.ttsMuted; e.target.textContent = AudioSys.ttsMuted ? 'Muted' : 'On';
};

