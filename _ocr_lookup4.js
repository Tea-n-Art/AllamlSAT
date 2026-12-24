// Find bbpt9_RW_9 by searching for "European composers" or "volume" or "orchestra" in module 1
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=500, a=1000) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

const t9 = fs.readFileSync(path.join(OCR_DIR, getFile(9,'R&W')), 'utf8');

// Try various terms from the question/choices
const terms = ['European composers', 'orchestra', 'percussion instruments', 'industrial revolution',
  'outdoor stages', 'indoor', 'singers undergo', 'volume', 'opera'];
for (const term of terms) {
  const ctx = around(t9, term, 600, 800);
  if (ctx) {
    console.log(`\n=== Found "${term}" ===`);
    console.log(ctx);
    break;
  }
}
