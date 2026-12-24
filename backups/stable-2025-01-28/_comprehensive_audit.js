// _comprehensive_audit.js — Full quality audit: passages, questions, explanations
// Checks for truncation, corruption, grammar issues, incomplete text
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const issues = [];
function flag(id, field, type, detail) { issues.push({id, field, type, detail}); }

function each(fn) {
  for (const t of Object.values(qb))
    for (const [sec, mods] of Object.entries(t.modules))
      for (const q of mods) fn(q, sec);
}

// ── 1. Passage truncation: ends mid-word (no space before end) ─────────────
// These are OCR column-width cutoffs — the text just stops
each((q, sec) => {
  const p = (q.passage || '').trim();
  if (!p || p.length < 50) return;
  // Ends with a partial word (letter run without terminal punctuation or space)
  if (/[a-z]{2,}$/.test(p) && !/[.!?;:,'")\]—–]$/.test(p)) {
    // Exclude known false positives (graph placeholders, notes passages ending in bullet)
    if (!p.endsWith('solar masses.') && !p.includes('[See'))
      flag(q.id, 'passage', 'TRUNCATED', `"...${p.slice(-80)}"`);
  }
});

// ── 2. Passage contains truncated words (mid-word line breaks from OCR) ────
each((q) => {
  const p = q.passage || '';
  // Pattern: word ends abruptly before space then continues — "lowerin prices" "arguec" "advers"
  // Look for words that are clearly incomplete (common OCR truncation patterns)
  const truncPats = [
    /\b\w+in\b(?=\s+\w)/g,   // "lowerin" before a word
    /\b\w+[bcdfghjklmnpqrstvwxyz]{2,}\b(?=\s)/g, // ends in consonant cluster
  ];
  // More targeted: look for words ending in unusual consonant combos
  if (/\b(lowerin|arguec|advers|tl\b|mer;|rest\b(?=\s+economic)|excessiv|efficienc|subscript|hypothet)/i.test(p))
    flag(q.id, 'passage', 'TRUNCATED_WORD', `"${p.slice(0,200)}"`);
});

// ── 3. Question text issues ────────────────────────────────────────────────
each((q) => {
  const t = (q.text || '').trim();
  // Starts with garbage (already caught by other scripts, but double-check)
  if (/^[a-z]{1,4}\s+[a-z]{1,4}\s+/i.test(t) && !/^(in |on |at |to |by |of |as |an |a |the )/i.test(t))
    flag(q.id, 'text', 'GARBAGE_PREFIX', `"${t.slice(0,80)}"`);
  // Contains mid-sentence truncation
  if (/\b\w+[bcdfghjklmnpqrstvwxyz]{2,};\s/.test(t))
    flag(q.id, 'text', 'TRUNCATED_WORD', `"${t.slice(0,80)}"`);
});

// ── 4. Explanation quality ─────────────────────────────────────────────────
each((q) => {
  const e = (q.explanation || '').trim();
  if (!e || e.length < 30) { flag(q.id, 'explanation', 'MISSING', 'Empty or very short'); return; }
  // Explanation references wrong answer letter (already caught by sense check, but verify)
  if (/cannot be determined|not given|omitted by ocr|not available|step.by.step solution cannot/i.test(e))
    flag(q.id, 'explanation', 'PLACEHOLDER', `"${e.slice(0,100)}"`);
  // Explanation is just generic steps without actual content
  if (/^1\.\s+Rewrite|^1\.\s+Identify the type|^Step 1:/i.test(e))
    flag(q.id, 'explanation', 'GENERIC_STEPS', `"${e.slice(0,100)}"`);
});

// ── 5. Choices with truncated text ────────────────────────────────────────
each((q) => {
  if (!q.choices) return;
  for (const [k, v] of Object.entries(q.choices)) {
    if (!v) continue;
    // Choice ends mid-word
    if (/[a-z]{3,}$/.test(v.trim()) && v.trim().length > 20 && !/[.!?;:,'")\]—–]$/.test(v.trim()))
      flag(q.id, `choice_${k}`, 'CHOICE_TRUNCATED', `"${v.trim().slice(-60)}"`);
    // Choice contains obvious OCR garbage
    if (/\[split\/corrupted\]/i.test(v))
      flag(q.id, `choice_${k}`, 'CORRUPTED', `"${v}"`);
  }
});

// Print results
const byType = {};
for (const i of issues) { if(!byType[i.type])byType[i.type]=[]; byType[i.type].push(i); }

console.log(`\n=== Comprehensive Audit: ${issues.length} issues ===\n`);
for (const [type, list] of Object.entries(byType).sort()) {
  console.log(`\n── ${type} (${list.length})`);
  for (const i of list) console.log(`  ${i.id} [${i.field}]: ${i.detail}`);
}
fs.writeFileSync('_comprehensive_audit.txt', issues.map(i=>`[${i.type}] ${i.id}[${i.field}]: ${i.detail}`).join('\n'));
console.log('\nWritten to _comprehensive_audit.txt');
