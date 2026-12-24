const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

const old = `  }).then(function(r) {
    return r.text().then(function(t) {
      try { return JSON.parse(t); } catch(e) { return { reply: t || 'No response.' }; }
    });
  }).then(function(data) {
    removeThinking();
    appendMsg('ai', data.reply || 'Sorry, I could not get a response. Please try again.');
  }).catch(function(e) {
    removeThinking();
    appendMsg('ai', 'Connection error. Please try again.');
  });`;

const newCode = `  }).then(function(r) {
    return r.text().then(function(t) {
      try { return JSON.parse(t); } catch(e) { return { reply: t || 'No response.' }; }
    });
  }).then(function(data) {
    removeThinking();
    var reply = data.reply || 'Sorry, I could not get a response. Please try again.';
    var html = renderMarkdown(reply);
    if (data.geminiUrl) {
      html += '<br><br><div style="background:rgba(79,142,247,.08);border:1px solid rgba(79,142,247,.25);border-radius:8px;padding:10px 14px;font-size:13px">' +
        '<strong style="color:#4f8ef7">Need a deeper explanation?</strong><br>' +
        'This question has been pre-loaded for you in Gemini:<br><br>' +
        '<a href="' + data.geminiUrl + '" target="_blank" style="display:inline-flex;align-items:center;gap:6px;background:#4f8ef7;color:#fff;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;text-decoration:none">' +
        '&#10024; Ask Gemini directly &rarr;</a></div>';
    }
    var div = document.createElement('div');
    div.className = 'msg ai';
    div.innerHTML = html;
    document.getElementById('chatMessages').appendChild(div);
    setTimeout(function(){ var m=document.getElementById('chatMessages'); m.scrollTop=m.scrollHeight; }, 50);
  }).catch(function(e) {
    removeThinking();
    appendMsg('ai', 'Connection error. Please try again.');
  });`;

if (!h.includes(old)) { console.log('marker not found'); process.exit(1); }
h = h.replace(old, newCode);
fs.writeFileSync('public/index.html', h);

const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
