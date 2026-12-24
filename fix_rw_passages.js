const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt6_RW_13 — passage starts with ee ee garbage before real content
const q1 = findQ('bbpt6_RW_13');
if (q1) {
  console.log('bbpt6_RW_13 passage:', q1.passage.slice(0,200));
  // Strip leading garbage up to first real word/sentence
  q1.passage = q1.passage.replace(/^[\s\S]*?(?=Concentration Inc|[A-Z][a-z]{3,})/,'').trim();
  console.log('Fixed to:', q1.passage.slice(0,100));
}

// bbpt7_RW_10 — passage starts with ee Tee garbage before real content  
const q2 = findQ('bbpt7_RW_10');
if (q2) {
  console.log('bbpt7_RW_10 passage:', q2.passage.slice(0,200));
  q2.passage = q2.passage.replace(/^[\s\S]*?(?=Growth in Two World|[A-Z][a-z]{3,})/,'').trim();
  console.log('Fixed to:', q2.passage.slice(0,100));
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Final scan
const { execSync } = require('child_process');
const result = execSync('node scan_all.js', { cwd: __dirname }).toString();
console.log('\nFinal scan:', result.includes('Total issues found: 0') ? '✓ CLEAN' : result);
