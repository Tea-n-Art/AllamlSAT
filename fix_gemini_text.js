const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

const oldFn = `function geminiLinkHtml(url, prompt) {
  if (!url) return '';
  var promptHtml = prompt ? '<br><div style="margin-top:8px;font-size:12px;color:#94a3b8">Copy this and paste it into Gemini:</div>' +
    '<textarea readonly onclick="this.select()" style="width:100%;margin-top:6px;padding:8px;background:#0f1117;border:1px solid #2a2d3a;border-radius:6px;color:#e2e8f0;font-size:11px;font-family:monospace;resize:vertical;min-height:80px">' + prompt.replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</textarea>' : '';
  return '<br><br><div style="background:rgba(79,142,247,.08);border:1px solid rgba(79,142,247,.25);border-radius:8px;padding:10px 14px;font-size:13px">' +
    '<strong style="color:#4f8ef7">Need a deeper explanation?</strong><br>' +
    'Open Gemini and paste the question below for a full answer:' +
    promptHtml + '<br>' +
    '<a href="' + url + '" target="_blank" style="display:inline-flex;align-items:center;gap:6px;background:#4f8ef7;color:#fff;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;text-decoration:none">' +
    '&#10024; Open Gemini &rarr;</a></div>';
}`;

const newFn = `function geminiLinkHtml(url, prompt) {
  if (!url) return '';
  var promptHtml = prompt
    ? '<div style="margin-top:10px;font-size:12px;color:#94a3b8;margin-bottom:4px">1. Copy this question:</div>' +
      '<textarea readonly onclick="this.select()" style="width:100%;padding:8px;background:#0f1117;border:1px solid #2a2d3a;border-radius:6px;color:#e2e8f0;font-size:11px;font-family:monospace;resize:vertical;min-height:80px;cursor:pointer">' + prompt.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</textarea>' +
      '<div style="margin-top:8px;font-size:12px;color:#94a3b8">2. Open Gemini and paste it in:</div>'
    : '';
  return '<br><br><div style="background:rgba(79,142,247,.08);border:1px solid rgba(79,142,247,.25);border-radius:8px;padding:12px 14px;font-size:13px">' +
    '<strong style="color:#4f8ef7">&#10024; Want a deeper explanation?</strong><br>' +
    '<span style="color:#94a3b8;font-size:12px">Ask Gemini \u2014 it\u2019s free and has no daily limit.</span>' +
    promptHtml +
    '<br><a href="' + url + '" target="_blank" style="display:inline-flex;align-items:center;gap:6px;background:#4f8ef7;color:#fff;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;text-decoration:none;margin-top:4px">' +
    'Open Gemini &rarr;</a></div>';
}`;

if (!h.includes('function geminiLinkHtml(url, prompt)')) { console.log('not found'); process.exit(1); }
h = h.replace(oldFn, newFn);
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
