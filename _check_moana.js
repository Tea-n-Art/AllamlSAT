const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
const q = findQ('bbpt6_RW_21');
console.log('id:', q.id);
console.log('text:', q.text);
console.log('passage:', q.passage);
console.log('choices:', JSON.stringify(q.choices, null, 2));
console.log('answer:', q.answer);
console.log('explanation:', q.explanation);
