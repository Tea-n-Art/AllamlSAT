// Check all RW questions with graphs — show their passage content
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

for (const t of Object.values(qb))
  for (const [sec, mods] of Object.entries(t.modules))
    for (const q of mods) {
      if (sec !== 'RW' || !q.graph) continue;
      console.log(`\n=== ${q.id} ===`);
      console.log(`graph: ${q.graph.type}/${q.graph.chartType||'desmos'} — "${q.graph.title||''}"`);
      console.log(`passage (first 200): "${(q.passage||'').slice(0,200)}"`);
    }
