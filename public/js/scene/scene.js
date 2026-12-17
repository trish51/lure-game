// The living background: night sky, GPU water, sea life, the anglerfish and effects.
import { $, fmt, hexA, calm, mulberry } from '../util.js';
import { T } from '../game/scoring.js';
import { SFX } from '../audio.js';
import { createWater } from './water.js';
import { createAngler } from './angler.js';
import { drawLife } from './life.js';

const cv = $('sea'), cx = cv.getContext('2d');
// Firefox on phones glitches (black squares) with a GPU layer under the drawing layer,
// so there the water is painted in the same layer instead.
const FIREFOX = /Firefox\//.test(navigator.userAgent);
const water = FIREFOX ? null : createWater($('water'));
export const angler = createAngler();
let W = 0, H = 0, BH = 0, BW = 0, PPM = 1;
export const view = () => ({ W, H });
export const S = { cam: 0, camT: 0, dcam: 0, fish: 70, fishT: 70, tag: null, markers: null, landed: -1, flash: [0, 0, 0, 0, 0], wob: [null, null, null, null, null], alarm: 0, t: 0, speed: 3, lure: '#a8f4ff', lureBoost: 0, fishV: 0, pitch: 0, sway: 0, fishRate: 2.2, moonA: 1, moonT: 1, inGame: false, swim: 0 };
export const anchor = () => Math.min(H * .52, BH * .46);
export const yOf = d => anchor() + (d - S.cam) * PPM;
export const titleCam = () => -(BH * .62 - anchor()) / PPM;
export const MIN_FISH = 55;
const R = mulberry(23);

const STARS = []; for (let i = 0; i < 150; i++) STARS.push({ fx: R(), fy: R(), r: R() < .8 ? .7 : R() < .8 ? 1.2 : 1.8, tw: R() * 6, sp: .5 + R() * 2, c: R() < .7 ? '235,245,255' : R() < .5 ? '200,225,255' : '255,236,210' });
const CLOUDS = []; for (let i = 0; i < 6; i++) { const p = []; const n = 5 + Math.floor(R() * 4); for (let k = 0; k < n; k++) p.push({ dx: (k - n / 2) * 30 + R() * 20, dy: (R() - .5) * 14, r: 26 + R() * 34 }); CLOUDS.push({ fx: R(), hy: .2 + R() * .5, v: 2 + R() * 5, p, a: .05 + R() * .06 }); }
const BIRDS = []; for (let i = 0; i < 3; i++) BIRDS.push({ fx: R(), hy: .3 + R() * .3, v: 10 + R() * 8, s: 5 + R() * 3, ph: R() * 6 });
let SHOOT = null, nextShoot = 3;
const ZONES = [[200, 'twilight zone'], [1000, 'midnight zone'], [4000, 'abyss'], [6000, 'hadal zone']];
let MOTE = [], FX = [];
function initMotes() { MOTE = []; const n = calm() ? 50 : 110; for (let i = 0; i < n; i++) MOTE.push({ x: Math.random() * W, y: Math.random() * H, z: .25 + Math.random() * .9, r: .5 + Math.random() * 1.2, ph: Math.random() * 6, rgb: Math.random() < .7 ? '120,240,230' : Math.random() < .6 ? '190,170,255' : '255,215,140' }); }
export { initMotes };
// Drawing resolution drops automatically if the device can't keep up.
const QUAL = [1.75, 1.4, 1.1]; let qual = FIREFOX ? 1 : 0;
function resize() {
  const dpr = Math.min(QUAL[qual], devicePixelRatio || 1); W = innerWidth; H = innerHeight;
  if (W !== BW || H > BH) { BW = W; BH = H; }
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  PPM = Math.max(.6, BH * .00118); if (water) water.resize(W, H);
  if (!MOTE.length || MOTE.some(m => m.x > W)) initMotes();
}

// ---------- effects ----------
export function bubbles(x, y, n, spread = 14, big = 1) {
  for (let i = 0; i < n; i++) { const r = (Math.random() < .15 ? 3 + Math.random() * 3.5 : .9 + Math.random() * 2.2) * big; FX.push({ k: 'b', x: x + (Math.random() - .5) * spread, y: y + (Math.random() - .5) * spread * .6, vy: -(10 + Math.random() * 18) * (1 + r * .1), ay: -(12 + r * 4), r, ph: Math.random() * 6, w: .5 + Math.random() * 1.5, a: 0, life: 2.4 + Math.random() * 2.4, age: 0 }); }
}
export function burst(x, y, c, strong) {
  FX.push({ k: 'f', x, y, c, age: 0, life: 1.1, r: strong ? 240 : 160 });
  const n = strong ? 50 : 30;
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = (20 + Math.random() * 110) * (strong ? 1.3 : 1); FX.push({ k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .55, c, r: .7 + Math.random() * 1.6, ph: Math.random() * 6, age: 0, life: 1.4 + Math.random() * 1.2 }); }
  bubbles(x, y, strong ? 14 : 8, 34);
}
export function splash(x) {
  SFX.splash(); const y = yOf(0);
  for (let i = 0; i < 30; i++) { const a = -Math.PI / 2 + (Math.random() - .5) * 1.2, v = 70 + Math.random() * 170; FX.push({ k: 'd', x: x + (Math.random() - .5) * 10, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: .8 + Math.random() * 1.8, age: 0 }); }
  for (let k = 0; k < 3; k++) FX.push({ k: 'r', x, y: 0, age: -k * .22, life: 1.8, sp: 70 - k * 12, seed: Math.random() * 10 });
  bubbles(x, y + 26, 26, 30, 1.2);
}
const BUB = (() => { const s = 64, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d'); const r = s / 2 - 2;
  let gr = g.createRadialGradient(s / 2, s / 2, r * .55, s / 2, s / 2, r); gr.addColorStop(0, 'rgba(190,235,255,0)'); gr.addColorStop(.82, 'rgba(190,235,255,.14)'); gr.addColorStop(1, 'rgba(220,245,255,.6)'); g.fillStyle = gr; g.beginPath(); g.arc(s / 2, s / 2, r, 0, 7); g.fill();
  gr = g.createRadialGradient(s * .36, s * .32, 0, s * .36, s * .32, r * .38); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(s * .36, s * .32, r * .38, 0, 7); g.fill(); return c; })();
// Pre-drawn sprites: drawing an image is far cheaper than building a gradient every frame.
const sprite = (s, paint) => { const c = document.createElement('canvas'); c.width = c.height = s; paint(c.getContext('2d'), s); return c; };
const GLOW = new Map();
function glowDot(x, y, r, c, a) {
  if (a <= .005 || r <= 0) return;
  let g = GLOW.get(c);
  if (!g) { g = sprite(64, (q, s) => { const gr = q.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, hexA(c, 1)); gr.addColorStop(1, hexA(c, 0)); q.fillStyle = gr; q.fillRect(0, 0, s, s); }); GLOW.set(c, g); }
  cx.globalAlpha = Math.min(1, a); cx.drawImage(g, x - r, y - r, r * 2, r * 2); cx.globalAlpha = 1;
}
const DOT = new Map();
function dot(x, y, r, rgb, a) {
  let d = DOT.get(rgb);
  if (!d) { d = sprite(16, (q, s) => { q.fillStyle = `rgb(${rgb})`; q.beginPath(); q.arc(s / 2, s / 2, s / 2 - 1, 0, 7); q.fill(); }); DOT.set(rgb, d); }
  cx.globalAlpha = Math.min(1, a); cx.drawImage(d, x - r, y - r, r * 2, r * 2);
}
const CLOUD_IMG = CLOUDS.map(c => { const w = 460; return { img: sprite(w, (q, s) => { for (const p of c.p) { const gx = s / 2 + p.dx, gy = s / 2 + p.dy, gr = q.createRadialGradient(gx, gy, 0, gx, gy, p.r); gr.addColorStop(0, `rgba(150,178,215,${c.a})`); gr.addColorStop(1, 'rgba(150,178,215,0)'); q.fillStyle = gr; q.fillRect(gx - p.r, gy - p.r, p.r * 2, p.r * 2); } }), half: w / 2 }; });

// Plain gradient water (no GPU layer): sky above the surface, depth colour below.
const WC = [[0, [.07, .24, .32]], [120, [.04, .16, .24]], [450, [.025, .1, .17]], [1100, [.016, .06, .115]], [2800, [.01, .035, .075]], [7600, [.004, .01, .025]]];
const waterCol = d => { d = Math.max(0, d); for (let i = 1; i < WC.length; i++) if (d <= WC[i][0] || i === WC.length - 1) { const [d0, a] = WC[i - 1], [d1, b] = WC[i], k = Math.min(1, (d - d0) / (d1 - d0)); return `rgb(${a.map((v, j) => Math.round((v + (b[j] - v) * k) * 255)).join(',')})`; } };
function paintWater(surf) {
  const g = cx.createLinearGradient(0, 0, 0, H), dAt = y => S.cam + (y - anchor()) / PPM;
  if (surf > 0) {
    const k = Math.min(1, surf / H);
    g.addColorStop(0, '#02060f'); g.addColorStop(k * .999, '#16304f');
    if (surf < H) { g.addColorStop(k, waterCol(0)); g.addColorStop(1, waterCol(dAt(H))); }
  } else { g.addColorStop(0, waterCol(dAt(0))); g.addColorStop(.5, waterCol(dAt(H / 2))); g.addColorStop(1, waterCol(dAt(H))); }
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  if (surf > 0 && surf < H) { cx.fillStyle = 'rgba(150,210,230,.35)'; cx.fillRect(0, surf - 1, W, 2); }
}

// ---------- per frame ----------
function moonPos(surf) { return { x: W * .8, y: Math.max(96, surf - Math.min(BH * .47, surf - 96)) }; }
function draw(dt) {
  const t = S.t, surf = yOf(0), top = Math.max(0, surf), mp = moonPos(surf);
  S.moonA += (S.moonT - S.moonA) * Math.min(1, dt * 2);
  if (water) { cx.clearRect(0, 0, W, H); water.draw({ t, cam: S.cam, ppm: PPM, anchor: anchor(), moonX: mp.x, moonY: mp.y, moonA: S.moonA }); }
  else paintWater(surf);
  // sky details
  if (surf > 0) {
    for (const s of STARS) { const y = surf - s.fy * BH * .9; if (y < 0 || y > surf - 8) continue; const a = (.25 + .55 * (.5 + .5 * Math.sin(t * s.sp + s.tw))) * (.5 + .5 * S.moonA); dot(s.fx * W, y, s.r, s.c, a); } cx.globalAlpha = 1;
    if (!calm()) {
      nextShoot -= dt; if (nextShoot <= 0 && !SHOOT) { SHOOT = { x: W * (.25 + Math.random() * .7), y: surf - BH * (.45 + Math.random() * .4), vx: -(240 + Math.random() * 200), vy: 80 + Math.random() * 70, age: 0 }; nextShoot = 6 + Math.random() * 10; }
      if (SHOOT) { const s = SHOOT; s.age += dt; s.x += s.vx * dt; s.y += s.vy * dt; const a = Math.max(0, Math.sin(Math.min(1, s.age / 1) * Math.PI)); const g2 = cx.createLinearGradient(s.x, s.y, s.x - s.vx * .22, s.y - s.vy * .22); g2.addColorStop(0, `rgba(255,255,255,${a})`); g2.addColorStop(1, 'rgba(255,255,255,0)'); cx.strokeStyle = g2; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(s.x, s.y); cx.lineTo(s.x - s.vx * .22, s.y - s.vy * .22); cx.stroke(); if (s.age > 1) SHOOT = null; }
    }
    const ma = S.moonA;
    if (ma > .02) { glowDot(mp.x, mp.y, 46, '#eef6ff', .3 * ma); cx.globalAlpha = ma; cx.fillStyle = '#eef3ec'; cx.beginPath(); cx.arc(mp.x, mp.y, 21, 0, 7); cx.fill(); cx.fillStyle = 'rgba(165,180,180,.35)'; cx.beginPath(); cx.arc(mp.x - 6, mp.y - 5, 4.5, 0, 7); cx.arc(mp.x + 7, mp.y + 5, 3.4, 0, 7); cx.arc(mp.x + 3, mp.y - 9, 2.2, 0, 7); cx.fill(); cx.globalAlpha = 1; }
    CLOUDS.forEach((c, i) => { const x = ((c.fx * W + t * c.v) % (W + 400)) - 200, y = surf - c.hy * BH, im = CLOUD_IMG[i]; if (y + im.half > 0) cx.drawImage(im.img, x - im.half, y - im.half); });
    cx.strokeStyle = 'rgba(8,16,28,.8)'; cx.lineWidth = 1.5; cx.lineCap = 'round';
    for (const b of BIRDS) { const x = ((b.fx * W + t * b.v) % (W + 80)) - 40, y = surf - b.hy * BH + Math.sin(t * .8 + b.ph) * 6, f = Math.sin(t * 6 + b.ph) * .6; cx.beginPath(); cx.moveTo(x - b.s, y - b.s * (.2 + f * .5)); cx.quadraticCurveTo(x - b.s * .4, y - b.s * .5, x, y); cx.quadraticCurveTo(x + b.s * .4, y - b.s * .5, x + b.s, y - b.s * (.2 + f * .5)); cx.stroke(); }
  }
  if (surf > -60 && surf < H && S.moonA > .02) for (let i = 0; i < 16; i++) { const y = surf + 6 + i * i * 1.3, w = (30 - i * 1.5) * (.7 + .5 * Math.abs(Math.sin(t * 1.6 + i * 1.3))); cx.fillStyle = `rgba(225,240,250,${Math.max(0, .3 - i * .018) * S.moonA})`; cx.beginPath(); cx.ellipse(mp.x + Math.sin(t * 1.2 + i * .9) * 7, y, w / 2, 1, 0, 0, 7); cx.fill(); }
  // boat on the surface
  if (surf > -60 && surf < H + 40) {
    const bx = W * .55, by = surf + Math.sin(t * 1.5) * 1.6, rot = Math.sin(t * 1.2) * .035;
    cx.save(); cx.translate(bx, by); cx.rotate(rot); cx.fillStyle = '#050b14'; cx.strokeStyle = '#050b14'; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(-34, -8); cx.lineTo(30, -8); cx.lineTo(22, 4); cx.lineTo(-28, 4); cx.closePath(); cx.fill();
    cx.fillRect(-14, -22, 20, 14); cx.fillRect(-12, -27, 3, 5); cx.beginPath(); cx.moveTo(14, -8); cx.lineTo(14, -42); cx.stroke(); cx.beginPath(); cx.moveTo(14, -40); cx.lineTo(30, -12); cx.stroke();
    cx.fillStyle = '#ffd58a'; cx.fillRect(-9, -18, 4, 4); cx.fillRect(-2, -18, 4, 4); cx.restore();
    glowDot(bx - 4, by - 16, 18, '#ffd58a', .35 + .1 * Math.sin(t * 2));
  }
  // zone names
  cx.font = '500 12px Outfit,sans-serif'; cx.textBaseline = 'middle'; cx.textAlign = 'left';
  for (const [d, txt] of ZONES) { const y = yOf(d); if (y < surf + 10 || y < -10 || y > H + 10) continue; cx.fillStyle = 'rgba(160,200,220,.24)'; if ('letterSpacing' in cx) cx.letterSpacing = '4px'; cx.fillText(txt.toUpperCase(), 16, y); if ('letterSpacing' in cx) cx.letterSpacing = '0px'; }
  // sea life
  drawLife(cx, { W, H, t, yOf, surf, dt, depthAt: y => S.cam + (y - anchor()) / PPM });
  // depth ruler
  const rx = W - 10; cx.fillStyle = 'rgba(160,200,220,.12)'; cx.fillRect(rx, top, 1, H - top); cx.textAlign = 'right'; cx.font = '400 10px Outfit,sans-serif';
  const d0 = Math.max(0, Math.floor((S.cam - anchor() / PPM) / 100) * 100), d1 = S.cam + (H - anchor()) / PPM;
  for (let d = d0; d <= d1; d += 100) { const y = yOf(d); if (y < top + 4) continue; const big = d % 500 === 0; cx.fillStyle = `rgba(160,200,220,${big ? .35 : .16})`; cx.fillRect(rx - (big ? 8 : 4), y, big ? 8 : 4, 1); if (big && d > 0) cx.fillText(fmt(d) + ' m', rx - 12, y); }
  // tier lines: they ripple where the answer passes through
  if (S.markers) {
    const b = S.markers.base;
    for (let j = 0; j < T.length; j++) {
      S.flash[j] = Math.max(0, S.flash[j] - dt * 1.4);
      const tt = T[j], y = yOf(b + tt.p * 10); if (y < -10 || y > H + 10) continue;
      const on = S.landed === j, a = on ? .9 : .24 + S.flash[j] * .7, w = S.wob[j];
      cx.strokeStyle = hexA(tt.c, a); cx.lineWidth = on ? 1.6 : 1; cx.setLineDash(on || w ? [] : [2, 7]); cx.beginPath();
      for (let x = 0; x <= W - 30; x += 6) { let oy = 0; if (w) { const age = t - w.t0, dx = Math.abs(x - w.x); oy = Math.sin(dx * .05 - age * 11) * 8 * Math.exp(-dx / 160) * Math.exp(-age * 2); if (age > 3) S.wob[j] = null; } x ? cx.lineTo(x, y + oy) : cx.moveTo(x, y + oy); }
      cx.stroke(); cx.setLineDash([]);
      glowDot(W - 40, y, 10 + S.flash[j] * 14 + (on ? 8 : 0), tt.c, .5 * a + .2);
      cx.fillStyle = hexA(tt.c, Math.min(1, a + .25)); cx.font = '600 11px Outfit,sans-serif'; cx.fillText('+' + tt.p, W - 52, y - 10);
    }
  }
  // plankton, lit up by the sinking answer and the lure
  const tagY = S.tag ? yOf(S.tag.d) : -999, tagX = W * .5;
  for (const m of MOTE) {
    m.y -= S.dcam * PPM * m.z; m.y += dt * 3 * m.z; m.x += Math.sin(t * .3 + m.ph) * .05;
    if (m.y < -5) m.y += H + 10; if (m.y > H + 5) m.y -= H + 10; if (m.y < surf + 4) continue;
    let a = (.14 + .28 * (.5 + .5 * Math.sin(t * 1.2 + m.ph))) * m.z * Math.min(1, .35 + Math.max(0, S.cam) / 800);
    const dd = Math.hypot(m.x - tagX, m.y - tagY); if (dd < 130) a += (1 - dd / 130) * .75;
    dot(m.x, m.y, m.r, m.rgb, a);
  }
  cx.globalAlpha = 1;
  // effects
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.age += dt;
    if (f.k === 'b') {
      f.vy += f.ay * dt; f.y += f.vy * dt - S.dcam * PPM; f.x += Math.sin(f.age * 3 * f.w + f.ph) * f.w * .5;
      f.a = Math.min(1, f.age * 3) * Math.max(0, 1 - f.age / f.life);
      if (f.age > f.life || f.y < surf + 2) { FX.splice(i, 1); continue; }
      const s = f.r * 2 * (1 + f.age * .1); cx.globalAlpha = f.a * .85; cx.drawImage(BUB, f.x - s / 2, f.y - s / 2, s, s * (1 + Math.sin(f.age * 8 + f.ph) * .05)); cx.globalAlpha = 1;
    } else if (f.k === 'p') {
      f.vx *= .94; f.vy = f.vy * .94 - 8 * dt; f.x += f.vx * dt; f.y += f.vy * dt - S.dcam * PPM;
      const a = Math.max(0, 1 - f.age / f.life) * (.55 + .45 * Math.sin(f.age * 9 + f.ph)); if (f.age > f.life) { FX.splice(i, 1); continue; }
      glowDot(f.x, f.y, f.r * 6, f.c, a * .35); glowDot(f.x, f.y, f.r * 1.6, f.c, a);
    } else if (f.k === 'f') {
      f.y -= S.dcam * PPM; const p = f.age / f.life; if (p >= 1) { FX.splice(i, 1); continue; }
      glowDot(f.x, f.y, f.r * (.45 + p * .8), f.c, .3 * (1 - p) * (1 - p));
    } else if (f.k === 'r') {
      if (f.age < 0) continue; const p = f.age / f.life; if (p >= 1) { FX.splice(i, 1); continue; }
      const r = 6 + f.sp * f.age, y = surf + 1; cx.strokeStyle = `rgba(200,235,248,${(1 - p) * .45})`; cx.lineWidth = 1.2 * (1 - p * .6);
      cx.beginPath(); for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2, rr = r * (1 + .05 * Math.sin(3 * a + f.seed) + .03 * Math.sin(7 * a + f.seed * 2 + f.age * 4)); const px = f.x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * .16; k ? cx.lineTo(px, py) : cx.moveTo(px, py); } cx.stroke();
    } else if (f.k === 'd') {
      f.vy += 430 * dt; f.x += f.vx * dt; f.y += f.vy * dt - S.dcam * PPM; if (f.y > surf && f.vy > 0) { FX.splice(i, 1); continue; }
      cx.fillStyle = 'rgba(215,240,250,.85)'; cx.beginPath(); cx.ellipse(f.x, f.y, f.r, f.r * 1.5, Math.atan2(f.vy, f.vx) + Math.PI / 2, 0, 7); cx.fill();
    }
  }
  // the anglerfish (always below the surface)
  S.lureBoost = Math.max(0, S.lureBoost - dt * .45);
  // swimming: pitch toward the direction of travel, beat the tail harder, trail bubbles
  const vpx = S.fishV * PPM, speed = Math.min(1, Math.abs(vpx) / 260);
  const pitchT = Math.max(-.85, Math.min(.85, Math.atan2(vpx, 220))) + Math.sin(t * .9) * .04;
  S.pitch += (pitchT - S.pitch) * Math.min(1, dt * 4);
  S.sway += dt * (1 + speed * 3);
  const fx = W * .24 + Math.sin(S.sway) * 14 * speed, fy = yOf(Math.max(MIN_FISH, S.fish)) + Math.sin(t * 1.4) * 5 * (1 - speed), sc = Math.max(.42, Math.min(.6, W / 720));
  if (S.tag) angler.setLook(W * .5 - fx, yOf(S.tag.d) - fy); else angler.setLook(1, Math.sin(t * .4) * .3 + S.pitch);
  angler.update(dt, Math.max(speed, S.swim));
  if (speed > .25 && Math.random() < speed * .5) bubbles(fx - Math.cos(S.pitch) * 40 * sc, fy - Math.sin(S.pitch) * 40 * sc, 1, 8);
  angler.draw(cx, fx, fy, sc, S.lure, S.lureBoost, S.pitch);
  if (fy > top) { cx.fillStyle = 'rgba(234,246,251,.55)'; cx.beginPath(); cx.moveTo(W - 2, fy - 5); cx.lineTo(W - 9, fy); cx.lineTo(W - 2, fy + 5); cx.fill(); }
  if (S.alarm > 0) { const a = S.alarm * (.13 + .06 * Math.sin(t * 7)); const g = cx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .35, W / 2, H / 2, Math.max(W, H) * .75); g.addColorStop(0, 'rgba(255,138,92,0)'); g.addColorStop(1, `rgba(255,110,70,${a})`); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
}

let last = performance.now();
let slow = 0;
function frame(now) {
  const raw = now - last, dt = Math.min(.05, raw / 1000); last = now; S.t += dt;
  // over about 2 seconds of slow frames, draw at a lower resolution
  if (!document.hidden && raw < 200) { if (raw > 21) slow++; else slow = Math.max(0, slow - 1); if (slow > 60 && qual < QUAL.length - 1) { qual++; slow = 0; resize(); } }
  if (S.tag) {
    const g = S.tag, p = Math.min(1, (now - g.t0) / g.dur), e = p < .5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
    g.d = g.from + (g.to - g.from) * e; S.camT = g.d; S.fishT = g.d - 30; S.swim = 1 - p;
    for (let j = 0; j < T.length; j++) {
      const ld = g.from + T[j].p * 10;
      if (!g.crossed[j] && g.d >= ld - .5 && ld <= g.to + .5) { g.crossed[j] = 1; S.flash[j] = 1; S.wob[j] = { t0: S.t, x: W * .5 }; $('tag').style.setProperty('--c', T[j].c); SFX.cross(j); S.lure = T[j].c; bubbles(W * .5, yOf(ld), 4, 40); }
    }
    const el = $('tag'); if (!g.w) { g.w = el.offsetWidth; g.h = el.offsetHeight; } el.style.transform = `translate(${W * .5 - g.w / 2}px,${yOf(g.d) - g.h / 2}px) rotate(${Math.sin(S.t * 2.4) * (1 - p) * 3}deg)`;
    if (Math.random() < .3) bubbles(W * .5 + (Math.random() - .5) * g.w * .5, yOf(g.d) - 12, 1, 4);
    const hd = fmt(g.d); if (hd !== g.hd) { g.hd = hd; $('hd').textContent = hd; }
    if (p >= 1 && !g.done) { g.done = true; S.swim = 0; g.cb && g.cb(); }
  }
  const prev = S.cam; S.cam += (S.camT - S.cam) * (1 - Math.exp(-dt * S.speed)); S.dcam = S.cam - prev;
  const pf = S.fish; S.fish += (S.fishT - S.fish) * (1 - Math.exp(-dt * S.fishRate)); S.fishV = dt > 0 ? (S.fish - pf) / dt : 0;
  if (Math.random() < .01) bubbles(W * .24 + 40, yOf(Math.max(MIN_FISH, S.fish)) - 10, 1 + Math.floor(Math.random() * 2), 6);
  draw(dt); requestAnimationFrame(frame);
}
export function startScene() {
  addEventListener('resize', resize); resize();
  S.cam = S.camT = titleCam(); S.fish = S.fishT = 80;
  requestAnimationFrame(frame);
}
