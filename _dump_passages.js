// _dump_passages.js
const qb = require('./question_bank.json');
const ids = [
  'bbpt1_RW_16','bbpt1_RW_27','bbpt2_RW_2','bbpt2_RW_14','bbpt2_RW_15',
  'bbpt2_RW_21','bbpt2_RW_22','bbpt4_RW_20','bbpt4_RW_26',
  'bbpt5_RW_17','bbpt7_RW_10','bbpt7_RW_14','bbpt8_RW_9',
  'bbpt10_RW_25','bbpt11_RW_15'
];
for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods)
      if (ids.includes(q.id)) {
        console.log('\n=== ' + q.id + ' ===');
        console.log('PASSAGE: ' + q.passage);
        console.log('TEXT: ' + q.text);
      }
