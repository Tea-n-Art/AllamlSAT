const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

const q = findQ('bbpt3_Math_11');
if (q) {
  q.text = 'In the figure shown, line c intersects parallel lines s and t. One of the angles formed measures 110°. What is the value of x?';
  q.choices = {};
  q.answer = '70'; // supplementary: 180 - 110 = 70
  q.spr = true;
  q.graph = {
    type: 'desmos',
    expressions: [],
    // Custom SVG would be better but Desmos can show parallel lines
  };
  // Actually better to just show a note about the figure
  delete q.graph;
  q.text = 'In the figure shown, line c intersects parallel lines s and t. One of the angles formed measures 110°. [Note: Figure not drawn to scale] What is the value of x?';
  console.log('Fixed bbpt3_Math_11');
}

// Also scan for any other questions with SPR directions embedded in text
let count = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (/If you find more than one correct answer|enter only one answer|truncating or rounding at the fourth/i.test(q.text||'')) {
        count++;
        // Strip the SPR directions from the text
        const cleaned = (q.text||'')
          .replace(/[•e]\s*If you find more than one correct answer[^.]+\.\s*/gi, '')
          .replace(/[•e]\s*You can enter up to \d+ characters[^.]+\.\s*/gi, '')
          .replace(/[•e]\s*If your answer is a fraction[^.]+\.\s*/gi, '')
          .replace(/[•e]\s*If your answer is a decimal[^.]+\.\s*/gi, '')
          .replace(/[•e]\s*If your answer is a mixed number[^.]+\.\s*/gi, '')
          .replace(/[•e]\s*Don['']t enter symbols[^.]+\.\s*/gi, '')
          .replace(/Note: Figure not drawn to scale\.\s*/gi, '[Note: Figure not drawn to scale] ')
          .replace(/Examples \[[\s\S]*$/i, '')
          .replace(/x e You can[^.]+\.\s*/gi, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (cleaned !== q.text && cleaned.length > 20) {
          console.log('Cleaned:', q.id, '|', cleaned.slice(0, 100));
          q.text = cleaned;
        }
      }
    }

console.log('Total SPR-directions-in-text found:', count);
fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
