// _dump_blanks.js
const qb = require('./question_bank.json');
for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods)
      if (['bbpt11_RW_15','bbpt3_RW_21'].includes(q.id)) {
        console.log('\n=== ' + q.id + ' ===');
        console.log('PASSAGE:', q.passage);
        console.log('CHOICES:', JSON.stringify(q.choices, null, 2));
        console.log('ANSWER:', q.answer);
        console.log('EXPLANATION:', (q.explanation||'').slice(0,400));
      }
