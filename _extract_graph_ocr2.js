// Extract LEFT column context for graph questions - search broader area
const fs = require('fs');
const path = require('path');
const OCR_DIR = 'ocr_text';

function getFile(testNum, section) {
  const files = fs.readdirSync(OCR_DIR);
  const pat = new RegExp(`BBPT#${testNum}\\s+${section}`, 'i');
  return files.find(f => pat.test(f));
}

function extractAround(text, searchStr, before=2000, after=500) {
  const idx = text.indexOf(searchStr);
  if (idx < 0) return null;
  return text.slice(Math.max(0, idx - before), idx + after);
}

// bbpt5_RW_11 - "data from the graph" about national parks
const f5 = getFile(5, 'R&W');
const t5 = fs.readFileSync(path.join(OCR_DIR, f5), 'utf8');
console.log('\n=== bbpt5_RW_11 (national parks graph) ===');
// Find the LEFT column for this question
const ctx5 = extractAround(t5, 'data from the graph\nto\ncomplete the text', 3000, 200);
if (ctx5) console.log(ctx5);
else {
  // Try alternate
  const ctx5b = extractAround(t5, 'national parks', 500, 2000);
  console.log(ctx5b || 'NOT FOUND');
}

// bbpt7_RW_11 - ignoble trait candidates
const f7 = getFile(7, 'R&W');
const t7 = fs.readFileSync(path.join(OCR_DIR, f7), 'utf8');
console.log('\n=== bbpt7_RW_11 (ignoble trait graph) ===');
const ctx7 = extractAround(t7, 'ignoble', 500, 3000);
console.log(ctx7 || 'NOT FOUND');

// bbpt8_RW_8 - Charles and Stephens voting graph
const f8 = getFile(8, 'R&W');
const t8 = fs.readFileSync(path.join(OCR_DIR, f8), 'utf8');
console.log('\n=== bbpt8_RW_8 (voting probability graph) ===');
const ctx8 = extractAround(t8, 'Charles and Stephens', 2000, 500);
console.log(ctx8 || 'NOT FOUND');

// bbpt3_RW_15 - voter turnout graph (Charles and Stephens)
const f3 = getFile(3, 'R&W');
const t3 = fs.readFileSync(path.join(OCR_DIR, f3), 'utf8');
console.log('\n=== bbpt3_RW_15 (voter turnout graph) ===');
const ctx3 = extractAround(t3, 'Charles and Stephens', 2000, 500);
console.log(ctx3 || 'NOT FOUND');

// bbpt4_RW_10 - organic farms bar chart
console.log('\n=== bbpt4_RW_10 (organic farms bar chart) ===');
const ctx4 = extractAround(t5.replace(t5, fs.readFileSync(path.join(OCR_DIR, getFile(4,'R&W')), 'utf8')), 'Organic', 500, 2000);
const t4 = fs.readFileSync(path.join(OCR_DIR, getFile(4, 'R&W')), 'utf8');
const ctx4b = extractAround(t4, 'Organic', 200, 3000);
console.log(ctx4b || 'NOT FOUND');

// bbpt1_RW_10 - manganese/calcium ratio graph
const f1 = getFile(1, 'R&W');
const t1 = fs.readFileSync(path.join(OCR_DIR, f1), 'utf8');
console.log('\n=== bbpt1_RW_10 (manganese/calcium ratio graph) ===');
const ctx1 = extractAround(t1, 'Manganese', 200, 3000);
console.log(ctx1 || extractAround(t1, 'manganese', 200, 3000) || 'NOT FOUND');

// bbpt11_RW_10 - animal drawings bar chart
const f11 = getFile(11, 'R&W');
const t11 = fs.readFileSync(path.join(OCR_DIR, f11), 'utf8');
console.log('\n=== bbpt11_RW_10 (animal drawings bar chart) ===');
const ctx11 = extractAround(t11, 'Percent of Drawings', 200, 2000);
console.log(ctx11 || 'NOT FOUND');
