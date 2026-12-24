const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=400, a=1000) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }
const t8 = fs.readFileSync(path.join(OCR_DIR, getFile(8,'R&W')), 'utf8');
console.log(around(t8, 'Philadelphia and Lancaster', 200, 1200) || 'NOT FOUND');
