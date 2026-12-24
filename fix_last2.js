const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

const q1 = findQ('bbpt3_RW_17');
if (q1) {
  q1.passage = q1.passage.replace(/^rag\]\s*fa\s*/, '').trim();
  console.log('Fixed bbpt3_RW_17 passage');
}

const q2 = findQ('bbpt3_RW_25');
if (q2) {
  q2.passage = q2.passage.replace(/^[a-z]{1,4}\]\s*[a-z]{0,4}\s*/, '').trim();
  console.log('Fixed bbpt3_RW_25 passage:', q2.passage.slice(0,80));
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Final comprehensive scan
let issues = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      const text = (q.text||'') + (q.passage||'');
      if (/^(rag\]|mal a\]|Al [aA]\]|SSS SSS|PT TTT|EEE eee)/.test(q.text||'') ||
          /^(rag\]|mal a\]|Al [aA]\]|rag\] fa)/.test(q.passage||''))
        { issues++; console.log('STILL GARBAGE:', q.id); }
    }
console.log('Remaining issues:', issues);
