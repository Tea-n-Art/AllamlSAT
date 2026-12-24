// Strip choice bleed from question text for all 6 affected questions
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}

// Clean text: strip everything from the first | (A) / @) / (@) pattern onward
function stripBleed(text) {
  return text
    .replace(/\s*[|]?\s*[@©(]\s*[A-D0]\s*[).]\s*.*/s, '')  // | (A) ... or @) ...
    .replace(/\s*[|]\s*(ay|By|ey|Dy)\s*[|].*/s, '')          // | ay | ...
    .trim();
}

const fixes = [
  'bbpt11_RW_2', 'bbpt11_RW_3', 'bbpt11_RW_4',
  'bbpt11_RW_18', 'bbpt11_RW_19', 'bbpt11_RW_20',
];

for (const id of fixes) {
  const q = findQ(id);
  const before = q.text;
  q.text = stripBleed(q.text);
  console.log(`✓ ${id}`);
  console.log(`  before: "${before.slice(0, 120)}"`);
  console.log(`  after:  "${q.text}"`);
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nSaved.');
