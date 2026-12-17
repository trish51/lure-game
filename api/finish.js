// POST /api/finish -> saves one finished dive.
import { rest } from '../lib/db.js';
import { send, body, limited } from '../lib/http.js';

const MODES = { daily: 'daily', unlimited: 'unlimited', pack: 'pack', mzansi: 'pack' };

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  if (limited(req, 20)) return send(res, 429, { error: 'slow down' });
  const b = await body(req);
  const mode = MODES[b.mode];
  const ids = Array.isArray(b.ids) ? b.ids.map(Number).filter(Number.isInteger).slice(0, 10) : [];
  const answers = Array.isArray(b.res) ? b.res.slice(0, 10).map(r => ({ a: String(r.a || '').slice(0, 60), tier: Number(r.ti), pts: Number(r.pts) || 0 })) : [];
  const score = answers.reduce((a, r) => a + Math.max(0, Math.min(330, r.pts)), 0);
  if (!mode || !ids.length || answers.length !== ids.length) return send(res, 400, { error: 'bad request' });
  try {
    await rest('dives', { method: 'POST', prefer: 'return=minimal', body: {
      mode, day: mode === 'daily' && Number.isInteger(b.day) ? b.day : null,
      pack: b.mode === 'mzansi' ? 'mzansi' : mode === 'pack' ? String(b.pack || '').slice(0, 30) : null,
      prompt_ids: ids, answers, score
    } });
    send(res, 200, { ok: true });
  } catch (e) {
    console.error(e); send(res, 500, { error: 'unavailable' });
  }
}
