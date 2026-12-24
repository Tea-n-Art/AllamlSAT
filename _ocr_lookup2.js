// _ocr_lookup2.js — look up remaining unknowns
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=300, a=1500) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

// bbpt11_Math_4 — verify choices (OCR showed @? \@ / ton le / @©7 ic / © 9)
const t11m = fs.readFileSync(path.join(OCR_DIR, getFile(11,'Math')), 'utf8');
console.log('\n=== bbpt11_Math_4 full OCR context ===');
console.log(around(t11m, 'f(x) = 63', 100, 600) || around(t11m, 'f(a) = 9', 100, 600) || 'NOT FOUND');

// bbpt11_Math_8 — find the real question 8
console.log('\n=== bbpt11_Math_8 — find real question ===');
// Search for "8 |" pattern in Math section
const lines11m = t11m.split('\n');
for (let i=0; i<lines11m.length; i++) {
  if (/^8\s*\|\s*\[/.test(lines11m[i]) || /^8\s*\|\s*\(/.test(lines11m[i])) {
    console.log(`Found at line ${i}:`);
    console.log(lines11m.slice(Math.max(0,i-2), i+30).join('\n'));
    break;
  }
}

// bbpt9_RW_9 — find the passage (European composers)
const t9 = fs.readFileSync(path.join(OCR_DIR, getFile(9,'R&W')), 'utf8');
console.log('\n=== bbpt9_RW_9 — find passage (European composers) ===');
// Search for question 9 in RIGHT column
const lines9 = t9.split('\n');
let inRight = false;
for (let i=0; i<lines9.length; i++) {
  if (/--- RIGHT ---/.test(lines9[i])) inRight = true;
  if (inRight && /^9\s*\|/.test(lines9[i])) {
    // Show the LEFT column just before this RIGHT section
    // Find the preceding LEFT marker
    let leftStart = -1;
    for (let j=i; j>=0; j--) {
      if (/--- LEFT ---/.test(lines9[j])) { leftStart = j; break; }
    }
    if (leftStart >= 0) {
      console.log('LEFT column (passage):');
      console.log(lines9.slice(leftStart, leftStart+40).join('\n'));
    }
    console.log('\nRIGHT column (question):');
    console.log(lines9.slice(i, i+25).join('\n'));
    break;
  }
}

// bbpt4_RW_7 — verify choice D (we guessed it)
const t4 = fs.readFileSync(path.join(OCR_DIR, getFile(4,'R&W')), 'utf8');
console.log('\n=== bbpt4_RW_7 — verify all choices ===');
console.log(around(t4, 'overall structure', 200, 1000) || around(t4, 'Mitchell', 200, 1500) || 'NOT FOUND');

// bbpt11_Math_12 — verify answer (probability question)
console.log('\n=== bbpt11_Math_12 — verify choices ===');
console.log(around(t11m, 'probability of selecting', 100, 600) || 'NOT FOUND');
