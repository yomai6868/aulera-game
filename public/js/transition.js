// =========================================================================
// TOP-TO-BOTTOM 4x4 BAYER PIXEL DITHER TRANSITION
// =========================================================================
const BAYER4 = [
  [0,  8,  2, 10],
  [12, 4, 14,  6],
  [3, 11,  1,  9],
  [15, 7, 13,  5]
];

let transitioning = false;

function transitionToScreen(targetScreenId) {
  if (transitioning) return;
  transitioning = true;

  const canvas = document.getElementById('transition-canvas');
  const ctx = canvas.getContext('2d');
  const px = 16;
  canvas.width = Math.ceil(window.innerWidth / px);
  canvas.height = Math.ceil(window.innerHeight / px);
  const w = canvas.width;
  const h = canvas.height;

  let progress = 0;
  let phase = 'cover';

  function drawFrame(p, clearing) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#000000';
    for (let y = 0; y < h; y++) {
      const rowNorm = y / Math.max(1, h - 1);
      for (let x = 0; x < w; x++) {
        const threshold = BAYER4[y & 3][x & 3] / 16;
        const wave = p * 1.45 - rowNorm * 0.45;
        const filled = clearing ? (wave < threshold) : (wave >= threshold);
        if (filled) ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function step() {
    progress += 0.075;
    if (phase === 'cover') {
      drawFrame(progress, false);
      if (progress >= 1.15) {
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        document.getElementById(targetScreenId).classList.add('active');
        phase = 'reveal';
        progress = 0;
      }
      requestAnimationFrame(step);
    } else {
      drawFrame(progress, true);
      if (progress >= 1.15) {
        ctx.clearRect(0, 0, w, h);
        transitioning = false;
        return;
      }
      requestAnimationFrame(step);
    }
  }

  requestAnimationFrame(step);
}
