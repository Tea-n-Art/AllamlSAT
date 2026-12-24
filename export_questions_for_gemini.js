// export_questions_for_gemini.js
// Exports all questions with answers to a markdown file for Gemini processing
const fs = require('fs');
const qb = require('./question_bank.json');

const lines = [];
lines.push('# AllaML SAT Practice — All Questions');
lines.push('');
lines.push('This file contains all SAT practice questions. For each question, provide a complete explanation in the response format specified.');
lines.push('');

let count = 0;
for (const [testId, t] of Object.entries(qb)) {
  for (const [section, mods] of Object.entries(t.modules)) {
    const sectionLabel = section === 'RW' ? 'Reading & Writing' : 'Math';
    const testNum = testId.replace('bbpt', '');
    for (const q of mods) {
      if (!q.answer) continue; // skip questions without answer keys
      count++;
      lines.push('---');
      lines.push('');
      lines.push('## Q' + count + ' | ID: ' + q.id + ' | Test ' + testNum + ' ' + sectionLabel + ' Q' + q.num);
      lines.push('');
      if (q.passage && q.passage.length > 10) {
        lines.push('**PASSAGE:**');
        lines.push('');
        lines.push(q.passage.trim());
        lines.push('');
      }
      lines.push('**QUESTION:**');
      lines.push('');
      lines.push(q.text.trim());
      lines.push('');
      if (q.choices && Object.keys(q.choices).length > 0) {
        lines.push('**CHOICES:**');
        lines.push('');
        for (const [k, v] of Object.entries(q.choices)) {
          lines.push('- ' + k + ') ' + v);
        }
        lines.push('');
      }
      lines.push('**CORRECT ANSWER: ' + q.answer + '**');
      lines.push('');
    }
  }
}

const md = lines.join('\n');
fs.writeFileSync('gemini_questions.md', md);
console.log('Exported', count, 'questions to gemini_questions.md');
console.log('File size:', (md.length / 1024).toFixed(1), 'KB');
