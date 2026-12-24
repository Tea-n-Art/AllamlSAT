// _dump2.js
const qb = require('./question_bank.json');
const ids = ['bbpt2_RW_2','bbpt4_RW_20','bbpt8_RW_9','bbpt10_RW_25','bbpt11_RW_15','bbpt2_RW_21','bbpt2_RW_22'];
for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods)
      if (ids.includes(q.id)) {
        console.log('\n=== ' + q.id + ' ===');
        console.log('PASSAGE: ' + q.passage);
        console.log('TEXT: ' + q.text);
        console.log('CHOICES: ' + JSON.stringify(q.choices));
        console.log('ANSWER: ' + q.answer);
        console.log('EXPLANATION: ' + (q.explanation||'').slice(0,300));
      }
