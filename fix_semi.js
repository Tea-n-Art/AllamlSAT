const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');
h = h.replace(".replace(/\\n/g,'<br>');\n    .replace(/Feel free", ".replace(/\\n/g,'<br>')\n    .replace(/Feel free");
fs.writeFileSync('public/index.html', h);
// verify syntax
const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('ERROR:', e.message); }
