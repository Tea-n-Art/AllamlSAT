const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

const q = findQ('bbpt10_RW_12');
if (q) {
  q.choicesFixed = true;
  // Fix tableData mojibake
  if (q.tableData) q.tableData = q.tableData.replace(/â€"/g, '—').replace(/â€™/g, "'");
  console.log('Marked bbpt10_RW_12 as fixed');
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Verify
const { execSync } = require('child_process');
const r = execSync('node fix_split_choices.js').toString();
console.log(r.split('\n')[0]);
