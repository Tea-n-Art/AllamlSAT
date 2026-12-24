const https = require('https');
const qb = require('./question_bank.json');
const KEY = process.env.GEMINI_API_KEY;

// Get first bad question
let q;
outer: for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const qq of mods) {
      if (qq.text && qq.text.length > 500) { q = qq; break outer; }
    }
  }
}
console.log('Testing:', q.id, 'text length:', q.text.length);
console.log('Text:', q.text.slice(0, 200));

const prompt = `Clean this OCR SAT question text. Return ONLY the clean question stem, no choices, no garbage.\n\n${q.text.slice(0,400)}`;
const body = JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { temperature: 0, maxOutputTokens: 512 } });

const req = https.request({
  hostname: 'generativelanguage.googleapis.com',
  path: `/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(KEY)}`,
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
}, res => {
  let d = ''; res.on('data', c => d += c);
  res.on('end', () => {
    const j = JSON.parse(d);
    console.log('\nStatus:', res.statusCode);
    console.log('Response:', JSON.stringify(j).slice(0, 500));
  });
});
req.on('error', e => console.log('ERROR:', e.message));
req.write(body); req.end();
