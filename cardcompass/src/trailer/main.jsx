// Trailer entry: renders one frame for a given time t (seconds). The render
// script calls window.__seek(t) for every frame; all CSS animations are paused
// and set to the same clock so every frame is deterministic.
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import '@fontsource-variable/inter/wght.css';
import '@fontsource/poppins/600.css';
import '@fontsource/poppins/700.css';
import '@fontsource/poppins/800.css';
import '../styles/base.css';
import '../styles/product.css';
import '../styles/home.css';
import './trailer.css';
import Trailer, { DURATION } from './Trailer.jsx';

const root = createRoot(document.getElementById('root'));
const params = new URLSearchParams(location.search);
let t = Number(params.get('t') || 0);
// ?portrait=1 → 1080×1920 (Instagram Reels / TikTok)
const portrait = params.get('portrait') === '1';

function draw() {
  flushSync(() => root.render(<Trailer t={t} portrait={portrait} />));
  document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t * 1000; });
}

window.__duration = DURATION;
window.__seek = async (time) => {
  t = time;
  draw();
  await Promise.all([...document.images].map((im) => (im.complete ? 0 : im.decode().catch(() => 0))));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  return true;
};
window.__ready = (async () => {
  await document.fonts.ready;
  // warm the cache for every image the trailer shows later
  const base = import.meta.env.BASE_URL;
  const files = ['cardcompass-logo.png', ...['pokemon', 'one-piece', 'yu-gi-oh', 'magic', 'digimon', 'riftbound', 'cyberpunk'].map((s) => `logos/${s}.webp`)];
  await Promise.all(files.map((f) => { const im = new Image(); im.src = base + f; return im.decode().catch(() => 0); }));
  draw();
  // wait until every logo / product image has loaded
  for (let i = 0; i < 50; i++) {
    const imgs = [...document.images];
    if (imgs.every((im) => im.complete)) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  return true;
})();

// ?play=1 → real-time preview in the browser
if (params.get('play')) {
  const t0 = performance.now() - t * 1000;
  const loop = () => { t = ((performance.now() - t0) / 1000) % DURATION; draw(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
} else {
  draw();
}
