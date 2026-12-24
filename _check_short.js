var fs = require('fs');
var b = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
var ids = ['bbpt1_RW_21','bbpt10_RW_20','bbpt11_Math_14','bbpt2_Math_2','bbpt8_RW_15'];
Object.values(b).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      if (ids.indexOf(q.id) > -1) {
        console.log('\n=== ' + q.id + ' ===');
        console.log('text:', q.text.slice(0,100));
        console.log('choices:', JSON.stringify(q.choices));
        console.log('answer:', q.answer);
      }
    });
  });
});
