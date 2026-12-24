const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// bbpt3_Math_2: x²+6x-55=0 → (x+11)(x-5)=0 → positive solution = 5
const q32 = findQ('bbpt3_Math_2');
q32.text = "What is the positive solution to the given equation? x² + 6x − 55 = 0";
q32.answer = '5';
console.log('✓ bbpt3_Math_2 = 5  (x²+6x−55=0 → (x+11)(x−5)=0)');

// bbpt7_Math_26: official answer is 2 (slope ≈1.87, closest choice is 2)
// Fix our graph to use points that give slope ≈2, and set answer=2
// Use points (1,3) and (7,15) → slope=(15-3)/(7-1)=12/6=2 exactly
const q726 = findQ('bbpt7_Math_26');
q726.answer = '2';
// Update graph line of best fit to reflect slope=2
if (q726.graph && q726.graph.datasets) {
  const lineDataset = q726.graph.datasets.find(d => d.label === 'Line of best fit');
  if (lineDataset) {
    lineDataset.data = [{x:0,y:1},{x:10,y:21}]; // slope=2, y-intercept=1
  }
}
console.log('✓ bbpt7_Math_26 = 2  (official answer; graph updated to slope=2)');

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nSaved.');
