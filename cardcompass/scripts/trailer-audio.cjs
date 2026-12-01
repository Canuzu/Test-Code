// Generates the trailer soundtrack (music + sound effects) as a 44.1 kHz
// stereo WAV, synced to the timings in src/trailer/Trailer.jsx.
//   node scripts/trailer-audio.cjs out.wav
const fs = require('fs');

const SR = 44100;
const DUR = 34.5;
const N = Math.round(SR * DUR);
const L = new Float32Array(N);
const Rch = new Float32Array(N);
const TAU = Math.PI * 2;

// ---- deterministic noise ----------------------------------------------------
let seed = 1234567;
const noise = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };

const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const eInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eBack = (x, s = 1.70158) => (x <= 0 ? 0 : 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2));

function put(i, v, pan = 0) {
  if (i < 0 || i >= N) return;
  const l = Math.cos((pan + 1) * Math.PI / 4); const r = Math.sin((pan + 1) * Math.PI / 4);
  L[i] += v * l * 1.414; Rch[i] += v * r * 1.414;
}

// generic voice: fn(tLocal) -> sample, over [start, start+dur]
function voice(start, dur, fn, pan = 0) {
  const s0 = Math.round(start * SR); const n = Math.round(dur * SR);
  for (let k = 0; k < n; k++) put(s0 + k, fn(k / SR, k), pan);
}
const env = (t, a, d) => (t < a ? t / a : Math.exp(-(t - a) / d));
const adsr = (t, dur, a, r) => (t < a ? t / a : t > dur - r ? Math.max(0, (dur - t) / r) : 1);

// band-limited saw (additive)
function saw(phase, harm = 10) { let s = 0; for (let h = 1; h <= harm; h++) s += Math.sin(phase * h) / h; return s * 0.6; }

// ---- instruments ------------------------------------------------------------
function pad(start, dur, notes, vol = 0.05, bright = 6) {
  notes.forEach((m, ni) => {
    [-0.08, 0, 0.07].forEach((det, di) => {
      const f = midi(m + det); let ph = (noise() + 1) * Math.PI; let lp = 0;
      voice(start, dur, (t) => {
        ph += TAU * f / SR;
        const x = saw(ph, bright);
        lp += (x - lp) * 0.08; // soft low-pass
        return lp * vol * adsr(t, dur, 0.6, 0.8);
      }, (di - 1) * 0.6 + (ni % 2 ? 0.15 : -0.15));
    });
  });
}
function kick(t0, vol = 0.9) {
  let ph = 0;
  voice(t0, 0.45, (t) => { const f = 45 + 95 * Math.exp(-t * 28); ph += TAU * f / SR; return Math.sin(ph) * Math.exp(-t * 7) * vol + (t < 0.004 ? noise() * 0.3 : 0); });
}
function snare(t0, vol = 0.32) {
  let lp = 0; let ph = 0;
  voice(t0, 0.25, (t) => { const n = noise(); lp += (n - lp) * 0.35; ph += TAU * 185 / SR; return ((n - lp) * 0.9 + Math.sin(ph) * 0.4) * Math.exp(-t * 18) * vol; });
}
function hat(t0, vol = 0.12, pan = 0.3) {
  let lp = 0;
  voice(t0, 0.06, (t) => { const n = noise(); lp += (n - lp) * 0.5; return (n - lp) * Math.exp(-t * 70) * vol; }, pan);
}
function bass(t0, dur, m, vol = 0.22) {
  const f = midi(m); let ph = 0; let lp = 0;
  voice(t0, dur, (t) => { ph += TAU * f / SR; const x = saw(ph, 6); lp += (x - lp) * 0.12; return lp * vol * adsr(t, dur, 0.005, 0.05) * (0.6 + 0.4 * Math.exp(-t * 6)); });
}
function pluck(t0, m, vol = 0.07, pan = 0) {
  const f = midi(m); let ph = 0;
  voice(t0, 0.5, (t) => { ph += TAU * f / SR; return (Math.sin(ph) + 0.35 * Math.sin(ph * 2) + 0.12 * Math.sin(ph * 3)) * Math.exp(-t * 9) * vol; }, pan);
}
function bell(t0, m, vol = 0.12, decay = 1.4, pan = 0) {
  const f = midi(m);
  voice(t0, decay * 3, (t) => (Math.sin(TAU * f * t) + 0.5 * Math.sin(TAU * f * 2.76 * t) * Math.exp(-t * 2) + 0.25 * Math.sin(TAU * f * 5.4 * t) * Math.exp(-t * 4)) * env(t, 0.003, decay) * vol, pan);
}
function click(t0, vol = 0.22) {
  voice(t0, 0.05, (t) => (Math.sin(TAU * 2200 * t) * 0.6 + noise() * 0.4) * Math.exp(-t * 160) * vol);
}
function tick(t0, vol = 0.08, f = 3200, pan = 0) {
  voice(t0, 0.02, (t) => (Math.sin(TAU * f * t) * 0.5 + noise() * 0.5) * Math.exp(-t * 400) * vol, pan);
}
function pop(t0, vol = 0.3) {
  let ph = 0;
  voice(t0, 0.18, (t) => { const f = 420 + 900 * (1 - Math.exp(-t * 30)); ph += TAU * f / SR; return Math.sin(ph) * Math.exp(-t * 22) * vol; });
}
function whoosh(t0, dur, vol = 0.22, up = true) {
  let lp = 0; let lp2 = 0;
  voice(t0, dur, (t) => {
    const p = t / dur; const c = up ? 0.02 + 0.3 * p : 0.32 - 0.3 * p;
    const n = noise(); lp += (n - lp) * c; lp2 += (lp - lp2) * c;
    return (lp - lp2 * 0.6) * Math.sin(Math.PI * p) * vol * 3;
  }, 0);
}
function boom(t0, vol = 0.8, len = 1.6) {
  let ph = 0; let lp = 0;
  voice(t0, len, (t) => { const f = 38 + 70 * Math.exp(-t * 9); ph += TAU * f / SR; const n = noise(); lp += (n - lp) * 0.05; return (Math.sin(ph) * 0.9 + lp * 0.8) * Math.exp(-t * 2.6) * vol; });
}
function thud(t0, vol = 0.5) {
  let ph = 0; let lp = 0;
  voice(t0, 0.3, (t) => { const f = 55 + 70 * Math.exp(-t * 30); ph += TAU * f / SR; const n = noise(); lp += (n - lp) * 0.08; return (Math.sin(ph) + lp * 1.5) * Math.exp(-t * 16) * vol; });
}
function riser(t0, dur, vol = 0.12) {
  let lp = 0; let ph = 0;
  voice(t0, dur, (t) => { const p = t / dur; const n = noise(); lp += (n - lp) * (0.02 + 0.4 * p * p); ph += TAU * (200 + 1400 * p * p) / SR; return (lp * 0.8 + Math.sin(ph) * 0.15) * p * p * vol * 2; });
}
function shimmer(t0, dur, vol = 0.05) {
  for (let i = 0; i < 18; i++) bell(t0 + i * (dur / 18), [96, 100, 103, 107, 108][i % 5], vol * (1 - i / 22), 0.5, (i % 2 ? 0.5 : -0.5));
}
function tape(t0, dur, vol = 0.25) {
  let lp = 0;
  voice(t0, dur, (t) => { const n = noise(); lp += (n - lp) * 0.3; const z = 0.5 + 0.5 * Math.sign(Math.sin(TAU * (60 + 40 * t / dur) * t)); return (n - lp) * z * vol * Math.sin(Math.PI * t / dur); });
}

// ---- music --------------------------------------------------------------------
// C major / A minor: Am F C G (bars of 2 s at 120 bpm), groove from 3.75 s
const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
const ROOTS = [45, 41, 48, 43];
const BEAT = 0.5;
const G0 = 3.75;
// intro pad 0 → 3.75
pad(0, 4.2, [57, 64, 69, 72], 0.035, 5);
riser(1.8, 1.95, 0.16);
// groove 3.75 → 25.45, then break, back at 27.0 → 29.6
const grooveOn = (t) => (t >= G0 && t < 25.45) || (t >= 27.0 && t < 29.6);
for (let b = 0; ; b++) {
  const t = G0 + b * BEAT; if (t >= 29.6) break;
  const bar = Math.floor(b / 4); const chord = CHORDS[bar % 4]; const root = ROOTS[bar % 4];
  if (b % 4 === 0) pad(t, 2.05, chord.map((m) => m + 12), t >= 27 ? 0.03 : 0.024, 4);
  if (!grooveOn(t)) continue;
  const intensity = t < 6 ? 0.5 : 1;
  kick(t, 0.62 * intensity);
  if (b % 2 === 1 && t > 6) snare(t, 0.26);
  hat(t + BEAT / 2, 0.1, 0.35);
  if (t > 10) hat(t + BEAT / 4, 0.045, -0.35);
  bass(t, 0.22, root, 0.2 * intensity); bass(t + BEAT / 2, 0.2, root + (b % 4 === 3 ? 7 : 0), 0.16 * intensity);
  if (t > 6) {
    const arp = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 24];
    for (let k = 0; k < 4; k++) pluck(t + k * BEAT / 4, arp[(b * 4 + k) % 4], 0.045, k % 2 ? 0.4 : -0.4);
  }
}
// break before the check (25.45 → 27.0)
pad(25.45, 1.7, [55, 59, 62, 67], 0.03, 5);
riser(25.6, 1.4, 0.18);
// outro: final chord on the logo
pad(29.6, 4.9, [48, 55, 60, 64, 67], 0.04, 5);

// ---- sound effects ------------------------------------------------------------
// 1 · compass
pop(0.08, 0.32); whoosh(0.25, 0.9, 0.12);
for (let i = 0; i < 8; i++) pluck(1.0 + i * 0.1, [69, 72, 76, 79, 81, 84, 88, 91][i], 0.08, (i - 3.5) / 5);
// needle ticks: replicate the needle curve, tick on each tile crossing
{
  const OFFSET = 22.5; const target = 720 + OFFSET + 45 * 1;
  const deg = (t) => -50 + (target + 50) * eBack(seg(t, 2.0, 3.8), 0.9);
  let last = Math.floor((deg(2.0) - OFFSET) / 45);
  for (let t = 2.0; t <= 3.8; t += 0.002) {
    const k = Math.floor((deg(t) - OFFSET) / 45);
    if (k !== last) { tick(t, 0.12, 2600, 0); last = k; }
  }
}
boom(3.75, 0.7, 1.4); bell(3.75, 88, 0.1, 1.2); bell(3.78, 95, 0.06, 1.0, 0.3);
click(4.95);
riser(5.1, 0.8, 0.2); whoosh(5.25, 0.8, 0.3); boom(5.85, 0.45, 0.8);
// 2 · product
shimmer(6.1, 0.9, 0.04);
click(8.22); whoosh(8.35, 0.7, 0.16); pop(9.05, 0.35); bell(9.1, 91, 0.06, 0.4);
click(9.98); whoosh(10.1, 0.5, 0.18);
// 3 · checkout
click(11.45);
[['Max', 12.0, 12.3], ['Mustermann', 12.3, 12.7], ['Kompassweg 7', 12.7, 13.05], ['12345', 13.05, 13.25], ['Kartenstadt', 13.25, 13.55]].forEach(([s, a, b]) => {
  for (let i = 1; i <= s.length; i++) tick(a + (b - a) * (i / s.length) - 0.01, 0.07, 3600 + (i % 3) * 300, (i % 2 ? 0.25 : -0.25));
});
click(13.65); click(14.35);
for (let i = 0; i < 16; i++) tick(14.5 + i * 0.028, 0.05, 3800);
click(15.05); click(15.55);
// "order confirmed" chime
[72, 76, 79, 84].forEach((m, i) => bell(16.02 + i * 0.07, m, 0.11, 0.9, (i - 1.5) / 3));
whoosh(17.15, 0.5, 0.16);
// 4 · packing
whoosh(17.6, 0.6, 0.1, false); thud(18.25, 0.55); thud(18.98, 0.4); tape(19.0, 0.4, 0.22); click(19.45, 0.3); whoosh(19.85, 0.6, 0.2);
// 5 · van: engine follows the speed curve
{
  const D = 6200;
  const world = (t) => D * eInOut(seg(t, 21.3, 25.45));
  let ph = 0; let lp = 0;
  voice(19.9, 6.0, (tl) => {
    const t = 19.9 + tl;
    const v = (world(t + 0.01) - world(t)) / 0.01;
    const arrive = t < 20.8 ? Math.sin(Math.PI * seg(t, 19.9, 20.8)) * 0.6 : 0;
    const level = clamp(0.25 + v / 2600 + arrive) * (t > 25.6 ? Math.max(0, 1 - (t - 25.6) / 0.35) : 1);
    const f = 48 + v / 90 + arrive * 20;
    ph += TAU * f / SR; const n = noise(); lp += (n - lp) * 0.04;
    return (saw(ph, 5) * 0.55 + lp * 1.2) * (0.8 + 0.2 * Math.sin(TAU * 9 * t)) * level * 0.22;
  }, -0.1);
}
thud(21.0, 0.3);
whoosh(25.6, 0.6, 0.12); thud(26.25, 0.5);
// doorbell
bell(26.22, 88, 0.16, 0.9, 0.3); bell(26.5, 84, 0.16, 1.2, 0.3);
// 6 · delivered
boom(27.0, 0.6, 1.3);
[72, 76, 79, 84, 88].forEach((m, i) => bell(27.0 + i * 0.06, m, 0.12, 1.3, (i - 2) / 3));
shimmer(27.1, 1.2, 0.05);
// 7 · outro
whoosh(29.5, 0.6, 0.16); boom(30.0, 0.85, 2.4);
[60, 67, 72, 76, 79].forEach((m, i) => bell(30.02 + i * 0.05, m, 0.1, 2.2, (i - 2) / 3));
shimmer(31.6, 0.9, 0.035);

// ---- master: gentle compression + fade-out, normalise, write ---------------------
let peak = 0;
for (let i = 0; i < N; i++) {
  const t = i / SR;
  const fadeOut = t > 33.2 ? Math.max(0, (DUR - t) / (DUR - 33.2)) : 1;
  const fadeIn = Math.min(1, t / 0.05);
  L[i] = Math.tanh(L[i] * 1.2) * fadeOut * fadeIn; Rch[i] = Math.tanh(Rch[i] * 1.2) * fadeOut * fadeIn;
  peak = Math.max(peak, Math.abs(L[i]), Math.abs(Rch[i]));
}
const gain = 0.89 / (peak || 1);
const buf = Buffer.alloc(44 + N * 4);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVE', 8);
buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  buf.writeInt16LE(Math.round(clamp(L[i] * gain, -1, 1) * 32767), 44 + i * 4);
  buf.writeInt16LE(Math.round(clamp(Rch[i] * gain, -1, 1) * 32767), 46 + i * 4);
}
fs.writeFileSync(process.argv[2] || 'trailer.wav', buf);
console.log('wrote', process.argv[2], (N / SR).toFixed(2) + 's', 'peak', peak.toFixed(2));
