// Illustrated sea life in the same style as the anglerfish: outlined, shaded, gently animated.
// Continuous rock walls with anemones, sea grass, sponges and tube worms growing on them, and drifting jellyfish.
import { mulberry, hexA } from '../util.js';

const OUT = '#050c10';
const R = mulberry(4242);

// ---------- world layout ----------
// Continuous rock walls run down both sides from about 250 m, so rocks never float or stop.
// Their edge comes from layered sine waves; anemones grow out of the outcrops.
const SEED = [R() * 10, R() * 10, R() * 10, R() * 10, R() * 10, R() * 10];
const ramp = d => Math.min(1, Math.max(0, (d - 230) / 300));
export const wallAt = (d, side) => {
  const o = side ? 3 : 0;
  return ramp(d) * Math.max(.03, .09 + .045 * Math.sin(d * .0042 + SEED[o]) + .03 * Math.sin(d * .011 + SEED[o + 1]) + .015 * Math.sin(d * .031 + SEED[o + 2]));
};
const ANEM = [];
for (const side of [0, 1]) {
  let prev = 0, rising = false, n = 0;
  for (let d = 300; d < 7600; d += 8) {
    const w = wallAt(d, side);
    if (w < prev && rising && n++ % 2 === 0) ANEM.push({ d: d - 8, side, s: .55 + R() * .35, ph: R() * 6, hue: R() < .6 ? 0 : 1 });
    rising = w > prev; prev = w;
  }
}
// growth along the walls: sea grass, sponges and tube worms, clustered around each anemone
const GROW = [];
for (const side of [0, 1]) for (let d = 300 + R() * 60; d < 7600; d += 70 + R() * 90) { const k = R(); GROW.push({ d, side, k: k < .65 ? 'grass' : k < .9 ? 'sponge' : 'tubes', s: .55 + R() * .45, ph: R() * 6, v: R() }); }
for (const a of ANEM) {
  GROW.push({ d: a.d - 9, side: a.side, k: 'grass', s: .9, ph: R() * 6, v: R() });
  GROW.push({ d: a.d + 7, side: a.side, k: 'sponge', s: .8, ph: R() * 6, v: R(), front: 1 });
  GROW.push({ d: a.d - 2, side: a.side, k: 'grass', s: .7, ph: R() * 6, v: R(), front: 1 });
}
const JELLY = []; for (let i = 0; i < 9; i++) JELLY.push({ d: 160 + R() * 5200, fx: .3 + R() * .5, s: 18 + R() * 16, ph: R() * 6, hue: R() < .55 ? '#7ff3ff' : '#c5a8ff', vx: (R() - .5) * .006 });

// ---------- drawing ----------
function anemone(cx, x, y, s, t, ph, hue, glow) {
  const cols = hue ? ['#7a5cff', '#d3b8ff'] : ['#2b8cff', '#8ff6ff'];
  cx.save(); cx.translate(x, y); cx.scale(s, s);
  const n = 15;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < n; i++) {
    const f = i / (n - 1) - .5, a = -Math.PI / 2 + f * 2.7, L = 30 + Math.sin(i * 2.7) * 8;
    const sw = Math.sin(t * 1.3 + i * .55 + ph) * .38, bx = f * 14, by = -20;
    const ex = bx + Math.cos(a + sw) * L, ey = by + Math.sin(a + sw) * L;
    const c1x = bx + Math.cos(a + sw * .3) * L * .55, c1y = by + Math.sin(a + sw * .3) * L * .55;
    cx.beginPath(); cx.moveTo(bx, by); cx.quadraticCurveTo(c1x, c1y, ex, ey);
    if (pass === 0) { cx.strokeStyle = hexA(cols[1], .14 + glow * .2); cx.lineWidth = 7; cx.stroke(); }
    else { const g = cx.createLinearGradient(bx, by, ex, ey); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]); cx.strokeStyle = g; cx.lineWidth = 2.6; cx.stroke(); cx.fillStyle = cols[1]; cx.beginPath(); cx.arc(ex, ey, 1.8, 0, 7); cx.fill(); }
  }
  const sg = cx.createLinearGradient(0, -22, 0, 0); sg.addColorStop(0, '#6b4cc4'); sg.addColorStop(1, '#2a1a5c');
  cx.beginPath(); cx.moveTo(-9, -21); cx.quadraticCurveTo(0, -25, 9, -21); cx.lineTo(7, 0); cx.lineTo(-7, 0); cx.closePath();
  cx.fillStyle = sg; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 2; cx.stroke();
  cx.restore();
}
function jelly(cx, x, y, s, t, ph, hue) {
  const p = Math.sin(t * 1.7 + ph), sx = 1 + p * .08, sy = 1 - p * .1;
  cx.save(); cx.translate(x, y);
  cx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const ox = (-.6 + i * .24) * s, len = s * (2.2 + (i % 3) * .5);
    cx.strokeStyle = hexA(hue, .35); cx.lineWidth = 1.1; cx.beginPath(); cx.moveTo(ox, s * .1);
    for (let k = 1; k <= 8; k++) cx.lineTo(ox + Math.sin(t * 1.6 + ph + i + k * .7) * s * .14 * k / 8 * 2, s * .1 + len * k / 8);
    cx.stroke();
  }
  for (let i = 0; i < 3; i++) {
    const ox = (-.25 + i * .25) * s; cx.strokeStyle = hexA(hue, .55); cx.lineWidth = 3; cx.beginPath(); cx.moveTo(ox, s * .1);
    for (let k = 1; k <= 6; k++) cx.lineTo(ox + Math.sin(t * 2 + ph + i * 2 + k) * s * .12, s * .1 + s * 1.1 * k / 6);
    cx.stroke();
  }
  cx.scale(sx, sy);
  const g = cx.createRadialGradient(0, -s * .2, s * .1, 0, 0, s);
  g.addColorStop(0, hexA(hue, .55)); g.addColorStop(.7, hexA(hue, .22)); g.addColorStop(1, hexA(hue, .08));
  cx.beginPath(); cx.moveTo(-s, s * .12); cx.bezierCurveTo(-s, -s * 1.05, s, -s * 1.05, s, s * .12);
  for (let i = 8; i >= 0; i--) { const xx = -s + i * s / 4; cx.quadraticCurveTo(xx + s / 8, s * .26, xx, s * .12); }
  cx.closePath(); cx.fillStyle = g; cx.fill(); cx.strokeStyle = hexA(hue, .75); cx.lineWidth = 1.4; cx.stroke();
  cx.fillStyle = hexA('#ffffff', .25); cx.beginPath(); cx.ellipse(-s * .35, -s * .45, s * .18, s * .08, -.6, 0, 7); cx.fill();
  cx.restore();
}


function grass(cx, s, t, ph, v, deep) {
  const n = 4 + Math.floor(v * 4);
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1) - .5, L = (22 + Math.sin(i * 2.3 + v * 9) * 9) * s, bx = f * 10 * s;
    const sw = Math.sin(t * 1.1 + ph + i * .6) * .35, a = -Math.PI / 2 + f * 1.1 + sw;
    const ex = bx + Math.cos(a) * L, ey = Math.sin(a) * L, mx = bx + Math.cos(a - sw * .6) * L * .5, my = Math.sin(a - sw * .6) * L * .5;
    cx.beginPath(); cx.moveTo(bx - 2 * s, 0); cx.quadraticCurveTo(mx - 1.5 * s, my, ex, ey); cx.quadraticCurveTo(mx + 1.5 * s, my, bx + 2 * s, 0); cx.closePath();
    cx.fillStyle = i % 2 ? '#24483f' : '#2f5a4b'; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1; cx.stroke();
    if (deep > .3) { cx.fillStyle = hexA('#7ff0d0', .25 + deep * .35); cx.beginPath(); cx.arc(ex, ey, 1.4, 0, 7); cx.fill(); }
  }
}
function sponge(cx, s, t, v) {
  const cols = v < .5 ? ['#7b4a63', '#3e2433'] : ['#7a5f34', '#3d2f1a'];
  const blobs = [[-7, -4, 7], [3, -6, 8.5], [11, -2, 5.5], [-1, 0, 6]];
  for (const [x, y, r] of blobs) {
    const g = cx.createRadialGradient(x * s - r * s * .3, y * s - r * s * .4, 1, x * s, y * s, r * s);
    g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
    cx.beginPath(); cx.arc(x * s, y * s, r * s, 0, 7); cx.fillStyle = g; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1.3; cx.stroke();
  }
  cx.fillStyle = 'rgba(10,6,8,.75)'; for (const [x, y] of [[-6, -8], [4, -11], [10, -5], [0, -4]]) { cx.beginPath(); cx.ellipse(x * s, y * s, 1.6 * s, 1.1 * s, 0, 0, 7); cx.fill(); }
}
function tubes(cx, s, t, ph, v) {
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 4 * s, L = (10 + ((i * 7 + v * 10) % 7)) * s, lean = Math.sin(t * .8 + ph + i) * .12 + (i - 2) * .08;
    const ex = x + Math.sin(lean) * L, ey = -Math.cos(lean) * L;
    cx.strokeStyle = OUT; cx.lineWidth = 3.4 * s; cx.beginPath(); cx.moveTo(x, 0); cx.lineTo(ex, ey); cx.stroke();
    cx.strokeStyle = '#6f675a'; cx.lineWidth = 1.8 * s; cx.stroke();
    const open = .5 + .5 * Math.sin(t * 1.6 + ph + i * 1.3), c = i % 2 ? '#ff8fb8' : '#8ff6ff';
    for (let k = -2; k <= 2; k++) { const a = -Math.PI / 2 + lean + k * .35 * open; cx.strokeStyle = hexA(c, .55); cx.lineWidth = 1; cx.beginPath(); cx.moveTo(ex, ey); cx.lineTo(ex + Math.cos(a) * 5 * s, ey + Math.sin(a) * 5 * s); cx.stroke(); }
  }
}

function wall(cx, side, W, H, yOf, depthAt) {
  const pts = [];
  for (let y = -20; y <= H + 20; y += 10) { const d = depthAt(y), w = wallAt(d, side) * W; pts.push([side ? W - w : w, y, d]); }
  if (pts.every(p => Math.abs(p[0] - (side ? W : 0)) < .5)) return;
  const edge = side ? W : 0;
  cx.beginPath(); cx.moveTo(edge, pts[0][1]); for (const p of pts) cx.lineTo(p[0], p[1]); cx.lineTo(edge, pts[pts.length - 1][1]); cx.closePath();
  const d0 = pts[0][2], g = cx.createLinearGradient(0, 0, 0, H);
  const shade = d => { const k = Math.min(1, Math.max(0, d / 4000)); return `rgb(${Math.round(30 - 18 * k)},${Math.round(46 - 28 * k)},${Math.round(56 - 34 * k)})`; };
  g.addColorStop(0, shade(d0)); g.addColorStop(1, shade(pts[pts.length - 1][2]));
  cx.fillStyle = g; cx.fill();
  // inner darker band gives the wall some depth
  cx.beginPath(); cx.moveTo(edge, pts[0][1]); for (const p of pts) cx.lineTo(edge + (p[0] - edge) * .55, p[1]); cx.lineTo(edge, pts[pts.length - 1][1]); cx.closePath();
  cx.fillStyle = 'rgba(2,6,10,.35)'; cx.fill();
  cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]));
  cx.strokeStyle = OUT; cx.lineWidth = 2.2; cx.stroke();
  cx.beginPath(); pts.forEach((p, i) => { const x = p[0] + (side ? -2 : 2); i ? cx.lineTo(x, p[1]) : cx.moveTo(x, p[1]); });
  cx.strokeStyle = 'rgba(130,190,200,.1)'; cx.lineWidth = 1.5; cx.stroke();
}

export function drawLife(cx, v) {
  const { W, H, t, yOf, surf, dt, depthAt } = v;
  const deep = d => Math.min(1, Math.max(0, (d - 150) / 900));
  for (const j of JELLY) {
    j.fx += j.vx * dt; if (j.fx > 1.15) j.fx = -.15; if (j.fx < -.15) j.fx = 1.15;
    const y = yOf(j.d) + Math.sin(t * .5 + j.ph) * 14; if (y < -j.s * 4 || y > H + j.s * 2 || y < surf + j.s) continue; jelly(cx, j.fx * W, y, j.s, t, j.ph, j.hue);
  }
  wall(cx, 0, W, H, yOf, depthAt); wall(cx, 1, W, H, yOf, depthAt);
  const place = (d, side, inset) => { const w = wallAt(d, side) * W; return [side ? W - w + inset : w - inset, yOf(d)]; };
  const growth = front => { for (const g of GROW) {
    if (!!g.front !== front) continue; const [x, y] = place(g.d, g.side, 3); if (y < -50 || y > H + 50 || wallAt(g.d, g.side) < .02) continue;
    cx.save(); cx.translate(x, y); cx.rotate(g.side ? -1.15 : 1.15);
    if (g.k === 'grass') grass(cx, g.s, t, g.ph, g.v, deep(g.d)); else if (g.k === 'sponge') sponge(cx, g.s, t, g.v); else tubes(cx, g.s, t, g.ph, g.v);
    cx.restore(); } };
  growth(false);
  for (const a of ANEM) {
    const [x, y] = place(a.d, a.side, 5); if (y < -60 || y > H + 60) continue;
    cx.save(); cx.translate(x, y + 4); cx.rotate(a.side ? -1.05 : 1.05); anemone(cx, 0, 0, a.s, t, a.ph, a.hue, deep(a.d)); cx.restore();
  }
  growth(true);
}
