const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt7_RW_10 — extract readable text after chart garbage
const q1 = findQ('bbpt7_RW_10');
if (q1) {
  // The readable passage starts at "Ina study of urban physical expansion"
  const realStart = q1.passage.indexOf('Ina study of urban');
  if (realStart > 0) {
    q1.passage = '[See bar chart: Urban population growth vs GDP per capita growth by region, 1970-2000 and 2000-2014]\n\n' + q1.passage.slice(realStart).trim();
    console.log('Fixed bbpt7_RW_10');
  }
}

// bbpt7_RW_11 — extract readable text after chart garbage
const q2 = findQ('bbpt7_RW_11');
if (q2) {
  const realStart = q2.passage.indexOf('A student is researching');
  if (realStart > 0) {
    q2.passage = '[See bar chart: Chinese import types 2000-2006]\n\n' + q2.passage.slice(realStart).trim();
    console.log('Fixed bbpt7_RW_11');
  }
  // Also fix the garbled choices
  q2.choices = {
    A: 'From 2000 to 2006, neither processing imports with inputs nor processing imports with assembly were greater than ordinary imports.',
    B: 'From 2000 to 2006, processing imports with inputs grew more rapidly than processing imports with assembly.',
    C: 'From 2000 to 2006, processing imports with assembly grew more rapidly than processing imports with inputs.',
    D: 'By 2006, processing imports with inputs exceeded ordinary imports.'
  };
  console.log('Fixed bbpt7_RW_11 choices');
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Final scan
const { execSync } = require('child_process');
const result = execSync('node scan_all.js').toString();
console.log('\nFinal scan result:', result.split('\n')[0]);
