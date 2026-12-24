const qb = require('./question_bank.json');
const patterns = {
  histogram: /histogram/i,
  dotplot: /dot plot/i,
  scatterplot: /scatter/i,
  linegraph: /line graph|line of best fit/i,
  bargraph: /bar graph|bar chart/i,
  table: /\btable\b/i,
  coordinate: /coordinate plane|xy.plane|graph of|graphed/i,
  function: /\bf\(x\)|g\(x\)|h\(x\)/,
  seeGraph: /\[see (histogram|graph|table|chart|dot plot|scatter)/i,
};

const counts = {};
for (const k of Object.keys(patterns)) counts[k] = [];

for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) {
      const text = (q.text || '') + ' ' + (q.passage || '');
      for (const [k, re] of Object.entries(patterns)) {
        if (re.test(text)) counts[k].push(q.id);
      }
    }
  }
}

for (const [k, ids] of Object.entries(counts)) {
  console.log(`${k}: ${ids.length} questions`);
  if (ids.length) console.log('  e.g.:', ids.slice(0,3).join(', '));
}
