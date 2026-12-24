const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Add GEMINI_LINK stripping to renderMarkdown
h = h.replace(
  ".replace(/\\n/g,'<br>');",
  ".replace(/\\n/g,'<br>')\n    .replace(/\\[GEMINI_LINK:[^\\]]*\\]/g,'');"
);

fs.writeFileSync('public/index.html', h);
const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
