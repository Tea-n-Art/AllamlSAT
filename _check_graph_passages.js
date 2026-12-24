const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const ids = ['bbpt1_RW_10','bbpt5_RW_12','bbpt7_RW_10','bbpt7_RW_11'];
for (const id of ids) {
  const q = findQ(id);
  console.log(`\n${id}:`);
  console.log(`  passage: "${q.passage.slice(0,80)}"`);
  console.log(`  has graph: ${!!q.graph}`);
  if (q.graph) console.log(`  graph type: ${q.graph.type}, chartType: ${q.graph.chartType||'n/a'}`);
  console.log(`  question: ${q.text}`);
}
