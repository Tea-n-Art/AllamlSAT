const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

const oldCached = `  // Use cached explanation if available â€" no tokens needed

  if (q.explanation) {
    var cachedHtml = renderMarkdown(q.explanation);
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) { oc.innerHTML = cachedHtml; document.body.style.overflow = ''; }
    } else if (w && !w.closed) {
      var contentEl = w.document.getElementById('content');
      if (contentEl) contentEl.innerHTML = cachedHtml;
    }
    return;
  }`;

const newCached = `  // Use cached explanation if available — no tokens needed
  if (q.explanation) {
    var cachedHtml = renderMarkdownWithChatLink(q.explanation);
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) { oc.innerHTML = cachedHtml; document.body.style.overflow = ''; }
    } else if (w && !w.closed) {
      // Popup may not be ready yet — poll until content div exists
      var _tries = 0;
      var _poll = setInterval(function() {
        var el = w.closed ? null : w.document.getElementById('content');
        if (el) { clearInterval(_poll); el.innerHTML = cachedHtml; }
        else if (++_tries > 20) { clearInterval(_poll); }
      }, 50);
    }
    return;
  }`;

if (!h.includes('Use cached explanation if available')) {
  console.log('marker not found'); process.exit(1);
}
h = h.replace(oldCached, newCached);
fs.writeFileSync('public/index.html', h);

const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
