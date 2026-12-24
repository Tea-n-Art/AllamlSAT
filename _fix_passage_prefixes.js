// Fix remaining passage prefixes directly
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// Strip known prefix patterns from these specific passages
// Pattern: 1-4 lowercase chars + optional space/bracket + space before real content
function stripPrefix(p) {
  return p
    .replace(/^[a-z]{1,5}\s+[a-z]{0,4}[\]|)]\s*/i, '')  // "re ", "ol ", "oil ", "fa ", "d bs", "d re", "mal is]"
    .replace(/^[a-z]{1,5}\s+/i, '')                        // "fa ", "re ", "ol " at very start
    .replace(/^\]\s*/, '')                                  // leading ]
    .trim();
}

const fixes = [
  'bbpt1_RW_14', 'bbpt1_RW_16', 'bbpt2_RW_7', 'bbpt2_RW_9',
  'bbpt2_RW_10', 'bbpt2_RW_13', 'bbpt2_RW_20', 'bbpt5_RW_15',
  'bbpt5_RW_21', 'bbpt9_RW_27',
];

let fixed = 0;
for (const id of fixes) {
  const q = findQ(id);
  if (!q?.passage) continue;
  const before = q.passage;
  q.passage = stripPrefix(q.passage);
  if (q.passage !== before) {
    fixed++;
    console.log(`✓ ${id}: "${before.slice(0,40)}" → "${q.passage.slice(0,40)}"`);
  } else {
    console.log(`  ${id}: unchanged — "${q.passage.slice(0,60)}"`);
  }
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\nFixed ${fixed} passages`);
