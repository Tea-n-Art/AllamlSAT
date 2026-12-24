const fs = require('fs');
let s = fs.readFileSync('fix_split_choices.js', 'utf8');
s = s.replace('gemini-3.1-flash-lite', 'gemini-3.8-flash');
fs.writeFileSync('fix_split_choices.js', s);
console.log('switched to gemini-3.8-flash');
