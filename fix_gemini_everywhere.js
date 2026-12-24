const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// 1. Add a reusable geminiLinkHtml() helper function near renderMarkdown
const helperFn = `
function geminiLinkHtml(url) {
  if (!url) return '';
  return '<br><br><div style="background:rgba(79,142,247,.08);border:1px solid rgba(79,142,247,.25);border-radius:8px;padding:10px 14px;font-size:13px">' +
    '<strong style="color:#4f8ef7">Need a deeper explanation?</strong><br>' +
    'This question has been pre-loaded for you in Gemini:<br><br>' +
    '<a href="' + url + '" target="_blank" style="display:inline-flex;align-items:center;gap:6px;background:#4f8ef7;color:#fff;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;text-decoration:none">' +
    '&#10024; Ask Gemini directly &rarr;</a></div>';
}
`;

h = h.replace('function renderMarkdown(text) {', helperFn + 'function renderMarkdown(text) {');

// 2. Update sendChat to use the helper
h = h.replace(
  `    if (data.geminiUrl) {
      html += '<br><br><div style="background:rgba(79,142,247,.08);border:1px solid rgba(79,142,247,.25);border-radius:8px;padding:10px 14px;font-size:13px">' +
        '<strong style="color:#4f8ef7">Need a deeper explanation?</strong><br>' +
        'This question has been pre-loaded for you in Gemini:<br><br>' +
        '<a href="' + data.geminiUrl + '" target="_blank" style="display:inline-flex;align-items:center;gap:6px;background:#4f8ef7;color:#fff;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;text-decoration:none">' +
        '&#10024; Ask Gemini directly &rarr;</a></div>';
    }`,
  `    html += geminiLinkHtml(data.geminiUrl);`
);

// 3. Update explanation popup fetch to also handle geminiUrl
h = h.replace(
  `  }).then(function(r){return r.json();}).then(function(data){\n    var reply = data.reply || 'Unable to generate explanation.';\n    var html = renderMarkdownWithChatLink(reply);\n    if (isMobile) {\n      var overlayContent = document.getElementById('explainOverlayContent');\n      if (overlayContent) { overlayContent.innerHTML = html; document.body.style.overflow = ''; }\n    } else if (w && !w.closed) {\n      var contentEl = w.document.getElementById('content');\n      if (contentEl) contentEl.innerHTML = html;\n    }`,
  `  }).then(function(r){return r.json();}).then(function(data){\n    var reply = data.reply || 'Unable to generate explanation.';\n    var html = renderMarkdownWithChatLink(reply) + geminiLinkHtml(data.geminiUrl);\n    if (isMobile) {\n      var overlayContent = document.getElementById('explainOverlayContent');\n      if (overlayContent) { overlayContent.innerHTML = html; document.body.style.overflow = ''; }\n    } else if (w && !w.closed) {\n      var contentEl = w.document.getElementById('content');\n      if (contentEl) contentEl.innerHTML = html;\n    }`
);

// 4. Update error handler to show Gemini link too
h = h.replace(
  `      var errHtml = '<p style="color:#ef4444">Could not load explanation. Please try again.</p>';`,
  `      var errHtml = '<p style="color:#ef4444">Could not load explanation. Please try again.</p>' + geminiLinkHtml(context && context.geminiUrl);`
);

fs.writeFileSync('public/index.html', h);
const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }

// Verify all 3 places use geminiLinkHtml
const count = (h.match(/geminiLinkHtml/g)||[]).length;
console.log('geminiLinkHtml occurrences:', count, '(expected: 4 = definition + sendChat + explain popup + error handler)');
console.log('done');
