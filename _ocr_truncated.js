// Look up OCR for truncated passages
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=100, a=1500) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

// bbpt8_RW_6 — Text 1 / Text 2 merger passage
const t8 = fs.readFileSync(path.join(OCR_DIR, getFile(8,'R&W')), 'utf8');
console.log('=== bbpt8_RW_6 ===');
console.log(around(t8, 'merging', 200, 1500) || 'NOT FOUND');

// bbpt5_RW_27 and bbpt10_RW_24 — pineapple passage
const t5 = fs.readFileSync(path.join(OCR_DIR, getFile(5,'R&W')), 'utf8');
console.log('\n=== bbpt5_RW_27 ===');
console.log(around(t5, 'sensitive information', 200, 1000) || 'NOT FOUND');

const t10 = fs.readFileSync(path.join(OCR_DIR, getFile(10,'R&W')), 'utf8');
console.log('\n=== bbpt10_RW_24 ===');
console.log(around(t10, 'pineapple', 200, 1000) || 'NOT FOUND');

// bbpt3_RW_2 — hibernate passage
const t3 = fs.readFileSync(path.join(OCR_DIR, getFile(3,'R&W')), 'utf8');
console.log('\n=== bbpt3_RW_2 ===');
console.log(around(t3, 'hibernate', 200, 800) || 'NOT FOUND');
