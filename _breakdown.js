var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

var reasons = {
  spr_no_answer: [],      // SPR, no answer key available
  spr_has_answer: [],     // SPR, has numeric answer
  mc_partial: [],         // MCQ, still has < 4 choices (shouldn't exist)
  mc_no_answer: [],       // MCQ with 4 choices but no answer key
};

Object.values(bank).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      if (q.answer) return; // has answer, skip
      var keys = Object.keys(q.choices || {});
      if (q.spr) {
        reasons.spr_no_answer.push(q.id);
      } else if (keys.length < 4) {
        reasons.mc_partial.push(q.id + ' (' + keys.length + ' choices)');
      } else {
        reasons.mc_no_answer.push(q.id);
      }
    });
  });
});

console.log('=== BREAKDOWN OF 107 NO-ANSWER QUESTIONS ===\n');
console.log('SPR (student-produced response) with no answer key: ' + reasons.spr_no_answer.length);
console.log('  -> These are free-response math questions. Answer key PDFs for tests 1-3 are missing.');
console.log('  -> Students type their own answer, no A-D to show.\n');

console.log('MCQ with 4 choices but no answer key: ' + reasons.mc_no_answer.length);
if (reasons.mc_no_answer.length) reasons.mc_no_answer.forEach(function(x) { console.log('  ' + x); });

console.log('\nMCQ still partial choices (< 4): ' + reasons.mc_partial.length);
if (reasons.mc_partial.length) reasons.mc_partial.forEach(function(x) { console.log('  ' + x); });

// Which tests are missing answer keys?
console.log('\n=== ANSWER KEY COVERAGE BY TEST ===');
Object.entries(bank).forEach(function(e) {
  var testId = e[0], t = e[1];
  var total = 0, withAns = 0;
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) { total++; if (q.answer) withAns++; });
  });
  var pct = Math.round(withAns/total*100);
  var flag = pct < 90 ? ' ⚠' : ' ✓';
  console.log('  ' + testId + ': ' + withAns + '/' + total + ' (' + pct + '%)' + flag);
});
