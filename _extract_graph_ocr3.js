const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=1500, a=800) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

// bbpt5_RW_11 - national parks line graph
const t5 = fs.readFileSync(path.join(OCR_DIR, getFile(5,'R&W')), 'utf8');
console.log('=== bbpt5_RW_11 national parks ===');
console.log(around(t5, 'Yellowstone', 200, 2000) || 'NOT FOUND');

// bbpt7_RW_10 - urban growth bar chart
const t7 = fs.readFileSync(path.join(OCR_DIR, getFile(7,'R&W')), 'utf8');
console.log('\n=== bbpt7_RW_10 urban growth ===');
console.log(around(t7, 'GDP', 500, 2000) || around(t7, 'urban', 200, 2000) || 'NOT FOUND');
