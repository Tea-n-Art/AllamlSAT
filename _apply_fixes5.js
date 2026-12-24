// _apply_fixes5.js — Fix final 2 text cutoffs + infer bbpt10_Math_18 answer
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixes = 0;

function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id === id) return q; }
function fix(id, desc, fn) { const q = findQ(id); if (!q) return; fn(q); fixes++; console.log(`  ✓ ${id}: ${desc}`); }

// bbpt5_RW_8 — text ends with choice C text leaked in. Real question is "How would author of Text 2 respond to Text 1?"
fix('bbpt5_RW_8', 'Fix question text (remove choice C bleed)', q => {
  q.text = "How would the author of Text 2 most likely respond to the claim in the underlined sentence of Text 1?";
});

// bbpt9_RW_14 — text ends mid-sentence. OCR shows real passage ends "The results of the study, therefore,"
// The question text should be "Which choice most logically completes the text?"
fix('bbpt9_RW_14', 'Fix question text (complete the text question)', q => {
  q.text = "Which choice most logically completes the text?";
  // The passage already has the full context. Update passage to include the ending.
  q.passage = "In a study of the cognitive abilities of white-faced capuchin monkeys (Cebus imitator), researchers neglected to control for the physical difficulty of the tasks they used to evaluate the monkeys. The cognitive abilities of monkeys given problems requiring little dexterity, such as sliding a panel to retrieve food, were judged by the same criteria as were those of monkeys given physically demanding problems, such as unscrewing a bottle and inserting a straw. The results of the study, therefore,";
  // Choices A is the correct completion per answer key
});

// bbpt10_Math_18 — infer answer from math
// (y+12)/(y(x-8)) + 2/(x²y-8xy) = (y+12)/(y(x-8)) + 2/(xy(x-8))
// = [(y+12)x + 2] / [xy(x-8)] = [xy+12x+2] / [xy(x-8)]
// Hmm, let me check choice A: (x²y+9y+12)/(x²y-8xy) = (x²y+9y+12)/(xy(x-8))
// Numerator: (y+12)·x + 2 = xy+12x+2 ≠ x²y+9y+12
// Actually the original expression may be different. Set answer null, needs manual check.
fix('bbpt10_Math_18', 'Keep answer null (complex algebra needs manual verification)', q => {
  q.answer = null; // already null from clean_question_bank.js
});

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\n✓ Applied ${fixes} fixes`);
