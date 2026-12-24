const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const ANSWERS = {
  'bbpt1_Math_19': '192',
  'bbpt2_Math_1':  '6',
  'bbpt2_Math_15': '33',
  // bbpt3_Math_2: UNKNOWN — leave null
  'bbpt3_Math_19': '10',
  'bbpt4_Math_16': '72',
  'bbpt5_Math_9':  '-6',
  'bbpt5_Math_15': '10',
  'bbpt6_Math_6':  '31',
  'bbpt6_Math_17': '11/28',
};

let fixed = 0;
for (const [id, answer] of Object.entries(ANSWERS)) {
  const q = findQ(id);
  if (!q) { console.log(`SKIP ${id} — not found`); continue; }
  q.answer = answer;
  fixed++;
  console.log(`✓ ${id} = ${answer}`);
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\nApplied ${fixed} answers from Gemini.`);
