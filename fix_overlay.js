const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');
const fn = 'function closeExplainOverlay(){var o=document.getElementById(\'explainOverlay\');if(o)o.style.display=\'none\';document.body.style.overflow=\'\';}';
if (h.includes('closeExplainOverlay(){')) {
  console.log('already present');
} else {
  // insert before the isMobile var declaration inside the explain function
  h = h.replace('var isMobile = window.innerWidth <= 640;', fn + '\n  var isMobile = window.innerWidth <= 640;');
  fs.writeFileSync('public/index.html', h);
  console.log('done, occurrences:', (h.match(/closeExplainOverlay/g)||[]).length);
}
