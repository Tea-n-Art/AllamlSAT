const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Replace the entire geminiLinkHtml function
const startIdx = h.indexOf('function geminiLinkHtml(url) {');
const endIdx = h.indexOf('\nfunction renderMarkdown(text) {', startIdx);
if (startIdx === -1 || endIdx === -1) { console.log('markers not found'); process.exit(1); }

const newFn = `function geminiLinkHtml(url, prompt) {
  if (!url) return '';
  var ta = prompt
    ? '<div style="margin-top:8px;font-size:12px;color:#94a3b8;margin-bottom:4px">Copy and paste this into Gemini:</div>' +
      '<textarea readonly onclick="this.select()" style="width:100%;padding:8px;background:#0f1117;border:1px solid #2a2d3a;border-radius:6px;color:#e2e8f0;font-size:11px;font-family:monospace;resize:vertical;min-height:80px;cursor:pointer">' +
      prompt.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</textarea><br>'
    : '';
  return '<br><br><div style="background:rgba(79,142,247,.08);border:1px solid rgba(79,142,247,.25);border-radius:8px;padding:12px 14px;font-size:13px">' +
    '<strong style="color:#4f8ef7">&#10024; Want a deeper explanation?</strong><br>' +
    '<span style="color:#94a3b8;font-size:12px">Ask Gemini \u2014 free, no daily limit.</span><br><br>' +
    ta +
    '<a href="' + url + '" target="_blank" style="display:inline-flex;align-items:center;gap:6px;background:#4f8ef7;color:#fff;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;text-decoration:none">' +
    'Open Gemini \u2192</a></div>';
}`;

h = h.slice(0, startIdx) + newFn + h.slice(endIdx);

// Update all call sites to pass data.geminiPrompt
h = h.replace(/geminiLinkHtml\(data\.geminiUrl\)/g, 'geminiLinkHtml(data.geminiUrl, data.geminiPrompt)');
h = h.replace(/geminiLinkHtml\(data\.geminiUrl,\s*data\.geminiPrompt\)/g, 'geminiLinkHtml(data.geminiUrl, data.geminiPrompt)'); // no-op dedup
h = h.replace("geminiLinkHtml('https://gemini.google.com/app', null)", "geminiLinkHtml('https://gemini.google.com/app', null)"); // error handler stays null

fs.writeFileSync('public/index.html', h);

const { execSync } = require('child_process');
const lines = h.split('\n');
const scriptStarts = [];
lines.forEach((l,i) => { if(l.trim()==='<script>') scriptStarts.push(i); });
const scriptStart = scriptStarts[scriptStarts.length-1];
const scriptEnd = lines.findIndex((l,i) => i > scriptStart && l.trim()==='</script>');
fs.writeFileSync('_check.js', lines.slice(scriptStart+1, scriptEnd).join('\n'));
try { execSync('node --check _check.js', {stdio:'pipe'}); console.log('syntax ok'); }
catch(e) { console.log('SYNTAX ERROR:', e.stderr.toString().slice(0,200)); }
console.log('done');
