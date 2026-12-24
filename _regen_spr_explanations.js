// Regenerate explanations for questions that now have answers from Gemini
const fs = require('fs');
const https = require('https');
function loadEnv(p) { try { fs.readFileSync(p,'utf8').split('\n').forEach(l=>{const i=l.indexOf('=');if(i>0)process.env[l.slice(0,i).trim()]=l.slice(i+1).trim();}); } catch(e){} }
loadEnv('C:\\BetterNotesDBA\\.env'); loadEnv('.env');

let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
function save() { fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2)); }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

let geminiModel = 'gemini-3.5-flash';
const MODELS = ['gemini-3.5-flash', 'gemini-3.1-flash-lite'];

function geminiCall(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ contents:[{parts:[{text:prompt}]}], generationConfig:{maxOutputTokens:500,temperature:0.3} });
    const req = https.request({
      hostname:'generativelanguage.googleapis.com',
      path:`/v1beta/models/${geminiModel}:generateContent?key=${process.env.GEMINI_API_KEY}`,
      method:'POST', headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)},
    }, res => {
      let data=''; res.on('data',d=>data+=d);
      res.on('end',()=>{
        if(res.statusCode===429||res.statusCode===503){reject(new Error(`${res.statusCode}`));return;}
        try { const j=JSON.parse(data); const t=j.candidates?.[0]?.content?.parts?.[0]?.text; if(t)resolve(t.trim()); else reject(new Error(data.slice(0,100))); }
        catch(e){reject(e);}
      });
    });
    req.on('error',reject); req.setTimeout(25000,()=>{req.destroy();reject(new Error('timeout'));});
    req.write(body); req.end();
  });
}

async function callLLM(prompt) {
  for (const model of MODELS) {
    geminiModel = model;
    try { return await geminiCall(prompt); }
    catch(e) { process.stdout.write(` [${model} ${e.message}, next]`); await sleep(3000); }
  }
  throw new Error('all models exhausted');
}

// IDs that now have answers but have stale/generic explanations
const TO_REGEN = [
  'bbpt1_Math_17','bbpt1_Math_18','bbpt1_Math_19',
  'bbpt2_Math_1','bbpt2_Math_8','bbpt2_Math_15','bbpt2_Math_20','bbpt2_Math_21',
  'bbpt3_Math_3','bbpt3_Math_4','bbpt3_Math_16','bbpt3_Math_19',
  'bbpt4_Math_11','bbpt4_Math_15','bbpt4_Math_16',
  'bbpt5_Math_4','bbpt5_Math_9','bbpt5_Math_15','bbpt5_Math_18',
  'bbpt6_Math_6','bbpt6_Math_16','bbpt6_Math_17','bbpt6_Math_18',
  'bbpt7_Math_11','bbpt7_Math_26',
  'bbpt8_Math_15','bbpt8_Math_18',
];

function buildPrompt(q) {
  const table = q.tableData ? `\nTable:\n${q.tableData}` : '';
  const passage = q.passage ? `\nContext:\n${q.passage.slice(0,400)}` : '';
  return `You are an SAT tutor. This is a student-produced response (SPR) math question — the student must calculate and enter a number.

QUESTION: ${q.text}${table}${passage}

CORRECT ANSWER: ${q.answer}

Write a clear step-by-step explanation (3-5 sentences) of how to arrive at the answer ${q.answer}. Start with "The correct answer is ${q.answer}."`;
}

async function main() {
  // Filter to only those with answers and stale explanations
  const toFix = TO_REGEN.filter(id => {
    const q = findQ(id);
    if (!q || !q.answer) return false;
    const exp = (q.explanation || '').toLowerCase();
    // Stale if: mentions "cannot be determined", "not given", "omitted by OCR", or is generic steps
    return exp.includes('cannot be determined') || exp.includes('not given') ||
           exp.includes('omitted by ocr') || exp.includes('not available') ||
           exp.includes('step‑by‑step solution cannot') || exp.includes('need the specific') ||
           exp.length < 80;
  });

  console.log(`\nRegenerating ${toFix.length} stale explanations...\n`);
  let done = 0, errors = 0;

  for (const id of toFix) {
    const q = findQ(id);
    process.stdout.write(`[${done+errors+1}/${toFix.length}] ${id} (answer=${q.answer})... `);
    try {
      q.explanation = await callLLM(buildPrompt(q));
      done++;
      console.log('✓');
      if (done % 5 === 0) save();
      await sleep(2000);
    } catch(e) {
      console.log(`✗ ${e.message}`);
      errors++;
      await sleep(4000);
    }
  }

  save();
  console.log(`\nDone. fixed=${done} errors=${errors}`);
}

main();
