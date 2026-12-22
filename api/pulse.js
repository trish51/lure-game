// GET /api/pulse: a few tiny database reads, run daily by Vercel Cron (see vercel.json)
// so the free Supabase project never counts as inactive and gets paused.
import { rest } from '../lib/db.js';
import { send } from '../lib/http.js';

export default async function handler(req, res) {
  // Vercel sends this header on cron runs when CRON_SECRET is set; anyone else is turned away.
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.authorization !== `Bearer ${secret}`) return send(res, 401, { error: 'unauthorised' });
  try {
    const [p, a, d] = await Promise.all([
      rest('prompts?select=id&limit=1'),
      rest('answers?select=id&limit=1'),
      rest('dives?select=id&order=id.desc&limit=1')
    ]);
    send(res, 200, { ok: true, prompts: p.length, answers: a.length, lastDive: d[0]?.id ?? null, at: new Date().toISOString() });
  } catch (e) {
    console.error(e); send(res, 500, { error: 'unavailable' });
  }
}
