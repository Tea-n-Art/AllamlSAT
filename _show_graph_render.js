const fs = require('fs');
const html = fs.readFileSync('public/index.html', 'utf8');
const lines = html.split('\n');
// Show renderGraph function and where it's called
for (let i = 560; i < 700; i++) {
  console.log(`${i+1}: ${lines[i]}`);
}
