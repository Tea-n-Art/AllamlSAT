// generate_missing_explanations.js — one-shot for questions missing explanations regardless of answer
const fs = require('fs');
const https = require('https');

if (fs.existsSync('.env')) {
  fs.readFileSync('.env','utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}

const GROQ_KEY = process.env.GROQ_API_KEY;
if (!GROQ_KEY) { console.error('No GROQ_API_KEY'); process.exit(1); }

function callGroq(messages) {
  return new Promise((resolve, reject) => {
    const body = Buffer.from(JSON.stringify({
      model: 'openai/gpt-oss-20b',
      messages,
      temperature: 0.3,
      max_tokens: 1024
    }), 'utf8');
    const req = https.request({
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + GROQ_KEY, 'Content-Length': body.length }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => { try { resolve(JSON.parse(d)); } catch(e) { reject(e); } });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

async function main() {
  const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
  const todo = [];
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (!q.explanation) todo.push(q);

  console.log('Missing explanations:', todo.length);

  let done = 0, errors = 0;
  const BATCH = 1;  // one at a time for SPR questions with minimal context

  for (let i = 0; i < todo.length; i += BATCH) {
    const batch = todo.slice(i, i + BATCH);
    const q = batch[0];
    const prompt = 'You are an SAT tutor. Explain how to solve this Digital SAT Math question step by step. ' +
      'Be concise (under 150 words). Plain text only, no markdown.\n\n' +
      'Question: ' + q.text.slice(0, 400) + '\n' +
      (q.passage ? 'Context: ' + q.passage.slice(0, 200) + '\n' : '') +
      (q.answer ? 'Answer: ' + q.answer + '\n' : '') +
      '\nWrite the explanation directly, no preamble:';

    process.stdout.write('[' + (i+1) + '/' + todo.length + '] ' + q.id + '... ');
    try {
      const resp = await callGroq([{ role: 'user', content: prompt }]);
      const text = (resp.choices?.[0]?.message?.content || '').trim();
      if (text && text.length > 20) {
        q.explanation = text;
        done++;
        console.log('OK');
      } else {
        console.log('EMPTY');
        errors++;
      }
      fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
      await new Promise(r => setTimeout(r, 4000));
    } catch(e) {
      if ((e.message||'').includes('429')) {
        console.log('RATE LIMIT - waiting 65s...');
        await new Promise(r => setTimeout(r, 65000));
        i -= BATCH;
      } else {
        console.log('ERROR:', e.message?.slice(0,60));
        errors++;
        await new Promise(r => setTimeout(r, 3000));
      }
    }
  }

  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  console.log('\nDone. generated=' + done + ' errors=' + errors);
}

main();
