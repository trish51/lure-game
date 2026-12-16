// The mascot: an illustrated anglerfish drawn from separate parts so each can move.
// Local space is 240 x 180, facing right. Tail, pectoral fin, jaw, eye, dorsal spines and
// the lure on its stalk are all animated.
import { hexA } from '../util.js';

const P2 = d => new Path2D(d);
const TAIL = P2('M48 84 C34 70 20 56 6 50 C11 68 14 82 18 95 C14 108 11 122 6 140 C20 134 34 120 48 106 Z');
const BODY = P2('M44 95 C46 64 86 42 130 42 C166 42 196 56 208 82 C213 92 212 100 206 105 C198 112 178 112 160 108 C144 126 104 138 74 130 C56 125 44 112 44 95 Z');
const BELLY = P2('M66 118 C94 133 132 130 150 112 C128 120 96 122 66 110 Z');
const MOUTH = P2('M160 106 C178 106 196 105 207 101 C205 112 188 120 166 114 Z');
const JAW = P2('M159 107 C172 110 194 109 206 103 C206 113 196 123 178 123 C167 123 160 117 159 107 Z');
const LIP = P2('M160 107 C178 108 196 106 207 101');
const FIN = P2('M104 104 C90 112 84 128 88 140 C100 134 112 122 115 108 Z');
const MARKS = ['M88 70 C98 63 112 63 121 70', 'M95 86 C103 81 112 83 118 88', 'M131 60 C139 55 148 57 152 64', 'M70 98 C76 92 84 92 88 96'].map(P2);
const OUT = '#061214', BODY_A = '#2f5658', BODY_B = '#142a2e', MARK = '#a7a14a';

function teeth(cx, x0, x1, y0, y1, n, len, up) {
  cx.beginPath();
  for (let i = 0; i < n; i++) {
    const f = (i + .5) / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, l = len * (.7 + .3 * Math.sin(i * 2.1) ** 2), w = 3.2;
    cx.moveTo(x - w, y); cx.lineTo(x, y + (up ? -l : l)); cx.lineTo(x + w, y); cx.closePath();
  }
  cx.fillStyle = '#efe6cf'; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1.2; cx.stroke();
}

export function createAngler() {
  const st = { t: 0, chomp: 0, blink: 0, nextBlink: 2.5, lure: { x: 198, y: 6, vx: 0, vy: 0 }, swim: 0, look: { x: 1, y: 0 }, wiggle: 0 };
  return {
    chomp() { st.chomp = 1; },
    wiggle() { st.wiggle = 1; },
    update(dt, swim) {
      st.t += dt; st.swim += (swim - st.swim) * Math.min(1, dt * 3);
      st.chomp = Math.max(0, st.chomp - dt * 1.4); st.wiggle = Math.max(0, st.wiggle - dt * 1.2);
      st.nextBlink -= dt; if (st.nextBlink <= 0) { st.blink = 1; st.nextBlink = 2.5 + Math.random() * 4; }
      st.blink = Math.max(0, st.blink - dt * 7);
      // the lure hangs on a springy stalk and lags behind the body's motion
      const t = st.t, rx = 198 + Math.sin(t * 1.3) * 6, ry = 6 + Math.cos(t * 1.7) * 4 + st.swim * 8;
      const L = st.lure; L.vx += ((rx - L.x) * 26 - L.vx * 4.5) * dt; L.vy += ((ry - L.y) * 26 - L.vy * 4.5) * dt; L.x += L.vx * dt; L.y += L.vy * dt;
    },
    setLook(dx, dy) { const m = Math.hypot(dx, dy) || 1; st.look.x += (dx / m - st.look.x) * .1; st.look.y += (dy / m - st.look.y) * .1; },
    bob(dy) { st.lure.vy += dy; },
    // returns the lure position in screen space so the scene can light things around it
    draw(cx, X, Y, s, lc, boost) {
      const t = st.t, sp = 1 + st.swim * 1.6 + st.wiggle * 3;
      const tail = Math.sin(t * (3.2 + sp * 2)) * (.16 + st.swim * .14 + st.wiggle * .25);
      const fin = Math.sin(t * 6.5) * .28;
      const jawOpen = .02 + .02 * Math.sin(t * 1.4) + Math.sin(Math.min(1, st.chomp) * Math.PI) * .3;
      const tilt = Math.sin(t * 1.1) * .04 - st.swim * .06;
      cx.save(); cx.translate(X, Y); cx.rotate(tilt); cx.scale(s, s); cx.translate(-120, -92);
      cx.lineJoin = 'round'; cx.lineCap = 'round';
      const lx = st.lure.x, ly = st.lure.y;
      // soft light the lure casts on the fish
      const glow = cx.createRadialGradient(lx, ly, 0, lx, ly, 150 + boost * 80);
      glow.addColorStop(0, hexA(lc, .22 + boost * .15)); glow.addColorStop(1, hexA(lc, 0));
      cx.fillStyle = glow; cx.fillRect(lx - 240, ly - 240, 480, 480);
      // tail
      cx.save(); cx.translate(46, 95); cx.rotate(tail); cx.translate(-46, -95);
      cx.fillStyle = '#1d3a3d'; cx.fill(TAIL); cx.strokeStyle = OUT; cx.lineWidth = 2.4; cx.stroke(TAIL);
      cx.strokeStyle = 'rgba(120,170,160,.35)'; cx.lineWidth = 1.2; cx.beginPath();
      for (const yy of [58, 76, 95, 114, 132]) { cx.moveTo(44, 95); cx.lineTo(13, yy); } cx.stroke(); cx.restore();
      // dorsal spines ripple along the back
      cx.beginPath();
      for (let i = 0; i < 7; i++) {
        const bx = 70 + i * 11, by = 58 - i * 2.2 + (i > 3 ? (i - 3) * 1.5 : 0), w = Math.sin(t * 4 - i * .7) * 2;
        cx.moveTo(bx - 4, by + 6); cx.lineTo(bx - 6 + w, by - 12 - (i % 2) * 4); cx.lineTo(bx + 5, by + 4);
      }
      cx.fillStyle = '#183235'; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1.8; cx.stroke();
      // mouth cavity, then body
      cx.fillStyle = '#2a0c12'; cx.fill(MOUTH);
      const bg = cx.createLinearGradient(0, 42, 0, 135); bg.addColorStop(0, BODY_A); bg.addColorStop(1, BODY_B);
      cx.fillStyle = bg; cx.fill(BODY);
      const hl = cx.createRadialGradient(150, 60, 4, 150, 60, 80); hl.addColorStop(0, hexA(lc, .28 + boost * .2)); hl.addColorStop(1, hexA(lc, 0));
      cx.fillStyle = hl; cx.fill(BODY);
      cx.fillStyle = 'rgba(96,140,124,.35)'; cx.fill(BELLY);
      cx.strokeStyle = hexA(MARK, .55); cx.lineWidth = 2; for (const m of MARKS) cx.stroke(m);
      cx.fillStyle = 'rgba(160,200,180,.18)'; for (const [a, b, r] of [[96, 76, 2.5], [108, 100, 2], [128, 82, 2.2], [84, 112, 1.8], [140, 96, 1.6]]) { cx.beginPath(); cx.arc(a, b, r, 0, 7); cx.fill(); }
      teeth(cx, 172, 202, 107, 104, 4, 5, false);
      cx.strokeStyle = OUT; cx.lineWidth = 2.4; cx.stroke(BODY);
      // lower jaw hinges open
      cx.save(); cx.translate(160, 107); cx.rotate(jawOpen); cx.translate(-160, -107);
      teeth(cx, 178, 200, 110, 107, 3, 4, true);
      const jg = cx.createLinearGradient(0, 104, 0, 136); jg.addColorStop(0, '#24474a'); jg.addColorStop(1, '#10242a');
      cx.fillStyle = jg; cx.fill(JAW); cx.strokeStyle = OUT; cx.lineWidth = 2.2; cx.stroke(JAW); cx.restore();
      cx.strokeStyle = OUT; cx.lineWidth = 2.2; cx.stroke(LIP);
      // pectoral fin flutters
      cx.save(); cx.translate(106, 104); cx.rotate(fin); cx.translate(-106, -104);
      cx.fillStyle = 'rgba(52,96,98,.92)'; cx.fill(FIN); cx.strokeStyle = OUT; cx.lineWidth = 1.8; cx.stroke(FIN);
      cx.strokeStyle = 'rgba(150,200,190,.35)'; cx.lineWidth = 1; cx.beginPath(); for (const [a, b] of [[94, 134], [100, 130], [106, 124]]) { cx.moveTo(105, 106); cx.lineTo(a, b); } cx.stroke(); cx.restore();
      // eye: big and round, follows the action, blinks
      const ex = 174, ey = 70;
      cx.fillStyle = OUT; cx.beginPath(); cx.arc(ex, ey, 14, 0, 7); cx.fill();
      cx.save(); cx.beginPath(); cx.arc(ex, ey, 12, 0, 7); cx.clip();
      cx.fillStyle = '#e9c24a'; cx.fillRect(ex - 12, ey - 12, 24, 24);
      cx.fillStyle = '#0a0f10'; cx.beginPath(); cx.ellipse(ex + st.look.x * 4, ey + st.look.y * 3, 6.2, 7, 0, 0, 7); cx.fill();
      cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(ex + st.look.x * 4 - 2.5, ey + st.look.y * 3 - 3, 2.2, 0, 7); cx.fill();
      if (st.blink > 0) { cx.fillStyle = '#1e3b3e'; cx.fillRect(ex - 13, ey - 13, 26, 26 * Math.min(1, st.blink * 1.6)); }
      cx.restore();
      // stalk and lure
      cx.strokeStyle = OUT; cx.lineWidth = 5; cx.beginPath(); cx.moveTo(150, 46); cx.quadraticCurveTo(170, -12, lx, ly); cx.stroke();
      cx.strokeStyle = '#2b4d50'; cx.lineWidth = 2.6; cx.stroke();
      const pulse = .75 + .25 * Math.sin(t * 3.1);
      const lg = cx.createRadialGradient(lx, ly, 0, lx, ly, 34 + boost * 30); lg.addColorStop(0, hexA(lc, .9 * pulse)); lg.addColorStop(.35, hexA(lc, .35 * pulse + boost * .2)); lg.addColorStop(1, hexA(lc, 0));
      cx.fillStyle = lg; cx.fillRect(lx - 70, ly - 70, 140, 140);
      cx.save(); cx.translate(lx, ly); cx.rotate(t * .8); cx.fillStyle = hexA(lc, .85); cx.beginPath();
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, r1 = 6, r2 = 11 + boost * 4 + Math.sin(t * 5 + i) * 1.2; cx.moveTo(Math.cos(a - .18) * r1, Math.sin(a - .18) * r1); cx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); cx.lineTo(Math.cos(a + .18) * r1, Math.sin(a + .18) * r1); }
      cx.fill(); cx.restore();
      cx.fillStyle = '#fffbe6'; cx.beginPath(); cx.arc(lx, ly, 5.5 + boost * 1.5, 0, 7); cx.fill();
      cx.restore();
      const c = Math.cos(tilt), sn = Math.sin(tilt), ox = (lx - 120) * s, oy = (ly - 92) * s;
      return { x: X + ox * c - oy * sn, y: Y + ox * sn + oy * c };
    }
  };
}
