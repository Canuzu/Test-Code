// Renders the CardCompass trailer to MP4 (1920×1080, H.264 + AAC).
//   1. start the dev server:   npx vite --port 4310
//   2. node scripts/render-trailer.cjs <out.mp4> [fps=60] [workers=4] [portrait]
//      ("portrait" renders the 1080×1920 version for Reels / TikTok)
// Each worker renders a contiguous chunk of frames into its own segment;
// the segments are joined and the generated soundtrack is added at the end.
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const PORTRAIT = process.argv[5] === 'portrait';
const URL = (process.env.TRAILER_URL || 'http://localhost:4310/trailer.html') + (PORTRAIT ? '?portrait=1' : '');
const VIEW = PORTRAIT ? { width: 1080, height: 1920 } : { width: 1920, height: 1080 };
const out = path.resolve(process.argv[2] || 'cardcompass-trailer.mp4');
const FPS = Number(process.argv[3] || 60);
const WORKERS = Number(process.argv[4] || 4);
const tmp = fs.mkdtempSync(path.join(path.dirname(out), '.trailer-'));

async function renderChunk(browser, idx, from, to) {
  const page = await browser.newPage({ viewport: VIEW });
  await page.goto(URL, { waitUntil: 'networkidle' });
  await page.evaluate(() => window.__ready);
  const file = path.join(tmp, `seg${idx}.mp4`);
  const ff = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '16', '-pix_fmt', 'yuv420p', '-r', String(FPS), file], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = from; f < to; f++) {
    await page.evaluate((t) => window.__seek(t), f / FPS);
    const jpg = await page.screenshot({ type: 'jpeg', quality: 96 });
    if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - from) % 120 === 0) console.log(`worker ${idx}: frame ${f - from}/${to - from}`);
  }
  ff.stdin.end();
  await new Promise((r, j) => ff.on('close', (c) => (c === 0 ? r() : j(new Error('ffmpeg ' + c)))));
  await page.close();
  return file;
}

(async () => {
  const browser = await chromium.launch();
  const probe = await browser.newPage();
  await probe.goto(URL, { waitUntil: 'networkidle' });
  const duration = await probe.evaluate(() => window.__duration);
  await probe.close();
  const total = Math.round(duration * FPS);
  const per = Math.ceil(total / WORKERS);
  const t0 = Date.now();
  const segs = await Promise.all(Array.from({ length: WORKERS }, (_, i) => renderChunk(browser, i, i * per, Math.min(total, (i + 1) * per))));
  await browser.close();
  console.log(`frames rendered in ${((Date.now() - t0) / 1000).toFixed(0)} s`);

  const wav = path.join(tmp, 'audio.wav');
  execFileSync('node', [path.join(__dirname, 'trailer-audio.cjs'), wav], { stdio: 'inherit' });
  const list = path.join(tmp, 'list.txt');
  fs.writeFileSync(list, segs.map((s) => `file '${s}'`).join('\n'));
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-i', wav,
    '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('wrote', out);
})().catch((e) => { console.error(e); process.exit(1); });
