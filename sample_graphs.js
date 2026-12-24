const qb = require('./question_bank.json');
const ids = ['bbpt10_Math_8','bbpt11_Math_13','bbpt7_Math_26','bbpt8_Math_1','bbpt4_Math_4','bbpt1_Math_14','bbpt10_Math_4'];
for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) {
      if (ids.includes(q.id)) {
        console.log('\n=== ' + q.id + ' ===');
        console.log('TEXT:', q.text);
        console.log('CHOICES:', JSON.stringify(q.choices));
      }
    }
  }
}
