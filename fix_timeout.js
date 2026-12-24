const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');
h = h.replace('setTimeout(function(){_ac.abort();}, 45000)', 'setTimeout(function(){_ac.abort();}, 25000)');
fs.writeFileSync('public/index.html', h);
console.log('done');
