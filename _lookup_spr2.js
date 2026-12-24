// Search answer key files for specific SPR question answers
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, pat) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(pat,'i').test(f)); }
function around(text, str, b=100, a=600) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

// SPR questions we need answers for, with search terms from their question text
const targets = [
  { id:'bbpt4_Math_11', test:4, search:'linear relationship', alt:'f(x)' },
  { id:'bbpt4_Math_15', test:4, search:'4a² + ba', alt:'rewritten as' },
  { id:'bbpt4_Math_16', test:4, search:'system of equations intersect', alt:'zy-plane' },
  { id:'bbpt5_Math_4',  test:5, search:'7 houses', alt:'blue' },
  { id:'bbpt5_Math_9',  test:5, search:'greatest possible value', alt:'x²' },
  { id:'bbpt5_Math_15', test:5, search:'no solution', alt:'constant' },
  { id:'bbpt5_Math_18', test:5, search:'x > 0', alt:'value of x²' },
  { id:'bbpt6_Math_16', test:6, search:'birch trees', alt:'maple' },
  { id:'bbpt6_Math_18', test:6, search:'2,241%', alt:'sum of' },
  { id:'bbpt7_Math_11', test:7, search:'f(x) = (x - 44)', alt:'minimum' },
  { id:'bbpt7_Math_26', test:7, search:'line of best fit', alt:'scatterplot' },
  { id:'bbpt8_Math_15', test:8, search:'solution to the given system', alt:'value of x' },
  { id:'bbpt8_Math_18', test:8, search:'48x', alt:'no solution' },
];

for (const t of targets) {
  const fname = getFile(t.test, `practice-test-${t.test}-answers`) ||
                getFile(t.test, `collegeboard-sat-practice-test-${t.test}-answers`);
  if (!fname) { console.log(`\n${t.id}: NO FILE`); continue; }
  const text = fs.readFileSync(path.join(OCR_DIR, fname), 'utf8');
  const ctx = around(text, t.search) || around(text, t.alt);
  console.log(`\n=== ${t.id} ===`);
  if (ctx) console.log(ctx.slice(0, 500));
  else console.log('NOT FOUND in answer key');
}
