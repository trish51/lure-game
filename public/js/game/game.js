// Turn flow: prompt -> answer -> the answer sinks -> reveal -> next prompt.
import { P, checkAnswer, saveDive } from '../data.js';
import { $, fmt, cap, esc, hexA, store, settings } from '../util.js';
import { ptsOf, tierOf, T } from './scoring.js';
import { SFX } from '../audio.js';
import { S, yOf, view, bubbles, burst, splash, angler } from '../scene/scene.js';
import { results, partyEnd, handoff, closeMenu, closeSheet } from '../ui.js';

export const G = { players: [], ids: null };
const secs = () => settings.relaxed ? 40 : 25;
let timer = null;
const curP = () => G.players[G.pi];
const prompt = () => P[G.ids[G.i]];
export const show = (id, on) => $(id).classList.toggle('hide', !on);
export function hideAll() { ['title', 'res', 'top', 'rv', 'rbtn', 'tag'].forEach(i => show(i, false)); S.alarm = 0; $('bar').classList.remove('alarm'); }
export function stopTimers() { clearInterval(timer); }
function dots() {
  const pl = curP();
  $('dots').innerHTML = G.ids.map((_, k) => { const r = pl.res[k]; return r ? `<i style="background:${tierOf(r.ti).c};box-shadow:0 0 10px ${tierOf(r.ti).c}"></i>` : `<i class="${k === G.i && !G.done ? 'cur' : ''}"></i>`; }).join('');
}
export function hud() { const pl = curP(); $('hd').textContent = fmt(pl.depth); $('hs').textContent = pl.pts; dots(); $('hud').classList.remove('bare'); }

export function newGame(mode, ids, label, names, num) {
  stopTimers();
  Object.assign(G, { mode, ids, label, num, i: 0, pi: 0, done: false, taken: new Map(), players: (names || ['You']).map(n => ({ n, pts: 0, depth: 0, res: [] })) });
  closeMenu(); closeSheet(); hideAll(); hud(); S.markers = null; S.landed = -1; S.tag = null; S.moonT = 0; S.inGame = true;
  if (S.cam < 20) { S.speed = 1.4; S.camT = 0; S.fishT = 0; setTimeout(() => splash(view().W * .2), 200); setTimeout(() => { S.speed = 3; startTurn(); }, 1100); }
  else startTurn();
}
export function startTurn() { G.players.length > 1 ? handoff(curP(), beginTurn) : beginTurn(); }

// The clock starts as soon as the prompt appears. No countdown.
function beginTurn() {
  const pl = curP(), p = prompt();
  closeSheet(); hideAll(); hud();
  S.camT = pl.depth; S.fishT = pl.depth; S.markers = { base: pl.depth }; S.landed = -1; S.lure = '#a8f4ff';
  $('pn').textContent = `${G.i + 1} / ${G.ids.length}`; $('pt').textContent = p[1];
  $('pwho').textContent = G.players.length > 1 ? pl.n + "'s turn" : ''; show('pwho', G.players.length > 1);
  const nope = $('nope'); nope.classList.remove('go'); nope.textContent = '';
  const pc = $('pcard'); pc.classList.remove('in'); void pc.offsetWidth; pc.classList.add('in');
  const inp = $('inp'); inp.value = ''; const b = $('bar'); b.classList.remove('in', 'shake'); void b.offsetWidth; b.classList.add('in');
  show('top', true); $('dive').disabled = false; G.phase = 'answer';
  try { inp.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
  SFX.go(); S.lureBoost = .5;
  const len = secs() * 1000, t0 = performance.now(); let lastS = secs();
  $('rn').textContent = secs(); $('rc').style.strokeDashoffset = 0;
  stopTimers(); timer = setInterval(() => {
    const left = Math.max(0, len - (performance.now() - t0)), f = left / len, s = Math.ceil(left / 1000);
    $('rc').style.strokeDashoffset = 113 * (1 - f); $('rn').textContent = s;
    if (s !== lastS) { lastS = s; if (s <= 5 && s > 0) SFX.tick(); }
    const al = left < 5000; $('bar').classList.toggle('alarm', al); S.alarm = al ? 1 : 0;
    if (left <= 0) { stopTimers(); timeUp(); }
  }, 50);
}
function wrong(msg) {
  SFX.wrong(); const f = $('nope'); f.textContent = msg; f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  const b = $('bar'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); $('inp').select();
  S.lure = '#ff8a5c'; setTimeout(() => { if (G.phase === 'answer') S.lure = '#a8f4ff'; }, 500);
}
// Answers are checked on the server, so the lists never reach the browser.
async function check(raw) {
  G.phase = 'check'; $('dive').disabled = true; $('bar').classList.add('busy');
  const f = $('nope'), slow = setTimeout(() => { f.classList.remove('go'); f.textContent = 'Listening for an echo…'; f.classList.add('wait'); }, 700);
  const j = await checkAnswer(G.ids[G.i], raw);
  clearTimeout(slow); f.classList.remove('wait'); if (!f.classList.contains('go')) f.textContent = '';
  $('bar').classList.remove('busy'); $('dive').disabled = false;
  return j;
}
$('bar').onsubmit = async ev => {
  ev.preventDefault(); if (G.phase !== 'answer') return;
  const raw = $('inp').value.trim(); if (!raw) return;
  const j = await check(raw);
  if (G.phase === 'late') return land(j && j.hit && !G.taken.has(j.key) ? j : null, raw); // the clock ran out while checking
  if (G.phase !== 'check') return; G.phase = 'answer';
  if (!j) return wrong('Signal lost. Try again');
  if (j.hit) { if (G.taken.has(j.key)) return wrong('Already taken by ' + G.players[G.taken.get(j.key)].n); return land(j, raw); }
  wrong('No echo. Try another');
};
async function timeUp() {
  if (G.phase === 'check') { G.phase = 'late'; return; }
  if (G.phase !== 'answer') return;
  const raw = $('inp').value.trim();
  if (!raw) return land(null, raw);
  const j = await check(raw);
  land(j && j.hit && !G.taken.has(j.key) ? j : null, raw);
}

function land(e, raw) {
  stopTimers(); G.phase = 'sink'; S.alarm = 0; $('bar').classList.remove('alarm');
  const pl = curP(), ti = e ? e.ti : -1, pts = ptsOf(e), sink = pts.total * 10, { W } = view();
  if (e) G.taken.set(e.key, G.pi);
  const p0 = prompt(), shown = e ? e.shown : raw;
  pl.res[G.i] = { q: p0[1], a: e ? shown : (raw || ''), ti, pts: pts.total, bonus: pts.bonus, off: pts.off };
  $('inp').blur(); show('top', false);
  const tag = $('tag'); tag.textContent = cap(e ? shown : (raw || '…')); tag.style.setProperty('--c', '#eaf6fb'); show('tag', true);
  if (!e) {
    SFX.miss(); tag.style.setProperty('--c', '#5e7d91');
    const tr = `translate(${W * .5 - tag.offsetWidth / 2}px,${yOf(pl.depth)}px)`; tag.style.transform = tr;
    tag.animate([{ opacity: 1, filter: 'blur(0)' }, { opacity: 0, filter: 'blur(8px)', transform: tr + ' translateY(-30px)' }], { duration: 1100, fill: 'forwards' });
    setTimeout(() => { show('tag', false); tag.getAnimations().forEach(a => a.cancel()); reveal(ti); }, 900); return;
  }
  SFX.drop(); bubbles(W * .5, yOf(pl.depth), 10, 50); angler.wiggle();
  S.tag = { from: pl.depth, to: pl.depth + sink, t0: performance.now(), dur: Math.min(3400, 1100 + sink * 2), crossed: [], cb: () => {
    const tc = tierOf(ti).c; S.landed = ti; SFX.land(ti); S.lure = tc; S.lureBoost = 1; angler.chomp();
    burst(W * .5, yOf(pl.depth + sink), tc, ti >= 3);
    tag.animate([{ transform: tag.style.transform, opacity: 1 }, { transform: tag.style.transform + ' scale(1.08)', opacity: 0, filter: 'blur(6px)' }], { duration: 520, fill: 'forwards' });
    setTimeout(() => { S.tag = null; show('tag', false); tag.getAnimations().forEach(a => a.cancel()); pl.depth += sink; reveal(ti); }, 480);
  } };
}
export function countUp(set, from, to, ms = 800) { const t0 = performance.now(); const st = n => { const p = Math.max(0, Math.min(1, (n - t0) / ms)); set(fmt(from + (to - from) * (1 - (1 - p) ** 3))); if (p < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); }
function reveal(ti) {
  const pl = curP(), r = pl.res[G.i], t = tierOf(ti); G.phase = 'reveal';
  const oldPts = pl.pts; pl.pts += r.pts; S.camT = pl.depth; S.fishT = pl.depth;
  const nm = $('rname'); nm.classList.toggle('long', t.n.length > 10); nm.style.color = t.c; nm.style.textShadow = `0 0 30px ${hexA(t.c, .5)}`;
  nm.innerHTML = t.n.split('').map((c, i) => `<span style="animation-delay:${i * 35}ms">${c === ' ' ? '&nbsp;' : esc(c)}</span>`).join('');
  $('rq').textContent = r.a ? cap(r.a) : '';
  let chips = `<span style="color:${t.c};background:${hexA(t.c, .13)}">+${ti < 0 ? 0 : T[ti].p}</span>`;
  if (r.bonus) chips += `<span style="color:#ff9ed8;background:rgba(255,158,216,.13)">Fiction +${r.bonus}</span>`;
  if (r.off) chips += `<span style="color:var(--warn);background:rgba(255,138,92,.13)">Offensive ×½</span>`;
  $('rchips').innerHTML = chips;
  ['rq', 'rchips'].forEach(id => { const x = $(id); x.style.animation = 'none'; void x.offsetWidth; x.style.animation = ''; });
  show('rv', true);
  countUp(v => { $('hs').textContent = v; }, oldPts, pl.pts); $('hd').textContent = fmt(pl.depth); dots();
  const lastTurn = G.i === G.ids.length - 1 && G.pi === G.players.length - 1;
  const b = $('rbtn'); b.textContent = lastTurn ? 'Surface' : G.pi < G.players.length - 1 ? 'Next player' : 'Dive deeper';
  b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; show('rbtn', true);
}
$('rbtn').onclick = () => {
  SFX.bloop(); show('rv', false); show('rbtn', false); S.landed = -1;
  if (G.pi < G.players.length - 1) { G.pi++; return startTurn(); }
  G.pi = 0; G.taken = new Map();
  if (G.i < G.ids.length - 1) { G.i++; return startTurn(); }
  finish();
};
function finish() {
  G.done = true; G.phase = 'done'; S.markers = null; dots();
  const pl = G.players[0];
  if (G.players.length === 1) {
    const rec = { mode: G.mode, label: G.label, num: G.num, ids: G.ids, res: pl.res, pts: pl.pts, when: Date.now() };
    const hist = store.get('history', []); hist.unshift({ label: G.label, pts: pl.pts, when: rec.when }); store.set('history', hist.slice(0, 60));
    const st = store.get('stats', { best: 0, games: 0, total: 0 }); st.best = Math.max(st.best, pl.pts); st.games++; st.total += pl.pts; store.set('stats', st);
    if (G.mode === 'daily') { const d = store.get('daily', {}); d[G.num] = rec; store.set('daily', d); }
    store.set('used', G.ids.concat(store.get('used', [])).slice(0, 40));
    G.lastRec = rec; G.saved = saveDive(rec);
  }
  const { W } = view();
  S.speed = 1.1; S.camT = -30; S.fishT = 40; S.fishRate = 1.25; S.swim = .6;
  for (let i = 0; i < 12; i++) setTimeout(() => bubbles(W * .2 + 40, yOf(Math.max(55, S.fish)), 6, 24), i * 130);
  setTimeout(() => { S.speed = 3; S.swim = 0; S.fishRate = 2.2; G.players.length === 1 ? results(G.lastRec) : partyEnd(); }, 1700);
}
