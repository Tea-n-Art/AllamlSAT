var fs = require('fs');
var s = fs.readFileSync('public/index.html', 'utf8');

s = s.replace(
  'score-banner{text-align:center;padding:32px;background:var(--card);border:1px solid var(--border);border-radius:var(--radius);margin-bottom:20px}',
  'score-banner{text-align:center;padding:48px 32px;background:linear-gradient(135deg,rgba(79,142,247,.1),rgba(245,158,11,.07));border:1px solid rgba(79,142,247,.35);border-radius:var(--radius);margin-bottom:20px;box-shadow:0 0 60px rgba(79,142,247,.15),inset 0 1px 0 rgba(255,255,255,.05)}'
);

s = s.replace(
  '.score-big{font-size:64px;font-weight:900;color:var(--accent)}',
  '.score-big{font-size:100px;font-weight:900;color:var(--accent);line-height:1;letter-spacing:-3px;text-shadow:0 0 30px currentColor,0 0 60px currentColor,0 0 100px currentColor;animation:scorePop .6s cubic-bezier(.175,.885,.32,1.275) both}@keyframes scorePop{from{transform:scale(.3) translateY(20px);opacity:0}to{transform:scale(1) translateY(0);opacity:1}}'
);

s = s.replace(
  '.score-label{font-size:14px;color:var(--muted);margin-top:4px}',
  '.score-label{font-size:16px;color:var(--muted);margin-top:10px;font-weight:600;letter-spacing:.5px;text-transform:uppercase}'
);

s = s.replace(
  'var hasAnswers = correct > 0 || incorrect > 0;',
  'var hasAnswers = (correct + incorrect) > 0;'
);

fs.writeFileSync('public/index.html', s, 'utf8');

var v = fs.readFileSync('public/index.html', 'utf8');
var ok = v.indexOf('scorePop') > -1 && v.indexOf('100px') > -1 && v.indexOf('(correct + incorrect) > 0') > -1;
console.log(ok ? 'ALL DONE' : 'FAILED');
console.log('scorePop:', v.indexOf('scorePop') > -1);
console.log('100px:', v.indexOf('100px') > -1);
console.log('hasAnswers:', v.indexOf('(correct + incorrect) > 0') > -1);
