const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

const marker = 'if (q.explanation) {';
const idx = h.indexOf(marker);
if (idx === -1) { console.log('marker not found'); process.exit(1); }

// Find the closing return; of this block
const blockEnd = h.indexOf('return;\n  }\n\n  fetch(', idx);
if (blockEnd === -1) { console.log('block end not found'); process.exit(1); }

const oldBlock = h.slice(idx, blockEnd + 'return;\n  }'.length);
console.log('Found block:', oldBlock.slice(0, 80));

const newBlock = `if (q.explanation) {
    var cachedHtml = renderMarkdownWithChatLink(q.explanation);
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) { oc.innerHTML = cachedHtml; document.body.style.overflow = ''; }
    } else if (w && !w.closed) {
      var _tries = 0;
      var _poll = setInterval(function() {
        var el = w.closed ? null : w.document.getElementById('content');
        if (el) { clearInterval(_poll); el.innerHTML = cachedHtml; }
        else if (++_tries > 20) { clearInterval(_poll); }
      }, 50);
    }
    return;
  }`;

h = h.slice(0, idx) + newBlock + h.slice(idx + oldBlock.length);
fs.writeFileSync('public/index.html', h);

const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
