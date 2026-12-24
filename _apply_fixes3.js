// _apply_fixes3.js — Fix bbpt9_RW_9 with correct passage and question
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}

// bbpt9_RW_9 — fix passage, question text, and choices from OCR
const q = findQ('bbpt9_RW_9');
q.passage = "In the 1700s and 1800s, European composers experimented with volume in their musical works. They did so by increasing the number of musicians playing in the orchestra. For example, in some of his operas, German composer Richard Wagner added more horns, trombones, and tubas to the orchestra. With more instruments playing at the same time, the orchestra could play extremely loudly at key moments in his operas.";
q.text = "According to the text, how did Richard Wagner achieve moments of extremely high volume in his operas?";
q.choices = {
  A: "By moving the performances of his operas from outdoor stages to indoor ones",
  B: "By increasing the number of musicians playing horns, trombones, and tubas in the orchestra",
  C: "By building a concert hall whose shape would cause sounds to echo",
  D: "By insisting that the singers undergo special training to sing for extended periods of time"
};
q.answer = 'B';
q.choicesFixed = true;

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('✓ Fixed bbpt9_RW_9 — passage, question text, and choices restored from OCR');
