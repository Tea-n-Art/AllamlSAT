const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

const start = s.indexOf('  // Serve cached explanation if student is asking about the current question');
const end = s.indexOf('\n  const section = context', start);
if (start === -1 || end === -1) { console.log('not found', start, end); process.exit(1); }

console.log('Removing:', JSON.stringify(s.slice(start, end).slice(0, 80)));
s = s.slice(0, start) + s.slice(end);
fs.writeFileSync('server.js', s);
console.log('done');
