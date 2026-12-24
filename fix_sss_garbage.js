const fs = require('fs');
const https = require('https');

if (fs.existsSync('.env')) {
  fs.readFileSync('.env','utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}

const KEY = process.env.GEMINI_API_KEY;

function callGemini(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 512 }
    });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models/gemini-3.5-flash:generateContent?key=${encodeURIComponent(KEY)}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const j = JSON.parse(d);
          if (res.statusCode !== 200) { reject(new Error('HTTP ' + res.statusCode + ': ' + d.slice(0,100))); return; }
          resolve(j.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '');
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

const GARBAGE_PREFIX = /^(SSS SSS SS 99 98989[\s\S]*?(?=The given|Which of|What is|If |In |A |An |The [A-Z]|For ))/;

async function main() {
  const qb = require('./question_bank.json');
  const bad = [];

  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (/SSS SSS|9898989|UH#4H/.test(q.text||''))
          bad.push(q);

  console.log('Found', bad.length, 'garbage questions');
  bad.forEach(q => console.log(q.id, '|', q.text.slice(0,80)));

  let fixed = 0;
  for (const q of bad) {
    // Try to extract the real question by removing the garbage prefix
    const cleaned = q.text.replace(/^[\s\S]*?(The given equation|Which of the following|What is the value|If the|In the|A total|The function|The table|For the|The line|The equation|The graph|The scatter|The dot|The bar|The histogram)/i, '$1').trim();

    if (cleaned.length > 20 && cleaned.length < q.text.length * 0.8) {
      console.log('\n' + q.id + ': cleaned to:', cleaned.slice(0,100));
      q.text = cleaned;
      fixed++;
    } else {
      // Use Gemini to reconstruct
      console.log('\n' + q.id + ': using Gemini...');
      try {
        const prompt = `This is a garbled OCR extract from a Digital SAT Math question. The beginning is garbage characters. Extract ONLY the clean question text (no garbage, no answer choices).

Raw text: ${q.text.slice(0,400)}

Known answer choices: ${JSON.stringify(q.choices)}
Correct answer: ${q.answer}

Return ONLY the clean question stem, nothing else.`;
        const reply = await callGemini(prompt);
        if (reply && reply.length > 20) {
          console.log('  Gemini:', reply.slice(0,100));
          q.text = reply;
          fixed++;
        }
        await new Promise(r => setTimeout(r, 4000));
      } catch(e) {
        console.log('  ERROR:', e.message.slice(0,60));
      }
    }
  }

  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  console.log('\nFixed:', fixed, '/', bad.length);
}

main();
