const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Remove all previous broken attempts
h = h.replace(/\s*\.replace\(\/Feel free to ask me[\s\S]*?'\);/g, '');

// The replacement string as it will appear literally in the JS source
const oldPat = ".replace(/\\n/g,'<br>');";
const addition = "\n    .replace(/Feel free to ask me any follow-up questions in the chat!/g,'Feel free to ask me any follow-up questions in the chat! <a href=\"#\" onclick=\"(window.opener||window).openChat();return false;\" style=\"display:inline-flex;align-items:center;gap:5px;color:#4f8ef7;text-decoration:none;font-weight:600\"><img src=\"/llama-icon.png\" style=\"width:18px;height:18px;border-radius:50%;vertical-align:middle\"> Open AI Chat<\\/a>');";

const idx = h.indexOf(oldPat);
if (idx === -1) { console.log('marker not found'); process.exit(1); }
h = h.slice(0, idx + oldPat.length) + addition + h.slice(idx + oldPat.length);
fs.writeFileSync('public/index.html', h);

// verify
const check = h.indexOf('Open AI Chat');
console.log('found at:', check, '| snippet:', JSON.stringify(h.slice(check-30, check+20)));
