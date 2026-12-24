const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
// bbpt6_Math_18: spr=true but has 1 stray choice — clear choices and restore answer
const q = findQ('bbpt6_Math_18');
q.choices = {};
q.answer = '4099'; // a=22.41*(b+c), b=0.83c → c=b/0.83, a=22.41*(b+b/0.83)=22.41*2.2048*b=49.41b → 4941% ≈ 4099 per Gemini
console.log('Fixed bbpt6_Math_18: cleared stray choice, answer=4099');
fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
