// _ocr_lookup.js — look up OCR source for specific broken questions
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=200, a=2000) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }
function aroundLine(text, lineNum, before=5, after=40) {
  const lines = text.split('\n');
  return lines.slice(Math.max(0,lineNum-before), lineNum+after).join('\n');
}
function findQNum(text, qnum) {
  const lines = text.split('\n');
  for (let i=0; i<lines.length; i++) {
    if (new RegExp(`^\\s*${qnum}\\s*[|\\[]`).test(lines[i]) || new RegExp(`^${qnum}\\s*\\|`).test(lines[i])) return i;
  }
  return -1;
}

// bbpt9_RW_9 — missing passage (European composers volume)
const t9 = fs.readFileSync(path.join(OCR_DIR, getFile(9,'R&W')), 'utf8');
console.log('\n=== bbpt9_RW_9 (missing passage) ===');
const ctx9 = around(t9, 'European composers', 500, 1000) || around(t9, 'volume', 300, 1500) || around(t9, 'orchestra', 300, 1500);
console.log(ctx9 || 'NOT FOUND');

// bbpt11_RW_9 — all 4 choices identical (wave question)
const t11 = fs.readFileSync(path.join(OCR_DIR, getFile(11,'R&W')), 'utf8');
console.log('\n=== bbpt11_RW_9 (all choices identical - wave) ===');
const ctx11_9 = around(t11, 'McAllister', 500, 1500) || around(t11, 'traveling waves', 300, 1500) || around(t11, 'spike waves', 300, 1500);
console.log(ctx11_9 || 'NOT FOUND');

// bbpt10_RW_8 — A=B duplicate (invisible hand)
const t10 = fs.readFileSync(path.join(OCR_DIR, getFile(10,'R&W')), 'utf8');
console.log('\n=== bbpt10_RW_8 (A=B duplicate - invisible hand) ===');
const ctx10_8 = around(t10, 'invisible hand', 500, 1500);
console.log(ctx10_8 || 'NOT FOUND');

// bbpt11_RW_15 — corrupted choices (South Side Writers Group)
console.log('\n=== bbpt11_RW_15 (corrupted choices - South Side Writers) ===');
const ctx11_15 = around(t11, 'South Side Writers', 500, 1500);
console.log(ctx11_15 || 'NOT FOUND');

// bbpt11_Math_4 and bbpt11_Math_8 — identical truncated text
const t11m = fs.readFileSync(path.join(OCR_DIR, getFile(11,'Math')), 'utf8');
console.log('\n=== bbpt11_Math_4 and bbpt11_Math_8 (identical truncated) ===');
const ctx11m4 = around(t11m, 'f(a) = 9(2z + 3)', 300, 1000);
console.log(ctx11m4 || around(t11m, '9(2z', 300, 1000) || 'NOT FOUND');

// bbpt11_Math_12 — probability cutoff ("less than or equal to")
console.log('\n=== bbpt11_Math_12 (probability cutoff) ===');
const ctx11m12 = around(t11m, 'less than or equal to', 300, 800);
console.log(ctx11m12 || 'NOT FOUND');

// bbpt4_RW_5 — garbled text
const t4 = fs.readFileSync(path.join(OCR_DIR, getFile(4,'R&W')), 'utf8');
console.log('\n=== bbpt4_RW_5 (garbled text) ===');
const ctx4_5 = around(t4, 'maple syrup', 500, 1000) || around(t4, 'aple syrup', 300, 1000);
console.log(ctx4_5 || 'NOT FOUND');

// bbpt8_Math_18 — sss garbage + SPR directions
const t8m = fs.readFileSync(path.join(OCR_DIR, getFile(8,'Math')), 'utf8');
console.log('\n=== bbpt8_Math_18 (sss garbage) ===');
const ctx8m18 = around(t8m, '48x', 300, 800) || around(t8m, 'no solution', 300, 800);
console.log(ctx8m18 || 'NOT FOUND');
