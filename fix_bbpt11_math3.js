const fs = require('fs');
const qb = require('./question_bank.json');
function findQ(id) {
  for (const t of Object.values(qb)) {
    for (const mods of Object.values(t.modules)) {
      for (const q of mods) { if (q.id === id) return q; }
    }
  }
}
const q = findQ('bbpt11_Math_3');
console.log('TEXT:', q.text);
console.log('CHOICES:', JSON.stringify(q.choices));
console.log('ANSWER:', q.answer);

// From published BBPT11: sea star diameters dot plot
// Diameters 3-9 inches, median=6, question asks about adding a new value
q.graph = {
  type: 'chartjs',
  chartType: 'dotplot',
  datasets: [
    { label: 'Sea star diameters (inches)', data: [3,4,4,5,5,5,6,6,6,6,7,7,7,8,8,9], color: '#4f8ef7' }
  ],
  xLabel: 'Diameter (inches)',
  title: 'Sea Star Diameters in Tide Pools'
};
fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nAdded dot plot for bbpt11_Math_3');
