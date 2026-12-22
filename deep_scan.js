// deep_scan.js — scan every character in every field for suspicious content
const fs = require('fs');
const qb = require('./question_bank.json');

const issues = [];

// Patterns that indicate corruption
const CORRUPT = [
  { name: 'OCR noise (repeated chars)',    re: /([A-Za-z])\1{3,}/ },
  { name: 'Digit noise',                   re: /\d{6,}/ },
  { name: 'Symbol garbage',               re: /[|]{2,}|[@#]{2,}/ },
  { name: 'Mojibake',                      re: /Ã[©àèêâ]|â€[™œ""]|Â[©®°]/ },
  { name: 'Embedded choice markers',       re: /^\s*[@®©]\s+[A-Z]|^\s*\([A-D]\)\s*[A-Z]/ },
  { name: 'Garbled prefix',               re: /^(rag\]|mal\s*a\]|Al\s*[aA]\]|[a-z]{1,3}\]\s*ed?\s)/ },
  { name: 'Noise words',                   re: /\b(ee|oo|ss|tt|ff)\s+\1\s+\1\b/i },
  { name: 'Truncated sentence',            re: /\b(population employed in the|tor in both countries in|grew at a slower rate from|experienced declines in|grew more rapidly from|were greater than ordinary|with inputs nor processing)\s*$/i },
  { name: 'OCR artifacts',                re: /[»«¢¬¦]|â€"|â€˜|â€™|â€œ|â€/ },
  { name: 'Null/empty answer with choices', re: null }, // special check
];

for (const [testId, t] of Object.entries(qb)) {
  for (const [section, mods] of Object.entries(t.modules)) {
    for (const q of mods) {
      const fields = {
        text: q.text || '',
        passage: q.passage || '',
        ...Object.fromEntries(Object.entries(q.choices||{}).map(([k,v])=>['choice_'+k, v||'']))
      };

      for (const [field, val] of Object.entries(fields)) {
        for (const { name, re } of CORRUPT) {
          if (re && re.test(val)) {
            issues.push({ id: q.id, section, field, issue: name, snippet: val.slice(0,80).replace(/\n/g,' ') });
            break;
          }
        }
      }

      // Special: has choices but answer not in choices
      if (q.answer && q.choices && typeof q.choices === 'object') {
        const choiceKeys = Object.keys(q.choices);
        if (choiceKeys.length > 0 && !q.choices[q.answer]) {
          issues.push({ id: q.id, section, field: 'answer', issue: 'Answer not in choices', snippet: 'answer=' + q.answer + ' choices=' + choiceKeys.join(',') });
        }
      }

      // Special: choice text is very short (likely truncated) - skip pure numbers
      if (q.choices && typeof q.choices === 'object') {
        for (const [k, v] of Object.entries(q.choices)) {
          if (v && v.trim().length < 3 && !q.spr && !/^-?\d+(\.\d+)?%?$/.test(v.trim())) {
            issues.push({ id: q.id, section, field: 'choice_'+k, issue: 'Very short choice (truncated?)', snippet: 'choice ' + k + '="' + v + '"' });
          }
        }
      }
    }
  }
}

// Group by issue type
const byType = {};
for (const i of issues) {
  byType[i.issue] = byType[i.issue] || [];
  byType[i.issue].push(i);
}

console.log('=== DEEP SCAN RESULTS ===');
console.log('Total issues:', issues.length);
console.log('');
for (const [type, items] of Object.entries(byType)) {
  console.log(`\n--- ${type} (${items.length}) ---`);
  items.slice(0,5).forEach(i => console.log(`  ${i.id} [${i.section}] ${i.field}: ${i.snippet}`));
  if (items.length > 5) console.log(`  ... and ${items.length-5} more`);
}

// Write full report
fs.writeFileSync('scan_report.txt', issues.map(i => 
  `${i.id}\t${i.section}\t${i.field}\t${i.issue}\t${i.snippet}`
).join('\n'));
console.log('\nFull report written to scan_report.txt');
