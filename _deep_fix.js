// _deep_fix.js — Fix all 16 issues found by deep audit
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixes = 0;

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}
function fix(id, desc, fn) {
  const q = findQ(id);
  if (!q) { console.log(`  SKIP ${id}`); return; }
  fn(q); fixes++;
  console.log(`  ✓ ${id}: ${desc}`);
}

// Helper: strip known garbage prefixes from a passage string
function stripPrefix(s) {
  return s
    .replace(/^(rad\s+[a-z\]]{0,3}\s*\n?|rag\s+[a-z\]]{0,3}\s*\n?)/i, '')
    .replace(/^(fag\]\s*[a-z\]]{0,3}\s*\n?)/i, '')
    .replace(/^(mal\s*a\]\s*\n?|One\s*\n\s*dl\s+[a-z]+\s*\n)/i, '')
    .replace(/^(al\s+et\)\s*\n?|ad\s+re\s*\n?)/i, '')
    .replace(/^(——\s*\n\s*a\s*\n\s*)/i, '')
    .trim();
}

console.log('\n=== Applying deep audit fixes ===\n');

// ── Passage prefix garbage — strip prefix, keep real content ──────────────

fix('bbpt3_RW_12', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

fix('bbpt5_RW_9', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

fix('bbpt5_RW_16', 'Strip garbage prefix (One/dl ea) from passage', q => {
  q.passage = q.passage.replace(/^One\s*\ndl\s+ea\s*\n/i, '').trim();
});

fix('bbpt5_RW_17', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

fix('bbpt6_RW_6', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

fix('bbpt6_RW_7', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

// bbpt6_RW_16 — OCR shows passage is about medieval Europe bathing, not pinhole camera
// The passage in the question bank has wrong content (pinhole camera is a different question)
fix('bbpt6_RW_16', 'Replace wrong passage with correct OCR passage (medieval bathing)', q => {
  q.passage = "The people of medieval Europe have traditionally been seen as uninterested in cleanliness and hygiene, but modern research has shown that this is largely a myth. According to historian Eleanor Janega, most medieval towns in Europe had at least one public bathhouse, which often offered both full-immersion baths and—more affordably—steam baths. While such amenities were available mainly to town dwellers, regular bathing in rivers and streams or daily sponge baths at home were common practices throughout medieval Europe.";
  q.text = "Which choice best describes the function of the underlined portion?";
});

fix('bbpt6_RW_17', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

fix('bbpt6_RW_18', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

fix('bbpt6_RW_19', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

fix('bbpt6_RW_20', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

fix('bbpt6_RW_21', 'Strip garbage prefix from passage', q => {
  q.passage = stripPrefix(q.passage);
});

fix('bbpt6_RW_25', 'Strip garbage prefix (mal a]) from passage', q => {
  q.passage = q.passage.replace(/^mal\s*a\]\s*\n?/i, '').trim();
});

fix('bbpt9_RW_24', 'Strip garbage prefix from passage', q => {
  // OCR shows "a\n" prefix before "While researching a topic"
  q.passage = q.passage.replace(/^a\s*\n/i, '').trim();
});

// bbpt10_RW_6 — empty passage, OCR shows it's about jazz tap dance
fix('bbpt10_RW_6', 'Add missing passage (jazz tap dance)', q => {
  q.passage = "Jazz tap is a dance form that was first developed in African American communities. Jazz tap was heavily influenced by jazz music, which became widely popular in the United States in the 1920s. Tap dancers were inspired by jazz music's quick rhythms and by the way jazz musicians would make up melodies as they played. As jazz music continued to develop in the 1930s and 1940s, jazz tap evolved with it. Because of jazz music's influence, jazz tap quickly developed into a dance form that was very different from earlier styles of tap dance.";
});

// bbpt7_Math_14 — text has "dl bs set Sy 7 • If you find more than one gt + ky = 3 correct answer..."
// OCR shows: system of equations gt + ky = 3, g and k are constants, infinitely many solutions, find g/k
fix('bbpt7_Math_14', 'Fix garbled question text (system of equations, g/k)', q => {
  q.text = "In the given system of equations, g and k are constants. The system has infinitely many solutions. What is the value of g/k?";
  // The system is: 2/(7) - 2 and gt + ky = 3 — OCR is unclear on first equation
  // Keep existing answer=3 (from answer key)
  q.spr = true;
});

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\n✓ Applied ${fixes} fixes`);
