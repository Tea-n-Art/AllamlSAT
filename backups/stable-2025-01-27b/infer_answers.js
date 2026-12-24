// infer_answers.js
// Uses Gemini to infer the correct answer for MCQ questions that have
// 4 complete choices and an explanation but no answer key.
// Resume-safe: skips questions that already have an answer.

const fs = require('fs');
const https = require('https');

if (fs.existsSync('.env')) {
  fs.readFileSync('.env', 'utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error('Set GEMINI_API_KEY'); process.exit(1); }

let MODEL = 'gemini-3.1-flash-lite'; // start with lite to preserve 3.5-flash quota

function callGemini(prompt) {
  return new Promise((resolve, reject) => {
    const body = Buffer.from(JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 64 }
    }), 'utf8');
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: '/v1beta/models/' + MODEL + ':generateContent?key=' + encodeURIComponent(KEY),
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': body.length }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const j = JSON.parse(d);
          if (res.statusCode !== 200) { reject(new Error('HTTP ' + res.statusCode + ': ' + d.slice(0, 200))); return; }
          resolve(j.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '');
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

async function inferAnswer(q) {
  const prompt =
    'This is an official Digital SAT question. Based on the question, choices, and explanation, ' +
    'identify the single correct answer letter (A, B, C, or D).\n\n' +
    'Question: ' + q.text.slice(0, 400) + '\n' +
    (q.passage ? 'Passage: ' + q.passage.slice(0, 300) + '\n' : '') +
    'Choices:\n' +
    Object.entries(q.choices).map(function(e) { return e[0] + ') ' + e[1]; }).join('\n') + '\n' +
    (q.explanation ? 'Explanation: ' + q.explanation.slice(0, 600) + '\n' : '') +
    '\nRespond with ONLY a single letter: A, B, C, or D';

  const reply = await callGemini(prompt);
  const match = reply.match(/^[ABCD]/);
  return match ? match[0] : null;
}

async function main() {
  const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

  // Collect all MCQ questions with 4 choices but no answer
  const todo = [];
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) {
        const keys = Object.keys(q.choices || {});
        if (!q.spr && !q.answer && keys.length === 4) todo.push(q);
      }

  console.log('MCQ questions missing answers:', todo.length);
  console.log('Using model:', MODEL);
  console.log('Estimated time:', Math.ceil(todo.length * 5 / 60), 'minutes\n');

  let fixed = 0, skipped = 0, errors = 0;

  for (let i = 0; i < todo.length; i++) {
    const q = todo[i];
    process.stdout.write('[' + (i + 1) + '/' + todo.length + '] ' + q.id + '... ');
    try {
      const answer = await inferAnswer(q);
      if (answer && q.choices[answer]) {
        q.answer = answer;
        fixed++;
        console.log(answer + ' ✓');
      } else {
        console.log('SKIP (no valid letter)');
        skipped++;
      }
      // Save every 10
      if ((i + 1) % 10 === 0) fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
      await new Promise(r => setTimeout(r, 5000));
    } catch(e) {
      if (e.message.includes('429')) {
        const other = MODEL === 'gemini-3.1-flash-lite' ? 'gemini-3.5-flash' : 'gemini-3.1-flash-lite';
        console.log('RATE LIMIT - switching to ' + other + ', waiting 30s...');
        MODEL = other;
        await new Promise(r => setTimeout(r, 30000));
        i--; // retry
      } else {
        console.log('ERROR: ' + e.message.slice(0, 80));
        errors++;
        await new Promise(r => setTimeout(r, 3000));
      }
    }
  }

  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  console.log('\nDone. fixed=' + fixed + ' skipped=' + skipped + ' errors=' + errors);
  console.log('Run: node clean_question_bank.js && git add question_bank.json && .\\deploy.ps1');
}

main();
