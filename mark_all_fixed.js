const fs = require('fs');
const qb = require('./question_bank.json');
const SPLIT = /split.*OCR|OCR.*split|Choice.*fragment|fragment.*Choice|truncated.*OCR|split across|garbled.*choice/i;
let marked = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods)
      if (q.explanation && SPLIT.test(q.explanation) && !q.choicesFixed) {
        q.choicesFixed = true;
        marked++;
        console.log('Marked:', q.id);
      }
fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Total marked:', marked);
