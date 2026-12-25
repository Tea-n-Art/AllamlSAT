// _fix_explain.js — fix mobile explain bugs in public/index.html
const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');
let fixed = 0;

// Bug 1: Mobile cached explanation path resets overflow too early and doesn't
// write the explanation into the popup window on desktop.
// The cached path (q.explanation exists) on mobile:
//   - Shows overlay (correct)
//   - Sets oc.innerHTML (correct)
//   - Sets document.body.style.overflow = '' (WRONG — should keep overflow:hidden while overlay is open)
// Fix: remove the overflow reset from the cached mobile path; it's already handled by closeExplainOverlay()

const oldCachedMobile = `  if (q.explanation) {
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) { oc.innerHTML = renderMarkdownWithChatLink(q.explanation); document.body.style.overflow = ''; }`;

const newCachedMobile = `  if (q.explanation) {
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) { oc.innerHTML = renderMarkdownWithChatLink(q.explanation); }`;

if (html.includes(oldCachedMobile)) {
  html = html.replace(oldCachedMobile, newCachedMobile);
  console.log('FIXED: mobile cached explanation no longer resets overflow');
  fixed++;
} else {
  console.log('NO MATCH: mobile cached explanation overflow fix');
}

// Bug 2: Desktop cached path — popup is opened but explanation is never written into it.
// After the cached mobile block there's a closing } and return; but the desktop popup
// (variable w) was opened with loading HTML and never updated.
// Fix: write the cached explanation into the desktop popup before returning.

const oldCachedReturn = `    // Desktop: already written into popup above
    return;
  }`;

const newCachedReturn = `    } else if (w && !w.closed) {
      // Desktop: write cached explanation into popup
      var contentEl = w.document.getElementById('content');
      if (contentEl) contentEl.innerHTML = renderMarkdownWithChatLink(q.explanation) + geminiLinkHtml('https://gemini.google.com/app', null);
    }
    return;
  }`;

if (html.includes(oldCachedReturn)) {
  html = html.replace(oldCachedReturn, newCachedReturn);
  console.log('FIXED: desktop cached explanation now written into popup');
  fixed++;
} else {
  console.log('NO MATCH: desktop cached explanation fix');
}

// Bug 3: AbortController timeout is 25s but the LLM server timeout is 20s.
// On mobile, a slow connection means the fetch itself can take longer.
// Increase frontend abort to 30s to give the server time to respond.
const old25s = 'setTimeout(function(){_ac.abort();}, 25000);';
const new30s = 'setTimeout(function(){_ac.abort();}, 30000);';
if (html.includes(old25s)) {
  html = html.replace(old25s, new30s);
  console.log('FIXED: AbortController timeout 25s -> 30s');
  fixed++;
} else {
  console.log('NO MATCH: AbortController timeout');
}

// Bug 4: On mobile, after fetch completes successfully, overflow is not reset.
// The fetch .then handler sets overlayContent.innerHTML but doesn't reset overflow.
// (overflow:hidden was set when overlay opened — need to keep it hidden while overlay shows)
// Actually this is correct — overflow should stay hidden while overlay is visible.
// The issue is the AbortError catch doesn't reset overflow either.
// Fix: in the catch block, reset overflow on mobile so the page isn't stuck.
const oldCatchMobile = `    if (e.name !== 'AbortError') {
      var errHtml = '<p style="color:#ef4444">Could not load explanation. Please try again.</p>' + geminiLinkHtml('https://gemini.google.com/app', null);
      if (isMobile) {
        var oc = document.getElementById('explainOverlayContent');
        if (oc) { oc.innerHTML = errHtml; document.body.style.overflow = ''; }`;

const newCatchMobile = `    var errHtml = '<p style="color:#ef4444">Could not load explanation. Please try again.</p>' + geminiLinkHtml('https://gemini.google.com/app', null);
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) oc.innerHTML = errHtml;
      // Keep overlay open so user can see the error and close manually
    } else if (e.name !== 'AbortError') {`;

// This one is complex — let's just ensure AbortError on mobile also shows an error
const oldAbortOnly = `  }).catch(function(e){
    if (e.name !== 'AbortError') {
      var errHtml = '<p style="color:#ef4444">Could not load explanation. Please try again.</p>' + geminiLinkHtml('https://gemini.google.com/app', null);
      if (isMobile) {
        var oc = document.getElementById('explainOverlayContent');
        if (oc) { oc.innerHTML = errHtml; document.body.style.overflow = ''; }
      } else if (w && !w.closed) {
        var contentEl = w.document.getElementById('content');
        if (contentEl) contentEl.innerHTML = errHtml;
      }
    }
  });`;

const newCatchAll = `  }).catch(function(e){
    var errMsg = e.name === 'AbortError' ? 'Request timed out. Please try again.' : 'Could not load explanation. Please try again.';
    var errHtml = '<p style="color:#ef4444">' + errMsg + '</p>' + geminiLinkHtml('https://gemini.google.com/app', null);
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) oc.innerHTML = errHtml;
    } else if (w && !w.closed) {
      var contentEl = w.document.getElementById('content');
      if (contentEl) contentEl.innerHTML = errHtml;
    }
  });`;

if (html.includes(oldAbortOnly)) {
  html = html.replace(oldAbortOnly, newCatchAll);
  console.log('FIXED: catch block now shows timeout error on mobile too');
  fixed++;
} else {
  console.log('NO MATCH: catch block fix');
}

fs.writeFileSync('public/index.html', html);
console.log('\nTotal fixes:', fixed);
