// Compute remaining SPR answers mathematically from question text
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// Show full question text for each remaining unknown
const remaining = ['bbpt4_Math_11','bbpt4_Math_15','bbpt4_Math_16',
  'bbpt5_Math_4','bbpt5_Math_9','bbpt5_Math_15',
  'bbpt6_Math_16','bbpt6_Math_18','bbpt7_Math_11'];

for (const id of remaining) {
  const q = findQ(id);
  console.log(`\n=== ${id} ===`);
  console.log(`text: ${q.text}`);
  if (q.tableData) console.log(`table: ${q.tableData}`);
  console.log(`explanation: ${(q.explanation||'').slice(0,300)}`);
}
