const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');

// Remove the two mouseleave lines (with CRLF)
html = html.replace("  _discPopup.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});\r\n", '');
html = html.replace("  if(dl)dl.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});\r\n", '');

// Also remove the now-unused _discTimer variable declaration if present
html = html.replace(/\s*var _discTimer;\r?\n/, '\r\n');

fs.writeFileSync('public/index.html', html);

// Verify
const remaining = (html.match(/mouseleave/g) || []).length;
console.log(remaining === 0 ? '✓ All mouseleave handlers removed' : `✗ ${remaining} mouseleave references remain`);
