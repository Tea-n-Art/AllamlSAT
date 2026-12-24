// Deep audit: show full context for RW questions missing graph data
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const RW_GRAPH_Q = /which choice.*(data from the graph|data in the graph|data from the chart|uses data)/i;
const MATH_FIGURE = /in the figure shown|figure not drawn to scale|the figure shown/i;

const rwMissing = [], mathFigure = [];

for (const t of Object.values(qb)) {
  for (const [section, mods] of Object.entries(t.modules)) {
    for (const q of mods) {
      if (q.graph) continue;
      const text = q.text || '';
      const passage = q.passage || '';
      if (section === 'RW' && RW_GRAPH_Q.test(text)) {
        rwMissing.push(q);
      } else if (section === 'Math' && MATH_FIGURE.test(text)) {
        mathFigure.push(q);
      }
    }
  }
}

console.log(`\n=== RW questions needing bar/line graph data: ${rwMissing.length} ===\n`);
for (const q of rwMissing) {
  console.log(`--- ${q.id} ---`);
  console.log(`Q: ${q.text}`);
  console.log(`PASSAGE (last 600 chars): ...${(q.passage||'').slice(-600)}`);
  console.log(`CHOICES: ${JSON.stringify(q.choices)}`);
  console.log(`ANSWER: ${q.answer}`);
  console.log();
}

console.log(`\n=== Math figure questions (geometry diagrams): ${mathFigure.length} ===`);
for (const q of mathFigure) {
  console.log(`  ${q.id}: ${q.text.slice(0,100)}`);
}
