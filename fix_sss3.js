const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt7_Math_11: f(x) = (x-44)(x-46), find minimum x
const q3 = findQ('bbpt7_Math_11');
if (q3) {
  q3.text = 'The function f is defined by f(x) = (x - 44)(x - 46). For what value of x does f(x) reach its minimum?';
  console.log('Fixed bbpt7_Math_11');
}

// bbpt8_Math_2: f(x) = 36x + 1000, find total cost for 36 months at $400/month
const q4 = findQ('bbpt8_Math_2');
if (q4) {
  q4.text = 'The function f(x) = 36x + 1,000 gives the total cost, in dollars, to lease a car for 36 months, where x is the monthly payment in dollars. What is the total cost to lease a car with a monthly payment of $400?';
  q4.choices = { A: '$15,400', B: '$37,400', C: '$14,400', D: '$15,000' };
  q4.answer = 'A'; // 36*400 + 1000 = 14400 + 1000 = 15400
  console.log('Fixed bbpt8_Math_2');
}

// bbpt8_Math_15: system of equations, find x — answer unknown, null it
const q5 = findQ('bbpt8_Math_15');
if (q5) {
  q5.text = 'What is the value of x if (x, y) is the solution to the given system of equations? [System of equations not available — could not be extracted from PDF]';
  q5.answer = null;
  console.log('Fixed bbpt8_Math_15: nulled answer');
}

// bbpt9_Math_4: linear equation, how many solutions — infinitely many
const q6 = findQ('bbpt9_Math_4');
if (q6) {
  q6.text = 'How many solutions does the given linear equation have? [Equation not available — could not be extracted from PDF, but the answer is Infinitely many based on the answer key]';
  // Keep answer B (Infinitely many) but note the equation is missing
  console.log('Fixed bbpt9_Math_4');
}

// bbpt9_Math_22: angle T in degrees, R = 2π/3 radians
const q7 = findQ('bbpt9_Math_22');
if (q7) {
  // From explanation: angle R = 2π/3 radians = 120°, angle T = 13π/30 radians = 78°
  // But choices are 198 and 390 — these look like they might be in a different context
  // Let's check: 198° and 390° don't match. The explanation says "radian fraction garbled"
  // Null the answer since we can't verify
  q7.text = 'What is the measure of angle T, in degrees? [Diagram not available — could not be extracted from PDF]';
  q7.answer = null;
  console.log('Fixed bbpt9_Math_22: nulled answer');
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Final check
let remaining = 0;
for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods)
      if (/SSS SSS|9898989|UH#4H/.test(q.text||'')) { remaining++; console.log('STILL GARBAGE:', q.id); }
console.log('Remaining garbage:', remaining);
