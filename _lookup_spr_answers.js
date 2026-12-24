// Look up SPR answers from OCR answer key files
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';

function getAnswerFile(testNum) {
  const files = fs.readdirSync(OCR_DIR);
  return files.find(f => new RegExp(`sat-practice-test-${testNum}-answers`, 'i').test(f) ||
                         new RegExp(`collegeboard-sat-practice-test-${testNum}-answers`, 'i').test(f));
}

function around(text, str, b = 100, a = 400) {
  const i = text.indexOf(str);
  return i < 0 ? null : text.slice(Math.max(0, i - b), i + a);
}

// Tests 4-8 have answer key PDFs
for (const testNum of [4, 5, 6, 7, 8]) {
  const fname = getAnswerFile(testNum);
  if (!fname) { console.log(`\nTest ${testNum}: NO ANSWER FILE`); continue; }
  const text = fs.readFileSync(path.join(OCR_DIR, fname), 'utf8');
  console.log(`\n=== Test ${testNum} answer key (${fname}) ===`);
  // Show the Math section SPR answers — look for "Module 2" or "Section 2" Math answers
  // SPR answers are typically listed as numbers, not A/B/C/D
  const mathSection = around(text, 'Math', 200, 3000) || around(text, 'Section 2', 200, 3000);
  if (mathSection) console.log(mathSection.slice(0, 2000));
  else console.log(text.slice(0, 2000));
}
