// Fix the remaining stubborn prefixes
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const manual = {
  'bbpt2_RW_10': q => { q.passage = q.passage.replace(/^bs\s+/, ''); },
  'bbpt5_RW_21': q => { q.passage = q.passage.replace(/^re\s+/, ''); },
  'bbpt9_RW_27': q => { q.passage = 'While ' + q.passage; }, // restore dropped 'W' → 'While'
};

for (const [id, fn] of Object.entries(manual)) {
  const q = findQ(id);
  if (!q) continue;
  const before = q.passage.slice(0, 60);
  fn(q);
  console.log(`✓ ${id}: "${before}" → "${q.passage.slice(0,60)}"`);
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
