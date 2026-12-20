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
  const pages = text.split(/--- PAGE \d+ ---/);

  for (let pageIdx = 0; pageIdx < pages.length; pageIdx++) {
    const page = pages[pageIdx];
    const lines = page.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);

    // Question number appears as "N | " or "N |" at start of a line
    // e.g. "2 | A Mark for Review" or "12 | [JQ] Mark for Review"
    let qNum = null;
    for (const line of lines) {
      const m = line.match(/^(\d{1,2})\s*[|\[]/);
      if (m) { qNum = parseInt(m[1]); break; }
      // Also handle "Question N of 22" footer format
      const footerM = line.match(/Question\s+(\d{1,2})\s+of\s+(?:22|27)/i);
      if (footerM) { qNum = parseInt(footerM[1]); break; }
    }
    if (!qNum || qNum < 1 || qNum > 44) continue;

    // Find "Mark for Review" line — question text starts after it
    const markIdx = lines.findIndex(l => /mark for review/i.test(l));
    const startIdx = markIdx >= 0 ? markIdx + 1 : 0;

    // OCR maps choice letters to symbols:
    // A -> @)  B -> ®  or (B)  C -> ©  D -> ®  or @)
    // Also standard: A) B) C) D)  or  | @) text |
    const choicePatterns = [
      // Standard: "A) text" or "A. text"
      { re: /^([A-D])[.)\]]\s+(.+)/, letter: m => m[1], text: m => m[2] },
      // OCR artifact: "| @) text |" -> A
      { re: /^[|\[]?\s*@\)\s*(.+?)\s*[|\]]?$/, letter: () => 'A', text: m => m[1] },
      // OCR artifact: "| ® text |" -> B (first ®)
      { re: /^[|\[]?\s*®\)\s*(.+?)\s*[|\]]?$/, letter: () => 'B', text: m => m[1] },
      // OCR artifact: "| © text |" -> C
      { re: /^[|\[]?\s*©\)\s*(.+?)\s*[|\]]?$/, letter: () => 'C', text: m => m[1] },
    ];

    const choices = {};
    const choiceLineIdxs = [];
    for (let i = startIdx; i < lines.length; i++) {
      for (const pat of choicePatterns) {
        const m = lines[i].match(pat.re);
        if (m) {
          const letter = pat.letter(m);
          // For ® which maps to both B and D, use order
          const finalLetter = (letter === 'B' && choices['B']) ? 'D' : letter;
          choices[finalLetter] = pat.text(m).trim();
          choiceLineIdxs.push(i);
          break;
        }
      }
    }

    // Question text: between Mark for Review and first choice line
    const firstChoiceLineIdx = choiceLineIdxs.length > 0 ? choiceLineIdxs[0] : lines.length;
    const qLines = lines.slice(startIdx, firstChoiceLineIdx).filter(l =>
      !/^(Directions|Calculator|Reference|More|Bluebook|College Bored|Section|Module|\d+%|Student-produced|Answer Preview)/i.test(l) &&
      !/^[|\[]?\s*[@®©]\)/.test(l)
    );
    const qText = qLines.join(' ').replace(/\s+/g, ' ').trim();

    if (qText.length > 5 && Object.keys(choices).length >= 2) {
      questions.push({
        id: testId + '_' + section + '_' + qNum,
        num: qNum,
        text: qText,
        choices,
        answer: null,
        explanation: null,
        domain: section === 'Math' ? 'math' : 'rw',
        testId,
        section
      });
    } else if (qText.length > 5) {
      // Student-produced response (no choices)
      questions.push({
        id: testId + '_' + section + '_' + qNum,
        num: qNum,
        text: qText,
        choices: {},
        answer: null,
        explanation: null,
        domain: section === 'Math' ? 'math' : 'rw',
        testId,
        section,
        spr: true
      });
    }
  }

  // Deduplicate by question number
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
