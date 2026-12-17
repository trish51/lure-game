// Answer matching and rarity, run on the server only.
// Tier indexes match the game: 0 Shallows, 1 Lone light, 2 Schooling, 3 Rare, 4 Abyssal.
export const T = [{ n: 'Shallows', p: 10 }, { n: 'Lone light', p: 150 }, { n: 'Schooling', p: 30 }, { n: 'Rare', p: 60 }, { n: 'Abyssal', p: 100 }];
export const FIC_BONUS = 15;
export const LONE = 1;
// Once a prompt has this many counted answers, rarity comes from real players.
const REAL_MIN = 300;

export const ptsOf = (ti, fic, off) => {
  if (ti < 0) return 0;
  const t = T[ti].p + (fic ? FIC_BONUS : 0);
  return off ? Math.round(t / 2) : t;
};

export const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ')
  .replace(/['’`.!~]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(the|a|an) /, '').replace(/^st /, 'saint ');
export const forms = k => { const f = [k]; if (k.endsWith('ies')) f.push(k.slice(0, -3) + 'y'); if (k.endsWith('es')) f.push(k.slice(0, -2)); if (k.endsWith('s') && !k.endsWith('ss')) f.push(k.slice(0, -1)); return f; };

// prompt: {id, prompt, trim_words}; rows: answers ordered by rank; counts: Map answer_id -> times
export function buildPrompt(prompt, rows, counts = new Map()) {
  const trim = (prompt.trim_words || '').split(' ').filter(Boolean);
  const strip = s => { const w = s.split(' '); while (w.length > 1 && trim.includes(w[w.length - 1])) w.pop(); return w.join(' '); };
  const list = [], seen = new Set();
  for (const r of rows) {
    const nk = norm(r.name); if (!nk || seen.has(nk)) continue; seen.add(nk);
    const al = [r.name, ...(r.aliases || '').split('|')].map(s => s.trim()).filter(Boolean);
    list.push({ id: r.id, name: r.name, rank: list.length, fic: !!r.fiction, off: !!r.offensive, keys: al.map(a => strip(norm(a))).filter(Boolean), times: counts.get(r.id) || 0 });
  }
  let h = 0; for (const e of list) h += 1 / (e.rank + 1);
  let c = 0;
  for (const e of list) { e.share = 1 / (e.rank + 1) / h; e.ti = c < .4 ? 0 : c < .7 ? 2 : c < .9 ? 3 : 4; c += e.share; }
  const total = list.reduce((a, e) => a + e.times, 0);
  if (total >= REAL_MIN) for (const e of list) { const s = e.times / total; e.share = s; e.ti = s > .2 ? 0 : s > .05 ? 2 : s > .01 ? 3 : 4; }
  const idx = new Map();
  for (const e of list) for (const k of e.keys) for (const f of forms(k)) if (f && !idx.has(f)) idx.set(f, e);
  return { id: prompt.id, text: prompt.prompt, strip, list, idx, real: total >= REAL_MIN };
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

export const key = (p, raw) => p.strip(norm(raw));

// Exact match, then one distinctive word, then a small typo allowance.
export function lookup(p, raw) {
  const q = key(p, raw); if (!q) return null;
  for (const f of forms(q)) if (p.idx.has(f)) return p.idx.get(f);
  if (!q.includes(' ') && q.length >= 5) {
    if (!p.words) {
      p.words = new Map();
      for (const e of p.list) { const seen = new Set(); for (const k of e.keys) for (const w of k.split(' ')) if (w.length >= 5 && !seen.has(w)) { seen.add(w); if (!p.words.has(w)) p.words.set(w, []); p.words.get(w).push(e); } }
    }
    for (const f of forms(q)) { const hit = p.words.get(f); if (hit && hit.length < 3) return hit.reduce((a, b) => a.rank <= b.rank ? a : b); }
  }
  const cap = q.length < 6 ? 0 : q.length < 10 ? 1 : 2; if (!cap) return null;
  let best = null, bd = cap + 1;
  for (const [k, e] of p.idx) { if (k.length < 5 || k[0] !== q[0]) continue; const d = lev(q, k, cap); if (d < bd || (d === bd && best && e.rank < best.rank)) { bd = d; best = e; } }
  return bd <= cap ? best : null;
}
// The player's own word if it matched an alias exactly, otherwise the listed name.
export const shownName = (p, e, raw) => e.keys.some(k => forms(key(p, raw)).includes(k)) ? raw : e.name;

// Pretend players for the results curve, until enough real dives exist.
export function simulate(ps, n = 2000) {
  const out = [];
  for (let s = 0; s < n; s++) {
    let sc = 0;
    for (const p of ps) {
      if (!p.list.length || Math.random() < .1) continue;
      let r = Math.random(), acc = 0, e = p.list[p.list.length - 1];
      for (const x of p.list) { acc += x.share; if (r < acc) { e = x; break; } }
      sc += ptsOf(e.ti, e.fic, e.off);
    }
    out.push(sc);
  }
  return out;
}
