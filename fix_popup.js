const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Use a single tracked window reference instead of unique names
// Replace the window.open call that uses popupId in the name
h = h.replace(
  "var w = isMobile ? null : window.open('about:blank', 'explanation_' + popupId,",
  "if (!isMobile && _explainWin && !_explainWin.closed) { _explainWin.close(); }\n  var w = isMobile ? null : window.open('about:blank', 'sat_explain',\n  _explainWin = w;"
);

// That approach is messy — do it cleanly:
// Revert and do a proper replacement
h = fs.readFileSync('public/index.html', 'utf8');

const oldOpen = "var w = isMobile ? null : window.open('about:blank', 'explanation_' + popupId,\n    'width=740,height=640,scrollbars=yes,resizable=yes,toolbar=no,menubar=no,location=no,status=no');";
const newOpen = "if (!isMobile && _explainWin && !_explainWin.closed) _explainWin.close();\n  var w = isMobile ? null : window.open('about:blank', 'sat_explain',\n    'width=740,height=640,scrollbars=yes,resizable=yes,toolbar=no,menubar=no,location=no,status=no');\n  if (!isMobile) _explainWin = w;";

if (!h.includes(oldOpen)) { console.log('marker not found'); process.exit(1); }
h = h.replace(oldOpen, newOpen);

// Add _explainWin variable near _explainCount
h = h.replace('var _explainCount = 0;', 'var _explainCount = 0;\nvar _explainWin = null;');

fs.writeFileSync('public/index.html', h);

const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('ERROR:', e.message); }
