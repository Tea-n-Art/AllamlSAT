// Re-apply all Session 7+8+9 fixes to the clean stable-2025-12-24c base
// Fixes:
// 1. Guard w.document.open() with if (!isMobile && w)
// 2. Move closeExplainOverlay to global scope (remove local def, add global before openChat)
// 3. Remove overflow resets from fetch success + catch paths
// 4. Move AbortController inside fetch branch (after cached check)
// 5. Remove extra { brace in catch block
// 6. Add closeExplainOverlay() call at top of showHome() and renderTestView()
// 7. Fix html.themed body background to var(--bg) instead of transparent

const fs = require('fs');
const { execSync } = require('child_process');

const raw = fs.readFileSync('public/index.html');
const h = raw.toString('utf8');
const nl = h.includes('\r\n') ? '\r\n' : '\n';
const lines = h.split(nl);
console.log('Loaded:', lines.length, 'lines, nl:', nl === '\r\n' ? 'CRLF' : 'LF');

function findLine(pattern, after = 0) {
  for (let i = after; i < lines.length; i++) {
    if (typeof pattern === 'string' ? lines[i].includes(pattern) : pattern.test(lines[i])) return i;
  }
  return -1;
}

let changes = [];

// ── Fix 1: Guard w.document.open() ──────────────────────────────────────────
const wDocOpenIdx = findLine('w.document.open();', 800);
if (wDocOpenIdx === -1) { console.error('FAIL: w.document.open() not found'); process.exit(1); }
// Check if already guarded
if (!lines[wDocOpenIdx - 1].includes('if (!isMobile && w)')) {
  // Find the w.document.close() line after it
  const wDocCloseIdx = findLine('w.document.close();', wDocOpenIdx);
  const indent = lines[wDocOpenIdx].match(/^(\s*)/)[1];
  // Wrap lines wDocOpenIdx..wDocCloseIdx in if (!isMobile && w) { ... }
  const block = lines.slice(wDocOpenIdx, wDocCloseIdx + 1).map(l => '  ' + l);
  lines.splice(wDocOpenIdx, wDocCloseIdx - wDocOpenIdx + 1,
    indent + 'if (!isMobile && w) {',
    ...block,
    indent + '}'
  );
  changes.push('Fix 1: guarded w.document.open()');
} else {
  changes.push('Fix 1: already applied');
}

// ── Fix 2: Move closeExplainOverlay to global scope ──────────────────────────
const localDefIdx = findLine('function closeExplainOverlay()', 800);
if (localDefIdx === -1) { console.error('FAIL: closeExplainOverlay local def not found'); process.exit(1); }
const localLine = lines[localDefIdx].trim();
// Remove local def
lines.splice(localDefIdx, 1);
changes.push('Fix 2a: removed local closeExplainOverlay at line ' + (localDefIdx+1));

// Find openChat() and insert global def before it
const openChatIdx = findLine('function openChat()', 800);
if (openChatIdx === -1) { console.error('FAIL: openChat not found'); process.exit(1); }
lines.splice(openChatIdx, 0, 'function closeExplainOverlay(){var o=document.getElementById(\'explainOverlay\');if(o)o.style.display=\'none\';document.body.style.overflow=\'\';}');
changes.push('Fix 2b: inserted global closeExplainOverlay before openChat at line ' + (openChatIdx+1));

// ── Fix 3: Remove overflow resets from fetch success + catch ─────────────────
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('overlayContent.innerHTML = html') && lines[i].includes("document.body.style.overflow = ''")) {
    lines[i] = lines[i].replace("; document.body.style.overflow = ''", '');
    changes.push('Fix 3a: removed overflow reset from fetch success at line ' + (i+1));
  }
  if (lines[i].includes('oc.innerHTML = errHtml') && lines[i].includes("document.body.style.overflow = ''")) {
    lines[i] = lines[i].replace("; document.body.style.overflow = ''", '');
    changes.push('Fix 3b: removed overflow reset from catch at line ' + (i+1));
  }
}

// ── Fix 4+5: Move AbortController after cached check, remove extra brace ─────
// Find the cached check block and the fetch block
const cachedIdx = findLine('Use cached explanation', 800);
if (cachedIdx === -1) { console.error('FAIL: cached comment not found'); process.exit(1); }

// Find the AbortController line (should be just before cached check)
const acIdx = findLine('var _ac = new AbortController();', 800);
if (acIdx === -1) { console.error('FAIL: AbortController not found'); process.exit(1); }

// Find the setTimeout line after AbortController
const stIdx = findLine('setTimeout(function(){_ac.abort();', acIdx);

// Find the end of askHint: the }); of catch + the } of askHint
const catchEndIdx = findLine("});", cachedIdx + 10);
const askHintEndIdx = catchEndIdx + 1;

console.log('cachedIdx:', cachedIdx+1, 'acIdx:', acIdx+1, 'catchEnd:', catchEndIdx+1, 'askHintEnd:', askHintEndIdx+1);

// Check if AbortController is already after cached check
if (acIdx > cachedIdx) {
  changes.push('Fix 4: AbortController already after cached check');
} else {
  // Remove AbortController + setTimeout lines
  // They should be at acIdx and stIdx (stIdx > acIdx)
  // Remove from bottom up to preserve indices
  lines.splice(stIdx, 1); // remove setTimeout
  lines.splice(acIdx, 1); // remove AbortController
  // Now find the fetch('/chat' line and insert AbortController + setTimeout before it
  const fetchIdx = lines.findIndex((l, i) => i > cachedIdx - 2 && l.trim().startsWith("fetch('/chat',"));
  if (fetchIdx === -1) { console.error('FAIL: fetch line not found after removal'); process.exit(1); }
  lines.splice(fetchIdx, 0,
    '  setTimeout(function(){_ac.abort();}, 30000);',
    '  var _ac = new AbortController();'
  );
  changes.push('Fix 4: moved AbortController+setTimeout before fetch (after cached check)');
}

// Remove extra { brace in catch block
const catchBraceIdx = findLine(/^\s*\{\s*$/, cachedIdx + 20);
if (catchBraceIdx !== -1) {
  const prevLine = lines[catchBraceIdx - 1].trim();
  if (prevLine.includes('}).catch(function(e){') || prevLine === '') {
    // Check the line before that
    const prevPrev = lines[catchBraceIdx - 2] ? lines[catchBraceIdx - 2].trim() : '';
    if (prevPrev.includes('}).catch(function(e){')) {
      lines.splice(catchBraceIdx, 1);
      changes.push('Fix 5: removed extra { brace in catch at line ' + (catchBraceIdx+1));
    }
  }
}

// ── Fix 6: Add closeExplainOverlay() to showHome and renderTestView ───────────
const showHomeIdx = findLine('function showHome() {');
if (showHomeIdx === -1) { console.error('FAIL: showHome not found'); process.exit(1); }
if (!lines[showHomeIdx + 1].includes('closeExplainOverlay')) {
  lines.splice(showHomeIdx + 1, 0, '  closeExplainOverlay();');
  changes.push('Fix 6a: added closeExplainOverlay to showHome');
} else {
  changes.push('Fix 6a: showHome already has closeExplainOverlay');
}

const renderTestViewIdx = findLine('function renderTestView() {');
if (renderTestViewIdx === -1) { console.error('FAIL: renderTestView not found'); process.exit(1); }
if (!lines[renderTestViewIdx + 1].includes('closeExplainOverlay')) {
  lines.splice(renderTestViewIdx + 1, 0, '  closeExplainOverlay();');
  changes.push('Fix 6b: added closeExplainOverlay to renderTestView');
} else {
  changes.push('Fix 6b: renderTestView already has closeExplainOverlay');
}

// ── Fix 7: html.themed body background ───────────────────────────────────────
const themedBodyIdx = findLine('html.themed body { background:transparent');
if (themedBodyIdx === -1) { console.error('FAIL: themed body not found'); process.exit(1); }
lines[themedBodyIdx] = lines[themedBodyIdx].replace('background:transparent', 'background:var(--bg)');
changes.push('Fix 7: themed body background set to var(--bg)');

// ── Write and verify ──────────────────────────────────────────────────────────
const result = lines.join(nl);
fs.writeFileSync('public/index.html', result);
console.log('\nChanges applied:');
changes.forEach(c => console.log(' -', c));
console.log('\nNew line count:', lines.length);

// Syntax check
const scriptStart = lines.findIndex((l, i) => l.trim() === '<script>' && i > 290);
const scriptEnd = lines.findIndex((l, i) => l.trim() === '</script>' && i > scriptStart);
const script = lines.slice(scriptStart + 1, scriptEnd).join('\n');
fs.writeFileSync('_temp_script.js', script);
try {
  execSync('node --check _temp_script.js', { stdio: 'pipe' });
  console.log('\nSYNTAX OK ✓');
} catch(e) {
  console.error('\nSYNTAX ERROR:', e.stderr.toString().split('\n').slice(0,4).join('\n'));
  process.exit(1);
}

// Spot checks
console.log('\nSpot checks:');
const final = fs.readFileSync('public/index.html', 'utf8').split(nl);
const checks = [
  ['closeExplainOverlay is global', final.some((l,i) => l.startsWith('function closeExplainOverlay') && i > 900)],
  ['closeExplainOverlay NOT local in askHint', !final.some((l,i) => l.trim().startsWith('function closeExplainOverlay') && i > 900 && i < final.findIndex(x => x.startsWith('function closeExplainOverlay')))],
  ['w.document.open guarded', final.some(l => l.includes('if (!isMobile && w)'))],
  ['showHome has closeExplainOverlay', final[final.findIndex(l => l.includes('function showHome()'))+1].includes('closeExplainOverlay')],
  ['renderTestView has closeExplainOverlay', final[final.findIndex(l => l.includes('function renderTestView()'))+1].includes('closeExplainOverlay')],
  ['themed body has var(--bg)', final.some(l => l.includes('html.themed body') && l.includes('var(--bg)'))],
  ['single AbortController', final.filter(l => l.includes('new AbortController()')).length === 1],
];
checks.forEach(([name, ok]) => console.log(ok ? '  OK' : '  FAIL', name));
