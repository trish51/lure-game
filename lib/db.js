// Supabase access through its REST API, using the secret key (server only).
import { buildPrompt } from './match.js';

const BASE = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const KEY = process.env.SUPABASE_SECRET_KEY || '';

export async function rest(path, { method = 'GET', body, prefer, schema = 'lure' } = {}) {
  if (!BASE || !KEY) throw new Error('Supabase is not configured');
  const h = { apikey: KEY, 'Accept-Profile': schema, 'Content-Profile': schema, 'content-type': 'application/json' };
  if (KEY.startsWith('eyJ')) h.Authorization = 'Bearer ' + KEY; // older service_role keys
  if (prefer) h.Prefer = prefer;
  const r = await fetch(`${BASE}/rest/v1/${path}`, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const t = await r.text();
  if (!r.ok) throw new Error(`db ${r.status} ${path.split('?')[0]}: ${t.slice(0, 200)}`);
  return t ? JSON.parse(t) : null;
}
export const rpc = (fn, args) => rest('rpc/' + fn, { method: 'POST', body: args });

// Small in-memory caches. Each server instance keeps them for a few minutes.
const TTL = 5 * 60 * 1000;
let promptsCache = null;
const promptCache = new Map();

export async function prompts() {
  if (promptsCache && Date.now() - promptsCache.at < TTL) return promptsCache.rows;
  const rows = await rest('prompts?select=id,pack,prompt,trim_words,active&order=id');
  promptsCache = { at: Date.now(), rows };
  return rows;
}

export async function promptData(id) {
  const c = promptCache.get(id);
  if (c && Date.now() - c.at < TTL) return c.p;
  const row = (await prompts()).find(r => r.id === id);
  if (!row) return null;
  const [answers, counts] = await Promise.all([
    rest(`answers?select=id,name,aliases,fiction,offensive&prompt_id=eq.${id}&order=rank,id&limit=5000`),
    rest(`answer_counts?select=answer_id,times&prompt_id=eq.${id}&limit=5000`)
  ]);
  const p = buildPrompt(row, answers, new Map(counts.map(c => [c.answer_id, c.times])));
  promptCache.set(id, { at: Date.now(), p });
  return p;
}
