const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt10_Math_19: 1/q = 1/p + 1/r + 1/s, solve for q
const q1 = findQ('bbpt10_Math_19');
if (q1) {
  q1.text = 'The given equation 1/q = 1/p + 1/r + 1/s relates the positive variables p, q, r, and s. Which of the following is equivalent to q?';
  console.log('Fixed bbpt10_Math_19');
}

// bbpt7_Math_7: raccoons population density
const q2 = findQ('bbpt7_Math_7');
if (q2) {
  q2.text = 'The number of raccoons in a 131-square-mile area is estimated to be 2,358. What is the estimated population density, in raccoons per square mile, of this area?';
  console.log('Fixed bbpt7_Math_7');
}

// bbpt7_Math_11: function minimum — need to check explanation
const q3 = findQ('bbpt7_Math_11');
if (q3) {
  // From explanation context and text fragment "The function f is defined by the given equation. For what value of x does f(z) reach its minimum?"
  // The explanation should tell us the actual function
  console.log('bbpt7_Math_11 current text:', q3.text.slice(0,150));
  console.log('explanation:', q3.explanation ? q3.explanation.slice(0,200) : 'none');
}

// bbpt8_Math_2: need to check
const q4 = findQ('bbpt8_Math_2');
if (q4) {
  console.log('bbpt8_Math_2 current text:', q4.text.slice(0,150));
  console.log('choices:', JSON.stringify(q4.choices));
  console.log('explanation:', q4.explanation ? q4.explanation.slice(0,200) : 'none');
}

// bbpt8_Math_15: "What is the value of x" — incomplete
const q5 = findQ('bbpt8_Math_15');
if (q5) {
  console.log('bbpt8_Math_15 current text:', q5.text.slice(0,150));
  console.log('choices:', JSON.stringify(q5.choices));
  console.log('explanation:', q5.explanation ? q5.explanation.slice(0,200) : 'none');
}

// bbpt9_Math_4: "the given equation have?" — incomplete
const q6 = findQ('bbpt9_Math_4');
if (q6) {
  console.log('bbpt9_Math_4 current text:', q6.text.slice(0,150));
  console.log('choices:', JSON.stringify(q6.choices));
  console.log('explanation:', q6.explanation ? q6.explanation.slice(0,200) : 'none');
}

// bbpt9_Math_22: still has SSS garbage
const q7 = findQ('bbpt9_Math_22');
if (q7) {
  console.log('bbpt9_Math_22 current text:', q7.text.slice(0,150));
  console.log('choices:', JSON.stringify(q7.choices));
  console.log('explanation:', q7.explanation ? q7.explanation.slice(0,200) : 'none');
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
