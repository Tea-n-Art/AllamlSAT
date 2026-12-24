// Extract OCR context around graph questions to find chart data
const fs = require('fs');
const path = require('path');

const OCR_DIR = 'ocr_text';

// Map test number to OCR filename
function ocrFile(testNum, section) {
  const files = fs.readdirSync(OCR_DIR);
  const pat = new RegExp(`BBPT#${testNum}\\s+${section}`, 'i');
  return files.find(f => pat.test(f));
}

// Questions we need to find graph data for
const targets = [
  { id: 'bbpt1_RW_10', test: 1, section: 'R&W', qnum: 10 },
  { id: 'bbpt3_RW_15', test: 3, section: 'R&W', qnum: 15 },
  { id: 'bbpt4_RW_10', test: 4, section: 'R&W', qnum: 10 },
  { id: 'bbpt5_RW_11', test: 5, section: 'R&W', qnum: 11 },
  { id: 'bbpt5_RW_12', test: 5, section: 'R&W', qnum: 12 },
  { id: 'bbpt7_RW_10', test: 7, section: 'R&W', qnum: 10 },
  { id: 'bbpt7_RW_11', test: 7, section: 'R&W', qnum: 11 },
  { id: 'bbpt8_RW_8', test: 8, section: 'R&W', qnum: 8 },
  { id: 'bbpt11_RW_10', test: 11, section: 'R&W', qnum: 10 },
];

for (const t of targets) {
  const fname = ocrFile(t.test, t.section);
  if (!fname) { console.log(`\n${t.id}: OCR FILE NOT FOUND`); continue; }
  const text = fs.readFileSync(path.join(OCR_DIR, fname), 'utf8');
  
  // Find the question by number - look for patterns like "10." or "Question 10"
  // The OCR splits LEFT (passage) and RIGHT (question) columns
  // Search for the question number in the RIGHT column section
  const lines = text.split('\n');
  
  // Find lines around this question number
  let found = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^--- RIGHT ---/.test(lines[i])) {
      // Look for question number pattern after RIGHT marker
      for (let j = i; j < Math.min(i + 200, lines.length); j++) {
        if (new RegExp(`^\\s*${t.qnum}[.)\\s]`).test(lines[j]) || 
            new RegExp(`^\\s*${t.qnum}$`).test(lines[j].trim())) {
          found = j;
          break;
        }
      }
      if (found >= 0) break;
    }
  }
  
  console.log(`\n${'='.repeat(60)}`);
  console.log(`${t.id} — ${fname}`);
  if (found < 0) {
    // Try searching whole file for question number
    for (let i = 0; i < lines.length; i++) {
      if (new RegExp(`^\\s*${t.qnum}[.)\\s]`).test(lines[i])) {
        found = i; break;
      }
    }
  }
  
  if (found >= 0) {
    // Show 60 lines before (LEFT column = passage with graph) and 20 after
    const start = Math.max(0, found - 60);
    const end = Math.min(lines.length, found + 20);
    console.log(`(lines ${start}-${end}, question at line ${found})`);
    console.log(lines.slice(start, end).join('\n'));
  } else {
    console.log('Question not found in OCR text');
    // Show a snippet around "data from the graph" or similar
    const idx = text.indexOf('data from the graph');
    if (idx >= 0) {
      const snippet = text.slice(Math.max(0, idx-500), idx+200);
      console.log('Found "data from the graph" at:', snippet);
    }
  }
}
