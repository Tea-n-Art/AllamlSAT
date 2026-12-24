var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

var GARBAGE = /^(nee\s*eee|eee\s*es|eee+|ees\s|SSS+|PTT+|TTT+|PT\s+TTT|SS\s+SS)$/i;
var GARBAGE_PARTIAL = /(nee eee|eee es|\beee\b.*\beee\b|SSS SSS|PT TTT)/i;

var issues = {
  garbageChoices: [],
  nullAnswer: [],
  answerNotInChoices: [],
  fewerThan4Choices: [],
  garbageInText: [],
  garbageInPassage: []
};

Object.values(bank).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      var choiceKeys = Object.keys(q.choices || {});

      // Garbage choices
      choiceKeys.forEach(function(letter) {
        var txt = (q.choices[letter] || '').trim();
        if (GARBAGE.test(txt) || GARBAGE_PARTIAL.test(txt)) {
          issues.garbageChoices.push({ id: q.id, letter: letter, text: txt });
        }
      });

      // Null answer (non-SPR questions with choices)
      if (!q.spr && choiceKeys.length >= 4 && !q.answer) {
        issues.nullAnswer.push({ id: q.id, choices: choiceKeys.length });
      }

      // Answer letter not in choices
      if (q.answer && !q.choices[q.answer]) {
        issues.answerNotInChoices.push({ id: q.id, answer: q.answer, choiceKeys: choiceKeys });
      }

      // Fewer than 4 choices (non-SPR)
      if (!q.spr && choiceKeys.length > 0 && choiceKeys.length < 4) {
        issues.fewerThan4Choices.push({ id: q.id, count: choiceKeys.length, choices: q.choices });
      }

      // Garbage in question text
      if (GARBAGE_PARTIAL.test(q.text || '')) {
        issues.garbageInText.push({ id: q.id, text: (q.text || '').slice(0, 80) });
      }

      // Garbage in passage
      if (GARBAGE_PARTIAL.test(q.passage || '')) {
        issues.garbageInPassage.push({ id: q.id, passage: (q.passage || '').slice(0, 80) });
      }
    });
  });
});

var out = '';
out += '=== GARBAGE CHOICES (' + issues.garbageChoices.length + ') ===\n';
issues.garbageChoices.forEach(function(x) { out += x.id + ' [' + x.letter + ']: ' + JSON.stringify(x.text) + '\n'; });

out += '\n=== NULL ANSWER with 4+ choices (' + issues.nullAnswer.length + ') ===\n';
issues.nullAnswer.forEach(function(x) { out += x.id + ' (' + x.choices + ' choices)\n'; });

out += '\n=== ANSWER NOT IN CHOICES (' + issues.answerNotInChoices.length + ') ===\n';
issues.answerNotInChoices.forEach(function(x) { out += x.id + ' answer=' + x.answer + ' choices=' + x.choiceKeys.join(',') + '\n'; });

out += '\n=== FEWER THAN 4 CHOICES non-SPR (' + issues.fewerThan4Choices.length + ') ===\n';
issues.fewerThan4Choices.forEach(function(x) { out += x.id + ' (' + x.count + '): ' + JSON.stringify(x.choices) + '\n'; });

out += '\n=== GARBAGE IN TEXT (' + issues.garbageInText.length + ') ===\n';
issues.garbageInText.forEach(function(x) { out += x.id + ': ' + x.text + '\n'; });

out += '\n=== GARBAGE IN PASSAGE (' + issues.garbageInPassage.length + ') ===\n';
issues.garbageInPassage.forEach(function(x) { out += x.id + ': ' + x.passage + '\n'; });

fs.writeFileSync('_full_audit.txt', out);
console.log(out);
