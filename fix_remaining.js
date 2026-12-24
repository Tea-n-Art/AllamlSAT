const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

let fixed = 0;

// Fix remaining ¢ artifacts (bullet points) in passages
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (!q.passage) continue;
      const orig = q.passage;
      q.passage = q.passage.replace(/¢\s*/g, '• ').replace(/©\s+(?=[A-Z0-9])/g, '• ');
      if (q.passage !== orig) fixed++;
    }

// Fix remaining OCR artifacts in text fields
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (!q.text) continue;
      const orig = q.text;
      q.text = q.text.replace(/¢\s*/g, '• ').replace(/©\s+(?=[A-Z0-9])/g, '• ');
      // Fix ¢? → ² (superscript OCR artifact)
      q.text = q.text.replace(/¢\?/g, '²').replace(/¢"/g, '²');
      if (q.text !== orig) fixed++;
    }

// Fix very short truncated choices
// bbpt10_RW_20 choice A = "is" 
const q1 = findQ('bbpt10_RW_20');
if (q1) {
  console.log('bbpt10_RW_20:', q1.text.slice(0,80), '| choices:', JSON.stringify(q1.choices));
}

// bbpt11_Math_14 choice A = "ax"
const q2 = findQ('bbpt11_Math_14');
if (q2) {
  console.log('bbpt11_Math_14:', q2.text.slice(0,80), '| choices:', JSON.stringify(q2.choices));
}

// bbpt2_Math_2 choice D = "6a"
const q3 = findQ('bbpt2_Math_2');
if (q3) {
  console.log('bbpt2_Math_2:', q3.text.slice(0,80), '| choices:', JSON.stringify(q3.choices));
}

// bbpt8_RW_15 choice D = "is"
const q4 = findQ('bbpt8_RW_15');
if (q4) {
  console.log('bbpt8_RW_15:', q4.text.slice(0,80), '| choices:', JSON.stringify(q4.choices));
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nFixed:', fixed, 'fields');
