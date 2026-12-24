const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
const q = findQ('bbpt8_RW_23');
q.passage = q.passage.replace(/^dl\s*\d*\]\s*/i, '').trim();
console.log('passage now:', q.passage.slice(0,100));
fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
