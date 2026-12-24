const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt11_Math_9 — parallel lines, x=22, find y
const q1 = findQ('bbpt11_Math_9');
if (q1) {
  q1.text = 'In the figure shown, BC is parallel to AD and x = 22. Line t passes through points A and C. What is the value of y? [Note: Figure not drawn to scale]';
  console.log('Fixed bbpt11_Math_9');
}

// bbpt11_Math_15 — intersecting segments, find YZ
const q2 = findQ('bbpt11_Math_15');
if (q2) {
  q2.text = 'In the figure shown, WZ and XY intersect at point Q, YQ = 21, WQ = 70, WX = 60, and XQ = 120. What is the length of YZ? [Note: Figure not drawn to scale]';
  console.log('Fixed bbpt11_Math_15');
}

// bbpt11_Math_18 — same figure reference, check text
const q3 = findQ('bbpt11_Math_18');
if (q3) {
  console.log('bbpt11_Math_18 text:', q3.text.slice(0, 150));
  q3.text = q3.text.replace(/^jf\s*>\s*Q\s*\|\s*/i, '').replace(/Note: Figure not drawn to scale\.\s*/i, '[Note: Figure not drawn to scale] ').trim();
  console.log('Fixed bbpt11_Math_18 to:', q3.text.slice(0, 100));
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Final scan
const { execSync } = require('child_process');
const result = execSync('node scan_spr.js').toString();
console.log('\nFinal scan:', result.split('\n')[0]);
