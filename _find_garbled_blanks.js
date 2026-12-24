// _find_garbled_blanks.js
const qb = require('./question_bank.json');
const hits = [];
for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const p = q.passage || '';
      const txt = q.text || '';
      // The pattern: ___—_— or ___—_—s or similar garbled blank
      if (/___[—–-]+_[—–-]+/.test(p) || /___[—–-]+_[—–-]+/.test(txt))
        hits.push({ id: q.id, passage: p, text: txt });
      // Also catch: Charpentier passage specifically
      if (p.includes('Charpentier') || txt.includes('Charpentier'))
        hits.push({ id: q.id, passage: p, text: txt });
    }
// dedupe
const seen = new Set();
for (const h of hits) {
  if (seen.has(h.id)) continue;
  seen.add(h.id);
  console.log('\n=== ' + h.id + ' ===');
  console.log('PASSAGE: ' + h.passage);
  console.log('TEXT: ' + h.text);
}
console.log('\nTotal:', seen.size);
