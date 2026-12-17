// Writes SQL that inserts prompts (and their answers) from data/prompts.js, starting at a prompt id.
// Usage: node scripts/sql-from.mjs 71 > supabase/03_more_prompts.sql
import { P } from '../data/prompts.js';
const from = +(process.argv[2] || 1);
const q = s => s == null || s === '' ? 'null' : "'" + String(s).replace(/'/g, "''") + "'";
const pr = [], an = [];
P.forEach((p, i) => {
  const id = i + 1; if (id < from) return;
  pr.push(`(${id},${q(p[0])},${q(p[1])},${q(p[3])},true)`);
  const seen = new Set(); let rank = 0;
  for (const g of p[2].split(',')) {
    const al = g.split('|').map(s => s.trim()).filter(Boolean); if (!al.length) continue;
    let fic = false, off = false;
    while (/^[~!]/.test(al[0])) { if (al[0][0] === '~') fic = true; else off = true; al[0] = al[0].slice(1); }
    const k = al[0].toLowerCase(); if (seen.has(k)) continue; seen.add(k);
    an.push(`(${id},${rank++},${q(al[0])},${q(al.slice(1).join('|'))},${fic},${off})`);
  }
});
console.log(`-- Adds prompts ${from} to ${P.length} and their answers. Safe to run more than once.
insert into lure.prompts (id, pack, prompt, trim_words, active) values
${pr.join(',\n')}
on conflict (id) do nothing;

insert into lure.answers (prompt_id, rank, name, aliases, fiction, offensive) values
${an.join(',\n')}
on conflict (prompt_id, name) do nothing;`);
