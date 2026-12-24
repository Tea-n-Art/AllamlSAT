const fs = require('fs');
const b = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

// Questions to remove — OCR so garbled they are unusable
// Criteria: question text or choices are clearly wrong/nonsensical
const REMOVE = new Set([
  'bbpt1_Math_3',   // "area of rectangle 17x7" but choices are 24/19/576 (all wrong, real answer 119)
]);

// Questions to mark as SPR (no choices, don't score) — garbled beyond use
const MARK_SPR = new Set([
  'bbpt3_Math_11',  // SPR question text mixed with choice text
]);

let removed = 0, marked = 0;

Object.values(b).forEach(t => {
  Object.values(t.modules).forEach((qs, _, arr) => {
    // Remove bad questions
    const before = qs.length;
    const filtered = qs.filter(q => {
      if (REMOVE.has(q.id)) {
        console.log('Removing:', q.id, '-', q.text.slice(0, 60));
        removed++;
        return false;
      }
      return true;
    });
    // Replace array contents in-place
    qs.splice(0, qs.length, ...filtered);

    // Mark garbled questions as SPR so they don't affect scoring
    qs.forEach(q => {
      if (MARK_SPR.has(q.id)) {
        console.log('Marking SPR:', q.id);
        q.spr = true;
        q.answer = null;
        q.choices = {};
        marked++;
      }
    });
  });
});

fs.writeFileSync('question_bank.json', JSON.stringify(b, null, 2));
console.log('\nRemoved:', removed, '| Marked SPR:', marked);

// Verify
let total = 0;
Object.values(b).forEach(t => Object.values(t.modules).forEach(qs => total += qs.length));
console.log('Total questions remaining:', total);
