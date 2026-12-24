const fs = require('fs');
const https = require('https');
function loadEnv(p) { try { fs.readFileSync(p,'utf8').split('\n').forEach(l=>{const i=l.indexOf('=');if(i>0)process.env[l.slice(0,i).trim()]=l.slice(i+1).trim();}); } catch(e){} }
loadEnv('C:\\BetterNotesDBA\\.env'); loadEnv('.env');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const q = findQ('bbpt7_Math_26');
const body = JSON.stringify({ contents:[{parts:[{text:`SAT Math. Scatterplot question: "Which of the following is closest to the slope of the line of best fit shown?"\nChoices: A) 3, B) 2, C) 1/2, D) 1/3\nCorrect answer: B (slope ≈ 2, using points (1,3) and (7,15): slope=(15-3)/(7-1)=12/6=2)\nWrite a 3-sentence explanation of why B is correct. Start with "The correct answer is B."`}]}], generationConfig:{maxOutputTokens:300,temperature:0.3} });
const req = https.request({
  hostname:'generativelanguage.googleapis.com',
  path:`/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
  method:'POST', headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)},
}, res => {
  let data=''; res.on('data',d=>data+=d);
  res.on('end',()=>{
    const j=JSON.parse(data);
    const text=j.candidates?.[0]?.content?.parts?.[0]?.text;
    if(text){ q.explanation=text.trim(); fs.writeFileSync('question_bank.json',JSON.stringify(qb,null,2)); console.log('✓ Fixed bbpt7_Math_26 explanation'); }
    else console.log('Error:', data.slice(0,200));
  });
});
req.write(body); req.end();
