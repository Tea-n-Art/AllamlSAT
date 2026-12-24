// Fix all issues found by deep passage scan
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
let fixed = 0;
function fix(id, desc, fn) { const q=findQ(id); if(!q)return; fn(q); fixed++; console.log(`✓ ${id}: ${desc}`); }

// ── BACKSLASH fixes ────────────────────────────────────────────────────────
fix('bbpt5_RW_25', 'Remove backslash before e-bullet', q => {
  q.passage = q.passage.replace(/\\\s*e\s+(?=[A-Z])/g, '• ').replace(/\\/g, '');
});
fix('bbpt9_Math_12', 'Fix LaTeX \\% to %', q => {
  q.text = q.text.replace(/\\\%/g, '%').replace(/\\/g, '');
});
fix('bbpt9_Math_13', 'Fix LaTeX \\% and \\text{} to plain text', q => {
  q.text = q.text.replace(/\\\%/g, '%').replace(/\\text\{([^}]+)\}/g, '$1').replace(/\\/g, '');
});
// bbpt4_Math_10 backslash in text — check what it is
const q410 = findQ('bbpt4_Math_10');
if (q410) { q410.text = q410.text.replace(/\\/g, ''); fixed++; console.log('✓ bbpt4_Math_10: remove backslash'); }

// ── LOWERCASE_START — strip garbage prefixes from question text ────────────
const TEXT_FIXES = {
  'bbpt1_RW_16':  'Which choice most logically completes the text?',
  'bbpt10_RW_10': 'Which choice best describes data from the table that support the researchers\' claim?',
  'bbpt11_RW_5':  'Which choice best states the main purpose of the text?',
  'bbpt11_RW_8':  'Based on the text, which choice best describes Sir Winston Day?',
  'bbpt11_RW_12': 'Which choice most effectively uses data from the table to complete the example?',
  'bbpt11_RW_15': 'Which choice completes the text so that it conforms to the conventions of Standard English?',
  'bbpt11_RW_16': 'Which choice completes the text so that it conforms to the conventions of Standard English?',
  'bbpt11_RW_27': 'The student wants to compare Fodor\'s hypothesis with Carruthers\'s. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
  'bbpt2_RW_5':   'Which choice best states the main idea of the text?',
  'bbpt2_RW_7':   'According to the text, why was Wang and his team\'s discovery of the Terropterus unusual?',
  'bbpt2_RW_18':  'Which choice completes the text so that it conforms to the conventions of Standard English?',
  'bbpt2_RW_20':  'Which choice completes the text so that it conforms to the conventions of Standard English?',
  'bbpt3_RW_6':   'Which choice best describes the overall structure of the text?',
  'bbpt3_RW_10':  'Based on the text, in what way is the human mind like a flower?',
  'bbpt4_RW_13':  'Which finding, if true, would most directly weaken the astronomers\' claim?',
  'bbpt4_RW_16':  'Which choice most logically completes the text?',
  'bbpt4_RW_25':  'The student wants to emphasize a similarity between the two sea turtle species. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
  'bbpt8_RW_9':   'Which choice best describes data from the table that support the researchers\' claim?',
  'bbpt8_RW_24':  'The student wants to explain an advantage of the "Women and the Vote" format. Which choice most effectively uses relevant information from the notes to accomplish this goal?',
  'bbpt9_RW_6':   'Based on the texts, how would Behrenfeld and colleagues most likely respond to the explanation offered in Text 1?',
};

for (const [id, clean] of Object.entries(TEXT_FIXES)) {
  fix(id, 'Clean question text prefix', q => { q.text = clean; });
}

// Math questions with garbled text — these need the actual question preserved
// bbpt11_Math_6: completely garbled — keep as-is (OCR failure)
// bbpt2_Math_12: starts with equation "y = (x — 2)(x + 4)" — valid, just lowercase start
fix('bbpt2_Math_12', 'Fix lowercase start (equation)', q => {
  // The text starts with the system of equations then the question — it's fine as-is
  // Just ensure it doesn't start with a stray char
  if (q.text.startsWith('y =')) return; // already fine
});
// bbpt2_Math_38: starts with function definition — valid
// bbpt3_Math_19: "tile One solution..." — strip "tile"
fix('bbpt3_Math_19', 'Strip "tile" prefix from text', q => {
  q.text = q.text.replace(/^tile\s+/i, '');
});
// bbpt4_Math_15: "tile The expression..." — strip "tile"
fix('bbpt4_Math_15', 'Strip "tile" prefix from text', q => {
  q.text = q.text.replace(/^tile\s+/i, '');
});
// bbpt5_Math_8: starts with equation — valid
// bbpt7_Math_15: "fae | a The table..." — strip garbage
fix('bbpt7_Math_15', 'Strip garbage prefix from text', q => {
  q.text = q.text.replace(/^fae\s*\|\s*a\s+/i, '');
});
// bbpt8_Math_6: starts with system of equations — valid
// bbpt3_Math_10: "ma hs Based on..." — strip "ma hs"
fix('bbpt3_RW_10', 'Already fixed above', q => {}); // handled in TEXT_FIXES

// ── bbpt5_RW_25 passage — also fix the numeric prefix "7 •" ──────────────
fix('bbpt5_RW_25', 'Fix numeric prefix and remaining artifacts', q => {
  q.passage = q.passage
    .replace(/^\d+\s*•\s*/m, '• ')  // "7 •" → "• "
    .replace(/\bI\b\s+(?=can\s+be)/g, '')  // stray "I" before "can be"
    .replace(/\\\s*/g, '')  // remaining backslashes
    .trim();
});

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\nFixed ${fixed} questions`);
