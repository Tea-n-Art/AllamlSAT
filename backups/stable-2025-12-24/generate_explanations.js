// generate_explanations.js
// Batches 3 questions per Groq request to maximize throughput under 10 RPM limit.
// Resume-safe: skips questions that already have an explanation.
// Run: node generate_explanations.js
// Then: git add question_bank.json && .\deploy.ps1

const fs = require('fs');
const https = require('https');

if (fs.existsSync('.env')) {
  fs.readFileSync('.env','utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}

const GROQ_API_KEY = process.env.GROQ_API_KEY;
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
if (!GROQ_API_KEY) { console.error('Set GROQ_API_KEY in .env'); process.exit(1); }

function callGroq(messages, maxTokens) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ model: GROQ_MODEL, messages, max_tokens: maxTokens, temperature: 0.3 });
    const req = https.request({
      hostname: 'api.groq.com', path: '/openai/v1/chat/completions', method: 'POST',
      headers: { 'Authorization': 'Bearer ' + GROQ_API_KEY, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const j = JSON.parse(d);
          if (res.statusCode === 429) {
            const retryAfter = parseInt(res.headers['retry-after'] || '65');
            reject(new Error('RATE_LIMIT:' + retryAfter));
            return;
          }
          if (res.statusCode !== 200) { reject(new Error('HTTP ' + res.statusCode + ' ' + d.slice(0,100))); return; }
          resolve(j.choices?.[0]?.message?.content?.trim() || '');
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

function buildItem(q, section, idx) {
  const isRW = section === 'RW';
  const parts = ['=== QUESTION ' + idx + ' (ID: ' + q.id + ') ==='];
  parts.push('Section: ' + (isRW ? 'Reading & Writing' : 'Math'));
  if (q.passage && q.passage.length > 10) parts.push('PASSAGE:\n' + q.passage.slice(0, 600));
  parts.push('QUESTION:\n' + q.text.slice(0, 400));
  if (q.choices && Object.keys(q.choices).length > 0) {
    parts.push('CHOICES: ' + Object.entries(q.choices).map(([k,v]) => k+') '+v).join(' | '));
  }
  parts.push('CORRECT ANSWER: ' + q.answer);
  return parts.join('\n');
}

const SYSTEM = `You are an expert SAT tutor. For each question provided, write a clear step-by-step explanation.
For Math: show all steps, name the concept, check the answer, note the common mistake.
For Reading & Writing: quote the passage, explain why the correct answer is supported, why each wrong answer fails.
Be encouraging. Plain text only, no markdown. Keep each explanation under 200 words.`;

async function processBatch(batch, qb) {
  const items = batch.map((item, i) => buildItem(item.q, item.section, i + 1)).join('\n\n');
  const prompt = `For each of the ${batch.length} SAT questions below, provide a step-by-step explanation.

Return your response as a JSON object mapping each question ID to its explanation string:
{"bbpt1_Math_5": "explanation here", "bbpt2_RW_3": "explanation here"}

${items}`;

  const reply = await callGroq([
    { role: 'system', content: SYSTEM },
    { role: 'user', content: prompt }
  ], 3000);

  const jsonMatch = reply.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error('No JSON in reply: ' + reply.slice(0, 100));
  const results = JSON.parse(jsonMatch[0]);

  let saved = 0;
  for (const item of batch) {
    if (results[item.q.id] && results[item.q.id].length > 20) {
      item.q.explanation = results[item.q.id];
      saved++;
    }
  }
  return saved;
}

async function main() {
  const qb = require('./question_bank.json');
  const todo = [];

  for (const [testId, t] of Object.entries(qb)) {
    for (const [section, mods] of Object.entries(t.modules)) {
      for (const q of mods) {
        if (q.answer && !q.explanation) todo.push({ q, testId, section });
      }
    }
  }

  console.log('Questions to explain:', todo.length, '| Batching 3 per request at 10 RPM');
  console.log('Estimated time:', Math.ceil(todo.length / 3 * 7 / 60), 'minutes\n');

  const BATCH_SIZE = 3;
  let done = 0, errors = 0;

  for (let i = 0; i < todo.length; i += BATCH_SIZE) {
    const batch = todo.slice(i, i + BATCH_SIZE);
    const ids = batch.map(b => b.q.id).join(', ');
    process.stdout.write(`[${done+1}-${Math.min(done+BATCH_SIZE, todo.length)}/${todo.length}] ${ids}... `);

    try {
      const saved = await processBatch(batch, qb);
      done += saved;
      console.log('OK (' + saved + '/' + batch.length + ' saved)');

      if (done % 15 === 0) {
        fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
        console.log('  [checkpoint saved]');
      }
      await new Promise(r => setTimeout(r, 7000));
    } catch(e) {
      if (e.message.startsWith('RATE_LIMIT')) {
        const wait = parseInt(e.message.split(':')[1] || '65');
        console.log('RATE LIMIT — waiting ' + wait + 's...');
        await new Promise(r => setTimeout(r, wait * 1000 + 2000));
        i -= BATCH_SIZE; // retry same batch
      } else {
        console.log('ERROR:', e.message);
        errors++;
        await new Promise(r => setTimeout(r, 5000));
      }
    }
  }

  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  const remaining = todo.filter(x => !x.q.explanation).length;
  console.log('\nDone. generated=' + done + ' errors=' + errors + ' remaining=' + remaining);
  if (remaining === 0) console.log('All done! Run: git add question_bank.json && .\\deploy.ps1');
}

main();
