// _audit_passages.js — Check every RW passage for garbage prefixes, truncation, and quality issues
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const issues = [];

for (const [testId, t] of Object.entries(qb)) {
  for (const [sec, mods] of Object.entries(t.modules)) {
    if (sec !== 'RW') continue;
    for (const q of mods) {
      const p = (q.passage || '').trim();
      if (!p) continue;

      // 1. Garbage prefix — any non-letter/quote/bracket at start
      if (/^[^\w"'"'([\-–—A-Z]/.test(p))
        issues.push({ id: q.id, type: 'GARBAGE_PREFIX', detail: `"${p.slice(0,60)}"` });

      // 2. Single bracket/symbol prefix
      if (/^[\]\[|>}{)(@#$%^&*+=~`]/.test(p))
        issues.push({ id: q.id, type: 'SYMBOL_PREFIX', detail: `"${p.slice(0,60)}"` });

      // 3. Lowercase word prefix (OCR artifact like "fa", "qq", "dl ea", "rad re" etc.)
      if (/^[a-z]{1,4}[\]\s]/.test(p))
        issues.push({ id: q.id, type: 'LOWERCASE_PREFIX', detail: `"${p.slice(0,60)}"` });

      // 4. Very short passage for a content question
      const needsPassage = /according to the (text|passage)|the (text|passage) (states|suggests|implies|indicates|claims|argues)|adapted from|following text|following poem/i.test(q.text || '');
      if (needsPassage && p.length < 100)
        issues.push({ id: q.id, type: 'TOO_SHORT', detail: `${p.length} chars: "${p.slice(0,60)}"` });

      // 5. Passage contains OCR UI artifacts
      if (/College Bored|Mark for Review|Question \d+ of \d+|--- (LEFT|RIGHT) ---/i.test(p))
        issues.push({ id: q.id, type: 'OCR_ARTIFACT', detail: `"${p.slice(0,80)}"` });
    }
  }
}

// Deduplicate (a question may hit multiple checks)
const seen = new Set();
const deduped = issues.filter(i => { const k=`${i.id}:${i.type}`; if(seen.has(k))return false; seen.add(k); return true; });

console.log(`\n=== Passage Audit: ${deduped.length} issues ===\n`);
const byType = {};
for (const i of deduped) { if(!byType[i.type])byType[i.type]=[]; byType[i.type].push(i); }
for (const [type, list] of Object.entries(byType).sort()) {
  console.log(`\n── ${type} (${list.length})`);
  for (const i of list) console.log(`  ${i.id}: ${i.detail}`);
}
