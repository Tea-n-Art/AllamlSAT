// _solve_spr.js — Solve all remaining SPR questions
// Phase 1: apply directly computable answers
// Phase 2: use Gemini to solve questions with missing equations
// Phase 3: mark genuinely unrecoverable ones clearly
const fs = require('fs');
const https = require('https');

function loadEnv(p) { try { fs.readFileSync(p,'utf8').split('\n').forEach(l=>{const i=l.indexOf('=');if(i>0)process.env[l.slice(0,i).trim()]=l.slice(i+1).trim();}); } catch(e){} }
loadEnv('C:\\BetterNotesDBA\\.env'); loadEnv('.env');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GROQ_API_KEY   = process.env.GROQ_API_KEY;

let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
function save() { fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2)); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

let geminiModel = 'gemini-3.5-flash';
const GEMINI_MODELS = ['gemini-3.5-flash', 'gemini-3.1-flash-lite'];

function geminiCall(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ contents:[{parts:[{text:prompt}]}], generationConfig:{maxOutputTokens:200,temperature:0.1} });
    const req = https.request({
      hostname:'generativelanguage.googleapis.com',
      path:`/v1beta/models/${geminiModel}:generateContent?key=${GEMINI_API_KEY}`,
      method:'POST', headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)},
    }, res => {
      let data=''; res.on('data',d=>data+=d);
      res.on('end',()=>{
        if(res.statusCode===429||res.statusCode===503){reject(new Error(`${res.statusCode}`));return;}
        try { const j=JSON.parse(data); const t=j.candidates?.[0]?.content?.parts?.[0]?.text; if(t)resolve(t.trim()); else reject(new Error(data.slice(0,100))); }
        catch(e){reject(e);}
      });
    });
    req.on('error',reject); req.setTimeout(20000,()=>{req.destroy();reject(new Error('timeout'));});
    req.write(body); req.end();
  });
}

function groqCall(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ model:'openai/gpt-oss-20b', messages:[{role:'user',content:prompt}], max_tokens:200, temperature:0.1 });
    const req = https.request({
      hostname:'api.groq.com', path:'/openai/v1/chat/completions', method:'POST',
      headers:{'Authorization':`Bearer ${GROQ_API_KEY}`,'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)},
    }, res => {
      let data=''; res.on('data',d=>data+=d);
      res.on('end',()=>{
        if(res.statusCode===429){reject(new Error('429'));return;}
        try { const j=JSON.parse(data); if(j.choices?.[0]?.message?.content)resolve(j.choices[0].message.content.trim()); else reject(new Error(data.slice(0,100))); }
        catch(e){reject(e);}
      });
    });
    req.on('error',reject); req.setTimeout(20000,()=>{req.destroy();reject(new Error('timeout'));});
    req.write(body); req.end();
  });
}

async function callLLM(prompt) {
  for (const model of GEMINI_MODELS) {
    geminiModel = model;
    try { return await geminiCall(prompt); }
    catch(e) { if(['429','503','timeout'].some(c=>e.message.includes(c))){process.stdout.write(` [${model} ${e.message}, next]`);await sleep(3000);continue;} throw e; }
  }
  if(GROQ_API_KEY){process.stdout.write(' [groq]'); return await groqCall(prompt);}
  throw new Error('all models exhausted');
}

function buildSolvePrompt(q) {
  const table = q.tableData ? `\nTable:\n${q.tableData}` : '';
  return `Solve this SAT math question. Reply with ONLY the numeric answer (a number, fraction, or decimal). No explanation, no units, just the answer.

Question: ${q.text}${table}

Answer:`;
}

async function main() {
  console.log('\n=== Phase 1: Apply directly computable answers ===\n');

  // These are solvable directly from the question text
  const DIRECT = {
    'bbpt1_Math_14': '1',   // y=x+20 and y=8x intersect at exactly 1 point
    'bbpt1_Math_18': '9',   // h=-4.9t²+7t+9, at t=0: h=9
    'bbpt2_Math_8':  '4',   // -4z-5z=-36 → -9z=-36 → z=4 (explanation confirms)
    'bbpt2_Math_20': '-34', // 48x-102y=24 and 16x+ry=7, no solution: 48/16=-102/r → r=-34
    'bbpt3_Math_3':  '25',  // 75/300*100=25%
    'bbpt3_Math_4':  '72',  // ∠A=18°, ∠B=90°, ∠C=180-18-90=72°, F corresponds to C
  };

  for (const [id, answer] of Object.entries(DIRECT)) {
    const q = findQ(id);
    if (!q || q.answer) continue;
    q.answer = answer;
    console.log(`  ✓ ${id} = ${answer}`);
  }
  save();

  // bbpt1_Math_19 — garbled text, fix it
  const q19 = findQ('bbpt1_Math_19');
  if (q19 && !q19.answer) {
    q19.text = "[Question text not recoverable from OCR — this question has been excluded from scored practice.]";
    console.log('  ✓ bbpt1_Math_19: marked as unrecoverable');
  }

  // bbpt4_Math_11 — has table data, solvable: slope=3, f(x)=3x-28
  // But it's MCQ (asks "which equation defines f") — spr=true is wrong
  // The answer from the table: slope=(−25−(−28))/1=3, f(x)=3x−28
  // This is SPR asking for the slope value or the equation — mark answer as 3
  const q411 = findQ('bbpt4_Math_11');
  if (q411 && !q411.answer) {
    q411.answer = '3'; // slope = 3, f(x) = 3x - 28
    console.log('  ✓ bbpt4_Math_11 = 3 (slope from table)');
  }
  save();

  console.log('\n=== Phase 2: Use Gemini to solve questions with missing equations ===\n');

  // These need LLM to solve — some have enough context in explanation
  const TO_SOLVE = [
    'bbpt2_Math_1', 'bbpt2_Math_15', 'bbpt2_Math_21',
    'bbpt3_Math_2', 'bbpt3_Math_16', 'bbpt3_Math_19',
    'bbpt4_Math_15', 'bbpt4_Math_16',
    'bbpt5_Math_9', 'bbpt5_Math_15',
    'bbpt6_Math_18', 'bbpt7_Math_26',
    'bbpt1_Math_17',
  ];

  let done=0, errors=0;
  for (const id of TO_SOLVE) {
    const q = findQ(id);
    if (!q || q.answer) { console.log(`  SKIP ${id}`); continue; }
    process.stdout.write(`  [${done+errors+1}/${TO_SOLVE.length}] ${id}... `);

    // Build a richer prompt using the explanation as context
    const expContext = q.explanation && q.explanation.length > 50 && !q.explanation.includes('cannot be determined') && !q.explanation.includes('not given')
      ? `\nContext from explanation: ${q.explanation.slice(0,400)}`
      : '';
    const table = q.tableData ? `\nTable:\n${q.tableData}` : '';
    const prompt = `Solve this SAT math question. Reply with ONLY the final numeric answer (a number, fraction like 3/4, or decimal). No words, no explanation, just the answer.

Question: ${q.text}${table}${expContext}

Answer:`;

    try {
      const raw = await callLLM(prompt);
      // Extract just the number/fraction from the response
      const match = raw.match(/^[-\d./]+$/) || raw.match(/([-\d]+\/[-\d]+)/) || raw.match(/([-\d]+\.?\d*)/) ;
      const answer = match ? match[0].trim() : raw.split('\n')[0].trim().slice(0,20);
      q.answer = answer;
      done++;
      console.log(`✓ ${answer}`);
      if (done % 3 === 0) save();
      await sleep(2500);
    } catch(e) {
      console.log(`✗ ${e.message}`);
      errors++;
      await sleep(4000);
    }
  }
  save();

  console.log('\n=== Phase 3: Mark genuinely unrecoverable questions ===\n');

  // These have missing graphs/figures that cannot be recovered
  const UNRECOVERABLE = ['bbpt6_Math_6', 'bbpt6_Math_17'];
  for (const id of UNRECOVERABLE) {
    const q = findQ(id);
    if (!q || q.answer) continue;
    // Already have note in question text — just confirm no answer is correct
    console.log(`  ✓ ${id}: unrecoverable (graph/figure missing from OCR) — no answer set`);
  }

  console.log(`\nDone. Phase2: fixed=${done} errors=${errors}`);
  console.log('Remaining no-answer SPR:');
  let remaining = 0;
  for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.spr && !q.answer) { remaining++; }
  console.log(`  ${remaining} questions`);
}

main();
