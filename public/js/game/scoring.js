// Tiers, points and prompt selection. Answer matching happens on the server.
import { P } from '../data.js';
import { mulberry, dkey, dateOfNum, store } from '../util.js';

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

// Prompt pools (indexes into P), built after the prompts load.
export const idxOf = f => P.map((_, i) => i).filter(i => P[i].active && f(P[i][0]));
export const MAIN = () => idxOf(k => k !== 'mzansi' && k !== 'fiction');
export const OPEN = () => idxOf(k => k !== 'mzansi');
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
export const dailyIds = n => pick(7, mulberry(dkey(dateOfNum(n)) * 7 + 13), MAIN());

// Unlimited, packs and party deal from a shuffled deck kept per mode on this device:
// every prompt comes up once, in random order, before any prompt repeats.
// New prompts added to the database are shuffled into the current deck.
export function deal(key, n, pool) {
  const byId = new Map(pool.map(i => [P[i].id, i])), K = 'deck:' + key;
  const st = store.get(K, { deck: [], seen: [] });
  let deck = st.deck.filter(id => byId.has(id)), seen = st.seen.filter(id => byId.has(id));
  for (const id of byId.keys()) if (!deck.includes(id) && !seen.includes(id)) deck.splice(Math.floor(Math.random() * (deck.length + 1)), 0, id);
  const out = [];
  while (out.length < Math.min(n, byId.size)) {
    if (!deck.length) {
      // start a fresh round: shuffle everything except what this dive already has
      seen = []; deck = [...byId.keys()].filter(id => !out.includes(id));
      for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
    }
    const id = deck.shift(); out.push(id); seen.push(id);
  }
  store.set(K, { deck, seen });
  return out.map(id => byId.get(id));
}
