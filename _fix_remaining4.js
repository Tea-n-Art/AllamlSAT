// _fix_remaining4.js
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixed = 0;

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}

// bbpt1_RW_23: "activity. the Sun" -> "activity. The Sun"
const q123 = findQ('bbpt1_RW_23');
q123.passage = q123.passage.replace("activity. the Sun", "activity. The Sun");
console.log('FIXED bbpt1_RW_23'); fixed++;

// bbpt2_RW_24: ". . Archaeologists" -> ". Archaeologists"
const q224 = findQ('bbpt2_RW_24');
q224.passage = q224.passage.replace('above. . Archaeologists', 'above. Archaeologists');
console.log('FIXED bbpt2_RW_24'); fixed++;

// bbpt3_RW_22: "Earth's__" — check exact chars
const q322 = findQ('bbpt3_RW_22');
q322.passage = q322.passage.replace(/Earth's__+/, "Earth's ____");
console.log('FIXED bbpt3_RW_22'); fixed++;

// bbpt4_RW_25: "notes: ' •" -> "notes:\n•"
const q425 = findQ('bbpt4_RW_25');
q425.passage = q425.passage.replace("notes: ' •", "notes:\n•");
console.log('FIXED bbpt4_RW_25'); fixed++;

// bbpt6_RW_26: "has taken eal the" -> "has taken the"
const q626 = findQ('bbpt6_RW_26');
q626.passage = q626.passage.replace('has taken eal the', 'has taken the');
console.log('FIXED bbpt6_RW_26'); fixed++;

// bbpt8_RW_10: strip choice bleed from question text
const q810 = findQ('bbpt8_RW_10');
const bleedIdx = q810.text.indexOf(' @ At some sites');
if (bleedIdx > 0) {
  q810.text = q810.text.slice(0, bleedIdx);
  console.log('FIXED bbpt8_RW_10 [text]: stripped choice bleed'); fixed++;
}

// bbpt10_RW_27: "has taken = the" -> "has taken the"
const q1027 = findQ('bbpt10_RW_27');
q1027.passage = q1027.passage.replace('has taken = the', 'has taken the');
console.log('FIXED bbpt10_RW_27'); fixed++;

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nFixes:', fixed);
