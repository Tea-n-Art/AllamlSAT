// Show all 23 remaining no-answer SPR questions in full detail
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const missing = [];
for (const [testId, t] of Object.values(qb).map((v,i)=>[Object.keys(qb)[i],v])) {
  for (const [sec, mods] of Object.entries(t.modules)) {
    for (const q of mods) {
      if (q.spr && !q.answer) missing.push({ id: q.id, sec, text: q.text, passage: q.passage, tableData: q.tableData, explanation: q.explanation });
    }
  }
}

console.log(`\n${missing.length} SPR questions without answers:\n`);
for (const q of missing) {
  console.log(`=== ${q.id} ===`);
  console.log(`text: ${q.text}`);
  if (q.tableData) console.log(`table: ${q.tableData}`);
  console.log(`explanation: ${(q.explanation||'').slice(0,400)}`);
  console.log();
}
