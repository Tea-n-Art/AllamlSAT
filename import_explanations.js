// import_explanations.js
// Reads gemini_explanations.md and loads explanations + graphs into question_bank.json
// Usage: node import_explanations.js gemini_explanations.md

const fs = require('fs');

const inputFile = process.argv[2] || 'gemini_explanations.md';
if (!fs.existsSync(inputFile)) {
  console.error('File not found:', inputFile);
  console.error('Usage: node import_explanations.js gemini_explanations.md');
  process.exit(1);
}

const raw = fs.readFileSync(inputFile, 'utf8');
const qb = require('./question_bank.json');

// Build lookup map
const lookup = {};
for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) lookup[q.id] = q;
  }
}

function parseGraph(graphStr) {
  if (!graphStr || graphStr.trim().toLowerCase() === 'none') return null;
  const s = graphStr.trim();

  // desmos | expr1 | expr2
  if (s.startsWith('desmos')) {
    const parts = s.split('|').map(p => p.trim()).filter(p => p && p !== 'desmos');
    return { type: 'desmos', expressions: parts };
  }

  // Parse key:value pairs
  const parts = s.split('|').map(p => p.trim());
  const chartType = parts[0].toLowerCase();
  const props = {};
  for (let i = 1; i < parts.length; i++) {
    const m = parts[i].match(/^(\w+):\s*(.+)$/);
    if (m) props[m[1].toLowerCase()] = m[2].trim();
  }

  if (chartType === 'dotplot') {
    // dotplot | Label: 1,2,3,4 | Label2: 5,6,7
    const datasets = [];
    const colors = ['#4f8ef7', '#f59e0b', '#22c55e', '#ef4444'];
    let di = 0;
    for (let i = 1; i < parts.length; i++) {
      const m = parts[i].match(/^([^:]+):\s*([\d,\s]+)$/);
      if (m) {
        datasets.push({
          label: m[1].trim(),
          data: m[2].split(',').map(v => parseFloat(v.trim())).filter(v => !isNaN(v)),
          color: colors[di++]
        });
      }
    }
    return { type: 'chartjs', chartType: 'dotplot', datasets, xLabel: props.xlabel || '' };
  }

  if (chartType === 'scatter') {
    const xs = (props.x || '').split(',').map(Number);
    const ys = (props.y || '').split(',').map(Number);
    const data = xs.map((x, i) => ({ x, y: ys[i] }));
    const datasets = [{ label: 'Data', data, backgroundColor: '#4f8ef7', pointRadius: 5 }];
    if (props.bestfit === 'true' && xs.length > 1) {
      // Simple linear regression
      const n = xs.length;
      const mx = xs.reduce((a,b)=>a+b,0)/n, my = ys.reduce((a,b)=>a+b,0)/n;
      const slope = xs.reduce((s,x,i)=>s+(x-mx)*(ys[i]-my),0) / xs.reduce((s,x)=>s+(x-mx)**2,0);
      const intercept = my - slope * mx;
      const x0 = Math.min(...xs), x1 = Math.max(...xs);
      datasets.push({ label: 'Line of best fit', data: [{x:x0,y:slope*x0+intercept},{x:x1,y:slope*x1+intercept}], type:'line', borderColor:'#ef4444', borderWidth:2, pointRadius:0, fill:false });
    }
    return { type: 'chartjs', chartType: 'scatter', datasets, xLabel: props.xlabel||'', yLabel: props.ylabel||'' };
  }

  // bar or line
  const labels = (props.labels || '').split(',').map(s => s.trim());
  const data = (props.data || '').split(',').map(Number);
  const color = chartType === 'line' ? '#4f8ef7' : '#4f8ef7';
  return {
    type: 'chartjs',
    chartType,
    labels,
    datasets: [{ label: props.title || '', data, backgroundColor: color, borderColor: color, tension: 0.3 }],
    xLabel: props.xlabel || '',
    yLabel: props.ylabel || '',
    title: props.title || ''
  };
}

// Parse blocks
const blocks = raw.split(/\n---+\s*\n/).filter(b => b.trim());
let imported = 0, graphsAdded = 0, notFound = 0, skipped = 0;

for (const block of blocks) {
  const idMatch = block.match(/ID:\s*(bbpt\w+)/i);
  if (!idMatch) { skipped++; continue; }
  const id = idMatch[1].trim();

  const expMatch = block.match(/EXPLANATION:\s*([\s\S]+?)(?=\nGRAPH:|\n---|\s*$)/i);
  const graphMatch = block.match(/GRAPH:\s*(.+?)(?=\n---|\s*$)/i);

  if (!expMatch) { skipped++; continue; }
  const explanation = expMatch[1].trim();
  if (!explanation || explanation.length < 20) { skipped++; continue; }

  if (!lookup[id]) { console.log('NOT FOUND:', id); notFound++; continue; }

  lookup[id].explanation = explanation;
  imported++;

  if (graphMatch) {
    const graph = parseGraph(graphMatch[1]);
    if (graph) { lookup[id].graph = graph; graphsAdded++; }
  }
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Imported:', imported, '| Graphs added:', graphsAdded, '| Not found:', notFound, '| Skipped:', skipped);

// Coverage report
let total = 0, hasExp = 0;
for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) {
      if (q.answer) { total++; if (q.explanation) hasExp++; }
    }
  }
}
console.log('Coverage: ' + hasExp + '/' + total + ' (' + Math.round(hasExp/total*100) + '%)');
if (hasExp === total) {
  console.log('\nAll done! Run: git add question_bank.json && .\\deploy.ps1');
} else {
  console.log('Missing:', total - hasExp, '— reply "continue" in Gemini and re-run with the additional output.');
}
