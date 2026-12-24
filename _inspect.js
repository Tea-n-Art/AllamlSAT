var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
var targets = ['bbpt5_RW_26', 'bbpt9_Math_3'];
var out = '';
Object.values(bank).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      if (targets.indexOf(q.id) > -1) {
        out += q.id + '\n';
        out += 'text: ' + q.text + '\n';
        out += 'choices: ' + JSON.stringify(q.choices) + '\n';
        out += 'answer: ' + q.answer + '\n---\n';
      }
    });
  });
});
fs.writeFileSync('_audit2.txt', out);
