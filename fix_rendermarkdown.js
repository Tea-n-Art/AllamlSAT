const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Remove the first renderMarkdown (plain, no chat link) — it's at line ~825
// Keep the second one (with chat link) but rename it to renderMarkdownWithChatLink
// Then add a plain renderMarkdown that the second one calls

// Find and remove the first renderMarkdown block (the plain one without chat link)
const firstRM = `function renderMarkdown(text) {\n  return text\n    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')\n    .replace(/\\*\\*(.+?)\\*\\*/g,'<strong>$1</strong>')\n    .replace(/\\*(.+?)\\*/g,'<em>$1</em>')\n    .replace(/^#{1,3}\\s+(.+)$/gm,'<strong>$1</strong>')\n    .replace(/\\\\\\[([\\s\\S]+?)\\\\\\]/g,'[$1]')\n    .replace(/\\\\\\(([\\s\\S]+?)\\\\\\)/g,'($1)')\n    .replace(/^[\\-\\*]\\s+(.+)$/gm,'&bull; $1')\n    .replace(/\\n/g,'<br>')\n    \n}`;

// Find the second renderMarkdown (with chat link appended)
const secondRM_start = h.lastIndexOf('function renderMarkdown(text) {');
const secondRM_end = h.indexOf('\n}', secondRM_start) + 2;
const secondRM = h.slice(secondRM_start, secondRM_end);

// Replace second renderMarkdown with both functions
const replacement = `function renderMarkdown(text) {
  return text
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/\\*\\*(.+?)\\*\\*/g,'<strong>$1</strong>')
    .replace(/\\*(.+?)\\*/g,'<em>$1</em>')
    .replace(/^#{1,3}\\s+(.+)$/gm,'<strong>$1</strong>')
    .replace(/\\\\\\[([\\s\\S]+?)\\\\\\]/g,'[$1]')
    .replace(/\\\\\\(([\\s\\S]+?)\\\\\\)/g,'($1)')
    .replace(/^[\\-\\*]\\s+(.+)$/gm,'&bull; $1')
    .replace(/\\n/g,'<br>');
}

function renderMarkdownWithChatLink(text) {
  return renderMarkdown(text) +
    '<br><br><a href="#" onclick="(window.opener||window).openChat();return false;" style="display:inline-flex;align-items:center;gap:6px;color:#4f8ef7;text-decoration:none;font-weight:600;font-size:14px"><img src="/llama-icon.png" style="width:20px;height:20px;border-radius:50%;vertical-align:middle"> Ask a follow-up in the AI Chat</a>';
}`;

// Remove first renderMarkdown
h = h.replace(firstRM, '');
// Replace second renderMarkdown with both clean functions
h = h.slice(0, secondRM_start) + replacement + h.slice(secondRM_end);

fs.writeFileSync('public/index.html', h);

// Verify
const count = (h.match(/function renderMarkdown\b/g)||[]).length;
const countWCL = (h.match(/function renderMarkdownWithChatLink/g)||[]).length;
console.log('renderMarkdown definitions:', count, '| renderMarkdownWithChatLink:', countWCL);

const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
