const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

const q = findQ('bbpt10_RW_12');
if (q) {
  q.text = 'Which choice most effectively uses data from the table to complete the statement?';
  q.choices = {
    A: '1900 with the employment by sector in 2012.',
    B: '1800 with the employment by sector in 1900.',
    C: '1900 with the employment by sector in 1950.',
    D: '1800 with the employment by sector in 2012.'
  };
  q.answer = 'A'; // comparing 1900 vs 2012 shows the transition most clearly
  delete q.choicesFixed; // allow re-fix if needed
  console.log('Fixed bbpt10_RW_12');
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Final scan
const { execSync } = require('child_process');
const result = execSync('node deep_scan.js').toString();
console.log('\n' + result.split('\n').slice(0,4).join('\n'));
