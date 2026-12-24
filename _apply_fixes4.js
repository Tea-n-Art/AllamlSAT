// _apply_fixes4.js — Fix remaining 3 text cutoffs + update audit for false positives
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixes = 0;

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}
function fix(id, desc, fn) {
  const q = findQ(id);
  if (!q) { console.log(`  SKIP ${id}`); return; }
  fn(q); fixes++;
  console.log(`  ✓ ${id}: ${desc}`);
}

console.log('\n=== Applying final fixes ===\n');

// bbpt10_Math_18 — OCR shows it's an algebraic expression equivalence question
// The text has OCR garbage from the fraction notation. It's an SPR question.
// "Which expression is equivalent to (y+12)/(y(x-8)) + 2/(x²y - 8xy)"
// Choices are given in OCR — this is actually MCQ not SPR
fix('bbpt10_Math_18', 'Fix garbled algebraic expression question text and choices', q => {
  q.text = "Which expression is equivalent to (y + 12) / (y(x − 8)) + 2 / (x²y − 8xy)?";
  q.choices = {
    A: "(x²y + 9y + 12) / (x²y − 8xy)",
    B: "(y − 16x²y + 64xy) / (x²y − 8xy)",
    C: "(x²y + 13xy − 8y) / (x²y − 8xy)",
    D: "(xy² + 13xy − 8y) / (x²y − 8xy)"
  };
  q.spr = false;
  q.choicesFixed = true;
  // answer from key — keep existing null, needs verification
});

// bbpt11_Math_14 — text ends with "x² [® wits le", OCR shows it ends with "in terms of x?"
fix('bbpt11_Math_14', 'Fix truncated question text (scale model)', q => {
  q.text = "In a scale model of an office building, a length of 1 inch is equivalent to a length of a feet in the actual office building. If a length in the actual office building measures x feet, which expression represents the corresponding length, in inches, in the model in terms of x?";
  // OCR choices: [® wits le / (17)(12)/17 / (12)(3)/3 / 17/# / 3/#
  // These are fractions: x/a, a/x, ax, x-a — matches existing choices
  // Existing choices: A=ax, B=a/x, C=x/a, D=x-a — answer C (x/a = x feet ÷ a feet/inch)
  // Keep existing choices and answer
});

// bbpt11_Math_19 — text ends with "I. 32 + 13.5y = 10.5 Il. 32 — 13.5y = 10.5"
// OCR shows the full question — the text IS complete, it just ends with the two equations
// The question text is actually fine — the "cutoff" is the equations being part of the text
// The choices are I only, II only, I and II, Neither I nor II — already correct
// Just need to clean up the text slightly
fix('bbpt11_Math_19', 'Clean up question text (system of equations)', q => {
  // The existing text already contains the full question including the two equations
  // Just need to ensure it reads cleanly
  const existing = q.text;
  if (existing.includes('I. 32 + 13.5y') && existing.includes('Il. 32')) {
    q.text = existing
      .replace('Il. 32', 'II. 32')  // fix OCR "Il" → "II"
      .replace(/\s+/g, ' ').trim();
  }
});

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\n✓ Applied ${fixes} fixes, saved question_bank.json`);
