const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// 1. CSS
const css = [
  '  /* Disclaimer bar & popup */',
  '  .disclaimer-bar{position:fixed;bottom:0;left:0;right:0;z-index:200;background:rgba(15,17,23,0.95);border-top:1px solid var(--border);padding:6px 16px;text-align:center;backdrop-filter:blur(8px)}',
  '  .disclaimer-bar a{font-size:11px;color:var(--muted);text-decoration:none;cursor:pointer;transition:color .15s}',
  '  .disclaimer-bar a:hover{color:var(--accent)}',
  '  .disclaimer-popup{display:none;position:fixed;bottom:36px;left:50%;transform:translateX(-50%);z-index:300;background:var(--card);border:1px solid var(--border);border-radius:12px;padding:20px 24px;max-width:540px;width:calc(100vw - 32px);box-shadow:0 8px 32px rgba(0,0,0,.6);font-size:12px;color:var(--muted);line-height:1.7}',
  '  .disclaimer-popup.show{display:block}',
  '  .disclaimer-popup h3{font-size:13px;color:var(--text);margin-bottom:10px}',
  '  .disc-close{position:absolute;top:10px;right:14px;background:none;border:none;color:var(--muted);font-size:18px;cursor:pointer;line-height:1}',
  '  .disc-close:hover{color:var(--text)}',
  '  main{padding-bottom:40px}'
].join('\n');

h = h.replace('/* JA-THEMES-CSS:BEGIN */', css + '\n/* JA-THEMES-CSS:BEGIN */');

// 2. Disclaimer HTML before </body>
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

h = h.replace('</body>', disclaimerHtml + '</body>');

// 3. Disclaimer JS — insert before the last </script>
const disclaimerJs = '\nvar _discPopup = document.getElementById(\'disclaimerPopup\');\n' +
  'var _discTimer;\n' +
  'function showDisclaimer(){ clearTimeout(_discTimer); _discPopup.classList.add(\'show\'); }\n' +
  'function hideDisclaimer(){ _discPopup.classList.remove(\'show\'); }\n' +
  'function toggleDisclaimer(e){ e.preventDefault(); _discPopup.classList.contains(\'show\') ? hideDisclaimer() : showDisclaimer(); }\n' +
  '_discPopup.addEventListener(\'mouseleave\', function(){ _discTimer = setTimeout(hideDisclaimer, 1500); });\n' +
  '_discPopup.addEventListener(\'mouseenter\', function(){ clearTimeout(_discTimer); });\n' +
  'document.getElementById(\'disclaimerLink\').addEventListener(\'mouseleave\', function(){ _discTimer = setTimeout(hideDisclaimer, 1500); });\n' +
  'document.addEventListener(\'keydown\', function(e){ if(e.key===\'Escape\') hideDisclaimer(); });\n' +
  'document.addEventListener(\'click\', function(e){ if(!_discPopup.contains(e.target) && e.target.id !== \'disclaimerLink\') hideDisclaimer(); });\n';

const lastScript = h.lastIndexOf('</script>');
h = h.slice(0, lastScript) + disclaimerJs + '\n</script>' + h.slice(lastScript + 9);

fs.writeFileSync('public/index.html', h);

const scripts = h.match(/<script>([\s\S]*?)<\/script>/g);
const mainScript = scripts[scripts.length - 1].slice(8, -9);
try { new Function(mainScript); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('done');
