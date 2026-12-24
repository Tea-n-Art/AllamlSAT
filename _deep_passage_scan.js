// _deep_passage_scan.js — Exhaustive scan of ALL passages AND question text for every artifact type
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const issues = [];
function flag(id, field, type, detail) { issues.push({id, field, type, detail}); }

for (const t of Object.values(qb))
  for (const [sec, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const p = q.passage || '';
      const txt = q.text || '';

      // ── PASSAGE checks ──────────────────────────────────────────────────

      // Stray single uppercase letter surrounded by spaces (not I or A as words)
      const strayLetterRe = /(?<![A-Z])\b([B-HJ-Z])\b(?!\s*[A-Z]|\s*\d|\s*star|\s*wave|\s*mass|\s*type|\s*class)/g;
      let m;
      while ((m = strayLetterRe.exec(p)) !== null) {
        const ctx = p.slice(Math.max(0,m.index-25), m.index+25);
        // Only flag if surrounded by lowercase context (not part of abbreviation)
        if (/[a-z]\s+[B-HJ-Z]\s+[a-z]/.test(ctx))
          flag(q.id, 'passage', 'STRAY_LETTER', `"${ctx}"`);
      }

      // Stray digits not part of a number/date/measurement
      const strayDigitRe = /(?<![0-9])\b([0-9])\b(?!\s*[0-9]|%|°|,|\.|:)/g;
      while ((m = strayDigitRe.exec(p)) !== null) {
        const ctx = p.slice(Math.max(0,m.index-25), m.index+25);
        if (/[a-z]\s+[0-9]\s+[a-z]/.test(ctx))
          flag(q.id, 'passage', 'STRAY_DIGIT', `"${ctx}"`);
      }

      // Stray backslash
      if (/\\/.test(p)) flag(q.id, 'passage', 'BACKSLASH', `"${p.slice(p.indexOf('\\')-20, p.indexOf('\\')+20)}"`);

      // Stray pipe not in table
      if (/\|/.test(p) && !q.tableData) flag(q.id, 'passage', 'STRAY_PIPE', `"${p.slice(p.indexOf('|')-20, p.indexOf('|')+20)}"`);

      // Remaining 'e ' bullet before capital (missed by pipeline)
      if (/(\n|:\s+|\.\s+)e\s+[A-Z]/.test(p)) flag(q.id, 'passage', 'E_BULLET', `"${p.slice(0,120)}"`);

      // Numeric prefix before bullet: "7 •" or "7]" etc.
      if (/^\d+\s*[•\]|]/.test(p.trim()) || /\d+\s*•/.test(p.slice(0,20)))
        flag(q.id, 'passage', 'NUMERIC_PREFIX', `"${p.slice(0,60)}"`);

      // Stray apostrophe/quote at start of passage
      if (/^['"'"]/.test(p.trim()) && sec === 'RW' && !/^["'"']/.test(p.trim()))
        flag(q.id, 'passage', 'QUOTE_PREFIX', `"${p.slice(0,40)}"`);

      // ── QUESTION TEXT checks ────────────────────────────────────────────

      // Missing first letter (starts with lowercase or mid-word)
      if (/^[a-z'']/.test(txt.trim()))
        flag(q.id, 'text', 'LOWERCASE_START', `"${txt.slice(0,80)}"`);

      // Stray single letter at start: "'he student" → "The student"
      if (/^['"'][A-Za-z]/.test(txt.trim()))
        flag(q.id, 'text', 'QUOTE_START', `"${txt.slice(0,80)}"`);

      // Stray backslash in text
      if (/\\/.test(txt)) flag(q.id, 'text', 'BACKSLASH', `"${txt.slice(0,80)}"`);
    }

// Deduplicate
const seen = new Set();
const deduped = issues.filter(i => { const k=`${i.id}:${i.field}:${i.type}`; if(seen.has(k))return false; seen.add(k); return true; });

console.log(`\n=== Deep Passage + Text Scan: ${deduped.length} issues ===\n`);
const byType = {};
for (const i of deduped) { if(!byType[i.type])byType[i.type]=[]; byType[i.type].push(i); }
for (const [type, list] of Object.entries(byType).sort()) {
  console.log(`\n── ${type} (${list.length})`);
  for (const i of list) console.log(`  ${i.id} [${i.field}]: ${i.detail}`);
}
fs.writeFileSync('_deep_passage_scan.txt', deduped.map(i=>`[${i.type}] ${i.id}[${i.field}]: ${i.detail}`).join('\n'));
console.log('\nWritten to _deep_passage_scan.txt');
