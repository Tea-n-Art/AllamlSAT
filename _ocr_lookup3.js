// Find bbpt9_RW_9 — it's question 9 of module 1 (first 27 questions)
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }

const t9 = fs.readFileSync(path.join(OCR_DIR, getFile(9,'R&W')), 'utf8');
const lines = t9.split('\n');

// Find all occurrences of "9 |" in RIGHT columns (question markers)
let count = 0;
for (let i=0; i<lines.length; i++) {
  if (/^9\s*\|\s*[\[\(]/.test(lines[i]) || /^\s*9\s*\|/.test(lines[i])) {
    count++;
    // Find preceding LEFT column
    let leftStart = -1;
    for (let j=i-1; j>=Math.max(0,i-80); j--) {
      if (/--- LEFT ---/.test(lines[j])) { leftStart=j; break; }
    }
    console.log(`\n--- Occurrence ${count} of "9 |" at line ${i} ---`);
    if (leftStart>=0) {
      console.log('LEFT (passage):');
      console.log(lines.slice(leftStart, leftStart+35).join('\n'));
    }
    console.log('RIGHT (question):');
    console.log(lines.slice(i, i+20).join('\n'));
    if (count >= 3) break;
  }
}
