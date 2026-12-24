const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');

// 1. Remove onmouseenter="showDisclaimer()" from the disclaimer link
html = html.replace(' onmouseenter="showDisclaimer()"', '');

// 2. Remove mouseleave auto-hide timers (lines with _discTimer mouseleave logic)
// Replace the entire disclaimer init block with a click-only version
html = html.replace(
  `  _discPopup=document.getElementById('disclaimerPopup');
  _discPopup.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});
  var dl=document.getElementById('disclaimerLink');
  if(dl)dl.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')hideDisclaimer();});
  document.addEventListener('click',function(e){if(_discPopup&&!_discPopup.contains(e.target)&&e.target.id!=='disclaimerLink')hideDisclaimer();});`,
  `  _discPopup=document.getElementById('disclaimerPopup');
  document.addEventListener('keydown',function(e){if(e.key==='Escape')hideDisclaimer();});
  document.addEventListener('click',function(e){if(_discPopup&&!_discPopup.contains(e.target)&&e.target.id!=='disclaimerLink')hideDisclaimer();});`
);

// 3. Add Legal Disclaimer FAQ item after the "Is this affiliated with College Board?" item
const FAQ_INSERT_AFTER = `      <div class="faq-a">No. This is an independent study tool built by <a href="https://allaml.ai" target="_blank">AllaML</a>. The practice test content is sourced from publicly available College Board Bluebook materials. For official preparation, always use <a href="https://bluebook.collegeboard.org" target="_blank">bluebook.collegeboard.org</a>.</div>
    </div>
  </div>
</div>`;

const FAQ_NEW_ITEM = `      <div class="faq-a">No. This is an independent study tool built by <a href="https://allaml.ai" target="_blank">AllaML</a>. The practice test content is sourced from publicly available College Board Bluebook materials. For official preparation, always use <a href="https://bluebook.collegeboard.org" target="_blank">bluebook.collegeboard.org</a>.</div>
    </div>
    <div class="faq-item">
      <div class="faq-q">&#9432; Legal Disclaimer &amp; AI Notice</div>
      <div class="faq-a">
        <strong>Not affiliated with College Board.</strong> AllaML SAT Practice is an independent study tool and is not affiliated with, endorsed by, or connected to College Board, the SAT, or Bluebook in any way. All practice questions are sourced from publicly available College Board materials.<br><br>
        <strong>AI accuracy.</strong> The AI tutor (including responses from Groq and Google Gemini) may occasionally provide inaccurate, incomplete, or misleading information. AllaML is not responsible for errors in AI-generated explanations. Always verify answers and strategies against official College Board materials.<br><br>
        <strong>Supplemental use only.</strong> This tool is designed to supplement &mdash; not replace &mdash; official SAT preparation. For accurate and up-to-date test information, visit <a href="https://bluebook.collegeboard.org" target="_blank" style="color:var(--accent)">bluebook.collegeboard.org</a>.<br><br>
        <strong>Limitation of liability.</strong> By using this tool you acknowledge that: (1) AI explanations are for study guidance only, (2) you assume full responsibility for your test preparation decisions, and (3) the creators accept no liability for test outcomes of any kind.
      </div>
    </div>
  </div>
</div>`;

if (html.includes(FAQ_INSERT_AFTER)) {
  html = html.replace(FAQ_INSERT_AFTER, FAQ_NEW_ITEM);
  console.log('✓ Added Legal Disclaimer FAQ item');
} else {
  console.log('✗ FAQ insert point not found — check spacing');
}

fs.writeFileSync('public/index.html', html);
console.log('✓ Removed onmouseenter hover');
console.log('✓ Removed mouseleave auto-hide timers');
console.log('Saved.');
