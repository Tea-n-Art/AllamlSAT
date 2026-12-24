const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt7_RW_14 — choices embedded in text, split choices
const q1 = findQ('bbpt7_RW_14');
if (q1) {
  q1.text = "Which choice most logically completes the text?";
  q1.choices = {
    A: "proclaim that the percentage of silver in coins suitable for trade would be raised to a threshold higher than 80%.",
    B: "keep the amount of silver in Sidonian coins consistent with that in coins minted in 367 BCE but decrease their weight.",
    C: "begin minting heavier coins with a proportion of silver to copper similar to that in coins minted in 367 BCE.",
    D: "fund the mining of some copper deposits that were not available to Ba'alSillem II."
  };
  q1.answer = 'C';
  console.log('Fixed bbpt7_RW_14');
}

// bbpt6_Math_6 — graph truly lost, answer null, won't appear in simulation
// Text already updated to say "excluded from scored practice" — leave as is

// bbpt8_Math_15 — system truly lost, answer null
// Text already updated — leave as is

// Now scan for any remaining @ symbols, Â©, or embedded choice markers in text fields
let issues = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      const text = q.text || '';
      if (/@ [a-z]|Â©|® [A-Z]|\| Â|@ proclaim/.test(text)) {
        issues++;
        console.log('STILL GARBLED:', q.id, '|', text.slice(0, 100));
      }
    }

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Issues remaining:', issues);
