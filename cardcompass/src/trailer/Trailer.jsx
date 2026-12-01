// CardCompass trailer – landscape (1920×1080) and portrait (1080×1920, for
// Instagram Reels / TikTok). Every visual is a pure function of the time t in
// seconds – no timers – so frames can be rendered one by one. Both formats
// share the timeline and the soundtrack; only the layout (LY) differs.
//  0.0  compass builds up (as on the start page), needle scans → One Piece
//  6.0  One Piece booster → "In den Warenkorb"
// 10.2  checkout: cart → address → payment → confirmation
// 17.4  packing
// 19.8  delivery van drives through the city to the front door
// 26.3  check mark: delivered
// 29.6  pure CardCompass logo
import { ArrowRight, Check, Layers, Lock, Minus, Package, Plus, ShoppingBag, Truck, Home as HomeIcon } from 'lucide-react';
import FranchiseLogo from '../components/FranchiseLogo.jsx';
import ProductVisual from '../components/ProductVisual.jsx';
import { FRANCHISES } from '../lib/demoCatalog.js';
import { logoUrl } from '../lib/logos.js';

export const DURATION = 34.5;
const LOGO = `${import.meta.env.BASE_URL}cardcompass-logo.png`;

// ---- easing helpers -------------------------------------------------------
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, x) => a + (b - a) * x;
const eOut = (x) => 1 - Math.pow(1 - x, 3);
const eIn = (x) => x * x * x;
const eInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eBack = (x, s = 1.70158) => (x <= 0 ? 0 : 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2));
const fade = (t, a, b, c, d) => seg(t, a, b) * (1 - seg(t, c, d)); // in a→b, out c→d
const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const pulse = (t, at, len = 0.16) => { const x = (t - at) / len; return x < 0 || x > 1 ? 0 : Math.sin(x * Math.PI); };

// ---- layouts ------------------------------------------------------------------
const LANDSCAPE = {
  w: 1920, h: 1080, portrait: false, u: 1,
  C: { x: 960, y: 470, size: 620 }, word: { top: 830, size: 64 },
  readout: { left: 650, top: 820, width: 620, k: 15, name: 24, meta: 15, goH: 56, goF: 18 }, rClick: [1218, 906], rFrom: [1560, 1080],
  prod: { cx: 600, cy: 540, pw: 430, card: { left: 1010, top: 220, width: 720, height: 620 }, addW: 430, cartTop: 46, cartPt: [1712, 86], addPt: [1463, 722], from: [1560, 1090] },
  co: { W: { x: 360, y: 140, w: 1200, h: 800 }, k: 1, stacked: false, from: [980, 1090], to: [1000, 1100] },
  pack: { cx: 960, cy: 690, k: 1, text: 860, textSize: 58 },
  van: { s: 1, ww: 1920, wh: 1080, road: 860, van0: 300, house: 1240, G: [470, 790], sun: [1460, 120], cloudTop: 150, cloudGap: 60, back: [180, 420], front: [120, 260], card: { left: 580, top: 70, width: 760 } },
  check: { cy: 430, t1: 640, t1Size: 100, t2: 770, t2Size: 34 },
  outro: { cy: 420, logo: 340, word: 640, size: 120 },
};
const PORTRAIT = {
  w: 1080, h: 1920, portrait: true, u: 1.3,
  C: { x: 540, y: 790, size: 880 }, word: { top: 1340, size: 92 },
  readout: { left: 180, top: 1330, width: 720, k: 15, name: 24, meta: 15, goH: 56, goF: 18 }, rClick: [877, 1376], rFrom: [900, 1960],
  prod: { cx: 540, cy: 520, pw: 460, card: { left: 72, top: 930, width: 720, height: 600 }, addW: 430, cartTop: 150, cartPt: [870, 189], addPt: [661, 1583], from: [900, 1960] },
  co: { W: { x: 40, y: 245, w: 1000, h: 1430 }, k: 904 / 700, stacked: true, from: [560, 1960], to: [560, 1990] },
  pack: { cx: 540, cy: 960, k: 1.35, text: 1300, textSize: 66 },
  van: { s: 0.75, ww: 1440, wh: 2560, road: 2000, van0: 40, house: 800, G: [300, 1930], sun: [1000, 420], cloudTop: 520, cloudGap: 140, back: [380, 1000], front: [220, 560], card: { left: 140, top: 300, width: 800 } },
  check: { cy: 820, t1: 1070, t1Size: 112, t2: 1245, t2Size: 38 },
  outro: { cy: 800, logo: 380, word: 1080, size: 128 },
};

const ACCESSORIES = { slug: '', name: 'Zubehör', short: 'Zubehör', c1: '#c084fc', c2: '#5b00c9', Icon: Layers };
const OP = FRANCHISES.find((f) => f.slug === 'one-piece');
const OP_VISUAL = { kind: 'booster', c1: OP.c1, c2: OP.c2, label: 'One Piece', sub: '12 Karten', logo: logoUrl('one-piece') };

// ---- shared bits ------------------------------------------------------------
function Cursor({ x, y, press = 0, o = 1, touch }) {
  if (touch) {
    // portrait: a finger tap instead of a mouse pointer
    return (
      <span style={{ position: 'absolute', left: x - 34, top: y - 34, width: 68, height: 68, borderRadius: '50%', zIndex: 50, opacity: o,
        background: 'rgba(255,255,255,.55)', border: '3px solid rgba(139,0,255,.55)', boxShadow: '0 8px 20px -6px rgba(20,0,60,.4)', transform: `scale(${1 - press * 0.25})` }} />
    );
  }
  return (
    <svg width="40" height="48" viewBox="0 0 40 48" style={{ position: 'absolute', left: x - 6, top: y - 4, opacity: o, zIndex: 50, transform: `scale(${1 - press * 0.16})`, transformOrigin: '6px 4px', filter: 'drop-shadow(0 6px 10px rgba(20,0,60,.35))' }}>
      <path d="M6 4 L6 38 L15 30 L21 44 L27 41 L21 28 L33 28 Z" fill="#fff" stroke="#14072e" strokeWidth="2.5" strokeLinejoin="round" />
    </svg>
  );
}
// position along waypoints [{t,x,y}] with eased moves; presses = [t,…]
function cursorAt(t, pts, presses = []) {
  let x = pts[0].x; let y = pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]; const b = pts[i];
    if (t >= b.t) { x = b.x; y = b.y; continue; }
    if (t > a.t) { const e = eInOut(seg(t, a.t, b.t)); x = lerp(a.x, b.x, e); y = lerp(a.y, b.y, e); }
    break;
  }
  const press = Math.max(0, ...presses.map((p) => pulse(t, p, 0.18)));
  return { x, y, press };
}
const Ripple = ({ x, y, t, at }) => {
  const p = seg(t, at, at + 0.5);
  if (p <= 0 || p >= 1) return null;
  return <span style={{ position: 'absolute', left: x, top: y, width: 140, height: 140, marginLeft: -70, marginTop: -70, borderRadius: '50%', border: '3px solid rgba(139,0,255,.55)', transform: `scale(${lerp(0.2, 1, eOut(p))})`, opacity: 1 - p, zIndex: 49 }} />;
};

function Rings() {
  const ticks = Array.from({ length: 72 }, (_, i) => i);
  return (
    <svg className="hero-rings" viewBox="0 0 600 600" aria-hidden="true">
      <g className="ring-slow">
        <circle cx="300" cy="300" r="286" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="1.2" />
        {ticks.map((i) => {
          const a = (i / 72) * Math.PI * 2; const long = i % 9 === 0;
          const r1 = long ? 262 : 272; const r2 = 284;
          return <line key={i} x1={300 + Math.cos(a) * r1} y1={300 + Math.sin(a) * r1} x2={300 + Math.cos(a) * r2} y2={300 + Math.sin(a) * r2} stroke="#fff" strokeOpacity={long ? .7 : .3} strokeWidth={long ? 2 : 1} />;
        })}
      </g>
      <g className="ring-rev">
        <circle cx="300" cy="300" r="200" fill="none" stroke="#fff" strokeOpacity=".22" strokeWidth="1" strokeDasharray="2 10" />
        <circle cx="300" cy="300" r="150" fill="none" stroke="#fff" strokeOpacity=".16" strokeWidth="26" />
      </g>
    </svg>
  );
}

function Sparkle({ x, y, s, o }) {
  return (
    <svg width={s} height={s} viewBox="-10 -10 20 20" style={{ position: 'absolute', left: x - s / 2, top: y - s / 2, opacity: o }}>
      <path d="M0 -10 C1.2 -1.2 1.2 -1.2 10 0 C1.2 1.2 1.2 1.2 0 10 C-1.2 1.2 -1.2 1.2 -10 0 C-1.2 -1.2 -1.2 -1.2 0 -10Z" fill="#fff" />
    </svg>
  );
}

/* ======================================================= 1 · compass ===== */
const ITEMS = [...FRANCHISES, ACCESSORIES];
const N = ITEMS.length;
const OFFSET = N % 2 === 0 ? 180 / N : 0;
const angleOf = (i) => OFFSET + (360 / N) * i;
const OPI = ITEMS.findIndex((f) => f.slug === 'one-piece');

function SceneCompass({ t, LY }) {
  if (t > 6.25) return null;
  const { C, readout: RO } = LY;
  const coreS = eBack(seg(t, 0.05, 0.8)); const coreO = seg(t, 0.05, 0.35);
  const faceS = lerp(0.35, 1, eBack(seg(t, 0.3, 1.25), 1.2)); const faceO = seg(t, 0.3, 0.6);
  const ringO = seg(t, 0.7, 1.5); const ringRot = lerp(-120, 0, eOut(seg(t, 0.7, 1.9)));
  const target = 720 + angleOf(OPI);
  let deg = lerp(-50, target, eBack(seg(t, 2.0, 3.8), 0.9));
  if (t > 3.8) deg += 5 * Math.sin((t - 3.8) * 16) * Math.exp(-(t - 3.8) * 4);
  const needleO = seg(t, 1.9, 2.3);
  const nearest = ((Math.round((((deg % 360) + 360) % 360 - OFFSET) / (360 / N)) % N) + N) % N;
  const curI = t >= 3.75 ? OPI : nearest;
  const cur = ITEMS[curI];
  const R = 0.455 * C.size;
  const dx = R * Math.sin((angleOf(OPI) * Math.PI) / 180); const dy = -R * Math.cos((angleOf(OPI) * Math.PI) / 180);
  const zp = eIn(seg(t, 5.15, 6.0));
  const zs = lerp(1, 3.6, zp);
  const outO = 1 - seg(t, 5.75, 6.1);
  const word = fade(t, 1.5, 2.1, 3.9, 4.3);
  const ro = seg(t, 4.0, 4.6) * (1 - seg(t, 5.1, 5.4));
  const cur2 = cursorAt(t, [{ t: 4.25, x: LY.rFrom[0], y: LY.rFrom[1] }, { t: 4.85, x: LY.rClick[0], y: LY.rClick[1] }], [4.95]);
  const curO = fade(t, 4.25, 4.45, 5.05, 5.3);
  const lockPulse = seg(t, 3.8, 4.8);
  return (
    <div className="tr-layer" style={{ opacity: outO }}>
      <div className="hc" style={{ left: C.x - C.size / 2, top: C.y - C.size / 2, width: C.size, '--c1': cur.c1, '--c2': cur.c2, transform: `translate(${-dx * zs * zp}px, ${-dy * zs * zp}px) scale(${zs})`, transformOrigin: '50% 50%', filter: zp > 0.05 ? `blur(${zp * 4}px)` : 'none' }}>
        <div className="hc-box">
          <div className="hero-stage">
            <span className="hc-bezel" style={{ transform: `scale(${faceS})`, opacity: faceO }} />
            <span className="hc-face" style={{ transform: `scale(${faceS})`, opacity: faceO }} />
            <div className="hero-glow" style={{ opacity: faceO }} />
            <div style={{ position: 'absolute', inset: 0, opacity: ringO, transform: `rotate(${ringRot}deg) scale(${faceS})` }}><Rings /></div>
            <div className="hc-rot" style={{ transform: `rotate(${deg}deg)`, opacity: needleO }}>
              <span className="hc-beam" />
              <svg className="hc-needle" viewBox="0 0 600 600">
                <defs>
                  <linearGradient id="trNorth" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0" stopColor="#ffffff" />
                    <stop offset="1" style={{ stopColor: 'color-mix(in srgb, var(--c1) 70%, #fff)' }} />
                  </linearGradient>
                </defs>
                <path d="M300 96 L317 300 L283 300 Z" fill="url(#trNorth)" />
                <path d="M283 300 L317 300 L300 452 Z" fill="#fff" opacity=".22" />
              </svg>
            </div>
            <div style={{ position: 'absolute', inset: 0, zIndex: 3, transform: `scale(${coreS})`, opacity: coreO }}>
              <div className="hero-core"><span className="hero-core-ring" /><img src={LOGO} alt="" width="160" height="160" /></div>
            </div>
            <span className="hc-glass" style={{ opacity: faceO }} />
          </div>
          <div className="hc-points">
            {ITEMS.map((it, i) => {
              const p = seg(t, 1.0 + i * 0.1, 1.5 + i * 0.1);
              const isOp = i === OPI && t >= 3.75;
              return (
                <button key={it.name} type="button" className={`hc-point ${i === curI && t > 2.2 ? 'is-active' : ''}`} style={{ '--a': `${angleOf(i)}deg`, '--i': i, '--R': `${R * lerp(0.45, 1, eOut(p))}px` }}>
                  <span className="hc-point-inner">
                    <span style={{ display: 'block', transform: `scale(${eBack(p, 1.6) * (isOp ? 1 + 0.06 * Math.sin(lockPulse * Math.PI) : 1)})`, opacity: clamp(p * 3) }}>
                      <FranchiseLogo franchise={it} icon={it.Icon} size="lg" />
                    </span>
                  </span>
                  {isOp && lockPulse < 1 && <span style={{ position: 'absolute', left: -90, top: -60, width: 180, height: 120, borderRadius: 30, border: `3px solid ${OP.c1}`, opacity: 1 - lockPulse, transform: `scale(${lerp(0.8, 1.5, lockPulse)})` }} />}
                </button>
              );
            })}
          </div>
        </div>
        <span className="hc-floor" style={{ opacity: faceO }} />
      </div>
      {word > 0 && (
        <div className="tr-brand" style={{ position: 'absolute', left: 0, right: 0, top: LY.word.top, textAlign: 'center', fontSize: LY.word.size, opacity: word, transform: `translateY(${(1 - eOut(seg(t, 1.5, 2.1))) * 24}px)` }}>
          Card<b>Compass</b>
        </div>
      )}
      {ro > 0 && (
        <div className="hc-readout" style={{ left: RO.left, top: RO.top, width: RO.width, opacity: ro, transform: `translateY(${(1 - eOut(seg(t, 4.0, 4.6))) * 30}px) scale(${LY.u})`, '--c1': OP.c1, '--c2': OP.c2 }}>
          <FranchiseLogo franchise={OP} size="md" className="hc-readout-logo" />
          <span className="hc-readout-txt">
            <span className="hc-readout-k" style={{ fontSize: RO.k }}>Kurs auf</span>
            <strong style={{ fontSize: RO.name }}>One Piece</strong>
            <span className="hc-readout-meta" style={{ fontSize: RO.meta }}>5 Produkte · ab 5,49 €</span>
          </span>
          <span className="hc-readout-go" style={{ height: RO.goH, fontSize: RO.goF, transform: `scale(${1 - pulse(t, 4.95, 0.2) * 0.06})` }}>Zum Sortiment <ArrowRight size={20} /></span>
        </div>
      )}
      <Ripple x={LY.rClick[0]} y={LY.rClick[1]} t={t} at={4.98} />
      {curO > 0 && <Cursor {...cur2} o={curO} touch={LY.portrait} />}
    </div>
  );
}

/* ======================================================= 2 · product ===== */
function CartPill({ t, count, o, top, u = 1 }) {
  const pop = pulse(t, 9.05, 0.32);
  return (
    <div className="tr-pill" style={{ position: 'absolute', right: 60, top, opacity: o, transformOrigin: '100% 0', transform: `scale(${u * (1 + pop * 0.08)})` }}>
      <ShoppingBag size={24} color="#8b00ff" /> Warenkorb
      <span style={{ minWidth: 30, height: 30, padding: '0 8px', borderRadius: 999, background: count ? '#8b00ff' : '#ece7f4', color: count ? '#fff' : '#646b80', display: 'grid', placeItems: 'center', fontSize: 16, transform: `scale(${1 + pop * 0.5})` }}>{count}</span>
    </div>
  );
}

function SceneProduct({ t, LY }) {
  if (t < 5.9 || t > 10.6) return null;
  const P = LY.prod; const card = P.card;
  const ph = P.pw * 1.2;
  const o = fade(t, 5.95, 6.3, 10.15, 10.5);
  const exitX = -140 * eIn(seg(t, 10.1, 10.5));
  const pe = seg(t, 6.0, 6.9);
  const added = t >= 8.35;
  const fly = seg(t, 8.35, 9.05);
  const pc = seg(t, 6.3, 7.1);
  const cur = cursorAt(t, [{ t: 7.3, x: P.from[0], y: P.from[1] }, { t: 8.1, x: P.addPt[0], y: P.addPt[1] }, { t: 9.35, x: P.addPt[0], y: P.addPt[1] }, { t: 9.9, x: P.cartPt[0], y: P.cartPt[1] }], [8.22, 9.98]);
  const curO = fade(t, 7.3, 7.5, 10.05, 10.3);
  const bx = lerp(P.cx, P.cartPt[0], eInOut(fly)); const byLin = lerp(P.cy, P.cartPt[1], eInOut(fly));
  const by = byLin - Math.sin(fly * Math.PI) * 260;
  const sparkles = Array.from({ length: 9 }, (_, i) => {
    const a = rnd(i, 2) * Math.PI * 2; const r = (260 + rnd(i, 3) * 120) * (P.pw / 430);
    const tw = Math.max(0, Math.sin(t * 3 + i * 1.7));
    return <Sparkle key={i} x={P.cx + Math.cos(a) * r} y={P.cy + Math.sin(a) * r * 0.85} s={14 + rnd(i, 4) * 22} o={tw * seg(t, 6.6, 7.2) * 0.9} />;
  });
  return (
    <div className="tr-layer" style={{ opacity: o, transform: `translateX(${exitX}px)` }}>
      <div style={{ position: 'absolute', left: P.cx - 520, top: P.cy - 460, width: 1040, height: 920, borderRadius: '50%', background: `radial-gradient(closest-side, ${OP.c1}30, ${OP.c1}10 55%, transparent)` }} />
      <div style={{ position: 'absolute', left: P.cx - 200, top: P.cy + ph / 2 + 60, width: 400, height: 50, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(40,0,80,.28), transparent)', opacity: pe, transform: `scale(${0.9 + 0.08 * Math.sin(t * 1.6)})` }} />
      {sparkles}
      <div style={{ position: 'absolute', left: P.cx - P.pw / 2, top: P.cy - ph / 2 - 20, width: P.pw, height: ph, perspective: 1200 }}>
        <div style={{ width: '100%', height: '100%', transform: `translateY(${(1 - eOut(pe)) * 140 + Math.sin(t * 1.6) * 12}px) rotate(${lerp(-14, 0, eOut(pe))}deg) scale(${lerp(0.55, 1, eBack(pe, 1.4))}) rotateY(${Math.sin(t * 1.1) * 14}deg)`, opacity: clamp(pe * 2) }}>
          <ProductVisual visual={OP_VISUAL} />
        </div>
      </div>
      {fly > 0 && fly < 1 && (
        <div style={{ position: 'absolute', left: bx - 60, top: by - 72, width: 120, height: 144, transform: `scale(${lerp(1, 0.3, fly)}) rotate(${fly * 40}deg)`, zIndex: 40 }}>
          <ProductVisual visual={OP_VISUAL} />
        </div>
      )}
      <div className="tr-card" style={{ left: card.left, top: card.top, width: card.width, height: card.height, opacity: pc, transformOrigin: '0 0', transform: LY.portrait ? `translateY(${(1 - eOut(pc)) * 90}px) scale(${LY.u})` : `translateX(${(1 - eOut(pc)) * 90}px)` }}>
        <div style={{ position: 'absolute', left: 52, top: 52, display: 'flex', alignItems: 'center', gap: 12, fontWeight: 700, fontSize: 18, color: 'var(--ink-2)' }}>
          <FranchiseLogo franchise={OP} size="sm" /> One Piece Card Game
        </div>
        <div className="tr-brand" style={{ position: 'absolute', left: 52, top: 118, right: 40, fontSize: 52, lineHeight: 1.05 }}>One Piece Card Game Booster</div>
        <div className="tr-muted" style={{ position: 'absolute', left: 52, top: 246, fontSize: 22 }}>12 Karten · Englisch · versiegelt</div>
        <div className="tr-brand" style={{ position: 'absolute', left: 52, top: 296, fontSize: 76 }}>5,49 €</div>
        <div style={{ position: 'absolute', left: 52, top: 396, display: 'flex', alignItems: 'center', gap: 10, fontSize: 20, fontWeight: 700, color: '#0f9d58' }}>
          <span style={{ width: 11, height: 11, borderRadius: '50%', background: '#0f9d58' }} /> Lieferbar · Schneller Versand
        </div>
        <div className="tr-btn is-ghost" style={{ position: 'absolute', left: 52, top: 470, width: 170, padding: 0, gap: 26 }}><Minus size={20} /> 1 <Plus size={20} /></div>
        <div className="tr-btn" style={{ position: 'absolute', left: 238, top: 470, width: P.addW, transform: `scale(${1 - pulse(t, 8.22, 0.2) * 0.05})`, background: added ? 'linear-gradient(135deg,#16a34a,#0f9d58)' : undefined, boxShadow: added ? '0 16px 30px -14px rgba(15,157,88,.8)' : undefined }}>
          {added ? <><Check size={24} strokeWidth={3} /> Im Warenkorb</> : <><ShoppingBag size={22} /> In den Warenkorb</>}
        </div>
      </div>
      <CartPill t={t} count={t >= 9.05 ? 1 : 0} o={seg(t, 6.6, 7.0)} top={P.cartTop} u={LY.u} />
      {t > 9.1 && <div className="tr-pill" style={{ position: 'absolute', right: 60, top: P.cartTop + 78 * LY.u, height: 52, fontSize: 17, color: '#0f9d58', opacity: fade(t, 9.1, 9.35, 9.8, 10.05), transformOrigin: '100% 0', transform: `translateY(${(1 - eOut(seg(t, 9.1, 9.35))) * -10}px) scale(${LY.u})` }}><Check size={20} strokeWidth={3} /> Zum Warenkorb hinzugefügt</div>}
      <Ripple x={P.addPt[0]} y={P.addPt[1]} t={t} at={8.25} />
      <Ripple x={P.cartPt[0]} y={P.cartPt[1]} t={t} at={10.0} />
      {curO > 0 && <Cursor {...cur} o={curO} touch={LY.portrait} />}
    </div>
  );
}

/* ====================================================== 3 · checkout ===== */
const STEPS = ['Warenkorb', 'Adresse', 'Zahlung', 'Fertig'];
const typed = (t, a, b, text) => text.slice(0, Math.round(text.length * seg(t, a, b)));
const FIELDS = [
  { l: 'Vorname', v: 'Max', a: 12.0, b: 12.3, x: 0, y: 0, w: 330 },
  { l: 'Nachname', v: 'Mustermann', a: 12.3, b: 12.7, x: 352, y: 0, w: 330 },
  { l: 'Straße & Hausnummer', v: 'Kompassweg 7', a: 12.7, b: 13.05, x: 0, y: 104, w: 682 },
  { l: 'PLZ', v: '12345', a: 13.05, b: 13.25, x: 0, y: 208, w: 200 },
  { l: 'Ort', v: 'Kartenstadt', a: 13.25, b: 13.55, x: 222, y: 208, w: 460 },
];
// points inside the form panel (panel coordinates) → canvas coordinates
const panelPt = (co, px, py) => [co.W.x + 48 + px * co.k, co.W.y + 96 + (74 + py) * co.k];
const CLICK_PTS = [[11.45, 150, 412], [13.65, 180, 432], [14.35, 64, 108], [15.05, 14, 326], [15.55, 240, 412]];

function Panel({ t, a, b, children }) {
  const o = fade(t, a, a + 0.3, b - 0.15, b + 0.1);
  if (o <= 0) return null;
  return <div style={{ position: 'absolute', left: 0, top: 74, width: 700, height: 600, opacity: o, transform: `translateX(${(1 - eOut(seg(t, a, a + 0.4))) * 40}px)` }}>{children}</div>;
}

function SceneCheckout({ t, LY }) {
  if (t < 10.1 || t > 17.45) return null;
  const co = LY.co; const W = co.W;
  const pw = seg(t, 10.2, 10.8);
  const out = seg(t, 17.05, 17.4);
  const step = t < 11.75 ? 0 : t < 13.85 ? 1 : t < 16.0 ? 2 : 3;
  const prog = [0, 0.333, 0.666, 1][step];
  const pay = t >= 14.4;
  const agb = t >= 15.1;
  const loading = t >= 15.6 && t < 16.0;
  const P = (px, py) => panelPt(co, px, py);
  const pt = (tt, px, py) => { const [x, y] = P(px, py); return { t: tt, x, y }; };
  const cur = cursorAt(t, [
    { t: 10.6, x: co.from[0], y: co.from[1] }, pt(11.3, 150, 412),
    pt(13.35, 150, 412), pt(13.6, 180, 432),
    pt(14.2, 64, 108), pt(14.95, 14, 326),
    pt(15.45, 240, 412), { t: 16.3, x: co.to[0], y: co.to[1] },
  ], CLICK_PTS.map((c) => c[0]));
  const curO = fade(t, 10.6, 10.8, 16.1, 16.4);
  const money = (v) => <span style={{ fontWeight: 700, color: 'var(--ink)' }}>{v}</span>;
  return (
    <div className="tr-layer" style={{ opacity: pw * (1 - out) }}>
      <div className="tr-card" style={{ left: W.x, top: W.y, width: W.w, height: W.h, overflow: 'hidden', transform: `translateY(${(1 - eOut(pw)) * 60}px) scale(${lerp(0.94, 1, eOut(pw)) * lerp(1, 0.9, eIn(out))})` }}>
        <div style={{ height: 64, borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 10, padding: '0 24px', background: '#faf8ff' }}>
          {!LY.portrait && ['#ff5f57', '#febc2e', '#28c840'].map((c) => <span key={c} style={{ width: 14, height: 14, borderRadius: '50%', background: c }} />)}
          <span style={{ marginLeft: LY.portrait ? 0 : 24, flex: 1, maxWidth: LY.portrait ? 'none' : 520, height: 38, borderRadius: 12, background: '#fff', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: LY.portrait ? 'center' : 'flex-start', gap: 10, padding: '0 16px', fontSize: LY.portrait ? 19 : 16, color: 'var(--ink-3)' }}><Lock size={16} /> cardcompass.de/kasse</span>
        </div>
        {/* everything below the address bar lives in a 700-wide column, scaled up in portrait */}
        <div style={{ position: 'absolute', left: 48, top: 96, width: co.stacked ? 700 : 1104, height: 1060, transform: `scale(${co.k})`, transformOrigin: '0 0' }}>
          {/* stepper */}
          <div style={{ position: 'absolute', left: 0, top: 0, width: 700, height: 44 }}>
            <div style={{ position: 'absolute', left: 18, right: 18, top: 17, height: 4, borderRadius: 4, background: 'var(--line)' }} />
            <div style={{ position: 'absolute', left: 18, top: 17, height: 4, borderRadius: 4, background: 'var(--brand-grad)', width: `calc((100% - 36px) * ${prog})` }} />
            {STEPS.map((s, i) => (
              <div key={s} style={{ position: 'absolute', left: `calc((100% - 36px) * ${i / 3})`, top: 0, width: 36, display: 'grid', justifyItems: 'center', gap: 6 }}>
                <span style={{ width: 36, height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 15, background: i <= step ? 'var(--violet)' : '#fff', color: i <= step ? '#fff' : 'var(--ink-4)', border: i <= step ? 0 : '2px solid var(--line-2)' }}>{i < step ? <Check size={18} strokeWidth={3} /> : i + 1}</span>
                <span style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', color: i <= step ? 'var(--ink)' : 'var(--ink-4)' }}>{s}</span>
              </div>
            ))}
          </div>

          <Panel t={t} a={10.4} b={11.8}>
            <div className="tr-brand" style={{ fontSize: 36 }}>Dein Warenkorb</div>
            <div style={{ marginTop: 34, display: 'flex', alignItems: 'center', gap: 22, padding: 18, borderRadius: 20, border: '1px solid var(--line)' }}>
              <span style={{ width: 96, height: 112, borderRadius: 14, background: 'var(--bg-tint)', display: 'grid', placeItems: 'center' }}><span style={{ width: 80, height: 96 }}><ProductVisual visual={OP_VISUAL} /></span></span>
              <span style={{ flex: 1 }}><strong style={{ fontSize: 22 }}>One Piece Card Game Booster</strong><br /><span className="tr-muted" style={{ fontSize: 17 }}>Englisch · 12 Karten · Menge 1</span></span>
              <strong className="tr-brand" style={{ fontSize: 28 }}>5,49 €</strong>
            </div>
            <div className="tr-btn" style={{ position: 'absolute', left: 0, top: 380, width: 300, transform: `scale(${1 - pulse(t, 11.45, 0.2) * 0.05})` }}>Zur Kasse <ArrowRight size={22} /></div>
          </Panel>

          <Panel t={t} a={11.8} b={13.9}>
            <div className="tr-brand" style={{ fontSize: 36 }}>Lieferadresse</div>
            <div style={{ position: 'absolute', left: 0, top: 80, width: 700 }}>
              {FIELDS.map((f) => {
                const focus = t >= f.a && t < f.b + 0.1;
                const v = typed(t, f.a, f.b, f.v);
                return (
                  <div key={f.l} style={{ position: 'absolute', left: f.x, top: f.y, width: f.w }}>
                    <div className="tr-label">{f.l}</div>
                    <div className={`tr-field ${focus ? 'is-focus' : ''}`}>{v}{focus && <span className="tr-caret" style={{ opacity: Math.sin(t * 14) > -0.3 ? 1 : 0 }} />}</div>
                  </div>
                );
              })}
            </div>
            <div className="tr-btn" style={{ position: 'absolute', left: 0, top: 400, width: 360, transform: `scale(${1 - pulse(t, 13.65, 0.2) * 0.05})` }}>Weiter zur Zahlung <ArrowRight size={22} /></div>
          </Panel>

          <Panel t={t} a={13.9} b={16.05}>
            <div className="tr-brand" style={{ fontSize: 36 }}>Zahlungsart</div>
            <div style={{ position: 'absolute', left: 0, top: 70, display: 'flex', gap: 14 }}>
              {['Karte', 'PayPal', 'Klarna', 'Apple Pay', 'Google Pay'].map((m, i) => {
                const sel = pay && i === 0;
                return <span key={m} style={{ width: 128, height: 76, borderRadius: 16, display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 18, background: sel ? 'var(--violet-50)' : '#fff', border: sel ? '2.5px solid var(--violet)' : '1.5px solid var(--line-2)', color: sel ? 'var(--violet-600)' : 'var(--ink-2)', transform: `scale(${sel ? 1 + pulse(t, 14.38, 0.25) * 0.05 : 1})` }}>{m}</span>;
              })}
            </div>
            <div style={{ position: 'absolute', left: 0, top: 180, width: 682, display: 'flex', gap: 16, opacity: seg(t, 14.4, 14.6) }}>
              <div style={{ flex: 2 }}><div className="tr-label">Kartennummer</div><div className="tr-field">{typed(t, 14.5, 14.8, '•••• •••• •••• 4242')}</div></div>
              <div style={{ flex: 1 }}><div className="tr-label">Gültig bis</div><div className="tr-field">{typed(t, 14.8, 14.9, '12/28')}</div></div>
              <div style={{ flex: 0.8 }}><div className="tr-label">CVC</div><div className="tr-field">{typed(t, 14.9, 14.95, '•••')}</div></div>
            </div>
            <div style={{ position: 'absolute', left: 0, top: 312, display: 'flex', alignItems: 'center', gap: 14, fontSize: 18, color: 'var(--ink-2)' }}>
              <span style={{ width: 28, height: 28, borderRadius: 8, display: 'grid', placeItems: 'center', background: agb ? 'var(--violet)' : '#fff', border: agb ? 0 : '2px solid var(--line-2)', color: '#fff' }}>{agb && <Check size={18} strokeWidth={3.5} />}</span>
              Ich akzeptiere die AGB und die Widerrufsbelehrung.
            </div>
            <div className="tr-btn" style={{ position: 'absolute', left: 0, top: 380, width: 480, transform: `scale(${1 - pulse(t, 15.55, 0.2) * 0.05})`, opacity: agb ? 1 : 0.55 }}>
              {loading ? <><span style={{ width: 22, height: 22, borderRadius: '50%', border: '3px solid rgba(255,255,255,.4)', borderTopColor: '#fff', transform: `rotate(${t * 720}deg)` }} /> Zahlung wird bestätigt …</> : <>Zahlungspflichtig bestellen</>}
            </div>
          </Panel>

          <Panel t={t} a={16.0} b={17.6}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
              <span style={{ width: 84, height: 84, borderRadius: 26, display: 'grid', placeItems: 'center', background: 'var(--brand-grad)', color: '#fff', transform: `scale(${eBack(seg(t, 16.0, 16.5))})`, boxShadow: '0 16px 30px -12px rgba(139,0,255,.7)' }}><Package size={40} /></span>
              <span><span className="tr-brand" style={{ fontSize: 40, display: 'block' }}>Danke, Max!</span><span className="tr-muted" style={{ fontSize: 21 }}>Deine Bestellung ist eingegangen.</span></span>
            </div>
            <div style={{ marginTop: 34, display: 'inline-flex', alignItems: 'center', gap: 12, height: 52, padding: '0 20px', borderRadius: 14, background: 'var(--violet-50)', border: '1px solid var(--violet-200)', fontSize: 19, fontWeight: 700, color: 'var(--violet-600)' }}>Bestellnummer CC-2026-0042</div>
            <div style={{ marginTop: 46, display: 'flex', alignItems: 'center', gap: 0 }}>
              {['Bestellt', 'Verpackt', 'Unterwegs', 'Zugestellt'].map((s, i) => (
                <span key={s} style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ display: 'grid', justifyItems: 'center', gap: 8, width: 96 }}>
                    <span style={{ width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', background: i === 0 ? '#0f9d58' : '#fff', border: i === 0 ? 0 : '2px solid var(--line-2)', color: '#fff' }}>{i === 0 && <Check size={17} strokeWidth={3.5} />}</span>
                    <span style={{ fontSize: 15, fontWeight: 700, color: i === 0 ? 'var(--ink)' : 'var(--ink-4)' }}>{s}</span>
                  </span>
                  {i < 3 && <span style={{ width: 70, height: 3, borderRadius: 3, background: 'var(--line-2)', marginBottom: 28 }} />}
                </span>
              ))}
            </div>
          </Panel>

          {/* order summary: right column (landscape) or below the form (portrait) */}
          <div style={{ position: 'absolute', left: co.stacked ? 0 : 752, top: co.stacked ? 600 : 0, width: co.stacked ? 700 : 352, padding: 28, borderRadius: 22, background: '#faf8ff', border: '1px solid var(--line)' }}>
            <div className="tr-brand" style={{ fontSize: 24 }}>Bestellübersicht</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 22 }}>
              <span style={{ width: 60, height: 72 }}><ProductVisual visual={OP_VISUAL} /></span>
              <span style={{ fontSize: 16, lineHeight: 1.3 }}>One Piece Card Game Booster<br /><span className="tr-muted">1 × 5,49 €</span></span>
            </div>
            <div style={{ display: 'grid', gap: 12, marginTop: 24, fontSize: 18, color: 'var(--ink-3)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>Zwischensumme {money('5,49 €')}</div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>Versand {money('5,49 €')}</div>
              <div style={{ height: 1, background: 'var(--line)', margin: '6px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', color: 'var(--ink)', fontWeight: 700 }}>Gesamt <span className="tr-brand" style={{ fontSize: 34 }}>10,98 €</span></div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 22, fontSize: 15, color: 'var(--ink-3)' }}><Lock size={16} /> Sicher bezahlen über Stripe</div>
          </div>
        </div>
      </div>
      {CLICK_PTS.map(([at, px, py]) => { const [x, y] = P(px, py); return <Ripple key={at} x={x} y={y} t={t} at={at + 0.03} />; })}
      {curO > 0 && <Cursor {...cur} o={curO} touch={LY.portrait} />}
    </div>
  );
}

/* ======================================================= 4 · packing ===== */
function Box({ w = 420, lid = 1, tape = 0, label = 0, open = 0 }) {
  // front view of a shipping box; lid: 0 = above (open) … 1 = closed
  const h = w * 0.62;
  return (
    <div style={{ position: 'relative', width: w, height: h }}>
      {open > 0 && <div style={{ position: 'absolute', left: w * 0.04, right: w * 0.04, top: -w * 0.06, height: w * 0.1, background: '#8c5f34', borderRadius: '6px 6px 0 0', opacity: open }} />}
      <div style={{ position: 'absolute', inset: 0, borderRadius: 10, background: 'linear-gradient(180deg,#e2b47f,#cf9a62)', boxShadow: 'inset -18px 0 0 rgba(120,70,20,.16), 0 30px 50px -26px rgba(60,30,0,.55)' }} />
      <img src={LOGO} alt="" style={{ position: 'absolute', left: w * 0.07, top: h * 0.12, width: w * 0.16, opacity: 0.55, mixBlendMode: 'multiply' }} />
      <div style={{ position: 'absolute', left: w * 0.25, top: h * 0.2, fontFamily: 'var(--font-brand)', fontWeight: 800, fontSize: w * 0.07, color: 'rgba(70,35,0,.55)' }}>CardCompass</div>
      {label > 0 && (
        <div style={{ position: 'absolute', right: w * 0.07, bottom: h * 0.1, width: w * 0.34, height: h * 0.4, background: '#fff', borderRadius: 6, padding: w * 0.02, boxShadow: '0 4px 10px rgba(0,0,0,.15)', transform: `scale(${lerp(1.5, 1, eOut(label))}) rotate(${lerp(-12, -3, eOut(label))}deg)`, opacity: clamp(label * 3), fontSize: w * 0.03, lineHeight: 1.3, color: '#14072e' }}>
          <b>An:</b> Max Mustermann<br />Kompassweg 7<br />12345 Kartenstadt
          <div style={{ marginTop: w * 0.015, height: w * 0.05, background: 'repeating-linear-gradient(90deg,#14072e 0 2px,transparent 2px 4px,#14072e 4px 7px,transparent 7px 9px)' }} />
        </div>
      )}
      {/* lid */}
      <div style={{ position: 'absolute', left: -w * 0.03, right: -w * 0.03, top: -w * 0.07, height: w * 0.12, borderRadius: 10, background: 'linear-gradient(180deg,#ecc08b,#d9a56b)', boxShadow: '0 8px 14px -8px rgba(60,30,0,.5)', transform: `translateY(${(1 - lid) * -w * 0.9}px) rotate(${(1 - lid) * -8}deg)`, opacity: clamp(lid * 4) }} />
      {tape > 0 && <div style={{ position: 'absolute', left: '50%', top: -w * 0.075, width: w * 0.16, height: lerp(0, h * 0.62, eOut(tape)), translate: '-50% 0', background: 'linear-gradient(90deg,#7a00e6,#a63dff)', borderRadius: 4, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,.25)' }} />}
    </div>
  );
}

function ScenePacking({ t, LY }) {
  if (t < 17.1 || t > 20.6) return null;
  const K = LY.pack; const V = LY.van;
  const o = seg(t, 17.4, 17.65);
  const drop = seg(t, 17.6, 18.25);
  const lid = eBack(seg(t, 18.5, 19.0), 1.4);
  const tape = seg(t, 19.0, 19.4);
  const label = seg(t, 19.3, 19.55);
  const go = eInOut(seg(t, 19.85, 20.55));
  const squash = pulse(t, 18.25, 0.25) * 0.05 + pulse(t, 19.0, 0.2) * 0.04;
  // hand-off point to the van scene (its world coordinates × its scale)
  const bx = lerp(K.cx, V.G[0] * V.s, go); const by = lerp(K.cy, V.G[1] * V.s, go); const bs = lerp(K.k, 0.38 * V.s, go);
  const fadeOut = 1 - seg(t, 20.45, 20.6);
  return (
    <div className="tr-layer" style={{ opacity: o * fadeOut }}>
      <div className="tr-brand" style={{ position: 'absolute', left: 0, right: 0, top: K.text, textAlign: 'center', fontSize: K.textSize, opacity: fade(t, 17.4, 17.8, 19.6, 19.9) }}>Wird <b>verpackt</b> …</div>
      <div style={{ position: 'absolute', left: bx - 210, top: by - 130, width: 420, height: 260, transform: `scale(${bs * (1 + squash)}, ${bs * (1 - squash)})`, transformOrigin: '50% 100%' }}>
        {/* pack falling into the open box */}
        {drop < 1 && (
          <div style={{ position: 'absolute', left: 210 - 90, top: lerp(-620, 40, eIn(drop)), width: 180, height: 216, transform: `rotate(${lerp(-18, 4, drop)}deg)`, zIndex: 0 }}>
            <ProductVisual visual={OP_VISUAL} />
          </div>
        )}
        <div style={{ position: 'relative', zIndex: 1 }}><Box w={420} lid={lid} tape={tape} label={label} open={1 - seg(t, 18.5, 18.7)} /></div>
      </div>
    </div>
  );
}

/* ========================================================== 5 · van ====== */
const D = 6200;
const worldAt = (t) => D * eInOut(seg(t, 21.3, 25.45));
function Van({ x, road, wheelDeg, tilt, bob }) {
  return (
    <svg width="600" height="300" viewBox="0 0 600 300" style={{ position: 'absolute', left: x, top: road - 262 + bob, transform: `rotate(${tilt}deg)`, transformOrigin: '50% 90%', overflow: 'visible' }}>
      <ellipse cx="300" cy="268" rx="270" ry="14" fill="rgba(20,0,40,.25)" />
      {/* body */}
      <path d="M30 70 Q30 40 60 40 L390 40 Q420 40 440 62 L520 140 Q560 148 566 182 L566 228 Q566 244 550 244 L40 244 Q30 244 30 230 Z" fill="#ffffff" stroke="#e3d9f6" strokeWidth="3" />
      <path d="M30 196 L566 196 L566 228 Q566 244 550 244 L40 244 Q30 244 30 230 Z" fill="url(#vanStripe)" />
      <defs>
        <linearGradient id="vanStripe" x1="0" x2="1"><stop offset="0" stopColor="#5b00c9" /><stop offset="1" stopColor="#a63dff" /></linearGradient>
        <linearGradient id="vanGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#c7b8ff" /><stop offset="1" stopColor="#3b2370" /></linearGradient>
      </defs>
      {/* cab window */}
      <path d="M408 66 L500 140 L410 140 Z" fill="url(#vanGlass)" />
      <rect x="396" y="66" width="8" height="74" fill="#e3d9f6" />
      {/* door lines + handle */}
      <path d="M395 52 L395 238" stroke="#e3d9f6" strokeWidth="3" />
      <rect x="370" y="150" width="18" height="6" rx="3" fill="#cfc2ea" />
      <path d="M60 52 L60 238" stroke="#efe9fb" strokeWidth="2" />
      {/* brand */}
      <image href={LOGO} x="74" y="80" width="84" height="84" />
      <text x="168" y="128" fontFamily="Poppins" fontWeight="800" fontSize="34" fill="#14072e" letterSpacing="-1">Card<tspan fill="#8b00ff">Compass</tspan></text>
      <text x="170" y="158" fontFamily="Inter" fontWeight="600" fontSize="16" fill="#646b80">Trading Cards · Schneller Versand</text>
      {/* lights */}
      <rect x="548" y="160" width="18" height="16" rx="5" fill="#ffd166" />
      <rect x="30" y="150" width="10" height="26" rx="4" fill="#ff4d6d" />
      {/* wheels */}
      {[140, 460].map((cx) => (
        <g key={cx} transform={`translate(${cx} 244)`}>
          <circle r="46" fill="#1b1430" />
          <circle r="27" fill="#d9d2e8" />
          <g transform={`rotate(${wheelDeg})`}>
            {[0, 72, 144, 216, 288].map((a) => <rect key={a} x="-3" y="-24" width="6" height="18" rx="3" fill="#8f86a8" transform={`rotate(${a})`} />)}
          </g>
          <circle r="7" fill="#8b00ff" />
        </g>
      ))}
    </svg>
  );
}

function Skyline({ off, color, win, base, seed, h0, h1, w0, w1, ww, wh }) {
  const out = [];
  let x = 0; let i = 0;
  while (x < 4200) {
    const w = w0 + rnd(seed + i, 1) * (w1 - w0); const h = h0 + rnd(seed + i, 2) * (h1 - h0);
    out.push({ x, w, h, i });
    x += w + 18 + rnd(seed + i, 3) * 30; i++;
  }
  const span = x;
  const shift = -(((off % span) + span) % span);
  const draw = (dx) => out.map((b) => (
    <g key={`${dx}-${b.i}`}>
      <rect x={b.x + dx + shift} y={base - b.h} width={b.w} height={b.h} rx="8" fill={color} />
      {win && Array.from({ length: Math.floor((b.h - 30) / 46) }, (_, r) => Array.from({ length: Math.floor((b.w - 20) / 34) }, (_, c) => (
        <rect key={`${r}-${c}`} x={b.x + dx + shift + 16 + c * 34} y={base - b.h + 22 + r * 46} width="16" height="22" rx="3" fill={win} opacity={rnd(b.i * 7 + r, c) > 0.35 ? 1 : 0.35} />
      )))}
    </g>
  ));
  return <svg width={ww} height={wh} style={{ position: 'absolute', inset: 0 }}>{draw(0)}{draw(span)}</svg>;
}

function House({ x, road }) {
  return (
    <svg width="560" height="460" viewBox="0 0 560 460" style={{ position: 'absolute', left: x, top: road - 470 }}>
      <path d="M20 170 L280 30 L540 170 Z" fill="#6d28d9" />
      <rect x="50" y="160" width="460" height="290" fill="#fff" stroke="#e3d9f6" strokeWidth="4" />
      <rect x="380" y="60" width="44" height="80" fill="#5b21b6" />
      <rect x="90" y="210" width="110" height="96" rx="8" fill="#e9e1fb" stroke="#d4b0ff" strokeWidth="4" />
      <rect x="360" y="210" width="110" height="96" rx="8" fill="#e9e1fb" stroke="#d4b0ff" strokeWidth="4" />
      <rect x="230" y="250" width="100" height="200" rx="10" fill="#8b00ff" />
      <circle cx="312" cy="352" r="6" fill="#ffd166" />
      <rect x="210" y="440" width="140" height="14" rx="5" fill="#cfc2ea" />
      <circle cx="40" cy="410" r="40" fill="#7cc79a" /><circle cx="520" cy="420" r="34" fill="#7cc79a" />
    </svg>
  );
}

function SceneVan({ t, LY }) {
  if (t < 19.8 || t > 30.4) return null;
  const V = LY.van; const RY = V.road;
  const o = seg(t, 19.9, 20.4) * (1 - seg(t, 29.7, 30.2));
  const w = worldAt(t);
  const v = (worldAt(t + 0.02) - w) / 0.02; // px/s
  const enter = eOut(seg(t, 19.95, 20.75));
  const vanX = lerp(-720, V.van0, enter) + 70 * Math.sin(Math.PI * seg(t, 21.3, 25.45));
  const wheelDeg = (w + vanX) * 1.25;
  const accel = (worldAt(t + 0.05) - 2 * w + worldAt(t - 0.05)) / 0.0025;
  const bob = Math.sin(t * 26) * Math.min(3, v / 600) + (enter < 1 ? Math.sin(t * 30) * 2 : 0);
  const houseX = V.house + (D - w);
  const load = seg(t, 20.55, 21.05);
  const hop = seg(t, 25.6, 26.25);
  const hx = lerp(vanX + 470, houseX + 280, hop); const hy = lerp(RY - 120, RY - 66, hop) - Math.sin(hop * Math.PI) * 220;
  const progress = seg(t, 21.3, 25.45);
  const cardO = fade(t, 20.9, 21.3, 25.5, 25.9);
  return (
    <div className="tr-layer" style={{ opacity: o, background: 'linear-gradient(180deg,#efe7ff 0%,#faf7ff 60%,#fff 100%)' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: V.ww, height: V.wh, transform: `scale(${V.s})`, transformOrigin: '0 0' }}>
        <div style={{ position: 'absolute', left: V.sun[0] - w * 0.02, top: V.sun[1], width: 220, height: 220, borderRadius: '50%', background: 'radial-gradient(circle,#fff6d6,rgba(255,214,102,.35) 55%,transparent 70%)' }} />
        {[0, 1, 2].map((i) => <div key={i} style={{ position: 'absolute', left: ((300 + i * 700 - w * 0.06) % 2400 + 2400) % 2400 - 300, top: V.cloudTop + i * V.cloudGap, width: 260, height: 70, borderRadius: 999, background: '#fff', opacity: 0.9, boxShadow: '60px -20px 0 -6px #fff, 120px 0 0 -10px #fff' }} />)}
        <Skyline off={w * 0.18} color="#e6dcfa" win="#f5f0ff" base={RY - 30} seed={10} h0={V.back[0]} h1={V.back[1]} w0={120} w1={220} ww={V.ww} wh={V.wh} />
        <Skyline off={w * 0.45} color="#cdbcf2" win="#e9e1fb" base={RY - 30} seed={40} h0={V.front[0]} h1={V.front[1]} w0={150} w1={260} ww={V.ww} wh={V.wh} />
        {/* sidewalk + road */}
        <div style={{ position: 'absolute', left: 0, right: 0, top: RY - 40, height: 40, background: '#e8e1f5' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: RY, bottom: 0, background: 'linear-gradient(180deg,#2c2440,#221b33)' }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: RY + 100, height: 10, backgroundImage: 'repeating-linear-gradient(90deg,#fff 0 70px,transparent 70px 150px)', backgroundPositionX: `${-w % 150}px`, opacity: 0.85 }} />
        {/* lamp posts */}
        {Array.from({ length: 6 }, (_, i) => { const lx = ((i * 520 - w) % 3120 + 3120) % 3120 - 200; return <div key={i} style={{ position: 'absolute', left: lx, top: RY - 300, width: 10, height: 262, background: '#9d8fc2', borderRadius: 6, boxShadow: '-26px -4px 0 -2px #9d8fc2' }}><span style={{ position: 'absolute', left: -34, top: -10, width: 44, height: 18, borderRadius: 9, background: '#ffe8a3' }} /></div>; })}
        <House x={houseX} road={RY} />
        {/* speed lines */}
        {v > 300 && Array.from({ length: 6 }, (_, i) => <div key={i} style={{ position: 'absolute', left: vanX - 160 - rnd(i, 5) * 200, top: RY - 220 + i * 30, width: 140 + rnd(i, 6) * 120, height: 4, borderRadius: 4, background: 'rgba(139,0,255,.35)', opacity: Math.min(1, v / 2500) }} />)}
        {/* box is loaded into the van (drawn first, so the van covers it) */}
        {load > 0 && load < 1 && <div style={{ position: 'absolute', left: lerp(V.G[0], vanX + 200, eInOut(load)) - 80, top: lerp(V.G[1], RY - 160, eInOut(load)) - 50, transform: `scale(${lerp(0.38, 0.26, load)})`, transformOrigin: '50% 50%', opacity: 1 - seg(load, 0.85, 1) }}><Box w={420} lid={1} tape={1} label={1} /></div>}
        <Van x={vanX} road={RY} wheelDeg={wheelDeg} tilt={clamp(-accel / 9000, -1.6, 1.6)} bob={bob} />
        {hop > 0 && <div style={{ position: 'absolute', left: hx - 84, top: hy - 60, width: 420, transform: `scale(.4) rotate(${Math.sin(hop * Math.PI) * -10}deg)`, transformOrigin: '0 0' }}><Box w={420} lid={1} tape={1} label={1} /></div>}
        {/* doorbell */}
        {[0, 1].map((k) => { const p = seg(t, 26.2 + k * 0.18, 26.75 + k * 0.18); return p > 0 && p < 1 ? <span key={k} style={{ position: 'absolute', left: houseX + 330, top: RY - 300, width: 80, height: 80, marginLeft: -40, marginTop: -40, borderRadius: '50%', border: '4px solid #8b00ff', transform: `scale(${lerp(0.3, 1.6, p)})`, opacity: 1 - p }} /> : null; })}
      </div>
      {/* route card (screen space) */}
      {cardO > 0 && (
        <div className="tr-pill" style={{ position: 'absolute', left: V.card.left, top: V.card.top, width: V.card.width, height: 88, padding: '0 28px', gap: 20, opacity: cardO, transformOrigin: '50% 0', transform: `translateY(${(1 - eOut(seg(t, 20.9, 21.3))) * -20}px) scale(${LY.u})` }}>
          <Truck size={30} color="#8b00ff" />
          <span style={{ display: 'grid', gap: 10, flex: 1 }}>
            <span style={{ display: 'flex', justifyContent: 'space-between', fontSize: 19 }}><span>{progress < 0.97 ? 'Unterwegs zu dir' : 'Gleich da!'}</span><span className="tr-muted" style={{ fontWeight: 600 }}>Kompassweg 7</span></span>
            <span style={{ position: 'relative', height: 8, borderRadius: 8, background: 'var(--line)' }}><span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${progress * 100}%`, borderRadius: 8, background: 'var(--brand-grad)' }} /></span>
          </span>
          <HomeIcon size={30} color="#8b00ff" />
        </div>
      )}
    </div>
  );
}

/* ======================================================= 6 · delivered ==== */
function SceneCheck({ t, LY }) {
  if (t < 26.3 || t > 30.4) return null;
  const K = LY.check;
  const veil = fade(t, 26.35, 26.75, 29.7, 30.15);
  const ring = eOut(seg(t, 26.5, 27.0));
  const fill = eBack(seg(t, 26.95, 27.3), 1.8);
  const tick = eOut(seg(t, 27.05, 27.45));
  const txt = seg(t, 27.25, 27.7);
  const cx = LY.w / 2; const cy = K.cy;
  const confetti = Array.from({ length: 46 }, (_, i) => {
    const dt = t - 27.05; if (dt < 0 || dt > 2.8) return null;
    const a = rnd(i, 1) * Math.PI * 2; const sp = 600 + rnd(i, 2) * 900;
    const x = cx + Math.cos(a) * sp * dt * Math.exp(-dt * 0.9);
    const y = cy + Math.sin(a) * sp * dt * Math.exp(-dt * 0.9) + 420 * dt * dt;
    const hue = ['#ff7ad9', '#38e1ff', '#ffd166', '#8b00ff', '#7cf5c4', '#ff4d4d'][i % 6];
    return <span key={i} style={{ position: 'absolute', left: x, top: y, width: 26, height: 36, borderRadius: 5, background: `linear-gradient(135deg, ${hue}, #fff 60%, ${hue})`, transform: `rotate(${(rnd(i, 3) - 0.5) * 900 * dt}deg) rotateY(${dt * 500 * rnd(i, 4)}deg)`, opacity: 1 - seg(dt, 2.0, 2.8), boxShadow: '0 4px 10px rgba(20,0,60,.2)' }} />;
  });
  return (
    <div className="tr-layer" style={{ opacity: veil }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(251,249,255,.72)', backdropFilter: 'blur(8px)' }} />
      <div style={{ position: 'absolute', left: cx - 330, top: cy - 330, width: 660, height: 660, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(139,0,255,.25), transparent)', transform: `scale(${0.8 + fill * 0.2})` }} />
      <svg width="320" height="320" viewBox="0 0 320 320" style={{ position: 'absolute', left: cx - 160, top: cy - 160 }}>
        <defs><linearGradient id="okG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#b14dff" /><stop offset=".5" stopColor="#8b00ff" /><stop offset="1" stopColor="#5b00c9" /></linearGradient></defs>
        <circle cx="160" cy="160" r="120" fill="url(#okG)" transform={`translate(160 160) scale(${fill}) translate(-160 -160)`} />
        <circle cx="160" cy="160" r="146" fill="none" stroke="#8b00ff" strokeWidth="8" strokeLinecap="round" strokeDasharray="918" strokeDashoffset={918 * (1 - ring)} transform="rotate(-90 160 160)" opacity=".9" />
        <path d="M104 164 L144 204 L218 124" fill="none" stroke="#fff" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="200" strokeDashoffset={200 * (1 - tick)} />
      </svg>
      {confetti}
      <div className="tr-brand" style={{ position: 'absolute', left: 0, right: 0, top: K.t1, textAlign: 'center', fontSize: K.t1Size, opacity: txt, transform: `translateY(${(1 - eOut(txt)) * 30}px)` }}>Zugestellt!</div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: K.t2, textAlign: 'center', fontSize: K.t2Size, color: 'var(--ink-3)', opacity: seg(t, 27.5, 27.9) }}>Deine Karten sind angekommen.</div>
    </div>
  );
}

/* ========================================================= 7 · outro ===== */
function SceneOutro({ t, LY }) {
  if (t < 29.55) return null;
  const K = LY.outro; const cx = LY.w / 2; const S = K.logo;
  const o = seg(t, 29.6, 30.1);
  const ls = eBack(seg(t, 30.0, 30.85), 1.5);
  const wp = eOut(seg(t, 30.6, 31.35));
  const sweep = seg(t, 31.6, 32.5);
  return (
    <div className="tr-layer" style={{ opacity: o, background: '#fff' }}>
      <div className="tr-bg-glow" style={{ opacity: 0.8 }} />
      <div style={{ position: 'absolute', left: cx - 320, top: K.cy - 320, width: 640, height: 640, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(139,0,255,.16), transparent)', transform: `scale(${0.9 + 0.06 * Math.sin(t * 2)})`, opacity: ls }} />
      <div style={{ position: 'absolute', left: cx - S / 2, top: K.cy - S / 2, width: S, height: S, transform: `scale(${lerp(0.5, 1, ls)})`, opacity: clamp(ls * 2) }}>
        <img src={LOGO} alt="" width={S} height={S} style={{ display: 'block' }} />
        {sweep > 0 && sweep < 1 && (
          <span style={{ position: 'absolute', inset: 0, background: `linear-gradient(110deg, transparent ${lerp(-40, 120, sweep) - 18}%, rgba(255,255,255,.95) ${lerp(-40, 120, sweep)}%, transparent ${lerp(-40, 120, sweep) + 18}%)`, WebkitMaskImage: `url(${LOGO})`, maskImage: `url(${LOGO})`, WebkitMaskSize: '100% 100%', maskSize: '100% 100%', mixBlendMode: 'screen' }} />
        )}
      </div>
      <div className="tr-brand" style={{ position: 'absolute', left: 0, right: 0, top: K.word, textAlign: 'center', fontSize: K.size, lineHeight: 1, opacity: wp, transform: `translateY(${(1 - wp) * 28}px)`, clipPath: `inset(0 ${(1 - wp) * 50}% 0 ${(1 - wp) * 50}%)` }}>
        Card<b>Compass</b>
      </div>
    </div>
  );
}

/* ========================================================== composition == */
export default function Trailer({ t, portrait = false }) {
  const LY = portrait ? PORTRAIT : LANDSCAPE;
  const flash = fade(t, 5.5, 5.85, 5.9, 6.35);
  return (
    <div className={`tr ${LY.portrait ? 'is-portrait' : ''}`} style={{ width: LY.w, height: LY.h }}>
      <div className="tr-bg-glow" />
      <div className="tr-bg-rings" style={{ transform: `rotate(${t * 3}deg)` }} />
      <SceneCompass t={t} LY={LY} />
      <SceneProduct t={t} LY={LY} />
      <SceneCheckout t={t} LY={LY} />
      <ScenePacking t={t} LY={LY} />
      <SceneVan t={t} LY={LY} />
      <SceneCheck t={t} LY={LY} />
      <SceneOutro t={t} LY={LY} />
      {flash > 0 && <div className="tr-layer" style={{ background: '#fff', opacity: flash, zIndex: 60 }} />}
    </div>
  );
}
