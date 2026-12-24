const fs = require('fs');
const html = fs.readFileSync('public/index.html', 'utf8');
const lines = html.split('\n');
// Show renderQuestion from line 682 onwards to find where renderGraph is called
for (let i = 700; i < 780; i++) {
  if (lines[i] !== undefined) console.log(`${i+1}: ${lines[i]}`);
}
