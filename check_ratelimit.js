const https = require('https');
if (fs.existsSync('.env')) {
  fs.readFileSync('.env','utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}
const fs = require('fs');
const KEY = process.env.GROQ_API_KEY;

const body = JSON.stringify({ model: 'openai/gpt-oss-20b', messages: [{ role: 'user', content: 'Say hi' }], max_tokens: 5 });
const req = https.request({
  hostname: 'api.groq.com', path: '/openai/v1/chat/completions', method: 'POST',
  headers: { 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
}, res => {
  let d = ''; res.on('data', c => d += c);
  res.on('end', () => {
    console.log('Status:', res.statusCode);
    console.log('x-ratelimit-limit-requests:', res.headers['x-ratelimit-limit-requests']);
    console.log('x-ratelimit-remaining-requests:', res.headers['x-ratelimit-remaining-requests']);
    console.log('x-ratelimit-reset-requests:', res.headers['x-ratelimit-reset-requests']);
    console.log('x-ratelimit-limit-tokens:', res.headers['x-ratelimit-limit-tokens']);
    console.log('Body:', d.slice(0,200));
  });
});
req.on('error', e => console.log('ERROR:', e.message));
req.write(body); req.end();
