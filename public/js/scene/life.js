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
  // short fleshy column; its base sits inside the rock
  const cg = cx.createLinearGradient(0, -22, 0, 0); cg.addColorStop(0, hue ? '#4a3a7a' : '#2a4c78'); cg.addColorStop(1, '#141c2a');
  cx.beginPath(); cx.moveTo(-8, -20); cx.quadraticCurveTo(0, -24, 8, -20); cx.quadraticCurveTo(6, -8, 7, 4); cx.lineTo(-7, 4); cx.quadraticCurveTo(-6, -8, -8, -20); cx.closePath();
  cx.fillStyle = cg; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1.6; cx.stroke();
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



const ANEM_D = [[], []]; for (const a of ANEM) ANEM_D[a.side].push(a.d);
// patchy growth amount along the edge: grass grows in clumps with gaps, thicker around anemones
const growth = (d, side) => {
  const o = side ? 7.3 : 0;
  let g = Math.sin(d * .021 + o) * .6 + Math.sin(d * .057 + o * 2) * .4 + Math.sin(d * .13 + o) * .25 - .15;
  for (const ad of ANEM_D[side]) { const k = Math.abs(d - ad); if (k < 30) g += (1 - k / 30) * 1.1; }
  return Math.max(0, Math.min(1.3, g));
};
const hash = n => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

function wall(cx, side, W, H, t, yOf, depthAt, deepK) {
  const pts = [];
  for (let y = -20; y <= H + 20; y += 8) { const d = depthAt(y), w = wallAt(d, side) * W; pts.push([side ? W - w : w, y, d]); }
  if (pts.every(p => Math.abs(p[0] - (side ? W : 0)) < .5)) return;
  const edge = side ? W : 0, sg = side ? -1 : 1;
  cx.beginPath(); cx.moveTo(edge, pts[0][1]); for (const p of pts) cx.lineTo(p[0], p[1]); cx.lineTo(edge, pts[pts.length - 1][1]); cx.closePath();
  const shade = d => { const k = Math.min(1, Math.max(0, d / 4000)); return `rgb(${Math.round(30 - 18 * k)},${Math.round(46 - 28 * k)},${Math.round(56 - 34 * k)})`; };
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, shade(pts[0][2])); g.addColorStop(1, shade(pts[pts.length - 1][2]));
  cx.fillStyle = g; cx.fill();
  cx.beginPath(); cx.moveTo(edge, pts[0][1]); for (const p of pts) cx.lineTo(edge + (p[0] - edge) * .55, p[1]); cx.lineTo(edge, pts[pts.length - 1][1]); cx.closePath();
  cx.fillStyle = 'rgba(2,6,10,.35)'; cx.fill();
  // fringe of sea grass rooted just inside the edge, at fixed world depths so it never flickers
  const d0 = Math.floor(pts[0][2] / 5) * 5, d1 = pts[pts.length - 1][2];
  for (let d = d0; d < d1; d += 5) {
    const wf = wallAt(d, side); if (wf < .02) continue;
    const amt = growth(d, side); if (amt <= .05) continue;
    const ex = side ? W - wf * W : wf * W, ey = yOf(d);
    const slope = (wallAt(d + 3, side) - wallAt(d - 3, side)) * W / 6;
    let nx = sg * 1, ny = -slope * 0; const ln = Math.hypot(nx, ny + .0001); nx /= ln;
    const blades = 1 + Math.floor(amt * 2.2);
    for (let b = 0; b < blades; b++) {
      const h = hash(d * 3.1 + b * 17 + side * 101), L = (11 + h * 26) * amt * (b ? .8 : 1);
      if (L < 4) continue;
      const rx = ex - sg * 3, ry = ey + (b - 1) * 2.2;
      const sway = Math.sin(t * (.9 + h * .6) + d * .05 + b) * .5;
      const ang = Math.atan2(-.55 - h * .5, nx) + sway * sg * .6;
      const tx = rx + Math.cos(ang) * L, ty = ry + Math.sin(ang) * L;
      const mx = rx + Math.cos(ang - sway * sg * .5) * L * .55, my = ry + Math.sin(ang - sway * sg * .5) * L * .55;
      const wdt = 1.6 + h * 1.4;
      cx.beginPath(); cx.moveTo(rx, ry - wdt); cx.quadraticCurveTo(mx, my - wdt * .6, tx, ty); cx.quadraticCurveTo(mx, my + wdt * .6, rx, ry + wdt); cx.closePath();
      const c = h < .45 ? [50, 104, 86] : h < .8 ? [64, 122, 100] : [92, 76, 118];
      const dk = 1 - deepK(d) * .2;
      cx.fillStyle = `rgb(${Math.round(c[0] * dk)},${Math.round(c[1] * dk)},${Math.round(c[2] * dk)})`; cx.fill();
      if (deepK(d) > .3 && h > .4) { cx.fillStyle = hexA('#7ff0d0', .3 + deepK(d) * .4); cx.beginPath(); cx.arc(tx, ty, 1.2, 0, 7); cx.fill(); }
    }
  }
  // outline over the roots so growth looks like it comes out of the rock
  cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1]));
  cx.strokeStyle = OUT; cx.lineWidth = 2.2; cx.stroke();
  cx.beginPath(); pts.forEach((p, i) => { const x = p[0] - sg * 2; i ? cx.lineTo(x, p[1]) : cx.moveTo(x, p[1]); });
  cx.strokeStyle = 'rgba(130,190,200,.08)'; cx.lineWidth = 1.5; cx.stroke();
}

export function drawLife(cx, v) {
  const { W, H, t, yOf, surf, dt, depthAt } = v;
  const deep = d => Math.min(1, Math.max(0, (d - 150) / 900));
  for (const j of JELLY) {
    j.fx += j.vx * dt; if (j.fx > 1.15) j.fx = -.15; if (j.fx < -.15) j.fx = 1.15;
    const y = yOf(j.d) + Math.sin(t * .5 + j.ph) * 14; if (y < -j.s * 4 || y > H + j.s * 2 || y < surf + j.s) continue; jelly(cx, j.fx * W, y, j.s, t, j.ph, j.hue);
  }
  // anemones first, set into the rock so the wall hides their base
  for (const a of ANEM) {
    const y = yOf(a.d); if (y < -60 || y > H + 60) continue;
    const w = wallAt(a.d, a.side) * W, x = a.side ? W - w + 9 : w - 9;
    cx.save(); cx.translate(x, y + 2); cx.rotate(a.side ? -1.15 : 1.15); anemone(cx, 0, 0, a.s, t, a.ph, a.hue, deep(a.d)); cx.restore();
  }
  wall(cx, 0, W, H, t, yOf, depthAt, deep); wall(cx, 1, W, H, t, yOf, depthAt, deep);
}
