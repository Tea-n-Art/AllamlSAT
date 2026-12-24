// Find all passages with 'e ' bullet artifacts (OCR reads • as 'e')
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const issues = [];
for (const t of Object.values(qb))
  for (const [sec, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const p = q.passage || '';
      // Pattern: newline + 'e ' before a capital letter (OCR bullet artifact)
      // Also: '. e ' mid-passage, or passage starting with 'e '
      if (/(\n|^)e\s+[A-Z]/.test(p) || /\.\s+e\s+[A-Z]/.test(p) || /•\s*e\s+[A-Z]/.test(p)) {
        issues.push({ id: q.id, sample: p.slice(0, 150) });
      }
    }

console.log(`Found ${issues.length} passages with 'e' bullet artifacts:\n`);
for (const i of issues) console.log(`  ${i.id}: "${i.sample}"\n`);
