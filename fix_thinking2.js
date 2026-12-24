const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Replace the fetch chain to handle both JSON parse errors and non-200 responses
h = h.replace(
  `  fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: msg, context: context, sid: SID })
  }).then(function(r) { return r.json(); }).then(function(data) {
    removeThinking();
    appendMsg('ai', data.reply || 'Sorry, I could not get a response. Please try again.');
  }).catch(function(e) {
    removeThinking();
    appendMsg('ai', 'Connection error. Please try again.');
  });`,
  `  fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: msg, context: context, sid: SID })
  }).then(function(r) {
    return r.text().then(function(t) {
      try { return JSON.parse(t); } catch(e) { return { reply: t || 'No response.' }; }
    });
  }).then(function(data) {
    removeThinking();
    appendMsg('ai', data.reply || 'Sorry, I could not get a response. Please try again.');
  }).catch(function(e) {
    removeThinking();
    appendMsg('ai', 'Connection error. Please try again.');
  });`
);

fs.writeFileSync('public/index.html', h);
const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
