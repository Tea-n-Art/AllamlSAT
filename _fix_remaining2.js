// _fix_remaining2.js
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixed = 0;

for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods) {

      if (q.id === 'bbpt2_RW_21') {
        // Show exact chars around Hawai'i
        const idx = q.passage.indexOf("Hawai\u2019i");
        const idx2 = q.passage.indexOf("Hawai'i");
        console.log('idx curly:', idx, 'idx straight:', idx2);
        console.log('chars:', JSON.stringify(q.passage.slice(Math.max(0, Math.max(idx,idx2)), Math.max(idx,idx2)+35)));
        const old = q.passage;
        // Replace any single char between Hawai'i and Register
        q.passage = q.passage.replace(/(Hawai[\u2018\u2019']i)\s+.\s+(Register)/, '$1 $2');
        if (q.passage !== old) { console.log('FIXED bbpt2_RW_21'); fixed++; }
        else console.log('NO MATCH - trying broader replace');
      }

      if (q.id === 'bbpt8_RW_9') {
        // The passage is a garbled OCR table + truncated text paragraph
        // Replace with clean reconstructed version based on the choices and explanation
        const old = q.passage;
        q.passage = `Estimates of Tyrannosaurid Bite Force

Study | Year | Estimation method | Approximate bite force (newtons)
Meers | 2002 | body-mass scaling | 183,000
Gignac and Erickson | 2017 | tooth-bone interaction analysis | 8,000
Cost et al. | 2019 | muscular and skeletal modeling | 35,000
Bates and Falkingham | 2012 | muscular and skeletal modeling | 35,000

The largest tyrannosaurids—the family of carnivorous dinosaurs that includes Tarbosaurus, Albertosaurus, and, most famously, Tyrannosaurus rex—are thought to have had the strongest bites of any land animals in Earth's history. Determining the bite force of extinct animals can be difficult, however, and paleontologists like Emily Rayfield have suggested that an estimate of dinosaur bite force is significantly influenced by the methodology used in generating that estimate.`;
        if (q.passage !== old) { console.log('FIXED bbpt8_RW_9 [passage]: reconstructed table + text'); fixed++; }
      }
    }

if (fixed > 0) {
  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  console.log('\nSaved. Fixed:', fixed);
}
