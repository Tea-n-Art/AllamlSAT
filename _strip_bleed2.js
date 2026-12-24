// Fix the strip — question text should end at the last '?' before the bleed
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}

// All 6 questions are standard SAT stem questions — text should be just the stem
const CLEAN = {
  'bbpt11_RW_2':  'Which choice completes the text with the most logical and precise word or phrase?',
  'bbpt11_RW_3':  'Which choice completes the text with the most logical and precise word or phrase?',
  'bbpt11_RW_4':  'Which choice completes the text with the most logical and precise word or phrase?',
  'bbpt11_RW_18': 'Which choice completes the text so that it conforms to the conventions of Standard English?',
  'bbpt11_RW_19': 'Which choice completes the text so that it conforms to the conventions of Standard English?',
  'bbpt11_RW_20': 'Which choice completes the text so that it conforms to the conventions of Standard English?',
};

for (const [id, clean] of Object.entries(CLEAN)) {
  const q = findQ(id);
  q.text = clean;
  console.log(`✓ ${id}: "${q.text}"`);
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nSaved.');
