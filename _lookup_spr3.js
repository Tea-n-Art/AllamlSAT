// Search answer keys more broadly for remaining SPR answers
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n) {
  return fs.readdirSync(OCR_DIR).find(f =>
    new RegExp(`sat-practice-test-${n}-answers`,'i').test(f) ||
    new RegExp(`collegeboard-sat-practice-test-${n}-answers`,'i').test(f));
}
function around(text, str, b=100, a=800) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

// Remaining unknowns
const targets = [
  { id:'bbpt4_Math_11', test:4, searches:['f(x)=mx','linear relationship','QUESTION 8','QUESTION 9','QUESTION 10','QUESTION 11'] },
  { id:'bbpt4_Math_15', test:4, searches:['4a','QUESTION 15','QUESTION 14','QUESTION 13'] },
  { id:'bbpt4_Math_16', test:4, searches:['system of equations','QUESTION 16','QUESTION 17'] },
  { id:'bbpt5_Math_4',  test:5, searches:['7 houses','QUESTION 4','QUESTION 5','blue'] },
  { id:'bbpt5_Math_9',  test:5, searches:['greatest possible','QUESTION 9','QUESTION 10'] },
  { id:'bbpt5_Math_15', test:5, searches:['no solution','QUESTION 15','QUESTION 16'] },
  { id:'bbpt6_Math_16', test:6, searches:['birch','QUESTION 16','QUESTION 17','grove'] },
  { id:'bbpt6_Math_18', test:6, searches:['2,241','QUESTION 18','QUESTION 19'] },
  { id:'bbpt7_Math_11', test:7, searches:['f(x) = (x - 44)','minimum','QUESTION 11','QUESTION 12'] },
];

for (const t of targets) {
  const fname = getFile(t.test);
  if (!fname) { console.log(`\n${t.id}: NO FILE`); continue; }
  const text = fs.readFileSync(path.join(OCR_DIR, fname), 'utf8');
  console.log(`\n=== ${t.id} ===`);
  for (const s of t.searches) {
    const ctx = around(text, s, 50, 600);
    if (ctx) {
      // Look for "correct answer is X" pattern
      const m = ctx.match(/correct answer is\s+([\d.\/\-]+)/i);
      if (m) { console.log(`  "${s}" → answer: ${m[1]}`); break; }
      // Show context if it looks relevant
      if (/correct answer|the answer is|\d+\.\s*$/.test(ctx)) {
        console.log(`  "${s}" → ${ctx.slice(0,200)}`);
        break;
      }
    }
  }
}
