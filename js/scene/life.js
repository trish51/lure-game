// Illustrated sea life in the same style as the anglerfish: outlined, shaded, gently animated.
// Rock ledges carry glowing anemones, sea fans and sea whips; jellyfish, small fish,
// lanternfish and sea cucumbers live at fitting depths.
import { mulberry, hexA } from '../util.js';

const OUT = '#050c10';
const R = mulberry(4242);

// ---------- pre-rendered plant sprites (drawn once) ----------
function fanSprite(color, seed) {
  const r = mulberry(seed), c = document.createElement('canvas'); c.width = 150; c.height = 170;
  const g = c.getContext('2d'); g.lineCap = 'round';
  const branch = (x, y, a, len, w, depth) => {
    if (depth === 0 || len < 4) return;
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.strokeStyle = OUT; g.lineWidth = w + 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    const n = depth > 3 ? 2 : 2 + (r() < .3 ? 1 : 0);
    for (let i = 0; i < n; i++) branch(x2, y2, a + (i - (n - 1) / 2) * (.45 + r() * .25), len * (.68 + r() * .12), Math.max(1, w * .7), depth - 1);
  };
  branch(75, 168, -Math.PI / 2, 38, 6, 7);
  return c;
}
function whipSprite(seed) {
  const r = mulberry(seed), c = document.createElement('canvas'); c.width = 70; c.height = 170;
  const g = c.getContext('2d'); g.lineCap = 'round';
  g.strokeStyle = OUT; g.lineWidth = 5; g.beginPath(); g.moveTo(35, 168); g.quadraticCurveTo(30, 90, 36, 10); g.stroke();
  g.strokeStyle = '#2d4d5a'; g.lineWidth = 3; g.stroke();
  for (let y = 150; y > 14; y -= 6) {
    const k = (168 - y) / 160, l = 22 * Math.sin(Math.PI * Math.min(1, k * 1.15)) + 4, x = 35 - 4 * k;
    for (const sd of [-1, 1]) { g.strokeStyle = OUT; g.lineWidth = 3.2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + sd * l * .6, y - 3, x + sd * l, y - 8 - r() * 3); g.stroke(); g.strokeStyle = '#33596a'; g.lineWidth = 1.6; g.stroke(); }
  }
  return c;
}
const FANS = [fanSprite('#8a3446', 1), fanSprite('#7b2f55', 2), fanSprite('#2f6b74', 3)];
const WHIPS = [whipSprite(4), whipSprite(5)];

// ---------- world layout ----------
const LEDGES = [];
for (let d = 120; d < 7600; d += 170 + R() * 230) {
  const side = LEDGES.length % 2 === 0 ? R() < .7 : R() < .3;
  const items = [];
  const n = 1 + (R() < .55 ? 1 : 0) + (R() < .25 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const k = R(); items.push({ kind: k < .45 ? 'anem' : k < .75 ? 'fan' : d > 2600 && k > .9 ? 'cuke' : 'whip', at: .2 + R() * .6, ph: R() * 6, s: .55 + R() * .4, v: Math.floor(R() * 3), hue: R() < .6 ? 0 : 1 });
  }
  const pts = []; for (let i = 0; i <= 6; i++) pts.push(R());
  LEDGES.push({ d, side, w: .2 + R() * .14, h: 34 + R() * 40, pts, items });
}
const JELLY = []; for (let i = 0; i < 9; i++) JELLY.push({ d: 160 + R() * 5200, fx: .1 + R() * .8, s: 18 + R() * 16, ph: R() * 6, hue: R() < .55 ? '#7ff3ff' : '#c5a8ff', vx: (R() - .5) * .006 });
const SCHOOLS = []; for (let i = 0; i < 4; i++) { const fish = []; const n = 5 + Math.floor(R() * 4); for (let k = 0; k < n; k++) fish.push({ dx: (R() - .5) * 90, dy: (R() - .5) * 26, s: .8 + R() * .4, ph: R() * 6 }); SCHOOLS.push({ d: 25 + R() * 330, fx: R(), vx: (R() < .5 ? -1 : 1) * (.012 + R() * .012), fish }); }
const LANTERN = []; for (let i = 0; i < 10; i++) LANTERN.push({ d: 650 + R() * 2600, fx: R(), vx: (R() < .5 ? -1 : 1) * (.006 + R() * .01), ph: R() * 6, s: .8 + R() * .5 });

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
function cucumber(cx, x, y, s, t, ph) {
  cx.save(); cx.translate(x, y); cx.scale(s, s);
  const w = 1 + Math.sin(t * .8 + ph) * .04;
  cx.beginPath(); cx.moveTo(-30 * w, 0);
  for (let i = 0; i <= 12; i++) { const f = i / 12, xx = -30 * w + f * 60 * w, yy = -14 * Math.sin(Math.PI * f) - (i % 2) * 2.5; cx.lineTo(xx, yy); }
  cx.lineTo(30 * w, 0); cx.closePath();
  const g = cx.createLinearGradient(0, -16, 0, 0); g.addColorStop(0, '#5c3d9c'); g.addColorStop(1, '#2d1d55');
  cx.fillStyle = g; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 2; cx.stroke();
  cx.fillStyle = 'rgba(200,170,255,.35)'; for (let i = 0; i < 7; i++) { cx.beginPath(); cx.arc(-22 + i * 7.5, -8 - Math.sin(i) * 2, 1.4, 0, 7); cx.fill(); }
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
function smallFish(cx, x, y, s, dir, t, ph) {
  cx.save(); cx.translate(x, y); cx.scale(dir * s, s);
  const tw = Math.sin(t * 9 + ph) * .3;
  cx.save(); cx.translate(-9, 0); cx.rotate(tw); cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(-8, -5); cx.lineTo(-7, 0); cx.lineTo(-8, 5); cx.closePath();
  cx.fillStyle = '#35576a'; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1.2; cx.stroke(); cx.restore();
  const g = cx.createLinearGradient(0, -5, 0, 5); g.addColorStop(0, '#7fa2b4'); g.addColorStop(1, '#2d4a5a');
  cx.beginPath(); cx.ellipse(0, 0, 11, 4.6, 0, 0, 7); cx.fillStyle = g; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1.2; cx.stroke();
  cx.fillStyle = '#0a1418'; cx.beginPath(); cx.arc(6, -1, 1.3, 0, 7); cx.fill();
  cx.restore();
}
function lantern(cx, x, y, s, dir, t, ph) {
  cx.save(); cx.translate(x, y); cx.scale(dir * s, s);
  const tw = Math.sin(t * 6 + ph) * .25;
  cx.save(); cx.translate(-12, 0); cx.rotate(tw); cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(-9, -6); cx.lineTo(-9, 6); cx.closePath(); cx.fillStyle = '#0d1a22'; cx.fill(); cx.strokeStyle = OUT; cx.stroke(); cx.restore();
  cx.beginPath(); cx.moveTo(-13, 0); cx.quadraticCurveTo(0, -8, 14, -1); cx.quadraticCurveTo(10, 6, -13, 0); cx.fillStyle = '#122430'; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1.2; cx.stroke();
  for (let i = 0; i < 5; i++) { const a = .5 + .5 * Math.sin(t * 2.4 + ph + i); cx.fillStyle = `rgba(110,240,255,${.5 + a * .5})`; cx.beginPath(); cx.arc(-8 + i * 4.5, 2.2, 1.1, 0, 7); cx.fill(); }
  cx.fillStyle = '#9fe9ff'; cx.beginPath(); cx.arc(9, -2, 1.6, 0, 7); cx.fill();
  cx.restore();
}

export function drawLife(cx, v) {
  const { W, H, t, yOf, surf, dt } = v;
  const deep = d => Math.min(1, Math.max(0, (d - 150) / 900));
  // swimmers behind the ledges
  for (const sc of SCHOOLS) {
    sc.fx += sc.vx * dt; if (sc.fx > 1.3) sc.fx = -.3; if (sc.fx < -.3) sc.fx = 1.3;
    const y = yOf(sc.d); if (y < -60 || y > H + 60) continue;
    for (const f of sc.fish) { const fy = y + f.dy + Math.sin(t * 1.3 + f.ph) * 4; if (fy < surf + 8) continue; smallFish(cx, sc.fx * W + f.dx + Math.sin(t * .9 + f.ph) * 5, fy, f.s, Math.sign(sc.vx), t, f.ph); }
  }
  for (const l of LANTERN) {
    l.fx += l.vx * dt; if (l.fx > 1.2) l.fx = -.2; if (l.fx < -.2) l.fx = 1.2;
    const y = yOf(l.d) + Math.sin(t * .8 + l.ph) * 6; if (y < -30 || y > H + 30) continue; lantern(cx, l.fx * W, y, l.s, Math.sign(l.vx), t, l.ph);
  }
  for (const j of JELLY) {
    j.fx += j.vx * dt; if (j.fx > 1.15) j.fx = -.15; if (j.fx < -.15) j.fx = 1.15;
    const y = yOf(j.d) + Math.sin(t * .5 + j.ph) * 14; if (y < -j.s * 4 || y > H + j.s * 2 || y < surf + j.s) continue; jelly(cx, j.fx * W, y, j.s, t, j.ph, j.hue);
  }
  // ledges with their plants
  for (const L of LEDGES) {
    const y = yOf(L.d); if (y < -200 || y - L.h > H + 40) continue;
    const w = L.w * W, X = v => L.side ? v : W - v, top = i => y - L.h * (.55 + L.pts[i] * .45);
    cx.beginPath(); cx.moveTo(X(-10), y + 400);
    for (let i = 0; i <= 6; i++) cx.lineTo(X(-10 + (w + 10) * i / 6), top(i) + (i === 6 ? L.h * .5 : 0));
    cx.lineTo(X(w * .85), y + 400); cx.closePath();
    const g = cx.createLinearGradient(0, y - L.h, 0, y + 200); g.addColorStop(0, '#1a2a33'); g.addColorStop(1, '#070d11');
    cx.fillStyle = g; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 2; cx.stroke();
    cx.strokeStyle = 'rgba(140,190,200,.12)'; cx.lineWidth = 1.5; cx.beginPath(); for (let i = 0; i <= 5; i++) { const px = X(-10 + (w + 10) * i / 6); i ? cx.lineTo(px, top(i) + 2) : cx.moveTo(px, top(i) + 2); } cx.stroke();
    for (const it of L.items) {
      const ix = X(w * it.at), k = Math.min(6, Math.round(it.at * 6)), iy = top(k) + 2;
      if (it.kind === 'anem') anemone(cx, ix, iy, it.s, t, it.ph, it.hue, deep(L.d));
      else if (it.kind === 'cuke') cucumber(cx, ix, iy, it.s * .9, t, it.ph);
      else { const sp = it.kind === 'fan' ? FANS[it.v] : WHIPS[it.v % 2], sc = it.s * .55, rot = Math.sin(t * .9 + it.ph) * .05;
        cx.save(); cx.translate(ix, iy); cx.rotate(rot); cx.globalAlpha = .95; cx.drawImage(sp, -sp.width * sc / 2, -sp.height * sc, sp.width * sc, sp.height * sc); cx.restore(); cx.globalAlpha = 1; }
    }
  }
}
