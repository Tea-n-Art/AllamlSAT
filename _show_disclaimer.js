const fs = require('fs');
const html = fs.readFileSync('public/index.html', 'utf8');
const lines = html.split('\n');
// Show lines 1255-1290 to see the full disclaimer section
for (let i = 1254; i < 1295; i++) {
  console.log(`${i+1}: ${lines[i]}`);
}
