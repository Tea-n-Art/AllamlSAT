const fs = require('fs');
const html = fs.readFileSync('public/index.html', 'utf8');
const lines = html.split('\n');
// Find FAQ section
for (let i = 0; i < lines.length; i++) {
  if (/faq|FAQ|disclaimer|Disclaimer|Legal|AI Notice/i.test(lines[i])) {
    console.log(`${i+1}: ${lines[i]}`);
  }
}
