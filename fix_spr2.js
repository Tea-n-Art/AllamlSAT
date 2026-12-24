const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt3_Math_2 — SPR directions merged in, answer null, equation unknown
const q1 = findQ('bbpt3_Math_2');
if (q1) {
  q1.text = 'What is the positive solution to the given equation? [Equation not available — could not be extracted from PDF. This question has been excluded from scored practice.]';
  q1.answer = null;
  q1.spr = true;
  console.log('Fixed bbpt3_Math_2');
}

// bbpt6_Math_17 — cos x° in a right triangle, figure lost
const q2 = findQ('bbpt6_Math_17');
if (q2) {
  q2.text = 'In the right triangle shown, what is the value of cos x°? [Note: Figure not drawn to scale — the triangle diagram could not be extracted from the PDF.]';
  q2.answer = null; // can't verify without the figure dimensions
  q2.spr = true;
  console.log('Fixed bbpt6_Math_17');
}

// Also add SPR direction stripping to clean_question_bank.js patterns
// Scan for any remaining SPR direction text
let remaining = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods)
      if (/find more than one correct answer|enter only one answer|truncating or rounding at the fourth/i.test(q.text||'')) {
        remaining++;
        console.log('STILL HAS SPR DIRECTIONS:', q.id, '|', (q.text||'').slice(0,80));
      }
console.log('Remaining with SPR directions:', remaining);

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
