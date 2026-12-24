// _coverage_check.js — Check answer/explanation coverage gaps and per-test breakdown
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

let totalQ = 0, withAnswer = 0, withExp = 0, noAnswer = 0;
const noAnswerByTest = {}, noAnswerSPR = [], noAnswerMCQ = [];

for (const [testId, t] of Object.entries(qb)) {
  for (const [sec, mods] of Object.entries(t.modules)) {
    for (const q of mods) {
      totalQ++;
      if (q.explanation) withExp++;
      if (q.answer) { withAnswer++; }
      else {
        noAnswer++;
        const key = `${testId}_${sec}`;
        noAnswerByTest[key] = (noAnswerByTest[key] || 0) + 1;
        if (q.spr) noAnswerSPR.push({ id: q.id, text: q.text.slice(0, 80) });
        else noAnswerMCQ.push({ id: q.id, choices: Object.keys(q.choices||{}).length, text: q.text.slice(0, 80) });
      }
    }
  }
}

console.log('\n=== Coverage Summary ===');
console.log(`Total:       ${totalQ}`);
console.log(`Answers:     ${withAnswer} (${Math.round(withAnswer/totalQ*100)}%)`);
console.log(`Explanations:${withExp} (${Math.round(withExp/totalQ*100)}%)`);
console.log(`No answer:   ${noAnswer}`);

console.log('\n=== No-answer MCQ (should be 0 — these can be inferred) ===');
if (noAnswerMCQ.length === 0) console.log('  ✓ None');
else for (const q of noAnswerMCQ) console.log(`  ${q.id} (${q.choices} choices): ${q.text}`);

console.log('\n=== No-answer SPR (expected for tests 1-3, no answer key PDFs) ===');
const sprByTest = {};
for (const q of noAnswerSPR) {
  const test = q.id.split('_')[0];
  sprByTest[test] = (sprByTest[test] || 0) + 1;
}
for (const [t, n] of Object.entries(sprByTest).sort()) console.log(`  ${t}: ${n} SPR questions without answer`);

console.log('\n=== Per-test answer coverage ===');
for (const [testId, t] of Object.entries(qb)) {
  let tTotal = 0, tAnswered = 0;
  for (const mods of Object.values(t.modules)) for (const q of mods) { tTotal++; if (q.answer) tAnswered++; }
  const pct = Math.round(tAnswered/tTotal*100);
  const bar = pct === 100 ? '✓' : pct >= 90 ? '~' : '⚠';
  console.log(`  ${bar} ${testId}: ${tAnswered}/${tTotal} (${pct}%)`);
}
