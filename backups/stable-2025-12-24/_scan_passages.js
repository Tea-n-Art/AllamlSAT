// _scan_passages.js — deep scan of all passages for OCR artifacts
const qb = require('./question_bank.json');
const issues = [];

for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const p = q.passage || '';
      const txt = q.text || '';
      if (!p && !txt) continue;

      const passChecks = [
        [/a\]\s/, 'garbage a]'],
        [/=\s+that\b/, 'OCR = artifact'],
        [/\bme\s+agricultural/, 'OCR split "me agricultural"'],
        [/^EF\s/, 'garbage EF prefix'],
        [/\bists\s+F\s+[A-Z]/, 'OCR garbage "ists F"'],
        [/\bn\s+significantly/, 'OCR split "n significantly"'],
        [/Abd.a8tart/, 'OCR digit in name Abd\'a8tart'],
        [/Mufi/, 'OCR fi ligature (Munoz)'],
        [/\bIna\s+[a-z]/, 'missing space "Ina "'],
        [/\bInnear/, 'missing space "Innear"'],
        [/\(hich\b/, 'OCR W->( in text'],
        [/\(@\)/, 'OCR choice bleed (@)'],
        [/\(A\)\s+\(B\)/, 'choice bleed in passage'],
        [/Which choice/, 'question text in passage'],
        [/Mark for Review/i, 'UI text in passage'],
        [/[^\x00-\x7F]{4,}/, 'non-ASCII run (mojibake)'],
        [/\b[A-Z]\s+[A-Z][a-z]{3,}/, 'stray capital letter'],
        [/\best\b(?=\s*$)/, 'truncated word "est"'],
        [/rat\s+seen/, 'truncated "rat" (rates)'],
        [/\bforce\s+n\s+/, 'truncated "force n" (force is)'],
        [/\bperiod\s+of\s+TRAPPIST-1e\s+is\s*$/, 'truncated after "is"'],
        [/only\s+around\s*$/, 'truncated after "around"'],
        [/concluded\s+that\s*$/, 'truncated "concluded that"'],
        [/suggests\s+that\s*$/, 'truncated "suggests that"'],
        [/find\s+that\s*$/, 'truncated "find that"'],
        [/reason\s+that\s*$/, 'truncated "reason that"'],
        [/conclude\s+that\s*$/, 'truncated "conclude that"'],
        [/note\s+that\s*$/, 'truncated "note that"'],
        [/evident\s+when\s+he\s*$/, 'truncated "evident when he"'],
        [/decision\s+to\s*$/, 'truncated "decision to"'],
        [/writing\s*$/, 'truncated after "writing"'],
        [/\brea\s*$/, 'truncated word "rea"'],
        [/\best\s*$/, 'truncated word "est"'],
        [/\bsec\s*$/, 'truncated word "sec"'],
        [/\brat\s*$/, 'truncated word "rat"'],
      ];

      for (const [pat, label] of passChecks) {
        const m = p.match(pat);
        if (m) {
          const idx = p.search(pat);
          issues.push({ id: q.id, field: 'passage', label, snippet: p.slice(Math.max(0, idx - 20), idx + 60) });
          break;
        }
      }

      // Check question text for OCR artifacts
      const textChecks = [
        [/\(hich\b/, 'OCR W->( in question text'],
        [/\(@\)/, 'OCR choice bleed in question'],
        [/\bAc\s*$/, 'truncated word in question'],
      ];
      for (const [pat, label] of textChecks) {
        const m = txt.match(pat);
        if (m) {
          const idx = txt.search(pat);
          issues.push({ id: q.id, field: 'text', label, snippet: txt.slice(Math.max(0, idx - 20), idx + 60) });
          break;
        }
      }
    }

console.log('\n=== Passage/Text OCR Artifact Scan: ' + issues.length + ' issues ===\n');
for (const i of issues)
  console.log(i.id + ' [' + i.field + '] ' + i.label + '\n  >>> ' + JSON.stringify(i.snippet) + '\n');
