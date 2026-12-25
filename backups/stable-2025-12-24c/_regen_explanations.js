// _regen_explanations.js — Regenerate explanations where explanation references wrong answer letter.
// Model chain: gemini-3.5-flash → gemini-3.1-flash-lite (on 429) → groq openai/gpt-oss-20b (final fallback)
// Resume-safe: skips questions whose explanation already matches the answer.
const fs = require('fs');
const https = require('https');

// Auto-load API keys
function loadEnv(p) { try { fs.readFileSync(p,'utf8').split('\n').forEach(l=>{const i=l.indexOf('=');if(i>0)process.env[l.slice(0,i).trim()]=l.slice(i+1).trim();}); } catch(e){} }
loadEnv('C:\\BetterNotesDBA\\.env');
loadEnv('.env');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GROQ_API_KEY   = process.env.GROQ_API_KEY;
if (!GEMINI_API_KEY && !GROQ_API_KEY) { console.error('No API keys found'); process.exit(1); }

let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
function save() { fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2)); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// ── Model state ────────────────────────────────────────────────────────────
let geminiModel = 'gemini-3.5-flash';
const GEMINI_MODELS = ['gemini-3.5-flash', 'gemini-3.1-flash-lite'];

// ── API calls ──────────────────────────────────────────────────────────────
function geminiCall(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 600, temperature: 0.3 }
    });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models/${geminiModel}:generateContent?key=${GEMINI_API_KEY}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => {
        if (res.statusCode === 429) { reject(new Error('RATE_LIMIT_429')); return; }
        if (res.statusCode === 503) { reject(new Error('UNAVAILABLE_503')); return; }
        try {
          const j = JSON.parse(data);
          const text = j.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) resolve(text.trim());
          else reject(new Error(`gemini no text: ${data.slice(0,100)}`));
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.setTimeout(25000, () => { req.destroy(); reject(new Error('timeout')); });
    req.write(body); req.end();
  });
}

function groqCall(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: 'openai/gpt-oss-20b',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 600, temperature: 0.3,
    });
    const req = https.request({
      hostname: 'api.groq.com',
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: { 'Authorization': `Bearer ${GROQ_API_KEY}`, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
    }, res => {
      let data = '';
      res.on('data', d => data += d);
      res.on('end', () => {
        if (res.statusCode === 429) { reject(new Error('RATE_LIMIT_429')); return; }
        try {
          const j = JSON.parse(data);
          if (j.choices?.[0]?.message?.content) resolve(j.choices[0].message.content.trim());
          else reject(new Error(`groq no text: ${data.slice(0,100)}`));
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.setTimeout(25000, () => { req.destroy(); reject(new Error('timeout')); });
    req.write(body); req.end();
  });
}

// ── Prompt ─────────────────────────────────────────────────────────────────
function buildPrompt(q) {
  const choiceLines = Object.entries(q.choices||{}).map(([k,v])=>`${k}) ${v}`).join('\n');
  const passage = q.passage ? `\nPASSAGE:\n${q.passage.slice(0,800)}\n` : '';
  return `You are an SAT tutor. Explain why the answer to this SAT question is correct.
${passage}
QUESTION: ${q.text}

CHOICES:
${choiceLines}

CORRECT ANSWER: ${q.answer}) ${q.choices[q.answer]}

Write a clear, concise explanation (3-5 sentences) of why answer ${q.answer} is correct and why the other choices are wrong. Start with "The correct answer is ${q.answer}."`;
}

// ── Call with full fallback chain ──────────────────────────────────────────
async function callLLM(prompt) {
  // Try each Gemini model first
  for (const model of GEMINI_MODELS) {
    geminiModel = model;
    try {
      return await geminiCall(prompt);
    } catch(e) {
      if (e.message.includes('429') || e.message.includes('503')) {
        process.stdout.write(` [${model} ${e.message.includes('429')?'429':'503'}, trying next]`);
        await sleep(4000);
        continue;
      }
      throw e; // non-rate-limit error — propagate
    }
  }
  // All Gemini exhausted — try Groq
  if (GROQ_API_KEY) {
    process.stdout.write(' [groq fallback]');
    return await groqCall(prompt);
  }
  throw new Error('All models exhausted');
}

// ── Questions to fix ───────────────────────────────────────────────────────
const MISMATCH_IDS = [
  'bbpt1_Math_3','bbpt1_Math_6','bbpt1_Math_9','bbpt1_Math_22',
  'bbpt1_RW_14','bbpt1_RW_15','bbpt1_RW_16','bbpt1_RW_24',
  'bbpt10_RW_11','bbpt10_RW_25',
  'bbpt11_Math_4','bbpt11_Math_8','bbpt11_RW_9','bbpt11_RW_11','bbpt11_RW_13','bbpt11_RW_20',
  'bbpt2_RW_9','bbpt2_RW_15','bbpt2_RW_16',
  'bbpt3_RW_6','bbpt3_RW_10','bbpt3_RW_18','bbpt3_RW_23','bbpt3_RW_24','bbpt3_RW_27',
  'bbpt4_RW_6','bbpt4_RW_15','bbpt4_RW_17','bbpt4_RW_18','bbpt4_RW_19','bbpt4_RW_21','bbpt4_RW_22','bbpt4_RW_23','bbpt4_RW_25','bbpt4_RW_27',
  'bbpt5_Math_5','bbpt5_RW_8','bbpt5_RW_9','bbpt5_RW_12','bbpt5_RW_19','bbpt5_RW_21',
  'bbpt6_RW_8','bbpt6_RW_9','bbpt6_RW_16','bbpt6_RW_17','bbpt6_RW_20','bbpt6_RW_25','bbpt6_RW_27',
  'bbpt7_Math_13','bbpt7_RW_7','bbpt7_RW_14','bbpt7_RW_17','bbpt7_RW_20',
  'bbpt8_RW_9','bbpt8_RW_23','bbpt8_RW_24',
  'bbpt9_Math_22','bbpt9_RW_7','bbpt9_RW_16','bbpt9_RW_24','bbpt9_RW_27',
];

function stillMismatched(q) {
  if (!q?.answer) return false;
  const exp = (q.explanation||'').toLowerCase();
  const m = exp.match(/\b(?:option|choice|answer)\s+(?:is\s+)?([a-d])\b|\(([a-d])\)\s+is\s+correct|\bcorrect\s+(?:answer\s+)?(?:is\s+)?\(?([a-d])\)?/i);
  if (!m) return false;
  const letter = (m[1]||m[2]||m[3]||'').toUpperCase();
  return letter && letter !== q.answer;
}

async function main() {
  const toFix = MISMATCH_IDS.filter(id => stillMismatched(findQ(id)));
  console.log(`\nUsing: ${geminiModel} → gemini-3.1-flash-lite → groq (fallbacks)`);
  console.log(`Regenerating ${toFix.length} explanations...\n`);

  let done = 0, errors = 0;
  for (const id of toFix) {
    const q = findQ(id);
    process.stdout.write(`[${done+errors+1}/${toFix.length}] ${id}... `);
    try {
      q.explanation = await callLLM(buildPrompt(q));
      done++;
      console.log('✓');
      if (done % 5 === 0) save();
      await sleep(2000);
    } catch(e) {
      console.log(`✗ ${e.message}`);
      errors++;
      await sleep(5000);
    }
  }

  save();
  console.log(`\nDone. fixed=${done} errors=${errors}`);
  if (errors > 0) console.log('Re-run to retry failed questions.');
}

main();
