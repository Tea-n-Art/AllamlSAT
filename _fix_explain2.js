// _fix_explain2.js — fix explain bugs line by line (handles CRLF)
const fs = require('fs');
const raw = fs.readFileSync('public/index.html', 'utf8');
const lines = raw.split('\n');
let fixed = 0;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i].replace(/\r$/, ''); // strip CR for comparison

  // Fix 1: Desktop cached path — write explanation into popup before returning
  // Line 1087: "    // Desktop: already written into popup above"
  if (line.trim() === '// Desktop: already written into popup above') {
    lines[i] = lines[i].replace(
      '// Desktop: already written into popup above',
      '} else if (w && !w.closed) {\r\n      var contentEl = w.document.getElementById(\'content\');\r\n      if (contentEl) contentEl.innerHTML = renderMarkdownWithChatLink(q.explanation) + geminiLinkHtml(\'https://gemini.google.com/app\', null);\r\n    }\r\n    // Cached explanation served'
    );
    console.log('FIXED line ' + (i+1) + ': desktop cached explanation written to popup');
    fixed++;
  }

  // Fix 2: Mobile cached explanation — don't reset overflow (overlay stays open)
  // Line 1085: "      if (oc) { oc.innerHTML = renderMarkdownWithChatLink(q.explanation); document.body.style.overflow = ''; }"
  if (line.includes('oc.innerHTML = renderMarkdownWithChatLink(q.explanation); document.body.style.overflow')) {
    lines[i] = lines[i].replace(
      "oc.innerHTML = renderMarkdownWithChatLink(q.explanation); document.body.style.overflow = '';",
      "oc.innerHTML = renderMarkdownWithChatLink(q.explanation);"
    );
    console.log('FIXED line ' + (i+1) + ': mobile cached explanation no longer resets overflow');
    fixed++;
  }

  // Fix 3: catch block — show timeout error on mobile too (not just non-AbortError)
  // Line 1107: "    if (e.name !== 'AbortError') {"
  // Replace the entire catch block logic
  if (line.trim() === "if (e.name !== 'AbortError') {") {
    // Check we're in the explain catch (not chat catch) by looking at context
    // The explain catch is followed by errHtml with "Could not load explanation"
    const next = (lines[i+1] || '').replace(/\r$/, '');
    if (next.includes('Could not load explanation')) {
      lines[i] = lines[i].replace(
        "if (e.name !== 'AbortError') {",
        "{"  // always show error, whether timeout or network failure
      );
      // Also update the error message to distinguish timeout
      if (lines[i+1]) {
        lines[i+1] = lines[i+1].replace(
          "Could not load explanation. Please try again.",
          "' + (e.name === 'AbortError' ? 'Request timed out.' : 'Could not load explanation.') + '"
        );
        // Fix the string concatenation — the original uses a string literal
        lines[i+1] = lines[i+1].replace(
          "'<p style=\"color:#ef4444\">' + (e.name === 'AbortError' ? 'Request timed out.' : 'Could not load explanation.') + ' Please try again.</p>'",
          "'<p style=\"color:#ef4444\">' + (e.name === 'AbortError' ? 'Request timed out. Please try again.' : 'Could not load explanation. Please try again.') + '</p>'"
        );
      }
      console.log('FIXED line ' + (i+1) + ': catch block shows error for both timeout and network failure');
      fixed++;
    }
  }
}

fs.writeFileSync('public/index.html', lines.join('\n'));
console.log('\nTotal fixes:', fixed);
