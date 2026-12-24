var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
var samples = [];
Object.values(bank).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      var keys = Object.keys(q.choices || {});
      if (!q.spr && keys.length > 0 && keys.length < 4 && samples.length < 10) {
        samples.push({ id: q.id, n: keys.length, text: q.text.slice(0,80), choices: q.choices, answer: q.answer });
      }
    });
  });
});
samples.forEach(function(s) {
  console.log('=== ' + s.id + ' (' + s.n + ' choices) ===');
  console.log('text:', s.text);
  console.log('choices:', JSON.stringify(s.choices, null, 2));
  console.log('answer:', s.answer);
  console.log();
});
