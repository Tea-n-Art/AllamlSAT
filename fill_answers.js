'use strict';
// fill_answers.js — fills missing answers using Gemini (primary) + Groq + Ollama fallback
// Resume-safe: skips already-answered questions
// Usage: node fill_answers.js

// Load .env if present
const envPath = require('path').join(__dirname, '.env');
if (require('fs').existsSync(envPath)) {
  require('fs').readFileSync(envPath, 'utf8').split(/\r?\n/).forEach(line => {
    const m = line.match(/^([A-Z_]+)=(.+)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].trim();
  });
}

const https = require('https');
const http = require('http');
const fs = require('fs');
const path = require('path');

const BANK_PATH = path.join(__dirname, 'question_bank.json');
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = 'openai/gpt-oss-120b';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2:3b';

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function callGemini(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 10, temperature: 0 }
    });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: '/v1beta/models/gemini-3.5-flash-lite:generateContent?key=' + GEMINI_API_KEY,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const p = JSON.parse(d);
          if (p.error) return reject(new Error('Gemini: ' + p.error.message));
          const text = p.candidates && p.candidates[0] && p.candidates[0].content.parts[0].text;
          if (!text) return reject(new Error('Gemini empty'));
          resolve(text.trim());
        } catch (e) { reject(e); }
      });
    });
    req.on('error', reject); req.write(body); req.end();
  });
}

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

let groqDailyLimitHit = false;

async function callLLM(prompt) {
  // 1. Gemini Flash (1500/day free)
  if (GEMINI_API_KEY) {
    try { return await callGemini(prompt); } catch (e) {
      process.stdout.write('[Gemini→Groq]');
    }
  }
  // 2. Groq (100/day)
  if (GROQ_API_KEY && !groqDailyLimitHit) {
    for (let attempt = 0; attempt < 3; attempt++) {
      try { return await callGroq(prompt); } catch (e) {
        const msg = e.message || '';
        if (msg.includes('per day') || msg.includes('RPD')) {
          groqDailyLimitHit = true;
          process.stdout.write('[Groq daily→Ollama]');
          break;
        }
        if (msg.includes('Rate limit') || msg.includes('429')) {
          const waitM = msg.match(/try again in ([\d.]+)s/);
          const wait = waitM ? Math.ceil(parseFloat(waitM[1]) * 1000) + 500 : 8000;
          process.stdout.write('(wait ' + Math.ceil(wait/1000) + 's)');
          await sleep(wait);
          continue;
        }
        process.stdout.write('[Groq→Ollama]');
        break;
      }
    }
  }
  // 3. Ollama (local)
  return await callOllama(prompt);
}

function buildPrompt(q) {
  const availableLetters = Object.keys(q.choices).sort().join(', ');
  const lines = [
    'You are an SAT answer key. Reply with ONLY a single letter (' + availableLetters + '). No words, no explanation, no punctuation. Just one letter.',
    'If the question is unclear or the choices seem wrong, pick the most reasonable letter anyway.',
    ''
  ];
  if (q.passage && q.passage.length > 10) {
    lines.push('PASSAGE: ' + q.passage.slice(0, 400));
    lines.push('');
  }
  lines.push('QUESTION: ' + q.text.slice(0, 300));
  lines.push('');
  lines.push('CHOICES:');
  Object.entries(q.choices).forEach(([k, v]) => lines.push(k + ') ' + v));
  lines.push('');
  lines.push('ONE LETTER ONLY (' + availableLetters + '):');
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
  if (missing.length === 0) { console.log('All answered!'); return; }
  console.log('Using: Gemini Flash → Groq → Ollama');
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
        process.stdout.write('→ ?(got: "' + reply.slice(0,20) + '")\n');
      }
    } catch (e) {
      errors++;
      process.stdout.write('→ ERR: ' + e.message.slice(0,50) + '\n');
    }

    if ((i + 1) % 10 === 0) fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2));
    await sleep(2000); // 2s between requests - stays under Gemini rate limits
  }

  fs.writeFileSync(BANK_PATH, JSON.stringify(bank, null, 2));
  console.log('\n=== Done ===');
  console.log('Filled: ' + filled + ' | Errors: ' + errors + ' | Remaining: ' + (missing.length - filled));
  if (filled > 0) console.log('\nNext: node audit.js && git add question_bank.json && .\\deploy.ps1');
}

main().catch(e => { console.error(e); process.exit(1); });
