const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');
const oldFn = "function renderMarkdown(text) {";
const chatLink = '<a href="#" onclick="(window.opener||window).openChat();return false;" style="display:inline-flex;align-items:center;gap:5px;color:#4f8ef7;text-decoration:none;font-weight:600"><img src="/llama-icon.png" style="width:18px;height:18px;border-radius:50%;vertical-align:middle"> Open AI Chat</a>';
const replacement = 'Feel free to ask me any follow-up questions in the chat! ' + chatLink;
h = h.replace('Feel free to ask me any follow-up questions in the chat!', replacement);
// also add openChat as a global alias for toggleChat
h = h.replace('function openFAQ()', 'function openChat(){if(!chatOpen)toggleChat();}\nfunction openFAQ()');
fs.writeFileSync('public/index.html', h);
console.log('done');
