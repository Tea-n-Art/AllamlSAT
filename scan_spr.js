const fs = require('fs');
const qb = require('./question_bank.json');

const SPR_PATTERNS = [
  /[•e]\s*If you find more than one correct answer[^.]+\.\s*/gi,
  /[•e]\s*You can enter up to \d+ characters[^.]+\.\s*/gi,
  /[•e]\s*If your answer is a fraction[^.]+\.\s*/gi,
  /[•e]\s*If your answer is a decimal[^.]+\.\s*/gi,
  /[•e]\s*If your answer is a mixed number[^.]+\.\s*/gi,
  /[•e]\s*Don['']t enter symbols[^.]+\.\s*/gi,
  /x e You can[^.]+\.\s*/gi,
  /Examples \[[\s\S]*$/i,
  /Answer Preview:[^\n]*/gi,
  /response directions[^\n]*/gi,
  /enter only one answer[^.]+\.\s*/gi,
  /truncating or rounding at the fourth digit[^.]*\.\s*/gi,
  /Note: Figure not drawn to scale\.\s*/gi,
];

const issues = [];
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      const fields = {
        text: q.text || '',
        passage: q.passage || '',
        ...Object.fromEntries(Object.entries(q.choices||{}).map(([k,v])=>['choice_'+k,v||'']))
      };
      for (const [field, val] of Object.entries(fields)) {
        for (const pat of SPR_PATTERNS) {
          if (pat.test(val)) {
            issues.push({ id: q.id, section: Object.values(t.modules).flat().find(x=>x.id===q.id) ? 'found' : '?', field, snippet: val.slice(0,80) });
            break;
          }
        }
      }
    }

console.log('Total issues:', issues.length);
issues.forEach(i => console.log(i.id, '|', i.field, '|', i.snippet));
