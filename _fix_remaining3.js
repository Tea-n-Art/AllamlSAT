// _fix_remaining3.js
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixed = 0;

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}

// Inspect and fix remaining issues
const checks = [
  'bbpt1_RW_23', 'bbpt2_RW_24', 'bbpt3_RW_22', 'bbpt4_RW_25',
  'bbpt6_RW_26', 'bbpt8_RW_10', 'bbpt10_RW_27'
];
for (const id of checks) {
  const q = findQ(id);
  if (!q) continue;
  console.log('\n=== ' + id);
  if (q.passage) console.log('P:', JSON.stringify(q.passage.slice(0, 200)));
  if (q.text) console.log('T:', JSON.stringify(q.text.slice(0, 200)));
}
