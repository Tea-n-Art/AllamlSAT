// _fix_garbled_blanks.js
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixed = 0;

for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {
      for (const field of ['passage', 'text']) {
        if (!q[field]) continue;
        const old = q[field];
        // Pattern: ____—_—s<word> or ____—_—<word>
        // The —_— is OCR garbage from the blank/dash rendering; strip it and preserve what follows
        q[field] = q[field].replace(/____[—–-]+_[—–-]+s?(\s*[a-z])/g, '____ $1');
        // Also catch ___—_—s<word> (triple underscore variant)
        q[field] = q[field].replace(/___[—–-]+_[—–-]+s?(\s*[a-z])/g, '____ $1');
        if (q[field] !== old) {
          console.log('FIXED ' + q.id + ' [' + field + ']: ' + JSON.stringify(old.slice(old.search(/___/), old.search(/___/) + 30)) + ' → ' + JSON.stringify(q[field].slice(q[field].search(/____/), q[field].search(/____/) + 20)));
          fixed++;
        }
      }
    }

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nFixed:', fixed, '— Saved.');
