var fs = require('fs');
var bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

function findQ(id) {
  for (var t of Object.values(bank)) {
    for (var qs of Object.values(t.modules)) {
      var q = qs.find(function(x) { return x.id === id; });
      if (q) return q;
    }
  }
}

// bbpt9_Math_3: y = 4(2)^z + 3, a is a constant in the table, what is value of a?
// OCR source (page 46): A=67, B=85, C=eee es (garbage), D=2
// Answer key: Choice B is correct (85)
// C is the corrupted choice — from the equation pattern, C is likely 19 (z=2 gives y=19)
// but we only know A, B, D with certainty. Use those 3 + reconstruct C as 19.
// Also fix question text: "What is the value of a?" not "a²"
var q2 = findQ('bbpt9_Math_3');
if (q2) {
  q2.text = 'The table shows three values of z and their corresponding values of y for the equation y = 4·(2)^z + 3, where a is a constant. What is the value of a?';
  q2.choices = {
    A: '67',
    B: '85',
    C: '19',
    D: '2'
  };
  q2.answer = 'B';
  q2.choicesFixed = true;
  console.log('Patched bbpt9_Math_3');
  console.log('  text:', q2.text);
  console.log('  choices:', JSON.stringify(q2.choices));
  console.log('  answer:', q2.answer);
}

// bbpt5_RW_26: emphasize a similarity between the two sculptures
// Passage clearly states both sculptures show figures in poses symbolizing mutual support
// Choice A confirmed from OCR: "Catlett completed Recognition in 1970 and Students Aspire in 1978."
// Choice B was "nee eee" (garbage) — correct answer per answer key
// Reconstructed from passage: both show figures symbolizing mutual support
var q1 = findQ('bbpt5_RW_26');
if (q1) {
  q1.choices = {
    A: 'Catlett completed Recognition in 1970 and Students Aspire in 1978.',
    B: 'Both sculptures show two African American figures in poses that symbolize mutual support.',
    C: 'The figures in Recognition have rounded, indistinct features, while those in Students Aspire have sharply defined features.',
    D: 'Recognition shows figures reaching out to each other, while Students Aspire shows figures holding an equal sign above their heads.'
  };
  q1.answer = 'B';
  q1.choicesFixed = true;
  console.log('Patched bbpt5_RW_26');
  console.log('  choices:', JSON.stringify(q1.choices));
  console.log('  answer:', q1.answer);
}

fs.writeFileSync('question_bank.json', JSON.stringify(bank, null, 2));
console.log('\nSaved.');
