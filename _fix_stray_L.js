const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// bbpt1_RW_16: "showed a significant L preference" — stray L
const q116 = findQ('bbpt1_RW_16');
console.log('bbpt1_RW_16:', q116.passage.slice(q116.passage.indexOf('significant')-5, q116.passage.indexOf('significant')+40));
q116.passage = q116.passage.replace(/\bsignificant\s+L\s+preference\b/g, 'significant preference');

// bbpt2_RW_21: "__all historical L designations" — stray L
const q221 = findQ('bbpt2_RW_21');
console.log('bbpt2_RW_21:', q221.passage.slice(q221.passage.indexOf('historical')-5, q221.passage.indexOf('historical')+40));
q221.passage = q221.passage.replace(/\bhistorical\s+L\s+designations\b/g, 'historical designations');

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Fixed 2 stray L passages');
