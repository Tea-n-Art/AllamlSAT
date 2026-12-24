const fs = require('fs');
const qb = require('./question_bank.json');

let fixed = 0;

for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (!q.passage) continue;
      const orig = q.passage;
      // Remove garbage prefixes: rag] ed, mal a], Al a], Al A], 7 ¢, etc.
      q.passage = q.passage
        .replace(/^(rag\]?\s*ed?\s*|mal\s*a\]\s*|Al\s*[aA]\]\s*|[a-z]{1,3}\]\s*ed?\s*|7\s*¢\s*)/i, '')
        .trim();
      if (q.passage !== orig) fixed++;
    }

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Fixed', fixed, 'passages');

// Verify
const remaining = [];
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods)
      if (/^(rag\]|mal a\]|Al [aA]\]|[a-z]{1,3}\] ed)/.test(q.passage||''))
        remaining.push(q.id);
console.log('Remaining garbage passages:', remaining.length, remaining.join(', '));
