const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Find the banner
const bannerIdx = h.indexOf("mc.innerHTML = '<div class=\"score-banner\">");
console.log('banner at:', bannerIdx);
if (bannerIdx > -1) {
  const end = h.indexOf("';\n\n}", bannerIdx) + 3;
  console.log('current banner:', JSON.stringify(h.slice(bannerIdx, end).slice(0, 200)));
}
