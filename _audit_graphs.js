// Audit: find questions that reference a graph/chart/figure but have no graph data
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const GRAPH_KEYWORDS = /bar graph|bar chart|line graph|scatter plot|histogram|pie chart|figure|the graph|the chart|according to the graph|according to the chart|shown in the graph|shown in the chart|data in the graph|data in the chart|the figure|shown above|shown below|in the figure/i;

const missing = [], hasGraph = [];

for (const t of Object.values(qb)) {
  for (const [section, mods] of Object.entries(t.modules)) {
    for (const q of mods) {
      const combined = (q.text || '') + ' ' + (q.passage || '');
      if (GRAPH_KEYWORDS.test(combined)) {
        const entry = { id: q.id, section, hasGraph: !!q.graph, text: q.text.slice(0, 120) };
        if (q.graph) hasGraph.push(entry);
        else missing.push(entry);
      }
    }
  }
}

console.log(`\n=== Questions referencing graphs/charts ===`);
console.log(`  With graph data:    ${hasGraph.length}`);
console.log(`  MISSING graph data: ${missing.length}\n`);

if (missing.length) {
  console.log('--- MISSING graph data ---');
  for (const q of missing) {
    console.log(`  ${q.id} [${q.section}]`);
    console.log(`    "${q.text}"`);
  }
}
