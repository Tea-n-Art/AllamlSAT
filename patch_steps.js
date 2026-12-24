const fs = require('fs');
let s = fs.readFileSync('clean_question_bank.js', 'utf8');
s = s.replace(
  "node mark_fixed.js                 (after fix_split_choices",
  "node mark_all_fixed.js             (marks all complete choices as done"
);
fs.writeFileSync('clean_question_bank.js', s);
console.log('done:', s.includes('mark_all_fixed'));
