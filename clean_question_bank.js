#!/usr/bin/env node
// clean_question_bank.js — Master pipeline: run after every question bank rebuild
// Usage: node clean_question_bank.js
// Runs all cleaning steps in order, saves question_bank.json, prints summary report.

const fs = require('fs');
const { execSync } = require('child_process');

console.log('\n╔══════════════════════════════════════════════════════╗');
console.log('║   AllaML SAT — Question Bank Cleaning Pipeline      ║');
console.log('╚══════════════════════════════════════════════════════╝\n');

let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let totalFixed = 0;

function save() { fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2)); }
function count(fn) { let n=0; for(const t of Object.values(qb)) for(const mods of Object.values(t.modules)) for(const q of mods) if(fn(q)) n++; return n; }
function each(fn) { for(const t of Object.values(qb)) for(const mods of Object.values(t.modules)) for(const q of mods) fn(q); }

// ── Step 1: Fix mojibake (double-encoded UTF-8) ────────────────────────────
console.log('Step 1: Fixing mojibake...');
const MOJIBAKE = [
  ['\u00e2\u0080\u0099', "'"], ['\u00e2\u0080\u0098', "'"],
  ['\u00e2\u0080\u009c', '"'], ['\u00e2\u0080\u009d', '"'],
  ['\u00e2\u0080\u0094', '—'], ['\u00e2\u0080\u0093', '–'],
  ['\u00e2\u0080\u00a6', '...'],
  ['\u00c3\u00a9', 'é'], ['\u00c3\u00a8', 'è'], ['\u00c3\u00a0', 'à'],
  ['\u00c3\u00a2', 'â'], ['\u00c3\u00ae', 'î'], ['\u00c3\u00b4', 'ô'],
  ['\u00c3\u00bb', 'û'], ['\u00c3\u00a7', 'ç'], ['\u00c3\u00b1', 'ñ'],
  ['\u00c3\u00a1', 'á'], ['\u00c3\u00b3', 'ó'], ['\u00c3\u00ba', 'ú'],
  ['\u00c3\u00ad', 'í'], ['\u00c2\u00a9', '©'], ['\u00c2\u00ae', '®'],
  ['\u00c2\u00b0', '°'], ['\u00c2\u00b7', '·'], ['\u00c2\u00a0', ' '],
];
function fixMojibake(s) {
  if (!s) return s;
  for (const [f, t] of MOJIBAKE) while (s.includes(f)) s = s.replace(f, t);
  return s;
}
let n1 = 0;
each(q => {
  const orig = JSON.stringify({t:q.text,p:q.passage,c:q.choices});
  q.text = fixMojibake(q.text);
  q.passage = fixMojibake(q.passage);
  if (q.choices) for (const k of Object.keys(q.choices)) q.choices[k] = fixMojibake(q.choices[k]);
  if (JSON.stringify({t:q.text,p:q.passage,c:q.choices}) !== orig) n1++;
});
console.log(`  Fixed ${n1} questions with mojibake`);
totalFixed += n1;

// ── Step 2: Fix ¢ bullet artifacts ────────────────────────────────────────
console.log('Step 2: Fixing ¢ bullet artifacts...');
let n2 = 0;
each(q => {
  const orig = q.passage + q.text;
  q.passage = (q.passage||'').replace(/¢\s*/g, '• ').replace(/©\s+(?=[A-Z0-9])/g, '• ');
  q.text = (q.text||'').replace(/¢\s*/g, '• ').replace(/¢\?/g, '²').replace(/¢"/g, '²');
  if (q.passage + q.text !== orig) n2++;
});
console.log(`  Fixed ${n2} questions with ¢ artifacts`);
totalFixed += n2;

// ── Step 3: Strip garbage prefixes from passages ───────────────────────────
console.log('Step 3: Stripping garbage prefixes from passages...');
let n3 = 0;
each(q => {
  if (!q.passage) return;
  const orig = q.passage;
  q.passage = q.passage
    .replace(/^(rag\]?\s*ed?\s*|mal\s*a\]\s*|Al\s*[aA]\]\s*|[a-z]{1,3}\]\s*ed?\s*|rag\]\s*fa\s*|—oOneeeee\s*(dl\s*ea\s*)?)/i, '')
    .replace(/^(7\s*¢\s*|fa\s+(?=While)|qq\s+(?=taken))/i, '')
    .trim();
  if (q.passage !== orig) n3++;
});
console.log(`  Fixed ${n3} passages with garbage prefixes`);
totalFixed += n3;

// ── Step 4: Fix superscript OCR artifacts ─────────────────────────────────
console.log('Step 4: Fixing superscript OCR artifacts...');
let n4 = 0;
each(q => {
  const orig = q.text;
  if (!q.text) return;
  q.text = q.text.replace(/cm\?/g, 'cm²').replace(/cm"/g, 'cm²').replace(/x\?/g, 'x²').replace(/\^2\b/g, '²').replace(/\^3\b/g, '³');
  if (q.text !== orig) n4++;
});
console.log(`  Fixed ${n4} questions with superscript artifacts`);
totalFixed += n4;

// ── Step 5: Null answers not in choices ───────────────────────────────────
console.log('Step 5: Validating answers against choices...');
let n5 = 0;
each(q => {
  if (q.answer && q.choices && typeof q.choices === 'object' && Object.keys(q.choices).length > 0) {
    if (!q.choices[q.answer]) { q.answer = null; n5++; }
  }
});
console.log(`  Nulled ${n5} invalid answers`);
totalFixed += n5;

// ── Step 6: Detect remaining garbage patterns ─────────────────────────────
console.log('Step 6: Scanning for remaining garbage...');
const GARBAGE = [
  /SSS SSS|9898989|UH#4H|PT TTT|EEE eee/,
  /[|]{3,}/,
  /[@#]{3,}/,
  /»|——\.\.|9090909/,
  /\bae ee\b|\bss ss\b/i,
  /([A-Za-z])\1{4,}/,
];
const remaining = [];
each(q => {
  const fields = { text: q.text||'', passage: q.passage||'' };
  for (const [f, v] of Object.entries(fields))
    for (const pat of GARBAGE)
      if (pat.test(v)) { remaining.push(`${q.id} [${f}]`); break; }
});
if (remaining.length) {
  console.log(`  ⚠ ${remaining.length} questions still have garbage — manual review needed:`);
  remaining.forEach(r => console.log('    ' + r));
} else {
  console.log('  ✓ No garbage patterns found');
}

// ── Step 7: Coverage report ───────────────────────────────────────────────
console.log('\nStep 7: Coverage report...');
const total = count(() => true);
const withAnswer = count(q => q.answer);
const withExplanation = count(q => q.explanation);
const withGraph = count(q => q.graph);
const withTable = count(q => q.tableData);
const nullAnswer = count(q => !q.answer);
console.log(`  Total questions:    ${total}`);
console.log(`  With answer:        ${withAnswer} (${Math.round(withAnswer/total*100)}%)`);
console.log(`  With explanation:   ${withExplanation} (${Math.round(withExplanation/total*100)}%)`);
console.log(`  With graph:         ${withGraph}`);
console.log(`  With table data:    ${withTable}`);
console.log(`  No answer (null):   ${nullAnswer}`);

// ── Save ──────────────────────────────────────────────────────────────────
save();
console.log(`\n✓ Saved question_bank.json (${totalFixed} total fixes applied)`);
console.log('\nNext steps:');
console.log('  1. node add_graph_data.js         (re-add graph data after rebuild)');
console.log('  2. node generate_explanations.js   (if new questions added)');
console.log('  3. node fix_split_choices.js        (when Gemini available — fixes 94 truncated choices)');
console.log('  4. git add question_bank.json && .\\deploy.ps1');
if (remaining.length) console.log('  5. Manual review of flagged questions above');
