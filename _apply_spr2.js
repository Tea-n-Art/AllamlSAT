// Apply computed SPR answers
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

let fixed = 0;
function set(id, answer, note) {
  const q = findQ(id);
  if (!q) return;
  if (q.answer) { console.log(`  SKIP ${id} (already has answer=${q.answer})`); return; }
  q.answer = answer;
  fixed++;
  console.log(`  ✓ ${id}: ${answer}  (${note})`);
}

// Computable from question text
set('bbpt5_Math_4',  '2/7',   'P(blue) = 2 blue / 7 total houses');
set('bbpt6_Math_16', '15/31', 'P(maple | ≥20ft) = 5×9 / (6×8 + 5×9) = 45/93 = 15/31');
set('bbpt7_Math_11', '45',    'f(x)=(x-44)(x-46), vertex at x=(44+46)/2=45');

// bbpt4_Math_11 is MCQ (explanation says "Choice A marked as answer key")
// but spr=true — check if it has choices
const q411 = findQ('bbpt4_Math_11');
console.log(`\nbbpt4_Math_11: spr=${q411.spr}, choices=${JSON.stringify(q411.choices)}, answer=${q411.answer}`);

// bbpt4_Math_15, bbpt4_Math_16, bbpt5_Math_9, bbpt5_Math_15, bbpt6_Math_18 —
// equations omitted by OCR or MCQ mislabeled as SPR — leave as null

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\nApplied ${fixed} answers`);
