// Fix bbpt8_RW_23 explanation mismatch
const fs = require('fs');
const https = require('https');
function loadEnv(p) { try { fs.readFileSync(p,'utf8').split('\n').forEach(l=>{const i=l.indexOf('=');if(i>0)process.env[l.slice(0,i).trim()]=l.slice(i+1).trim();}); } catch(e){} }
loadEnv('C:\\BetterNotesDBA\\.env'); loadEnv('.env');

let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const q = findQ('bbpt8_RW_23');
console.log('answer:', q.answer);
console.log('choices:', JSON.stringify(q.choices));
console.log('passage:', (q.passage||'').slice(0,300));

// Build prompt and call gemini-3.1-flash-lite directly
const prompt = `You are an SAT tutor. Explain why the answer to this SAT question is correct.

PASSAGE:
${(q.passage||'').slice(0,800)}

QUESTION: ${q.text}

CHOICES:
${Object.entries(q.choices||{}).map(([k,v])=>`${k}) ${v}`).join('\n')}

CORRECT ANSWER: ${q.answer}) ${q.choices[q.answer]}

Write a clear, concise explanation (3-5 sentences) of why answer ${q.answer} is correct and why the other choices are wrong. Start with "The correct answer is ${q.answer}."`;

const body = JSON.stringify({ contents:[{parts:[{text:prompt}]}], generationConfig:{maxOutputTokens:600,temperature:0.3} });
const req = https.request({
  hostname:'generativelanguage.googleapis.com',
  path:`/v1beta/models/gemini-3.1-flash-lite:generateContent?key=${process.env.GEMINI_API_KEY}`,
  method:'POST', headers:{'Content-Type':'application/json','Content-Length':Buffer.byteLength(body)},
}, res => {
  let data=''; res.on('data',d=>data+=d);
  res.on('end',()=>{
    const j=JSON.parse(data);
    const text=j.candidates?.[0]?.content?.parts?.[0]?.text;
    if(text){ q.explanation=text.trim(); fs.writeFileSync('question_bank.json',JSON.stringify(qb,null,2)); console.log('✓ Fixed bbpt8_RW_23'); }
    else console.log('Error:', data.slice(0,200));
  });
});
req.write(body); req.end();
