const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Just update the title and add timing note
h = h.replace(
  'What is the Digital SAT format?',
  'What is the Digital SAT format and timing?'
);

// Add timing note after the existing content
h = h.replace(
  '&bull; Total: 134 minutes, score 400&ndash;1600<br><br>\n        The test is <strong>adaptive</strong>',
  '&bull; <strong>Total:</strong> 134 minutes &mdash; score 400&ndash;1600<br>\n        &bull; <strong>This platform:</strong> 32 min per RW module, 35 min per Math module (matches real SAT)<br><br>\n        The test is <strong>adaptive</strong>'
);

fs.writeFileSync('public/index.html', h);
console.log('format FAQ updated:', h.includes('32 min per RW module'));
