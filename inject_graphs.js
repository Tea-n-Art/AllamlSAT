const fs = require('fs');
let h = fs.readFileSync('public/index.html', 'utf8');

// 1. Add Chart.js CDN before </head>
if (!h.includes('chart.js')) {
  h = h.replace('<!-- JA-THEMES-CALENDAR:BEGIN -->', '<script src="https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js"></script>\n<!-- JA-THEMES-CALENDAR:BEGIN -->');
  console.log('Added Chart.js CDN');
}

// 2. Add graph CSS
const graphCss = `
/* ── Graph rendering ── */
.graph-container{background:#1a1d27;border:1px solid #2a2d3a;border-radius:10px;padding:16px;margin-bottom:12px;position:relative}
.graph-container canvas{max-width:100%;border-radius:6px}
.desmos-container{width:100%;height:280px;border-radius:8px;overflow:hidden;border:1px solid #2a2d3a}
`;
if (!h.includes('graph-container')) {
  h = h.replace('/* JA-THEMES-CSS:BEGIN */', graphCss + '\n/* JA-THEMES-CSS:BEGIN */');
  console.log('Added graph CSS');
}

// 3. Add renderGraph function before renderQuestion
const renderGraphFn = `
var _chartInstance = null;

function renderGraph(q) {
  var container = document.getElementById('graphContainer');
  if (!container) return;
  if (!q.graph) { container.style.display = 'none'; return; }
  container.style.display = 'block';
  container.innerHTML = '';

  var g = q.graph;

  if (g.type === 'desmos') {
    // Use Desmos API if loaded, else fallback to equation display
    var iframe = document.createElement('iframe');
    var exprs = (g.expressions || []).map(function(e){ return encodeURIComponent(e); }).join('&');
    iframe.src = 'https://www.desmos.com/calculator?expressions=false&keypad=false&zoomButtons=true#' + exprs;
    iframe.className = 'desmos-container';
    iframe.title = 'Graph';
    // Desmos embed via iframe doesn't support pre-loaded expressions easily
    // Use a static Desmos calculator embed instead
    var wrap = document.createElement('div');
    wrap.className = 'graph-container';
    var label = document.createElement('div');
    label.style.cssText = 'font-size:11px;color:#64748b;margin-bottom:8px;font-weight:600';
    label.textContent = 'GRAPH';
    wrap.appendChild(label);
    // Build Desmos calculator div
    var calcDiv = document.createElement('div');
    calcDiv.id = 'desmosCalc';
    calcDiv.style.cssText = 'width:100%;height:280px;border-radius:8px;overflow:hidden';
    wrap.appendChild(calcDiv);
    container.appendChild(wrap);
    // Load Desmos API script if not loaded
    if (window.Desmos) {
      initDesmos(g);
    } else {
      var s = document.createElement('script');
      s.src = 'https://www.desmos.com/api/v1.9/calculator.js?apiKey=dcb31709b452b1cf9dc26972add0faa6';
      s.onload = function(){ initDesmos(g); };
      document.head.appendChild(s);
    }
    return;
  }

  if (g.type === 'chartjs') {
    var wrap = document.createElement('div');
    wrap.className = 'graph-container';
    var label = document.createElement('div');
    label.style.cssText = 'font-size:11px;color:#64748b;margin-bottom:8px;font-weight:600';
    label.textContent = g.title || 'GRAPH';
    wrap.appendChild(label);

    if (g.chartType === 'dotplot') {
      renderDotPlot(wrap, g);
    } else {
      if (_chartInstance) { _chartInstance.destroy(); _chartInstance = null; }
      var canvas = document.createElement('canvas');
      canvas.height = 220;
      wrap.appendChild(canvas);
      container.appendChild(wrap);
      var datasets = (g.datasets || []).map(function(ds) {
        return Object.assign({ borderWidth: 2, pointRadius: ds.pointRadius !== undefined ? ds.pointRadius : 4 }, ds);
      });
      _chartInstance = new Chart(canvas, {
        type: g.chartType === 'scatter' ? 'scatter' : (g.chartType === 'line' ? 'line' : 'bar'),
        data: { labels: g.labels || [], datasets: datasets },
        options: {
          responsive: true, maintainAspectRatio: true,
          plugins: { legend: { labels: { color: '#e2e8f0', font: { size: 12 } } } },
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { color: '#2a2d3a' }, title: { display: !!g.xLabel, text: g.xLabel || '', color: '#94a3b8' } },
            y: { ticks: { color: '#94a3b8' }, grid: { color: '#2a2d3a' }, title: { display: !!g.yLabel, text: g.yLabel || '', color: '#94a3b8' } }
          }
        }
      });
    }
    if (g.chartType !== 'dotplot') container.appendChild(wrap);
    return;
  }
}

function initDesmos(g) {
  var el = document.getElementById('desmosCalc');
  if (!el || !window.Desmos) return;
  var calc = Desmos.GraphingCalculator(el, {
    expressionsCollapsed: true, keypad: false, settingsMenu: false,
    backgroundColor: '#1a1d27', textColor: '#e2e8f0', borderColor: '#2a2d3a'
  });
  (g.expressions || []).forEach(function(expr) { calc.setExpression({ latex: expr }); });
  if (g.xMin !== undefined) calc.setMathBounds({ left: g.xMin, right: g.xMax, bottom: g.yMin, top: g.yMax });
}

function renderDotPlot(container, g) {
  var allVals = [];
  (g.datasets || []).forEach(function(ds){ allVals = allVals.concat(ds.data); });
  var min = Math.min.apply(null, allVals), max = Math.max.apply(null, allVals);
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 ' + (-(g.datasets.length * 40 + 20)) + ' ' + ((max-min+2)*32) + ' ' + (g.datasets.length * 40 + 60) + '" style="overflow:visible">';
  var colors = ['#4f8ef7','#f59e0b','#22c55e','#ef4444'];
  g.datasets.forEach(function(ds, di) {
    var counts = {};
    ds.data.forEach(function(v){ counts[v] = (counts[v]||0)+1; });
    var y0 = di * 40;
    // label
    svg += '<text x="' + ((min-0.5)*32) + '" y="' + (y0-8) + '" fill="#94a3b8" font-size="11" text-anchor="end">' + ds.label + '</text>';
    Object.keys(counts).forEach(function(v) {
      for (var i = 0; i < counts[v]; i++) {
        var cx = (parseFloat(v) - min + 1) * 32;
        var cy = y0 - i * 14 - 6;
        svg += '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="' + (ds.color || colors[di]) + '" opacity="0.85"/>';
      }
    });
    // axis line
    svg += '<line x1="' + (0.5*32) + '" y1="' + (y0+4) + '" x2="' + ((max-min+1.5)*32) + '" y2="' + (y0+4) + '" stroke="#2a2d3a" stroke-width="1"/>';
    // tick labels
    for (var v = min; v <= max; v++) {
      svg += '<text x="' + ((v-min+1)*32) + '" y="' + (y0+18) + '" fill="#94a3b8" font-size="10" text-anchor="middle">' + v + '</text>';
    }
  });
  if (g.xLabel) svg += '<text x="' + ((max-min+1)*16) + '" y="' + (g.datasets.length*40+36) + '" fill="#94a3b8" font-size="11" text-anchor="middle">' + g.xLabel + '</text>';
  svg += '</svg>';
  var wrap2 = document.createElement('div');
  wrap2.style.cssText = 'overflow-x:auto;padding:8px 0';
  wrap2.innerHTML = svg;
  container.appendChild(wrap2);
  container.parentElement && container.parentElement.appendChild ? null : null;
  document.getElementById('graphContainer').appendChild(container);
}

`;

if (!h.includes('renderGraph')) {
  h = h.replace('function renderQuestion() {', renderGraphFn + 'function renderQuestion() {');
  console.log('Added renderGraph function');
}

// 4. Add graphContainer div and call renderGraph in renderQuestion
// Insert graphContainer into the question-pane HTML
h = h.replace(
  "'<div class=\"question-pane\">' +",
  "'<div class=\"question-pane\">' +\n    '<div id=\"graphContainer\" style=\"display:none\"></div>' +"
);

// Call renderGraph after setting innerHTML
h = h.replace(
  "if (container) container.innerHTML = html;",
  "if (container) { container.innerHTML = html; renderGraph(q); }"
);

fs.writeFileSync('public/index.html', h);

// Verify syntax
const s = h.match(/<script>([\s\S]*?)<\/script>/g).pop().slice(8,-9);
try { new Function(s); console.log('syntax ok'); } catch(e) { console.log('SYNTAX ERROR:', e.message); }
console.log('Done');
