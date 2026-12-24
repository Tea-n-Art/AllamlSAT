var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

// Collect all SPR questions with letter answers
var sprBad = [];
Object.values(bank).forEach(function(t) {
  Object.values(t.modules).forEach(function(qs) {
    qs.forEach(function(q) {
      if (q.spr && q.answer && /^[A-D]$/.test(q.answer)) {
        sprBad.push({ id: q.id, answer: q.answer, text: q.text.slice(0, 120) });
      }
    });
  });
});

// For each, look up the answer key OCR file
var answerFiles = {};
fs.readdirSync('ocr_text').forEach(function(f) {
  if (f.match(/answers-digital/)) {
    var m = f.match(/test-(\d+)-answers/);
    if (m) answerFiles[m[1]] = fs.readFileSync('ocr_text/' + f, 'utf8');
  }
});

sprBad.forEach(function(q) {
  var m = q.id.match(/bbpt(\d+)_Math_(\d+)/);
  if (!m) return;
  var testNum = m[1], qNum = parseInt(m[2]);
  var key = answerFiles[testNum];
  if (!key) { console.log(q.id + ': NO ANSWER FILE'); return; }

  // Find the question in the answer key
  // Search for QUESTION N near MATH section
  var mathIdx = key.indexOf('MATH: MODULE');
  if (mathIdx < 0) mathIdx = 0;
  var chunk = key.slice(mathIdx);

  // Look for "QUESTION N" followed by "correct answer is" or "The correct answer"
  var re = new RegExp('QUESTION ' + qNum + '[\\s\\S]{0,50}?correct answer is ([\\d\\/\\.\\-]+)', 'i');
  var match = chunk.match(re);
  if (match) {
    console.log(q.id + ' [' + q.answer + '] -> ' + match[1] + ' | ' + q.text.slice(0, 80));
  } else {
    // Try broader search
    var re2 = new RegExp('QUESTION ' + qNum + '[\\s\\S]{0,200}', 'i');
    var m2 = chunk.match(re2);
    console.log(q.id + ' [' + q.answer + '] MANUAL: ' + (m2 ? m2[0].replace(/\n/g,' ').slice(0,120) : 'not found') + ' | ' + q.text.slice(0,60));
  }
});
