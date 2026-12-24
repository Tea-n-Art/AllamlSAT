// _dump_all_rw.js — dump every RW passage+question for manual review
const qb = require('./question_bank.json');
const out = [];
for (const [tid, t] of Object.entries(qb))
  for (const q of (t.modules.RW || []))
    out.push({ id: q.id, passage: q.passage || '', text: q.text || '', choices: q.choices || {}, answer: q.answer || '', explanation: (q.explanation || '').slice(0, 200) });

// sort by id
out.sort((a,b) => a.id.localeCompare(b.id));
for (const q of out) {
  console.log('\n══════════════════════════════════════════');
  console.log('ID:', q.id);
  console.log('PASSAGE:', q.passage);
  console.log('QUESTION:', q.text);
  console.log('CHOICES:', JSON.stringify(q.choices));
  console.log('ANSWER:', q.answer);
  console.log('EXPLANATION:', q.explanation);
}
