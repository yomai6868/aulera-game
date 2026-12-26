// UI polish: 8x8 pixel icons (same scale as the skins) and music autostart
(() => {
  const icon = (rows, colour) => makePixelDataURL(rows.split('|'), { K: '#000', C: colour }, 8);
  const note = icon('..KKKKKK|..KCCCCK|..KCKKCK|..KCKKCK|.KKCKKCK|KCCCKCCC|KCCCKCCC|.KKK.KKK', '#38bdf8');
  const key = icon('..KKKK..|.KCCCCK.|.KCKKCK.|.KCCCCK.|..KCCK..|..KCCCK.|..KCCK..|..KCCCK.', '#fde047');
  const sound = document.getElementById('btn-sound');
  sound.innerHTML = `<img class="pixel-icon" src="${note}" alt="">`;
  document.querySelectorAll('section.screen').forEach(screen => {
    if (/join/.test(screen.id) || screen.querySelector('.key-badge')) return;
    const badge = document.createElement('div');
    badge.className = 'key-badge';
    badge.innerHTML = '<span class="key-count">…</span>';
    (screen.querySelector('.game-hud-top') || screen).prepend(badge);
  });
  document.querySelectorAll('.key-badge').forEach(badge => {
    const count = badge.querySelector('.key-count');
    badge.replaceChildren(Object.assign(new Image(), { src: key, className: 'pixel-icon', alt: 'Keys' }), count);
  });

  // try right away, then on the first real interaction (browsers may block sound until then)
  AudioEngine.startMusic();
  ['pointerdown', 'pointerup', 'click', 'keydown', 'touchend'].forEach(type =>
    window.addEventListener(type, () => AudioEngine.startMusic(), true));
})();
