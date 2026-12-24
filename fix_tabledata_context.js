const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Add tableData to the context object in askHint
h = h.replace(
  "    questionText: q.text, passage: q.passage || '', choices: q.choices || {},\n    answer: q.answer || null, correct: q.answer || null, chosen: chosen || null,\n    domain: q.domain, section: currentSection, testId: currentTest, questionNum: q.num,\n    questionId: q.id, isExplainRequest: true",
  "    questionText: q.text, passage: q.passage || '', choices: q.choices || {},\n    answer: q.answer || null, correct: q.answer || null, chosen: chosen || null,\n    domain: q.domain, section: currentSection, testId: currentTest, questionNum: q.num,\n    questionId: q.id, isExplainRequest: true, tableData: q.tableData || null"
);

// Also add tableData to lastChatContext for follow-up messages
h = h.replace(
  "  lastChatContext = context;",
  "  lastChatContext = context;\n  if (q.tableData) lastChatContext.tableData = q.tableData;"
);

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
console.log('done');
