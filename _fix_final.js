const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// bbpt7_Math_26: mislabeled as SPR, actually MCQ. Official answer=2=choice B.
const q726 = findQ('bbpt7_Math_26');
q726.spr = false;
q726.answer = 'B';
q726.choicesFixed = true;
console.log('✓ bbpt7_Math_26: spr=false, answer=B (slope≈2)');

// bbpt3_Math_2: restore answer=5 (was nulled because text ends with "= 0" which looks like cutoff)
const q32 = findQ('bbpt3_Math_2');
q32.answer = '5';
console.log('✓ bbpt3_Math_2: answer=5 restored');

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Saved.');
