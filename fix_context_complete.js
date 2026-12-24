const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Replace the fragmented context building with one complete object
const oldCtx = `  var context = {
    questionText: q.text, passage: q.passage || '', choices: q.choices || {},
    answer: q.answer || null, correct: q.answer || null, chosen: chosen || null,
    domain: q.domain, section: currentSection, testId: currentTest, questionNum: q.num
  };
  lastChatContext = context;
  if (q.tableData) lastChatContext.tableData = q.tableData;`;

const newCtx = `  var context = {
    questionText: q.text, passage: q.passage || '', choices: q.choices || {},
    answer: q.answer || null, correct: q.answer || null, chosen: chosen || null,
    domain: q.domain, section: currentSection, testId: currentTest, questionNum: q.num,
    questionId: q.id, isExplainRequest: true,
    tableData: q.tableData || null,
    graph: q.graph || null
  };
  lastChatContext = context;`;

if (!h.includes(oldCtx)) { console.log('context marker not found'); process.exit(1); }
h = h.replace(oldCtx, newCtx);

// Remove the now-redundant separate lines that were added by earlier patches
h = h.replace("    questionId: q.id, isExplainRequest: true, tableData: q.tableData || null, graph: q.graph || null\n  };\n  lastChatContext = context;\n  if (q.tableData) lastChatContext.tableData = q.tableData;", 
               "    questionId: q.id, isExplainRequest: true, tableData: q.tableData || null, graph: q.graph || null\n  };\n  lastChatContext = context;");

fs.writeFileSync('public/index.html', h);

const { execSync } = require('child_process');
const lines = h.split('\n');
const scriptStarts = [];
lines.forEach((l,i) => { if(l.trim()==='<script>') scriptStarts.push(i); });
const scriptStart = scriptStarts[scriptStarts.length-1];
const scriptEnd = lines.findIndex((l,i) => i > scriptStart && l.trim()==='</script>');
fs.writeFileSync('_check.js', lines.slice(scriptStart+1, scriptEnd).join('\n'));
try { execSync('node --check _check.js', {stdio:'pipe'}); console.log('syntax ok'); }
catch(e) { console.log('SYNTAX ERROR:', e.stderr.toString().slice(0,200)); }

// Verify all fields present
const idx = h.indexOf('var context = {');
const ctxBlock = h.slice(idx, idx+400);
['questionId','isExplainRequest','tableData','graph','passage','choices','domain','section'].forEach(f => {
  console.log(f + ':', ctxBlock.includes(f) ? '✓' : '✗ MISSING');
});
console.log('done');
