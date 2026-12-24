// _deep_audit.js — Exhaustive per-field audit of every question
// Checks every passage, question text, and choice for any corruption
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const issues = [];
function flag(id, field, category, detail) {
  issues.push({ id, field, category, detail });
}

function each(fn) {
  for (const t of Object.values(qb))
    for (const [sec, mods] of Object.entries(t.modules))
      for (const q of mods) fn(q, sec);
}

// ── Garbage prefix patterns (passage and text) ────────────────────────────
const PREFIX_PATS = [
  [/^(rag\]?\s*[a-z]{0,3}\s*|mal\s*a\]\s*|Al\s*[aA]\]\s*|[a-z]{1,4}\]\s*[a-z]{0,3}\s*)/i, 'garbage prefix (bracket)'],
  [/^(—oOneeeee\s*|oOneeeee\s*)/i, 'garbage prefix (oOneeeee)'],
  [/^(fa\s+(?=While|The|In|A |An )|qq\s+(?=taken|the|a ))/i, 'garbage prefix (fa/qq)'],
  [/^(7\s*¢\s*|dl\s+[a-z]{1,3}\s+(?=[A-Z]))/i, 'garbage prefix (7¢/dl)'],
  [/^(rad\s+[a-z]{0,3}\s*|rag\s+[a-z]{0,3}\s*)/i, 'garbage prefix (rad/rag)'],
  [/^(One\s*\n\s*dl\s+[a-z]+\s*\n)/i, 'garbage prefix (One/dl)'],
  [/^(af\)\s*sg\s*|ad\s+[a-z]{1,3}\s*\n)/i, 'garbage prefix (af/ad)'],
  [/^(ee\s+dl\s*\n|al\s+[a-z]{1,3}\s*\n)/i, 'garbage prefix (ee dl/al)'],
  [/^(——\s*\n\s*ad\s+[a-z]{1,3}\s*\n)/i, 'garbage prefix (——/ad)'],
  [/^(EF\s*\n|——\s*\n)/i, 'garbage prefix (EF/——)'],
  [/^(tie\s*\n|ttle\s*\n|till\s*\n|tile\s*\n)/i, 'garbage prefix (tie/ttle)'],
  [/^(NN\s*\n|bs\s*\n)/i, 'garbage prefix (NN/bs)'],
  [/^(CCA\s+te\s+ae|SSF\s+HP)/i, 'garbage prefix (CCA/SSF)'],
  [/^(jf\s*>\s*Q|B\s+ce\s)/i, 'garbage prefix (jf/B ce)'],
];

// ── Inline garbage patterns ───────────────────────────────────────────────
const INLINE_PATS = [
  [/College Bored/i, 'College Bored watermark'],
  [/--- (LEFT|RIGHT) ---/i, 'OCR column marker'],
  [/--- PAGE \d+ ---/i, 'OCR page marker'],
  [/Mark for Review/i, 'OCR UI element'],
  [/Question \d+ of \d+/i, 'OCR question counter'],
  [/\|\s*(ay|By|ey|Dy|Oy)\s*\|/i, 'OCR choice bleed (ay/By)'],
  [/[@©]\s*[A-D]\s*[).]\s*[^|]{3,}\|\s*(ay|By|ey|Dy)/i, 'OCR choice bleed in text'],
  [/\b(eee+|sss+|rrr+|nnn+)\b/i, 'repeated char garbage'],
  [/([A-Za-z])\1{4,}/, 'repeated char run (5+)'],
  [/\|\|\|/, 'triple pipe'],
  [/9{5,}|8{5,}/, 'repeated digit run'],
  [/[^\x00-\x7F]{5,}/, 'non-ASCII run (mojibake)'],
  [/\bae ee\b|\bss ss\b/i, 'known garbage phrase'],
  [/nee\s*eee|eee\s*es/, 'known garbage phrase'],
  [/\[See (bar graph|graph|chart|figure):\]/i, 'placeholder graph note in passage'],
  [/\[Table data not available/i, 'table placeholder in passage (ok in tableData, not passage)'],
  [/\[Passage (text )?not (captured|available)/i, 'passage placeholder — needs real text'],
  [/\[Question text needs OCR review/i, 'question text placeholder — needs real text'],
  [/\[split\/corrupted\]/i, 'corrupted choice placeholder'],
];

// ── Passage-specific checks ───────────────────────────────────────────────
const PASSAGE_INLINE = [
  [/\(A\)\s*[^|]{5,}\|\s*(ay|By)/i, 'choice bleed in passage'],
  [/Which choice (completes|best|most)/i, 'question text in passage'],
  [/Answer Preview/i, 'OCR answer box in passage'],
  [/Show Keypad/i, 'OCR keypad in passage'],
  [/Student.produced response/i, 'SPR directions in passage'],
];

// ── Run all checks ────────────────────────────────────────────────────────
each((q, sec) => {
  const passage = q.passage || '';
  const text = q.text || '';

  // Passage prefix garbage
  for (const [pat, label] of PREFIX_PATS) {
    if (passage && pat.test(passage.trim())) {
      flag(q.id, 'passage', 'PREFIX_GARBAGE', `${label}: "${passage.trim().slice(0, 60)}"`);
      break;
    }
  }

  // Text prefix garbage
  for (const [pat, label] of PREFIX_PATS) {
    if (text && pat.test(text.trim())) {
      flag(q.id, 'text', 'PREFIX_GARBAGE', `${label}: "${text.trim().slice(0, 60)}"`);
      break;
    }
  }

  // Inline garbage in passage
  for (const [pat, label] of INLINE_PATS) {
    if (passage && pat.test(passage)) {
      const match = (passage.match(pat) || [''])[0];
      flag(q.id, 'passage', 'INLINE_GARBAGE', `${label}: "${match.slice(0, 60)}"`);
      break;
    }
  }

  // Inline garbage in text
  for (const [pat, label] of INLINE_PATS) {
    if (text && pat.test(text)) {
      const match = (text.match(pat) || [''])[0];
      flag(q.id, 'text', 'INLINE_GARBAGE', `${label}: "${match.slice(0, 60)}"`);
      break;
    }
  }

  // Passage-specific checks
  for (const [pat, label] of PASSAGE_INLINE) {
    if (passage && pat.test(passage)) {
      const match = (passage.match(pat) || [''])[0];
      flag(q.id, 'passage', 'PASSAGE_SPECIFIC', `${label}: "${match.slice(0, 60)}"`);
      break;
    }
  }

  // Choices
  if (q.choices) {
    for (const [k, v] of Object.entries(q.choices)) {
      if (!v || v.trim().length === 0) {
        flag(q.id, `choice_${k}`, 'EMPTY_CHOICE', 'Empty choice value');
        continue;
      }
      for (const [pat, label] of INLINE_PATS) {
        if (pat.test(v)) {
          flag(q.id, `choice_${k}`, 'GARBAGE_CHOICE', `${label}: "${(v.match(pat)||[''])[0].slice(0,60)}"`);
          break;
        }
      }
      if (/\[split\/corrupted\]/i.test(v))
        flag(q.id, `choice_${k}`, 'CORRUPTED_CHOICE', 'Choice still has [split/corrupted] placeholder');
    }
  }

  // Short passage for content questions
  if (sec === 'RW') {
    const needsPassage = /according to the (text|passage)|the (text|passage) (states|suggests|implies|indicates|claims|argues)|adapted from|following text|following poem/i.test(text);
    if (needsPassage && passage.trim().length < 80)
      flag(q.id, 'passage', 'PASSAGE_TOO_SHORT', `Needs passage but only ${passage.trim().length} chars: "${passage.trim().slice(0,60)}"`);
  }

  // Duplicate choices
  if (q.choices && !q.spr) {
    const vals = Object.values(q.choices).map(v => (v||'').trim().toLowerCase());
    if (vals.length > 1 && new Set(vals).size < vals.length)
      flag(q.id, 'choices', 'DUPLICATE_CHOICES', 'Two or more choices have identical text');
  }

  // Answer not in choices (non-SPR)
  if (!q.spr && q.answer && q.choices && !q.choices[q.answer])
    flag(q.id, 'answer', 'ANSWER_NOT_IN_CHOICES', `answer=${q.answer} not in [${Object.keys(q.choices).join(',')}]`);

  // SPR with letter answer
  if (q.spr && q.answer && /^[A-D]$/i.test(q.answer))
    flag(q.id, 'answer', 'SPR_LETTER_ANSWER', `SPR has letter answer: ${q.answer}`);

  // Missing explanation
  if (!q.explanation || q.explanation.trim().length < 30)
    flag(q.id, 'explanation', 'NO_EXPLANATION', 'Missing or near-empty explanation');
});

// ── Print results ─────────────────────────────────────────────────────────
const byCategory = {};
for (const iss of issues) {
  if (!byCategory[iss.category]) byCategory[iss.category] = [];
  byCategory[iss.category].push(iss);
}

console.log('\n╔══════════════════════════════════════════════════════╗');
console.log('║       AllaML SAT — Deep Full Audit                  ║');
console.log('╚══════════════════════════════════════════════════════╝\n');

let total = 0;
for (const [cat, list] of Object.entries(byCategory).sort()) {
  console.log(`\n── ${cat} (${list.length}) ${'─'.repeat(Math.max(0, 50 - cat.length - String(list.length).length))}`);
  for (const iss of list) {
    console.log(`  ${iss.id} [${iss.field}]`);
    console.log(`    ${iss.detail}`);
  }
  total += list.length;
}

console.log(`\n${'═'.repeat(56)}`);
console.log(`TOTAL: ${total} issues across ${Object.keys(byCategory).length} categories`);
console.log(`Questions audited: 457`);

fs.writeFileSync('_deep_audit.txt', issues.map(i =>
  `[${i.category}] ${i.id} [${i.field}]: ${i.detail}`
).join('\n'));
console.log('\nWritten to _deep_audit.txt');
