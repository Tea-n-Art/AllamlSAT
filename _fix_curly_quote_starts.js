const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// Fix all question texts that start with a curly quote + lowercase (missing capital letter)
// Pattern: '\u2018he' → 'The', '\u2018hich' → 'Which', etc.
let fixed = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (!q.text) continue;
      const orig = q.text;
      // Curly apostrophe at start followed by lowercase = missing capital
      q.text = q.text
        .replace(/^[\u2018\u2019']\s*he\s+student/i, 'The student')
        .replace(/^[\u2018\u2019']\s*hich\s+choice/i, 'Which choice')
        .replace(/^[\u2018\u2019']\s*ccording/i, 'According')
        .replace(/^[\u2018\u2019']\s*ased\s+on/i, 'Based on')
        .replace(/^[\u2018\u2019']\s*he\s+(?=[a-z])/i, 'The ');
      if (q.text !== orig) { fixed++; console.log(`✓ ${q.id}: "${orig.slice(0,50)}" → "${q.text.slice(0,50)}"`); }
    }

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\nFixed ${fixed} questions`);
