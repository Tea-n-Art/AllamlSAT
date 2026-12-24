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

// Try 3.5-flash first, fall back to 3.1-flash-lite on 429
let MODEL = 'gemini-3.5-flash';

function callGemini(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 1024 }
    });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: '/v1beta/models/' + MODEL + ':generateContent?key=' + encodeURIComponent(KEY),
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const j = JSON.parse(d);
          if (res.statusCode !== 200) { reject(new Error('HTTP ' + res.statusCode + ': ' + d.slice(0,200))); return; }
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
  if (q.spr) return false;          // SPR questions have no A-D choices
  const keys = Object.keys(q.choices || {});
  // Fix if fewer than 4 choices (OCR column split) OR explanation mentions split
  if (keys.length > 0 && keys.length < 4) return true;
  if (keys.length === 4 && q.explanation &&
    /split.*OCR|OCR.*split|Choice.*fragment|fragment.*Choice|truncated.*OCR|OCR.*truncated|split across|split by OCR|garbled.*choice|choice.*garbled/i.test(q.explanation)) return true;
  return false;
}

async function fixChoices(q) {
  const keys = Object.keys(q.choices || {});
  const prompt = `This is an official Digital SAT question. The answer choices were cut off by OCR — only ${keys.length} of 4 choices were captured. Reconstruct all 4 correct answer choices (A, B, C, D).

Question: ${q.text.slice(0, 400)}
${q.passage ? 'Passage context: ' + q.passage.slice(0, 300) : ''}
Partial choices captured by OCR: ${JSON.stringify(q.choices)}
Correct answer: ${q.answer || 'unknown'}
${q.explanation ? 'Explanation hint: ' + q.explanation.slice(0, 500) : ''}

Return ONLY a JSON object with all 4 correct choices, no markdown:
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
      await new Promise(r => setTimeout(r, 5000)); // 5s = 12 req/min, under 15/min limit
    } catch(e) {
      if (e.message.includes('429')) {
        // Switch model on rate limit
        const other = MODEL === 'gemini-3.5-flash' ? 'gemini-3.1-flash-lite' : 'gemini-3.5-flash';
        console.log('RATE LIMIT on ' + MODEL + ' - switching to ' + other + ', waiting 30s...');
        MODEL = other;
        await new Promise(r => setTimeout(r, 30000));
        i--; // retry same question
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
