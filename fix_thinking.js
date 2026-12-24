const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

const oldSendChat = `function sendChat() {
  var input = document.getElementById('chatInput');
  var msg = input.value.trim();
  if (!msg) return;
  input.value = '';
  appendMsg('user', msg);

  var context = Object.assign({}, lastChatContext, { isExplainRequest: false });

  var thinking = document.createElement('div');
  thinking.className = 'msg ai';
  thinking.innerHTML = '<span style="color:var(--muted);font-size:13px">&#8230; thinking</span>';
  var msgs = document.getElementById('chatMessages');
  msgs.appendChild(thinking);
  msgs.scrollTop = msgs.scrollHeight;

  fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: msg, context: context, sid: SID })
  }).then(function(r) { return r.json(); }).then(function(data) {
    msgs.removeChild(thinking);
    appendMsg('ai', data.reply || 'Sorry, I could not get a response. Please try again.');
  }).catch(function() {
    msgs.removeChild(thinking);
    appendMsg('ai', 'Connection error. Please try again.');
  });
}`;

const newSendChat = `function sendChat() {
  var input = document.getElementById('chatInput');
  var msg = input.value.trim();
  if (!msg) return;
  input.value = '';
  appendMsg('user', msg);

  var context = Object.assign({}, lastChatContext, { isExplainRequest: false });

  var thinkingId = 'thinking_' + Date.now();
  var msgs = document.getElementById('chatMessages');
  var thinking = document.createElement('div');
  thinking.className = 'msg ai';
  thinking.id = thinkingId;
  thinking.innerHTML = '<span style="color:var(--muted);font-size:13px">&#8230; thinking</span>';
  msgs.appendChild(thinking);
  msgs.scrollTop = msgs.scrollHeight;

  function removeThinking() {
    var el = document.getElementById(thinkingId);
    if (el) el.parentNode.removeChild(el);
  }

  fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: msg, context: context, sid: SID })
  }).then(function(r) { return r.json(); }).then(function(data) {
    removeThinking();
    appendMsg('ai', data.reply || 'Sorry, I could not get a response. Please try again.');
  }).catch(function(e) {
    removeThinking();
    appendMsg('ai', 'Connection error. Please try again.');
  });
}`;

if (!h.includes('function sendChat()')) {
  console.log('sendChat not found');
  process.exit(1);
}

h = h.replace(oldSendChat, newSendChat);
fs.writeFileSync('public/index.html', h);

const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
