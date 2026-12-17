// GET /api/prompts -> the prompt list without any answers.
import { prompts } from '../lib/db.js';
import { send } from '../lib/http.js';

export default async function handler(req, res) {
  try {
    const rows = await prompts();
    send(res, 200, rows.map(r => ({ id: r.id, pack: r.pack, prompt: r.prompt, active: r.active })), 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
  } catch (e) {
    console.error(e); send(res, 500, { error: 'unavailable' });
  }
}
