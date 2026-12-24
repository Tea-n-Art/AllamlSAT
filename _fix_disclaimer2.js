const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');

// Insert new FAQ item before the closing </div></div></div> of the FAQ modal
// Match the last faq-item closing + modal closing tags (with CRLF)
const TARGET = '    </div>\r\n  </div>\r\n</div>\r\n\r\n<!-- Disclaimer bar -->';
const REPLACEMENT = `    </div>\r\n    <div class="faq-item">\r\n      <div class="faq-q">&#9432; Legal Disclaimer &amp; AI Notice</div>\r\n      <div class="faq-a">\r\n        <strong>Not affiliated with College Board.</strong> AllaML SAT Practice is an independent study tool and is not affiliated with, endorsed by, or connected to College Board, the SAT, or Bluebook in any way. All practice questions are sourced from publicly available College Board materials.<br><br>\r\n        <strong>AI accuracy.</strong> The AI tutor (including responses from Groq and Google Gemini) may occasionally provide inaccurate, incomplete, or misleading information. AllaML is not responsible for errors in AI-generated explanations. Always verify answers and strategies against official College Board materials.<br><br>\r\n        <strong>Supplemental use only.</strong> This tool is designed to supplement &mdash; not replace &mdash; official SAT preparation. For accurate and up-to-date test information, visit <a href="https://bluebook.collegeboard.org" target="_blank" style="color:var(--accent)">bluebook.collegeboard.org</a>.<br><br>\r\n        <strong>Limitation of liability.</strong> By using this tool you acknowledge that: (1) AI explanations are for study guidance only, (2) you assume full responsibility for your test preparation decisions, and (3) the creators accept no liability for test outcomes of any kind.\r\n      </div>\r\n    </div>\r\n  </div>\r\n</div>\r\n\r\n<!-- Disclaimer bar -->`;

if (html.includes(TARGET)) {
  html = html.replace(TARGET, REPLACEMENT);
  fs.writeFileSync('public/index.html', html);
  console.log('✓ Added Legal Disclaimer FAQ item');
} else {
  console.log('✗ Target not found');
}
