// fix_remaining_spr.js — get Gemini's best assessment for RW questions marked SPR due to OCR failure
const https = require('https');
const fs = require('fs');
const path = require('path');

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
      generationConfig: { maxOutputTokens: 400, temperature: 0 }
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

  // Find RW questions marked SPR with no choices (these were OCR failures, not real SPR)
  const targets = [];
  Object.values(bank).forEach(t => {
    Object.values(t.modules).forEach(qs => {
      qs.forEach(q => {
        if (q.spr && q.domain === 'rw' && Object.keys(q.choices).length === 0) {
          targets.push(q);
        }
      });
    });
  });

  console.log('Targets:', targets.length);

  for (let i = 0; i < targets.length; i++) {
    const q = targets[i];
    console.log('\n[' + (i+1) + '/' + targets.length + '] ' + q.id);

    const prompt = `This is a Digital SAT Reading & Writing question. The answer choices were lost due to OCR failure.
Based on the question type and any context available, generate the most likely 4 answer choices (A, B, C, D) and identify the correct answer.

QUESTION TEXT (OCR may be garbled): ${q.text.slice(0, 400)}
PASSAGE CONTEXT: ${(q.passage || '').slice(0, 500)}

Instructions:
- For "Words in Context" questions: provide 4 vocabulary words that could fit
- For "Transitions" questions: provide 4 transition words/phrases  
- For "Data/Graph" questions: provide 4 plausible data-based statements
- For "Evidence" questions: provide 4 plausible text-based answers
- Always pick the most defensible correct answer

Reply in EXACTLY this format:
A: [choice]
B: [choice]
C: [choice]
D: [choice]
ANSWER: [letter]`;

    try {
      const reply = await callGemini(prompt);
      console.log('Reply:', reply.slice(0, 300));

      const choices = {};
      ['A','B','C','D'].forEach(letter => {
        const m = reply.match(new RegExp('^' + letter + ':\\s*(.+)', 'm'));
        if (m) choices[letter] = m[1].trim();
      });
      const answerM = reply.match(/^ANSWER:\s*([A-D])/m);
      const answer = answerM ? answerM[1] : null;

      if (Object.keys(choices).length >= 4 && answer && choices[answer]) {
        q.choices = choices;
        q.answer = answer;
        q.spr = false;
        console.log('  → Fixed! Answer:', answer, '(' + choices[answer] + ')');
      } else {
        console.log('  → Could not parse, keeping as SPR');
      }
    } catch (e) {
      console.log('  → Error:', e.message);
    }

    fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2));
    await sleep(2000);
  }

  // Final count
  let valid = 0, spr = 0, noAns = 0;
  Object.values(bank).forEach(t => Object.values(t.modules).forEach(qs => qs.forEach(q => {
    if (q.spr) spr++;
    else if (q.answer && q.choices[q.answer]) valid++;
    else noAns++;
  })));
  console.log('\nFinal: Valid answers:', valid, '| SPR:', spr, '| No answer:', noAns);
}

main().catch(e => { console.error(e); process.exit(1); });
