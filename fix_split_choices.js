// fix_split_choices.js
// Uses the Gemini-generated explanation to reconstruct correct choices
// for questions where OCR split choices across A/B/C/D incorrectly
// Resume-safe: skips questions already marked as fixed

const fs = require('fs');
const https = require('https');

if (fs.existsSync('.env')) {
  fs.readFileSync('.env','utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error('Set GEMINI_API_KEY'); process.exit(1); }

function callGemini(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 1024 }
    });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${encodeURIComponent(KEY)}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const j = JSON.parse(d);
          if (res.statusCode !== 200) { reject(new Error('HTTP ' + res.statusCode + ': ' + d.slice(0,100))); return; }
          resolve(j.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '');
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

function needsChoiceFix(q) {
  if (q.choicesFixed) return false; // already done
  if (!q.explanation) return false;
  if (!q.choices || Object.keys(q.choices).length < 4) return false;
  return /split.*OCR|OCR.*split|Choice.*fragment|fragment.*Choice|truncated.*OCR|OCR.*truncated|split across|split by OCR|garbled.*choice|choice.*garbled/i.test(q.explanation);
}

async function fixChoices(q) {
  const prompt = `This is a Digital SAT question. The answer choices were garbled by OCR and split incorrectly across A/B/C/D.

The explanation below describes what the CORRECT choices should be. Extract the 4 correct answer choices from the explanation.

Question: ${q.text.slice(0, 300)}
Current garbled choices: ${JSON.stringify(q.choices)}
Correct answer: ${q.answer}
Explanation: ${q.explanation.slice(0, 800)}

Return ONLY a JSON object with the 4 correct choices:
{"A": "full choice text", "B": "full choice text", "C": "full choice text", "D": "full choice text"}`;

  const reply = await callGemini(prompt);
  const match = reply.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const choices = JSON.parse(match[0]);
    if (choices.A && choices.B && choices.C && choices.D) return choices;
  } catch(e) {}
  return null;
}

async function main() {
  const qb = require('./question_bank.json');
  const todo = [];
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (needsChoiceFix(q)) todo.push(q);

  console.log('Questions needing choice fix:', todo.length);

  let fixed = 0, errors = 0;
  const BATCH = 5; // process 5 at a time, 4s between batches

  for (let i = 0; i < todo.length; i++) {
    const q = todo[i];
    process.stdout.write(`[${i+1}/${todo.length}] ${q.id}... `);
    try {
      const newChoices = await fixChoices(q);
      if (newChoices) {
        q.choices = newChoices;
        q.choicesFixed = true; // mark done so re-runs skip it
        fixed++;
        console.log('OK');
      } else {
        console.log('SKIP (no valid JSON)');
      }
      if ((i+1) % 10 === 0) fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
      await new Promise(r => setTimeout(r, 4000));
    } catch(e) {
      if (e.message.includes('429')) {
        console.log('RATE LIMIT - waiting 65s...');
        await new Promise(r => setTimeout(r, 65000));
        i--;
      } else {
        console.log('ERROR:', e.message.slice(0,60));
        errors++;
        await new Promise(r => setTimeout(r, 3000));
      }
    }
  }

  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  console.log(`\nDone. fixed=${fixed} errors=${errors} remaining=${todo.length-fixed}`);
  if (fixed > 0) console.log('Run: git add question_bank.json && .\\deploy.ps1');
}

main();
