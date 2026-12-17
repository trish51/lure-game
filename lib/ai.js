// Gemini check for answers that are not on the list. Each answer is judged once;
// the verdict is stored on its misses row, so the same answer never costs a second call.
const MODELS = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite,gemini-3.1-flash-lite').split(',').map(s => s.trim()).filter(Boolean);
// Calls allowed per server instance per day. The free tier also refuses extra calls on its own.
const DAILY_CAP = +(process.env.GEMINI_DAILY_CAP || 300);
let day = '', used = 0;

export const aiReady = () => !!process.env.GEMINI_API_KEY;

export async function judge(promptText, answer) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; used = 0; }
  if (used >= DAILY_CAP) return null;
  used++;
  const text = `You judge answers in a word game. Prompt: "${promptText}". A player answered: "${answer}".
Is this a fair, correct answer to the prompt that most people would accept? Be generous with common knowledge, slang, brand names, regional words (including South African English and local languages) and reasonable spelling mistakes. Fictional things (characters, places, creatures from films, games, books, anime) count when they fit the prompt. Reject answers that do not fit, are vague filler, or are just the prompt repeated.
Reply with JSON only: {"valid": true or false, "fiction": true if it is fictional, "offensive": true if it is a slur, sexual, or hateful}`;
  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({ contents: [{ parts: [{ text }] }], generationConfig: { temperature: 0, responseMimeType: 'application/json', maxOutputTokens: 200 } }),
        signal: AbortSignal.timeout(7000)
      });
      if (r.status === 404) continue; // model name not available, try the next one
      if (!r.ok) return null;          // quota used up or other error: treat as unchecked
      const j = await r.json();
      const out = (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
      const v = JSON.parse(out.slice(out.indexOf('{'), out.lastIndexOf('}') + 1));
      return { valid: v.valid === true, fiction: v.fiction === true, offensive: v.offensive === true };
    } catch (e) { return null; }
  }
  return null;
}
