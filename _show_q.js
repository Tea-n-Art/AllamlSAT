var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
['bbpt5_RW_26','bbpt9_Math_3'].forEach(function(id) {
  for (var t of Object.values(bank)) {
    for (var qs of Object.values(t.modules)) {
      var q = qs.find(function(x) { return x.id === id; });
      if (q) {
        console.log('\n=== ' + id + ' ===');
        console.log('TEXT:', q.text);
        console.log('PASSAGE:', (q.passage||'').slice(0,600));
        console.log('CHOICES:', JSON.stringify(q.choices,null,2));
        console.log('ANSWER:', q.answer);
        console.log('EXPLANATION:', q.explanation||'none');
      }
    }
  }
});
