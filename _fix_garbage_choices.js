var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

// Known garbage patterns in choices
var GARBAGE = /^(nee eee|eee es|eee|ees|SSS|PTT|TTT)$/i;

var fixed = 0;
Object.values(bank).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      var hasGarbage = false;
      Object.keys(q.choices || {}).forEach(function(letter) {
        if (GARBAGE.test((q.choices[letter] || '').trim())) {
          console.log('GARBAGE choice:', q.id, letter, JSON.stringify(q.choices[letter]));
          hasGarbage = true;
        }
      });
      if (hasGarbage) {
        // Null the answer if it points to a garbage choice or any choice when choices are incomplete
        q.answer = null;
        // Reset choicesFixed so fix_split_choices.js will reprocess
        q.choicesFixed = false;
        fixed++;
      }
    });
  });
});

fs.writeFileSync('question_bank.json', JSON.stringify(bank, null, 2));
console.log('Fixed', fixed, 'questions');
