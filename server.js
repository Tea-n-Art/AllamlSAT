'use strict';
const express = require('express');
const path = require('path');
const fs = require('fs');
const http = require('http');
const net = require('net');
const { exec } = require('child_process');
const PDFParser = require('pdf2json');

const app = express();
const DATA_DIR = __dirname;
const PORT_DEFAULT = 7001;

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

// ── PDF parsing ───────────────────────────────────────────────────────────────
function extractPDFText(filePath) {
  return new Promise((resolve, reject) => {
    const p = new PDFParser(null, 1);
    const _warn = console.warn; console.warn = () => {};
    p.on('pdfParser_dataReady', () => { console.warn = _warn; resolve(p.getRawTextContent()); p.destroy(); });
    p.on('pdfParser_dataError', e => { console.warn = _warn; reject(new Error(e.parserError)); });
    p.loadPDF(filePath);
  });
}

// ── PDF knowledge base ────────────────────────────────────────────────────────
// Cache parsed PDF text keyed by filename
const _pdfCache = {};

async function getPDFText(filename) {
  if (_pdfCache[filename]) return _pdfCache[filename];
  const filePath = path.join(DATA_DIR, filename);
  if (!fs.existsSync(filePath)) return null;
  try {
    const text = await extractPDFText(filePath);
    _pdfCache[filename] = text;
    return text;
  } catch (e) {
    console.error('PDF parse error for ' + filename + ': ' + e.message);
    return null;
  }
}

// List all SAT PDFs available
function listSATPDFs() {
  return fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.pdf'));
}

// ── SAT question bank (parsed from PDFs) ─────────────────────────────────────
// In-memory store: { testId, module, section, questions: [{id, text, choices, answer, explanation, domain}] }
const _questionBank = {};
let _bankReady = false;

// Parse a Bluebook practice test PDF into questions
// Returns array of question objects
function parseBluebookPDF(text, testId, section) {
  const questions = [];
  // Bluebook PDFs use numbered questions. Extract blocks like:
  // "1\n<question text>\nA) ...\nB) ...\nC) ...\nD) ..."
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l.length > 0);
  let i = 0;
  let qNum = 0;
  while (i < lines.length) {
    // Look for a standalone number that starts a question
    if (/^\d{1,3}$/.test(lines[i])) {
      const num = parseInt(lines[i]);
      if (num === qNum + 1 && num <= 98) {
        qNum = num;
        const qLines = [];
        const choices = {};
        i++;
        // Collect question text until we hit choices
        while (i < lines.length && !/^[A-D][.)]\s/.test(lines[i]) && !/^\d{1,3}$/.test(lines[i])) {
          qLines.push(lines[i]);
          i++;
        }
        // Collect choices A-D
        while (i < lines.length && /^[A-D][.)]\s/.test(lines[i])) {
          const letter = lines[i][0];
          choices[letter] = lines[i].slice(3).trim();
          i++;
        }
        if (qLines.length > 0 && Object.keys(choices).length >= 2) {
          questions.push({
            id: testId + '_' + section + '_' + qNum,
            num: qNum,
            text: qLines.join(' '),
            choices,
            answer: null,
            explanation: null,
            domain: section.includes('Math') ? 'math' : 'rw',
            testId,
            section
          });
        }
        continue;
      }
    }
    i++;
  }
  return questions;
}

async function buildQuestionBank() {
  const pdfs = listSATPDFs();
  let total = 0;
  for (const pdf of pdfs) {
    // Determine test ID and section from filename
    // e.g. "Digital SAT BBPT#1 Math (upd 8-7-24).pdf"
    const testMatch = pdf.match(/BBPT#(\d+)/i) || pdf.match(/practice-test-(\d+)/i);
    const isMath = /math/i.test(pdf);
    const isRW = /r&w|reading|writing/i.test(pdf);
    const isAnswers = /answer/i.test(pdf);
    if (!testMatch) continue;
    const testId = 'bbpt' + testMatch[1];
    const section = isMath ? 'Math' : (isRW ? 'RW' : (isAnswers ? 'Answers' : 'Other'));
    if (section === 'Other' || section === 'Answers') continue;
    const text = await getPDFText(pdf);
    if (!text) continue;
    const questions = parseBluebookPDF(text, testId, section);
    if (questions.length > 0) {
      if (!_questionBank[testId]) _questionBank[testId] = { testId, modules: {} };
      _questionBank[testId].modules[section] = questions;
      total += questions.length;
      console.log('Parsed ' + questions.length + ' questions from ' + pdf);
    }
  }
  _bankReady = true;
  console.log('Question bank ready: ' + total + ' questions across ' + Object.keys(_questionBank).length + ' tests.');
}

// ── Sessions ──────────────────────────────────────────────────────────────────
const SESSION_TTL = 4 * 60 * 60 * 1000;
const sessions = new Map();

function getSession(id) {
  const now = Date.now();
  let sess = sessions.get(id);
  if (!sess) {
    sess = {
      lastSeen: now,
      testId: null,
      section: null,
      currentQ: 0,
      answers: {},       // qId -> chosen letter
      flagged: new Set(),
      startTime: null,
      timeLeft: null,
      chatHistory: []
    };
    sessions.set(id, sess);
  } else {
    sess.lastSeen = now;
  }
  return sess;
}

setInterval(() => {
  const cutoff = Date.now() - SESSION_TTL;
  for (const [id, sess] of sessions) { if (sess.lastSeen < cutoff) sessions.delete(id); }
}, 30 * 60 * 1000);

// ── SAT timing (Bluebook standard) ───────────────────────────────────────────
const MODULE_TIME = {
  'RW_1': 32 * 60,   // Module 1: 32 min, 27 questions
  'RW_2': 32 * 60,   // Module 2: 32 min, 27 questions
  'Math_1': 35 * 60, // Module 1: 35 min, 22 questions
  'Math_2': 35 * 60  // Module 2: 35 min, 22 questions
};

// ── AI chatbot ────────────────────────────────────────────────────────────────
// SAT-specific knowledge base for the assistant
const SAT_KNOWLEDGE = {
  format: `The Digital SAT has 2 sections:
1. Reading and Writing (RW): 2 modules, 27 questions each, 32 minutes each = 64 min total
2. Math: 2 modules, 22 questions each, 35 minutes each = 70 min total
Total: 134 minutes (2 hours 14 minutes)
Scoring: 400-1600 (200-800 per section)
The test is adaptive: Module 2 difficulty depends on Module 1 performance.`,

  rw_domains: `Reading and Writing question types:
- Information and Ideas: Central Ideas, Details, Command of Evidence (Textual & Quantitative), Inferences
- Craft and Structure: Words in Context, Text Structure and Purpose, Cross-Text Connections
- Expression of Ideas: Rhetorical Synthesis, Transitions
- Standard English Conventions: Boundaries, Form/Structure/Sense`,

  math_domains: `Math question types:
- Algebra: Linear equations, systems, inequalities
- Advanced Math: Nonlinear equations, functions, equivalent expressions
- Problem-Solving and Data Analysis: Ratios, rates, percentages, statistics, probability
- Geometry and Trigonometry: Area, volume, lines, angles, triangles, circles, trig`,

  scoring: `SAT Scoring:
- Total score: 400-1600
- Section scores: 200-800 each (RW and Math)
- No penalty for wrong answers -- always guess
- Adaptive: strong Module 1 performance leads to harder Module 2 (higher ceiling)
- National average: ~1010 (roughly 500 per section)
- Top colleges: typically 1400+ competitive, 1500+ highly selective`,

  strategies: `General SAT Strategies:
- Process of Elimination (POE): eliminate clearly wrong answers first
- Back-solving: plug answer choices into math problems
- For RW: the answer must be directly supported by the passage text
- For Math: re-read the question after solving to make sure you answered what was asked
- Flag and return: flag uncertain questions, finish the module, then return
- Time management: ~71 sec/question RW, ~95 sec/question Math`,

  calculator: `Calculator policy:
- The Desmos graphing calculator is built into the Math section
- You can use your own approved calculator
- Both modules of Math allow calculator use (unlike old paper SAT)
- Desmos tips: graph equations to find intersections, use sliders for exploration`
};

function satChatReply(question, context) {
  const q = question.toLowerCase().trim();

  // Format / structure questions
  if (/how (long|many|much time)|duration|time limit|minutes|hours/.test(q))
    return SAT_KNOWLEDGE.format;

  if (/reading|writing|r&w|rw|craft|structure|expression|convention/.test(q) && !/math/.test(q))
    return SAT_KNOWLEDGE.rw_domains;

  if (/math|algebra|geometry|trig|calculus|equation|function/.test(q) && !/reading|writing/.test(q))
    return SAT_KNOWLEDGE.math_domains;

  if (/scor|point|800|1600|400|average|percentile/.test(q))
    return SAT_KNOWLEDGE.scoring;

  if (/strateg|tip|trick|approach|how to|best way|advice/.test(q))
    return SAT_KNOWLEDGE.strategies;

  if (/calculator|desmos|graph/.test(q))
    return SAT_KNOWLEDGE.calculator;

  if (/adaptive|module 2|harder|easier|difficulty/.test(q))
    return 'The Digital SAT is section-adaptive. Your performance on Module 1 determines whether you get the harder or easier version of Module 2.\n\n- Strong Module 1 -> Harder Module 2 (higher score ceiling, up to 800)\n- Weak Module 1 -> Easier Module 2 (lower score ceiling)\n\nStrategy: aim to answer as many Module 1 questions correctly as possible, even if it means spending more time there.';

  if (/guess|skip|blank|omit/.test(q))
    return 'Always guess -- there is NO penalty for wrong answers on the Digital SAT. If you are running out of time, fill in an answer for every remaining question. A random guess gives you a 25% chance of being right; leaving it blank gives you 0%.';

  if (/passage|evidence|support|claim/.test(q))
    return 'For Reading and Writing questions:\n- The correct answer must be directly supported by the passage text\n- Avoid answers that are "probably true" or "make sense" -- they must be proven by the text\n- For Command of Evidence questions, find the specific lines that support the claim\n- For Inference questions, the answer should be the most logical conclusion from what is stated';

  if (/word|vocabulary|context|meaning/.test(q))
    return 'Words in Context strategy:\n1. Cover the answer choices and predict a word that fits the blank\n2. Look for context clues in the surrounding sentences\n3. The correct word fits the tone and meaning of the passage\n4. Eliminate choices that change the meaning or are too extreme\n5. Re-read the sentence with your chosen word to confirm it sounds natural';

  if (/transition|rhetorical|synthesis/.test(q))
    return 'Transitions questions: choose the word/phrase that correctly shows the logical relationship between ideas.\n- Contrast: however, although, despite, on the other hand\n- Addition: furthermore, moreover, in addition, also\n- Cause/Effect: therefore, thus, consequently, as a result\n- Example: for instance, for example, specifically\n\nRhetorical Synthesis: combine the bullet points into a sentence that accomplishes the stated goal.';

  if (/linear|equation|system|inequality/.test(q))
    return 'Linear Algebra tips:\n- For systems of equations: substitution or elimination\n- For inequalities: flip the sign when multiplying/dividing by a negative\n- Slope-intercept form: y = mx + b (m = slope, b = y-intercept)\n- Standard form: ax + by = c\n- Two lines are parallel if they have the same slope; perpendicular if slopes are negative reciprocals';

  if (/quadratic|parabola|vertex|discriminant/.test(q))
    return 'Quadratic equations:\n- Standard form: ax^2 + bx + c = 0\n- Quadratic formula: x = (-b +/- sqrt(b^2 - 4ac)) / 2a\n- Discriminant b^2 - 4ac: positive = 2 real roots, zero = 1 real root, negative = no real roots\n- Vertex form: a(x-h)^2 + k, vertex at (h, k)\n- Factored form: a(x-r)(x-s), roots at x=r and x=s';

  if (/percent|ratio|rate|proportion/.test(q))
    return 'Percent and ratio tips:\n- Percent change = (new - old) / old * 100\n- Part/Whole = Percent/100\n- For proportions: cross-multiply\n- Unit rates: divide to find per-unit value\n- Weighted average: sum of (value * weight) / sum of weights';

  if (/circle|arc|sector|radian/.test(q))
    return 'Circle formulas:\n- Area = pi * r^2\n- Circumference = 2 * pi * r\n- Arc length = (central angle / 360) * 2 * pi * r\n- Sector area = (central angle / 360) * pi * r^2\n- Radians: 2*pi radians = 360 degrees\n- The SAT provides a reference sheet with key formulas';

  // Context-aware: if a question is being reviewed
  if (context && context.questionText) {
    return 'Looking at this question:\n\n"' + context.questionText.slice(0, 200) + '..."\n\nHere are some tips:\n- Read the question stem carefully to identify exactly what is being asked\n- For multiple choice, use Process of Elimination to remove clearly wrong answers\n- Check that your answer is directly supported by the given information\n\nWould you like me to walk through the solution step by step?';
  }

  return 'I can help you with:\n- SAT format and timing\n- Reading & Writing strategies (passages, vocabulary, grammar)\n- Math strategies (algebra, geometry, data analysis)\n- Scoring and adaptive testing\n- Specific question types\n\nTry asking: "How do I approach Words in Context questions?" or "Explain the quadratic formula" or "What are the best strategies for the Math section?"';
}

// ── Routes ────────────────────────────────────────────────────────────────────

app.get('/health', (req, res) => res.sendStatus(200));

app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.send('User-agent: *\nAllow: /\nSitemap: https://sat.allaml.ai/sitemap.xml\n');
});

app.get('/sitemap.xml', (req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  res.set('Cache-Control', 'public, max-age=3600');
  res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://sat.allaml.ai/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>
</urlset>`);
});

app.get('/', (req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// List available tests
app.get('/tests', (req, res) => {
  const tests = Object.keys(_questionBank).map(testId => {
    const t = _questionBank[testId];
    const modules = Object.keys(t.modules);
    const totalQ = modules.reduce((s, m) => s + t.modules[m].length, 0);
    return { testId, modules, totalQ };
  });
  // Also list tests from PDFs not yet parsed
  const pdfs = listSATPDFs();
  const pdfTests = [];
  const seen = new Set(tests.map(t => t.testId));
  for (const pdf of pdfs) {
    const m = pdf.match(/BBPT#(\d+)/i) || pdf.match(/practice-test-(\d+)/i);
    if (!m) continue;
    const testId = 'bbpt' + m[1];
    if (!seen.has(testId)) {
      seen.add(testId);
      pdfTests.push({ testId, label: pdf.replace('.pdf', ''), parsed: false });
    }
  }
  res.json({ tests, pdfTests, bankReady: _bankReady });
});

// Get questions for a test module
app.get('/questions', (req, res) => {
  const { testId, section } = req.query;
  if (!testId || !section) return res.status(400).json({ error: 'testId and section required' });
  const t = _questionBank[testId];
  if (!t || !t.modules[section]) return res.status(404).json({ error: 'Test/section not found. PDF may still be parsing.' });
  const questions = t.modules[section].map(q => ({
    id: q.id, num: q.num, text: q.text, choices: q.choices, domain: q.domain
  }));
  res.json({ testId, section, questions, timeSeconds: MODULE_TIME[section + '_1'] || 35 * 60 });
});

// Submit answers and get score
app.post('/submit', (req, res) => {
  const { testId, section, answers, sid } = req.body;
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
  const total = questions.length;
  const hasAnswers = questions.some(q => q.answer);
  const score = hasAnswers ? Math.round((correct / total) * 100) : null;
  res.json({ testId, section, correct, incorrect, omitted, total, score, results });
});

// Get hint/explanation for a question
app.post('/hint', (req, res) => {
  const { testId, section, questionId, chosen } = req.body;
  if (!testId || !section || !questionId) return res.status(400).json({ error: 'testId, section, questionId required' });
  const t = _questionBank[testId];
  if (!t || !t.modules[section]) return res.status(404).json({ error: 'Test/section not found' });
  const q = t.modules[section].find(x => x.id === questionId);
  if (!q) return res.status(404).json({ error: 'Question not found' });
  let hint = '';
  if (q.domain === 'math') {
    hint = 'Math approach:\n1. Identify what the question is asking\n2. Write down the given information\n3. Choose the appropriate formula or strategy\n4. Solve step by step\n5. Check your answer by plugging back in';
  } else {
    hint = 'Reading & Writing approach:\n1. Read the question stem carefully\n2. Identify the key words in the question\n3. Go back to the passage and find the relevant section\n4. Use Process of Elimination\n5. The correct answer must be directly supported by the text';
  }
  if (q.explanation) hint = q.explanation;
  res.json({ questionId, hint, answer: q.answer, domain: q.domain });
});

// AI chat endpoint
app.post('/chat', (req, res) => {
  const { message, context, sid } = req.body;
  if (!message || typeof message !== 'string') return res.status(400).json({ error: 'No message provided.' });
  const reply = satChatReply(message, context || {});
  res.json({ reply });
});

// Mode detection (local vs public)
app.get('/mode', (req, res) => {
  const isPublic = !!(req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for']);
  res.json({ local: !isPublic });
});

// ── Port helpers ──────────────────────────────────────────────────────────────
function isPortInUse(port) {
  return new Promise(resolve => {
    const srv = net.createServer();
    srv.once('error', () => resolve(true));
    srv.once('listening', () => { srv.close(); resolve(false); });
    srv.listen(port, '0.0.0.0');
  });
}

function openBrowser(url) { exec('start "" "' + url + '"'); }

// ── Start ─────────────────────────────────────────────────────────────────────
async function start() {
  const port = parseInt(process.env.PORT || PORT_DEFAULT);
  const inUse = await isPortInUse(port);
  if (inUse) {
    console.log('Port ' + port + ' in use, trying ' + (port + 1));
  }
  const finalPort = inUse ? port + 1 : port;
  const server = http.createServer(app);
  server.listen(finalPort, '0.0.0.0', () => {
    const url = 'http://localhost:' + finalPort;
    console.log('');
    console.log('╔══════════════════════════════════════════════════════╗');
    console.log('║   📚  AllaML SAT Practice Platform                  ║');
    console.log('╠══════════════════════════════════════════════════════╣');
    console.log('║   Local:  ' + url.padEnd(43) + '║');
    console.log('║   Public: https://sat.allaml.ai                     ║');
    console.log('╚══════════════════════════════════════════════════════╝');
    console.log('');
    openBrowser(url);
    // Parse PDFs in background
    console.log('Parsing SAT PDFs in background...');
    buildQuestionBank().catch(e => console.error('Bank build error:', e.message));
  });
}

start();
