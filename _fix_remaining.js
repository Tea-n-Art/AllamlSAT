// _fix_remaining.js
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixed = 0;

for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {

      if (q.id === 'bbpt2_RW_14') {
        // Show exact bytes around the a] artifact
        const idx = q.passage.indexOf('a]');
        if (idx >= 0) {
          console.log('bbpt2_RW_14 a] context:', JSON.stringify(q.passage.slice(Math.max(0,idx-10), idx+20)));
          // Replace "an a] " + any quote chars + "international"
          const old = q.passage;
          q.passage = q.passage.replace(/an\s+a\]\s*[\u201c\u201d"]*\s*international/, 'an international');
          if (q.passage !== old) { console.log('FIXED bbpt2_RW_14'); fixed++; }
          else console.log('STILL NO MATCH - passage:', JSON.stringify(q.passage.slice(0,100)));
        }
      }

      if (q.id === 'bbpt2_RW_21') {
        const idx = q.passage.indexOf("Hawai'i");
        if (idx >= 0) {
          console.log('bbpt2_RW_21 Hawai\'i context:', JSON.stringify(q.passage.slice(idx, idx+30)));
          const old = q.passage;
          // The E might be a different char — replace whatever is between Hawai'i and Register
          q.passage = q.passage.replace(/Hawai'i\s+\S+\s+Register/, "Hawai'i Register");
          if (q.passage !== old) { console.log('FIXED bbpt2_RW_21'); fixed++; }
          else console.log('STILL NO MATCH');
        }
      }

      if (q.id === 'bbpt7_RW_14') {
        const idx = q.passage.indexOf('Abd');
        if (idx >= 0) {
          console.log('bbpt7_RW_14 Abd context:', JSON.stringify(q.passage.slice(idx, idx+20)));
          const old = q.passage;
          q.passage = q.passage.replace(/Abd.a8tart/g, "Abd'astart");
          if (q.passage !== old) { console.log('FIXED bbpt7_RW_14'); fixed++; }
          else console.log('STILL NO MATCH');
        }
      }

      if (q.id === 'bbpt8_RW_9') {
        // Show the full passage to understand the table OCR mess
        console.log('\nbbpt8_RW_9 full passage:\n', q.passage);
      }
    }

if (fixed > 0) {
  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  console.log('\nSaved. Fixed:', fixed);
}
