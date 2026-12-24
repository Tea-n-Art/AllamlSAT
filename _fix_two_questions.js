const fs = require('fs');
const https = require('https');

const bank = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
const GROQ_API_KEY = process.env.GROQ_API_KEY || fs.readFileSync('.env','utf8').match(/GROQ_API_KEY=(.+)/)?.[1]?.trim();
if (!GROQ_API_KEY) { console.error('No GROQ_API_KEY'); process.exit(1); }

const TARGETS = ['bbpt5_RW_26', 'bbpt9_Math_3'];

function findQ(id) {
  for (const t of Object.values(bank)) {
    for (const qs of Object.values(t.modules)) {
      const q = qs.find(x => x.id === id);
      if (q) return q;
    }
  }
}

function callGroq(prompt) {
  return new Promise((resolve, reject) => {
    const payload = {
      model: 'openai/gpt-oss-20b',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0,
      max_tokens: 1024
    };
    const body = Buffer.from(JSON.stringify(payload), 'utf8');
    const req = https.request({
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + GROQ_API_KEY,
        'Content-Length': body.length
      }
    }, res => {
      let d = '';
      res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve(JSON.parse(d)); } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

async function main() {
  for (const id of TARGETS) {
    const q = findQ(id);
    if (!q) { console.log('Not found:', id); continue; }
    console.log('\n---', id);
    console.log('text:', q.text);
    console.log('current choices:', JSON.stringify(q.choices));

    const prompt = `This is an official Digital SAT question. The answer choices were garbled by OCR and are incomplete/garbage.

Question ID: ${id}
Question text: ${q.text}
${q.passage ? 'Passage context: ' + q.passage.slice(0, 400) : ''}
Current garbled choices: ${JSON.stringify(q.choices)}
Existing explanation hint: ${(q.explanation || '').slice(0, 400)}

Based on the question and your knowledge of the Digital SAT, provide all 4 correct answer choices (A, B, C, D) and the correct answer letter.

Respond ONLY with valid JSON, no markdown, no explanation:
{"choices":{"A":"...","B":"...","C":"...","D":"..."},"answer":"X"}`;

    try {
      const resp = await callGroq(prompt);
      const text = resp.choices?.[0]?.message?.content || '';
      console.log('Groq raw:', text.slice(0, 400));
      fs.writeFileSync('_groq_raw.txt', text);
      const match = text.match(/\{[\s\S]*"choices"[\s\S]*?\}/);
      if (!match) { console.log('No JSON found'); continue; }
      const parsed = JSON.parse(match[0]);
      if (parsed.choices && Object.keys(parsed.choices).length === 4) {
        q.choices = parsed.choices;
        q.answer = parsed.answer || null;
        q.choicesFixed = true;
        console.log('Fixed:', JSON.stringify(q.choices), '| answer:', q.answer);
      } else {
        console.log('Bad response structure:', parsed);
      }
    } catch(e) {
      console.error('Error:', e.message);
    }
  }

  fs.writeFileSync('question_bank.json', JSON.stringify(bank, null, 2));
  console.log('\nSaved.');
}

main();
