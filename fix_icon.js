const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');
h = h.replace(/&#8962;/g, '&#127968;');
fs.writeFileSync('public/index.html', h);
console.log('done');
