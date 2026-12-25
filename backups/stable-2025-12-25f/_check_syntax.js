const fs = require('fs');
const { execSync } = require('child_process');

// Read with CRLF preserved
const raw = fs.readFileSync('public/index.html');
const h = raw.toString('utf8');
const lines = h.split('\r\n').length > 10 ? h.split('\r\n') : h.split('\n');
console.log('total lines:', lines.length);

// Find main script block: <script> at line 295, </script> at line 1210
// Find by content
let scriptStart = -1, scriptEnd = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].trim() === '<script>' && i > 290) { scriptStart = i; }
  if (lines[i].trim() === '</script>' && scriptStart !== -1 && scriptEnd === -1) { scriptEnd = i; }
}
console.log('script lines:', scriptStart+1, 'to', scriptEnd+1);

const scriptLines = lines.slice(scriptStart + 1, scriptEnd);
const script = scriptLines.join('\n');
console.log('script length:', script.length, 'lines:', scriptLines.length);

fs.writeFileSync('_temp_script.js', script);
try {
  execSync('node --check _temp_script.js', { stdio: 'pipe' });
  console.log('SYNTAX OK');
} catch(e) {
  const msg = e.stderr.toString();
  console.log('SYNTAX ERROR:', msg.split('\n').slice(0,3).join('\n'));
  const lineMatch = msg.match(/:(\d+)\n/);
  if (lineMatch) {
    const lineNum = parseInt(lineMatch[1]);
    console.log('\nAround script line', lineNum, '(file line ~' + (scriptStart + 1 + lineNum) + '):');
    for (let i = Math.max(0, lineNum-5); i <= Math.min(scriptLines.length-1, lineNum+2); i++) {
      console.log(scriptStart+1+i+1 + ': ' + scriptLines[i]);
    }
  }
}
