const fs = require('fs');
const b = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

let marked = 0;
Object.values(b).forEach(t => {
  Object.values(t.modules).forEach(qs => {
    qs.forEach(q => {
      if (!q.spr && Object.keys(q.choices).length < 2) {
        q.spr = true;
        q.answer = null;
        marked++;
        console.log('Marked SPR:', q.id);
      }
    });
  });
});

fs.writeFileSync('question_bank.json', JSON.stringify(b, null, 2));
console.log('\nMarked', marked, 'questions as SPR (no choices extractable)');
