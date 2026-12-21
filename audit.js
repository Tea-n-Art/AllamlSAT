const fs = require('fs');
const b = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let total = 0, hasAnswer = 0, noAnswer = 0, invalid = 0;
Object.values(b).forEach(t => Object.values(t.modules).forEach(qs => qs.forEach(q => {
  total++;
  if (q.spr) return; // SPR questions don't need answers
  if (Object.keys(q.choices).length < 2) return; // skip questions with no choices
  if (q.answer && q.choices[q.answer]) hasAnswer++;
  else if (q.answer && !q.choices[q.answer]) { invalid++; console.log('INVALID:', q.id, 'answer:', q.answer, 'choices:', Object.keys(q.choices).join(',')); }
  else noAnswer++;
})));
console.log('Total:', total, '| Valid answers:', hasAnswer, '| No answer:', noAnswer, '| INVALID:', invalid);
if (invalid === 0 && noAnswer === 0) console.log('\nALL QUESTIONS HAVE VALID ANSWERS ✓');
