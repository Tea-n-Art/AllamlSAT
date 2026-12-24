// _triage.js — Inspect specific flagged questions in detail
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id === id) return q; }

// ── ANSWER_NOT_IN_CHOICES: all have choices=[] — are these SPR? ──────────
console.log('\n=== ANSWER_NOT_IN_CHOICES — are these SPR? ===');
const noChoiceIds = ['bbpt10_Math_18','bbpt11_Math_3','bbpt3_Math_11','bbpt4_Math_4','bbpt4_Math_6',
  'bbpt5_Math_14','bbpt5_Math_21','bbpt6_Math_13','bbpt6_Math_14','bbpt7_Math_6','bbpt7_Math_7',
  'bbpt7_Math_14','bbpt8_Math_6','bbpt8_Math_7','bbpt8_Math_13','bbpt8_Math_14','bbpt9_Math_6','bbpt9_Math_14'];
for (const id of noChoiceIds) {
  const q = findQ(id);
  console.log(`  ${id}: spr=${q.spr}, answer=${q.answer}, choices=${JSON.stringify(q.choices)}`);
  console.log(`    text: ${(q.text||'').slice(0,100)}`);
}

// ── TEXT_CUTOFF: check which are real cutoffs vs choices embedded in text ──
console.log('\n=== TEXT_CUTOFF — sample of suspicious ones ===');
const textCutoffSample = ['bbpt11_RW_2','bbpt11_RW_3','bbpt11_RW_4','bbpt11_RW_18','bbpt11_RW_19',
  'bbpt11_RW_20','bbpt11_Math_4','bbpt11_Math_8','bbpt11_Math_12','bbpt11_Math_14','bbpt11_Math_19',
  'bbpt9_RW_1','bbpt9_RW_14','bbpt9_RW_18','bbpt8_RW_22','bbpt4_RW_5','bbpt4_RW_7','bbpt5_RW_6'];
for (const id of textCutoffSample) {
  const q = findQ(id);
  console.log(`\n  ${id}:`);
  console.log(`    text: ${q.text}`);
  console.log(`    choices: ${JSON.stringify(q.choices)}`);
  console.log(`    answer: ${q.answer}`);
}

// ── DUPLICATE_CHOICES — what are the duplicates? ──────────────────────────
console.log('\n=== DUPLICATE_CHOICES ===');
for (const id of ['bbpt10_RW_8','bbpt11_RW_9','bbpt11_RW_15']) {
  const q = findQ(id);
  console.log(`\n  ${id}: ${q.text.slice(0,80)}`);
  console.log(`    choices: ${JSON.stringify(q.choices)}`);
  console.log(`    answer: ${q.answer}`);
}

// ── GARBAGE_TEXT bbpt8_Math_18 ────────────────────────────────────────────
console.log('\n=== GARBAGE_TEXT bbpt8_Math_18 ===');
const q18 = findQ('bbpt8_Math_18');
console.log(`  text: ${q18.text}`);
console.log(`  choices: ${JSON.stringify(q18.choices)}`);
console.log(`  answer: ${q18.answer}`);

// ── PASSAGE_GARBAGE bbpt3_RW_15 ──────────────────────────────────────────
console.log('\n=== PASSAGE_GARBAGE bbpt3_RW_15 ===');
const q315 = findQ('bbpt3_RW_15');
console.log(`  passage: ${q315.passage}`);

// ── PASSAGE_TOO_SHORT bbpt9_RW_9 ─────────────────────────────────────────
console.log('\n=== PASSAGE_TOO_SHORT bbpt9_RW_9 ===');
const q99 = findQ('bbpt9_RW_9');
console.log(`  text: ${q99.text}`);
console.log(`  passage: "${q99.passage}"`);
console.log(`  choices: ${JSON.stringify(q99.choices)}`);
console.log(`  answer: ${q99.answer}`);

// ── PASSAGE_CONTAINS_CHOICE — check if these are "notes" questions ────────
console.log('\n=== PASSAGE_CONTAINS_CHOICE — sample ===');
const passChoiceSample = ['bbpt1_RW_27','bbpt2_RW_26','bbpt2_RW_27','bbpt3_RW_25','bbpt8_RW_23'];
for (const id of passChoiceSample) {
  const q = findQ(id);
  console.log(`\n  ${id}: ${q.text.slice(0,100)}`);
  console.log(`    passage (last 200): ...${(q.passage||'').slice(-200)}`);
  console.log(`    choices: ${JSON.stringify(q.choices).slice(0,200)}`);
}

// ── PASSAGE_CUTOFF — sample the ones that look most broken ───────────────
console.log('\n=== PASSAGE_CUTOFF — most broken looking ===');
const passCutoffSample = ['bbpt7_RW_14','bbpt3_RW_13','bbpt3_RW_14','bbpt5_RW_13','bbpt2_RW_9'];
for (const id of passCutoffSample) {
  const q = findQ(id);
  console.log(`\n  ${id}: ${q.text.slice(0,80)}`);
  console.log(`    passage: ${(q.passage||'').slice(0,300)}`);
  console.log(`    answer: ${q.answer}`);
}
