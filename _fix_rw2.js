// _fix_rw2.js
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {
      if (q.id === 'bbpt1_RW_2') {
        const old = q.passage;
        // Fix "____in" → "____ in" and "Because ," → "Because"
        q.passage = q.passage
          .replace(/____in\b/, '____ in')
          .replace(/Because\s*,\s*this/, 'Because this');
        console.log('bbpt1_RW_2:', q.passage);
        if (q.passage !== old) fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
      }
    }
