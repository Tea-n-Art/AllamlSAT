const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Remove the bad insertion (disclaimer HTML that ended up inside document.write)
// Find where it was wrongly inserted and remove it
const badStart = h.indexOf('\n<!-- Disclaimer bar -->');
const badEnd = h.indexOf('</div>\n</body></html>\')', badStart);
if (badStart > -1 && badEnd > -1) {
  h = h.slice(0, badStart) + h.slice(badEnd + '</div>'.length);
  console.log('Removed bad insertion');
}

// Now insert correctly — use lastIndexOf for the real </body>
const disclaimerHtml = '\n<!-- Disclaimer bar -->\n' +
  '<div class="disclaimer-bar">\n' +
  '  <a onclick="toggleDisclaimer(event)" onmouseenter="showDisclaimer()" id="disclaimerLink">\n' +
  '    &#9432; Legal Disclaimer &amp; AI Notice\n' +
  '  </a>\n' +
  '</div>\n\n' +
  '<!-- Disclaimer popup -->\n' +
  '<div class="disclaimer-popup" id="disclaimerPopup">\n' +
  '  <button class="disc-close" onclick="hideDisclaimer()" title="Close">&times;</button>\n' +
  '  <h3>&#9432; Legal Disclaimer &amp; AI Notice</h3>\n' +
  '  <p>AllaML SAT Practice is an independent study tool and is <strong>not affiliated with, endorsed by, or connected to College Board, the SAT, or Bluebook</strong> in any way. All practice questions are sourced from publicly available College Board materials.</p>\n' +
  '  <p style="margin-top:8px">The AI tutor (including responses from Groq and Google Gemini) may occasionally provide <strong>inaccurate, incomplete, or misleading information.</strong> AllaML is not responsible for errors in AI-generated explanations. <strong>Always verify answers and strategies against official College Board materials.</strong></p>\n' +
  '  <p style="margin-top:8px">This tool is designed to <strong>supplement</strong> &mdash; not replace &mdash; official SAT preparation. For accurate and up-to-date test information, visit <a href="https://bluebook.collegeboard.org" target="_blank" style="color:var(--accent)">bluebook.collegeboard.org</a>.</p>\n' +
  '  <p style="margin-top:8px">By using this tool you acknowledge that: (1) AI explanations are for study guidance only, (2) you assume full responsibility for your test preparation decisions, and (3) the creators accept no liability for test outcomes of any kind.</p>\n' +
  '  <p style="margin-top:14px;font-size:11px;text-align:center">AllaML SAT Practice is a free tool by <a href="https://allaml.ai" target="_blank" style="color:var(--accent)">AllaML</a>.</p>\n' +
  '</div>\n';

// Use lastIndexOf to get the real page </body>
const lastBody = h.lastIndexOf('</body>');
h = h.slice(0, lastBody) + disclaimerHtml + '</body>' + h.slice(lastBody + 7);

fs.writeFileSync('public/index.html', h);

// Verify disclaimer is in the right place (after FAQ modal, before </body>)
const discPos = h.lastIndexOf('<!-- Disclaimer bar -->');
const faqPos = h.lastIndexOf('<!-- FAQ Modal -->');
const bodyPos = h.lastIndexOf('</body>');
console.log('FAQ modal at:', faqPos, '| Disclaimer at:', discPos, '| </body> at:', bodyPos);
console.log('Order correct:', faqPos < discPos && discPos < bodyPos);

// Quick syntax check on main script
const mainScriptMatch = h.match(/\n<script>\n'use strict'([\s\S]*?)\n<\/script>/);
if (mainScriptMatch) {
  try { new Function("'use strict'" + mainScriptMatch[1]); console.log('syntax ok'); }
  catch(e) { console.log('SYNTAX ERROR:', e.message); }
} else {
  console.log('Could not extract main script for check');
}
