// _deep_scan_all.js — exhaustive scan of every passage and question text
const qb = require('./question_bank.json');
const issues = [];

function flag(id, field, type, snippet) {
  issues.push({ id, field, type, snippet });
}

for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const p = q.passage || '';
      const txt = q.text || '';

      // ── Passage checks ────────────────────────────────────────────────
      if (p) {
        // Stray short tokens before/after known words (OCR column bleed)
        const strayPatterns = [
          [/\ba\s+oy\b/,                    'stray "a oy"'],
          [/\ba\s+[a-z]{1,2}\s+(?=[A-Z])/,  'stray "a XX" before capital'],
          [/\b[a-z]{1,2}\s+oy\b/,           'stray "X oy"'],
          [/\bina\s+[a-z]/i,                'Ina merge (missed)'],
          [/\binnear\b/i,                   'Innear merge (missed)'],
          [/\]\s*[a-z]/,                    'stray ] before word'],
          [/[a-z]\s*\[\s*[a-z]/,            'stray [ mid-sentence'],
          [/\|\s*[A-Z]\s*\|/,               'pipe-letter-pipe bleed'],
          [/\b[A-Z]\s+[A-Z][a-z]{3,}/,      'stray capital letter'],
          [/[^\x00-\x7F]{3,}/,              'non-ASCII run (mojibake)'],
          [/\bbutless\b/,                   'butless merge'],
          [/____[a-z]/,                     'blank merged with word'],
          [/___[—–-]+_[—–-]+/,             'garbled blank dashes'],
          [/\bswimming ina\b/i,             'swimming ina merge'],
          [/\bina\s+line\b/i,               'ina line merge'],
          [/\bina\s+[a-z]/i,               'ina merge'],
          [/\s{3,}/,                        'triple+ space'],
          [/[.!?]\s{0,1}[a-z]/,             'sentence starts lowercase after period'],
          [/\b[a-z]{1}\s+[a-z]{1,2}\s+[A-Z]/, 'two stray tokens before capital'],
          [/\bst[ae]r\b(?!\w)/i,            'possible "star" OCR fragment'],
          [/\b[a-z]{1,2}\]\s/,              'letter+bracket artifact'],
          [/\bme\s+[a-z]{3,}/,              'stray "me" split'],
          [/\bde\s+[a-z]{3,}/,              'stray "de" split'],
          [/\bth[ae]\s+[a-z]{1,3}\s+[A-Z]/, 'the/tha + stray token'],
          [/[=~_]{2,}\s*[a-z]/,             'symbol run before word'],
          [/\b[A-Z]{1}\s+[a-z]{2,}/,        'isolated capital before word'],
          [/\bhas a [a-z]{1,3} taken\b/i,   '"has a XX taken" OCR artifact'],
          [/\bhas [a-z]{1,3} [a-z]{1,3} taken\b/i, '"has X X taken" OCR artifact'],
        ];
        for (const [pat, label] of strayPatterns) {
          const m = p.match(pat);
          if (m) {
            const idx = p.search(pat);
            flag(q.id, 'passage', label, p.slice(Math.max(0, idx - 20), idx + 50));
            break;
          }
        }
      }

      // ── Question text checks ──────────────────────────────────────────
      if (txt) {
        const textPatterns = [
          [/\bina\s+[a-z]/i,               'ina merge in text'],
          [/____[a-z]/,                    'blank merged with word in text'],
          [/___[—–-]+_[—–-]+/,            'garbled blank in text'],
          [/[^\x00-\x7F]{3,}/,             'non-ASCII run in text'],
          [/\b[A-Z]\s+[A-Z][a-z]{3,}/,     'stray capital in text'],
          [/\bhas a [a-z]{1,3} taken\b/i,  '"has a XX taken" in text'],
        ];
        for (const [pat, label] of textPatterns) {
          const m = txt.match(pat);
          if (m) {
            const idx = txt.search(pat);
            flag(q.id, 'text', label, txt.slice(Math.max(0, idx - 20), idx + 50));
            break;
          }
        }
      }
    }

// Group by type
const byType = {};
for (const i of issues) {
  if (!byType[i.type]) byType[i.type] = [];
  byType[i.type].push(i);
}

console.log('\n=== Deep Scan: ' + issues.length + ' issues ===\n');
for (const [type, list] of Object.entries(byType).sort()) {
  console.log('\n── ' + type + ' (' + list.length + ')');
  for (const i of list)
    console.log('  ' + i.id + ' [' + i.field + ']: ' + JSON.stringify(i.snippet));
}
