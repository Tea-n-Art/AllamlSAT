// fix_no_choices.js — uses Gemini to extract choices + answer for questions with no choices
const https = require('https');
const fs = require('fs');
const path = require('path');

// Load .env
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  fs.readFileSync(envPath, 'utf8').split(/\r?\n/).forEach(line => {
    const m = line.match(/^([A-Z_]+)=(.+)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  });
}

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const BANK_PATH = path.join(__dirname, 'question_bank.json');

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function callGemini(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 200, temperature: 0 }
    });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + GEMINI_KEY,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const p = JSON.parse(d);
          if (p.error) return reject(new Error(p.error.message));
          const text = p.candidates && p.candidates[0] && p.candidates[0].content.parts[0].text;
          if (!text) return reject(new Error('Empty'));
          resolve(text.trim());
        } catch (e) { reject(e); }
      });
    });
    req.on('error', reject); req.write(body); req.end();
  });
}

async function main() {
  const bank = JSON.parse(fs.readFileSync(BANK_PATH, 'utf8'));

  // Find questions with no choices
  const noChoices = [];
  Object.values(bank).forEach(t => {
    Object.values(t.modules).forEach(qs => {
      qs.forEach(q => {
        if (!q.spr && Object.keys(q.choices).length < 2) noChoices.push(q);
      });
    });
  });

  console.log('Questions with no choices:', noChoices.length);

  for (let i = 0; i < noChoices.length; i++) {
    const q = noChoices[i];
    console.log('\n[' + (i+1) + '/' + noChoices.length + '] ' + q.id);
    console.log('Text:', q.text.slice(0, 120));

    const prompt = `This is a Digital SAT question. The OCR extraction failed to capture the answer choices properly.

QUESTION TEXT (may contain garbled choices): ${q.text.slice(0, 500)}
PASSAGE: ${(q.passage || '').slice(0, 400)}

Your task:
1. Identify the 4 answer choices (A, B, C, D) from the question text or passage context
2. Determine the correct answer
3. Reply in EXACTLY this format (nothing else):
A: [choice text]
B: [choice text]
C: [choice text]
D: [choice text]
ANSWER: [letter]

If you cannot determine the choices, reply: CANNOT_DETERMINE`;

    try {
      const reply = await callGemini(prompt);
      console.log('Gemini reply:', reply.slice(0, 200));

      if (reply.includes('CANNOT_DETERMINE')) {
        console.log('  → Cannot determine, marking SPR');
        q.spr = true;
        q.answer = null;
        continue;
      }

      // Parse choices
      const choices = {};
      ['A','B','C','D'].forEach(letter => {
        const m = reply.match(new RegExp(letter + ':\\s*(.+)'));
        if (m) choices[letter] = m[1].trim();
      });

      // Parse answer
      const answerM = reply.match(/ANSWER:\s*([A-D])/);
      const answer = answerM ? answerM[1] : null;

      if (Object.keys(choices).length >= 2 && answer && choices[answer]) {
        q.choices = choices;
        q.answer = answer;
        console.log('  → Choices:', JSON.stringify(choices));
        console.log('  → Answer:', answer);
      } else {
        console.log('  → Parse failed, marking SPR');
        q.spr = true;
        q.answer = null;
      }
    } catch (e) {
      console.log('  → Error:', e.message);
    }

    fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2));
    await sleep(2000);
  }

  console.log('\nDone. Running audit...');
  let total = 0, valid = 0, spr = 0, noAns = 0;
  Object.values(bank).forEach(t => Object.values(t.modules).forEach(qs => qs.forEach(q => {
    total++;
    if (q.spr) spr++;
    else if (q.answer && q.choices[q.answer]) valid++;
    else noAns++;
  })));
  console.log('Total:', total, '| Valid answers:', valid, '| SPR:', spr, '| No answer:', noAns);
}

main().catch(e => { console.error(e); process.exit(1); });
