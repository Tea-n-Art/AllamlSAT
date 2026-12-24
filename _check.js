'use strict';
// ── State ──────────────────────────────────────────────────────────────────
var SID = sessionStorage.getItem('sat_sid') || (function(){var id=Math.random().toString(36).slice(2);sessionStorage.setItem('sat_sid',id);return id;})();
var currentTest = null;
var currentSection = null;
var currentQuestions = [];
var currentQ = 0;
var answers = {};      // qId -> letter
var flagged = new Set();
var timerInterval = null;
var timeLeft = 0;
var reviewMode = false;
var explainMode = false; // show answer indicators after clicking Explain
var chatOpen = false;
var lastChatContext = {}; // persists context across follow-up messages

// ── Home ───────────────────────────────────────────────────────────────────
function showHome() {
  stopTimer();
  reviewMode = false;
  document.getElementById('mainContent').innerHTML = '';
  renderHome();
}

function renderHome() {
  var mc = document.getElementById('mainContent');
  mc.innerHTML = '<div id="homeView">' +
    '<div class="hero">' +
    '<h1>&#128218; Digital SAT Practice</h1>' +
    '<p>Full-length practice tests from official College Board Bluebook materials. Adaptive scoring, timed modules, and an AI tutor to explain every question.</p>' +
    '<div class="stats-row">' +
    '<div class="stat-chip"><strong>11</strong>Full Tests</div>' +
    '<div class="stat-chip"><strong>1,000+</strong>Questions</div>' +
    '<div class="stat-chip"><strong>AI</strong>Tutor</div>' +
    '<div class="stat-chip"><strong>Free</strong>Always</div>' +
    '</div>' +
    '</div>' +
    '<div class="card"><h2>&#128196; Select a Practice Test</h2>' +
    '<div id="testGrid" class="test-grid"><div style="color:var(--muted);font-size:13px">Loading tests...</div></div>' +
    '</div>' +
    '<div class="card"><h2><img src="/llama-icon.png" alt="AI" style="width:20px;height:20px;border-radius:50%;vertical-align:middle"> About the AI Tutor</h2>' +
    '<p style="font-size:13px;color:var(--muted);line-height:1.6">The built-in AI tutor can explain SAT strategies, walk through question types, and answer your questions about the test. Click the <img src="/llama-icon.png" alt="AI" style="width:20px;height:20px;border-radius:50%;vertical-align:middle"> button in the bottom-right corner to open it. During a test, click <strong>Explain</strong> on any question for a step-by-step walkthrough.</p>' +
    '</div>' +
    '<div class="card" style="border-color:rgba(245,158,11,.3);background:rgba(245,158,11,.04)">' +
    '<h2 style="color:var(--yellow)">&#9888;&#65039; Edition Notice</h2>' +
    '<p style="font-size:13px;line-height:1.6">These practice tests are sourced directly from the official <strong>College Board Bluebook</strong> app. The specific editions used are:</p>' +
    '<ul style="font-size:12px;color:var(--muted);margin-top:8px;padding-left:18px;line-height:2">' +
    '<li>Practice Test 1 &mdash; updated <strong>Aug 7, 2024</strong></li>' +
    '<li>Practice Test 2 &mdash; updated <strong>Aug 8, 2024</strong></li>' +
    '<li>Practice Test 3 &mdash; updated <strong>Aug 8, 2024</strong></li>' +
    '<li>Practice Test 4 &mdash; updated <strong>Aug 19, 2024</strong></li>' +
    '<li>Practice Test 5 &mdash; updated <strong>Aug 23, 2024</strong></li>' +
    '<li>Practice Test 6 &mdash; updated <strong>Aug 25, 2024</strong></li>' +
    '<li>Practice Test 7 &mdash; updated <strong>Feb 3, 2025</strong></li>' +
    '<li>Practice Test 8 &mdash; updated <strong>Feb 4, 2025</strong></li>' +
    '<li>Practice Test 9 &mdash; updated <strong>Feb 6, 2025</strong></li>' +
    '<li>Practice Test 10 &mdash; updated <strong>Feb 6, 2025</strong></li>' +
    '<li>Practice Test 11 &mdash; updated <strong>Feb 4, 2026</strong></li>' +
    '</ul>' +
    '<p style="font-size:12px;color:var(--muted);margin-top:10px">College Board updates these tests periodically. Always verify you are studying the latest version at <a href="https://bluebook.collegeboard.org" target="_blank">bluebook.collegeboard.org</a>.</p>' +
    '</div>' +
    '<div class="donate-card">' +
    '<h3>&#128218; Free SAT Prep &mdash; Powered by AI</h3>' +
    '<p>This platform is completely free. If it helps you prepare for the SAT, consider a small donation to keep it running and improve it with more tests, better explanations, and new features.</p>' +
    '<a class="donate-btn" href="https://buy.stripe.com/7sYbJ1esngWq1BX37G3Je00" target="_blank">&#9829; Support This Project</a>' +
    '<p style="font-size:11px;color:var(--muted);margin-top:10px">Powered by <a href="https://allaml.ai" target="_blank">allaml.ai</a></p>' +
    '</div>' +
    '</div>';
  loadTests();
}

function loadTests() {
  fetch('/tests').then(function(r){return r.json();}).then(function(data){
    var grid = document.getElementById('testGrid');
    if (!grid) return;
    var html = '';
    data.tests.forEach(function(t) {
      var isSim = t.simulation === true;
      var cardStyle = isSim ? 'background:linear-gradient(135deg,rgba(79,142,247,.12),rgba(245,158,11,.08));border-color:rgba(79,142,247,.4);' : '';
      html += '<div class="test-card" style="' + cardStyle + '">' +
        '<h3>&#128218; ' + t.label + '</h3>';
      if (isSim) {
        html += '<p style="font-size:11px;color:var(--accent);font-weight:600;margin-bottom:4px">&#9889; New random questions every session</p>';
        html += '<p style="font-size:11px;color:var(--muted);margin-bottom:8px">' + (t.description || '') + '</p>';
      } else {
        html += '<p style="color:var(--muted);font-size:11px;margin-bottom:8px">' + t.totalQ + ' questions</p>';
      }
      html += '<div class="section-btns">';
      t.modules.forEach(function(m) {
        var icon = m === 'Math' ? '&#128290;' : '&#128214;';
        var label = t.moduleLabels ? t.moduleLabels[m] : m;
        html += '<button class="section-btn" onclick="startTest(\'' + t.testId + '\',\'' + m + '\')">'
          + icon + ' ' + label + '</button>';
      });
      html += '</div></div>';
    });
    // PDF-only tests (not yet parsed)
    (data.pdfTests || []).forEach(function(t) {
      html += '<div class="test-card" style="opacity:.6">' +
        '<h3>&#128196; ' + t.label.replace(/Digital SAT /i,'').slice(0,30) + '</h3>' +
        '<p style="color:var(--muted)">Parsing...</p>' +
        '</div>';
    });
    if (!html) html = '<p style="color:var(--muted);font-size:13px">No tests found. Place Bluebook PDF files in C:\\AllamlSAT\\ and restart the server.</p>';
    grid.innerHTML = html;
  }).catch(function(){
    var grid = document.getElementById('testGrid');
    if (grid) grid.innerHTML = '<p style="color:var(--red);font-size:13px">Could not load tests. Is the server running?</p>';
  });
}

// ── Test ───────────────────────────────────────────────────────────────────
function startTest(testId, section) {
  currentTest = testId;
  currentSection = section;
  currentQ = 0;
  answers = {};
  flagged = new Set();
  reviewMode = false;
  explainMode = false;
  lastChatContext = {};
  // Simulation uses a different endpoint that randomizes questions each time
  var url = testId === 'simulation'
    ? '/questions/simulation?section=' + encodeURIComponent(section)
    : '/questions?testId=' + testId + '&section=' + encodeURIComponent(section);
  fetch(url)
    .then(function(r){return r.json();})
    .then(function(data){
      if (data.error) { alert(data.error); return; }
      currentQuestions = data.questions;
      timeLeft = data.timeSeconds;
      renderTestView();
      startTimer();
    }).catch(function(e){ alert('Failed to load questions: ' + e.message); });
}

function renderTestView() {
  var mc = document.getElementById('mainContent');
  var sectionLabel = currentSection === 'RW' ? 'Reading & Writing' : 'Math';
  mc.innerHTML =
    '<div class="test-header">' +
    '<div>' +
    '<div class="test-title">&#128218; Practice Test ' + currentTest.replace('bbpt','') + ' &mdash; ' + sectionLabel + '</div>' +
    '<div class="progress-bar"><div class="progress-fill" id="progressFill" style="width:0%"></div></div>' +
    '</div>' +
    '<div style="display:flex;align-items:center;gap:16px">' +
    '<div class="timer" id="timerDisplay">--:--</div>' +
    '<button class="action-btn secondary" onclick="showQMap()">&#9783; Map</button>' +
    '</div>' +
    '</div>' +
    '<div id="questionContainer"></div>' +
    '<div id="qMapContainer" style="display:none" class="card"><h2>&#9783; Question Map</h2><div class="q-map" id="qMapDots"></div>' +
    '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap">' +
    '<button class="action-btn secondary" onclick="hideQMap()">Close</button>' +
    '<button class="btn-primary" style="width:auto;padding:10px 24px" onclick="finishTest()">Submit Test</button>' +
    '</div></div>';
  renderQuestion();
}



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
      .replace(/\^\{([^}]+)\}/g, '**($1)')
      .replace(/\^(\d)/g, '**$1')
      .replace(/(\d)x/g, '$1*x')
      .replace(/(\d)\(/g, '$1*(')
      .replace(/y\s*=\s*/, '');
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
      .replace(/\^\{([^}]+)\}/g, '**($1)')
      .replace(/\^(\d)/g, '**$1')
      .replace(/(\d)x/g, '$1*x')
      .replace(/(\d)\(/g, '$1*(')
      .replace(/y\s*=\s*/, '');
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

var _chartInstance = null;

function renderGraph(q) {
  var container = document.getElementById('graphContainer');
  if (!container) return;
  if (!q.graph) { container.style.display = 'none'; return; }
  container.style.display = 'block';
  container.innerHTML = '';

  var g = q.graph;

  if (g.type === 'desmos') {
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

function renderQuestion() {
  if (!currentQuestions.length) return;
  var q = currentQuestions[currentQ];
  var total = currentQuestions.length;
  var pct = Math.round((currentQ / total) * 100);
  var pf = document.getElementById('progressFill');
  if (pf) pf.style.width = pct + '%';

  var isFlagged = flagged.has(q.id);
  var chosen = answers[q.id] || null;

  var choicesHtml = '';
  var letters = Object.keys(q.choices || {}).sort();
  letters.forEach(function(letter) {
    var cls = 'choice';
    var indicator = '';
    if (reviewMode || explainMode) {
      if (q.answer && letter === q.answer) {
        cls += ' correct';
        indicator = ' <span style="color:var(--green);font-weight:700">&#10003;</span>';
      } else if (letter === chosen && q.answer && chosen !== q.answer) {
        cls += ' incorrect';
        indicator = ' <span style="color:var(--red);font-weight:700">&#10007;</span>';
      } else if (letter === chosen && !q.answer) {
        // No answer key — just highlight what student chose
        cls += ' selected';
      }
    } else if (letter === chosen) {
      cls += ' selected';
    }
    var choiceText = (q.choices[letter] || '').replace(/[|\[\]]/g, '').replace(/\s+/g, ' ').trim();
    choicesHtml += '<button class="' + cls + '" onclick="selectChoice(\'' + q.id + '\',\'' + letter + '\')">' +
      '<span class="choice-letter">' + letter + '</span>' +
      '<span>' + choiceText + indicator + '</span>' +
      '</button>';
  });

  var html = '<div class="question-area">';
  // Show passage pane if question has a passage field
  var passageContent = q.passage || (q.text && q.text.length > 300 ? q.text : '');
  var questionText = q.passage ? q.text : (q.text.length > 300 ? '' : q.text);
  if (!questionText && q.passage) questionText = q.text;
  if (passageContent) {
    html += '<div class="passage-pane"><div style="font-size:11px;color:var(--muted);margin-bottom:8px;font-weight:600">PASSAGE</div>' + passageContent.replace(/\n/g,'<br>') + '</div>';
  }
  html += '<div class="question-pane">' +
    '<div id="graphContainer" style="display:none"></div>' +
    '<div class="question-num">Question ' + (currentQ + 1) + ' of ' + total + '</div>' +
    '<div class="question-text">' + (questionText || q.text).replace(/\n/g,'<br>') + '</div>' +
    '<div class="choices">' + choicesHtml + '</div>';

  // Show answer key note if in explainMode and no answer available
  if (explainMode && !q.answer) {
    html += '<div style="font-size:11px;color:var(--muted);margin-top:4px;padding:6px 10px;background:rgba(245,158,11,.06);border:1px solid rgba(245,158,11,.2);border-radius:6px">&#9432; Answer key not available for this question &mdash; the AI tutor will identify the correct answer in its explanation.</div>';
  }

  if (reviewMode && q.answer) {
    html += '<div class="card" style="margin-top:0;background:rgba(34,197,94,.05);border-color:rgba(34,197,94,.3)">' +
      '<div style="font-size:12px;font-weight:700;color:var(--green);margin-bottom:6px">&#10003; Correct Answer: ' + q.answer + '</div>' +
      '<div style="font-size:13px;color:var(--muted)">' + (q.explanation || 'No explanation available for this question.') + '</div>' +
      '<button class="action-btn secondary" style="margin-top:10px;font-size:12px" onclick="askHint(\'' + q.id + '\')"><img src="/llama-icon.png" alt="AI" style="width:20px;height:20px;border-radius:50%;vertical-align:middle"> Ask AI Tutor</button>' +
      '</div>';
  }

  html += '<div class="nav-bar">' +
    '<div class="nav-left">' +
    '<button class="action-btn secondary" onclick="prevQ()" ' + (currentQ === 0 ? 'disabled' : '') + '>&larr; Prev</button>' +
    '<button class="flag-btn ' + (isFlagged ? 'flagged' : '') + '" onclick="toggleFlag(\'' + q.id + '\')">' +
    (isFlagged ? '&#9873; Flagged' : '&#9873; Flag') + '</button>' +
    '</div>' +
    '<button class="action-btn secondary" style="font-size:12px" onclick="askHint(\'' + q.id + '\')" title="Ask AI Tutor"><img src="/llama-icon.png" alt="AI" style="width:20px;height:20px;border-radius:50%;vertical-align:middle"> Explain</button>' +
    '<div class="nav-right">' +
    (currentQ < total - 1
      ? '<button class="action-btn primary" onclick="nextQ()">Next &rarr;</button>'
      : '<button class="btn-primary" style="width:auto;padding:10px 20px" onclick="finishTest()">Submit</button>') +
    '</div></div>' +
    '</div></div>';

  var container = document.getElementById('questionContainer');
  if (container) { container.innerHTML = html; renderGraph(q); }
}

function selectChoice(qId, letter) {
  if (reviewMode) return;
  answers[qId] = letter;
  renderQuestion();
}

function toggleFlag(qId) {
  if (flagged.has(qId)) flagged.delete(qId); else flagged.add(qId);
  renderQuestion();
}

function nextQ() { if (currentQ < currentQuestions.length - 1) { currentQ++; explainMode = false; renderQuestion(); } }
function prevQ() { if (currentQ > 0) { currentQ--; explainMode = false; renderQuestion(); } }

function showQMap() {
  var mc = document.getElementById('qMapContainer');
  if (!mc) return;
  mc.style.display = 'block';
  var dots = '';
  currentQuestions.forEach(function(q, i) {
    var cls = 'q-dot';
    if (i === currentQ) cls += ' current';
    else if (answers[q.id]) cls += ' answered';
    if (flagged.has(q.id)) cls += ' flagged';
    dots += '<div class="' + cls + '" onclick="jumpTo(' + i + ')">' + (i + 1) + '</div>';
  });
  document.getElementById('qMapDots').innerHTML = dots;
}

function hideQMap() {
  var mc = document.getElementById('qMapContainer');
  if (mc) mc.style.display = 'none';
}

function jumpTo(idx) {
  currentQ = idx;
  explainMode = false;
  hideQMap();
  renderQuestion();
}

// ── Timer ──────────────────────────────────────────────────────────────────
function startTimer() {
  stopTimer();
  timerInterval = setInterval(function() {
    timeLeft--;
    updateTimerDisplay();
    if (timeLeft <= 0) { stopTimer(); finishTest(); }
  }, 1000);
  updateTimerDisplay();
}

function stopTimer() {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
}

function updateTimerDisplay() {
  var el = document.getElementById('timerDisplay');
  if (!el) return;
  var m = Math.floor(timeLeft / 60);
  var s = timeLeft % 60;
  el.textContent = (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  if (timeLeft <= 300) el.classList.add('warning'); else el.classList.remove('warning');
}

// ── Finish / Review ────────────────────────────────────────────────────────
function finishTest() {
  stopTimer();
  reviewMode = true;
  var answered = Object.keys(answers).length;
  var total = currentQuestions.length;
  var omitted = total - answered;

  // Count correct/incorrect (only for questions with known answers)
  var correct = 0, incorrect = 0;
  currentQuestions.forEach(function(q) {
    if (!q.correct) return;
    var chosen = answers[q.id];
    if (!chosen) return;
    if (chosen === q.correct) correct++; else incorrect++;
  });

  // SAT scaled score estimate (200-800)
  // Approximates College Board raw-to-scaled conversion
  function estimateSATScore(c, t) {
    if (t === 0) return null;
    return Math.round((200 + (c / t) * 600) / 10) * 10;
  }

  var mc = document.getElementById('mainContent');
  var scoreHtml = '';
  var hasAnswers = correct > 0 || incorrect > 0;
  if (hasAnswers) {
    var satScore = estimateSATScore(correct, correct + incorrect);
    var pct = Math.round(correct / (correct + incorrect) * 100);
    var col = satScore >= 700 ? '#22c55e' : satScore >= 550 ? '#f59e0b' : '#ef4444';
    scoreHtml =
      '<div class="score-big" style="color:' + col + '">' + satScore + '</div>' +
      '<div class="score-label">Estimated SAT Section Score (200–800)</div>' +
      '<div style="display:flex;gap:24px;justify-content:center;margin-top:12px;font-size:14px">' +
        '<span style="color:var(--green)">✓ ' + correct + ' correct</span>' +
        '<span style="color:var(--red)">✗ ' + incorrect + ' incorrect</span>' +
        '<span style="color:var(--muted)">— ' + omitted + ' omitted</span>' +
      '</div>' +
      '<div style="font-size:12px;color:var(--muted);margin-top:6px">' + pct + '% accuracy · ' + correct + ' of ' + (correct+incorrect) + ' answered</div>';
  } else {
    scoreHtml = '<div class="score-big">' + answered + '</div><div class="score-label">questions answered of ' + total + ' (no answer key available)</div>';
  }

  var sectionLabel = currentSection === 'RW' ? 'Reading & Writing' : 'Math';
  var testLabel = currentTest === 'simulation' ? 'Simulation' : 'Practice Test ' + currentTest.replace('bbpt','');
  mc.innerHTML = '<div class="score-banner">' + scoreHtml +
    '<div style="font-size:13px;color:var(--muted);margin-top:12px">' + testLabel + ' — ' + sectionLabel + '</div>' +
    '<div style="font-size:11px;color:var(--muted);margin-top:6px;padding:6px 12px;background:rgba(79,142,247,.05);border-radius:6px;max-width:420px;margin-left:auto;margin-right:auto">' +
    'ⓘ Estimated score based on raw accuracy. Official SAT scores use equating and may differ.' +
    '</div>' +
    '<div style="display:flex;gap:12px;justify-content:center;margin-top:20px;flex-wrap:wrap">' +
    '<button class="btn-secondary" onclick="reviewAnswers()">&#128269; Review Answers</button>' +
    '<button class="btn-secondary" onclick="showHome()">&#127968; Back to Tests</button>' +
    '</div></div>';
}

function reviewAnswers() {
  currentQ = 0;
  renderTestView();
}

// ── Chat ───────────────────────────────────────────────────────────────────
function toggleChat() {
  chatOpen = !chatOpen;
  var panel = document.getElementById('chatPanel');
  var toggle = document.getElementById('chatToggle');
  if (chatOpen) {
    panel.classList.remove('hidden');
    toggle.style.display = 'none';
    if (!document.getElementById('chatMessages').children.length) {
      appendMsg('ai', 'Hi! I\'m your SAT AI Tutor. I can help with strategies, explain question types, and walk through solutions.\n\nTry asking:\n- "How do I approach Words in Context?"\n- "Explain the quadratic formula"\n- "What are the best strategies for Math?"');
    }
    // Scroll to bottom to show latest message
    setTimeout(function() {
      var msgs = document.getElementById('chatMessages');
      msgs.scrollTop = msgs.scrollHeight;
    }, 100);
    document.getElementById('chatInput').focus();
  } else {
    panel.classList.add('hidden');
    toggle.style.display = 'flex';
  }
}


function sendChat() {
  var input = document.getElementById('chatInput');
  var msg = input.value.trim();
  if (!msg) return;
  input.value = '';
  appendMsg('user', msg);

  var context = Object.assign({}, lastChatContext, { isExplainRequest: false });

  var thinkingId = 'thinking_' + Date.now();
  var msgs = document.getElementById('chatMessages');
  var thinking = document.createElement('div');
  thinking.className = 'msg ai';
  thinking.id = thinkingId;
  thinking.innerHTML = '<span style="color:var(--muted);font-size:13px">&#8230; thinking</span>';
  msgs.appendChild(thinking);
  msgs.scrollTop = msgs.scrollHeight;

  function removeThinking() {
    var el = document.getElementById(thinkingId);
    if (el) el.parentNode.removeChild(el);
  }

  fetch('/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: msg, context: context, sid: SID })
  }).then(function(r) {
    return r.text().then(function(t) {
      try { return JSON.parse(t); } catch(e) { return { reply: t || 'No response.' }; }
    });
  }).then(function(data) {
    removeThinking();
    var reply = data.reply || 'Sorry, I could not get a response. Please try again.';
    var html = renderMarkdown(reply);
    html += geminiLinkHtml(data.geminiUrl, data.geminiPrompt);
    var div = document.createElement('div');
    div.className = 'msg ai';
    div.innerHTML = html;
    document.getElementById('chatMessages').appendChild(div);
    setTimeout(function(){ var m=document.getElementById('chatMessages'); m.scrollTop=m.scrollHeight; }, 50);
  }).catch(function(e) {
    removeThinking();
    appendMsg('ai', 'Connection error. Please try again.');
  });
}



function appendMsg(role, text) {
  var msgs = document.getElementById('chatMessages');
  var div = document.createElement('div');
  div.className = 'msg ' + role;
  if (role === 'ai') {
    var html = renderMarkdown(text);
    var isLong = text.length > 300;
    if (isLong) {
      var id = ++_explainCount;
      _explanations[id] = html;
      var firstLine = text.split('\n')[0].replace(/[*#]/g,'').trim().slice(0,100);
      div.innerHTML =
        '<div style="font-size:13px;color:var(--muted);margin-bottom:8px">' +
        firstLine.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') + '...</div>' +
        '<a href="#" onclick="openExplanationPopup(' + id + ');return false;" style="' +
        'display:inline-flex;align-items:center;gap:6px;background:rgba(79,142,247,.1);' +
        'border:1px solid rgba(79,142,247,.3);color:var(--accent);border-radius:8px;' +
        'padding:8px 14px;font-size:13px;font-weight:700;text-decoration:none">' +
        '<img src="/llama-icon.png" style="width:16px;height:16px;border-radius:50%"> ' +
        'Open full solution &amp; explanation &rarr;</a>';
    } else {
      div.innerHTML = html;
    }
  } else {
    div.textContent = text;
  }
  msgs.appendChild(div);
  setTimeout(function() { msgs.scrollTop = msgs.scrollHeight; }, 50);
}
function askHint(qId) {
  var q = currentQuestions.find(function(x){return x.id === qId;});
  if (!q) return;
  var chosen = answers[q.id];

  // Reveal answer indicators on choices
  explainMode = true;
  renderQuestion();

  // Build the message
  var msg;
  if (chosen && q.answer && chosen !== q.answer) {
    msg = 'I chose ' + chosen + ' (' + (q.choices[chosen]||'') + ') but the correct answer is ' + q.answer + ' (' + (q.choices[q.answer]||'') + '). Please walk me through why ' + q.answer + ' is correct and explain why each wrong answer is incorrect.';
  } else if (chosen && q.answer && chosen === q.answer) {
    msg = 'I got this right (chose ' + chosen + '). Can you walk me through the full explanation so I understand why ' + chosen + ' is correct?';
  } else {
    msg = 'Please walk me through the solution to this question step by step, explaining the reasoning behind the correct answer.';
  }

  var context = {
    questionText: q.text, passage: q.passage || '', choices: q.choices || {},
    answer: q.answer || null, correct: q.answer || null, chosen: chosen || null,
    domain: q.domain, section: currentSection, testId: currentTest, questionNum: q.num,
    questionId: q.id, isExplainRequest: true,
    tableData: q.tableData || null,
    graph: q.graph || null
  };
  lastChatContext = context;

  // Open popup with a loading state
  var popupId = ++_explainCount;
  _explanations[popupId] = null; // will be filled when response arrives

  // On mobile, use in-page overlay instead of popup window
  function closeExplainOverlay(){var o=document.getElementById('explainOverlay');if(o)o.style.display='none';document.body.style.overflow='';}
  var isMobile = window.innerWidth <= 640;
  if (!isMobile && _explainWin && !_explainWin.closed) _explainWin.close();
  var w = isMobile ? null : window.open('about:blank', 'sat_explain',
    'width=740,height=640,scrollbars=yes,resizable=yes,toolbar=no,menubar=no,location=no,status=no');
  if (!isMobile) _explainWin = w;
  if (isMobile) {
    // Create full-screen overlay for mobile
    var overlay = document.getElementById('explainOverlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'explainOverlay';
      overlay.style.cssText = 'position:fixed;inset:0;background:#0f1117;z-index:500;overflow-y:auto;padding:16px';
      document.body.appendChild(overlay);
    }
    overlay.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;position:sticky;top:0;background:#0f1117;padding:8px 0;border-bottom:1px solid #2a2d3a">' +
      '<h2 style="font-size:15px;font-weight:700;color:#4f8ef7;display:flex;align-items:center;gap:8px"><img src="/llama-icon.png" style="width:20px;height:20px;border-radius:50%"> Solution & Explanation</h2>' +
      '<button onclick="closeExplainOverlay()" style="background:#2a2d3a;border:none;color:#e2e8f0;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer">&#10005; Close</button>' +
      '</div>' +
      '<div id="explainOverlayContent" style="font-size:14px;line-height:1.8;padding-bottom:40px"><div style="color:#64748b;display:flex;align-items:center;gap:10px"><div style="width:18px;height:18px;border:2px solid #2a2d3a;border-top-color:#4f8ef7;border-radius:50%;animation:spin .8s linear infinite;flex-shrink:0"></div>Getting explanation...</div></div>';
    overlay.style.display = 'block';
    document.body.style.overflow = 'hidden';
  }

  var CSS = 'body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#0f1117;color:#e2e8f0;padding:28px 32px;line-height:1.8;font-size:15px;max-width:680px;margin:0 auto}' +
    'h1{font-size:17px;font-weight:700;color:#4f8ef7;margin-bottom:20px;padding-bottom:12px;border-bottom:1px solid #2a2d3a;display:flex;align-items:center;gap:8px}' +
    'strong{color:#f1f5f9}em{color:#94a3b8}' +
    'hr{border:none;border-top:1px solid #2a2d3a;margin:20px 0}' +
    'table{border-collapse:collapse;width:100%;margin:16px 0;font-size:13px}' +
    'th,td{border:1px solid #2a2d3a;padding:8px 12px;text-align:left}' +
    'th{background:#1a1d27;font-weight:600;color:#94a3b8}' +
    '.close-btn{position:fixed;top:14px;right:14px;background:#4f8ef7;color:#fff;border:none;border-radius:8px;padding:7px 16px;font-size:13px;font-weight:700;cursor:pointer;z-index:100}' +
    '.close-btn:hover{opacity:.9}' +
    '.loading{color:#64748b;font-size:14px;margin-top:20px;display:flex;align-items:center;gap:10px}' +
    '.spinner{width:18px;height:18px;border:2px solid #2a2d3a;border-top-color:#4f8ef7;border-radius:50%;animation:spin .8s linear infinite;flex-shrink:0}' +
    '@keyframes spin{to{transform:rotate(360deg)}}' +
    '#content{padding-bottom:40px}';

  w.document.open();
  w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Solution & Explanation</title><style>' + CSS + '</style></head>' +
    '<body><button class="close-btn" onclick="window.close()">&#10005; Close</button>' +
    '<h1>&#128218; Solution &amp; Explanation</h1>' +
    '<div id="content"><div class="loading"><div class="spinner"></div>Getting explanation from AI tutor...</div></div>' +
    '</body></html>');
  w.document.close();

  // Fetch and update the popup content
  var _ac = new AbortController();
  setTimeout(function(){_ac.abort();}, 25000);

  // Use cached explanation if available — no tokens needed
  if (q.explanation) {
    if (isMobile) {
      var oc = document.getElementById('explainOverlayContent');
      if (oc) { oc.innerHTML = renderMarkdownWithChatLink(q.explanation); document.body.style.overflow = ''; }
    }
    // Desktop: already written into popup above
    return;
  }

  fetch('/chat', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ message: msg, context: context, sid: SID }),
    signal: _ac.signal
  }).then(function(r){return r.json();}).then(function(data){
    var reply = data.reply || 'Unable to generate explanation.';
    var html = renderMarkdownWithChatLink(reply) + geminiLinkHtml(data.geminiUrl, data.geminiPrompt);
    if (isMobile) {
      var overlayContent = document.getElementById('explainOverlayContent');
      if (overlayContent) { overlayContent.innerHTML = html; document.body.style.overflow = ''; }
    } else if (w && !w.closed) {
      var contentEl = w.document.getElementById('content');
      if (contentEl) contentEl.innerHTML = html;
    }
  }).catch(function(e){
    if (e.name !== 'AbortError') {
      var errHtml = '<p style="color:#ef4444">Could not load explanation. Please try again.</p>' + geminiLinkHtml('https://gemini.google.com/app', null);
      if (isMobile) {
        var oc = document.getElementById('explainOverlayContent');
        if (oc) { oc.innerHTML = errHtml; document.body.style.overflow = ''; }
      } else if (w && !w.closed) {
        var contentEl = w.document.getElementById('content');
        if (contentEl) contentEl.innerHTML = errHtml;
      }
    }
  });
}


// ── Init ───────────────────────────────────────────────────────────────────

function openChat(){if(!chatOpen)toggleChat();}
function openFAQ() { document.getElementById('faqModal').classList.add('show'); }
function closeFAQ() { document.getElementById('faqModal').classList.remove('show'); }

// ── Explanation popup window ──────────────────────────────────────────────────
var _explanations = {};
var _explainCount = 0;
var _explainWin = null;

function openExplanationPopup(id) {
  var html = _explanations[id];
  if (!html) return;
  var w = window.open('', 'explanation_' + id,
    'width=720,height=620,scrollbars=yes,resizable=yes,toolbar=no,menubar=no,location=no,status=no');
  var _html = renderMarkdownWithChatLink(html);
  w.document.write('<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Solution & Explanation</title>' +
    '<style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#0f1117;color:#e2e8f0;' +
    'padding:28px 32px;line-height:1.75;font-size:15px;max-width:680px;margin:0 auto}' +
    'h1{font-size:17px;font-weight:700;color:#4f8ef7;margin-bottom:20px;padding-bottom:12px;border-bottom:1px solid #2a2d3a}' +
    'strong{color:#f1f5f9}hr{border:none;border-top:1px solid #2a2d3a;margin:16px 0}' +
    'table{border-collapse:collapse;width:100%;margin:12px 0;font-size:13px}' +
    'th,td{border:1px solid #2a2d3a;padding:8px 12px;text-align:left}th{background:#1a1d27;font-weight:600}' +
    '.close-btn{position:fixed;top:14px;right:14px;background:#4f8ef7;color:#fff;border:none;' +
    'border-radius:8px;padding:7px 16px;font-size:13px;font-weight:700;cursor:pointer}' +
    '</style></head><body>' +
    '<button class="close-btn" onclick="window.close()">&#10005; Close</button>' +
    '<h1>&#128218; Solution &amp; Explanation</h1>' + _html + '</body></html>');
  w.document.close();
}


function geminiLinkHtml(url, prompt) {
  if (!url) return '';
  var taId = 'gp_' + Math.random().toString(36).slice(2);
  var ta = prompt
    ? '<div style="margin-top:8px;font-size:12px;color:#94a3b8;margin-bottom:4px;display:flex;align-items:center;justify-content:space-between">' +
      '<span>Copy and paste this into Gemini:</span>' +
      '<button onclick="var t=document.getElementById(\'' + taId + '\');t.select();document.execCommand(\'copy\');this.textContent=\'\u2713 Copied!\';setTimeout(function(){this.textContent=\'\ud83d\udccb Copy\';}.bind(this),2000)" style="background:rgba(79,142,247,.15);border:1px solid rgba(79,142,247,.3);color:#4f8ef7;border-radius:5px;padding:3px 10px;font-size:11px;cursor:pointer;font-weight:600">\ud83d\udccb Copy</button>' +
      '</div>' +
      '<textarea id="' + taId + '" readonly onclick="this.select()" style="width:100%;padding:8px;background:#0f1117;border:1px solid #2a2d3a;border-radius:6px;color:#e2e8f0;font-size:11px;font-family:monospace;resize:vertical;min-height:80px;cursor:pointer">' +
      prompt.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') + '</textarea><br>'
    : '';
  return '<br><br><div style="background:rgba(79,142,247,.08);border:1px solid rgba(79,142,247,.25);border-radius:8px;padding:12px 14px;font-size:13px">' +
    '<strong style="color:#4f8ef7">\u2728 Want a deeper explanation?</strong><br>' +
    '<span style="color:#94a3b8;font-size:12px">Ask Gemini \u2014 free, no daily limit.</span><br><br>' +
    ta +
    '<a href="' + url + '" target="_blank" style="display:inline-flex;align-items:center;gap:6px;background:#4f8ef7;color:#fff;border-radius:6px;padding:7px 14px;font-size:13px;font-weight:700;text-decoration:none">' +
    'Open Gemini \u2192</a></div>';
}
function renderMarkdown(text) {
  return text
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\*(.+?)\*/g,'<em>$1</em>')
    .replace(/^#{1,3}\s+(.+)$/gm,'<strong>$1</strong>')
    .replace(/\\\[([\s\S]+?)\\\]/g,'[$1]')
    .replace(/\\\(([\s\S]+?)\\\)/g,'($1)')
    .replace(/^[\-\*]\s+(.+)$/gm,'&bull; $1')
    .replace(/\n/g,'<br>')
    .replace(/\[GEMINI_LINK:[^\]]*\]/g,'');
}

function renderMarkdownWithChatLink(text) {
  return renderMarkdown(text) +
    '<br><br><a href="#" onclick="(window.opener||window).openChat();return false;" style="display:inline-flex;align-items:center;gap:6px;color:#4f8ef7;text-decoration:none;font-weight:600;font-size:14px"><img src="/llama-icon.png" style="width:20px;height:20px;border-radius:50%;vertical-align:middle"> Ask a follow-up in the AI Chat</a>';
}
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeFAQ(); });

showHome();

var _discPopup, _discTimer;
function showDisclaimer(){ if(!_discPopup)return; clearTimeout(_discTimer); _discPopup.classList.add('show'); }
function hideDisclaimer(){ if(!_discPopup)return; _discPopup.classList.remove('show'); }
function toggleDisclaimer(e){ e.preventDefault(); _discPopup&&_discPopup.classList.contains('show')?hideDisclaimer():showDisclaimer(); }
document.addEventListener('DOMContentLoaded',function(){
  _discPopup=document.getElementById('disclaimerPopup');
  if(!_discPopup)return;
  _discPopup.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});
  _discPopup.addEventListener('mouseenter',function(){clearTimeout(_discTimer);});
  var dl=document.getElementById('disclaimerLink');
  if(dl)dl.addEventListener('mouseleave',function(){_discTimer=setTimeout(hideDisclaimer,1500);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')hideDisclaimer();});
  document.addEventListener('click',function(e){if(_discPopup&&!_discPopup.contains(e.target)&&e.target.id!=='disclaimerLink')hideDisclaimer();});
});
