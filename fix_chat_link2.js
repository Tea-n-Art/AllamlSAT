const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Add chat link replacement as last step in renderMarkdown
const oldLine = ".replace(/\\n/g,'<br>');";
const newLine = `.replace(/\\n/g,'<br>')
    .replace(/Feel free to ask me any follow-up questions in the chat!/g,'Feel free to ask me any follow-up questions in the chat! <a href="#" onclick="(window.opener||window).openChat();return false;" style="display:inline-flex;align-items:center;gap:5px;color:#4f8ef7;text-decoration:none;font-weight:600"><img src=\\"/llama-icon.png\\" style=\\"width:18px;height:18px;border-radius:50%;vertical-align:middle\\"> Open AI Chat</a>');`;

if (!h.includes(oldLine)) { console.log('marker not found'); process.exit(1); }
h = h.replace(oldLine, newLine);
fs.writeFileSync('public/index.html', h);
console.log('done');
