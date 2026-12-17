// Answer matching and scoring.
import { P } from '../data/prompts.js';
import { mulberry, dkey, dateOfNum } from '../util.js';

export const T = [
  { n: 'Shallows', p: 10, c: '#a9c3d3', e: '⬜' },
  { n: 'Lone light', p: 150, c: '#ff8ad8', e: '🟥' },
  { n: 'Schooling', p: 30, c: '#2ee6d6', e: '🟦' },
  { n: 'Rare', p: 60, c: '#a78bfa', e: '🟪' },
  { n: 'Abyssal', p: 100, c: '#ffc857', e: '🟨' }
];
export const MISS = { n: 'Nothing landed', p: 0, c: '#5e7d91', e: '⬛' };
export const FIC_BONUS = 15;
export const tierOf = ti => ti < 0 ? MISS : T[ti];
export const ptsOf = e => {
  if (!e) return { base: 0, bonus: 0, total: 0 };
  const base = T[e.ti].p, bonus = e.fic ? FIC_BONUS : 0;
  let total = base + bonus;
  if (e.off) total = Math.round(total / 2);
  return { base, bonus, total, off: !!e.off };
};

export const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' and ')
  .replace(/['’`.!~]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(the|a|an) /, '').replace(/^st /, 'saint ');
export const forms = k => { const f = [k]; if (k.endsWith('ies')) f.push(k.slice(0, -3) + 'y'); if (k.endsWith('es')) f.push(k.slice(0, -2)); if (k.endsWith('s') && !k.endsWith('ss')) f.push(k.slice(0, -1)); return f; };

// Parse a prompt's answer list once: rank by position, tier by share of a Zipf-like curve.
export function build(p) {
  if (p.idx) return p;
  const trim = (p[3] || '').split(' ').filter(Boolean);
  p.strip = s => { const w = s.split(' '); while (w.length > 1 && trim.includes(w[w.length - 1])) w.pop(); return w.join(' '); };
  p.idx = new Map(); p.list = []; const seen = new Set();
  for (const g of p[2].split(',')) {
    const al = g.split('|').map(s => s.trim()).filter(Boolean); if (!al.length) continue;
    let fic = false, off = false;
    while (/^[~!]/.test(al[0])) { if (al[0][0] === '~') fic = true; else off = true; al[0] = al[0].slice(1); }
    const nk = norm(al[0]); if (seen.has(nk)) continue; seen.add(nk);
    p.list.push({ name: al[0], rank: p.list.length, fic, off, keys: al.map(a => p.strip(norm(a))) });
  }
  let h = 0; for (const e of p.list) h += 1 / (e.rank + 1);
  let c = 0;
  for (const e of p.list) { e.share = 1 / (e.rank + 1) / h; e.ti = c < .4 ? 0 : c < .7 ? 2 : c < .9 ? 3 : 4; c += e.share; }
  for (const e of p.list) for (const k of e.keys) for (const f of forms(k)) if (f && !p.idx.has(f)) p.idx.set(f, e);
  return p;
}
function lev(a, b, cap) {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let mn = i;
    for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < mn) mn = cur[j]; }
    if (mn > cap) return cap + 1; prev = cur;
  }
  return prev[b.length];
}
// Exact match first, then a small typo allowance on longer words.
export function lookup(p, raw) {
  build(p); const q = p.strip(norm(raw)); if (!q) return null;
  for (const f of forms(q)) if (p.idx.has(f)) return p.idx.get(f);
  // one distinctive word from a longer answer counts: "scooby" -> Scooby Doo, "homer" -> Homer Simpson.
  // Words shared by 3+ answers in this prompt (like "cheese") are too generic to count.
  if (!q.includes(' ') && q.length >= 4) {
    if (!p.words) {
      p.words = new Map();
      for (const e of p.list) { const seen = new Set(); for (const k of e.keys) for (const w of k.split(' ')) if (w.length >= 4 && !seen.has(w)) { seen.add(w); if (!p.words.has(w)) p.words.set(w, []); p.words.get(w).push(e); } }
    }
    for (const f of forms(q)) { const hit = p.words.get(f); if (hit && hit.length < 3) return hit.reduce((a, b) => a.rank <= b.rank ? a : b); }
  }
  // typos: none under 6 letters, 1 up to 9, 2 beyond; the first letter must match
  const cap = q.length < 6 ? 0 : q.length < 10 ? 1 : 2; if (!cap) return null;
  let best = null, bd = cap + 1;
  for (const [k, e] of p.idx) { if (k.length < 5 || k[0] !== q[0]) continue; const d = lev(q, k, cap); if (d < bd || (d === bd && best && e.rank < best.rank)) { bd = d; best = e; } }
  return bd <= cap ? best : null;
}
// What to show: the player's own word if it matched an alias exactly, otherwise the canonical name.
export const shownName = (p, e, raw) => e && e.keys && e.keys.some(k => forms(p.strip(norm(raw))).includes(k)) ? raw : (e ? e.name : raw);

// Prompt pools
export const idxOf = f => P.map((_, i) => i).filter(i => f(P[i][0]));
export const MAIN = idxOf(k => k !== 'mzansi' && k !== 'fiction');
export const OPEN = idxOf(k => k !== 'mzansi');
export function pick(n, rand, pool, avoid) {
  const a = pool.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  const out = [], used = {}, ok = i => !avoid || !avoid.includes(i);
  for (const pass of [0, 1, 2]) for (const i of a) {
    if (out.length >= n) break; if (out.includes(i)) continue;
    const k = P[i][0]; if (pass < 1 && (used[k] || 0) >= 2) continue; if (pass < 2 && !ok(i)) continue;
    used[k] = (used[k] || 0) + 1; out.push(i);
  }
  return out;
}
export const dailyIds = n => pick(7, mulberry(dkey(dateOfNum(n)) * 7 + 13), MAIN);

// Simulated score distribution for the results curve (until live data exists).
export function simulate(ids) {
  const ps = ids.map(i => build(P[i])), out = [];
  for (let s = 0; s < 3000; s++) {
    let sc = 0;
    for (const p of ps) { if (Math.random() < .1) continue; let r = Math.random(), acc = 0, e = p.list[p.list.length - 1]; for (const x of p.list) { acc += x.share; if (r < acc) { e = x; break; } } sc += ptsOf(e).total; }
    out.push(sc);
  }
  return out;
}
