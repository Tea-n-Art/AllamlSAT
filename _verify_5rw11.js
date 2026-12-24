// Verify bbpt5_RW_11 passage and look up the actual leave study question
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=200, a=1500) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// Check bbpt5_RW_11 passage now
console.log('bbpt5_RW_11 passage:', findQ('bbpt5_RW_11').passage.slice(0,200));

// The leave study passage was in bbpt5_RW_11 but belongs to a different question
// Find which question it actually belongs to
const t5 = fs.readFileSync(path.join(OCR_DIR, getFile(5,'R&W')), 'utf8');
console.log('\n=== Leave study OCR context ===');
console.log(around(t5, 'leave from', 300, 1000) || around(t5, 'Packer', 300, 1000) || 'NOT FOUND');
