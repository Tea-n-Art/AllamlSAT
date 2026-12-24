// _verify_mismatches.js — spot-check 10 mismatches to confirm answer key is right
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id === id) return q; }

const sample = [
  'bbpt11_Math_4','bbpt11_Math_8','bbpt11_RW_9','bbpt11_RW_20',
  'bbpt5_RW_9','bbpt6_RW_16','bbpt6_RW_17','bbpt6_RW_20',
  'bbpt9_RW_16','bbpt4_RW_6'
];

for (const id of sample) {
  const q = findQ(id);
  console.log(`\n=== ${id} ===`);
  console.log(`answer: ${q.answer}`);
  console.log(`choices: ${JSON.stringify(q.choices)}`);
  console.log(`explanation (first 200): ${(q.explanation||'').slice(0,200)}`);
}
