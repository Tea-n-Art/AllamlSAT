const https = require('https');
const fs = require('fs');
if (fs.existsSync('.env')) {
  fs.readFileSync('.env','utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}
const KEY = process.env.GEMINI_API_KEY;
const models = ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-flash-latest'];

async function test(model) {
  return new Promise(resolve => {
    const body = JSON.stringify({ contents: [{ parts: [{ text: 'Say hi' }] }], generationConfig: { maxOutputTokens: 5 } });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models/${model}:generateContent?key=${encodeURIComponent(KEY)}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => { console.log(model, '->', res.statusCode, d.slice(0,80)); resolve(); });
    });
    req.on('error', e => { console.log(model, '-> ERROR:', e.message); resolve(); });
    req.write(body); req.end();
  });
}

(async () => { for (const m of models) { await test(m); await new Promise(r => setTimeout(r, 1000)); } })();
