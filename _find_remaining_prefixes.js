// Find all passages still containing "One dl" or similar mid-passage OCR artifacts
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const issues = [];
for (const t of Object.values(qb))
  for (const [sec, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const p = q.passage || '';
      // Check for any remaining OCR garbage anywhere in passage (not just prefix)
      const patterns = [
        /^One\s+dl\s+[a-z]+/i,
        /^[a-z]{1,5}\s+dl\s+[a-z]+/i,
        /^[a-z]{1,3}\s+[a-z]{1,3}\s+[a-z]{1,3}\s+(?=[A-Z])/,  // "One dl ea In..."
        /\bOne\s+dl\s+[a-z]+\b/i,
      ];
      for (const pat of patterns) {
        if (pat.test(p.trim())) {
          issues.push({ id: q.id, passage: p.slice(0, 100) });
          break;
        }
      }
    }

console.log(`Found ${issues.length} passages with remaining OCR artifacts:\n`);
for (const i of issues) console.log(`  ${i.id}: "${i.passage}"`);

// Also do a broader scan for any 2-3 word lowercase prefix before a capital letter
console.log('\n--- Broader scan for lowercase word prefixes ---');
for (const t of Object.values(qb))
  for (const [sec, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const p = (q.passage || '').trim();
      // Match: 1-3 lowercase words at start before a capital letter sentence
      if (/^([a-z]{1,6}\s+){1,3}[A-Z]/.test(p) && !/^\[See/.test(p)) {
        const prefix = p.match(/^(([a-z]{1,6}\s+){1,3})/)?.[0] || '';
        if (prefix.trim().length > 0)
          console.log(`  ${q.id}: prefix="${prefix.trim()}" | "${p.slice(0,80)}"`);
      }
    }
