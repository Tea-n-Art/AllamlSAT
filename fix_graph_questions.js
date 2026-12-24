// fix_graph_questions.js
// For questions where the graph image is lost from OCR:
// - Add clear notice, null the answer
// For questions with garbled choices from graph OCR:
// - Use Groq to reconstruct choices from question context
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

function callGroq(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ model: GROQ_MODEL, messages: [{ role: 'user', content: prompt }], max_tokens: 512, temperature: 0 });
    const req = https.request({
      hostname: 'api.groq.com', path: '/openai/v1/chat/completions', method: 'POST',
      headers: { 'Authorization': 'Bearer ' + GROQ_API_KEY, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const j = JSON.parse(d);
          if (res.statusCode !== 200) { reject(new Error('HTTP ' + res.statusCode + ': ' + JSON.stringify(j).slice(0,200))); return; }
          resolve(j.choices?.[0]?.message?.content?.trim() || '');
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

// Questions where the graph is truly required and data is lost
const GRAPH_LOST = [
  'bbpt7_Math_26',  // scatterplot with line of best fit — slope question
  'bbpt4_Math_4',   // bar graph — specific value question
  'bbpt11_Math_3',  // dot plot
];

// Questions with garbled choices that need reconstruction
const GARBLED_CHOICES = [
  'bbpt10_Math_4',  // choices split across A/B/C/D incorrectly
];

function findQ(qb, id) {
  for (const t of Object.values(qb)) {
    for (const mods of Object.values(t.modules)) {
      for (const q of mods) {
        if (q.id === id) return q;
      }
    }
  }
  return null;
}

async function main() {
  const qb = require('./question_bank.json');

  // 1. Mark graph-lost questions
  for (const id of GRAPH_LOST) {
    const q = findQ(qb, id);
    if (!q) { console.log('Not found:', id); continue; }
    if (!q.text.includes('[Graph not available]')) {
      q.text = q.text.replace(/\[See [^\]]+\]/i, '') + '\n\n[Graph not available — this question requires a visual that could not be extracted from the PDF.]';
      q.answer = null;
      console.log('Marked graph-lost:', id);
    }
  }

  // 2. Fix garbled choices using Groq
  for (const id of GARBLED_CHOICES) {
    const q = findQ(qb, id);
    if (!q) { console.log('Not found:', id); continue; }
    console.log('Fixing choices for:', id);
    const prompt = `This is a Digital SAT math question. The answer choices got garbled during OCR extraction.
Based on the question text, provide the 4 correct answer choices (A, B, C, D) as they would appear on the real SAT.
Return ONLY a JSON object like: {"A": "choice text", "B": "choice text", "C": "choice text", "D": "choice text"}

Question: ${q.text}

Current garbled choices: ${JSON.stringify(q.choices)}`;

    try {
      const reply = await callGroq(prompt);
      const jsonMatch = reply.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const newChoices = JSON.parse(jsonMatch[0]);
        if (newChoices.A && newChoices.B && newChoices.C && newChoices.D) {
          q.choices = newChoices;
          console.log('  Fixed:', JSON.stringify(newChoices));
        }
      }
      await new Promise(r => setTimeout(r, 7000));
    } catch(e) {
      console.log('  Error:', e.message);
    }
  }

  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  console.log('\nDone.');
}

main();
