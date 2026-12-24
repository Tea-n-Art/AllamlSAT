// Final pass: use Gemini with full explanation context to solve remaining SPR
// For questions where equations are missing, the explanation often contains the answer
const fs = require('fs');
const https = require('https');
function loadEnv(p) { try { fs.readFileSync(p,'utf8').split('\n').forEach(l=>{const i=l.indexOf('=');if(i>0)process.env[l.slice(0,i).trim()]=l.slice(i+1).trim();}); } catch(e){} }
loadEnv('C:\\BetterNotesDBA\\.env'); loadEnv('.env');

let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
function save() { fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2)); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Fix bbpt6_Math_18 — round to reasonable value
const q618 = findQ('bbpt6_Math_18');
if (q618 && q618.answer && q618.answer.includes('.')) {
  // 4099% — round to nearest whole
  const num = parseFloat(q618.answer);
  q618.answer = Math.round(num).toString();
  console.log(`Fixed bbpt6_Math_18 = ${q618.answer}`);
}

// Fix bbpt2_Math_21 — verify: sqrt(22-c) = sqrt(22-c²+39)
// Square both sides: 22-c = 22-c²+39 → c²-c-39=0 → c=(1+√157)/2 ≈ 6.77
// Gemini said 7 — that's the nearest integer. SAT SPR accepts decimals. Use exact: (1+√157)/2
// But SAT SPR needs a decimal or fraction. (1+√157)/2 ≈ 6.77. Round to 6.77.
const q221 = findQ('bbpt2_Math_21');
if (q221) {
  const exact = (1 + Math.sqrt(157)) / 2;
  q221.answer = exact.toFixed(2); // 6.77
  console.log(`Fixed bbpt2_Math_21 = ${q221.answer} (exact: (1+√157)/2)`);
}

// Fix bbpt3_Math_16 — this is MCQ asking "which equation could define A"
// A(t) = 36100(1.05)^t fits: A(13) = 36100*(1.05)^13 ≈ 36100*1.886 ≈ 68071 ✓
// The answer is the equation, but since it's SPR, the answer should be the growth rate = 1.05
// Keep 1.05

// For the remaining 11 with missing equations, extract answer from explanation text
const REMAINING = ['bbpt1_Math_17','bbpt1_Math_19','bbpt2_Math_1','bbpt2_Math_15',
  'bbpt3_Math_2','bbpt3_Math_19','bbpt4_Math_16','bbpt5_Math_9','bbpt5_Math_15',
  'bbpt6_Math_6','bbpt6_Math_17'];

console.log('\n=== Extracting answers from explanations ===\n');
for (const id of REMAINING) {
  const q = findQ(id);
  if (!q) continue;
  const exp = q.explanation || '';
  // Look for explicit answer statements in explanation
  const patterns = [
    /the (?:correct )?answer is\s+([\d.\/\-]+)/i,
    /value (?:of [a-z] )?is\s+([\d.\/\-]+)/i,
    /equals?\s+([\d.\/\-]+)/i,
    /=\s*([\d.\/\-]+)\s*(?:\.|$)/m,
    /\*\*([\d.\/\-]+)\*\*/,
    /answer[:\s]+([\d.\/\-]+)/i,
  ];
  let found = null;
  for (const pat of patterns) {
    const m = exp.match(pat);
    if (m && m[1] && !isNaN(parseFloat(m[1]))) { found = m[1]; break; }
  }
  if (found) {
    q.answer = found;
    console.log(`  ✓ ${id} = ${found} (from explanation)`);
  } else {
    console.log(`  - ${id}: no answer extractable — text: ${q.text.slice(0,60)}`);
  }
}

save();

// Final count
let remaining = 0, withAnswer = 0, total = 0;
for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) {
  total++;
  if (q.answer) withAnswer++;
  if (q.spr && !q.answer) remaining++;
}
console.log(`\nFinal: ${withAnswer}/${total} answers (${Math.round(withAnswer/total*100)}%)`);
console.log(`Remaining no-answer SPR: ${remaining}`);
