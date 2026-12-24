const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

const q = findQ('bbpt3_RW_7');
if (q) {
  q.passage = q.passage
    .replace(/\?Ts/g, "'s")
    .replace(/\?o/g, '"')
    .replace(/\?\?/g, '"')
    .replace(/bosA®/g, 'bosom of the')
    .replace(/\[ Redding\]/g, '[Redding]')
    .replace(/water\?Ts/g, "water's")
    .replace(/fo1 dreams/g, 'fond of dreams')
    .replace(/three hund/g, 'three hundred yards')
    .replace(/grow nu palms/g, 'grow numerous palms')
    .replace(/Jat the sea/g, 'Jacksonville, the sea')
    .replace(/follow the1/g, 'follow them')
    .replace(/who liv in/g, 'who lived in')
    .replace(/folk the Florida/g, 'folk of the Florida');
  console.log('Fixed bbpt3_RW_7 passage');
  console.log('Result:', q.passage.slice(0, 200));
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
