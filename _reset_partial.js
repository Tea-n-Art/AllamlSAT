var fs = require('fs');
var b = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
var reset = 0;
Object.values(b).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      var k = Object.keys(q.choices || {});
      if (!q.spr && k.length > 0 && k.length < 4 && q.choicesFixed) {
        q.choicesFixed = false;
        reset++;
        console.log('Reset:', q.id, '(' + k.length + ' choices)');
      }
    });
  });
});
fs.writeFileSync('question_bank.json', JSON.stringify(b, null, 2));
console.log('Total reset:', reset);
