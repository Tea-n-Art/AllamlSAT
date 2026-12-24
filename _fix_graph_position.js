const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');

// Fix: for RW questions with graphs, render graph in passage pane (not question pane)
// Current: graph renders in question-pane via #graphContainer
// Fix: inject graph into passage-pane for RW, keep in question-pane for Math

const OLD = `  if (passageContent) {
    html += '<div class=\"passage-pane\"><div style=\"font-size:11px;color:var(--muted);margin-bottom:8px;font-weight:600\">PASSAGE</div>' + passageContent.replace(/\\n/g,'<br>') + '</div>';
  }
  html += '<div class=\"question-pane\">' +
    '<div id=\"graphContainer\" style=\"display:none\"></div>' +`;

const NEW = `  if (passageContent) {
    // For RW questions with graphs, show graph in passage pane
    var passageGraph = (q.graph && q.passage) ? '<div id=\"graphContainer\" style=\"margin-bottom:12px\"></div>' : '';
    html += '<div class=\"passage-pane\"><div style=\"font-size:11px;color:var(--muted);margin-bottom:8px;font-weight:600\">PASSAGE</div>' + passageGraph + passageContent.replace(/\\n/g,'<br>') + '</div>';
  }
  html += '<div class=\"question-pane\">' +
    // For Math questions (no passage) or questions without passage, graph goes here
    ((!q.passage && q.graph) ? '<div id=\"graphContainer\" style=\"display:none\"></div>' : (q.passage ? '' : '<div id=\"graphContainer\" style=\"display:none\"></div>')) +`;

if (html.includes(OLD)) {
  html = html.replace(OLD, NEW);
  fs.writeFileSync('public/index.html', html);
  console.log('✓ Graph now renders in passage pane for RW questions');
} else {
  console.log('✗ Pattern not found');
}
