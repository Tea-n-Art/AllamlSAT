const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

// Remove line containing "150 words"
const lines = s.split('\n');
const filtered = lines.filter(l => 
  !l.includes('Keep your response under 150 words') &&
  !l.includes('If they ask to re-explain the whole question')
);
s = filtered.join('\n');
fs.writeFileSync('server.js', s);
console.log('Removed', lines.length - filtered.length, 'lines');
