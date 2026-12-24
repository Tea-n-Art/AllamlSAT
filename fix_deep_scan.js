const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

let fixed = 0;

// ── 1. Fix answer not in choices (critical) ────────────────────────────────
const q_bad = findQ('bbpt6_Math_18');
if (q_bad) {
  console.log('bbpt6_Math_18 choices:', JSON.stringify(q_bad.choices), 'answer:', q_bad.answer);
  q_bad.answer = null; // null until we can verify
  fixed++;
  console.log('Nulled bbpt6_Math_18 answer');
}

// ── 2. Fix OCR noise prefixes in passages ──────────────────────────────────
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (!q.passage) continue;
      const orig = q.passage;
      // Remove —oOneeeee prefix
      q.passage = q.passage.replace(/^—oOneeeee\s*(dl\s*ea\s*)?/i, '').trim();
      if (q.passage !== orig) { fixed++; console.log('Fixed OCR prefix:', q.id); }
    }

// ── 3. Fix OCR artifacts: â€" → —, â€™ → ', â€˜ → ', â€œ → ", â€ → "
function fixMojibake(s) {
  if (!s) return s;
  return s
    .replace(/â€"/g, '—').replace(/â€™/g, "'").replace(/â€˜/g, "'")
    .replace(/â€œ/g, '"').replace(/â€/g, '"')
    .replace(/Ã©/g, 'é').replace(/Ã /g, 'à').replace(/Ã¨/g, 'è')
    .replace(/Ã¢/g, 'â').replace(/Ã®/g, 'î').replace(/Ã´/g, 'ô')
    .replace(/Ã»/g, 'û').replace(/Ã§/g, 'ç').replace(/Ã±/g, 'ñ')
    .replace(/Â©/g, '©').replace(/Â®/g, '®').replace(/Â°/g, '°')
    .replace(/Â·/g, '·').replace(/Â½/g, '½').replace(/Â¼/g, '¼')
    .replace(/Â¾/g, '¾').replace(/Â£/g, '£').replace(/Â¥/g, '¥')
    .replace(/Â /g, ' ');
}

for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      const origText = q.text, origPassage = q.passage;
      q.text = fixMojibake(q.text);
      q.passage = fixMojibake(q.passage);
      if (q.choices && typeof q.choices === 'object') {
        for (const k of Object.keys(q.choices)) {
          q.choices[k] = fixMojibake(q.choices[k]);
        }
      }
      if (q.text !== origText || q.passage !== origPassage) fixed++;
    }

// ── 4. Fix symbol garbage: `. ` column separator dots in passages ──────────
// These appear as ". " mid-sentence from OCR column detection
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (!q.passage) continue;
      const orig = q.passage;
      // Remove isolated dots that are OCR column separators (not sentence-ending dots)
      // Pattern: word . word (dot surrounded by spaces, not at sentence end)
      q.passage = q.passage.replace(/(\w)\s\.\s(\w)/g, '$1 $2');
      if (q.passage !== orig) fixed++;
    }

// ── 5. Fix bbpt1_RW_10 passage noise ──────────────────────────────────────
const q_rw10 = findQ('bbpt1_RW_10');
if (q_rw10) {
  const realStart = q_rw10.passage.indexOf('The population of the coral');
  if (realStart > 0) {
    q_rw10.passage = '[See graph: Manganese-to-calcium ratio over time for Alboran Sea and Mauritanian coast]\n\n' + q_rw10.passage.slice(realStart);
    fixed++;
    console.log('Fixed bbpt1_RW_10 passage');
  }
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nTotal fixed:', fixed);
