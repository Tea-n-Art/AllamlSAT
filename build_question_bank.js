'use strict';
// build_question_bank.js — builds question_bank.json from OCR text files
// Step 1: python ocr_pdfs.py   (run once, creates ocr_text/*.txt)
// Step 2: node build_question_bank.js

const fs = require('fs');
const path = require('path');

const DATA_DIR = __dirname;
const OCR_DIR = path.join(DATA_DIR, 'ocr_text');
const OUTPUT = path.join(DATA_DIR, 'question_bank.json');

if (!fs.existsSync(OCR_DIR)) {
  console.error('ocr_text/ not found. Run: python ocr_pdfs.py first.');
  process.exit(1);
}

// ── Parse questions from OCR text ────────────────────────────────────────────
function parseQuestions(text, testId, section) {
  const questions = [];
  const pages = text.split('--- PAGE ');

  for (let pageIdx = 0; pageIdx < pages.length; pageIdx++) {
    const page = pages[pageIdx];

    // Get question number from footer "Question N of 22/27" or from "N |" at line start
    let qNum = null;
    const footerM = page.match(/Question\s+(\d{1,2})\s+of\s+(?:22|27)/i);
    if (footerM) qNum = parseInt(footerM[1]);
    if (!qNum) {
      const lineM = page.match(/(?:^|\n)\s*(\d{1,2})\s*[|[]/m);
      if (lineM) qNum = parseInt(lineM[1]);
    }
    if (!qNum || qNum < 1 || qNum > 44) continue;

    // OCR choice symbols: @) = A, ®) = B, ©) = C, ®) = D (second ®)
    // Also standard A) B) C) D) or | A) text |
    // Extract all choices from the full page text
    const choices = {};
    // Standard letter choices
    const stdRe = /(?:^|\n|[|[])\s*([A-D])[.)\]]\s+([^\n@®©|[\]]{3,80})/g;
    let m;
    while ((m = stdRe.exec(page)) !== null) {
      if (!choices[m[1]]) choices[m[1]] = m[2].trim();
    }
    // OCR symbol choices — extract in order of appearance
    const symRe = /[|[]?\s*(@|\u00ae|\u00a9)\)\s*([^\n@®©|[\]]{3,80})/g;
    const symChoices = [];
    while ((m = symRe.exec(page)) !== null) {
      symChoices.push(m[2].replace(/[|[\]]+$/, '').trim());
    }
    // Map symbols to A/B/C/D in order if standard choices not found
    if (Object.keys(choices).length < 2 && symChoices.length >= 2) {
      ['A','B','C','D'].forEach((l, i) => { if (symChoices[i]) choices[l] = symChoices[i]; });
    }

    // Find the question stem — look for common SAT question patterns
    const stemPatterns = [
      /Which choice completes the text[^?]*\?/i,
      /Which choice most logically[^?]*\?/i,
      /Which choice best[^?]*\?/i,
      /Which finding[^?]*\?/i,
      /Which quotation[^?]*\?/i,
      /Which sentence[^?]*\?/i,
      /Which revision[^?]*\?/i,
      /Which transition[^?]*\?/i,
      /What is the[^?]*\?/i,
      /What does[^?]*\?/i,
      /According to[^?]*\?/i,
      /Based on[^?]*\?/i,
    ];
    let stem = '';
    for (const pat of stemPatterns) {
      const sm = page.match(pat);
      if (sm) { stem = sm[0].trim(); break; }
    }

    // Passage = everything before the question stem (or before Mark for Review)
    let passage = '';
    let stemIdx = stem ? page.indexOf(stem) : -1;
    const markIdx = page.search(/mark for review/i);
    const passageEnd = stemIdx > 0 ? stemIdx : (markIdx > 0 ? markIdx : -1);
    if (passageEnd > 0) {
      passage = page.slice(0, passageEnd)
        .replace(/--- PAGE \d+ ---/g, '')
        .replace(/Bluebook[^\n]*/gi, '')
        .replace(/Section[^\n]*/gi, '')
        .replace(/Directions[^\n]*/gi, '')
        .replace(/\d+%[^\n]*/g, '')
        .replace(/College Bored[^\n]*/gi, '')
        .replace(/[|[\]]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    }

    // For Math: no passage, just the question text after Mark for Review
    if (section === 'Math') {
      const afterMark = markIdx >= 0 ? page.slice(markIdx) : page;
      // Remove choice lines from question text
      const qText = afterMark
        .replace(/[|[]?\s*[@®©][)\]][^\n]*/g, '')
        .replace(/[|[]?\s*[A-D][)\]][^\n]*/g, '')
        .replace(/Mark for Review/gi, '')
        .replace(/Bluebook[^\n]*/gi, '')
        .replace(/Section[^\n]*/gi, '')
        .replace(/Directions[^\n]*/gi, '')
        .replace(/Calculator[^\n]*/gi, '')
        .replace(/Reference[^\n]*/gi, '')
        .replace(/College Bored[^\n]*/gi, '')
        .replace(/Question \d+ of \d+[^\n]*/gi, '')
        .replace(/\d+%[^\n]*/g, '')
        .replace(/[|[\]]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (qText.length > 5) {
        questions.push({
          id: testId + '_' + section + '_' + qNum,
          num: qNum, text: qText, passage: '', choices,
          answer: null, explanation: null, domain: 'math', testId, section,
          spr: Object.keys(choices).length < 2
        });
      }
    } else {
      // RW: passage + stem
      const fullStem = stem || 'See passage';
      if (passage.length > 5 || fullStem.length > 5) {
        questions.push({
          id: testId + '_' + section + '_' + qNum,
          num: qNum, text: fullStem, passage, choices,
          answer: null, explanation: null, domain: 'rw', testId, section
        });
      }
    }
  }

  const byNum = {};
  for (const q of questions) byNum[q.num] = q;
  return Object.values(byNum).sort((a, b) => a.num - b.num);
}

// ── Parse answer key from OCR text ───────────────────────────────────────────
function parseAnswerKey(text) {
  const answers = {};
  // Format: "QUESTION N" then within ~300 chars "Choice X is the best answer"
  const re = /QUESTION\s+(\d+)[\s\S]{0,300}?Choice\s+([A-D])\s+is\s+the\s+best\s+answer/gi;
  let m;
  while ((m = re.exec(text)) !== null) {
    const num = parseInt(m[1]);
    if (num >= 1 && num <= 98) answers[num] = m[2].toUpperCase();
  }
  return answers;
}

// ── Main ──────────────────────────────────────────────────────────────────────
function main() {
  const bank = {};
  let totalQ = 0, totalA = 0;

  const ocrFiles = fs.readdirSync(OCR_DIR).filter(f => f.endsWith('.txt')).sort();

  // First pass: questions
  for (const file of ocrFiles) {
    if (/answers|scoring/i.test(file)) continue;
    const testMatch = file.match(/BBPT#(\d+)/i);
    if (!testMatch) continue;
    const isMath = /math/i.test(file);
    const isRW = /r&w|reading|writing/i.test(file);
    if (!isMath && !isRW) continue;

    const testNum = parseInt(testMatch[1]);
    const testId = 'bbpt' + testNum;
    const section = isMath ? 'Math' : 'RW';

    console.log('Parsing: ' + file);
    const text = fs.readFileSync(path.join(OCR_DIR, file), 'utf8');
    const questions = parseQuestions(text, testId, section);
    console.log('  -> ' + questions.length + ' questions');

    if (!bank[testId]) bank[testId] = { testId, testNum, modules: {} };
    bank[testId].modules[section] = questions;
    totalQ += questions.length;
  }

  // Second pass: answer keys
  for (const file of ocrFiles) {
    if (!/answers/i.test(file)) continue;
    const numMatch = file.match(/(\d+)/);
    if (!numMatch) continue;
    const testId = 'bbpt' + numMatch[1];
    if (!bank[testId]) continue;

    console.log('Answer key: ' + file);
    const text = fs.readFileSync(path.join(OCR_DIR, file), 'utf8');
    const answers = parseAnswerKey(text);
    console.log('  -> ' + Object.keys(answers).length + ' answers found');

    for (const section of Object.keys(bank[testId].modules)) {
      for (const q of bank[testId].modules[section]) {
        if (answers[q.num]) { q.answer = answers[q.num]; totalA++; }
      }
    }
  }

  fs.writeFileSync(OUTPUT, JSON.stringify(bank, null, 2));

  console.log('\n=== Done ===');
  console.log('Questions: ' + totalQ + ' (' + totalA + ' with answers)');
  console.log('Tests: ' + Object.keys(bank).length);
  console.log('Output: ' + OUTPUT);
  console.log('\nNext: git add question_bank.json && git commit && .\\deploy.ps1');
}

main();
