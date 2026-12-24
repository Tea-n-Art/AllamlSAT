// _find_ocr_bleed.js — Find all questions where choices are embedded in question text
// Pattern: "| (A) ... | ay | ... | By" or "@) ... | ay" etc. leaked from OCR right column
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const BLEED_PATTERNS = [
  /\|\s*[@©®(]\s*[A-D]\s*[).].*\|\s*(ay|By|ey|Dy|Oy)/i,   // | (A) text | ay |
  /[@©]\s*[A-D]\s*[).].*\|\s*(ay|By|ey|Dy)/i,              // @) text | ay
  /\|\s*(ay|By|ey|Dy|Oy)\s*\|/i,                            // standalone | ay |
  /\(\s*[A-D]\s*\)\s*[^|]{3,}\|\s*(ay|By|ey|Dy)/i,         // (A) text | ay
  /[|]\s*[A-D]\s*[)]\s*[^|]{2,}\|\s*[A-D]\s*[)]/,          // | A) text | B)
];

const found = [];
for (const t of Object.values(qb))
  for (const [sec, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const text = q.text || '';
      for (const pat of BLEED_PATTERNS) {
        if (pat.test(text)) {
          found.push({ id: q.id, sec, text: text.slice(0, 200) });
          break;
        }
      }
    }

console.log(`\nFound ${found.length} questions with choices embedded in text:\n`);
for (const f of found) {
  console.log(`  ${f.id} [${f.sec}]`);
  console.log(`    "${f.text}"`);
}
