// Illustrated sea life in the same style as the anglerfish: outlined, shaded, gently animated.
// Continuous rock walls with sea grass growing out of the edge, anemones set into the rock, and drifting jellyfish.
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
const JELLY = []; for (let i = 0; i < 9; i++) JELLY.push({ d: 160 + R() * 5200, fx: .3 + R() * .5, s: 18 + R() * 16, ph: R() * 6, hue: R() < .55 ? '#7ff3ff' : '#c5a8ff', vx: (R() - .5) * .006 });

// ---------- precomputed shapes ----------
// Wall width and grass amount depend only on depth, so they are worked out once per metre.
const MAXD = 7800;
const WALL = [new Float32Array(MAXD), new Float32Array(MAXD)];
for (const side of [0, 1]) for (let d = 0; d < MAXD; d++) WALL[side][d] = wallAt(d, side);
const wallW = (d, side) => { const i = d | 0; return i < 0 ? 0 : i >= MAXD - 1 ? WALL[side][MAXD - 1] : WALL[side][i] + (WALL[side][i + 1] - WALL[side][i]) * (d - i); };
const ANEM_D = [[], []]; for (const a of ANEM) ANEM_D[a.side].push(a.d);
// patchy growth along the edge: grass grows in clumps with gaps, thicker around anemones
const GROW = [new Float32Array(MAXD / 5), new Float32Array(MAXD / 5)];
for (const side of [0, 1]) for (let k = 0; k < MAXD / 5; k++) {
  const d = k * 5, o = side ? 7.3 : 0;
  let g = Math.sin(d * .021 + o) * .6 + Math.sin(d * .057 + o * 2) * .4 + Math.sin(d * .13 + o) * .25 - .15;
  for (const ad of ANEM_D[side]) { const q = Math.abs(d - ad); if (q < 30) g += (1 - q / 30) * 1.1; }
  GROW[side][k] = Math.max(0, Math.min(1.3, g));
}
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const GRASS = [[50, 104, 86], [64, 122, 100], [92, 76, 118]];

// ---------- drawing ----------
function anemone(cx, x, y, s, t, ph, hue, glow) {
  const cols = hue ? ['#7a5cff', '#d3b8ff'] : ['#2b8cff', '#8ff6ff'];
  cx.save(); cx.translate(x, y); cx.scale(s, s);
  // short fleshy column rooted on the rock
  cx.beginPath(); cx.moveTo(-8, -20); cx.quadraticCurveTo(0, -24, 8, -20); cx.quadraticCurveTo(6, -8, 7, 4); cx.lineTo(-7, 4); cx.quadraticCurveTo(-6, -8, -8, -20); cx.closePath();
  cx.fillStyle = hue ? '#33295a' : '#1f3858'; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1.6; cx.stroke();
  // all tentacles as one soft glow pass and one crisp pass
  const n = 15, tips = [];
  const glowPath = new Path2D(), linePath = new Path2D();
  for (let i = 0; i < n; i++) {
    const f = i / (n - 1) - .5, a = -Math.PI / 2 + f * 2.7, L = 30 + Math.sin(i * 2.7) * 8;
    const sw = Math.sin(t * 1.3 + i * .55 + ph) * .38, bx = f * 14, by = -20;
    const ex = bx + Math.cos(a + sw) * L, ey = by + Math.sin(a + sw) * L;
    const c1x = bx + Math.cos(a + sw * .3) * L * .55, c1y = by + Math.sin(a + sw * .3) * L * .55;
    for (const pth of [glowPath, linePath]) { pth.moveTo(bx, by); pth.quadraticCurveTo(c1x, c1y, ex, ey); }
    tips.push(ex, ey);
  }
  cx.lineCap = 'round';
  cx.strokeStyle = hexA(cols[1], .14 + glow * .2); cx.lineWidth = 7; cx.stroke(glowPath);
  const g = cx.createLinearGradient(0, -20, 0, -56); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
  cx.strokeStyle = g; cx.lineWidth = 2.6; cx.stroke(linePath);
  cx.fillStyle = cols[1]; cx.beginPath(); for (let i = 0; i < tips.length; i += 2) { cx.moveTo(tips[i] + 1.8, tips[i + 1]); cx.arc(tips[i], tips[i + 1], 1.8, 0, 7); } cx.fill();
  cx.restore();
}
function jelly(cx, j, x, y, t) {
  const { s, ph, hue } = j, p = Math.sin(t * 1.7 + ph), sx = 1 + p * .08, sy = 1 - p * .1;
  cx.save(); cx.translate(x, y);
  cx.lineCap = 'round';
  cx.strokeStyle = j.c35 || (j.c35 = hexA(hue, .35)); cx.lineWidth = 1.1; cx.beginPath();
  for (let i = 0; i < 6; i++) {
    const ox = (-.6 + i * .24) * s, len = s * (2.2 + (i % 3) * .5); cx.moveTo(ox, s * .1);
    for (let k = 1; k <= 8; k++) cx.lineTo(ox + Math.sin(t * 1.6 + ph + i + k * .7) * s * .14 * k / 8 * 2, s * .1 + len * k / 8);
  }
  cx.stroke();
  cx.strokeStyle = j.c55 || (j.c55 = hexA(hue, .55)); cx.lineWidth = 3; cx.beginPath();
  for (let i = 0; i < 3; i++) {
    const ox = (-.25 + i * .25) * s; cx.moveTo(ox, s * .1);
    for (let k = 1; k <= 6; k++) cx.lineTo(ox + Math.sin(t * 2 + ph + i * 2 + k) * s * .12, s * .1 + s * 1.1 * k / 6);
  }
  cx.stroke();
  cx.scale(sx, sy);
  if (!j.g) { j.g = cx.createRadialGradient(0, -s * .2, s * .1, 0, 0, s); j.g.addColorStop(0, hexA(hue, .55)); j.g.addColorStop(.7, hexA(hue, .22)); j.g.addColorStop(1, hexA(hue, .08)); }
  cx.beginPath(); cx.moveTo(-s, s * .12); cx.bezierCurveTo(-s, -s * 1.05, s, -s * 1.05, s, s * .12);
  for (let i = 8; i >= 0; i--) { const xx = -s + i * s / 4; cx.quadraticCurveTo(xx + s / 8, s * .26, xx, s * .12); }
  cx.closePath(); cx.fillStyle = j.g; cx.fill(); cx.strokeStyle = j.c75 || (j.c75 = hexA(hue, .75)); cx.lineWidth = 1.4; cx.stroke();
  cx.fillStyle = 'rgba(255,255,255,.25)'; cx.beginPath(); cx.ellipse(-s * .35, -s * .45, s * .18, s * .08, -.6, 0, 7); cx.fill();
  cx.restore();
}

// Rock first, then its outline, then everything that grows on it, so growth sits in front of the edge.
function wall(cx, side, W, H, t, yOf, depthAt, deepK, anems) {
  const pts = [];
  for (let y = -20; y <= H + 20; y += 8) { const d = depthAt(y), w = wallW(d, side) * W; pts.push([side ? W - w : w, y, d]); }
  if (pts.every(p => Math.abs(p[0] - (side ? W : 0)) < .5)) return;
  const edge = side ? W : 0, sg = side ? -1 : 1;
  cx.beginPath(); cx.moveTo(edge, pts[0][1]); for (const p of pts) cx.lineTo(p[0], p[1]); cx.lineTo(edge, pts[pts.length - 1][1]); cx.closePath();
  const shade = d => { const k = Math.min(1, Math.max(0, d / 4000)); return `rgb(${Math.round(30 - 18 * k)},${Math.round(46 - 28 * k)},${Math.round(56 - 34 * k)})`; };
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, shade(pts[0][2])); g.addColorStop(1, shade(pts[pts.length - 1][2]));
  cx.fillStyle = g; cx.fill();
  cx.beginPath(); cx.moveTo(edge, pts[0][1]); for (const p of pts) cx.lineTo(edge + (p[0] - edge) * .55, p[1]); cx.lineTo(edge, pts[pts.length - 1][1]); cx.closePath();
  cx.fillStyle = 'rgba(2,6,10,.35)'; cx.fill();
  // outline
  cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]));
  cx.strokeStyle = OUT; cx.lineWidth = 2.2; cx.stroke();
  cx.beginPath(); pts.forEach((p, i) => { const x = p[0] - sg * 2; i ? cx.lineTo(x, p[1]) : cx.moveTo(x, p[1]); });
  cx.strokeStyle = 'rgba(130,190,200,.08)'; cx.lineWidth = 1.5; cx.stroke();
  // sea grass, rooted just inside the edge at fixed world depths so it never flickers; one path per colour
  const mid = deepK(depthAt(H / 2)), dk = 1 - mid * .2;
  const blades = [new Path2D(), new Path2D(), new Path2D()], tipsP = new Path2D();
  const d0 = Math.max(0, Math.floor(pts[0][2] / 5) * 5), d1 = Math.min(MAXD - 10, pts[pts.length - 1][2]);
  for (let d = d0; d < d1; d += 5) {
    const wf = wallW(d, side); if (wf < .02) continue;
    const amt = GROW[side][d / 5 | 0]; if (amt <= .05) continue;
    const ex = side ? W - wf * W : wf * W, ey = yOf(d), n = 1 + Math.floor(amt * 2.2);
    for (let b = 0; b < n; b++) {
      const h = hash(d * 3.1 + b * 17 + side * 101), L = (11 + h * 26) * amt * (b ? .8 : 1);
      if (L < 4) continue;
      const rx = ex - sg * 3, ry = ey + (b - 1) * 2.2;
      const sway = Math.sin(t * (.9 + h * .6) + d * .05 + b) * .5;
      const ang = Math.atan2(-.55 - h * .5, sg) + sway * sg * .6;
      const tx = rx + Math.cos(ang) * L, ty = ry + Math.sin(ang) * L;
      const mx = rx + Math.cos(ang - sway * sg * .5) * L * .55, my = ry + Math.sin(ang - sway * sg * .5) * L * .55;
      const wdt = 1.6 + h * 1.4, pth = blades[h < .45 ? 0 : h < .8 ? 1 : 2];
      pth.moveTo(rx, ry - wdt); pth.quadraticCurveTo(mx, my - wdt * .6, tx, ty); pth.quadraticCurveTo(mx, my + wdt * .6, rx, ry + wdt); pth.closePath();
      if (mid > .3 && h > .4) { tipsP.moveTo(tx + 1.2, ty); tipsP.arc(tx, ty, 1.2, 0, 7); }
    }
  }
  blades.forEach((pth, i) => { const c = GRASS[i]; cx.fillStyle = `rgb(${c[0] * dk | 0},${c[1] * dk | 0},${c[2] * dk | 0})`; cx.fill(pth); });
  if (mid > .3) { cx.fillStyle = hexA('#7ff0d0', .3 + mid * .4); cx.fill(tipsP); }
  // anemones on top, their base sitting on the rock edge
  for (const a of anems) {
    const y = yOf(a.d), w = wallW(a.d, side) * W, x = side ? W - w + 4 : w - 4;
    cx.save(); cx.translate(x, y + 2); cx.rotate(side ? -1.15 : 1.15); anemone(cx, 0, 0, a.s, t, a.ph, a.hue, deepK(a.d)); cx.restore();
  }
}

export function drawLife(cx, v) {
  const { W, H, t, yOf, surf, dt, depthAt } = v;
  const deep = d => Math.min(1, Math.max(0, (d - 150) / 900));
  for (const j of JELLY) {
    j.fx += j.vx * dt; if (j.fx > 1.15) j.fx = -.15; if (j.fx < -.15) j.fx = 1.15;
    const y = yOf(j.d) + Math.sin(t * .5 + j.ph) * 14; if (y < -j.s * 4 || y > H + j.s * 2 || y < surf + j.s) continue; jelly(cx, j, j.fx * W, y, t);
  }
  const vis = [[], []];
  for (const a of ANEM) { const y = yOf(a.d); if (y > -60 && y < H + 60) vis[a.side].push(a); }
  wall(cx, 0, W, H, t, yOf, depthAt, deep, vis[0]); wall(cx, 1, W, H, t, yOf, depthAt, deep, vis[1]);
}
