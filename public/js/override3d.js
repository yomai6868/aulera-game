/* ==========================================================================
   BLOCKBOARD 3D OVERRIDE — Unified Integration Adapter (window.Blockboard3D)
   Binds #board-3d-canvas inside #game-screen .board-viewport, observes
   #game-screen / #shop-screen / #main-screen transitions, bridges 3D tile
   clicks back to #game-board DOM tiles, hooks #btn-done-turn, #vault-row,
   #btn-preview-unlock, playUnlock, and playCombat without modifying core logic.
   ========================================================================== */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';

  // Explicit card-ID -> BlockboardModels3D display name map (covers cards.js aliases)
  var CARD_ALIAS = {
    brute: 'Piglin Brute',
    piglin_brute: 'Piglin Brute',
    zpiglin: 'Zombified Piglin',
    zombified_piglin: 'Zombified Piglin',
    camel_husk: 'Camel Husk',
    zombie_nautilus: 'Zombie Nautilus',
    large_slime: 'Large Slime',
    tropical_slime: 'Tropical Slime',
    creaking_heart: 'Creaking Heart',
    small_slime: 'Small Slime'
  };

  var state = {
    enabled: true,
    initialized: false,
    engine: null,
    vaultEngine: null,
    canvas: null,
    hudBar: null,
    hoverTag: null,
    viewport: null,
    lawn: null,
    gameBoard: null,
    savedViewportPos: '',
    savedViewportOverflow: '',
    savedViewportPadding: '',
    savedLawnStyle: '',
    curBiome: null,
    curBoardSize: 0,
    domUnits: {},        // uid -> { gx, gz, hp, atk, cardName, ownerColor }
    tileCoords: {},      // 'gx,gz' -> DOMElement
    lastBoardSig: '',
    observers: [],
    syncRaf: 0,
    wrappedUnlock: false,
    wrappedCombat: false,
    activeMatchId: null,
    activeVaultType: 'trial',
    vaultOverlayBound: false
  };

  function resolveCardName(rawIdOrName) {
    var s = String(rawIdOrName || 'pig').trim();
    var key = s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
    if (CARD_ALIAS[key]) return CARD_ALIAS[key];
    return s.replace(/_/g, ' ');
  }

  function hasWebGL() {
    try {
      var c = document.createElement('canvas');
      return !!(global.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl')));
    } catch (_) {
      return false;
    }
  }

  function canBoot3D() {
    return (
      typeof global.THREE !== 'undefined' &&
      global.BlockboardCore3D &&
      global.BlockboardBiomes3D &&
      global.BlockboardModels3D &&
      global.BlockboardTextures3D &&
      global.BlockboardVaults3D &&
      hasWebGL()
    );
  }

  function parseCssColor(str, fallback) {
    if (!str) return fallback;
    var s = String(str).trim();
    if (s.charAt(0) === '#') return s;
    var m = s.match(/rgb\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (m) {
      var h = function (n) { return ('0' + Math.max(0, Math.min(255, parseInt(n, 10))).toString(16)).slice(-2); };
      return '#' + h(m[1]) + h(m[2]) + h(m[3]);
    }
    return fallback;
  }

  function parseBadgeStats(cardEl) {
    var hp = 1, atk = 0;
    // Match common BLOCKBOARD card stat selectors & fallback text scan
    var atkEl = cardEl.querySelector('.card-atk, .stat-atk, .atk, [data-stat="atk"]');
    var hpEl = cardEl.querySelector('.card-hp, .stat-hp, .hp, [data-stat="hp"]');
    if (atkEl) {
      var av = parseInt(atkEl.textContent, 10);
      if (!isNaN(av)) atk = av;
    }
    if (hpEl) {
      var ht = (hpEl.textContent || '').trim();
      hp = ht.indexOf('\u221e') >= 0 ? '\u221e' : (isNaN(parseInt(ht, 10)) ? 1 : parseInt(ht, 10));
    }
    return { hp: hp, atk: atk };
  }

  function parseCardNameFromEl(cardEl) {
    if (cardEl.dataset.cardId) return resolveCardName(cardEl.dataset.cardId);
    if (cardEl.dataset.card) return resolveCardName(cardEl.dataset.card);
    var nameEl = cardEl.querySelector('.card-name, .name, strong');
    if (nameEl && nameEl.textContent.trim()) return resolveCardName(nameEl.textContent.trim());
    var img = cardEl.querySelector('img[alt]');
    if (img && img.alt.trim()) return resolveCardName(img.alt.trim());
    return 'Pig';
  }

  function detectBiome() {
    if (global.gameState && global.gameState.roomSkin) {
      return global.BlockboardBiomes3D.normalizeBiome(global.gameState.roomSkin);
    }
    if (state.lawn && state.lawn.dataset.skin) {
      return global.BlockboardBiomes3D.normalizeBiome(state.lawn.dataset.skin);
    }
    var gs = document.getElementById('game-screen');
    if (gs) {
      if (gs.classList.contains('bg-brown')) return 'desert';
      if (gs.classList.contains('bg-blue')) return 'snowy';
      if (gs.classList.contains('bg-darkred')) return 'nether';
    }
    return 'garden';
  }

  function isScreenVisible(el) {
    if (!el) return false;
    if (el.classList && el.classList.contains('active')) return true;
    var cs = global.getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden';
  }

  // --------------------------------------------------------------------------
  // UI: Diegetic Hover Tag + Compact Floating 3D Toolbar
  // --------------------------------------------------------------------------
  function ensureHoverTag() {
    if (state.hoverTag) return state.hoverTag;
    var el = document.getElementById('bb3d-hover-tag');
    if (!el) {
      el = document.createElement('div');
      el.id = 'bb3d-hover-tag';
      document.body.appendChild(el);
    }
    state.hoverTag = el;
    return el;
  }

  function updateHoverTag(gx, gz, ev) {
    var tag = ensureHoverTag();
    if (gx === null || gz === null || !state.enabled) {
      tag.style.display = 'none';
      return;
    }
    var found = null;
    for (var uid in state.domUnits) {
      var u = state.domUnits[uid];
      if (u.gx === gx && u.gz === gz) { found = u; break; }
    }
    var label = found
      ? found.cardName.toUpperCase() + '  [' + found.atk + ' ATK / ' + found.hp + ' HP]'
      : 'TILE (' + gx + ',' + gz + ')';
    tag.textContent = label;
    tag.style.display = 'block';
    if (ev) {
      tag.style.left = Math.min(global.innerWidth - 190, ev.clientX + 14) + 'px';
      tag.style.top = Math.max(8, ev.clientY - 26) + 'px';
    }
  }

  function buildToolbar(viewport) {
    var existing = document.getElementById('bb3d-hud-bar');
    if (existing) { state.hudBar = existing; return existing; }

    var bar = document.createElement('div');
    bar.id = 'bb3d-hud-bar';
    bar.style.cssText =
      'position:absolute;top:8px;right:8px;z-index:12;display:flex;gap:4px;flex-wrap:wrap;max-width:96%;pointer-events:auto;';

    function mkBtn(label, title, onClick) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'bb3d-btn';
      b.style.cssText = 'padding:4px 7px;font-size:10px;letter-spacing:0.6px;';
      b.textContent = label;
      b.title = title;
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        onClick(b);
      });
      bar.appendChild(b);
      return b;
    }

    var modeBtn = mkBtn('3D: ON', 'Toggle 3D / 2D Classic Board', function (b) {
      setEnabled(!state.enabled);
      b.textContent = state.enabled ? '3D: ON' : '2D CLASSIC';
      b.classList.toggle('bb3d-btn--emerald', state.enabled);
    });
    modeBtn.classList.add('bb3d-btn--emerald');

    mkBtn('TOP', 'Bird\'s-Eye Camera', function () {
      if (state.engine) state.engine.setBirdsEye();
    });
    mkBtn('CAM', 'Reset Camera', function () {
      if (state.engine) state.engine.resetCamera();
    });
    var skyOrder = ['day', 'crimson', 'night', 'auto'];
    var skyIdx = 0;
    mkBtn('SKY: DAY', 'Cycle Sky Preset', function (b) {
      skyIdx = (skyIdx + 1) % skyOrder.length;
      var s = skyOrder[skyIdx];
      if (state.engine) state.engine.setSky(s);
      b.textContent = 'SKY: ' + s.toUpperCase();
    });
    mkBtn('SFX', 'Toggle 3D Foley Audio', function (b) {
      if (!global.BlockboardAudio3D) return;
      var muted = global.BlockboardAudio3D.toggleMute();
      b.textContent = muted ? 'SFX: OFF' : 'SFX';
      b.classList.toggle('bb3d-btn--active', muted);
    });

    viewport.appendChild(bar);
    state.hudBar = bar;
    return bar;
  }

  // --------------------------------------------------------------------------
  // Canvas Mounting & Visibility Mode
  // --------------------------------------------------------------------------
  function applyLayoutMode() {
    if (!state.viewport || !state.canvas) return;
    if (state.enabled) {
      state.viewport.style.position = 'relative';
      state.viewport.style.overflow = 'hidden';
      state.viewport.style.padding = '0';
      state.canvas.style.display = 'block';
      if (state.lawn) {
        // Keep DOM board alive & clickable underneath for event delegation & MutationObserver
        state.lawn.style.opacity = '0';
        state.lawn.style.pointerEvents = 'none';
        state.lawn.style.position = 'absolute';
        state.lawn.style.inset = '0';
      }
      if (state.engine) {
        setTimeout(function () { if (state.engine) state.engine.resize(); }, 20);
      }
    } else {
      state.canvas.style.display = 'none';
      if (state.hoverTag) state.hoverTag.style.display = 'none';
      state.viewport.style.position = state.savedViewportPos;
      state.viewport.style.overflow = state.savedViewportOverflow;
      state.viewport.style.padding = state.savedViewportPadding;
      if (state.lawn) {
        state.lawn.setAttribute('style', state.savedLawnStyle);
      }
    }
  }

  function setEnabled(flag) {
    state.enabled = !!flag;
    applyLayoutMode();
    if (state.enabled) scheduleSync();
  }

  function toggleMode() {
    setEnabled(!state.enabled);
    return state.enabled;
  }

  function mountCanvas() {
    var viewport = document.querySelector('#game-screen .board-viewport');
    if (!viewport) return null;
    state.viewport = viewport;
    state.lawn = document.getElementById('lawn');
    state.gameBoard = document.getElementById('game-board');
    state.savedViewportPos = viewport.style.position || '';
    state.savedViewportOverflow = viewport.style.overflow || '';
    state.savedViewportPadding = viewport.style.padding || '';
    state.savedLawnStyle = state.lawn ? (state.lawn.getAttribute('style') || '') : '';

    var canvas = document.getElementById('board-3d-canvas');
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.id = 'board-3d-canvas';
      canvas.className = 'bb3d-canvas';
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:2;';
      viewport.insertBefore(canvas, viewport.firstChild);
    }
    state.canvas = canvas;
    buildToolbar(viewport);
    ensureHoverTag();
    return canvas;
  }

  // --------------------------------------------------------------------------
  // Live Sync from DOM (#game-board) or Direct State Object
  // --------------------------------------------------------------------------
  function scheduleSync() {
    if (!state.enabled || !state.engine) return;
    if (state.syncRaf) return;
    state.syncRaf = requestAnimationFrame(function () {
      state.syncRaf = 0;
      syncFromDOM();
    });
  }

  // Called at both match boundaries. This clears the Three.js scene's identity
  // cache as well as its actual meshes, so u_1 in a later match is a new unit.
  function resetMatch(matchId) {
    if (state.syncRaf) {
      cancelAnimationFrame(state.syncRaf);
      state.syncRaf = 0;
    }
    state.activeMatchId = matchId || null;
    state.domUnits = {};
    state.tileCoords = {};
    state.lastBoardSig = '';
    if (state.engine) {
      if (typeof state.engine.resetBoardState === 'function') state.engine.resetBoardState();
      else state.engine.clearUnits();
    }
    scheduleSync();
  }

  function syncFromState(gs) {
    if (!state.engine || !gs || !gs.layout) return false;
    if (gs.matchId && state.activeMatchId !== gs.matchId) resetMatch(gs.matchId);

    var biome = global.BlockboardBiomes3D.normalizeBiome(gs.roomSkin || detectBiome());
    var w = Number(gs.layout.width) || 4;
    var h = Number(gs.layout.height) || w;
    var size = Math.max(w, h);

    if (biome !== state.curBiome || size !== state.curBoardSize) {
      // A new board geometry invalidates old world-space unit placements.
      state.engine.clearUnits();
      state.domUnits = {};
      state.curBiome = biome;
      state.curBoardSize = size;
      state.engine.setBiomeBoard(biome, size);
    }

    var board = state.engine.getBoard();
    var units = Array.isArray(gs.units) ? gs.units : [];
    var seen = {};
    var engineUnits = state.engine.getUnits();

    for (var i = 0; i < units.length; i++) {
      var u = units[i];
      var uid = String(u.uid || (u.x + ',' + u.y));
      seen[uid] = true;
      var cardName = resolveCardName(u.cardId || u.name || 'pig');
      var ownerColor = parseCssColor(u.color, '#2ed86c');
      var hp = (u.cardId === 'creaking' && units.some(function (h) { return h.uid === u.heart; })) ? '\u221e' : u.hp;
      var atk = u.attack !== undefined ? u.attack : 0;
      var prev = state.domUnits[uid];

      // Do not trust the adapter cache alone: if a renderer reset/disposed a
      // mesh, the next authoritative snapshot recreates it instead of silently
      // leaving a unit missing from the board.
      if (!prev || prev.cardName !== cardName || !engineUnits[uid]) {
        state.engine.spawnUnit(uid, cardName, u.x, u.y, {
          ownerColor: ownerColor,
          hp: hp,
          atk: atk
        });
      } else {
        if (prev.gx !== u.x || prev.gz !== u.y) state.engine.moveUnit(uid, u.x, u.y);
        var engUnit = state.engine.getUnits()[uid];
        if (engUnit && engUnit.model && engUnit.model.setStats && (prev.hp !== hp || prev.atk !== atk)) {
          engUnit.model.setStats(hp, atk);
        }
      }
      state.domUnits[uid] = {
        gx: u.x, gz: u.y, hp: hp, atk: atk,
        cardName: cardName, ownerColor: ownerColor
      };
    }

    for (var oldUid in state.domUnits) {
      if (!seen[oldUid]) {
        state.engine.removeUnit(oldUid, false);
        delete state.domUnits[oldUid];
      }
    }

    // The state-derived map is authoritative for 2D and 3D highlights alike.
    // This prevents hover/DOM rebuild timing from leaving random lawn tiles blue.
    var boardEl = state.gameBoard || document.getElementById('game-board');
    var tiles = boardEl ? boardEl.querySelectorAll('.board-tile[data-key]') : [];
    var highlightKinds = typeof global.getBoardHighlightKinds === 'function'
      ? global.getBoardHighlightKinds(gs)
      : null;
    state.tileCoords = {};
    if (board) board.clearHighlights();
    for (var ti = 0; ti < tiles.length; ti++) {
      var tile = tiles[ti];
      var parts = String(tile.dataset.key || '').split(',');
      var gx = parseInt(parts[0], 10);
      var gz = parseInt(parts[1], 10);
      if (isNaN(gx) || isNaN(gz)) continue;
      var key = gx + ',' + gz;
      state.tileCoords[key] = tile;
      if (!board) continue;
      var kind = highlightKinds && highlightKinds[key];
      if (kind === 'move') board.setTileHighlight(gx, gz, 'move');
      else if (kind === 'attack') board.setTileHighlight(gx, gz, 'attack');
      else if (kind === 'spawn') board.setTileHighlight(gx, gz, 'spawn');
      else if (tile.querySelector('[data-uid].selected')) board.setTileHighlight(gx, gz, 'select');
    }
    return true;
  }

  function syncFromDOM() {
    if (!state.engine || !state.enabled) return;
    var currentSnapshot = global.gameState;
    if (currentSnapshot && currentSnapshot.layout && Array.isArray(currentSnapshot.units)) {
      syncFromState(currentSnapshot);
      return;
    }
    var boardEl = state.gameBoard || document.getElementById('game-board');
    if (!boardEl) return;

    var tiles = boardEl.querySelectorAll('.board-tile[data-key]');
    if (!tiles.length) return;

    var maxX = 0, maxY = 0;
    state.tileCoords = {};
    var tileData = [];
    for (var i = 0; i < tiles.length; i++) {
      var el = tiles[i];
      var key = el.dataset.key || '';
      var parts = key.split(',');
      if (parts.length !== 2) continue;
      var gx = parseInt(parts[0], 10);
      var gz = parseInt(parts[1], 10);
      if (isNaN(gx) || isNaN(gz)) continue;
      if (gx > maxX) maxX = gx;
      if (gz > maxY) maxY = gz;
      state.tileCoords[gx + ',' + gz] = el;
      tileData.push({ el: el, gx: gx, gz: gz });
    }

    var size = Math.max(maxX + 1, maxY + 1, 4);
    var biome = detectBiome();
    if (biome !== state.curBiome || size !== state.curBoardSize) {
      state.curBiome = biome;
      state.curBoardSize = size;
      state.engine.setBiomeBoard(biome, size);
      state.domUnits = {};
    }

    var board = state.engine.getBoard();
    if (board) {
      board.clearHighlights('move');
      board.clearHighlights('attack');
      board.clearHighlights('spawn');
      board.clearHighlights('select');
    }

    var seen = {};
    for (var j = 0; j < tileData.length; j++) {
      var td = tileData[j];
      var cls = td.el.classList;
      if (board) {
        if (cls.contains('move-highlight')) board.setTileHighlight(td.gx, td.gz, 'move');
        else if (cls.contains('attack-highlight')) board.setTileHighlight(td.gx, td.gz, 'attack');
        else if (cls.contains('place-highlight')) board.setTileHighlight(td.gx, td.gz, 'spawn');
      }

      var cardEl = td.el.querySelector('[data-uid]');
      if (cardEl) {
        var uid = String(cardEl.dataset.uid);
        seen[uid] = true;
        var isSelected = cardEl.classList.contains('selected');
        if (isSelected && board) board.setTileHighlight(td.gx, td.gz, 'select');

        var ownerColor = parseCssColor(cardEl.style.borderColor || cardEl.style.getPropertyValue('--border'), '#2ed86c');
        var cardName = parseCardNameFromEl(cardEl);
        var stats = parseBadgeStats(cardEl);

        // Prefer authoritative global gameState when available for exact HP/ATK/cardId
        if (global.gameState && Array.isArray(global.gameState.units)) {
          for (var gi = 0; gi < global.gameState.units.length; gi++) {
            var gu = global.gameState.units[gi];
            if (String(gu.uid) === uid) {
              cardName = resolveCardName(gu.cardId || cardName);
              ownerColor = parseCssColor(gu.color, ownerColor);
              stats.atk = gu.attack !== undefined ? gu.attack : stats.atk;
              stats.hp = (gu.cardId === 'creaking' && global.gameState.units.some(function (h) { return h.uid === gu.heart; }))
                ? '\u221e'
                : (gu.hp !== undefined ? gu.hp : stats.hp);
              break;
            }
          }
        }

        var prev = state.domUnits[uid];
        if (!prev || prev.cardName !== cardName) {
          state.engine.spawnUnit(uid, cardName, td.gx, td.gz, {
            ownerColor: ownerColor,
            hp: stats.hp,
            atk: stats.atk
          });
        } else {
          if (prev.gx !== td.gx || prev.gz !== td.gz) {
            state.engine.moveUnit(uid, td.gx, td.gz);
          }
          var eu = state.engine.getUnits()[uid];
          if (eu && eu.model && eu.model.setStats && (prev.hp !== stats.hp || prev.atk !== stats.atk)) {
            eu.model.setStats(stats.hp, stats.atk);
          }
        }
        state.domUnits[uid] = { gx: td.gx, gz: td.gz, hp: stats.hp, atk: stats.atk, cardName: cardName, ownerColor: ownerColor };
      }
    }

    for (var oldUid in state.domUnits) {
      if (!seen[oldUid]) {
        state.engine.removeUnit(oldUid, false);
        delete state.domUnits[oldUid];
      }
    }
  }

  function handleBoardTileClick(gx, gz) {
    // Use the same authoritative action dispatcher as the classic board. Do not
    // synthesize clicks on hidden DOM elements: those can lose selection state
    // and used to open the card inspector during ordinary combat clicks.
    if (typeof global.handleGameBoardTileClick === 'function') {
      global.handleGameBoardTileClick(Number(gx), Number(gz));
      return;
    }

    // Compatibility fallback while the main game script is still initializing.
    var tileEl = state.tileCoords[gx + ',' + gz];
    if (!tileEl) {
      var boardEl = document.getElementById('game-board');
      if (boardEl) tileEl = boardEl.querySelector('.board-tile[data-key="' + gx + ',' + gz + '"]');
    }
    if (tileEl && typeof tileEl.click === 'function') tileEl.click();
  }

  // --------------------------------------------------------------------------
  // Interactive 3D Vault Overlay (works cleanly over #shop-screen or anywhere)
  // --------------------------------------------------------------------------
  function ensureVaultCanvas(overlay) {
    var stage = document.getElementById('bb3d-vault-stage');
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'bb3d-vault-stage';
      stage.style.cssText = 'flex:1;width:min(820px,96vw);min-height:260px;position:relative;margin-bottom:10px;border:4px solid #0b0e12;box-shadow:inset 0 0 0 2px #47556b,0 6px 0 rgba(0,0,0,0.65);background:#121722;';
      var cv = document.createElement('canvas');
      cv.id = 'bb3d-vault-canvas';
      cv.className = 'bb3d-canvas';
      cv.style.cssText = 'width:100%;height:100%;display:block;';
      stage.appendChild(cv);
      overlay.insertBefore(stage, overlay.firstChild);
    }
    return document.getElementById('bb3d-vault-canvas');
  }

  function closeVault() {
    var overlay = document.getElementById('bb3d-vault-overlay');
    if (overlay) overlay.classList.remove('is-open');
    if (state.vaultEngine) {
      state.vaultEngine.destroy();
      state.vaultEngine = null;
    }
  }

  function openVault(vaultType, cards) {
    if (!canBoot3D()) return false;
    var overlay = global.BlockboardVaults3D.ensureOverlay();
    var cv = ensureVaultCanvas(overlay);
    var vType = global.BlockboardVaults3D.normalizeType(vaultType);
    var pal = global.BlockboardVaults3D.VAULT_PALETTES[vType];
    state.activeVaultType = vType;

    var cardList = (Array.isArray(cards) && cards.length ? cards : ['pig', 'cow']).map(function (c) {
      if (typeof c === 'object' && c) return { name: resolveCardName(c.name || c.id), rarity: (c.rarity || 'common').toLowerCase() };
      var def = typeof global.getCardDef === 'function' ? global.getCardDef(c) : null;
      return {
        name: def && def.name ? def.name : resolveCardName(c),
        rarity: def && def.rarity ? String(def.rarity).toLowerCase() : 'common'
      };
    });

    var titleEl = document.getElementById('bb3d-vault-title');
    var subEl = document.getElementById('bb3d-vault-sub');
    var chipsEl = document.getElementById('bb3d-vault-cards');
    var actionBtn = document.getElementById('bb3d-vault-action');
    var closeBtn = document.getElementById('bb3d-vault-close');

    if (titleEl) titleEl.textContent = pal.label.toUpperCase();
    if (subEl) subEl.textContent = 'Click the vault or OPEN VAULT to unlock (' + cardList.length + ' cards).';
    if (chipsEl) chipsEl.innerHTML = '';
    if (actionBtn) {
      actionBtn.textContent = 'OPEN VAULT';
      actionBtn.disabled = false;
    }

    overlay.classList.add('is-open');

    if (state.vaultEngine) {
      state.vaultEngine.destroy();
      state.vaultEngine = null;
    }
    state.vaultEngine = global.BlockboardCore3D.createEngine(cv, {
      skyMode: vType === 'sinister' ? 'crimson' : (vType === 'ominous' ? 'night' : 'day')
    });
    state.vaultEngine.showVault(vType, cardList);

    function stepVault() {
      if (!state.vaultEngine) return;
      var v = state.vaultEngine.getActiveVault();
      if (!v) return;
      if (v.state !== 'open' && v.state !== 'opening') {
        state.vaultEngine.openActiveVault();
        if (actionBtn) actionBtn.textContent = 'REVEAL CARD';
        if (subEl) subEl.textContent = 'Opening... click to pop cards out.';
        return;
      }
      if (v.state === 'opening') return;
      var popped = state.vaultEngine.revealNextVaultCard();
      if (popped) {
        var chip = document.createElement('div');
        chip.className = 'bb3d-reveal-chip';
        chip.dataset.rarity = popped.rarity;
        chip.textContent = popped.name + ' (' + popped.rarity + ')';
        if (chipsEl) chipsEl.appendChild(chip);
        if (popped.remaining > 0) {
          if (subEl) subEl.textContent = popped.remaining + ' card(s) remaining inside.';
          if (actionBtn) actionBtn.textContent = 'NEXT CARD (' + popped.remaining + ')';
        } else {
          if (subEl) subEl.textContent = 'All cards revealed!';
          if (actionBtn) actionBtn.textContent = 'DONE';
        }
      } else {
        closeVault();
      }
    }

    state.vaultEngine.setOnVaultClick(stepVault);
    if (actionBtn) actionBtn.onclick = stepVault;
    if (closeBtn) closeBtn.onclick = closeVault;
    return true;
  }

  // --------------------------------------------------------------------------
  // Safe Hooks for Existing Game Buttons & Global Callbacks
  // --------------------------------------------------------------------------
  function bindDoneTurn() {
    var btn = document.getElementById('btn-done-turn');
    if (!btn || btn.dataset.bb3dBound) return;
    btn.dataset.bb3dBound = '1';
    btn.addEventListener('click', function () {
      btn.classList.remove('bb3d-bell-pulse');
      void btn.offsetWidth;
      btn.classList.add('bb3d-bell-pulse');
      if (global.BlockboardAudio3D) global.BlockboardAudio3D.playBellBounce();
    });
  }

  function bindShopVaultHooks() {
    var previewBtn = document.getElementById('btn-preview-unlock');
    if (previewBtn && !previewBtn.dataset.bb3dBound) {
      previewBtn.dataset.bb3dBound = '1';
      previewBtn.addEventListener('click', function (ev) {
        if (!canBoot3D()) return;
        ev.preventDefault();
        ev.stopImmediatePropagation();
        openVault('trial', ['pig', 'cow', 'allay']);
      }, true);
    }

    // Wrap global playUnlock so real server vault openings show the 3D Vault
    if (!state.wrappedUnlock && typeof global.playUnlock === 'function') {
      var origUnlock = global.playUnlock;
      state.wrappedUnlock = true;
      global.playUnlock = function (vaultId, cardIds) {
        if (canBoot3D() && openVault(vaultId, cardIds)) return;
        return origUnlock.apply(this, arguments);
      };
    }

    // Wrap global playCombat so hits/deaths trigger 3D lunge, hurt-flash, and soul effects
    if (!state.wrappedCombat && typeof global.playCombat === 'function') {
      var origCombat = global.playCombat;
      state.wrappedCombat = true;
      global.playCombat = function (payload) {
        try {
          if (state.engine && state.enabled && payload) {
            if (payload.type === 'hit' && payload.uid) {
              var u = state.engine.getUnits()[String(payload.uid)];
              if (u && u.model) {
                global.BlockboardModels3D.triggerHurtFlash(u.model, 0.28);
                state.engine.addScreenShake(0.18);
                if (global.BlockboardAudio3D) global.BlockboardAudio3D.playHit();
              }
            } else if (payload.type === 'death' && payload.uid) {
              state.engine.spawnSoul(payload.x, payload.y);
              state.engine.removeUnit(String(payload.uid), true);
              delete state.domUnits[String(payload.uid)];
            }
          }
        } catch (_) {}
        return origCombat.apply(this, arguments);
      };
    }
  }

  function observeScreens() {
    if (typeof MutationObserver === 'undefined') return;
    var screenIds = ['game-screen', 'shop-screen', 'main-screen'];
    screenIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      var obs = new MutationObserver(function () {
        if (id === 'game-screen' && isScreenVisible(el)) {
          bindDoneTurn();
          if (state.engine) {
            applyLayoutMode();
            state.engine.resize();
            scheduleSync();
          }
        } else if (id === 'shop-screen' && isScreenVisible(el)) {
          bindShopVaultHooks();
        } else if (id === 'main-screen' && isScreenVisible(el)) {
          closeVault();
        }
      });
      obs.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
      state.observers.push(obs);
    });

    var boardEl = document.getElementById('game-board');
    if (boardEl) {
      var bObs = new MutationObserver(scheduleSync);
      bObs.observe(boardEl, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-uid', 'data-key', 'style'] });
      state.observers.push(bObs);
    }
    var lawnEl = document.getElementById('lawn');
    if (lawnEl) {
      var lObs = new MutationObserver(scheduleSync);
      lObs.observe(lawnEl, { attributes: true, attributeFilter: ['data-skin'] });
      state.observers.push(lObs);
    }
  }

  function init(opts) {
    opts = opts || {};
    if (state.initialized) return true;
    if (!opts.capabilitiesChecked && !canBoot3D()) {
      console.warn('[Blockboard3D] Three.js / WebGL / override modules unavailable; keeping 2D board.');
      return false;
    }

    var canvas = mountCanvas();
    if (!canvas) {
      console.warn('[Blockboard3D] Could not find #game-screen .board-viewport.');
      return false;
    }

    state.engine = global.BlockboardCore3D.createEngine(canvas, {
      skyMode: opts.skyMode || 'day'
    });
    state.curBiome = detectBiome();
    state.curBoardSize = opts.boardSize || 4;
    state.engine.setBiomeBoard(state.curBiome, state.curBoardSize);

    state.engine.setOnTileClick(handleBoardTileClick);
    state.engine.setOnTileHover(function (gx, gz, ev) {
      var b = state.engine.getBoard();
      if (b) {
        b.clearHighlights('hover');
        if (gx !== null && gz !== null) {
          var existing = typeof b.getTileHighlight === 'function' ? b.getTileHighlight(gx, gz) : null;
          if (!existing || existing === 'hover') b.setTileHighlight(gx, gz, 'hover');
        }
      }
      updateHoverTag(gx, gz, ev);
    });

    state.enabled = opts.enabled !== false;
    applyLayoutMode();
    bindDoneTurn();
    bindShopVaultHooks();
    // Retry wrapping late-loaded globals (shop.js / main.js) once window load settles
    setTimeout(bindShopVaultHooks, 400);
    observeScreens();
    scheduleSync();
    state.initialized = true;
    return true;
  }

  function destroy() {
    for (var i = 0; i < state.observers.length; i++) state.observers[i].disconnect();
    state.observers = [];
    if (state.syncRaf) cancelAnimationFrame(state.syncRaf);
    closeVault();
    if (state.engine) {
      state.engine.destroy();
      state.engine = null;
    }
    state.enabled = false;
    state.activeMatchId = null;
    state.domUnits = {};
    state.tileCoords = {};
    applyLayoutMode();
    if (state.canvas && state.canvas.parentNode) state.canvas.parentNode.removeChild(state.canvas);
    if (state.hudBar && state.hudBar.parentNode) state.hudBar.parentNode.removeChild(state.hudBar);
    state.initialized = false;
  }

  global.Blockboard3D = {
    VERSION: VERSION,
    init: init,
    destroy: destroy,
    setEnabled: setEnabled,
    toggleMode: toggleMode,
    getMode: function () { return state.enabled ? '3d' : '2d'; },
    setBiome: function (biomeName, boardSize) {
      if (!state.engine) return;
      state.curBiome = global.BlockboardBiomes3D.normalizeBiome(biomeName);
      if (boardSize) state.curBoardSize = boardSize;
      state.engine.setBiomeBoard(state.curBiome, state.curBoardSize);
      scheduleSync();
    },
    setSky: function (preset) { if (state.engine) state.engine.setSky(preset); },
    resetCamera: function () { if (state.engine) state.engine.resetCamera(); },
    setBirdsEye: function () { if (state.engine) state.engine.setBirdsEye(); },
    syncFromDOM: syncFromDOM,
    syncFromState: syncFromState,
    openVault: openVault,
    closeVault: closeVault,
    resetMatch: resetMatch,
    resolveCardName: resolveCardName,
    getEngine: function () { return state.engine; },
    pickTileAtScreen: function (clientX, clientY) {
      return state.engine && state.engine.pickTileAt ? state.engine.pickTileAt(clientX, clientY) : null;
    },
    projectTileToScreen: function (gx, gz, lift) {
      return state.engine && state.engine.projectTileToScreen ? state.engine.projectTileToScreen(gx, gz, lift) : null;
    },
    getVaultEngine: function () { return state.vaultEngine; },
    getVersion: function () { return VERSION; }
  };

  var bootAttempts = 0;
  function autoBoot() {
    if (state.initialized || bootAttempts >= 20) return;
    bootAttempts++;
    // Wait for the CDN Three.js build and a usable WebGL context before the
    // one-time scene setup. This also avoids a transient empty-board boot.
    if (canBoot3D() && init({ capabilitiesChecked: true })) return;
    global.setTimeout(autoBoot, 250);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', autoBoot);
  } else {
    autoBoot();
  }
  global.addEventListener('load', function () {
    if (!state.initialized) autoBoot();
  });
})(window);
