const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Fix 1: Replace the simple % score with SAT-scaled 200-800 score
const oldScore = `  var scoreHtml = '';
  if (correct > 0 || incorrect > 0) {
    var pct = Math.round(correct / (correct + incorrect) * 100);
    scoreHtml = '<div class="score-big">' + pct + '%</div><div class="score-label">' + correct + ' correct of ' + (correct + incorrect) + ' answered</div>';
  } else {
    scoreHtml = '<div class="score-big">' + answered + '</div><div class="score-label">questions answered of ' + total + '</div>';

  }`;

const newScore = `  // SAT scaled score estimate (200-800 per section)
  // Based on College Board raw-to-scaled conversion approximation
  function estimateSATScore(correct, total) {
    if (total === 0) return null;
    var raw = correct / total;
    // Approximate conversion: 200 base + up to 600 points
    // Real SAT uses equating but this gives a reasonable estimate
    var scaled = Math.round(200 + raw * 600);
    // Round to nearest 10 (SAT scores are multiples of 10)
    return Math.round(scaled / 10) * 10;
  }

  var scoreHtml = '';
  var hasKnownAnswers = correct > 0 || incorrect > 0;
  if (hasKnownAnswers) {
    var satScore = estimateSATScore(correct, correct + incorrect);
    var pct = Math.round(correct / (correct + incorrect) * 100);
    var scoreColor = satScore >= 700 ? '#22c55e' : satScore >= 550 ? '#f59e0b' : '#ef4444';
    scoreHtml = '<div class="score-big" style="color:' + scoreColor + '">' + satScore + '</div>' +
      '<div class="score-label">Estimated SAT Section Score (200–800)</div>' +
      '<div style="display:flex;gap:24px;justify-content:center;margin-top:12px;font-size:14px">' +
      '<span style="color:var(--green)">✓ ' + correct + ' correct</span>' +
      '<span style="color:var(--red)">✗ ' + incorrect + ' incorrect</span>' +
      '<span style="color:var(--muted)">— ' + omitted + ' omitted</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted);margin-top:8px">' + pct + '% accuracy · ' + correct + ' of ' + (correct+incorrect) + ' answered</div>';
  } else {
    scoreHtml = '<div class="score-big">' + answered + '</div><div class="score-label">questions answered of ' + total + ' (no answer key available)</div>';
  }`;

if (!h.includes('var scoreHtml = \'\';')) { console.log('marker not found'); process.exit(1); }
h = h.replace(oldScore, newScore);

// Fix 2: Improve the score banner with performance breakdown
const oldBanner = `  mc.innerHTML = '<div class="score-banner">' + scoreHtml +

    '<div style="font-size:13px;color:var(--muted);margin-top:8px">Practice Test ' + currentTest.replace('bbpt','') + ' &mdash; ' + sectionLabel + '</div>' +
    '<div style="display:flex;gap:12px;justify-content:center;margin-top:20px;flex-wrap:wrap">' +

    '<button class="btn-secondary" onclick="reviewAnswers()">&#128269; Review Answers</button>' +
    '<button class="btn-secondary" onclick="showHome()">&#127968; Back to Tests</button>' +
    '</div></div>';`;

const newBanner = `  var testLabel = currentTest === 'simulation' ? 'Simulation' : 'Practice Test ' + currentTest.replace('bbpt','');
  mc.innerHTML = '<div class="score-banner">' + scoreHtml +
    '<div style="font-size:13px;color:var(--muted);margin-top:12px">' + testLabel + ' &mdash; ' + sectionLabel + '</div>' +
    '<div style="font-size:12px;color:var(--muted);margin-top:4px;padding:8px;background:rgba(79,142,247,.05);border-radius:6px;max-width:400px;margin-left:auto;margin-right:auto">' +
    '&#9432; Score is an estimate based on raw accuracy. Official SAT scores use equating and may differ.' +
    '</div>' +
    '<div style="display:flex;gap:12px;justify-content:center;margin-top:20px;flex-wrap:wrap">' +
    '<button class="btn-secondary" onclick="reviewAnswers()">&#128269; Review Answers</button>' +
    '<button class="btn-secondary" onclick="showHome()">&#127968; Back to Tests</button>' +
    '</div></div>';`;

if (!h.includes(oldBanner)) { console.log('banner marker not found'); process.exit(1); }
h = h.replace(oldBanner, newBanner);

fs.writeFileSync('public/index.html', h);

const { execSync } = require('child_process');
const lines = h.split('\n');
const scriptStarts = [];
lines.forEach((l,i) => { if(l.trim()==='<script>') scriptStarts.push(i); });
const scriptStart = scriptStarts[scriptStarts.length-1];
const scriptEnd = lines.findIndex((l,i) => i > scriptStart && l.trim()==='</script>');
fs.writeFileSync('_check.js', lines.slice(scriptStart+1, scriptEnd).join('\n'));
try { execSync('node --check _check.js', {stdio:'pipe'}); console.log('syntax ok'); }
catch(e) { console.log('SYNTAX ERROR:', e.stderr.toString().slice(0,200)); }
console.log('done');
