const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

const oldPrompt = "      if (context.correct) parts.push('Correct answer: ' + context.correct);\n    }\n    parts.push('\\nMy question: ' + message);";

const newPrompt = "      if (context.correct) parts.push('Correct answer: ' + context.correct);\n      // Warn Gemini if question references a missing visual\n      const qText = context.questionText || '';\n      if (/table (above|below|shows)|the table|graph (above|below|shows)|the graph|figure (above|below)|histogram|dot plot|scatter/i.test(qText) && !/\\[See |\\[Graph|\\[Table/i.test(qText)) {\n        parts.push('\\nNOTE: This question references a table, graph, or figure that was not extractable from the original PDF. The visual data is missing. Please let the student know you cannot see the exact data, explain the method for solving this type of problem, and ask them to provide the specific numbers from their test if they need an exact answer.');\n      }\n    }\n    parts.push('\\nMy question: ' + message);";

if (!s.includes(oldPrompt)) { console.log('marker not found'); process.exit(1); }
s = s.replace(oldPrompt, newPrompt);
fs.writeFileSync('server.js', s);
console.log('done');
