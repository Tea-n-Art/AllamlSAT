const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

// Add graph data to Gemini prompt after tableData block
const oldNote = "      } else if (/table (above|below|shows)|the table/i.test(context.questionText || '')) {\n        parts.push('\\nNOTE: This question references a table that was not extractable from the PDF. Please explain the method for solving this type of problem step by step.');\n      }";

const newNote = "      } else if (/table (above|below|shows)|the table/i.test(context.questionText || '')) {\n        parts.push('\\nNOTE: This question references a table that was not extractable from the PDF. Please explain the method for solving this type of problem step by step.');\n      }\n      // Include graph data if available\n      if (context.graph) {\n        const g = context.graph;\n        if (g.type === 'chartjs' && g.labels && g.datasets && g.datasets[0]) {\n          const rows = g.labels.map((l, i) => l + ': ' + g.datasets[0].data[i] + (g.yLabel ? ' ' + g.yLabel.replace(/[()]/g,'') : '')).join(', ');\n          parts.push('\\nGRAPH DATA (' + (g.chartType||'chart') + ') — ' + (g.xLabel||'x') + ' vs ' + (g.yLabel||'y') + ':\\n' + rows);\n        } else if (g.type === 'desmos') {\n          parts.push('\\nGRAPH: Equations plotted: ' + (g.expressions||[]).join(', '));\n        }\n      }";

if (!s.includes(oldNote)) { console.log('marker not found'); process.exit(1); }
s = s.replace(oldNote, newNote);
fs.writeFileSync('server.js', s);
console.log('server.js done');
