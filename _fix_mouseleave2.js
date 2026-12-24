const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');
html = html.replace("  _discPopup.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});\n", '');
html = html.replace("  if(dl)dl.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});\n", '');
fs.writeFileSync('public/index.html', html);
const remaining = (html.match(/mouseleave/g) || []).length;
console.log(remaining === 0 ? '✓ All mouseleave handlers removed' : `✗ ${remaining} remain`);
