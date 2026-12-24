// Generate the Gemini upload document for the 10 unsolvable SPR questions
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const CANNOT_SOLVE = [
  'bbpt1_Math_19',
  'bbpt2_Math_1',
  'bbpt2_Math_15',
  'bbpt3_Math_2',
  'bbpt3_Math_19',
  'bbpt4_Math_16',
  'bbpt5_Math_9',
  'bbpt5_Math_15',
  'bbpt6_Math_6',
  'bbpt6_Math_17',
];

// Map question IDs to their source PDF and page context
const SOURCE_INFO = {
  'bbpt1_Math_19': { pdf: 'Digital SAT BBPT#1 Math', module: 'Module 2', qnum: 19 },
  'bbpt2_Math_1':  { pdf: 'Digital SAT BBPT#2 Math', module: 'Module 1', qnum: 1  },
  'bbpt2_Math_15': { pdf: 'Digital SAT BBPT#2 Math', module: 'Module 2', qnum: 15 },
  'bbpt3_Math_2':  { pdf: 'Digital SAT BBPT#3 Math', module: 'Module 1', qnum: 2  },
  'bbpt3_Math_19': { pdf: 'Digital SAT BBPT#3 Math', module: 'Module 2', qnum: 19 },
  'bbpt4_Math_16': { pdf: 'Digital SAT BBPT#4 Math', module: 'Module 2', qnum: 16 },
  'bbpt5_Math_9':  { pdf: 'Digital SAT BBPT#5 Math', module: 'Module 1', qnum: 9  },
  'bbpt5_Math_15': { pdf: 'Digital SAT BBPT#5 Math', module: 'Module 2', qnum: 15 },
  'bbpt6_Math_6':  { pdf: 'Digital SAT BBPT#6 Math', module: 'Module 1', qnum: 6  },
  'bbpt6_Math_17': { pdf: 'Digital SAT BBPT#6 Math', module: 'Module 2', qnum: 17 },
};

let md = `# SAT Question Bank — Missing SPR Answers

I am building a Digital SAT practice platform. The following 10 math questions have their equations, graphs, or figures missing due to OCR extraction failure from image-based PDFs. I need you to look up each question in the corresponding Bluebook PDF and provide the **exact numeric answer** for each.

Each question is a **Student-Produced Response (SPR)** — the student enters a number, not A/B/C/D.

---

## What I need from you

For each question below, please:
1. Look it up in the specified PDF (College Board Digital SAT Bluebook Practice Test)
2. Solve it
3. Provide the answer in this exact format:

\`\`\`
bbpt1_Math_19: [answer]
bbpt2_Math_1: [answer]
... etc
\`\`\`

---

## Questions

`;

for (const id of CANNOT_SOLVE) {
  const q = findQ(id);
  const src = SOURCE_INFO[id];
  md += `### ${id}\n`;
  md += `**Source:** ${src.pdf} — ${src.module}, Question ${src.qnum}\n\n`;
  md += `**Question text (from OCR — may be garbled):**\n> ${q.text}\n\n`;
  if (q.tableData) md += `**Table data:**\n\`\`\`\n${q.tableData}\n\`\`\`\n\n`;
  if (q.explanation && q.explanation.length > 30 && !q.explanation.includes('cannot be determined')) {
    md += `**Partial explanation (from earlier attempt):**\n> ${q.explanation.slice(0, 400)}\n\n`;
  }
  md += `**Answer needed:** ___\n\n---\n\n`;
}

md += `## Response format

Please respond with just the answers in this format (one per line):

\`\`\`
bbpt1_Math_19: [answer]
bbpt2_Math_1: [answer]
bbpt2_Math_15: [answer]
bbpt3_Math_2: [answer]
bbpt3_Math_19: [answer]
bbpt4_Math_16: [answer]
bbpt5_Math_9: [answer]
bbpt5_Math_15: [answer]
bbpt6_Math_6: [answer]
bbpt6_Math_17: [answer]
\`\`\`

For any question where the answer is a fraction, write it as e.g. \`3/7\`.
For any question where the answer cannot be determined even from the PDF, write \`UNKNOWN\`.
`;

fs.writeFileSync('_spr_gemini_request.md', md);
console.log('Written to _spr_gemini_request.md');
console.log(`\n${CANNOT_SOLVE.length} questions documented.`);
console.log('\nUpload this file to Gemini at https://gemini.google.com with the message:');
console.log('"I am attaching a document with 10 SAT math questions. Please look up each question in the specified College Board Bluebook PDF and provide the exact numeric answer for each."');
