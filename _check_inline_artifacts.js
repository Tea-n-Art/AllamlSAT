// Check passages for inline OCR column artifacts (stray letters mid-sentence)
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const issues = [];
// Patterns: isolated capital letter surrounded by spaces (OCR column bleed)
// e.g. "care for W their young" or "existing Za fossil"
const INLINE_ARTIFACT = /\s[A-Z][a-z]?\s(?=[a-z])/g;

for (const t of Object.values(qb))
  for (const [sec, mods] of Object.entries(t.modules))
    for (const q of mods) {
      if (sec !== 'RW' || !q.passage) continue;
      const matches = [...q.passage.matchAll(INLINE_ARTIFACT)];
      for (const m of matches) {
        const ctx = q.passage.slice(Math.max(0, m.index-20), m.index+40);
        // Only flag if it looks like a stray letter (not a proper noun start)
        if (/\s[A-EG-VX-Z][a-z]?\s/.test(m[0]))
          issues.push({ id: q.id, match: m[0].trim(), ctx: ctx.trim() });
      }
    }

console.log(`\nInline OCR artifacts: ${issues.length}\n`);
for (const i of issues) console.log(`  ${i.id}: "${i.match}" in "...${i.ctx}..."`);
