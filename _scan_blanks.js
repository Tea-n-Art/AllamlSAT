// _scan_blanks.js — scan for garbled blank patterns across all fields
const qb = require('./question_bank.json');
const hits = [];

for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {
      for (const [field, val] of [['passage', q.passage||''], ['text', q.text||'']]) {
        // Garbled blank variants
        if (/___[—–\-]+_[—–\-]+/.test(val))
          hits.push({ id: q.id, field, snippet: val.match(/__.{0,40}/)[0] });
        // Blank followed immediately by a letter with no space (OCR merge)
        if (/____[a-z]/.test(val))
          hits.push({ id: q.id, field, snippet: val.match(/____[a-z].{0,30}/)[0] });
        // Stray em-dash sequences that look like OCR artifacts
        if (/[—–]{2,}/.test(val) && !/—winners|—re-created|—the|—a |—an |—and |—but |—or |—nor |—for |—yet |—so /.test(val))
          hits.push({ id: q.id, field, snippet: (val.match(/[—–]{2,}.{0,30}/)||[''])[0] });
      }
    }

// dedupe by id+field+snippet
const seen = new Set();
const deduped = hits.filter(h => {
  const key = h.id + h.field + h.snippet.slice(0,20);
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});

console.log('\n=== Garbled blank scan: ' + deduped.length + ' hits ===\n');
for (const h of deduped)
  console.log(h.id + ' [' + h.field + ']: ' + JSON.stringify(h.snippet));
