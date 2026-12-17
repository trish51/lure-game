// Prompts come from the server without answers. Answers are checked by /api/answer.
export const PACKS = { food: 'Food & drink', nature: 'Wild things', places: 'Places', culture: 'Culture', everyday: 'Everyday', science: 'Science & body', fiction: 'Fiction', mzansi: 'Mzansi' };
// P[i] = [pack, prompt] with .id (database id) and .active
export const P = [];

export async function loadPrompts() {
  const r = await fetch('/api/prompts');
  if (!r.ok) throw new Error('prompts ' + r.status);
  const rows = await r.json();
  P.length = 0;
  for (const x of rows) P.push(Object.assign([x.pack, x.prompt], { id: x.id, active: x.active !== false }));
}

const post = (url, data, ms = 9000) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data), signal: AbortSignal.timeout(ms) });

// -> {hit, key, name, shown, ti, fic, off} or {hit:false}; null if the server could not be reached
export async function checkAnswer(i, answer) {
  try { const r = await post('/api/answer', { id: P[i].id, answer }); return r.ok ? await r.json() : null; } catch (e) { return null; }
}
export function saveDive(rec) {
  return post('/api/finish', { mode: rec.mode, day: rec.mode === 'daily' ? rec.num : null, pack: rec.mode === 'pack' ? rec.num : null, ids: rec.ids.map(i => P[i].id), res: rec.res.map(r => ({ a: r.a, ti: r.ti, pts: r.pts })) }).catch(() => null);
}
export async function curve(rec) {
  try {
    const q = new URLSearchParams({ ids: rec.ids.map(i => P[i].id).join(',') });
    if (rec.mode === 'daily') q.set('day', rec.num);
    const r = await fetch('/api/curve?' + q, { signal: AbortSignal.timeout(6000) });
    return r.ok ? await r.json() : null;
  } catch (e) { return null; }
}
