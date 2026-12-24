const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');
h = h.replace('Open AI Chat<\\/a>', 'Open AI Chat</a>');
fs.writeFileSync('public/index.html', h);
console.log('done');
