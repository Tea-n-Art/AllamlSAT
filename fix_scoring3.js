const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

const startIdx = h.indexOf('function finishTest() {');
const endIdx = h.indexOf('\nfunction reviewAnswers', startIdx);
if (startIdx === -1 || endIdx === -1) { console.log('not found'); process.exit(1); }

const newFn = `function finishTest() {
  stopTimer();
  reviewMode = true;
  var answered = Object.keys(answers).length;
  var total = currentQuestions.length;
  var omitted = total - answered;

  // Count correct/incorrect (only for questions with known answers)
  var correct = 0, incorrect = 0;
  currentQuestions.forEach(function(q) {
    if (!q.correct) return;
    var chosen = answers[q.id];
    if (!chosen) return;
    if (chosen === q.correct) correct++; else incorrect++;
  });

  // SAT scaled score estimate (200-800)
  // Approximates College Board raw-to-scaled conversion
  function estimateSATScore(c, t) {
    if (t === 0) return null;
    return Math.round((200 + (c / t) * 600) / 10) * 10;
  }

  var mc = document.getElementById('mainContent');
  var scoreHtml = '';
  var hasAnswers = correct > 0 || incorrect > 0;
  if (hasAnswers) {
    var satScore = estimateSATScore(correct, correct + incorrect);
    var pct = Math.round(correct / (correct + incorrect) * 100);
    var col = satScore >= 700 ? '#22c55e' : satScore >= 550 ? '#f59e0b' : '#ef4444';
    scoreHtml =
      '<div class="score-big" style="color:' + col + '">' + satScore + '</div>' +
      '<div class="score-label">Estimated SAT Section Score (200\u2013800)</div>' +
      '<div style="display:flex;gap:24px;justify-content:center;margin-top:12px;font-size:14px">' +
        '<span style="color:var(--green)">\u2713 ' + correct + ' correct</span>' +
        '<span style="color:var(--red)">\u2717 ' + incorrect + ' incorrect</span>' +
        '<span style="color:var(--muted)">\u2014 ' + omitted + ' omitted</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted);margin-top:6px">' + pct + '% accuracy \u00b7 ' + correct + ' of ' + (correct+incorrect) + ' answered</div>';
  } else {
    scoreHtml = '<div class="score-big">' + answered + '</div><div class="score-label">questions answered of ' + total + ' (no answer key available)</div>';
  }

  var sectionLabel = currentSection === 'RW' ? 'Reading & Writing' : 'Math';
  var testLabel = currentTest === 'simulation' ? 'Simulation' : 'Practice Test ' + currentTest.replace('bbpt','');
  mc.innerHTML = '<div class="score-banner">' + scoreHtml +
    '<div style="font-size:13px;color:var(--muted);margin-top:12px">' + testLabel + ' \u2014 ' + sectionLabel + '</div>' +
    '<div style="font-size:11px;color:var(--muted);margin-top:6px;padding:6px 12px;background:rgba(79,142,247,.05);border-radius:6px;max-width:420px;margin-left:auto;margin-right:auto">' +
    '\u24d8 Estimated score based on raw accuracy. Official SAT scores use equating and may differ.' +
    '</div>' +
    '<div style="display:flex;gap:12px;justify-content:center;margin-top:20px;flex-wrap:wrap">' +
    '<button class="btn-secondary" onclick="reviewAnswers()">&#128269; Review Answers</button>' +
    '<button class="btn-secondary" onclick="showHome()">&#127968; Back to Tests</button>' +
    '</div></div>';
}
`;

h = h.slice(0, startIdx) + newFn + h.slice(endIdx);
fs.writeFileSync('public/index.html', h);

const { execSync } = require('child_process');
const lines = h.split('\n');
const scriptStarts = [];
lines.forEach((l,i) => { if(l.trim()==='<script>') scriptStarts.push(i); });
const scriptStart = scriptStarts[scriptStarts.length-1];
const scriptEnd = lines.findIndex((l,i) => i > scriptStart && l.trim()==='</script>');
fs.writeFileSync('_check.js', lines.slice(scriptStart+1, scriptEnd).join('\n'));
try { execSync('node --check _check.js', {stdio:'pipe'}); console.log('syntax ok'); }
catch(e) { console.log('SYNTAX ERROR:', e.stderr.toString().slice(0,300)); }
console.log('done');
