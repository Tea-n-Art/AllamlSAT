var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

var stats = {
  total: 0, spr: 0, withAnswer: 0, noAnswer: 0,
  withExplanation: 0, noExplanation: 0,
  partialChoices: [], // non-SPR with < 4 choices
  garbageChoices: [], // any garbage text in choices
  sprBadAnswer: [],   // SPR with letter answer (A/B/C/D)
  answerNotInChoices: [], // answer set but letter not in choices dict
};

var GARBAGE = /^(nee\s*eee|eee\s*es|eee+|SSS+|PTT+|TTT+)$/i;

Object.values(bank).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      stats.total++;
      if (q.spr) stats.spr++;
      if (q.answer) stats.withAnswer++; else stats.noAnswer++;
      if (q.explanation) stats.withExplanation++; else stats.noExplanation++;

      var keys = Object.keys(q.choices || {});

      // Non-SPR with < 4 choices
      if (!q.spr && keys.length > 0 && keys.length < 4)
        stats.partialChoices.push(q.id + ' (' + keys.length + ')');

      // Garbage in choices
      keys.forEach(function(k) {
        if (GARBAGE.test((q.choices[k]||'').trim()))
          stats.garbageChoices.push(q.id + '[' + k + ']: ' + q.choices[k]);
      });

      // SPR with letter answer
      if (q.spr && q.answer && /^[A-D]$/.test(q.answer))
        stats.sprBadAnswer.push(q.id + ' ans=' + q.answer);

      // Answer not in choices
      if (q.answer && keys.length > 0 && !q.choices[q.answer])
        stats.answerNotInChoices.push(q.id + ' ans=' + q.answer);
    });
  });
});

console.log('=== QUESTION BANK STATUS ===');
console.log('Total questions:      ' + stats.total);
console.log('SPR (no choices):     ' + stats.spr);
console.log('With answer:          ' + stats.withAnswer + ' (' + Math.round(stats.withAnswer/stats.total*100) + '%)');
console.log('No answer:            ' + stats.noAnswer);
console.log('With explanation:     ' + stats.withExplanation + ' (' + Math.round(stats.withExplanation/stats.total*100) + '%)');
console.log('No explanation:       ' + stats.noExplanation);
console.log('');
console.log('=== ISSUES ===');
console.log('Garbage choices:      ' + stats.garbageChoices.length);
stats.garbageChoices.forEach(function(x) { console.log('  ' + x); });
console.log('SPR with letter ans:  ' + stats.sprBadAnswer.length);
stats.sprBadAnswer.forEach(function(x) { console.log('  ' + x); });
console.log('Answer not in choices:' + stats.answerNotInChoices.length);
stats.answerNotInChoices.forEach(function(x) { console.log('  ' + x); });
console.log('Partial choices (<4): ' + stats.partialChoices.length);
stats.partialChoices.forEach(function(x) { console.log('  ' + x); });
