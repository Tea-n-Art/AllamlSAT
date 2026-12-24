const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Find the disclaimer JS block by its first unique line
const startMarker = 'var _discPopup = document.getElementById(\'disclaimerPopup\');';
const endMarker = 'document.addEventListener(\'click\', function(e){ if(!_discPopup.contains(e.target) && e.target.id !== \'disclaimerLink\') hideDisclaimer(); });';

const startIdx = h.indexOf(startMarker);
const endIdx = h.indexOf(endMarker);

if (startIdx === -1) { console.log('start marker not found'); process.exit(1); }
if (endIdx === -1) { console.log('end marker not found'); process.exit(1); }

const endFull = endIdx + endMarker.length;
console.log('Found block from', startIdx, 'to', endFull);

const newDisc = "var _discPopup, _discTimer;\n" +
"function showDisclaimer(){ if(!_discPopup)return; clearTimeout(_discTimer); _discPopup.classList.add('show'); }\n" +
"function hideDisclaimer(){ if(!_discPopup)return; _discPopup.classList.remove('show'); }\n" +
"function toggleDisclaimer(e){ e.preventDefault(); _discPopup&&_discPopup.classList.contains('show')?hideDisclaimer():showDisclaimer(); }\n" +
"document.addEventListener('DOMContentLoaded',function(){\n" +
"  _discPopup=document.getElementById('disclaimerPopup');\n" +
"  if(!_discPopup)return;\n" +
"  _discPopup.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});\n" +
"  _discPopup.addEventListener('mouseenter',function(){clearTimeout(_discTimer);});\n" +
"  var dl=document.getElementById('disclaimerLink');\n" +
"  if(dl)dl.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});\n" +
"  document.addEventListener('keydown',function(e){if(e.key==='Escape')hideDisclaimer();});\n" +
"  document.addEventListener('click',function(e){if(_discPopup&&!_discPopup.contains(e.target)&&e.target.id!=='disclaimerLink')hideDisclaimer();});\n" +
"});";

h = h.slice(0, startIdx) + newDisc + h.slice(endFull);
fs.writeFileSync('public/index.html', h);

// Verify
const { execSync } = require('child_process');
const lines = h.split('\n');
const scriptStarts = [];
lines.forEach((l,i) => { if(l.trim()==='<script>') scriptStarts.push(i); });
const scriptStart = scriptStarts[scriptStarts.length-1];
const scriptEnd = lines.findIndex((l,i) => i > scriptStart && l.trim()==='</script>');
fs.writeFileSync('_check.js', lines.slice(scriptStart+1, scriptEnd).join('\n'));
try { execSync('node --check _check.js', {stdio:'pipe'}); console.log('syntax ok'); }
catch(e) { console.log('SYNTAX ERROR:', e.stderr.toString().slice(0,200)); }
console.log('DOMContentLoaded present:', h.includes('DOMContentLoaded'));
