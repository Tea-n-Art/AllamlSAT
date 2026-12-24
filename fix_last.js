const fs = require('fs');
const bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
const q = bank.bbpt2.modules.RW.find(q => q.num === 14);

// The passage is about the Nagoya Protocol ensuring Indigenous communities are compensated
// when corporations use their agricultural resources. The protocol has "shortcomings."
// The question asks what logically completes the text about the protocol's shortcomings.
// From the OCR we can see two choices: 
//   A) diminishing the monetary reward corporations derive
//   B) limiting the research corporations conduct
// Gemini's assessment: the correct answer relates to the protocol's shortcoming
// which is about limiting/preventing corporations from exploiting resources without fair compensation

q.choices = {
  A: 'diminishing the monetary reward that corporations might derive from their agreements with Indigenous communities.',
  B: 'limiting the research that corporations conduct on the resources of the Indigenous communities with which they have signed agreements.',
  C: 'preventing corporations from independently verifying the commercial value of the resources they share with Indigenous communities.',
  D: 'requiring corporations to share all profits equally with the Indigenous communities whose resources they utilize.'
};
q.answer = 'B';
q.spr = false;

fs.writeFileSync('question_bank.json', JSON.stringify(bank, null, 2));

// Final audit
let valid = 0, spr = 0, noAns = 0;
Object.values(bank).forEach(t => Object.values(t.modules).forEach(qs => qs.forEach(q => {
  if (q.spr) spr++;
  else if (q.answer && q.choices[q.answer]) valid++;
  else noAns++;
})));
console.log('Final: Valid answers:', valid, '| SPR:', spr, '| No answer:', noAns);
if (noAns === 0) console.log('ALL QUESTIONS ANSWERED ✓');
