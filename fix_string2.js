const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// The broken pattern: a JS string ends with ' + newline + </body></html>');
// This is: '    \'\r\n</body></html>\');\r\n' (CRLF) or '    \'\n</body></html>\');\n' (LF)
// Fix: join the string continuation

// Try both CRLF and LF variants
const crlfBad = "    '\r\n</body></html>');";
const lfBad = "    '\n</body></html>');";
const good = "    '</body></html>');";

if (h.includes(crlfBad)) {
  h = h.replace(crlfBad, good);
  console.log('Fixed CRLF variant');
} else if (h.includes(lfBad)) {
  h = h.replace(lfBad, good);
  console.log('Fixed LF variant');
} else {
  // Try hex dump approach
  const idx = h.indexOf("</body></html>');");
  if (idx > 0) {
    const before = h.slice(idx-10, idx);
    console.log('Context before </body>:', JSON.stringify(before));
  }
}

fs.writeFileSync('public/index.html', h);

// Re-extract and check
const lines = h.split('\n');
const scriptStarts = [];
lines.forEach((l,i) => { if(l.trim()==='<script>') scriptStarts.push(i); });
const scriptStart = scriptStarts[scriptStarts.length-1];
const scriptEnd = lines.findIndex((l,i) => i > scriptStart && l.trim()==='</script>');
const scriptContent = lines.slice(scriptStart+1, scriptEnd).join('\n');
fs.writeFileSync('_check.js', scriptContent);

const { execSync } = require('child_process');
try {
  execSync('node --check _check.js', { stdio: 'pipe' });
  console.log('syntax ok');
} catch(e) {
  console.log('SYNTAX ERROR:', e.stderr.toString().slice(0,200));
}
