var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

// Collect all questions with issues
var emptyChoices = [];      // choices = {}
var partialChoices = [];    // 1-3 choices, non-SPR
var answerMismatch = [];    // answer set but not in choices

Object.values(bank).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      if (q.spr) return;
      var keys = Object.keys(q.choices || {});
      if (keys.length === 0) {
        emptyChoices.push(q.id);
      } else if (keys.length < 4) {
        partialChoices.push({ id: q.id, n: keys.length, answer: q.answer });
      }
      if (q.answer && !(q.choices || {})[q.answer]) {
        answerMismatch.push({ id: q.id, answer: q.answer, n: keys.length });
      }
    });
  });
});

console.log('Empty choices ({}): ' + emptyChoices.length);
emptyChoices.forEach(function(id) { console.log('  ' + id); });

console.log('\nPartial choices (1-3), non-SPR: ' + partialChoices.length);
// Group by count
var by3 = partialChoices.filter(function(x){return x.n===3;});
var by2 = partialChoices.filter(function(x){return x.n===2;});
var by1 = partialChoices.filter(function(x){return x.n===1;});
console.log('  3 choices: ' + by3.length);
console.log('  2 choices: ' + by2.length);
console.log('  1 choice:  ' + by1.length);

console.log('\nAnswer set but not in choices: ' + answerMismatch.length);
answerMismatch.forEach(function(x) { console.log('  ' + x.id + ' answer=' + x.answer + ' choices=' + x.n); });
