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
q.text = 'To study the characteristics of sea stars in a group of tide pools, researchers measured the diameter of the sea stars within the tide pools. The dot plot gives the diameter, to the nearest inch, of each of the sea stars in these tide pools. Based on the dot plot, how many sea stars had a diameter, to the nearest inch, of 6 inches?';
q.answer = null; // SPR — can't confirm exact count without original image
q.spr = true;
fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Fixed bbpt11_Math_3');
