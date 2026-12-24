// _answer_audit.js — Deep audit of every answer against its question/choices/explanation
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

const issues = [];
function flag(id, cat, detail) { issues.push({ id, cat, detail }); }

function each(fn) {
  for (const t of Object.values(qb))
    for (const [sec, mods] of Object.entries(t.modules))
      for (const q of mods) fn(q, sec);
}

each((q, sec) => {
  const choices = q.choices || {};
  const keys = Object.keys(choices);
  const answer = q.answer;
  const exp = (q.explanation || '').toLowerCase();

  // 1. Answer letter not in choices object
  if (answer && keys.length > 0 && !choices[answer])
    flag(q.id, 'ANSWER_NOT_IN_CHOICES', `answer=${answer}, choice keys=[${keys.join(',')}]`);

  // 2. SPR with letter answer
  if (q.spr && answer && /^[A-D]$/i.test(answer))
    flag(q.id, 'SPR_LETTER_ANSWER', `SPR has letter answer: ${answer}`);

  // 3. Non-SPR with numeric answer
  if (!q.spr && answer && /^\d/.test(answer) && keys.length > 0)
    flag(q.id, 'MCQ_NUMERIC_ANSWER', `MCQ has numeric answer: ${answer}`);

  // 4. Answer exists but choices are empty (non-SPR)
  if (!q.spr && answer && keys.length === 0)
    flag(q.id, 'ANSWER_NO_CHOICES', `Has answer=${answer} but choices={}`);

  // 5. Explanation explicitly names a different answer letter
  if (answer && exp && !q.spr) {
    // Look for "correct answer is X" or "answer is X" or "**X**" at start of explanation
    const m = exp.match(/(?:correct answer is|the answer is|answer:\s*)\*{0,2}([a-d])\b/);
    if (m && m[1].toUpperCase() !== answer.toUpperCase())
      flag(q.id, 'ANSWER_EXP_MISMATCH', `answer=${answer} but explanation says "${m[0].trim()}"`);
  }

  // 6. Choice text for the answer looks like it belongs to a different question
  // (very short answer choice that is just a letter or number — likely OCR artifact)
  if (answer && choices[answer]) {
    const val = choices[answer].trim();
    if (val.length === 1 && /[A-D]/.test(val))
      flag(q.id, 'CHOICE_IS_LETTER', `Choice ${answer} value is just a letter: "${val}"`);
  }

  // 7. All choices identical (duplicate choices)
  if (keys.length > 1) {
    const vals = keys.map(k => (choices[k] || '').trim().toLowerCase());
    if (new Set(vals).size === 1)
      flag(q.id, 'ALL_CHOICES_IDENTICAL', `All ${keys.length} choices have same text: "${vals[0].slice(0,60)}"`);
    else if (new Set(vals).size < vals.length)
      flag(q.id, 'DUPLICATE_CHOICES', `Duplicate choice values detected`);
  }

  // 8. Answer is null but has 4 complete choices and is not SPR
  if (!q.spr && !answer && keys.length === 4)
    flag(q.id, 'MISSING_ANSWER_4_CHOICES', `Has 4 choices but answer=null`);

  // 9. Corrupted choice placeholder still present
  for (const [k, v] of Object.entries(choices)) {
    if ((v || '').includes('[split/corrupted]'))
      flag(q.id, 'CORRUPTED_CHOICE', `Choice ${k} still has [split/corrupted] placeholder`);
    if ((v || '').trim().length === 0)
      flag(q.id, 'EMPTY_CHOICE', `Choice ${k} is empty`);
  }
});

// Print
const byCategory = {};
for (const iss of issues) {
  if (!byCategory[iss.cat]) byCategory[iss.cat] = [];
  byCategory[iss.cat].push(iss);
}

console.log('\n╔══════════════════════════════════════════════════════╗');
console.log('║       AllaML SAT — Answer Deep Audit                ║');
console.log('╚══════════════════════════════════════════════════════╝\n');

let total = 0;
for (const [cat, list] of Object.entries(byCategory).sort()) {
  console.log(`\n── ${cat} (${list.length}) ${'─'.repeat(Math.max(0, 50 - cat.length - String(list.length).length))}`);
  for (const iss of list) {
    const q = (() => { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id === iss.id) return q; })();
    console.log(`  ${iss.id}`);
    console.log(`    ${iss.detail}`);
    if (q && q.choices && Object.keys(q.choices).length > 0)
      console.log(`    choices: ${JSON.stringify(q.choices).slice(0, 120)}`);
    if (q && q.answer) console.log(`    answer: ${q.answer}`);
  }
  total += list.length;
}

console.log(`\n${'═'.repeat(56)}`);
console.log(`TOTAL: ${total} issues across ${Object.keys(byCategory).length} categories`);
fs.writeFileSync('_answer_audit.txt', issues.map(i => `[${i.cat}] ${i.id}: ${i.detail}`).join('\n'));
console.log('Written to _answer_audit.txt');
