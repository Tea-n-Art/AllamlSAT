const https = require('https');
const fs = require('fs');
if (fs.existsSync('.env')) {
  fs.readFileSync('.env','utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}
const KEY = process.env.GEMINI_API_KEY;
const req = https.request({
  hostname: 'generativelanguage.googleapis.com',
  path: `/v1beta/models?key=${encodeURIComponent(KEY)}`,
  method: 'GET'
}, res => {
  let d = ''; res.on('data', c => d += c);
  res.on('end', () => {
    const j = JSON.parse(d);
    (j.models||[]).filter(m => m.name.includes('flash')).forEach(m => console.log(m.name, '|', m.displayName));
  });
});
req.on('error', e => console.log('ERROR:', e.message));
req.end();
