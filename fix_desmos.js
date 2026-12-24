const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// Find and replace the entire desmos rendering block in renderGraph
const startIdx = h.indexOf("  if (g.type === 'desmos') {");
const endIdx = h.indexOf('\n  if (g.type === \'chartjs\')', startIdx);
if (startIdx === -1 || endIdx === -1) { console.log('markers not found', startIdx, endIdx); process.exit(1); }

const newDesmosBlock = `  if (g.type === 'desmos') {
    var wrap = document.createElement('div');
    wrap.className = 'graph-container';
    var label = document.createElement('div');
    label.style.cssText = 'font-size:11px;color:#64748b;margin-bottom:8px;font-weight:600';
    label.textContent = 'GRAPH';
    wrap.appendChild(label);
    // Render equations as static SVG — no API key, no external dependency
    var svgEl = document.createElement('div');
    svgEl.innerHTML = renderDesmosAsSVG(g);
    wrap.appendChild(svgEl);
    container.appendChild(wrap);
    return;
  }
`;

h = h.slice(0, startIdx) + newDesmosBlock + h.slice(endIdx);

// Add the SVG renderer function before renderGraph
const svgRenderer = `
function renderDesmosAsSVG(g) {
  var exprs = g.expressions || [];
  var xMin = g.xMin !== undefined ? g.xMin : -10;
  var xMax = g.xMax !== undefined ? g.xMax : 10;
  var yMin = g.yMin !== undefined ? g.yMin : -10;
  var yMax = g.yMax !== undefined ? g.yMax : 10;
  var W = 480, H = 280;
  var pad = { l: 45, r: 15, t: 20, b: 35 };
  var xS = (W - pad.l - pad.r) / (xMax - xMin);
  var yS = (H - pad.t - pad.b) / (yMax - yMin);
  function toX(x) { return pad.l + (x - xMin) * xS; }
  function toY(y) { return H - pad.b - (y - yMin) * yS; }
  var colors = ['#ef4444','#3b82f6','#22c55e','#f59e0b'];
  var grid = '', axes = '', labels = '', curves = '';
  // Grid lines
  for (var xi = Math.ceil(xMin); xi <= xMax; xi++) {
    grid += '<line x1="' + toX(xi).toFixed(1) + '" y1="' + pad.t + '" x2="' + toX(xi).toFixed(1) + '" y2="' + (H-pad.b) + '" stroke="#2a2d3a" stroke-width="1"/>';
    if (xi !== 0) labels += '<text x="' + toX(xi).toFixed(1) + '" y="' + (toY(0)+14).toFixed(1) + '" text-anchor="middle" font-size="10" fill="#64748b">' + xi + '</text>';
  }
  for (var yi = Math.ceil(yMin); yi <= yMax; yi++) {
    grid += '<line x1="' + pad.l + '" y1="' + toY(yi).toFixed(1) + '" x2="' + (W-pad.r) + '" y2="' + toY(yi).toFixed(1) + '" stroke="#2a2d3a" stroke-width="1"/>';
    if (yi !== 0) labels += '<text x="' + (toX(0)-6).toFixed(1) + '" y="' + (toY(yi)+4).toFixed(1) + '" text-anchor="end" font-size="10" fill="#64748b">' + yi + '</text>';
  }
  // Axes
  if (yMin <= 0 && yMax >= 0) axes += '<line x1="' + pad.l + '" y1="' + toY(0).toFixed(1) + '" x2="' + (W-pad.r) + '" y2="' + toY(0).toFixed(1) + '" stroke="#94a3b8" stroke-width="1.5"/>';
  if (xMin <= 0 && xMax >= 0) axes += '<line x1="' + toX(0).toFixed(1) + '" y1="' + pad.t + '" x2="' + toX(0).toFixed(1) + '" y2="' + (H-pad.b) + '" stroke="#94a3b8" stroke-width="1.5"/>';
  // Plot each expression
  exprs.forEach(function(expr, ei) {
    var jsExpr = expr
      .replace(/\\^\\{([^}]+)\\}/g, '**($1)')
      .replace(/\\^(\\d)/g, '**$1')
      .replace(/(\\d)x/g, '$1*x')
      .replace(/(\\d)\\(/g, '$1*(')
      .replace(/y\\s*=\\s*/, '');
    var pts = [], prevOk = false;
    var steps = 400;
    for (var i = 0; i <= steps; i++) {
      var x = xMin + (xMax - xMin) * i / steps;
      try {
        var y = eval(jsExpr.replace(/x/g, '(' + x + ')'));
        if (isFinite(y) && y >= yMin - 1 && y <= yMax + 1) {
          pts.push(toX(x).toFixed(1) + ',' + toY(y).toFixed(1));
          prevOk = true;
        } else {
          if (prevOk && pts.length > 1) {
            curves += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + colors[ei % colors.length] + '" stroke-width="2.5" stroke-linecap="round"/>';
          }
          pts = []; prevOk = false;
        }
      } catch(e) { pts = []; prevOk = false; }
    }
    if (pts.length > 1) curves += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + colors[ei % colors.length] + '" stroke-width="2.5" stroke-linecap="round"/>';
    curves += '<text x="' + (W - pad.r - 5) + '" y="' + (pad.t + 14 + ei * 16) + '" text-anchor="end" font-size="11" fill="' + colors[ei % colors.length] + '" font-weight="bold">' + expr.replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</text>';
  });
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" style="display:block;background:#1a1d27;border-radius:6px">' + grid + axes + labels + curves + '</svg>';
}

`;

h = h.replace('var _chartInstance = null;', svgRenderer + 'var _chartInstance = null;');

fs.writeFileSync('public/index.html', h);

const { execSync } = require('child_process');
const lines = h.split('\n');
const scriptStarts = [];
lines.forEach((l,i) => { if(l.trim()==='<script>') scriptStarts.push(i); });
const scriptStart = scriptStarts[scriptStarts.length-1];
const scriptEnd = lines.findIndex((l,i) => i > scriptStart && l.trim()==='</script>');
fs.writeFileSync('_check.js', lines.slice(scriptStart+1, scriptEnd).join('\n'));
try { execSync('node --check _check.js', {stdio:'pipe'}); console.log('syntax ok'); }
catch(e) { console.log('SYNTAX ERROR:', e.stderr.toString().slice(0,300)); }
console.log('done');
