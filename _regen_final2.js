const fs = require('fs');
const https = require('https');
function loadEnv(p) { try { fs.readFileSync(p,'utf8').split('\n').forEach(l=>{const i=l.indexOf('=');if(i>0)process.env[l.slice(0,i).trim()]=l.slice(i+1).trim();}); } catch(e){} }
loadEnv('C:\\BetterNotesDBA\\.env'); loadEnv('.env');

let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

let geminiModel = 'gemini-3.5-flash';
const MODELS = ['gemini-3.5-flash', 'gemini-3.1-flash-lite'];

function geminiCall(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ contents:[{parts:[{text:prompt}]}], generationConfig:{maxOutputTokens:400,temperature:0.3} });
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

async function main() {
  const targets = [
    { id: 'bbpt3_Math_2', prompt: `SAT Math SPR. Question: "What is the positive solution to the given equation? x² + 6x − 55 = 0"\nCorrect answer: 5\nWrite a clear 3-sentence explanation of why 5 is correct. Start with "The correct answer is 5."` },
    { id: 'bbpt7_Math_26', prompt: `SAT Math SPR. Question: "In the given scatterplot, a line of best fit for the data is shown. What is the slope of the line of best fit?"\nThe line passes through approximately (1, 3) and (7, 15).\nCorrect answer: 2\nWrite a clear 3-sentence explanation of why 2 is correct. Start with "The correct answer is 2."` },
  ];

  for (const t of targets) {
    const q = findQ(t.id);
    process.stdout.write(`${t.id}... `);
    try {
      q.explanation = await callLLM(t.prompt);
      console.log('✓');
      await sleep(2000);
    } catch(e) { console.log(`✗ ${e.message}`); }
  }

  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  console.log('Saved.');
}
main();
