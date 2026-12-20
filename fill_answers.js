'use strict';
// fill_answers.js — fills missing answers using Groq (primary) + Ollama (fallback)
// Same pattern as C:\BetterNotesDBA\api\ollama_client.py
// Usage: node fill_answers.js
// Resume-safe: skips already-answered questions

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const BANK_PATH = path.join(__dirname, 'question_bank.json');
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = 'openai/gpt-oss-120b';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2:3b';

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function callGroq(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 50, temperature: 0
    });
    const req = https.request({
      hostname: 'api.groq.com', path: '/openai/v1/chat/completions', method: 'POST',
      headers: { 'Authorization': 'Bearer ' + GROQ_API_KEY, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const p = JSON.parse(d);
          if (p.error) return reject(new Error(p.error.message));
          if (!p.choices || !p.choices[0]) return reject(new Error('Empty response'));
          const text = p.choices[0].message.content.trim();
          if (!text) return reject(new Error('Empty content'));
          resolve(text);
        } catch (e) { reject(e); }
      });
    });
    req.on('error', reject); req.write(body); req.end();
  });
}

function callOllama(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ model: OLLAMA_MODEL, prompt, stream: false });
    const url = new URL(OLLAMA_URL + '/api/generate');
    const req = http.request({
      hostname: url.hostname, port: url.port || 11434,
      path: '/api/generate', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const text = JSON.parse(d).response.trim();
          if (!text) return reject(new Error('Empty Ollama response'));
          resolve(text);
        } catch (e) { reject(e); }
      });
    });
    req.on('error', reject); req.write(body); req.end();
  });
}

// Groq primary → Ollama fallback (same as BetterNotesDBA)
let groqDailyLimitHit = false;

async function callLLM(prompt) {
  if (GROQ_API_KEY && !groqDailyLimitHit) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await callGroq(prompt);
      } catch (e) {
        const msg = e.message || '';
        if (msg.includes('per day') || msg.includes('RPD')) {
          groqDailyLimitHit = true;
          process.stdout.write('[Groq daily limit → Ollama]');
          break;
        }
        if (msg.includes('Rate limit') || msg.includes('429')) {
          const waitM = msg.match(/try again in ([\d.]+)s/);
          const wait = waitM ? Math.ceil(parseFloat(waitM[1]) * 1000) + 500 : 8000;
          process.stdout.write('(wait ' + Math.ceil(wait/1000) + 's)');
          await sleep(wait);
          continue;
        }
        // Other error — fall through to Ollama
        process.stdout.write('[Groq err→Ollama]');
        break;
      }
    }
  }
  // Ollama fallback
  return await callOllama(prompt);
}

function buildPrompt(q) {
  const availableLetters = Object.keys(q.choices).sort().join(', ');
  const lines = [
    'You are an expert SAT tutor. Answer this SAT question with ONLY one of these letters: ' + availableLetters + '. No explanation, no punctuation, just the single letter.',
    ''
  ];
  if (q.passage && q.passage.length > 10) {
    lines.push('PASSAGE: ' + q.passage.slice(0, 600));
    lines.push('');
  }
  lines.push('QUESTION: ' + q.text.slice(0, 400));
  lines.push('');
  lines.push('CHOICES:');
  Object.entries(q.choices).forEach(([k, v]) => lines.push(k + ') ' + v));
  lines.push('');
  lines.push('Answer (must be one of: ' + availableLetters + '):');
  return lines.join('\n');
}

async function main() {
  const bank = JSON.parse(fs.readFileSync(BANK_PATH, 'utf8'));

  const missing = [];
  for (const t of Object.values(bank)) {
    for (const qs of Object.values(t.modules)) {
      for (const q of qs) {
        if (!q.answer && !q.spr && Object.keys(q.choices).length >= 2) missing.push(q);
      }
    }
  }

  console.log('Questions missing answers:', missing.length);
  if (missing.length === 0) { console.log('All answered. Nothing to do.'); return; }
  console.log('Using: Groq (' + GROQ_MODEL + ') → Ollama (' + OLLAMA_MODEL + ') fallback');
  console.log('');

  let filled = 0, errors = 0;

  for (let i = 0; i < missing.length; i++) {
    const q = missing[i];
    process.stdout.write('[' + (i+1) + '/' + missing.length + '] ' + q.id + ' ');

    try {
      const reply = await callLLM(buildPrompt(q));
      const letter = reply.match(/^[A-D]/i);
      if (letter && q.choices[letter[0].toUpperCase()]) {
        q.answer = letter[0].toUpperCase();
        filled++;
        process.stdout.write('→ ' + q.answer + '\n');
      } else {
        errors++;
        process.stdout.write('→ ?(got: "' + reply.slice(0,30) + '")\n');
      }
    } catch (e) {
      errors++;
      process.stdout.write('→ ERR: ' + e.message.slice(0,60) + '\n');
    }

    if ((i + 1) % 10 === 0) fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2));
    await sleep(300);
  }

  fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2));

  console.log('\n=== Done ===');
  console.log('Filled: ' + filled + ' | Errors: ' + errors + ' | Remaining: ' + (missing.length - filled));
  if (filled > 0) console.log('\nNext: git add question_bank.json && .\\deploy.ps1');
}

main().catch(e => { console.error(e); process.exit(1); });
