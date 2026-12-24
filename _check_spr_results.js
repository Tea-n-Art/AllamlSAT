// Check what answers were set and identify bad ones
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const checkIds = ['bbpt2_Math_1','bbpt2_Math_15','bbpt2_Math_21','bbpt3_Math_2',
  'bbpt3_Math_16','bbpt3_Math_19','bbpt4_Math_15','bbpt4_Math_16',
  'bbpt5_Math_9','bbpt5_Math_15','bbpt6_Math_18','bbpt7_Math_26','bbpt1_Math_17'];

for (const id of checkIds) {
  const q = findQ(id);
  console.log(`${id}: answer="${q.answer}" | text: ${q.text.slice(0,80)}`);
}

// Show remaining no-answer
console.log('\n--- Still no answer ---');
for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods)
  if (q.spr && !q.answer) console.log(`  ${q.id}: ${q.text.slice(0,80)}`);
