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
const NOISE_LINE = /^(Bluebook|Section|Directions|Highlights|Calculator|Reference|College Bored|\d+%|Answer Preview|Student-produced|Show Keypad)/i;

function cleanText(s) {
  return s.replace(/[|[\]]/g, '').replace(/\s+/g, ' ').trim();
}

function parseChoicesFromText(text) {
  const choices = {};
  const symChoices = [];
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  for (const line of lines) {
    // Standard: A) text or A. text
    const stdM = line.match(/^[|[]?\s*([A-D])[.)\]]\s+(.+)/);
    if (stdM) { choices[stdM[1]] = cleanText(stdM[2]); continue; }
    // Parenthesized: (A) text or (A) text
    const parenM = line.match(/^[|[]?\s*\(([A-D])\)\s*(.+)/);
    if (parenM) { choices[parenM[1]] = cleanText(parenM[2]); continue; }
    // Symbol choices: @, ®, © with optional ) and required space after
    const symM = line.match(/^[|[]?\s*[@\u00ae\u00a9][)\]]?\s+(.+)/);
    if (symM) {
      const parts = symM[1].split(/\s*[|]\s*/).map(p => cleanText(p)).filter(p => p.length > 1);
      parts.forEach(p => symChoices.push(p));
      continue;
    }
    // Lone choice continuation
    if (symChoices.length > 0 && symChoices.length < 4 && /^[a-z(\-]/.test(line) && line.length < 60) {
      symChoices.push(cleanText(line));
    }
  }
  if (Object.keys(choices).length < 2 && symChoices.length >= 2) {
    ['A','B','C','D'].forEach((l, i) => { if (symChoices[i]) choices[l] = symChoices[i]; });
  }
  return choices;
}
function parseQuestions(text, testId, section) {
  const questions = [];
  const pages = text.split('--- PAGE ');

  for (let pageIdx = 0; pageIdx < pages.length; pageIdx++) {
    const page = pages[pageIdx];

    // Get question number from footer
    let qNum = null;
    const footerM = page.match(/Question\s+(\d{1,2})\s+of\s+(?:22|27)/i);
    if (footerM) qNum = parseInt(footerM[1]);
    if (!qNum) {
      const lineM = page.match(/(?:^|\n)\s*(\d{1,2})\s*[|[]/m);
      if (lineM) qNum = parseInt(lineM[1]);
    }
    if (!qNum || qNum < 1 || qNum > 44) continue;

    let passage = '', stem = '', choices = {};

    if (section === 'RW' && page.includes('--- LEFT ---')) {
      // Column-split format: LEFT = passage, RIGHT = question + choices
      const leftMatch = page.match(/--- LEFT ---([\s\S]*?)--- RIGHT ---/);
      const rightMatch = page.match(/--- RIGHT ---([\s\S]*)$/);
      const leftText = leftMatch ? leftMatch[1] : '';
      const rightText = rightMatch ? rightMatch[1] : '';

      // Clean passage from left column — strip OCR noise
      passage = leftText.split(/\r?\n/)
        .map(l => l.trim())
        .filter(l => {
          if (!l || l.length < 3) return false;
          if (NOISE_LINE.test(l)) return false;
          if (/^[|.\-_=~]+$/.test(l)) return false;
          if (/^[m\d][\d)\]\s]+$/.test(l)) return false; // "m1) cy)" junk
          if (/^[zal\s\d)]+$/.test(l)) return false;     // "zal 4)" junk
          if (/^[|\[\]CT©®@\s]+$/.test(l)) return false; // symbol-only lines
          return true;
        })
        .join(' ')
        .replace(/\s*[|]\s*/g, ' ')   // remove pipe separators
        .replace(/\s*,\s*,/g, ',')     // double commas
        .replace(/^[m\d][\d)\]\s]+/g, '') // strip "m1) cy)" type prefixes
        .replace(/^[zal\s\d).]+/g, '')  // strip "zal 4)" type prefixes
        .replace(/^[a-z]{1,4}\)\s*/g, '') // strip remaining short OCR prefix like "cy)"
        .replace(/\s+/g, ' ')
        .trim();

      // Extract stem and choices from right column
      const rightLines = rightText.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
      const stemLines = [];
      for (const line of rightLines) {
        if (NOISE_LINE.test(line)) continue;
        if (/^[=\u00a3\d%\s\u00a9\u00ae@x&:£.\-]+$/.test(line)) continue; // header noise
        if (/^\d{1,2}\s*[|[]/.test(line)) continue;
        if (/Mark for Review/i.test(line)) continue;
        if (/Question\s+\d+\s+of\s+\d+/i.test(line)) continue;
        if (/^[@\u00ae\u00a9][)\]]/.test(line) || /^[A-D][)\]]/.test(line)) break;
        // Skip lines that are mostly symbols/noise or very short OCR fragments
        const clean = line.replace(/[^a-zA-Z\s]/g, '').trim();
        if (clean.length < 4) continue;
        // Skip single short words that are toolbar OCR artifacts (tile, fa, ae, etc.)
        if (clean.split(/\s+/).length === 1 && clean.length < 6) continue;
        stemLines.push(line);
      }
      stem = stemLines.join(' ').replace(/\s+/g, ' ').trim();
      choices = parseChoicesFromText(rightText);

    } else {
      // Single-column format (Math)
      const lines = page.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
      const stemLines = [];
      let choiceSection = false;

      for (const line of lines) {
        if (NOISE_LINE.test(line)) continue;
        if (/^\d+\s*---/.test(line)) continue;
        if (/Question\s+\d+\s+of\s+\d+/i.test(line)) continue;
        if (/^\d{1,2}\s*[|[]/.test(line)) continue; // question number line
        if (/Mark for Review/i.test(line)) continue;
        // Detect start of choices
        if (/^[|[]?\s*[@\u00ae\u00a9][)\]]/.test(line) || /^[|[]?\s*[A-D][)\]]\s+\S/.test(line)) {
          choiceSection = true;
        }
        if (!choiceSection) stemLines.push(line);
      }

      stem = stemLines
        .filter(l => !/^[=\u00a3\d%\s\u00a9\u00ae@x&:.\-]+$/.test(l))
        .filter(l => { const c = l.replace(/[^a-zA-Z\s]/g,'').trim(); return c.length >= 4; })
        .join(' ').replace(/\s+/g,' ').trim();

      choices = parseChoicesFromText(page);
    }

    if (section === 'Math') {
      const qText = (stem || passage).replace(/\s+/g, ' ').trim();
      if (qText.length > 5) {
        questions.push({
          id: testId+'_'+section+'_'+qNum, num: qNum,
          text: qText, passage: '', choices,
          answer: null, explanation: null, domain: 'math', testId, section,
          spr: Object.keys(choices).length < 2
        });
      }
    } else {
      if (passage.length > 5 || stem.length > 5) {
        questions.push({
          id: testId+'_'+section+'_'+qNum, num: qNum,
          text: stem || 'See passage', passage, choices,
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
