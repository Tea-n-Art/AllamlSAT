const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt3_RW_7 — garbled text and passage, split choices
const q1 = findQ('bbpt3_RW_7');
if (q1) {
  q1.text = 'Which choice best describes the function of the underlined sentence in the text as a whole?';
  q1.passage = q1.passage.replace(/^Lene\s+/, '').trim();
  q1.choices = {
    A: 'It suggests that John longs to experience a larger life outside the Florida woods.',
    B: 'It provides an extended description of a location that John likes to visit.',
    C: 'It reveals that some residents of John\'s town are confused by his behavior.',
    D: 'It illustrates the uniqueness of John\'s imagination compared to the imaginations of other children.'
  };
  q1.answer = 'A';
  console.log('Fixed bbpt3_RW_7');
}

// bbpt9_Math_15 — Keenan broth, « artifact, fix text and answer
const q2 = findQ('bbpt9_Math_15');
if (q2) {
  q2.text = 'Keenan made 32 cups of vegetable broth. Keenan then filled x small jars and y large jars with all the vegetable broth he made. The equation 3x + 5y = 32 represents this situation. Which is the best interpretation of 5y in this context?';
  q2.choices = {
    A: 'The number of large jars Keenan filled',
    B: 'The total number of cups of vegetable broth in the large jars',
    C: 'The total number of cups of vegetable broth in the small jars'
  };
  q2.answer = 'B'; // 5y = cups per large jar × number of large jars = total cups in large jars
  console.log('Fixed bbpt9_Math_15');
}

// bbpt9_Math_20 — same question, fix answer
const q3 = findQ('bbpt9_Math_20');
if (q3) {
  q3.text = 'Keenan made 32 cups of vegetable broth. Keenan then filled x small jars and y large jars with all the vegetable broth he made. The equation 3x + 5y = 32 represents this situation. Which is the best interpretation of 5y in this context?';
  q3.answer = 'B';
  console.log('Fixed bbpt9_Math_20');
}

// bbpt5_RW_12 — lizard species graph passage
const q4 = findQ('bbpt5_RW_12');
if (q4) {
  console.log('bbpt5_RW_12 passage:', q4.passage.slice(0,150));
  console.log('text:', q4.text.slice(0,100));
  console.log('choices:', JSON.stringify(q4.choices));
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Done');
