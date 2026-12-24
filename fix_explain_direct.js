const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// The fix: when we have a cached explanation, write it directly into the popup HTML
// instead of writing a loading state and then trying to update it

// Find the w.document.write call and make it conditional
const oldWrite = `  w.document.open();

  w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Solution & Explanation</title><style>' + CSS + '</style></head>' +

    '<body><button class="close-btn" onclick="window.close()">&#10005; Close</button>' +

    '<h1>&#128218; Solution &amp; Explanation</h1>' +

    '<div id="content"><div class="loading"><div class="spinner"></div>Getting explanation from AI tutor...</div></div>' +

    '</body></html>');
  w.document.close();`;

const newWrite = `  var _initialContent = q.explanation
    ? renderMarkdownWithChatLink(q.explanation)
    : '<div class="loading"><div class="spinner"></div>Getting explanation from AI tutor...</div>';

  w.document.open();
  w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Solution & Explanation</title><style>' + CSS + '</style></head>' +
    '<body><button class="close-btn" onclick="window.close()">&#10005; Close</button>' +
    '<h1>&#128218; Solution &amp; Explanation</h1>' +
    '<div id="content">' + _initialContent + '</div>' +
    '</body></html>');
  w.document.close();`;

h = h.replace(oldWrite, newWrite);

// Now simplify the cached check — for desktop just return since content is already written
const oldCached = `  // Use cached explanation if available — no tokens needed
  if (q.explanation) {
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

const newCached = `  // Use cached explanation if available — no tokens needed
  if (q.explanation) {
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) { oc.innerHTML = renderMarkdownWithChatLink(q.explanation); document.body.style.overflow = ''; }
    }
    // Desktop: already written into popup above
    return;
  }`;

h = h.replace(oldCached, newCached);

fs.writeFileSync('public/index.html', h);
const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
