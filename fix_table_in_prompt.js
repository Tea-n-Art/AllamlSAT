const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

// 1. Add tableData to /questions route
s = s.replace(
  'const questions = t.modules[section].map(q => ({ id: q.id, num: q.num, text: q.text, passage: q.passage || \'\', choices: q.choices, answer: q.answer, domain: q.domain, spr: q.spr || false, graph: q.graph || null, explanation: q.explanation || null }));',
  'const questions = t.modules[section].map(q => ({ id: q.id, num: q.num, text: q.text, passage: q.passage || \'\', choices: q.choices, answer: q.answer, domain: q.domain, spr: q.spr || false, graph: q.graph || null, explanation: q.explanation || null, tableData: q.tableData || null }));'
);

// 2. Add tableData to simulation route
s = s.replace(
  '    spr: q.spr || false,\n    graph: q.graph || null',
  '    spr: q.spr || false,\n    graph: q.graph || null,\n    tableData: q.tableData || null'
);

// 3. Include tableData in Gemini prompt
s = s.replace(
  "      if (context.correct) parts.push('Correct answer: ' + context.correct);",
  "      if (context.correct) parts.push('Correct answer: ' + context.correct);\n      if (context.tableData && !context.tableData.includes('[Table data not available')) {\n        parts.push('\\nTABLE DATA:\\n' + context.tableData);\n      } else if (context.tableData && context.tableData.includes('[Table data not available')) {\n        parts.push('\\nNOTE: This question references a table from the original PDF that could not be extracted. Please explain the method for solving this type of problem step by step.');\n      } else if (/table (above|below|shows)|the table/i.test(context.questionText || '')) {\n        parts.push('\\nNOTE: This question references a table that was not extractable from the PDF. Please explain the method for solving this type of problem step by step.');\n      }"
);

fs.writeFileSync('server.js', s);
console.log('done');
