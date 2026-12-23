'use strict';
const express = require('express');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const { exec } = require('child_process');

// ── LLM client (Groq primary, Ollama fallback) ────────────────────────────────
const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2:3b';

function callGroq(system, user) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: GROQ_MODEL,
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      max_tokens: 1024
    });
    const req = https.request({
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + GROQ_API_KEY, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(d);
          if (parsed.error) return reject(new Error('Groq API error: ' + parsed.error.message));
          if (!parsed.choices || !parsed.choices[0]) return reject(new Error('Groq empty response: ' + d.slice(0, 200)));
          resolve(parsed.choices[0].message.content.trim());
        } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

function callGemini(system, user) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: system + '\n\n' + user }] }],
      generationConfig: { maxOutputTokens: 8192, temperature: 0.7 }
    });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: '/v1beta/models/gemini-3.8-flash:generateContent?key=' + encodeURIComponent(GEMINI_API_KEY),
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(d);
          if (parsed.error) return reject(new Error('Gemini error: ' + parsed.error.message));
          const text = parsed.candidates && parsed.candidates[0] && parsed.candidates[0].content.parts[0].text;
          if (!text) return reject(new Error('Gemini empty response'));
          resolve(text.trim());
        } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

function callOllama(system, user) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ model: OLLAMA_MODEL, prompt: system + '\n\n' + user, stream: false });
    const url = new URL(OLLAMA_URL + '/api/generate');
    const req = http.request({ hostname: url.hostname, port: url.port || 11434, path: url.pathname, method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try { resolve(JSON.parse(d).response.trim()); } catch (e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

async function callLLM(system, user) {
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('LLM timeout')), 20000));
  async function _call() {
    // Groq primary — Gemini free tier is only 20 req/day total, not worth the failover delay
    if (GROQ_API_KEY) {
      try { return await callGroq(system, user); } catch (e) { console.error('Groq error:', e.message); }
    }
    if (GEMINI_API_KEY) {
      try { return await callGemini(system, user); } catch (e) { console.error('Gemini error:', e.message); }
    }
    try { return await callOllama(system, user); } catch (e) { console.error('Ollama error:', e.message); }
    return null;
  }
  try { return await Promise.race([_call(), timeout]); } catch(e) { console.error('callLLM:', e.message); return null; }
}

const app = express();
const PORT_DEFAULT = 7001;

// ── Question bank (pre-built by build_question_bank.js) ───────────────────────
const BANK_PATH = path.join(__dirname, 'question_bank.json');
let _questionBank = {};
let _bankReady = false;
try {
  _questionBank = JSON.parse(fs.readFileSync(BANK_PATH, 'utf8'));
  _bankReady = true;
  const total = Object.values(_questionBank).reduce((s, t) => s + Object.values(t.modules).reduce((ss, qs) => ss + qs.length, 0), 0);
  console.log('Question bank loaded: ' + total + ' questions across ' + Object.keys(_questionBank).length + ' tests.');
} catch (e) {
  console.log('No question_bank.json found. Run: node build_question_bank.js');
}

// ── Rate limiting ─────────────────────────────────────────────────────────────
const rateLimits = new Map();
const blacklist = new Map();
const strikes = new Map();
const RATE_WINDOW = 60 * 1000;
const STRIKE_WINDOW = 10 * 60 * 1000;
const STRIKE_LIMIT = 5;
const BAN_DURATION = 24 * 60 * 60 * 1000;
const RATE_LIMITS = { '/chat': 30, '/submit': 20, '/hint': 20 };
const GLOBAL_LIMIT = 120;

function rateLimit(req, res, next) {
  const ip = req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.ip;
  const now = Date.now();
  const banExpiry = blacklist.get(ip);
  if (banExpiry) {
    if (now < banExpiry) return res.status(403).json({ error: 'Access denied.' });
    blacklist.delete(ip);
  }
  function strike() {
    const s = strikes.get(ip) || { count: 0, start: now };
    if (now - s.start > STRIKE_WINDOW) { s.count = 0; s.start = now; }
    s.count++;
    strikes.set(ip, s);
    if (s.count >= STRIKE_LIMIT) { blacklist.set(ip, now + BAN_DURATION); strikes.delete(ip); }
  }
  if (req.path === '/health' || req.path === '/robots.txt' || req.path === '/sitemap.xml') return next();
  const gKey = ip + '__global';
  const gEntry = rateLimits.get(gKey) || { count: 0, start: now };
  if (now - gEntry.start > RATE_WINDOW) { gEntry.count = 0; gEntry.start = now; }
  gEntry.count++;
  rateLimits.set(gKey, gEntry);
  if (gEntry.count > GLOBAL_LIMIT) { strike(); return res.status(429).json({ error: 'Too many requests.' }); }
  const route = Object.keys(RATE_LIMITS).find(r => req.path.startsWith(r));
  if (!route) return next();
  const key = ip + route;
  const entry = rateLimits.get(key) || { count: 0, start: now };
  if (now - entry.start > RATE_WINDOW) { entry.count = 0; entry.start = now; }
  entry.count++;
  rateLimits.set(key, entry);
  if (entry.count > RATE_LIMITS[route]) { strike(); return res.status(429).json({ error: 'Too many requests.' }); }
  next();
}

app.use(rateLimit);
app.use(express.json({ limit: '20kb' }));
app.use((req, res, next) => { if (req.path !== '/') res.set('Cache-Control', 'no-store'); next(); });

setInterval(() => {
  const now = Date.now();
  for (const [k, v] of rateLimits) { if (v.start < now - RATE_WINDOW) rateLimits.delete(k); }
  for (const [k, v] of strikes) { if (now - v.start > STRIKE_WINDOW) strikes.delete(k); }
  for (const [k, v] of blacklist) { if (now > v) blacklist.delete(k); }
}, 5 * 60 * 1000);

// ── Sessions ──────────────────────────────────────────────────────────────────
const SESSION_TTL = 4 * 60 * 60 * 1000;
const sessions = new Map();

function getSession(id) {
  const now = Date.now();
  let sess = sessions.get(id);
  if (!sess) { sess = { lastSeen: now, chatHistory: [] }; sessions.set(id, sess); }
  else sess.lastSeen = now;
  return sess;
}

setInterval(() => {
  const cutoff = Date.now() - SESSION_TTL;
  for (const [id, sess] of sessions) { if (sess.lastSeen < cutoff) sessions.delete(id); }
}, 30 * 60 * 1000);

// ── SAT timing ────────────────────────────────────────────────────────────────
const MODULE_TIME = { 'RW': 32 * 60, 'Math': 35 * 60 };

// ── AI chatbot ────────────────────────────────────────────────────────────────
const SAT_KNOWLEDGE = {
  format: 'The Digital SAT has 2 sections:\n1. Reading and Writing (RW): 2 modules, 27 questions each, 32 minutes each = 64 min total\n2. Math: 2 modules, 22 questions each, 35 minutes each = 70 min total\nTotal: 134 minutes (2 hours 14 minutes)\nScoring: 400-1600 (200-800 per section)\nThe test is adaptive: Module 2 difficulty depends on Module 1 performance.',
  rw_domains: 'Reading and Writing question types:\n- Information and Ideas: Central Ideas, Details, Command of Evidence, Inferences\n- Craft and Structure: Words in Context, Text Structure and Purpose, Cross-Text Connections\n- Expression of Ideas: Rhetorical Synthesis, Transitions\n- Standard English Conventions: Boundaries, Form/Structure/Sense',
  math_domains: 'Math question types:\n- Algebra: Linear equations, systems, inequalities\n- Advanced Math: Nonlinear equations, functions, equivalent expressions\n- Problem-Solving and Data Analysis: Ratios, rates, percentages, statistics, probability\n- Geometry and Trigonometry: Area, volume, lines, angles, triangles, circles, trig',
  scoring: 'SAT Scoring:\n- Total score: 400-1600 (200-800 per section)\n- Each section (RW and Math) scored 200-800\n- Scores are multiples of 10\n- National average: ~1010 total (~505 per section)\n- No penalty for wrong answers -- always guess\n- Adaptive: strong Module 1 leads to harder Module 2 (higher ceiling and higher potential score)\n- Top colleges: typically 1400+ competitive, 1500+ highly selective\n\nHow this platform estimates your score:\n- We show an estimated 200-800 section score based on your raw accuracy\n- Formula: 200 + (correct/answered) x 600, rounded to nearest 10\n- Official College Board scores use equating (adjusting for test difficulty) so your real score may differ\n- Color guide: green = 700+ (excellent), yellow = 550-699 (good), red = below 550 (needs work)\n\nTiming per module (matches real SAT):\n- Reading & Writing: 32 minutes per module, 27 questions\n- Math: 35 minutes per module, 22 questions\n- Full test: 2 RW modules + 2 Math modules = 134 minutes total',
  strategies: 'General SAT Strategies:\n- Process of Elimination (POE): eliminate clearly wrong answers first\n- Back-solving: plug answer choices into math problems\n- For RW: the answer must be directly supported by the passage text\n- For Math: re-read the question after solving to confirm you answered what was asked\n- Flag and return: flag uncertain questions, finish the module, then return\n- Time management: ~71 sec/question RW, ~95 sec/question Math',
  calculator: 'Calculator policy:\n- The Desmos graphing calculator is built into the Math section\n- You can use your own approved calculator\n- Both modules of Math allow calculator use\n- Desmos tips: graph equations to find intersections, use sliders for exploration'
};

function satChatReply(question, context) {
  const q = question.toLowerCase().trim();
  if (/how (long|many|much time)|duration|time limit|minutes|hours/.test(q)) return SAT_KNOWLEDGE.format;
  if (/reading|writing|r&w|rw|craft|structure|expression|convention/.test(q) && !/math/.test(q)) return SAT_KNOWLEDGE.rw_domains;
  if (/math|algebra|geometry|trig|equation|function/.test(q) && !/reading|writing/.test(q)) return SAT_KNOWLEDGE.math_domains;
  if (/scor|point|800|1600|400|average|percentile/.test(q)) return SAT_KNOWLEDGE.scoring;
  if (/strateg|tip|trick|approach|how to|best way|advice/.test(q)) return SAT_KNOWLEDGE.strategies;
  if (/calculator|desmos|graph/.test(q)) return SAT_KNOWLEDGE.calculator;
  if (/adaptive|module 2|harder|easier|difficulty/.test(q))
    return 'The Digital SAT is section-adaptive. Your Module 1 performance determines whether you get the harder or easier Module 2.\n\n- Strong Module 1 -> Harder Module 2 (higher score ceiling, up to 800)\n- Weak Module 1 -> Easier Module 2 (lower score ceiling)\n\nStrategy: aim to answer as many Module 1 questions correctly as possible.';
  if (/guess|skip|blank|omit/.test(q))
    return 'Always guess -- there is NO penalty for wrong answers on the Digital SAT. A random guess gives you a 25% chance; leaving it blank gives you 0%.';
  if (/passage|evidence|support|claim/.test(q))
    return 'For Reading and Writing questions:\n- The correct answer must be directly supported by the passage text\n- Avoid answers that are "probably true" -- they must be proven by the text\n- For Command of Evidence questions, find the specific lines that support the claim';
  if (/word|vocabulary|context|meaning/.test(q))
    return 'Words in Context strategy:\n1. Cover the choices and predict a word that fits\n2. Look for context clues in surrounding sentences\n3. The correct word fits the tone and meaning of the passage\n4. Eliminate choices that are too extreme or change the meaning';
  if (/transition|rhetorical|synthesis/.test(q))
    return 'Transitions: choose the word that shows the correct logical relationship.\n- Contrast: however, although, despite\n- Addition: furthermore, moreover, also\n- Cause/Effect: therefore, thus, consequently\n\nRhetorical Synthesis: combine the bullet points into a sentence that accomplishes the stated goal.';
  if (/linear|system|inequality/.test(q))
    return 'Linear Algebra tips:\n- Systems: substitution or elimination\n- Inequalities: flip the sign when multiplying/dividing by a negative\n- Slope-intercept: y = mx + b\n- Parallel lines have equal slopes; perpendicular lines have negative reciprocal slopes';
  if (/quadratic|parabola|vertex|discriminant/.test(q))
    return 'Quadratic equations:\n- Standard form: ax^2 + bx + c = 0\n- Quadratic formula: x = (-b +/- sqrt(b^2 - 4ac)) / 2a\n- Discriminant b^2 - 4ac: positive = 2 roots, zero = 1 root, negative = no real roots\n- Vertex form: a(x-h)^2 + k, vertex at (h, k)';
  if (/percent|ratio|rate|proportion/.test(q))
    return 'Percent and ratio tips:\n- Percent change = (new - old) / old * 100\n- Part/Whole = Percent/100\n- For proportions: cross-multiply\n- Weighted average: sum of (value * weight) / sum of weights';
  if (/circle|arc|sector|radian/.test(q))
    return 'Circle formulas:\n- Area = pi * r^2\n- Circumference = 2 * pi * r\n- Arc length = (angle/360) * 2 * pi * r\n- Radians: 2*pi = 360 degrees\n- The SAT provides a reference sheet with key formulas';
  if (context && context.questionText) {
    // Build a real explanation from the question data even without LLM
    const domain = context.domain || 'rw';
    const chosen = context.chosen;
    const correct = context.correct;
    const choices = context.choices || {};
    const lines = [];
    if (correct && chosen && chosen === correct) {
      lines.push('You got it right! Here is why ' + correct + ' is the correct answer:');
    } else if (correct && chosen && chosen !== correct) {
      lines.push('The correct answer is ' + correct + '. Here is why:');
    } else {
      lines.push('Here is how to approach this question:');
    }
    if (domain === 'math') {
      lines.push('');
      lines.push('MATH APPROACH:');
      lines.push('1. Identify what the question is asking for');
      lines.push('2. Write down the given information');
      lines.push('3. Choose the appropriate formula or strategy');
      lines.push('4. Work through each step carefully');
      lines.push('5. Check your answer by substituting back in');
      if (correct && choices[correct]) {
        lines.push('');
        lines.push('The correct answer ' + correct + ') ' + choices[correct] + ' satisfies all the conditions in the problem.');
      }
      if (chosen && chosen !== correct && choices[chosen]) {
        lines.push('');
        lines.push('Choice ' + chosen + ') ' + choices[chosen] + ' is incorrect — double-check your calculation.');
      }
    } else {
      lines.push('');
      lines.push('READING & WRITING APPROACH:');
      lines.push('1. Re-read the passage carefully');
      lines.push('2. Find the specific lines that support the answer');
      lines.push('3. The correct answer must be directly stated or implied by the text');
      lines.push('4. Eliminate choices that go beyond what the passage says');
      if (correct && choices[correct]) {
        lines.push('');
        lines.push('Choice ' + correct + ') ' + choices[correct] + ' is best supported by the passage text.');
      }
      if (chosen && chosen !== correct && choices[chosen]) {
        lines.push('');
        lines.push('Choice ' + chosen + ') ' + choices[chosen] + ' is incorrect — it may be too extreme, not in the passage, or the opposite of what is stated.');
      }
    }
    lines.push('');
    lines.push('Note: The AI tutor (Groq) is temporarily at its daily limit. For a full step-by-step explanation, please try again after midnight UTC.');
    return lines.join('\n');
  }
  return 'I can help you with:\n- SAT format and timing\n- Reading & Writing strategies\n- Math strategies\n- Scoring and adaptive testing\n\nTry asking: "How do I approach Words in Context?" or "Explain the quadratic formula" or "What are the best Math strategies?"';
}

// ── Routes ────────────────────────────────────────────────────────────────────
app.get('/favicon.svg', (req, res) => { res.set('Cache-Control', 'public, max-age=86400'); res.sendFile(path.join(__dirname, 'public', 'favicon.svg')); });
app.get('/favicon.ico', (req, res) => { res.set('Cache-Control', 'public, max-age=86400'); res.sendFile(path.join(__dirname, 'public', 'favicon.ico')); });
app.get('/llama.png', (req, res) => { res.set('Cache-Control', 'public, max-age=86400'); res.sendFile(path.join(__dirname, 'public', 'llama.png')); });
app.get('/llama-icon.png', (req, res) => { res.set('Cache-Control', 'public, max-age=86400'); res.sendFile(path.join(__dirname, 'public', 'llama-icon.png')); });

app.get('/health', (req, res) => res.sendStatus(200));

app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send('User-agent: *\nAllow: /\nSitemap: https://sat.allaml.ai/sitemap.xml\n');
});

app.get('/sitemap.xml', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  res.set('Cache-Control', 'public, max-age=3600');
  res.type('application/xml').send('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://sat.allaml.ai/</loc><lastmod>' + today + '</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>');
});

app.get('/', (req, res) => { res.set('Cache-Control', 'no-cache'); res.sendFile(path.join(__dirname, 'public', 'index.html')); });

app.get('/tests', (req, res) => {
  const tests = Object.keys(_questionBank).sort((a, b) => {
    return parseInt(a.replace('bbpt','')) - parseInt(b.replace('bbpt',''));
  }).map(testId => {
    const t = _questionBank[testId];
    const num = t.testNum || parseInt(testId.replace('bbpt',''));
    const modules = Object.keys(t.modules);
    const totalQ = modules.reduce((s, m) => s + t.modules[m].length, 0);
    return {
      testId,
      label: 'Practice Test ' + num,
      modules,
      moduleLabels: {
        'Math': 'Math (' + (t.modules['Math'] ? t.modules['Math'].length : 0) + ' questions)',
        'RW': 'Reading & Writing (' + (t.modules['RW'] ? t.modules['RW'].length : 0) + ' questions)'
      },
      totalQ
    };
  });
  // Prepend the Full SAT Simulation as the first option
  const simulation = {
    testId: 'simulation',
    label: 'Full SAT Simulation',
    simulation: true,
    modules: ['RW', 'Math'],
    moduleLabels: {
      'RW': 'Reading & Writing (27 questions, randomized)',
      'Math': 'Math (22 questions, randomized)'
    },
    totalQ: 49,
    description: 'Randomized questions drawn from all 11 practice tests — different every time'
  };
  res.json({ tests: [simulation, ...tests], bankReady: _bankReady });
});

// Generate a randomized simulation test — new set every request
app.get('/questions/simulation', (req, res) => {
  const section = req.query.section;
  if (!section || !['RW', 'Math'].includes(section)) return res.status(400).json({ error: 'section must be RW or Math' });

  // Collect all questions of this section across all tests
  // Exclude SPR (student-produced response) questions — no A-D choices
  const allQ = [];
  Object.values(_questionBank).forEach(t => {
    if (t.modules[section]) {
      t.modules[section].forEach(q => {
        if (!q.spr && Object.keys(q.choices).length >= 2 && q.answer) allQ.push(q);
      });
    }
  });

  // Target counts matching real SAT
  const target = section === 'RW' ? 27 : 22;

  // Fisher-Yates shuffle
  const shuffled = allQ.slice();
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  // Take target count, re-number 1..N
  const selected = shuffled.slice(0, target).map((q, idx) => ({
    id: 'sim_' + section + '_' + (idx + 1) + '_' + q.id,
    num: idx + 1,
    text: q.text,
    passage: q.passage || '',
    choices: q.choices,
    answer: q.answer,
    domain: q.domain,
    spr: q.spr || false,
    graph: q.graph || null,
    tableData: q.tableData || null
  }));

  const timeSeconds = section === 'RW' ? 32 * 60 : 35 * 60;
  res.json({ testId: 'simulation', section, questions: selected, timeSeconds });
});

app.get('/questions', (req, res) => {
  const { testId, section } = req.query;
  if (!testId || !section) return res.status(400).json({ error: 'testId and section required' });
  const t = _questionBank[testId];
  if (!t || !t.modules[section]) return res.status(404).json({ error: 'Test/section not found.' });
  const questions = t.modules[section].map(q => ({ id: q.id, num: q.num, text: q.text, passage: q.passage || '', choices: q.choices, answer: q.answer, domain: q.domain, spr: q.spr || false, graph: q.graph || null, explanation: q.explanation || null, tableData: q.tableData || null }));
  res.json({ testId, section, questions, timeSeconds: MODULE_TIME[section] || 35 * 60 });
});

app.post('/submit', (req, res) => {
  const { testId, section, answers } = req.body;
  if (!testId || !section || !answers) return res.status(400).json({ error: 'testId, section, answers required' });
  const t = _questionBank[testId];
  if (!t || !t.modules[section]) return res.status(404).json({ error: 'Test/section not found' });
  const questions = t.modules[section];
  let correct = 0, incorrect = 0, omitted = 0;
  const results = questions.map(q => {
    const chosen = answers[q.id];
    if (!chosen) { omitted++; return { id: q.id, num: q.num, chosen: null, correct: q.answer, status: 'omitted' }; }
    const isCorrect = q.answer && chosen === q.answer;
    if (isCorrect) correct++; else incorrect++;
    return { id: q.id, num: q.num, chosen, correct: q.answer, status: isCorrect ? 'correct' : (q.answer ? 'incorrect' : 'submitted') };
  });
  const hasAnswers = questions.some(q => q.answer);
  res.json({ testId, section, correct, incorrect, omitted, total: questions.length, score: hasAnswers ? Math.round(correct / questions.length * 100) : null, results });
});

app.post('/hint', (req, res) => {
  const { testId, section, questionId } = req.body;
  if (!testId || !section || !questionId) return res.status(400).json({ error: 'testId, section, questionId required' });
  const t = _questionBank[testId];
  if (!t || !t.modules[section]) return res.status(404).json({ error: 'Test/section not found' });
  const q = t.modules[section].find(x => x.id === questionId);
  if (!q) return res.status(404).json({ error: 'Question not found' });
  const hint = q.explanation || (q.domain === 'math'
    ? 'Math approach:\n1. Identify what the question is asking\n2. Write down the given information\n3. Choose the appropriate formula or strategy\n4. Solve step by step\n5. Check your answer by plugging back in'
    : 'Reading & Writing approach:\n1. Read the question stem carefully\n2. Go back to the passage and find the relevant section\n3. Use Process of Elimination\n4. The correct answer must be directly supported by the text');
  res.json({ questionId, hint, answer: q.answer, domain: q.domain });
});

app.post('/chat', async (req, res) => {
  const { message, context } = req.body;
  if (!message || typeof message !== 'string') return res.status(400).json({ error: 'No message provided.' });

  // Serve cached explanation instantly if available and this is an initial explain request
  if (context && context.questionId && context.isExplainRequest) {
    const t = Object.values(_questionBank).find(t => Object.values(t.modules).some(m => m.some(q => q.id === context.questionId)));
    if (t) {
      const q = Object.values(t.modules).flat().find(q => q.id === context.questionId);
      if (q && q.explanation) {
        const cachedGeminiPrompt = 'I am studying for the SAT. Please provide a deeper explanation for this question:\n\n' + (context.questionText || '') + (context.choices ? '\nChoices: ' + Object.entries(context.choices).map(([k,v])=>k+') '+v).join(' | ') : '') + (context.correct ? '\nCorrect answer: ' + context.correct : '');
        return res.json({ reply: q.explanation, ai: true, cached: true, geminiUrl: 'https://gemini.google.com/app', geminiPrompt: cachedGeminiPrompt });
      }
    }
  }


  const section = context && context.section === 'RW' ? 'Reading & Writing' : 'Math';

  const system = 'You are an expert SAT tutor. Answer the student\'s follow-up question concisely.\n' +
    'For READING & WRITING questions:\n' +
    '- Quote the exact passage text that supports the answer\n' +
    '- Explain why the correct answer is directly supported by the passage\n' +
    '- Explain why each wrong answer fails (too extreme, not in passage, opposite meaning, etc.)\n' +
    '- For Words in Context: explain the meaning as used in context\n' +
    '- For Transitions: name the logical relationship (contrast, addition, cause/effect, example)\n\n' +
    'For MATH questions:\n' +
    '- Define variables and state what you are solving for\n' +
    '- Show every calculation step clearly\n' +
    '- State which formula or concept applies and why\n' +
    '- Check the answer by substituting back\n' +
    '- Point out the common mistake students make on this type\n\n' +
    'If the correct answer is unknown, reason through the question and identify the most likely correct answer.\n' +
    'Always end with: Does that make sense? Feel free to ask me any follow-up questions in the chat!\n' +
    'Be encouraging. Use plain text, no markdown.';

  let user = message;
  if (context && context.questionText) {
    const parts = [];
    const testNum = (context.testId || '').replace('bbpt', '');
    parts.push('SAT QUESTION (Practice Test ' + testNum + ', ' + section + ', Question ' + (context.questionNum || '') + '):');
    if (context.passage && context.passage.length > 10) parts.push('\nPASSAGE:\n' + context.passage);
    parts.push('\nQUESTION:\n' + context.questionText);
    if (context.choices && Object.keys(context.choices).length > 0) {
      parts.push('\nANSWER CHOICES:');
      Object.entries(context.choices).forEach(function(e) { parts.push(e[0] + ') ' + e[1]); });
    }
    if (context.chosen) {
      const chosenText = context.choices && context.choices[context.chosen] ? context.choices[context.chosen] : '';
      parts.push('\nSTUDENT CHOSE: ' + context.chosen + (chosenText ? ') ' + chosenText : ''));
    }
    if (context.correct) {
      const correctText = context.choices && context.choices[context.correct] ? context.choices[context.correct] : '';
      parts.push('CORRECT ANSWER: ' + context.correct + (correctText ? ') ' + correctText : ''));
      if (context.chosen) parts.push(context.chosen === context.correct ? 'The student answered CORRECTLY.' : 'The student answered INCORRECTLY.');
    } else {
      parts.push('(Correct answer not available - reason through the question to find the best answer)');
    }
    parts.push('\nSTUDENT ASKS: ' + message);
    user = parts.join('\n');
  }

  const llmReply = await callLLM(system, user);
  const reply = llmReply || satChatReply(message, context || {});

  // Build a pre-filled Gemini link with the full question context
  function buildGeminiPrompt() {
    const parts = ['I am studying for the SAT and need help with this question.'];
    if (context && context.questionText) {
      const section = context.section === 'RW' ? 'Reading & Writing' : 'Math';
      parts.push('\nSAT Practice Test ' + (context.testId||'').replace('bbpt','') + ' — ' + section + ', Question ' + (context.questionNum||'') + ':');
      if (context.passage && context.passage.length > 10) parts.push('\nPassage: ' + context.passage.slice(0,400));
      parts.push('\nQuestion: ' + context.questionText.slice(0,300));
      if (context.choices && Object.keys(context.choices).length) {
        parts.push('Choices: ' + Object.entries(context.choices).map(([k,v])=>k+') '+v).join(' | '));
      }
      if (context.correct) parts.push('Correct answer: ' + context.correct);
      if (context.tableData && !context.tableData.includes('[Table data not available')) {
        parts.push('\nTABLE DATA:\n' + context.tableData);
      } else if (context.tableData && context.tableData.includes('[Table data not available')) {
        parts.push('\nNOTE: This question references a table from the original PDF that could not be extracted. Please explain the method for solving this type of problem step by step.');
      } else if (/table (above|below|shows)|the table/i.test(context.questionText || '')) {
        parts.push('\nNOTE: This question references a table that was not extractable from the PDF. Please explain the method for solving this type of problem step by step.');
      }
      // Include graph data if available
      if (context.graph) {
        const g = context.graph;
        if (g.type === 'chartjs' && g.labels && g.datasets && g.datasets[0]) {
          const rows = g.labels.map((l, i) => l + ': ' + g.datasets[0].data[i] + (g.yLabel ? ' ' + g.yLabel.replace(/[()]/g,'') : '')).join(', ');
          parts.push('\nGRAPH DATA (' + (g.chartType||'chart') + ') — ' + (g.xLabel||'x') + ' vs ' + (g.yLabel||'y') + ':\n' + rows);
        } else if (g.type === 'desmos') {
          parts.push('\nGRAPH: Equations plotted: ' + (g.expressions||[]).join(', '));
        }
      }
      // Include graph data if available
      if (context.graph) {
        const g = context.graph;
        if (g.type === 'chartjs' && g.labels && g.datasets && g.datasets[0]) {
          const rows = g.labels.map((l, i) => l + ': ' + g.datasets[0].data[i] + (g.yLabel ? ' ' + g.yLabel.replace(/[()]/g,'') : '')).join(', ');
          parts.push('\nGRAPH DATA (' + (g.chartType||'chart') + ') — ' + (g.xLabel||'x') + ' vs ' + (g.yLabel||'y') + ':\n' + rows);
        } else if (g.type === 'desmos') {
          parts.push('\nGRAPH: Equations plotted: ' + (g.expressions||[]).join(', '));
        }
      }
    }
    parts.push('\nMy question: ' + message);
    return parts.join('\n');
  }

  const geminiPrompt = buildGeminiPrompt();

  // Always offer Gemini link for deeper exploration
  res.json({ reply, ai: !!llmReply, geminiUrl: 'https://gemini.google.com/app', geminiPrompt });
});

// ── Start ─────────────────────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || PORT_DEFAULT);
http.createServer(app).listen(PORT, '0.0.0.0', () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════╗');
  console.log('║   📚  AllaML SAT Practice Platform                  ║');
  console.log('╠══════════════════════════════════════════════════════╣');
  console.log('║   Local:  http://localhost:' + String(PORT).padEnd(26) + '║');
  console.log('║   Public: https://sat.allaml.ai                     ║');
  console.log('╚══════════════════════════════════════════════════════╝');
  console.log('');
  if (process.env.NODE_ENV !== 'production') exec('start "" "http://localhost:' + PORT + '"');
});
