// Regenerates supabase/lure_prompts.csv and lure_answers.csv from data/prompts.js.
// Run from the repo root: node scripts/export-csv.mjs
import { P } from '../data/prompts.js';
import { writeFileSync } from 'fs';
const q = s => /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
let pr = ['id,pack,prompt,trim_words,active'], an = ['prompt_id,rank,name,aliases,fiction,offensive'];
P.forEach((p, i) => {
  const id = i + 1; pr.push([id, p[0], q(p[1]), q(p[3] || ''), 'true'].join(','));
  const seen = new Set(); let rank = 0;
  for (const g of p[2].split(',')) {
    const al = g.split('|').map(s => s.trim()).filter(Boolean); if (!al.length) continue;
    let fic = false, off = false;
    while (/^[~!]/.test(al[0])) { if (al[0][0] === '~') fic = true; else off = true; al[0] = al[0].slice(1); }
    const k = al[0].toLowerCase(); if (seen.has(k)) continue; seen.add(k);
    an.push([id, rank++, q(al[0]), q(al.slice(1).join('|')), fic, off].join(','));
  }
});
writeFileSync('supabase/lure_prompts.csv', pr.join('\n') + '\n');
writeFileSync('supabase/lure_answers.csv', an.join('\n') + '\n');
console.log(pr.length - 1, an.length - 1);
