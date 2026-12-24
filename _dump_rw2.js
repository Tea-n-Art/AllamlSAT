// _dump_rw2.js — dump bbpt6+ RW passages
const qb = require('./question_bank.json');
const out = [];
for (const [tid, t] of Object.entries(qb))
  for (const q of (t.modules.RW || []))
    if (q.id >= 'bbpt6') out.push(q);
out.sort((a,b) => a.id.localeCompare(b.id));
for (const q of out) {
  console.log('\n══ ' + q.id);
  console.log('P: ' + (q.passage||''));
  console.log('T: ' + (q.text||''));
}
