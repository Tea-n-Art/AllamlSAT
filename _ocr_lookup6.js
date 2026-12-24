// _apply_fixes5.js — Fix final 2 text cutoffs
const fs = require('fs'), path = require('path');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=300, a=800) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id === id) return q; }

// Look up both in OCR
const t5 = fs.readFileSync(path.join(OCR_DIR, getFile(5,'R&W')), 'utf8');
const t9 = fs.readFileSync(path.join(OCR_DIR, getFile(9,'R&W')), 'utf8');

console.log('=== bbpt5_RW_8 OCR ===');
console.log(around(t5, 'correctly identify', 400, 600) || around(t5, 'style of paintings', 400, 600) || 'NOT FOUND');

console.log('\n=== bbpt9_RW_14 OCR ===');
console.log(around(t9, 'capuchin', 400, 600) || around(t9, 'dexterity', 400, 600) || 'NOT FOUND');
