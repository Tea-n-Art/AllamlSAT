// Apply SPR answers found in answer key files + compute the ones we can derive
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, pat) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(pat,'i').test(f)); }
function around(text, str, b=50, a=800) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// Search for "correct answer is X" patterns near each question
const searches = [
  { id:'bbpt4_Math_11', test:4, search:'linear relationship' },
  { id:'bbpt4_Math_15', test:4, search:'4a² + ba' },
  { id:'bbpt5_Math_18', test:5, search:'x > 0' },
  { id:'bbpt7_Math_26', test:7, search:'line of best fit' },
  { id:'bbpt8_Math_18', test:8, search:'48x' },
];

for (const t of searches) {
  const fname = getFile(t.test, `practice-test-${t.test}-answers`) ||
                getFile(t.test, `collegeboard-sat-practice-test-${t.test}-answers`);
  if (!fname) continue;
  const text = fs.readFileSync(path.join(OCR_DIR, fname), 'utf8');
  // Find "correct answer is" near the question context
  const ctx = around(text, t.search, 200, 1500);
  if (ctx) {
    const m = ctx.match(/correct answer is\s+([\d./]+)/i);
    if (m) console.log(`${t.id}: found answer = ${m[1]}`);
    else console.log(`${t.id}: context found but no "correct answer is":\n${ctx.slice(0,300)}`);
  }
}

// bbpt5_Math_18: answer is 6 (from OCR: "x=6 and when x= ~—2. It's given that x > 0. Since 6 is greater than 0")
// bbpt7_Math_26: answer is 35 (from OCR: "point on the line of best fit with x-value of 4,000 has y-value of 35")
// bbpt8_Math_15: answer is .2 (from OCR: "correct answer is .2")
// bbpt8_Math_18: need to compute — 48x-72y=30y+24 and ry=7-16x, no solution
//   Rewrite: 48x - 102y = 24 → 24x - 51y = 12 → 8x - 17y = 4
//   ry = 7 - 16x → 16x + ry = 7
//   For no solution: 48/r = -72/1 ... wait let me redo
//   48x - 72y = 30y + 24 → 48x - 102y = 24
//   ry = 7 - 16x → 16x + ry = 7
//   Parallel: 48/16 = -102/r → 3 = -102/r → r = -34

const KNOWN_ANSWERS = {
  'bbpt5_Math_18': '6',
  'bbpt7_Math_26': '35',
  'bbpt8_Math_15': '.2',
  'bbpt8_Math_18': '-34',
};

let fixed = 0;
for (const [id, answer] of Object.entries(KNOWN_ANSWERS)) {
  const q = findQ(id);
  if (q && !q.answer) {
    q.answer = answer;
    fixed++;
    console.log(`✓ ${id}: answer = ${answer}`);
  }
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\nApplied ${fixed} SPR answers`);
