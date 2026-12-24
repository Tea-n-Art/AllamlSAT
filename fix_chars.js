const fs = require('fs');
const qb = require('./question_bank.json');

let fixed = 0;

function cleanText(s) {
  if (!s) return s;
  let t = s;
  // ¢ is OCR misread of bullet point •
  t = t.replace(/¢\s*/g, '• ');
  // © used as bullet in some passages
  t = t.replace(/©\s+(?=[A-Z0-9])/g, '• ');
  // Strip common OCR garbage prefixes on passages (rag] ed, mal a], Al A], etc.)
  t = t.replace(/^[\w\s\[\]]{1,12}(?=While researching)/m, '');
  t = t.replace(/^[\w\s\[\]]{1,12}(?=Text\d)/m, '');
  // Strip inline OCR garbage like "qq taken" -> "taken", "eal taken" -> "taken"
  t = t.replace(/\b(qq|eal|al|mal|rag\]?\s*ed?|fa|7\]?\s*a\]?)\s+taken/g, 'taken');
  t = t.replace(/\b(eal|al|mal)\s+a\]\s*/g, '');
  // Strip stray bracket garbage at start of bullet lines
  t = t.replace(/^[a-z]{1,3}\]\s*(?=•)/gm, '');
  t = t.replace(/^[a-z]{1,3}\]\s*ed?\s*(?=•)/gm, '');
  // Clean up multiple spaces
  t = t.replace(/  +/g, ' ').trim();
  return t;
}

for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) {
      const origText = q.text;
      const origPassage = q.passage;
      q.text = cleanText(q.text);
      q.passage = cleanText(q.passage);
      if (q.choices && typeof q.choices === 'object') {
        for (const k of Object.keys(q.choices)) {
          q.choices[k] = cleanText(q.choices[k]);
        }
      }
      if (q.text !== origText || q.passage !== origPassage) fixed++;
    }
  }
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Fixed:', fixed, 'questions');

// Verify
const remaining = [];
for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) {
      const all = (q.text||'') + (q.passage||'') + JSON.stringify(q.choices||{});
      if (/¢/.test(all)) remaining.push(q.id);
    }
  }
}
console.log('Remaining ¢ chars:', remaining.length, remaining.join(', '));
