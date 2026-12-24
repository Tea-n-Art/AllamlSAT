// Find all questions with any form of choice bleed in question text
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const BLEED_PATTERNS = [
  /\|\s*[@©®]\s*\)/i,           // | @) or | ©) or | ®)
  /\|\s*[A-D]\s*\)/i,           // | A) | B) etc — but not coordinate pairs like (0, 0)
  /[@©®]\s*\)\s*[^|]{3,}\|/,   // @) text |
  /\|\s*(ay|By|ey|Dy|Oy)\s*\|/i, // | ay | | By |
];

// False positives: math coordinate pairs like (0, 0), (4, d), (0, b)
const BLEED_ALLOWLIST = new Set(['bbpt7_Math_10','bbpt7_Math_17','bbpt9_Math_6']);

const found = [];
for (const t of Object.values(qb))
  for (const [sec, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const text = q.text || '';
      for (const pat of BLEED_PATTERNS) {
        if (pat.test(text) && !BLEED_ALLOWLIST.has(q.id)) { found.push({ id: q.id, text: text.slice(0, 200) }); break; }
      }
    }

console.log(`\nFound ${found.length} questions with choice bleed in text:\n`);
for (const f of found) {
  console.log(`  ${f.id}`);
  console.log(`    "${f.text}"`);
}
