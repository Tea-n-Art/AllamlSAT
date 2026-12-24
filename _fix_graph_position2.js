const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');

// Move graphContainer into passage pane for RW questions (those with q.passage)
// Before: graph always in question-pane (right side) — invisible for RW
// After: graph in passage-pane (left side) when passage exists, question-pane otherwise

const OLD = `  if (passageContent) {\r\n    html += '<div class=\"passage-pane\"><div style=\"font-size:11px;color:var(--muted);margin-bottom:8px;font-weight:600\">PASSAGE</div>' + passageContent.replace(/\\n/g,'<br>') + '</div>';\r\n  }\r\n  html += '<div class=\"question-pane\">' +\r\n    '<div id=\"graphContainer\" style=\"display:none\"></div>' +`;

const NEW = `  if (passageContent) {\r\n    // Graph goes in passage pane for RW questions so students can see it alongside the passage\r\n    var passageGraphHtml = q.graph ? '<div id=\"graphContainer\"></div>' : '';\r\n    html += '<div class=\"passage-pane\"><div style=\"font-size:11px;color:var(--muted);margin-bottom:8px;font-weight:600\">PASSAGE</div>' + passageGraphHtml + passageContent.replace(/\\n/g,'<br>') + '</div>';\r\n  }\r\n  html += '<div class=\"question-pane\">' +\r\n    // For Math questions (no passage), graph stays in question pane\r\n    (!q.passage ? '<div id=\"graphContainer\" style=\"display:none\"></div>' : '') +`;

if (html.includes(OLD)) {
  html = html.replace(OLD, NEW);
  fs.writeFileSync('public/index.html', html);
  console.log('✓ Graph now renders in passage pane for RW, question pane for Math');
} else {
  console.log('✗ Pattern not found — check CRLF');
  // Debug: show what we're looking for vs what's there
  const idx = html.indexOf('if (passageContent)');
  console.log('Found at:', idx);
  console.log('Actual:', JSON.stringify(html.slice(idx, idx + 200)));
}
