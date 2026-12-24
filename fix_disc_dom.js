const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

const oldDisc = "var _discPopup = document.getElementById('disclaimerPopup');\nvar _discTimer;\nfunction showDisclaimer(){ clearTimeout(_discTimer); _discPopup.classList.add('show'); }\nfunction hideDisclaimer(){ _discPopup.classList.remove('show'); }\nfunction toggleDisclaimer(e){ e.preventDefault(); _discPopup.classList.contains('show') ? hideDisclaimer() : showDisclaimer(); }\n_discPopup.addEventListener('mouseleave', function(){ _discTimer = setTimeout(hideDisclaimer, 1500); });\n_discPopup.addEventListener('mouseenter', function(){ clearTimeout(_discTimer); });\ndocument.getElementById('disclaimerLink').addEventListener('mouseleave', function(){ _discTimer = setTimeout(hideDisclaimer, 1500); });\ndocument.addEventListener('keydown', function(e){ if(e.key==='Escape') hideDisclaimer(); });\ndocument.addEventListener('click', function(e){ if(!_discPopup.contains(e.target) && e.target.id !== 'disclaimerLink') hideDisclaimer(); });";

const newDisc = "var _discPopup, _discTimer;\nfunction showDisclaimer(){ if(!_discPopup)return; clearTimeout(_discTimer); _discPopup.classList.add('show'); }\nfunction hideDisclaimer(){ if(!_discPopup)return; _discPopup.classList.remove('show'); }\nfunction toggleDisclaimer(e){ e.preventDefault(); _discPopup && _discPopup.classList.contains('show') ? hideDisclaimer() : showDisclaimer(); }\ndocument.addEventListener('DOMContentLoaded', function(){\n  _discPopup = document.getElementById('disclaimerPopup');\n  if(!_discPopup) return;\n  _discPopup.addEventListener('mouseleave', function(){ _discTimer = setTimeout(hideDisclaimer, 1500); });\n  _discPopup.addEventListener('mouseenter', function(){ clearTimeout(_discTimer); });\n  var dl = document.getElementById('disclaimerLink');\n  if(dl) dl.addEventListener('mouseleave', function(){ _discTimer = setTimeout(hideDisclaimer, 1500); });\n  document.addEventListener('keydown', function(e){ if(e.key==='Escape') hideDisclaimer(); });\n  document.addEventListener('click', function(e){ if(_discPopup && !_discPopup.contains(e.target) && e.target.id !== 'disclaimerLink') hideDisclaimer(); });\n});";

if (!h.includes('var _discPopup = document.getElementById')) {
  console.log('marker not found'); process.exit(1);
}
h = h.replace(oldDisc, newDisc);
fs.writeFileSync('public/index.html', h);

const { execSync } = require('child_process');
const lines = h.split('\n');
const scriptStarts = [];
lines.forEach((l,i) => { if(l.trim()==='<script>') scriptStarts.push(i); });
const scriptStart = scriptStarts[scriptStarts.length-1];
const scriptEnd = lines.findIndex((l,i) => i > scriptStart && l.trim()==='</script>');
fs.writeFileSync('_check.js', lines.slice(scriptStart+1, scriptEnd).join('\n'));
try { execSync('node --check _check.js', {stdio:'pipe'}); console.log('syntax ok'); }
catch(e) { console.log('SYNTAX ERROR:', e.stderr.toString().slice(0,200)); }
console.log('done');
