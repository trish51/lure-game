// The mascot: an anglerfish drawn from real anatomy (big head, upturned underbite jaw,
// needle teeth, small eye, tapering body, ragged fan tail, a lure growing from the forehead).
// Every part moves: tail, fins, jaw, eye, and the lure swinging on its stalk.
// Local space is 240 x 180, facing right.
import { hexA } from '../util.js';

const P2 = d => new Path2D(d);
const BODY = P2('M62 88 C80 68 102 50 132 43 C158 37 184 41 200 52 C207 57 209 62 206 66 C196 77 182 89 168 99 C176 113 172 128 156 136 C128 147 92 133 72 110 C67 104 64 100 62 96 Z');
const MOUTH = P2('M206 66 L168 99 L180 106 L218 72 Z');
const JAW = P2('M165 99 C180 97 200 85 218 69 C225 75 225 88 216 100 C204 117 184 129 163 127 C160 117 160 107 165 99 Z');
const TAIL = P2('M66 90 C50 76 32 66 12 63 L19 79 L7 91 L17 103 L8 119 C30 121 50 112 66 102 Z');
const PEC = P2('M128 106 C116 108 104 116 98 126 C108 130 120 126 130 114 Z');
const ANAL = P2('M96 120 C90 128 84 134 76 138 C86 138 96 132 102 124 Z');
const SOFTD = P2('M70 86 C74 74 82 66 92 62 C90 70 86 80 80 90 Z');
const OUT = '#05090b';
const SPOTS = [[118, 66, 2], [134, 58, 1.6], [146, 72, 2.2], [104, 82, 1.8], [126, 92, 1.5], [150, 112, 2], [112, 112, 1.6], [92, 98, 1.4], [160, 60, 1.4], [138, 124, 1.6], [84, 104, 1.2]];

// needle teeth along a line, pointing along a normal
function teeth(cx, x0, y0, x1, y1, n, len, nx, ny) {
  cx.beginPath();
  for (let i = 0; i < n; i++) {
    const f = (i + .5) / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, l = len * (.55 + .45 * Math.abs(Math.sin(i * 1.9 + .4))), w = 1.6;
    const tx = -ny, ty = nx;
    cx.moveTo(x - tx * w, y - ty * w); cx.quadraticCurveTo(x + nx * l * .6 + tx * 1.5, y + ny * l * .6 + ty * 1.5, x + nx * l, y + ny * l); cx.lineTo(x + tx * w, y + ty * w); cx.closePath();
  }
  cx.fillStyle = '#ece4cd'; cx.fill(); cx.strokeStyle = 'rgba(5,9,11,.7)'; cx.lineWidth = .8; cx.stroke();
}

export function createAngler() {
  const st = { t: 0, chomp: 0, blink: 0, nextBlink: 3, lure: { x: 226, y: 2, vx: 0, vy: 0 }, swim: 0, phase: 0, look: { x: 1, y: 0 }, wiggle: 0 };
  return {
    chomp() { st.chomp = 1; },
    wiggle() { st.wiggle = 1; },
    setLook(dx, dy) { const m = Math.hypot(dx, dy) || 1; st.look.x += (dx / m - st.look.x) * .1; st.look.y += (dy / m - st.look.y) * .1; },
    update(dt, swim) {
      st.t += dt; st.swim += (swim - st.swim) * Math.min(1, dt * 4);
      st.phase += dt * (3 + st.swim * 9 + st.wiggle * 6);
      st.chomp = Math.max(0, st.chomp - dt * 1.3); st.wiggle = Math.max(0, st.wiggle - dt * 1.2);
      st.nextBlink -= dt; if (st.nextBlink <= 0) { st.blink = 1; st.nextBlink = 3 + Math.random() * 4; }
      st.blink = Math.max(0, st.blink - dt * 7);
      // the lure hangs on a springy stalk and trails behind when swimming
      const t = st.t, rx = 226 - st.swim * 14 + Math.sin(t * 1.3) * 5, ry = 2 + Math.cos(t * 1.7) * 4 + st.swim * 6;
      const L = st.lure; L.vx += ((rx - L.x) * 24 - L.vx * 4.2) * dt; L.vy += ((ry - L.y) * 24 - L.vy * 4.2) * dt; L.x += L.vx * dt; L.y += L.vy * dt;
    },
    get swim() { return st.swim; },
    // draws the fish; tilt is the body pitch from swimming
    draw(cx, X, Y, s, lc, boost, tilt) {
      const t = st.t, ph = st.phase, sw = st.swim;
      const tail = Math.sin(ph) * (.14 + sw * .22 + st.wiggle * .2);
      const bodyFlex = Math.sin(ph - .8) * (.02 + sw * .05);
      const pec = Math.sin(t * 5 + 1) * .25 * (1 - sw * .7) + sw * .35;
      const jaw = .1 + .03 * Math.sin(t * 1.3) + Math.sin(Math.min(1, st.chomp) * Math.PI) * .34;
      cx.save(); cx.translate(X, Y); cx.rotate(tilt + bodyFlex); cx.scale(s, s); cx.translate(-140, -92);
      cx.lineJoin = 'round'; cx.lineCap = 'round';
      const lx = st.lure.x, ly = st.lure.y;
      // the lure's light falls softly over the head
      const glow = cx.createRadialGradient(lx, ly, 0, lx, ly, 170 + boost * 80);
      glow.addColorStop(0, hexA(lc, .16 + boost * .14)); glow.addColorStop(1, hexA(lc, 0));
      cx.fillStyle = glow; cx.fillRect(lx - 260, ly - 260, 520, 520);
      // tail fin with rays
      cx.save(); cx.translate(64, 96); cx.rotate(tail); cx.translate(-64, -96);
      cx.fillStyle = 'rgba(40,58,62,.9)'; cx.fill(TAIL); cx.strokeStyle = OUT; cx.lineWidth = 2; cx.stroke(TAIL);
      cx.strokeStyle = 'rgba(150,180,180,.35)'; cx.lineWidth = 1.1; cx.beginPath();
      for (const [a, b] of [[12, 64], [16, 78], [9, 91], [16, 103], [9, 118]]) { cx.moveTo(64, 96); cx.lineTo(a + 3, b); } cx.stroke(); cx.restore();
      // soft rear dorsal and anal fins
      for (const F of [SOFTD, ANAL]) { cx.fillStyle = 'rgba(44,62,66,.85)'; cx.fill(F); cx.strokeStyle = OUT; cx.lineWidth = 1.6; cx.stroke(F); }
      // dorsal spines
      cx.beginPath();
      for (let i = 0; i < 5; i++) { const bx = 104 + i * 9, by = 52 - i * 2.2, w = Math.sin(t * 3.5 - i * .8) * 1.6; cx.moveTo(bx - 3, by + 5); cx.lineTo(bx - 4 + w, by - 9 - (i % 2) * 3); cx.lineTo(bx + 3, by + 4); }
      cx.fillStyle = '#1b2a2e'; cx.fill(); cx.strokeStyle = OUT; cx.lineWidth = 1.4; cx.stroke();
      // mouth interior and upper teeth, then body
      cx.fillStyle = '#1a070b'; cx.fill(MOUTH);
      teeth(cx, 204, 67, 172, 95, 6, 15, -.55, .62);
      const bg = cx.createLinearGradient(0, 40, 0, 140); bg.addColorStop(0, '#34494d'); bg.addColorStop(1, '#121c1f');
      cx.fillStyle = bg; cx.fill(BODY);
      const hl = cx.createRadialGradient(lx - 20, ly + 40, 6, lx - 20, ly + 40, 110); hl.addColorStop(0, hexA(lc, .26 + boost * .2)); hl.addColorStop(1, hexA(lc, 0));
      cx.fillStyle = hl; cx.fill(BODY);
      cx.fillStyle = 'rgba(205,225,220,.22)'; for (const [a, b, r] of SPOTS) { cx.beginPath(); cx.arc(a, b, r, 0, 7); cx.fill(); }
      cx.strokeStyle = 'rgba(0,0,0,.25)'; cx.lineWidth = 1.2; cx.beginPath(); cx.moveTo(150, 64); cx.quadraticCurveTo(156, 84, 150, 104); cx.stroke();
      cx.strokeStyle = OUT; cx.lineWidth = 2.2; cx.stroke(BODY);
      // lower jaw: a big underbite that hinges open from the corner of the mouth
      cx.save(); cx.translate(166, 100); cx.rotate(jaw); cx.translate(-166, -100);
      teeth(cx, 170, 99, 214, 72, 7, 17, .5, -.86);
      const jg = cx.createLinearGradient(0, 70, 0, 128); jg.addColorStop(0, '#2c3f43'); jg.addColorStop(1, '#10191c');
      cx.fillStyle = jg; cx.fill(JAW); cx.strokeStyle = OUT; cx.lineWidth = 2.2; cx.stroke(JAW);
      cx.fillStyle = 'rgba(205,225,220,.2)'; for (const [a, b] of [[192, 104], [204, 96], [182, 114]]) { cx.beginPath(); cx.arc(a, b, 1.5, 0, 7); cx.fill(); }
      cx.restore();
      // pectoral fin fan, tucks back when swimming fast
      cx.save(); cx.translate(130, 108); cx.rotate(pec); cx.translate(-130, -108);
      cx.fillStyle = 'rgba(58,80,84,.92)'; cx.fill(PEC); cx.strokeStyle = OUT; cx.lineWidth = 1.5; cx.stroke(PEC);
      cx.strokeStyle = 'rgba(170,200,200,.35)'; cx.lineWidth = .9; cx.beginPath(); for (const [a, b] of [[100, 124], [106, 127], [114, 126], [122, 120]]) { cx.moveTo(128, 108); cx.lineTo(a, b); } cx.stroke(); cx.restore();
      // small eye that tracks the action and blinks
      const ex = 178, ey = 58;
      cx.fillStyle = OUT; cx.beginPath(); cx.arc(ex, ey, 7.5, 0, 7); cx.fill();
      cx.save(); cx.beginPath(); cx.arc(ex, ey, 6.2, 0, 7); cx.clip();
      cx.fillStyle = '#c9d6c8'; cx.fillRect(ex - 7, ey - 7, 14, 14);
      cx.fillStyle = '#060a0b'; cx.beginPath(); cx.arc(ex + st.look.x * 2, ey + st.look.y * 1.6, 3.6, 0, 7); cx.fill();
      cx.fillStyle = hexA(lc, .9); cx.beginPath(); cx.arc(ex + st.look.x * 2 - 1.4, ey + st.look.y * 1.6 - 1.6, 1.2, 0, 7); cx.fill();
      if (st.blink > 0) { cx.fillStyle = '#26383c'; cx.fillRect(ex - 7, ey - 7, 14, 14 * Math.min(1, st.blink * 1.6)); }
      cx.restore();
      // stalk from the forehead to the lure
      cx.strokeStyle = OUT; cx.lineWidth = 4.2; cx.beginPath(); cx.moveTo(170, 41); cx.quadraticCurveTo(186, -14, lx, ly); cx.stroke();
      cx.strokeStyle = '#3b5054'; cx.lineWidth = 2.2; cx.stroke();
      // the lure: a soft glowing bulb, no rays
      const pulse = .8 + .2 * Math.sin(t * 2.6) + .05 * Math.sin(t * 13);
      const lg = cx.createRadialGradient(lx, ly, 0, lx, ly, 48 + boost * 34);
      lg.addColorStop(0, hexA(lc, .75 * pulse)); lg.addColorStop(.25, hexA(lc, .28 * pulse + boost * .15)); lg.addColorStop(1, hexA(lc, 0));
      cx.fillStyle = lg; cx.fillRect(lx - 90, ly - 90, 180, 180);
      const ang = Math.atan2(ly + 14, lx - 186);
      cx.save(); cx.translate(lx, ly); cx.rotate(ang + Math.PI / 2);
      cx.fillStyle = hexA(lc, .55); cx.beginPath(); cx.ellipse(0, -1, 6.5, 8.5, 0, 0, 7); cx.fill();
      cx.fillStyle = '#f4ffff'; cx.beginPath(); cx.ellipse(0, -1.5, 3.6 + boost, 4.8 + boost, 0, 0, 7); cx.fill();
      cx.restore();
      cx.restore();
    }
  };
}
