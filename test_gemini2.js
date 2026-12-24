const https = require('https');
const fs = require('fs');
if (fs.existsSync('.env')) {
  fs.readFileSync('.env','utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}
const KEY = process.env.GEMINI_API_KEY;
const tests = [
  ['v1beta', 'gemini-3.8-flash'],
  ['v1beta', 'gemini-3.5-flash'],
  ['v1beta', 'gemini-3.1-flash-lite'],
  ['v1', 'gemini-2.5-flash'],
  ['v1', 'gemini-2.0-flash'],
];

async function test(ver, model) {
  return new Promise(resolve => {
    const body = JSON.stringify({ contents: [{ parts: [{ text: 'Say hi' }] }], generationConfig: { maxOutputTokens: 5 } });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: `/${ver}/models/${model}:generateContent?key=${encodeURIComponent(KEY)}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        const ok = res.statusCode === 200 ? 'OK' : d.slice(0,100);
        console.log(`${ver}/${model} -> ${res.statusCode} ${ok}`);
        resolve();
      });
    });
    req.on('error', e => { console.log(`${ver}/${model} -> ERROR:`, e.message); resolve(); });
    req.write(body); req.end();
  });
}

(async () => { for (const [v,m] of tests) { await test(v,m); await new Promise(r=>setTimeout(r,1500)); } })();
