// _ocr_lookup5.js — look up bbpt10_Math_18, bbpt11_Math_14, bbpt11_Math_19
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=200, a=800) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

const t10m = fs.readFileSync(path.join(OCR_DIR, getFile(10,'Math')), 'utf8');
const t11m = fs.readFileSync(path.join(OCR_DIR, getFile(11,'Math')), 'utf8');

console.log('\n=== bbpt10_Math_18 ===');
console.log(around(t10m, '16x2y', 200, 600) || around(t10m, '64ry', 200, 600) || around(t10m, 'equivalent to', 200, 800) || 'NOT FOUND');

console.log('\n=== bbpt11_Math_14 ===');
console.log(around(t11m, 'scale model', 200, 600) || around(t11m, 'office building', 200, 600) || 'NOT FOUND');

console.log('\n=== bbpt11_Math_19 ===');
console.log(around(t11m, '13.5y', 200, 600) || around(t11m, 'at least one solution', 200, 600) || 'NOT FOUND');
