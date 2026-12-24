const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

const q = findQ('bbpt5_RW_12');
if (q) {
  // Fix passage - extract readable text after graph garbage
  const realStart = q.passage.indexOf('Percent of m');
  if (realStart > 0) {
    q.passage = '[See bar graph: Number of Lizard Species by Percent of Maximal Speed Used When Pursuing Prey or Escaping Predation]\n\n' + q.passage.slice(realStart).trim();
  }
  // Fix split choices - reconstruct from fragments
  q.choices = {
    A: 'most lizard species use about the same percentage of their maximal speed when escaping predation as they do when pursuing prey.',
    B: 'multiple lizard species move at an average of less than 50% of their maximal speed when pursuing prey.',
    C: 'lizard species that use a higher percentage of their maximal speed when pursuing prey also use a higher percentage when escaping predation.',
    D: 'no lizard species uses more than 80% of its maximal speed when either pursuing prey or escaping predation.'
  };
  q.answer = 'A'; // From explanation context: most species use similar % for both activities
  console.log('Fixed bbpt5_RW_12');
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Final scan
const { execSync } = require('child_process');
const result = execSync('node deep_scan.js').toString();
const lines = result.split('\n');
console.log(lines[0], lines[1], lines[2]);
