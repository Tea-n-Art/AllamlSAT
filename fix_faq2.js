const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// 1. Update format FAQ
const fmtStart = h.indexOf('What is the Digital SAT format?');
const fmtEnd = h.indexOf('</div>\n    </div>\n    <div class="faq-item">\n\n      <div class="faq-q">Why are some questions', fmtStart);
if (fmtStart > -1 && fmtEnd > -1) {
  const newFmt = `What is the Digital SAT format and timing?</div>
      <div class="faq-a">The Digital SAT has 4 modules total:<br><br>
        &bull; <strong>Reading &amp; Writing:</strong> 2 modules &times; 27 questions &times; 32 min = 64 min total<br>
        &bull; <strong>Math:</strong> 2 modules &times; 22 questions &times; 35 min = 70 min total<br>
        &bull; <strong>Total:</strong> 134 minutes &mdash; score 400&ndash;1600<br><br>
        This platform matches real SAT timing: <strong>32 min per RW module</strong> and <strong>35 min per Math module</strong>.<br><br>
        The test is <strong>adaptive</strong>: your Module 1 performance determines whether you get the harder or easier Module 2. There is <strong>no penalty</strong> for wrong answers &mdash; always guess.`;
  h = h.slice(0, fmtStart) + newFmt + h.slice(fmtEnd);
  console.log('Updated format FAQ');
}

// 2. Insert scoring FAQ before "Why are some questions missing"
const whyIdx = h.indexOf('Why are some questions missing choices or passages?');
const insertBefore = h.lastIndexOf('<div class="faq-item">', whyIdx);
if (insertBefore > -1) {
  const scoringFAQ = `<div class="faq-item">
      <div class="faq-q">How is my score calculated?</div>
      <div class="faq-a">After each module you see an <strong>estimated SAT section score (200&ndash;800)</strong>.<br><br>
        &bull; <strong>Score range:</strong> 200&ndash;800 per section, 400&ndash;1600 total<br>
        &bull; <strong>Scores are multiples of 10</strong> (e.g. 650, 720, 580)<br>
        &bull; <strong>National average:</strong> ~505 per section (~1010 total)<br>
        &bull; <strong>Competitive colleges:</strong> 700+ per section (1400+ total)<br>
        &bull; <strong>Highly selective:</strong> 750+ per section (1500+ total)<br><br>
        <strong>How we estimate:</strong> Raw accuracy mapped to 200&ndash;800 scale. Official College Board scores use <em>equating</em> for test difficulty, so your real score may differ slightly.<br><br>
        <strong>Color guide:</strong> 🟢 700+ excellent &nbsp; 🟡 550&ndash;699 good &nbsp; 🔴 below 550 needs work</div>
    </div>
    `;
  h = h.slice(0, insertBefore) + scoringFAQ + h.slice(insertBefore);
  console.log('Added scoring FAQ');
}

fs.writeFileSync('public/index.html', h);
console.log('scoring FAQ present:', h.includes('How is my score calculated'));
console.log('format FAQ updated:', h.includes('32 min per RW module'));
