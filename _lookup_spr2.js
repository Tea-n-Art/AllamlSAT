var fs = require('fs');

var answerFiles = {};
fs.readdirSync('ocr_text').forEach(function(f) {
  if (f.match(/answers-digital/)) {
    var m = f.match(/test-(\d+)-answers/);
    if (m) answerFiles[m[1]] = fs.readFileSync('ocr_text/' + f, 'utf8');
  }
});

// Questions needing manual lookup
var manual = [
  { id: 'bbpt10_Math_18', test: '10', qNum: 18 },
  { id: 'bbpt11_Math_3',  test: '11', qNum: 3  },
  { id: 'bbpt11_Math_4',  test: '11', qNum: 4  },
  { id: 'bbpt11_Math_8',  test: '11', qNum: 8  },
  { id: 'bbpt4_Math_11',  test: '4',  qNum: 11 },
  { id: 'bbpt4_Math_15',  test: '4',  qNum: 15 },
  { id: 'bbpt4_Math_16',  test: '4',  qNum: 16 },
  { id: 'bbpt5_Math_4',   test: '5',  qNum: 4  },
  { id: 'bbpt5_Math_9',   test: '5',  qNum: 9  },
  { id: 'bbpt5_Math_15',  test: '5',  qNum: 15 },
  { id: 'bbpt5_Math_18',  test: '5',  qNum: 18 },
  { id: 'bbpt6_Math_16',  test: '6',  qNum: 16 },
  { id: 'bbpt7_Math_7',   test: '7',  qNum: 7  },
  { id: 'bbpt7_Math_11',  test: '7',  qNum: 11 },
  { id: 'bbpt8_Math_18',  test: '8',  qNum: 18 },
];

manual.forEach(function(item) {
  var key = answerFiles[item.test];
  if (!key) { console.log(item.id + ': NO FILE'); return; }
  
  // Find MATH MODULE section, then QUESTION N, get 400 chars
  var mathIdx = key.indexOf('MATH: MODULE');
  if (mathIdx < 0) mathIdx = 0;
  var chunk = key.slice(mathIdx);
  
  // Find all occurrences of QUESTION N
  var re = new RegExp('QUESTION ' + item.qNum + '\\b', 'g');
  var match;
  var results = [];
  while ((match = re.exec(chunk)) !== null) {
    results.push(chunk.slice(match.index, match.index + 500).replace(/\r?\n/g, ' ').replace(/\s+/g, ' '));
  }
  
  console.log('\n=== ' + item.id + ' ===');
  results.forEach(function(r, i) { console.log('[' + i + '] ' + r.slice(0, 300)); });
});
