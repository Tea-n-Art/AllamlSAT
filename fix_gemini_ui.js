const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

const oldFn = "function geminiLinkHtml(url) {\n  if (!url) return '';\n  return '<br><br><div style=\"background:rgba(79,142,247,.08);border:1px solid rgba(79,142,247,.25);border-radius:8px;padding:10px 14px;font-size:13px\">' +\n    '<strong style=\"color:#4f8ef7\">Need a deeper explanation?</strong><br>' +\n    'This question has been pre-loaded for you in Gemini:<br><br>' +\n    '<a href=\"' + url + '\" target=\"_blank\" style=\"display:inline-flex;align-items:center;gap:6px;background:#4f8ef7;color:#fff;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;text-decoration:none\">' +\n    '&#10024; Ask Gemini directly &rarr;</a></div>';\n}";

const newFn = "function geminiLinkHtml(url, prompt) {\n  if (!url) return '';\n  var promptHtml = prompt ? '<br><div style=\"margin-top:8px;font-size:12px;color:#94a3b8\">Copy this and paste it into Gemini:</div>' +\n    '<textarea readonly onclick=\"this.select()\" style=\"width:100%;margin-top:6px;padding:8px;background:#0f1117;border:1px solid #2a2d3a;border-radius:6px;color:#e2e8f0;font-size:11px;font-family:monospace;resize:vertical;min-height:80px\">' + prompt.replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</textarea>' : '';\n  return '<br><br><div style=\"background:rgba(79,142,247,.08);border:1px solid rgba(79,142,247,.25);border-radius:8px;padding:10px 14px;font-size:13px\">' +\n    '<strong style=\"color:#4f8ef7\">Need a deeper explanation?</strong><br>' +\n    'Open Gemini and paste the question below for a full answer:' +\n    promptHtml + '<br>' +\n    '<a href=\"' + url + '\" target=\"_blank\" style=\"display:inline-flex;align-items:center;gap:6px;background:#4f8ef7;color:#fff;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;text-decoration:none\">' +\n    '&#10024; Open Gemini &rarr;</a></div>';\n}";

if (!h.includes('function geminiLinkHtml(url)')) { console.log('marker not found'); process.exit(1); }
h = h.replace(oldFn, newFn);

// Update all 3 call sites to pass data.geminiPrompt as second arg
h = h.replace('html += geminiLinkHtml(data.geminiUrl);', 'html += geminiLinkHtml(data.geminiUrl, data.geminiPrompt);');
h = h.replace('renderMarkdownWithChatLink(reply) + geminiLinkHtml(data.geminiUrl)', 'renderMarkdownWithChatLink(reply) + geminiLinkHtml(data.geminiUrl, data.geminiPrompt)');
h = h.replace("'<p style=\"color:#ef4444\">Could not load explanation. Please try again.</p>' + geminiLinkHtml(context && context.geminiUrl)",
              "'<p style=\"color:#ef4444\">Could not load explanation. Please try again.</p>' + geminiLinkHtml('https://gemini.google.com/app', null)");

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
