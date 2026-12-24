const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt10_Math_13: line slope 4, passes through (0,14) → y = 4x + 14
const q1 = findQ('bbpt10_Math_13');
if (q1 && !q1.graph) {
  q1.graph = { type: 'desmos', expressions: ['y=4x+14'], xMin: -5, xMax: 5, yMin: -2, yMax: 20 };
  console.log('Added graph: bbpt10_Math_13');
}

// bbpt10_Math_20: f(x) = 7x - 84, x-intercept
const q2 = findQ('bbpt10_Math_20');
if (q2 && !q2.graph) {
  q2.graph = { type: 'desmos', expressions: ['y=7x-84'], xMin: 8, xMax: 16, yMin: -20, yMax: 20 };
  console.log('Added graph: bbpt10_Math_20');
}

// bbpt3_Math_7: y = x² - 4x + 5 and y = 5 intersect
const q3 = findQ('bbpt3_Math_7');
if (q3 && !q3.graph) {
  q3.graph = { type: 'desmos', expressions: ['y=x^{2}-4x+5', 'y=5'], xMin: -2, xMax: 6, yMin: -1, yMax: 10 };
  console.log('Added graph: bbpt3_Math_7');
}

// bbpt4_Math_22: parabola vertex (4,-9), intersects x-axis → y = (x-4)²-9 = x²-8x+7
const q4 = findQ('bbpt4_Math_22');
if (q4 && !q4.graph) {
  q4.graph = { type: 'desmos', expressions: ['y=(x-4)^{2}-9'], xMin: -1, xMax: 9, yMin: -12, yMax: 5 };
  console.log('Added graph: bbpt4_Math_22');
}

// bbpt11_Math_16: g(x) = (x³-x-b)/(x²-x-a), passes through (0,22)
const q5 = findQ('bbpt11_Math_16');
if (q5 && !q5.graph) {
  // With b=2, a=1: g(x) = (x³-x-2)/(x²-x-1)
  q5.graph = { type: 'desmos', expressions: ['y=(x^{3}-x-2)/(x^{2}-x-1)'], xMin: -4, xMax: 4, yMin: -10, yMax: 30 };
  console.log('Added graph: bbpt11_Math_16');
}

// bbpt11_Math_20: f passes through (-5,0),(1,0),(4,0) → f(x)=(x+5)(x-1)(x-4)
const q6 = findQ('bbpt11_Math_20');
if (q6 && !q6.graph) {
  q6.graph = { type: 'desmos', expressions: ['y=(x+5)(x-1)(x-4)'], xMin: -7, xMax: 6, yMin: -30, yMax: 30 };
  console.log('Added graph: bbpt11_Math_20');
}

// bbpt4_Math_8: line p: 2y+6x=9 → y=-3x+4.5; line r perpendicular → slope 1/3
const q7 = findQ('bbpt4_Math_8');
if (q7 && !q7.graph) {
  q7.graph = { type: 'desmos', expressions: ['y=-3x+4.5'], xMin: -3, xMax: 3, yMin: -5, yMax: 10 };
  console.log('Added graph: bbpt4_Math_8');
}

// bbpt10_Math_16: circle intersects x-axis — need more context, skip for now
// bbpt2_Math_22, bbpt2_Math_38, bbpt11_Math_16 — complex, skip

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Final count
let total = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) if (q.graph) total++;
console.log('Total questions with graphs:', total);
