const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
const q = findQ('bbpt8_RW_23');
// OCR confirms: question asks to emphasize DISTANCE — choice A has "sixty-two-mile-long" = correct
q.answer = 'A';
q.explanation = "The correct answer is A. The question asks the student to emphasize the distance covered by the Philadelphia and Lancaster Turnpike. Choice A is the only option that directly incorporates the distance (\"sixty-two-mile-long\") into the sentence, making it the most effective choice. Choices B, C, and D focus on other details from the notes—the turnpike's status as the first private turnpike, its construction dates, or its completion year—none of which emphasize distance.";
fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('✓ Fixed bbpt8_RW_23: answer=A, explanation updated');
