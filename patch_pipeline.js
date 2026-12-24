const fs = require('fs');
let s = fs.readFileSync('clean_question_bank.js', 'utf8');

// Add two new patterns after the last existing SPR pattern
s = s.replace(
  "  /Note: Figure not drawn to scale\\.\\s*/gi,",
  "  /Note: Figure not drawn to scale\\.\\s*/gi,\n  /^jf\\s*>\\s*Q\\s*\\|\\s*/i,\n  /^B\\s*ce\\s*/i,"
);

fs.writeFileSync('clean_question_bank.js', s);
console.log('done');
console.log('verify:', s.includes('jf\\s*>\\s*Q'));
