// _answer_sense_check.js — Check answer plausibility against question type and choices
// Flags answers that look wrong based on question stem patterns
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
  if (!q.answer || q.spr) return;
  const choices = q.choices || {};
  const answerText = (choices[q.answer] || '').trim();
  const text = (q.text || '').toLowerCase();
  const exp = (q.explanation || '').toLowerCase();

  // ── Grammar/conventions questions ────────────────────────────────────────
  // "conforms to the conventions of Standard English" — answer should be a short phrase
  // Exception: bbpt11_RW_15/16 are "notes" style questions with full-sentence choices
  const GRAMMAR_LONG_ALLOWLIST = new Set(['bbpt11_RW_15','bbpt11_RW_16','bbpt2_RW_18','bbpt2_RW_20']);
  if (/conforms to the conventions of standard english/i.test(q.text) && !GRAMMAR_LONG_ALLOWLIST.has(q.id)) {
    if (answerText.length > 80)
      flag(q.id, 'GRAMMAR_LONG_ANSWER', `Grammar question but answer choice is very long (${answerText.length} chars): "${answerText.slice(0,80)}"`);
  }

  // ── "most logical and precise word" — answer should be 1-3 words ─────────
  if (/most logical and precise word or phrase/i.test(q.text)) {
    if (answerText.length > 40)
      flag(q.id, 'WORD_CHOICE_LONG', `Word choice question but answer is long: "${answerText.slice(0,60)}"`);
  }

  // ── Explanation mentions a specific answer letter prominently ─────────────
  // Check for "option A", "choice B", "(C)", "answer is C" patterns
  const expAnswerMatch = exp.match(/\b(?:option|choice|answer)\s+(?:is\s+)?([a-d])\b|\(([a-d])\)\s+is\s+correct|\bcorrect\s+(?:answer\s+)?(?:is\s+)?\(?([a-d])\)?/i);
  if (expAnswerMatch) {
    const expLetter = (expAnswerMatch[1] || expAnswerMatch[2] || expAnswerMatch[3] || '').toUpperCase();
    if (expLetter && expLetter !== q.answer)
      flag(q.id, 'EXP_LETTER_MISMATCH', `answer=${q.answer} but explanation references "${expLetter}": "${exp.slice(exp.search(/option|choice|answer.*[a-d]/i), exp.search(/option|choice|answer.*[a-d]/i)+60)}"`);
  }

  // ── Check answer choice text doesn't contain obvious OCR garbage ──────────
  if (/\b(eee+|sss+|nnn+)\b/i.test(answerText))
    flag(q.id, 'GARBAGE_ANSWER_TEXT', `Answer choice ${q.answer} has garbage: "${answerText.slice(0,80)}"`);

  if (/\[split\/corrupted\]/i.test(answerText))
    flag(q.id, 'CORRUPTED_ANSWER', `Answer choice ${q.answer} is [split/corrupted]`);

  // ── SPR answer sanity: numeric answers should be reasonable numbers ────────
  if (q.spr && q.answer) {
    const num = parseFloat(q.answer);
    if (!isNaN(num) && (num > 100000 || num < -10000))
      flag(q.id, 'SPR_EXTREME_VALUE', `SPR answer seems extreme: ${q.answer}`);
  }
});

// Also check: for every question with an explanation, does the explanation
// mention the correct answer choice text (or at least the letter)?
each((q, sec) => {
  if (!q.answer || q.spr || !q.explanation) return;
  const choices = q.choices || {};
  const answerText = (choices[q.answer] || '').trim().toLowerCase();
  const exp = q.explanation.toLowerCase();

  // If explanation is very short it may be wrong/placeholder
  if (q.explanation.trim().length < 50)
    flag(q.id, 'SHORT_EXPLANATION', `Explanation is very short (${q.explanation.trim().length} chars): "${q.explanation.trim()}"`);

  // If explanation doesn't mention the answer letter at all (for MCQ)
  // and doesn't mention key words from the answer choice — possible mismatch
  const answerLetter = q.answer.toLowerCase();
  const hasLetter = new RegExp(`\\b${answerLetter}\\b|\\(${answerLetter}\\)|option ${answerLetter}|choice ${answerLetter}`).test(exp);
  // Only flag if explanation is substantial and never references the answer
  if (!hasLetter && q.explanation.trim().length > 100 && answerText.length > 10) {
    // Check if at least some words from the answer appear in explanation
    const answerWords = answerText.split(/\s+/).filter(w => w.length > 5);
    const anyWordInExp = answerWords.some(w => exp.includes(w));
    if (!anyWordInExp)
      flag(q.id, 'EXP_NO_ANSWER_REF', `Explanation never references answer ${q.answer} or its text`);
  }
});

// Print
const byCategory = {};
for (const iss of issues) {
  if (!byCategory[iss.cat]) byCategory[iss.cat] = [];
  byCategory[iss.cat].push(iss);
}

console.log('\n╔══════════════════════════════════════════════════════╗');
console.log('║    AllaML SAT — Answer Sense Check                  ║');
console.log('╚══════════════════════════════════════════════════════╝\n');

let total = 0;
for (const [cat, list] of Object.entries(byCategory).sort()) {
  console.log(`\n── ${cat} (${list.length}) ${'─'.repeat(Math.max(0, 50 - cat.length - String(list.length).length))}`);
  for (const iss of list) {
    console.log(`  ${iss.id}: ${iss.detail}`);
  }
  total += list.length;
}

console.log(`\n${'═'.repeat(56)}`);
console.log(`TOTAL: ${total} issues across ${Object.keys(byCategory).length} categories`);
fs.writeFileSync('_answer_sense.txt', issues.map(i => `[${i.cat}] ${i.id}: ${i.detail}`).join('\n'));
console.log('Written to _answer_sense.txt');
