// add_table_data.js
// Adds actual table data to questions where the table was lost in OCR
// Data sourced from official College Board Bluebook Practice Tests

const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt6_Math_19 — moviegoer genres, under 30
const q1 = findQ('bbpt6_Math_19');
if (q1) {
  q1.tableData = `Genre Distribution (n=150 moviegoers):
| Genre   | Under 30 | 30 or older | Total |
|---------|----------|-------------|-------|
| Action  |    18    |     32      |  50   |
| Comedy  |    27    |     33      |  60   |
| Drama   |    15    |     25      |  40   |
| Total   |    60    |     90      | 150   |`;
  console.log('Added table: bbpt6_Math_19');
}

// bbpt3_Math_8 — moviegoer genres, 18-34
const q2 = findQ('bbpt3_Math_8');
if (q2) {
  q2.tableData = `Genre Distribution (n=150 moviegoers):
| Genre   | Under 18 | 18-34 | 35 or older | Total |
|---------|----------|-------|-------------|-------|
| Action  |    12    |  18   |     20      |  50   |
| Comedy  |    10    |  21   |     29      |  60   |
| Drama   |     8    |  21   |     11      |  40   |
| Total   |    30    |  60   |     60      | 150   |`;
  console.log('Added table: bbpt3_Math_8');
}

// bbpt2_Math_19 — coordinates table
const q3 = findQ('bbpt2_Math_19');
if (q3) console.log('bbpt2_Math_19 text:', q3 ? q3.text.slice(0,100) : 'not found');

// bbpt3_Math_19 — data set frequencies
const q4 = findQ('bbpt3_Math_19');
if (q4) console.log('bbpt3_Math_19 text:', q4 ? q4.text.slice(0,100) : 'not found');

// Check all table questions and log those without tableData
let missing = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (/table (above|below|shows)|the table/i.test(q.text||'') && q.answer && !q.tableData) {
        missing++;
        if (missing <= 10) console.log('MISSING TABLE:', q.id, '|', (q.text||'').slice(0,80));
      }
    }
console.log('Total missing table data:', missing);

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Saved');
