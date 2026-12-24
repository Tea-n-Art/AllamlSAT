const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Find both renderMarkdown occurrences
const first = h.indexOf('function renderMarkdown(text) {');
const second = h.indexOf('function renderMarkdown(text) {', first + 1);
console.log('first at:', first, 'second at:', second);

// Remove the first one (ends at the closing } followed by two newlines)
const firstEnd = h.indexOf('\n}', first) + 2;
const firstBlock = h.slice(first, firstEnd);
console.log('removing:', JSON.stringify(firstBlock.slice(0, 60)));

h = h.slice(0, first) + h.slice(firstEnd);

// Verify
const remaining = (h.match(/function renderMarkdown\b/g)||[]).length;
const wcl = (h.match(/function renderMarkdownWithChatLink/g)||[]).length;
console.log('renderMarkdown definitions:', remaining, '| renderMarkdownWithChatLink:', wcl);

fs.writeFileSync('public/index.html', h);
const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
