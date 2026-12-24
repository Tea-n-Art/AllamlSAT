// _fix_audit2.js
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {

      // bbpt7_RW_11: passage has question text appended — strip it
      if (q.id === 'bbpt7_RW_11') {
        // Remove everything from "Which choice best" onward
        const idx = q.passage.indexOf('Which choice best');
        if (idx >= 0) {
          q.passage = q.passage.slice(0, idx).trimEnd();
          console.log('FIXED bbpt7_RW_11: removed question text from passage');
        }
        // The question text was also truncated — fix it
        if (!q.text.includes('Which choice')) {
          q.text = 'Which choice best describes data from the graph that support the student\'s assertion?';
          console.log('FIXED bbpt7_RW_11: restored question text');
        }
      }

      // bbpt1_RW_10: passage contains choice A text — trim back to the blank
      if (q.id === 'bbpt1_RW_10') {
        // The passage should end at the blank, not include the answer
        const cutAt = q.passage.indexOf('the data show a substantial decrease');
        if (cutAt >= 0) {
          q.passage = q.passage.slice(0, cutAt).trimEnd() + ' ____.'
          console.log('FIXED bbpt1_RW_10: trimmed answer text from passage, added blank');
        }
      }
    }

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Saved.');
