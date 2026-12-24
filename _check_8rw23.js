const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
const q = findQ('bbpt8_RW_23');
console.log('answer:', q.answer);
console.log('choice C:', q.choices.C);
console.log('explanation:', q.explanation.slice(0,300));
