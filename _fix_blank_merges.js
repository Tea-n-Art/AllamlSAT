// _fix_blank_merges.js
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixed = 0;

for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {

      if (q.id === 'bbpt1_RW_2') {
        const old = q.passage;
        q.passage = q.passage
          // "butless____s" → "but less ____"
          .replace(/butless____s/, 'but less ____')
          // "present butless" safety catch
          .replace(/present but less____/, 'present but less ____');
        if (q.passage !== old) { console.log('FIXED bbpt1_RW_2'); fixed++; }
      }

      if (q.id === 'bbpt1_RW_20') {
        const old = q.passage;
        q.passage = q.passage
          // ", in the Southern Hemisphere move in ]" — stray comma and bracket
          .replace(/,\s*in the Southern Hemisphere move in\s*\]\s*the opposite/, 'in the Southern Hemisphere move in the opposite')
          // "_____in" → "____ in"
          .replace(/_____in\b/, '____ in')
          .replace(/____in\b/, '____ in');
        if (q.passage !== old) { console.log('FIXED bbpt1_RW_20'); fixed++; }
      }

      if (q.id === 'bbpt2_RW_17') {
        const old = q.passage;
        q.passage = q.passage
          // "novel about the , changing" — stray comma
          .replace(/novel about the\s*,\s*changing/, 'novel about the changing')
          // "1950s ] ____a" — stray bracket, missing space
          .replace(/1950s\s*\]\s*____a/, '1950s Nigeria; ____a')
          // "____a television" → "____ a television"
          .replace(/____a\s+television/, '____ a television');
        if (q.passage !== old) { console.log('FIXED bbpt2_RW_17'); fixed++; }
      }

      if (q.id === 'bbpt2_RW_22') {
        const old = q.passage;
        // "____its" → "____ its"
        q.passage = q.passage.replace(/____its\b/, '____ its');
        if (q.passage !== old) { console.log('FIXED bbpt2_RW_22'); fixed++; }
      }
    }

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nFixed:', fixed, '— Saved.');
