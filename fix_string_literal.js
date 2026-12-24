const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Fix the broken string: '...' + '\n</body></html>') -> '...' + '</body></html>')
// The \n before </body> is a literal newline inside a JS string which is invalid
h = h.replace("    '<div id=\"content\">' + _initialContent + '</div>' +\n    '\\n</body></html>');", 
               "    '<div id=\"content\">' + _initialContent + '</div></body></html>');");

// Also check for the simpler pattern
h = h.replace("'\\n</body></html>');", "'</body></html>');");

// Find and fix any literal newline inside single-quoted strings near </body>
// Pattern: '\n</body>
const badPattern = "    '\n</body></html>');";
const goodPattern = "    '</body></html>');";
if (h.includes(badPattern)) {
  h = h.replace(badPattern, goodPattern);
  console.log('Fixed literal newline in string');
}

fs.writeFileSync('public/index.html', h);

// Verify with node --check via writing to temp file
const lines = h.split('\n');
const scriptStarts = [];
lines.forEach((l,i) => { if(l.trim()==='<script>') scriptStarts.push(i); });
const scriptStart = scriptStarts[scriptStarts.length-1]; // last <script>
const scriptEnd = lines.findIndex((l,i) => i > scriptStart && l.trim()==='</script>');
console.log('Main script lines:', scriptStart+1, 'to', scriptEnd+1);
const scriptContent = lines.slice(scriptStart+1, scriptEnd).join('\n');
require('fs').writeFileSync('_check.js', scriptContent);
console.log('Written to _check.js for checking');
