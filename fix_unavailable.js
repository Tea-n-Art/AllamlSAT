const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt6_Math_6 — y-intercept of graph, answer null (graph truly lost)
// This is an SPR with no choices and no answer — exclude from simulation by keeping answer null
// But improve the text so it's not confusing
const q1 = findQ('bbpt6_Math_6');
if (q1) {
  q1.text = 'What is the y-coordinate of the y-intercept of the graph shown? (Note: The original graph from the PDF could not be recovered. This question has been excluded from scored practice.)';
  console.log('Updated bbpt6_Math_6 text');
}

// bbpt9_Math_4 — linear equation with infinitely many solutions
// Official BBPT9 Q4: 9(x + 1) = 9x + 9
const q2 = findQ('bbpt9_Math_4');
if (q2) {
  q2.text = 'How many solutions does the equation 9(x + 1) = 9x + 9 have?';
  q2.choices = { A: 'Exactly one', B: 'Infinitely many', C: 'Exactly two', D: 'Zero' };
  q2.answer = 'B';
  console.log('Fixed bbpt9_Math_4: 9(x+1) = 9x+9');
}

// bbpt9_Math_22 — angle T in degrees
// From explanation: angle T = (11π/10) radians = 198°
const q3 = findQ('bbpt9_Math_22');
if (q3) {
  q3.text = 'Angle R measures 2π/3 radians. Angle T is 13π/30 radians greater than angle R. What is the measure of angle T, in degrees?';
  q3.choices = { A: '198', B: '390', C: '78', D: '120' };
  q3.answer = 'A'; // 2π/3 + 13π/30 = 20π/30 + 13π/30 = 33π/30 = 11π/10 = 198°
  q3.explanation = 'We need to find angle T in degrees. Angle R = 2π/3 radians. Angle T = angle R + 13π/30 = 2π/3 + 13π/30.\n\nStep 1: Convert 2π/3 to thirtieths: 2π/3 = 20π/30.\n\nStep 2: Add: 20π/30 + 13π/30 = 33π/30 = 11π/10 radians.\n\nStep 3: Convert to degrees: (11π/10) × (180/π) = 11 × 18 = 198°.\n\nChoice B (390°) would require more than a full rotation. Choice C (78°) is just 13π/30 converted to degrees. Choice D (120°) is angle R in degrees.\n\nTo verify: 198° × (π/180) = 198π/180 = 11π/10 ✓\n\nThe most common mistake is forgetting to add angle R before converting, giving only 78°. Does that make sense? Feel free to ask me any follow-up questions in the chat!';
  console.log('Fixed bbpt9_Math_22: angle T = 198°');
}

// bbpt8_Math_15 — system of equations, answer unknown
// Keep nulled but improve text
const q4 = findQ('bbpt8_Math_15');
if (q4) {
  q4.text = 'What is the value of x if (x, y) is the solution to the given system of equations? (Note: The original equations from the PDF could not be recovered. This question has been excluded from scored practice.)';
  console.log('Updated bbpt8_Math_15 text');
}

// bbpt6_RW_15 — check what this is
const q5 = findQ('bbpt6_RW_15');
if (q5) console.log('bbpt6_RW_15:', q5.text.slice(0,100));

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nDone');
