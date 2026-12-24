// Regenerate placeholder explanations via Gemini → Groq fallback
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
  throw new Error('exhausted');
}

function buildPrompt(q) {
  const passage = q.passage ? `\nPASSAGE:\n${q.passage.slice(0,600)}\n` : '';
  const table = q.tableData ? `\nTABLE:\n${q.tableData}\n` : '';
  const choices = q.choices ? '\nCHOICES:\n' + Object.entries(q.choices).map(([k,v])=>`${k}) ${v}`).join('\n') : '';
  return `You are an SAT tutor. Write a clear, accurate explanation for this question.
${passage}${table}
QUESTION: ${q.text}
${choices}
CORRECT ANSWER: ${q.answer}${q.choices?.[q.answer] ? ') ' + q.choices[q.answer] : ''}

Write a 3-5 sentence explanation of why the answer is correct. Start with "The correct answer is ${q.answer}."`;
}

const TO_REGEN = ['bbpt1_RW_18','bbpt11_Math_19','bbpt11_Math_20','bbpt4_Math_5',
  'bbpt5_Math_21','bbpt6_RW_5','bbpt7_Math_4','bbpt7_Math_15','bbpt8_Math_11',
  'bbpt8_Math_14','bbpt8_RW_5','bbpt8_RW_11','bbpt9_Math_3','bbpt9_Math_4',
  'bbpt9_Math_14','bbpt9_RW_5','bbpt9_RW_9','bbpt9_RW_11','bbpt9_RW_13'];

async function main() {
  console.log(`\nRegenerating ${TO_REGEN.length} placeholder explanations...\n`);
  let done=0, errors=0;
  for (const id of TO_REGEN) {
    const q = findQ(id);
    if (!q || !q.answer) { console.log(`SKIP ${id} (no answer)`); continue; }
    process.stdout.write(`[${done+errors+1}/${TO_REGEN.length}] ${id}... `);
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
