const fs = require('fs');
let html = fs.readFileSync('public/index.html', 'utf8');

// Fix renderGraph to handle the case where container exists but q.graph is null
// (for RW questions without graphs, the container div won't exist since we only inject it when q.graph is truthy)
// Also fix: for Math questions, container starts display:none — need to show it
const OLD = `function renderGraph(q) {\r\n  var container = document.getElementById('graphContainer');\r\n  if (!container) return;\r\n  if (!q.graph) { container.style.display = 'none'; return; }\r\n  container.style.display = 'block';`;

const NEW = `function renderGraph(q) {\r\n  var container = document.getElementById('graphContainer');\r\n  if (!container) return;\r\n  if (!q.graph) { container.style.display = 'none'; return; }\r\n  container.style.display = 'block';\r\n  container.style.marginBottom = '12px';`;

if (html.includes(OLD)) {
  html = html.replace(OLD, NEW);
  fs.writeFileSync('public/index.html', html);
  console.log('✓ renderGraph updated');
} else {
  console.log('✗ Pattern not found');
}
