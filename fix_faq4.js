const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

const old134 = 'tal: 134 minutes, score 400&ndash;1600<br><br>\r\n        The test is <strong>adaptive</strong>';
const new134 = 'tal: 134 minutes &mdash; score 400&ndash;1600<br>\r\n        &bull; <strong>This platform:</strong> 32 min per RW module, 35 min per Math module (matches real SAT)<br><br>\r\n        The test is <strong>adaptive</strong>';

if (h.includes(old134)) {
  h = h.replace(old134, new134);
  console.log('format FAQ updated');
} else {
  // Try LF version
  const old134lf = old134.replace(/\r\n/g, '\n');
  if (h.includes(old134lf)) {
    h = h.replace(old134lf, new134.replace(/\r\n/g, '\n'));
    console.log('format FAQ updated (LF)');
  } else {
    console.log('not found - checking bytes...');
    const idx = h.indexOf('134 minutes');
    console.log(JSON.stringify(h.slice(idx, idx+100)));
  }
}

fs.writeFileSync('public/index.html', h);
