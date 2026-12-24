const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Remove the phrase-matching replacement
h = h.replace(/\s*\.replace\(\/Feel free to ask me[\s\S]*?'\)/g, '');

// Instead, append the chat link div after the return value in renderMarkdown
// Find the closing of renderMarkdown's return chain and add the link after
const oldEnd = ".replace(/\\n/g,'<br>');";
const newEnd = ".replace(/\\n/g,'<br>') +\n    '<br><br><a href=\"#\" onclick=\"(window.opener||window).openChat();return false;\" style=\"display:inline-flex;align-items:center;gap:6px;color:#4f8ef7;text-decoration:none;font-weight:600;font-size:14px\"><img src=\"/llama-icon.png\" style=\"width:20px;height:20px;border-radius:50%;vertical-align:middle\"> Ask a follow-up in the AI Chat</a>';";

h = h.replace(oldEnd, newEnd);
fs.writeFileSync('public/index.html', h);

const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('ERROR:', e.message); }
