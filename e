<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<title>AULERA: THE GAME</title>
<link rel="stylesheet" href="style.css" />
</head>
<body>
<canvas id="game-canvas"></canvas>
<div id="hallucination-overlay"></div>
<div id="fiester-overlay">
  <div id="fiester-bugs"></div>
  <div style="position:fixed;bottom:145px;">Kill the parent Infester to shake them off!</div>
</div>

<div id="error-banner">
  <div><strong>Could not load Three.js r128 3D Engine.</strong></div>
  <div>Check your internet connection and reload the page.</div>
</div>

<!-- Main Menu -->
<div id="main-menu">
  <h1 id="menu-title" class="glow-text">AULERA: THE GAME</h1>
  <div class="menu-card">
    <div class="menu-row">
      <input id="name-input" class="menu-input" maxlength="16" placeholder="Your Player Name" />
      <button id="create-world-btn" class="menu-btn">Create World</button>
    </div>
    <div class="menu-row">
      <input id="code-input" class="menu-input" maxlength="8" placeholder="World Code (e.g. X7K9M2)" style="text-transform:uppercase;" />
      <button id="join-code-btn" class="menu-btn">Join Code</button>
    </div>
    <div id="saved-worlds-list"></div>
    <button id="join-btn" class="menu-btn"><span class="glow-text">JOIN AULERIC REALM</span></button>
  </div>
</div>

<!-- HUD -->
<div id="hud">
  <div id="crosshair"></div>
  <div id="lock-pill">Click canvas for mouse lock</div>
  <div id="top-left-hud">
    <div class="hud-pill">
      <span id="online-count">Players: 1</span>
      <span id="world-code-badge">Code: ---</span>
      <span id="time-label">Day</span>
      <span id="view-label">1st</span>
      <button id="open-world-menu-btn" class="mini-btn" title="World Menu (P)">Menu (P)</button>
    </div>
    <div class="hud-pill">
      <span>TTS:</span>
      <select id="tts-select" class="mini-select">
        <option value="classic">Classic</option>
        <option value="alien">Alien</option>
        <option value="robot">Robot</option>
        <option value="giant">Deep Giant</option>
        <option value="chipmunk">Squeaky</option>
        <option value="ghost">Whisper Ghost</option>
        <option value="retro8bit">8-Bit Synth</option>
        <option value="frog">Bloop Frog</option>
      </select>
      <button id="tts-test-btn" class="mini-btn">Test</button>
      <button id="tts-mute-btn" class="mini-btn">On</button>
    </div>
  </div>
  <div id="biome-badge">
    <div class="pin">📍</div>
    <div id="biome-name">Auleric Plane</div>
  </div>
  <div id="toast"></div>
  <div id="held-label"></div>
  <div id="chat-wrap">
    <div id="chat-log"></div>
    <input id="chat-input" maxlength="120" placeholder="Press Enter to send, Esc to cancel..." />
  </div>
  <div id="bottom-hud">
    <div id="hearts-bar"></div>
    <div id="hotbar"></div>
  </div>
</div>

<!-- Floating Drag Cursor -->
<div id="drag-cursor">
  <img id="drag-img" src="" alt="" />
  <span id="drag-qty"></span>
</div>

<!-- Inventory Modal -->
<div id="inventory-modal" class="modal-backdrop">
  <div class="modal-panel">
    <div class="modal-header">
      <h2>Inventory</h2>
      <div style="display:flex;gap:8px;">
        <button class="ui-btn" id="toggle-inv-rb">Recipe Book</button>
        <button class="ui-btn" data-close="inventory-modal">Close (Esc)</button>
      </div>
    </div>
    <div class="wb-wrap">
      <div id="inv-recipe-book" class="recipe-book-panel"></div>
      <div>
        <div class="inv-top">
          <div class="equip-col">
            <div class="equip-row"><div class="slot" data-slot-group="equip" data-slot-index="armor" id="slot-armor"></div><span>Armor</span></div>
            <div class="equip-row"><div class="slot" data-slot-group="equip" data-slot-index="artifact" id="slot-artifact"></div><span>Artifact</span></div>
            <div class="equip-row"><div class="slot" data-slot-group="equip" data-slot-index="talisman" id="slot-talisman"></div><span>Talisman</span></div>
          </div>
          <canvas id="player-preview-canvas" width="128" height="168"></canvas>
          <div class="craft-area">
            <div class="craft-grid-2" id="inv-craft-grid"></div>
            <div class="craft-arrow">➔</div>
            <div class="slot" data-slot-group="invOut" data-slot-index="0" id="inv-craft-out"></div>
          </div>
        </div>
        <div class="inv-grid" id="inv-pack-grid" style="margin-bottom:8px;"></div>
        <div class="inv-grid" id="inv-hotbar-grid"></div>
      </div>
    </div>
  </div>
</div>

<!-- Workbench Modal -->
<div id="workbench-modal" class="modal-backdrop">
  <div class="modal-panel">
    <div class="modal-header">
      <h2>Workbench</h2>
      <div style="display:flex;gap:8px;">
        <button class="ui-btn" id="toggle-wb-rb">Recipe Book</button>
        <button class="ui-btn" data-close="workbench-modal">Close (Esc)</button>
      </div>
    </div>
    <div class="wb-wrap">
      <div id="wb-recipe-book" class="recipe-book-panel"></div>
      <div>
        <div class="craft-area" style="justify-content:center;margin-bottom:16px;">
          <div class="craft-grid-3" id="wb-craft-grid"></div>
          <div class="craft-arrow">➔</div>
          <div class="slot" data-slot-group="wbOut" data-slot-index="0" id="wb-craft-out"></div>
        </div>
        <div class="inv-grid" id="wb-pack-grid" style="margin-bottom:8px;"></div>
        <div class="inv-grid" id="wb-hotbar-grid"></div>
      </div>
    </div>
  </div>
</div>

<!-- Cooking Pot Modal -->
<div id="pot-modal" class="modal-backdrop">
  <div class="modal-panel">
    <div class="modal-header">
      <h2>Cooking Pot</h2>
      <button class="ui-btn" data-close="pot-modal">Close (Esc)</button>
    </div>
    <div id="pot-recipes" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px;min-width:280px;"></div>
  </div>
</div>

<!-- Chest Modal -->
<div id="chest-modal" class="modal-backdrop">
  <div class="modal-panel">
    <div class="modal-header">
      <h2>Chest</h2>
      <button class="ui-btn" data-close="chest-modal">Close (Esc)</button>
    </div>
    <div class="chest-grid" id="chest-grid"></div>
    <div class="inv-grid" id="chest-pack-grid" style="margin-bottom:8px;"></div>
    <div class="inv-grid" id="chest-hotbar-grid"></div>
  </div>
</div>

<!-- Sign Modal -->
<div id="sign-modal" class="modal-backdrop">
  <div class="modal-panel">
    <div class="modal-header">
      <h2>Edit Sign</h2>
      <button class="ui-btn" data-close="sign-modal">Close (Esc)</button>
    </div>
    <div style="display:flex;flex-direction:column;gap:12px;">
      <input id="sign-input" class="sign-input" maxlength="40" placeholder="Type sign message..." />
      <button class="ui-btn active" id="sign-save-btn">Save Sign Text</button>
    </div>
  </div>
</div>

<!-- World Menu (Opened ONLY via P or top-left button, NEVER Esc!) -->
<div id="world-modal" class="modal-backdrop">
  <div class="modal-panel" style="min-width:300px;display:flex;flex-direction:column;gap:12px;">
    <div class="modal-header" style="margin-bottom:2px;">
      <h2>World Menu (P)</h2>
      <button class="ui-btn" data-close="world-modal">Close</button>
    </div>
    <div style="font-size:15px;font-weight:700;">World Code: <span id="wm-code" style="color:#ffee55;">---</span>
      <button class="mini-btn" id="copy-code-btn">Copy</button>
    </div>
    <label style="font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:space-between;gap:12px;">
      <span>Render Distance: <strong id="rd-val">4</strong> chunks</span>
      <input id="rd-slider" type="range" min="3" max="6" step="1" value="4" />
    </label>
    <button class="ui-btn active" id="save-world-btn">Save World</button>
    <button class="ui-btn" id="fullscreen-lock-btn">Fullscreen + Esc Lock</button>
    <button class="ui-btn" id="wm-mute-btn">Audio: ON</button>
    <button class="ui-btn" id="wm-respawn-btn">Respawn at Spawn / Bed</button>
    <button class="ui-btn" id="leave-title-btn" style="background:#7f1d1d;">Leave to Title</button>
  </div>
</div>

<!-- Global Tooltip -->
<div id="tooltip">
  <div id="tt-title"></div>
  <div id="tt-rarity"></div>
  <div id="tt-desc"></div>
  <div id="tt-bundle" style="display:none;"></div>
</div>

<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script>
<script src="js/constants.js"></script>
<script src="js/data.js"></script>
<script src="js/textures.js"></script>
<script src="js/audio.js"></script>
<script src="js/scene.js"></script>
<script src="js/world.js"></script>
<script src="js/player.js"></script>
<script src="js/objects.js"></script>
<script src="js/mobs.js"></script>
<script src="js/multiplayer.js"></script>
<script src="js/interactions.js"></script>
<script src="js/ui.js"></script>
<script src="js/input.js"></script>
<script src="js/main.js"></script>
</body>
</html>

  :root {
    --ui-bg: rgba(86, 92, 104, 0.92);
    --ui-panel: rgba(70, 76, 88, 0.95);
    --ui-slot: rgba(58, 64, 74, 0.94);
    --ui-slot-hover: rgba(114, 122, 138, 0.96);
    --ui-border: rgba(220, 228, 240, 0.65);
    --ui-border-bright: rgba(255, 255, 255, 0.92);
    --ui-text: #f8fafc;
    --r-common: #f1f5f9;
    --r-uncommon: #7ef29a;
    --r-rare: #6cd4ff;
    --r-epic: #e28aff;
    --r-legendary: #ffd95c;
  }
  * {
    box-sizing: border-box;
    user-select: none; -webkit-user-select: none;
    -webkit-user-drag: none;
  }
  html, body {
    margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden;
    background: #1a0b16; color: var(--ui-text);
    font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
  }
  #game-canvas { display: block; width: 100vw; height: 100vh; cursor: crosshair; touch-action: none; }

  #error-banner {
    display: none; position: fixed; inset: 0; z-index: 9999;
    background: #232730; color: #fff; padding: 32px;
    align-items: center; justify-content: center; text-align: center;
    flex-direction: column; gap: 14px; font-size: 18px;
  }

  /* Hallucination overlay */
  #hallucination-overlay {
    display: none; position: fixed; inset: 0; z-index: 15; pointer-events: none;
    background: linear-gradient(120deg, rgba(255,0,170,0.18), rgba(0,255,220,0.18), rgba(255,230,0,0.18));
    background-size: 300% 300%;
    animation: halluWave 2.4s ease-in-out infinite alternate;
    mix-blend-mode: screen;
  }
  @keyframes halluWave {
    0% { background-position: 0% 50%; filter: hue-rotate(0deg); }
    100% { background-position: 100% 50%; filter: hue-rotate(100deg); }
  }

  /* Fiester screen-cling overlay */
  #fiester-overlay {
    display: none; position: fixed; inset: 0; z-index: 18; pointer-events: none;
    align-items: center; justify-content: center;
    font-size: 20px; font-weight: 800; color: #fff;
    text-shadow: 0 2px 10px #000;
  }
  .fiester-bug {
    position: absolute; width: 106px; height: 88px;
    background: radial-gradient(circle at 50% 45%, #7c3aed 0%, #3b0764 72%, transparent 74%);
    border-radius: 50%; box-shadow: 0 0 26px rgba(139,92,246,0.9);
    animation: jitter 0.14s infinite alternate;
  }
  .fiester-bug::before, .fiester-bug::after {
    content: ''; position: absolute; top: 28px; width: 18px; height: 18px;
    background: #ffea00; border-radius: 50%; box-shadow: 0 0 8px #ff5500;
  }
  .fiester-bug::before { left: 24px; }
  .fiester-bug::after { right: 24px; }
  @keyframes jitter {
    0% { transform: translate(-4px, -3px) rotate(-6deg); }
    100% { transform: translate(4px, 3px) rotate(6deg); }
  }

  /* Main Menu (NO useless top-right button) */
  #main-menu {
    position: fixed; inset: 0; z-index: 50;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 18px; pointer-events: auto;
    background: radial-gradient(ellipse at center, rgba(20, 8, 18, 0.16) 0%, rgba(12, 6, 14, 0.48) 100%);
    padding: 16px;
  }
  .glow-text {
    background: linear-gradient(90deg, #ff55cc 0%, #ff9966 50%, #ffee55 100%);
    -webkit-background-clip: text; background-clip: text; color: transparent;
    filter: drop-shadow(0 0 18px rgba(255, 85, 204, 0.85)) drop-shadow(0 0 30px rgba(255, 238, 85, 0.55));
  }
  #menu-title {
    font-size: clamp(34px, 6.5vw, 72px);
    font-weight: 900; letter-spacing: 0.08em; text-align: center;
    margin: 0; text-transform: uppercase;
  }
  .menu-card {
    background: rgba(52, 56, 66, 0.9); border: 3px solid #788296;
    border-radius: 8px; padding: 18px 22px; width: min(460px, 95vw);
    display: flex; flex-direction: column; gap: 12px;
    box-shadow: 0 12px 34px rgba(0,0,0,0.55);
  }
  .menu-row { display: flex; gap: 8px; align-items: center; }
  .menu-input {
    flex: 1; background: #262932; color: #fff; border: 2px solid #788296;
    border-radius: 6px; padding: 10px 12px; font-size: 16px; font-weight: 700;
    outline: none; user-select: text; -webkit-user-select: text;
  }
  .menu-input:focus { border-color: #ffee55; }
  .menu-btn {
    background: #343740; border: 3px solid #6b7280;
    box-shadow: inset 0 2px 0 rgba(255,255,255,0.22), inset 0 -3px 0 rgba(0,0,0,0.45);
    padding: 11px 18px; border-radius: 6px; cursor: pointer;
    font-size: 16px; font-weight: 800; letter-spacing: 0.05em; color: #fff;
    transition: transform 0.1s ease, background 0.1s ease, border-color 0.1s ease;
  }
  .menu-btn:hover { background: #434854; border-color: #ffd95c; transform: translateY(-1px); }
  #join-btn {
    padding: 15px 34px; font-size: clamp(18px, 2.5vw, 24px); border-width: 4px; width: 100%;
  }
  #saved-worlds-list {
    display: flex; flex-direction: column; gap: 6px; max-height: 115px; overflow-y: auto;
  }
  .saved-world-item {
    display: flex; align-items: center; justify-content: space-between;
    background: #2b2f38; border: 1px solid #6b7280; border-radius: 5px;
    padding: 6px 10px; font-size: 14px; font-weight: 700;
  }

  /* HUD */
  #hud { display: none; position: fixed; inset: 0; z-index: 20; pointer-events: none; }
  #crosshair {
    position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%);
    width: 22px; height: 22px; pointer-events: none;
  }
  #crosshair::before, #crosshair::after {
    content: ''; position: absolute; background: rgba(255,255,255,0.95);
    box-shadow: 0 0 3px rgba(0,0,0,0.9);
  }
  #crosshair::before { left: 10px; top: 2px; width: 2px; height: 18px; }
  #crosshair::after { top: 10px; left: 2px; width: 18px; height: 2px; }

  #lock-pill {
    display: none; position: fixed; top: 12px; left: 50%; transform: translateX(-50%);
    background: rgba(58, 64, 74, 0.78); border: 1px solid rgba(255,255,255,0.5);
    color: #f8fafc; font-size: 13px; font-weight: 700; padding: 4px 12px;
    border-radius: 999px; pointer-events: none; z-index: 22;
  }

  #top-left-hud {
    position: fixed; top: 14px; left: 14px;
    display: flex; flex-direction: column; gap: 6px; pointer-events: auto;
  }
  .hud-pill {
    background: var(--ui-bg); border: 2px solid var(--ui-border); border-radius: 8px;
    padding: 6px 12px; font-size: 14px; font-weight: 700; color: #fff;
    display: flex; gap: 10px; align-items: center; flex-wrap: wrap;
    backdrop-filter: blur(4px);
  }
  .mini-select {
    background: #3d4350; color: #fff; border: 1px solid rgba(255,255,255,0.55);
    border-radius: 5px; padding: 3px 6px; font-size: 13px; font-weight: 700; cursor: pointer;
  }
  .mini-btn {
    background: #4b5262; color: #fff; border: 1px solid rgba(255,255,255,0.55);
    border-radius: 5px; padding: 3px 8px; font-size: 13px; font-weight: 700; cursor: pointer;
  }
  .mini-btn:hover { background: #626b7f; }

  #biome-badge {
    position: fixed; top: 14px; right: 16px;
    background: var(--ui-bg); border: 2px solid var(--ui-border); border-radius: 8px;
    padding: 8px 16px; display: flex; flex-direction: column; align-items: center; gap: 2px;
    box-shadow: 0 6px 18px rgba(0,0,0,0.3); backdrop-filter: blur(4px);
  }
  #biome-badge .pin { font-size: 20px; line-height: 1; }
  #biome-name { font-size: 17px; font-weight: 800; color: #ffffff; }

  #toast {
    position: fixed; top: 58px; left: 50%; transform: translateX(-50%);
    background: rgba(66, 72, 84, 0.96); border: 2px solid rgba(255, 255, 255, 0.78);
    color: #fff; font-size: 16px; font-weight: 700; padding: 9px 20px;
    border-radius: 8px; opacity: 0; transition: opacity 0.16s ease;
    pointer-events: none; z-index: 60; white-space: nowrap;
  }
  #toast.show { opacity: 1; }

  #held-label {
    position: fixed; bottom: 122px; left: 50%; transform: translateX(-50%);
    font-size: 17px; font-weight: 800; color: #ffffff;
    text-shadow: 0 2px 6px rgba(0,0,0,0.9);
    opacity: 0; transition: opacity 0.25s ease;
  }

  /* Chat */
  #chat-wrap {
    position: fixed; bottom: 118px; left: 14px; width: min(370px, 86vw);
    display: flex; flex-direction: column; gap: 6px; z-index: 30;
  }
  #chat-log {
    display: flex; flex-direction: column; gap: 3px; max-height: 170px; overflow-y: auto;
    pointer-events: none;
  }
  .chat-line {
    background: rgba(38, 42, 50, 0.78); padding: 4px 9px; border-radius: 5px;
    font-size: 14px; font-weight: 600; color: #fff; line-height: 1.3;
    word-break: break-word;
  }
  #chat-input {
    display: none; pointer-events: auto;
    background: rgba(52, 58, 68, 0.95); color: #fff;
    border: 2px solid #ffee55; border-radius: 6px; padding: 8px 11px;
    font-size: 15px; font-weight: 600; outline: none;
    user-select: text; -webkit-user-select: text;
  }

  #bottom-hud {
    position: fixed; bottom: 10px; left: 50%; transform: translateX(-50%);
    display: flex; flex-direction: column; align-items: center; gap: 7px;
  }
  #hearts-bar { display: flex; gap: 4px; font-size: 20px; filter: drop-shadow(0 2px 3px rgba(0,0,0,0.75)); }
  #hotbar {
    display: flex; gap: 5px; padding: 6px;
    background: var(--ui-bg); border: 2px solid var(--ui-border); border-radius: 8px;
    pointer-events: auto;
  }

  /* Slots (Bulletproof custom pointer drag-and-drop) */
  .slot {
    width: 52px; height: 52px; position: relative;
    background: var(--ui-slot); border: 2px solid rgba(220, 228, 240, 0.45);
    border-radius: 6px; display: flex; align-items: center; justify-content: center;
    cursor: pointer; transition: background 0.08s ease, border-color 0.08s ease;
    touch-action: none;
  }
  .slot:hover, .slot.drag-over { background: var(--ui-slot-hover); border-color: #ffee55; }
  .slot.selected { border-color: #ffee55; box-shadow: inset 0 0 0 2px rgba(255,238,85,0.75); background: rgba(124, 132, 148, 0.96); }
  .slot img, .slot .qty, .slot .key-num, .slot .bundle-bar { pointer-events: none; -webkit-user-drag: none; }
  .slot img { width: 38px; height: 38px; image-rendering: pixelated; }
  .slot .qty {
    position: absolute; bottom: 2px; right: 5px;
    font-size: 14px; font-weight: 800; color: #fff;
    text-shadow: 0 1px 3px #000, 1px 1px 0 #000;
  }
  .slot .key-num {
    position: absolute; top: 2px; left: 4px;
    font-size: 11px; font-weight: 700; color: rgba(255,255,255,0.8);
  }
  .bundle-bar {
    position: absolute; left: 4px; right: 4px; bottom: 3px; height: 4px;
    background: rgba(15, 23, 42, 0.85); border-radius: 2px; overflow: hidden;
  }
  .bundle-bar > div {
    height: 100%; background: linear-gradient(90deg, #38bdf8, #ffee55);
  }

  /* Floating Drag Cursor */
  #drag-cursor {
    display: none; position: fixed; z-index: 9999; pointer-events: none;
    width: 46px; height: 46px; transform: translate(-50%, -50%);
    align-items: center; justify-content: center;
  }
  #drag-cursor img { width: 42px; height: 42px; image-rendering: pixelated; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.65)); }
  #drag-cursor span {
    position: absolute; bottom: 0; right: 2px; font-size: 15px; font-weight: 900;
    color: #fff; text-shadow: 0 1px 3px #000, 1px 1px 0 #000;
  }

  /* Modals */
  .modal-backdrop {
    display: none; position: fixed; inset: 0; z-index: 40;
    background: rgba(24, 28, 36, 0.48); backdrop-filter: blur(4px);
    align-items: center; justify-content: center; padding: 14px;
    pointer-events: auto;
  }
  .modal-panel {
    background: var(--ui-bg); border: 2px solid var(--ui-border-bright);
    border-radius: 10px; padding: 18px 20px; max-width: 96vw; max-height: 92vh; overflow-y: auto;
    box-shadow: 0 18px 50px rgba(0,0,0,0.48);
    color: var(--ui-text); font-size: 16px;
  }
  .modal-header {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 14px; gap: 16px;
  }
  .modal-header h2 { margin: 0; font-size: 20px; font-weight: 800; color: #fff; }
  .ui-btn {
    background: #525968; color: #fff; border: 2px solid rgba(255,255,255,0.65);
    border-radius: 6px; padding: 7px 14px; font-size: 14px; font-weight: 700;
    cursor: pointer; transition: background 0.1s ease;
  }
  .ui-btn:hover { background: #677082; }
  .ui-btn.active { background: #2563eb; border-color: #dbeafe; }

  .inv-top { display: flex; gap: 18px; align-items: center; justify-content: space-between; flex-wrap: wrap; margin-bottom: 14px; }
  .equip-col { display: flex; flex-direction: column; gap: 8px; }
  .equip-row { display: flex; align-items: center; gap: 8px; font-size: 15px; font-weight: 700; color: #f8fafc; }
  #player-preview-canvas { background: var(--ui-panel); border: 2px solid var(--ui-border); border-radius: 8px; }
  .craft-area { display: flex; align-items: center; gap: 12px; }
  .craft-grid-2 { display: grid; grid-template-columns: repeat(2, 52px); gap: 5px; }
  .craft-grid-3 { display: grid; grid-template-columns: repeat(3, 52px); gap: 5px; }
  .inv-grid, .chest-grid { display: grid; grid-template-columns: repeat(10, 52px); gap: 5px; }
  .chest-grid { margin-bottom: 12px; }
  .craft-arrow { font-size: 24px; font-weight: 900; color: #ffe45e; }
  .wb-wrap { display: flex; gap: 16px; align-items: flex-start; flex-wrap: wrap; }
  .recipe-book-panel {
    display: none; width: 245px; max-height: 320px; overflow-y: auto;
    background: var(--ui-panel); border: 2px solid var(--ui-border);
    border-radius: 8px; padding: 10px;
  }
  .recipe-book-panel.open { display: block; }
  .recipe-item {
    display: flex; align-items: center; gap: 10px; padding: 6px 8px;
    border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 700;
    border: 1px solid transparent; margin-bottom: 4px; color: #fff;
  }
  .recipe-item:hover { background: rgba(124, 132, 148, 0.72); border-color: #ffe45e; }
  .recipe-item img { width: 30px; height: 30px; image-rendering: pixelated; }

  .sign-input {
    width: 320px; max-width: 80vw; padding: 12px 14px; font-size: 17px;
    background: #464d5b; color: #fff; border: 2px solid var(--ui-border-bright);
    border-radius: 6px; outline: none; user-select: text; -webkit-user-select: text;
  }

  /* Bright Readable Tooltip + Bundle Grid */
  #tooltip {
    display: none; position: fixed; z-index: 1000; pointer-events: none;
    background: rgba(66, 72, 84, 0.98); border: 2px solid rgba(255, 255, 255, 0.88);
    border-radius: 8px; padding: 10px 14px; max-width: 310px;
    box-shadow: 0 10px 26px rgba(0,0,0,0.5);
  }
  #tt-title { font-size: 17px; font-weight: 800; margin-bottom: 2px; color: #fff; }
  #tt-rarity { font-size: 12px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 4px; }
  #tt-desc { font-size: 14px; color: #f8fafc; line-height: 1.38; }
  #tt-bundle { margin-top: 8px; }
  .tt-bbar {
    height: 8px; background: #1e293b; border-radius: 4px; overflow: hidden; margin-bottom: 6px;
    border: 1px solid rgba(255,255,255,0.4);
  }
  .tt-bbar > div { height: 100%; background: linear-gradient(90deg, #38bdf8, #ffee55); }
  .tt-bgrid { display: grid; grid-template-columns: repeat(6, 36px); gap: 4px; margin-bottom: 6px; }
  .tt-bcell {
    width: 36px; height: 36px; background: #374151; border: 1px solid rgba(255,255,255,0.35);
    border-radius: 4px; position: relative; display: flex; align-items: center; justify-content: center;
  }
  .tt-bcell.sel { border-color: #ffee55; box-shadow: inset 0 0 0 1px #ffee55; }
  .tt-bcell img { width: 28px; height: 28px; image-rendering: pixelated; }
  .tt-bcell span { position: absolute; bottom: 0; right: 2px; font-size: 11px; font-weight: 900; text-shadow: 0 1px 2px #000; }

  @media (max-width: 680px) {
    .inv-grid, .chest-grid { grid-template-columns: repeat(5, 48px); }
    .slot { width: 46px; height: 46px; }
    .slot img { width: 32px; height: 32px; }
  }
