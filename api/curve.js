// GET /api/curve?ids=1,2,3&day=N -> scores to compare a dive against.
// Uses real daily scores once 30 people have played that day, otherwise pretend players.
import { rest, promptData } from '../lib/db.js';
import { simulate } from '../lib/match.js';
import { send } from '../lib/http.js';

const REAL_MIN = 30;

export default async function handler(req, res) {
  const u = new URL(req.url, 'http://x');
  const ids = (u.searchParams.get('ids') || '').split(',').map(Number).filter(Number.isInteger).slice(0, 10);
  const day = Number(u.searchParams.get('day'));
  if (!ids.length) return send(res, 400, { error: 'bad request' });
  try {
    if (Number.isInteger(day) && day > 0) {
      const rows = await rest(`dives?select=score&mode=eq.daily&day=eq.${day}&limit=1000`);
      if (rows.length >= REAL_MIN) return send(res, 200, { real: true, n: rows.length, scores: rows.map(r => r.score) }, 'public, s-maxage=60');
    }
    const ps = (await Promise.all(ids.map(promptData))).filter(Boolean);
    send(res, 200, { real: false, scores: simulate(ps) }, 'public, s-maxage=600');
  } catch (e) {
    console.error(e); send(res, 500, { error: 'unavailable' });
  }
}
