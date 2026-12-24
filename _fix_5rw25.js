const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const q = findQ('bbpt5_RW_25');

// Fix passage: "notes: 7 • In astronomy" → "notes:\n• In astronomy"
q.passage = q.passage
  .replace(/notes:\s*7\s*•\s*/g, 'notes:\n• ')
  .replace(/\bstars\s+I\s+can\b/g, 'stars can')
  .replace(/\\\s*/g, '')
  .trim();

// Fix text: "'he student" → "The student", "elevant" → "relevant"
q.text = q.text
  .replace(/^'he\s+student/i, 'The student')
  .replace(/\belevant\b/g, 'relevant');

console.log('passage:', q.passage);
console.log('text:', q.text);

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Saved.');
