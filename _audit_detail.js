// Show full context for truncated-word passages and placeholder explanations
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=200, a=1000) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

// Truncated word passages
const truncated = ['bbpt8_RW_6','bbpt2_RW_27','bbpt10_RW_24','bbpt3_RW_2','bbpt5_RW_27'];
for (const id of truncated) {
  const q = findQ(id);
  const [,test,,sec] = id.match(/bbpt(\d+)_(RW|Math)_(\d+)/) || [];
  const fname = getFile(test, sec==='RW'?'R&W':'Math');
  console.log(`\n=== ${id} ===`);
  console.log(`CURRENT: "${(q.passage||'').slice(0,200)}"`);
  if (fname) {
    const text = fs.readFileSync(path.join(OCR_DIR, fname), 'utf8');
    const searchTerm = id==='bbpt8_RW_6' ? 'merging' : id==='bbpt3_RW_2' ? 'hibernate' : id==='bbpt5_RW_27' ? 'sensitive information' : 'pineapple';
    const ctx = around(text, searchTerm);
    if (ctx) console.log(`OCR: ${ctx.slice(0,600)}`);
  }
}

// Placeholder explanations — show which ones
console.log('\n\n=== PLACEHOLDER EXPLANATIONS ===');
const placeholders = ['bbpt1_RW_18','bbpt11_Math_19','bbpt11_Math_20','bbpt4_Math_5',
  'bbpt5_Math_21','bbpt6_RW_5','bbpt7_Math_4','bbpt7_Math_15','bbpt8_Math_11',
  'bbpt8_Math_14','bbpt8_RW_5','bbpt8_RW_11','bbpt9_Math_3','bbpt9_Math_4',
  'bbpt9_Math_14','bbpt9_RW_5','bbpt9_RW_9','bbpt9_RW_11','bbpt9_RW_13'];
for (const id of placeholders) {
  const q = findQ(id);
  console.log(`\n${id}: answer=${q.answer}`);
  console.log(`  exp: "${(q.explanation||'').slice(0,150)}"`);
}
