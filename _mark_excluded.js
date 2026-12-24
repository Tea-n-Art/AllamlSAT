// Mark the 11 genuinely unresolvable SPR questions clearly
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const UNRESOLVABLE = {
  'bbpt1_Math_17': 'system of equations (equations not recoverable from OCR)',
  'bbpt1_Math_19': 'function table question (question text not recoverable from OCR)',
  'bbpt2_Math_1':  'system of equations (equations not recoverable from OCR)',
  'bbpt2_Math_15': 'line coordinates table (table values not recoverable from OCR)',
  'bbpt3_Math_2':  'equation (equation not recoverable from OCR)',
  'bbpt3_Math_19': 'equation with solution 1+√k (equation not recoverable from OCR)',
  'bbpt4_Math_16': 'system of equations (equations not recoverable from OCR)',
  'bbpt5_Math_9':  'system of equations (equations not recoverable from OCR)',
  'bbpt5_Math_15': 'system of equations (equations not recoverable from OCR)',
  'bbpt6_Math_6':  'graph y-intercept (graph not recoverable from OCR)',
  'bbpt6_Math_17': 'right triangle cos x° (figure not recoverable from OCR)',
};

for (const [id, reason] of Object.entries(UNRESOLVABLE)) {
  const q = findQ(id);
  if (!q) continue;
  // Only update text if it doesn't already have the note
  if (!q.text.includes('excluded from scored practice')) {
    q.text = `[This question references a ${reason}. It has been excluded from scored practice.]`;
  }
  console.log(`✓ ${id}: marked as excluded`);
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nSaved.');
