const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

const q = findQ('bbpt5_Math_3');
if (q) {
  // Fix duplicate choices
  q.choices = {
    A: '(5, 0)',
    B: '(0, 5)',
    C: '(-2, 0)',
    D: '(2, 0)'
  };
  q.answer = 'A';
  
  // Add Desmos graph: y = x - 5 has x-intercept at (5,0) and y-intercept at (0,-5)
  q.graph = {
    type: 'desmos',
    expressions: ['y=x-5'],
    xMin: -4, xMax: 8, yMin: -8, yMax: 4
  };
  console.log('Fixed bbpt5_Math_3');
}

// Also check for any other graph-reference questions without graph data
let missing = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (/graph shown|graph of y|in the xy.plane|coordinate plane/i.test(q.text||'') && !q.graph && q.answer) {
        missing++;
        if (missing <= 10) console.log('No graph:', q.id, '|', (q.text||'').slice(0,80));
      }
    }
console.log('Total questions referencing graphs without graph data:', missing);

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
