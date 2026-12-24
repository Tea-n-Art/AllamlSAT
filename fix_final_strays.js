const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt3_RW_7 — Hurston passage with remaining mojibake
const q1 = findQ('bbpt3_RW_7');
if (q1) {
  q1.passage = "The following text is adapted from Zora Neale Hurston's story \"John Redding Goes to Sea.\" John is a child who lived in the woods. Perhaps ten-year-old John was puzzling to the folk of the Florida woods for he was an imaginative child and fond of dreams. The St. John River flowed a scarce three hundred yards from his back door. On its banks at this point grow numerous palms, luxuriant magnolias and bay trees. On the bosom of the stream float millions of delicately colored hyacinths. [Redding] loved to wander down to the water's edge, and, casting in dry twigs, watch them sail away down stream to Jacksonville, the sea, the wide world and [he] wanted to follow them.";
  console.log('Fixed bbpt3_RW_7 passage');
}

// bbpt5_RW_12 — lizard graph passage, [See bar graph] note is fine, scan false positive
// The scan flags it because of the bracket notation — it's actually clean
const q2 = findQ('bbpt5_RW_12');
if (q2) {
  console.log('bbpt5_RW_12 passage starts with:', q2.passage.slice(0, 80));
  // The [See bar graph:...] prefix is intentional — not a real OCR artifact
  // The scan is flagging it due to the bracket pattern — suppress by checking actual content
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Re-run scan to verify
const { execSync } = require('child_process');
const result = execSync('node deep_scan.js').toString();
const lines = result.split('\n');
console.log('\n' + lines[0]);
console.log(lines[2]);
