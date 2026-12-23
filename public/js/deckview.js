// DECK PREVIEW (3D card on the left) and the INFO page
(() => {
  const screen = document.getElementById('card-collection-grid').closest('section');
  screen.classList.add('has-preview');
  const panel = Object.assign(document.createElement('div'), { className: 'card-preview',
    innerHTML: '<div class="preview-hint">HOVER A CARD</div>' });
  screen.appendChild(panel);
  let shown = null, rx = 0, ry = -20;
  const turn = () => { const c = panel.querySelector('.card3d'); if (c) c.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; };

  function show(id) {
    if (id === shown) return;
    shown = id; rx = 0; ry = -20;
    const c = getCardDef(id);
    panel.className = `card-preview cls-${c.cls}`;
    panel.innerHTML = `<h2 class="rar-${c.rarity}">${c.name}</h2>
      <div class="card3d-stage"><div class="card3d">
        <div class="face front"><img src="${c.sprite}" alt=""><div class="face-stats">${statIcon('cost', c.cost)}${statIcon('atk', c.attack)}${statIcon('hp', c.health)}</div></div>
        <div class="face back">${patternGrid(c.mp, 'move')}${patternGrid(c.ap, 'atk')}</div>
        <b class="edge l"></b><b class="edge r"></b><b class="edge t"></b><b class="edge u"></b>
      </div></div>
      <small>DRAG TO TURN</small>${c.description ? `<p>${c.description}</p>` : ''}`;
    turn();
    const stage = panel.querySelector('.card3d-stage');
    stage.onpointerdown = e => stage.setPointerCapture(e.pointerId);
    stage.onpointermove = e => {
      if (!stage.hasPointerCapture(e.pointerId)) return;
      ry += e.movementX;
      rx = Math.max(-60, Math.min(60, rx - e.movementY));
      turn();
    };
  }
  screen.addEventListener('pointerover', e => {
    const el = e.target.closest('[data-card]');
    if (el) show(el.dataset.card);
  });

  // ---------- info page ----------
  const info = Object.assign(document.createElement('div'), { className: 'info-page hidden' });
  const rarities = ['COMMON', 'RARE', 'EPIC', 'LEGENDARY'].map((r, i) =>
    `<tr><td class="rar-${r}">${r}</td><td>${[1, 2, 4, 16][i]} slot(s)</td><td>max ${[32, 16, 8, 2][i]}</td></tr>`).join('');
  const classes = [['neutral', 'Free for everyone. Drops 1 soul'], ['monster', 'Drops no souls'], ['netherborn', 'Drops 2 souls'],
    ['magic', 'Drops 1 soul, collects 1 extra'], ['illwilled', 'Drops 1 soul, never collects any'], ['ender', 'Drops no souls'],
    ['sifter', 'Bought with souls, drops none']].map(([c, t]) => `<tr class="cls-${c}"><td class="stat cls">${c === 'illwilled' ? 'ill-willed' : c}</td><td>${t}</td></tr>`).join('');
  const patterns = Object.entries(PATTERNS).filter(([k]) => k !== 'none').map(([k, name]) =>
    `<figure>${patternGrid(k, 'move')}<figcaption>${name}</figcaption></figure>`).join('');
  info.innerHTML = `<div class="info-box panel-box"><button class="small-pixel-btn">CLOSE</button>
    <h2 class="panel-title">RARITIES (32 SLOTS PER DECK)</h2><table>${rarities}</table>
    <h2 class="panel-title">CLASSES</h2><table>${classes}</table>
    <h2 class="panel-title">PATTERNS</h2><p>Blue on a card means movement, orange means attack. Rook and diagonal lines that run forever are blocked by other cards.</p>
    <div class="info-patterns">${patterns}</div></div>`;
  document.body.appendChild(info);
  info.onclick = e => { if (e.target === info || e.target.closest('button')) info.classList.add('hidden'); };

  [['#main-screen', 'info-corner'], ['#room-screen', 'info-corner'], ['.deck-bell-row', '']].forEach(([where, cls]) => {
    const btn = Object.assign(document.createElement('button'), { className: `small-pixel-btn info-btn ${cls}`, textContent: '? INFO' });
    btn.onclick = () => { AudioEngine.playClick(); info.classList.remove('hidden'); };
    document.querySelector(where).appendChild(btn);
  });
})();
