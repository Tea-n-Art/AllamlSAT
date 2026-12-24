// _dump_blank_merges.js
const qb = require('./question_bank.json');
const ids = ['bbpt1_RW_2','bbpt1_RW_20','bbpt2_RW_17','bbpt2_RW_22'];
for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods)
      if (ids.includes(q.id)) {
        console.log('\n=== ' + q.id + ' ===');
        console.log('PASSAGE:', q.passage);
        console.log('ANSWER:', q.answer);
      }
