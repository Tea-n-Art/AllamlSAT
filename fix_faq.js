const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Update the Digital SAT format FAQ to include scoring details
const oldFormat = `      <div class="faq-q">What is the Digital SAT format?</div>
      <div class="faq-a">The Digital SAT has 4 modules total:<br><br>
        &bull; Reading &amp; Writing: 2 modules &times; 27 questions &times; 32 min = 64 min<br>
        &bull; Math: 2 modules &times; 22 questions &times; 35 min = 70 min<br>

        &bull; Total: 134 minutes, score 400&ndash;1600<br><br>
        The test is <strong>adaptive</strong>: your Module 1 performance determines whether you get the harder or easier Module 2. There is <strong>no penalty</strong> for wrong answers &mdash; always guess.</div>`;

const newFormat = `      <div class="faq-q">What is the Digital SAT format and timing?</div>
      <div class="faq-a">The Digital SAT has 4 modules total:<br><br>
        &bull; <strong>Reading &amp; Writing:</strong> 2 modules &times; 27 questions &times; 32 min = 64 min total<br>
        &bull; <strong>Math:</strong> 2 modules &times; 22 questions &times; 35 min = 70 min total<br>
        &bull; <strong>Total:</strong> 134 minutes &mdash; score 400&ndash;1600<br><br>
        This platform matches real SAT timing: <strong>32 min per RW module</strong> and <strong>35 min per Math module</strong>.<br><br>
        The test is <strong>adaptive</strong>: your Module 1 performance determines whether you get the harder or easier Module 2. There is <strong>no penalty</strong> for wrong answers &mdash; always guess.</div>`;

h = h.replace(oldFormat, newFormat);

// Add a new scoring FAQ after the format FAQ
const afterFormat = `    </div>
    <div class="faq-item">

      <div class="faq-q">Why are some questions missing choices or passages?</div>`;

const newScoringFAQ = `    </div>
    <div class="faq-item">
      <div class="faq-q">How is my score calculated?</div>
      <div class="faq-a">After each module you see an <strong>estimated SAT section score (200&ndash;800)</strong>.<br><br>
        &bull; <strong>Score range:</strong> 200&ndash;800 per section (RW and Math), 400&ndash;1600 total<br>
        &bull; <strong>Scores are multiples of 10</strong> (e.g. 650, 720, 580)<br>
        &bull; <strong>National average:</strong> ~505 per section (~1010 total)<br>
        &bull; <strong>Competitive colleges:</strong> typically 700+ per section (1400+ total)<br>
        &bull; <strong>Highly selective:</strong> typically 750+ per section (1500+ total)<br><br>
        <strong>How we estimate:</strong> We use your raw accuracy (correct &divide; answered) mapped to the 200&ndash;800 scale. The official College Board score uses <em>equating</em> to adjust for test difficulty, so your real score may differ slightly.<br><br>
        <strong>Color guide:</strong> 🟢 700+ excellent &nbsp; 🟡 550&ndash;699 good &nbsp; 🔴 below 550 needs work</div>
    </div>
    <div class="faq-item">

      <div class="faq-q">Why are some questions missing choices or passages?</div>`;

h = h.replace(afterFormat, newScoringFAQ);

// Update AI tutor description to mention scoring
const oldTutor = `      <div class="faq-a">The AI tutor is powered by Groq (Llama 3.3 70B, free tier). When you click <strong>Explain</strong> on any question, it receives the full passage, question stem, all answer choices, your selected answer, and the correct answer &mdash; then walks you through the solution step by step. For Reading &amp; Writing it cites the passage. For Math it shows every calculation step.</div>`;

const newTutor = `      <div class="faq-a">The AI tutor is powered by Groq (free tier). When you click <strong>Explain</strong> on any question, it instantly shows a pre-generated step-by-step explanation &mdash; no wait, no tokens used. For follow-up questions, type in the chat panel. You can also ask about SAT scoring, timing, strategies, or any concept. If the AI is unavailable, a <strong>Gemini deep-link</strong> lets you paste the question directly into Google Gemini for a full explanation.</div>`;

h = h.replace(oldTutor, newTutor);

fs.writeFileSync('public/index.html', h);
console.log('FAQ updated');
console.log('scoring FAQ added:', h.includes('How is my score calculated'));
console.log('format FAQ updated:', h.includes('32 min per RW module'));
console.log('tutor FAQ updated:', h.includes('pre-generated step-by-step'));
