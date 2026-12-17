// POST /api/answer {id, answer} -> whether it lands, and how rare it is.
import { promptData, rpc, rest } from '../lib/db.js';
import { lookup, shownName, key, LONE } from '../lib/match.js';
import { judge, aiReady } from '../lib/ai.js';
import { send, body, limited } from '../lib/http.js';

const MISS = { hit: false };

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (limited(req, 90)) return send(res, 429, { error: 'slow down' });
  const b = await body(req);
  const id = Number(b.id), raw = String(b.answer || '').trim().slice(0, 60);
  if (!Number.isInteger(id) || !raw) return send(res, 400, { error: 'bad request' });
  try {
    const p = await promptData(id);
    if (!p) return send(res, 404, { error: 'no such prompt' });
    const e = lookup(p, raw);
    if (e) {
      if (b.count !== false) await rpc('count_answer', { p_answer: e.id }).catch(err => console.error(err));
      return send(res, 200, { hit: true, key: 'a' + e.id, name: e.name, shown: shownName(p, e, raw), ti: e.ti, fic: e.fic, off: e.off });
    }
    const k = key(p, raw);
    if (!k || k.length < 2) return send(res, 200, MISS);
    // Not on the list: log it for review, then let the AI judge it once.
    let m = await rpc('log_miss', { p_prompt: id, p_answer: k, p_example: raw });
    if (Array.isArray(m)) m = m[0];
    if (!m || m.status === 'rejected') return send(res, 200, MISS);
    if (m.ai_verdict === 'unchecked' && aiReady()) {
      const v = await judge(p.text, raw.replace(/"/g, "'"));
      if (v) {
        m = { ...m, ai_verdict: v.valid ? 'valid' : 'invalid', ai_fiction: v.fiction, ai_offensive: v.offensive };
        await rest(`misses?id=eq.${m.id}`, { method: 'PATCH', body: { ai_verdict: m.ai_verdict, ai_fiction: v.fiction, ai_offensive: v.offensive }, prefer: 'return=minimal' }).catch(err => console.error(err));
      }
    }
    if (m.status === 'approved' || m.ai_verdict === 'valid')
      return send(res, 200, { hit: true, key: 'm' + m.id, name: raw, shown: raw, ti: LONE, fic: !!m.ai_fiction, off: !!m.ai_offensive });
    return send(res, 200, MISS);
  } catch (e) {
    console.error(e); send(res, 500, { error: 'unavailable' });
  }
}
