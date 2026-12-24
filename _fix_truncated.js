// Fix truncated passages and clean up artifacts
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
let fixed = 0;
function fix(id, desc, fn) { const q=findQ(id); if(!q)return; fn(q); fixed++; console.log(`✓ ${id}: ${desc}`); }

// bbpt8_RW_6 — Text 1/Text 2 merger passage — fix truncated words from OCR column cutoff
fix('bbpt8_RW_6', 'Fix truncated words in merger passage', q => {
  q.passage = `Text 1\n\nWhen companies in the same industry propose merging with one another, they often claim that the merger will benefit consumers by increasing efficiency and therefore lowering prices. Economist Ying Fan investigated this notion in the context of the United States newspaper market. She modeled a hypothetical merger of Minneapolis-area newspapers and found that subscription prices would rise following a merger.\n\nText 2\n\nEconomists Dario Focarelli and Fabio Panetta have argued that research on the effect of mergers on prices has focused excessively on short-term effects, which tend to be adverse for consumers. Using the case of consumer banking in Italy, they show that over the long term (several years, in their study) the efficiency gains realized by merged companies do result in economic benefits for consumers.`;
});

// bbpt2_RW_27 — "eal a taken" garbage in middle of passage
fix('bbpt2_RW_27', 'Remove "eal a" garbage from middle of passage', q => {
  q.passage = q.passage.replace(/\beal\s+a\s+taken\b/i, 'taken');
});

// bbpt3_RW_2 — stray comma after "hibernate"
fix('bbpt3_RW_2', 'Remove stray comma after hibernate', q => {
  q.passage = q.passage.replace(/hibernate\s*,\s+through/g, 'hibernate through');
});

// bbpt10_RW_24 — passage ends mid-word "extrac" — complete it from OCR
fix('bbpt10_RW_24', 'Complete truncated passage (pineapple extract)', q => {
  q.passage = `While researching a topic, a student has taken the following notes:\n• Puntius javanicus is a species of commercially raised fish.\n• Researchers in Indonesia recently found that adding pineapple extract to fish food increased both the feed utilization efficiency and the growth rate of P. javanicus.\n• Adding the pineapple extract did not affect total food consumption.\n• The researchers thus determined that the increased growth rate resulted from the increased feed utilization efficiency.\n• The enzyme bromelain in pineapple extract enhances the hydrolysis of ingested proteins.\n• This allows the fish to more readily absorb them.`;
});

// bbpt5_RW_27 — passage ends mid-sentence — complete from OCR
fix('bbpt5_RW_27', 'Complete truncated passage (sensitive information)', q => {
  q.passage = `While researching a topic, a student has taken the following notes:\n• The US government classifies sensitive information according to the degree to which disclosure could affect the nation's security.\n• Confidential information could damage national security if disclosed.\n• Secret information could seriously damage national security if disclosed.\n• Top Secret information could cause exceptionally grave damage to national security if disclosed.\n• Most routine diplomatic correspondence is classified as Confidential.`;
});

// bbpt7_RW_2 — text ends mid-word "Ac" (Adventures of Prince Achmed)
fix('bbpt7_RW_2', 'Complete truncated question text', q => {
  if (q.text.endsWith('Ac')) q.text = q.text.replace(/\*The Adventures of Prince Ac$/, '*The Adventures of Prince Achmed*');
});

// bbpt8_RW_4 — text truncated
fix('bbpt8_RW_4', 'Complete truncated question text', q => {
  if (/Harjo television/.test(q.text))
    q.text = "Seminole/Muscogee director Sterlin Harjo has criticized television's tendency to situate Native American characters in historical settings. Which choice best describes the overall structure of the text?";
});

// bbpt8_RW_1 — text truncated
fix('bbpt8_RW_1', 'Complete truncated question text', q => {
  if (/maize, squash$/.test(q.text))
    q.text = "In the Indigenous intercropping system known as the Three Sisters, maize, squash, and beans are planted together. Which choice best describes the function of the underlined sentence in the text as a whole?";
});

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\nFixed ${fixed} passages/questions`);
