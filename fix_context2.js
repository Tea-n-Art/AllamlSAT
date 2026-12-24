const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Find the context object start
const ctxStart = h.indexOf('  var context = {\r\n    questionText: q.text');
if (ctxStart === -1) { console.log('not found'); process.exit(1); }

// Find the end of the context block (the closing }; after lastChatContext)
const afterCtx = h.indexOf('  lastChatContext = context;', ctxStart);
const tableDataLine = h.indexOf('  if (q.tableData) lastChatContext.tableData = q.tableData;', afterCtx);
const blockEnd = tableDataLine + '  if (q.tableData) lastChatContext.tableData = q.tableData;'.length;

console.log('Found context block from', ctxStart, 'to', blockEnd);
console.log('Current:', JSON.stringify(h.slice(ctxStart, blockEnd).slice(0,100)));

const newCtx = `  var context = {
    questionText: q.text, passage: q.passage || '', choices: q.choices || {},
    answer: q.answer || null, correct: q.answer || null, chosen: chosen || null,
    domain: q.domain, section: currentSection, testId: currentTest, questionNum: q.num,
    questionId: q.id, isExplainRequest: true,
    tableData: q.tableData || null,
    graph: q.graph || null
  };
  lastChatContext = context;`;

h = h.slice(0, ctxStart) + newCtx + h.slice(blockEnd);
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

// Verify
const newIdx = h.indexOf('var context = {');
const block = h.slice(newIdx, newIdx+350);
['questionId','isExplainRequest','tableData','graph'].forEach(f =>
  console.log(f + ':', block.includes(f) ? '✓' : '✗')
);
console.log('done');
