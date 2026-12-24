const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Replace unconditional renderMarkdown with two versions:
// renderMarkdown(text) — plain, used in chat panel
// renderMarkdownWithChatLink(text) — appends the chat link, used in explanation popups

h = h.replace(
  "    .replace(/\\n/g,'<br>')\n    \n\n}",
  "    .replace(/\\n/g,'<br>');\n}\n\nfunction renderMarkdownWithChatLink(text) {\n  return renderMarkdown(text) +\n    '<br><br><a href=\"#\" onclick=\"(window.opener||window).openChat();return false;\" style=\"display:inline-flex;align-items:center;gap:6px;color:#4f8ef7;text-decoration:none;font-weight:600;font-size:14px\"><img src=\"/llama-icon.png\" style=\"width:20px;height:20px;border-radius:50%;vertical-align:middle\"> Ask a follow-up in the AI Chat</a>';\n}"
);

// Use renderMarkdownWithChatLink only in the explanation popup fetch handler
// and use plain renderMarkdown in appendMsg (chat panel)
// The explanation popup uses renderMarkdown in two places — find them
h = h.replace(
  "    var html = renderMarkdown(reply);\n    if (isMobile) {",
  "    var html = renderMarkdownWithChatLink(reply);\n    if (isMobile) {"
);

// Also in the openExplanationPopup function
h = h.replace(
  "  w.document.write('<!DOCTYPE html><html><head><meta charset=\"UTF-8\"><title>Solution & Explanation</title>' +",
  "  var _html = renderMarkdownWithChatLink(html);\n  w.document.write('<!DOCTYPE html><html><head><meta charset=\"UTF-8\"><title>Solution & Explanation</title>' +"
);
h = h.replace(
  "'<h1>&#128218; Solution &amp; Explanation</h1>' + html + '</body></html>');",
  "'<h1>&#128218; Solution &amp; Explanation</h1>' + _html + '</body></html>');"
);

// Remove the old inline chat link append from renderMarkdown chain
h = h.replace(
  "\n    .replace(/\\n/g,'<br>')\n    .replace(/Feel free to ask me any follow-up questions in the chat!/g,'Feel free to ask me any follow-up questions in the chat! <a href=\"#\" onclick=\"(window.opener||window).openChat();return false;\" style=\"display:inline-flex;align-items:center;gap:5px;color:#4f8ef7;text-decoration:none;font-weight:600\"><img src=\"/llama-icon.png\" style=\"width:18px;height:18px;border-radius:50%;vertical-align:middle\"> Open AI Chat</a>');",
  "\n    .replace(/\\n/g,'<br>');"
);

fs.writeFileSync('public/index.html', h);
const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
