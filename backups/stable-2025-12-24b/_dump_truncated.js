// _dump_truncated.js — dump all truncated passages/questions for Gemini completion
const qb = require('./question_bank.json');

const truncated = [];

for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {
      const p = (q.passage || '').trim();
      const txt = (q.text || '').trim();

      // Passage ends without terminal punctuation (mid-sentence)
      const passageTrunc = p.length > 80 && /[a-z]$/.test(p) && !/[.!?;:,'")\]—–]$/.test(p);
      // Question text ends without terminal punctuation
      const textTrunc = txt.length > 40 && /[a-z]$/.test(txt) && !/[.!?;:,'")\]—–?]$/.test(txt);

      if (passageTrunc || textTrunc)
        truncated.push({ id: q.id, section: s, passage: p, text: txt, choices: q.choices, answer: q.answer, explanation: q.explanation || '' });
    }

console.log('Truncated items found:', truncated.length);

// Write a Gemini prompt document
let doc = `# SAT Question Bank — Truncated Passage/Text Completion Request

For each question below, please complete the truncated passage or question text.
The text ends mid-sentence due to OCR column-width cutoff.
Use your knowledge of the College Board Digital SAT Bluebook practice tests to provide the exact original text.
If you don't know the exact text, provide the most plausible completion that makes the passage grammatically complete and logically consistent with the question and answer choices.

Format your response as:
ID: <question_id>
PASSAGE: <complete passage text, or UNCHANGED if passage is fine>
TEXT: <complete question text, or UNCHANGED if text is fine>
---

`;

for (const q of truncated) {
  doc += `## ${q.id}\n`;
  if (q.passage && /[a-z]$/.test(q.passage.trim()) && !/[.!?;:,'")\]—–]$/.test(q.passage.trim())) {
    doc += `**PASSAGE (truncated — ends mid-sentence):**\n${q.passage}\n\n`;
  }
  if (/[a-z]$/.test(q.text.trim()) && !/[.!?;:,'")\]—–?]$/.test(q.text.trim())) {
    doc += `**QUESTION TEXT (truncated):**\n${q.text}\n\n`;
  }
  doc += `**Answer choices:**\n`;
  if (q.choices && Object.keys(q.choices).length > 0) {
    for (const [k, v] of Object.entries(q.choices)) doc += `  ${k}: ${v}\n`;
  } else {
    doc += `  (SPR — no choices)\n`;
  }
  doc += `**Correct answer:** ${q.answer || 'unknown'}\n`;
  if (q.explanation) doc += `**Explanation (first 300 chars):** ${q.explanation.slice(0, 300)}\n`;
  doc += `\n---\n\n`;
}

require('fs').writeFileSync('_truncated_gemini_request.md', doc);
console.log('Written to _truncated_gemini_request.md');
console.log('\nIDs:');
truncated.forEach(q => console.log(' ', q.id, q.section));
