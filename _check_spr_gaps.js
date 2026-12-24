// Show which SPR questions from tests 4-8 are missing answers
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const missing = [];
for (const [testId, t] of Object.entries(qb)) {
  const testNum = parseInt(testId.replace('bbpt',''));
  if (testNum < 4) continue; // tests 1-3 have no answer key PDFs — expected
  for (const [sec, mods] of Object.entries(t.modules)) {
    for (const q of mods) {
      if (q.spr && !q.answer) missing.push({ id: q.id, text: q.text.slice(0, 100) });
    }
  }
}

console.log(`\nSPR questions from tests 4-8 missing answers (${missing.length}):\n`);
for (const q of missing) console.log(`  ${q.id}: ${q.text}`);
