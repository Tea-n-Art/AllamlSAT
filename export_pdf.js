// export_html_static.js
// Generates a clean static HTML with all questions and graphs as inline SVG
// No JavaScript required — Gemini can read everything

const fs = require('fs');
const qb = require('./question_bank.json');

function esc(s) {
  return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
}

// ── Static SVG graph renderers ─────────────────────────────────────────────

function svgBar(g) {
  const data = g.datasets[0].data;
  const labels = g.labels || data.map((_,i)=>i+1);
  const max = Math.max(...data);
  const W=480, H=200, pad={l:45,r:10,t:30,b:40};
  const bw = Math.floor((W-pad.l-pad.r)/data.length*0.7);
  const gap = Math.floor((W-pad.l-pad.r)/data.length*0.3);
  let bars='', xLabels='', yLabels='';

  for(let i=0;i<data.length;i++){
    const bh = Math.round((data[i]/max)*(H-pad.t-pad.b));
    const x = pad.l + i*((W-pad.l-pad.r)/data.length) + gap/2;
    const y = H-pad.b-bh;
    bars += `<rect x="${x}" y="${y}" width="${bw}" height="${bh}" fill="#4f8ef7" opacity="0.85"/>`;
    bars += `<text x="${x+bw/2}" y="${y-4}" text-anchor="middle" font-size="10" fill="#333">${data[i]}</text>`;
    xLabels += `<text x="${x+bw/2}" y="${H-pad.b+14}" text-anchor="middle" font-size="10" fill="#555">${esc(String(labels[i]))}</text>`;
  }
  // Y axis ticks
  for(let t=0;t<=4;t++){
    const val = Math.round(max*t/4);
    const y = H-pad.b - Math.round((val/max)*(H-pad.t-pad.b));
    yLabels += `<text x="${pad.l-4}" y="${y+4}" text-anchor="end" font-size="10" fill="#555">${val}</text>`;
    yLabels += `<line x1="${pad.l}" y1="${y}" x2="${W-pad.r}" y2="${y}" stroke="#eee" stroke-width="1"/>`;
  }
  const title = g.title ? `<text x="${W/2}" y="16" text-anchor="middle" font-size="12" font-weight="bold" fill="#333">${esc(g.title)}</text>` : '';
  const xLabel = g.xLabel ? `<text x="${W/2}" y="${H-2}" text-anchor="middle" font-size="11" fill="#666">${esc(g.xLabel)}</text>` : '';
  const yLabel = g.yLabel ? `<text x="10" y="${H/2}" text-anchor="middle" font-size="11" fill="#666" transform="rotate(-90,10,${H/2})">${esc(g.yLabel)}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="display:block;margin:8px 0">
    ${title}${yLabels}${bars}${xLabels}${xLabel}${yLabel}
    <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H-pad.b}" stroke="#999" stroke-width="1.5"/>
    <line x1="${pad.l}" y1="${H-pad.b}" x2="${W-pad.r}" y2="${H-pad.b}" stroke="#999" stroke-width="1.5"/>
  </svg>`;
}

function svgLine(g) {
  const data = g.datasets[0].data;
  const labels = g.labels || data.map((_,i)=>i);
  const max = Math.max(...data), min = Math.min(...data);
  const W=480, H=200, pad={l:45,r:10,t:30,b:40};
  const xStep = (W-pad.l-pad.r)/(data.length-1);
  const yScale = (H-pad.t-pad.b)/(max-min||1);
  let points = data.map((v,i) => `${pad.l+i*xStep},${H-pad.b-(v-min)*yScale}`).join(' ');
  let dots = data.map((v,i) => `<circle cx="${pad.l+i*xStep}" cy="${H-pad.b-(v-min)*yScale}" r="4" fill="#4f8ef7"/>`).join('');
  let xLabels = labels.map((l,i) => `<text x="${pad.l+i*xStep}" y="${H-pad.b+14}" text-anchor="middle" font-size="10" fill="#555">${esc(String(l))}</text>`).join('');
  let yLabels = '';
  for(let t=0;t<=4;t++){
    const val = min + (max-min)*t/4;
    const y = H-pad.b-(val-min)*yScale;
    yLabels += `<text x="${pad.l-4}" y="${y+4}" text-anchor="end" font-size="10" fill="#555">${Math.round(val)}</text>`;
    yLabels += `<line x1="${pad.l}" y1="${y}" x2="${W-pad.r}" y2="${y}" stroke="#eee" stroke-width="1"/>`;
  }
  const title = g.title ? `<text x="${W/2}" y="16" text-anchor="middle" font-size="12" font-weight="bold" fill="#333">${esc(g.title)}</text>` : '';
  const xLabel = g.xLabel ? `<text x="${W/2}" y="${H-2}" text-anchor="middle" font-size="11" fill="#666">${esc(g.xLabel)}</text>` : '';
  const yLabel = g.yLabel ? `<text x="10" y="${H/2}" text-anchor="middle" font-size="11" fill="#666" transform="rotate(-90,10,${H/2})">${esc(g.yLabel)}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="display:block;margin:8px 0">
    ${title}${yLabels}
    <polyline points="${points}" fill="none" stroke="#4f8ef7" stroke-width="2.5"/>
    ${dots}${xLabels}${xLabel}${yLabel}
    <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H-pad.b}" stroke="#999" stroke-width="1.5"/>
    <line x1="${pad.l}" y1="${H-pad.b}" x2="${W-pad.r}" y2="${H-pad.b}" stroke="#999" stroke-width="1.5"/>
  </svg>`;
}

function svgScatter(g) {
  const allX = g.datasets.flatMap(ds => (ds.data||[]).map(p=>p.x));
  const allY = g.datasets.flatMap(ds => (ds.data||[]).map(p=>p.y));
  const xMin=Math.min(...allX), xMax=Math.max(...allX);
  const yMin=Math.min(...allY), yMax=Math.max(...allY);
  const W=480, H=220, pad={l:45,r:10,t:30,b:40};
  const xS=(W-pad.l-pad.r)/(xMax-xMin||1), yS=(H-pad.t-pad.b)/(yMax-yMin||1);
  const colors=['#4f8ef7','#ef4444','#22c55e'];
  let content='';
  g.datasets.forEach((ds,di)=>{
    if(ds.type==='line'||ds.label==='Line of best fit'){
      const pts=(ds.data||[]).map(p=>`${pad.l+(p.x-xMin)*xS},${H-pad.b-(p.y-yMin)*yS}`).join(' ');
      content+=`<polyline points="${pts}" fill="none" stroke="#ef4444" stroke-width="2" stroke-dasharray="6,3"/>`;
      content+=`<text x="${W-pad.r-5}" y="${H-pad.b-(ds.data[ds.data.length-1].y-yMin)*yS-6}" text-anchor="end" font-size="10" fill="#ef4444">best fit</text>`;
    } else {
      (ds.data||[]).forEach(p=>{
        content+=`<circle cx="${pad.l+(p.x-xMin)*xS}" cy="${H-pad.b-(p.y-yMin)*yS}" r="5" fill="${colors[di]}" opacity="0.8"/>`;
      });
    }
  });
  let xLabels='', yLabels='';
  for(let t=0;t<=5;t++){
    const xv=xMin+(xMax-xMin)*t/5, x=pad.l+(xv-xMin)*xS;
    xLabels+=`<text x="${x}" y="${H-pad.b+14}" text-anchor="middle" font-size="10" fill="#555">${Math.round(xv)}</text>`;
    xLabels+=`<line x1="${x}" y1="${pad.t}" x2="${x}" y2="${H-pad.b}" stroke="#eee" stroke-width="1"/>`;
    const yv=yMin+(yMax-yMin)*t/5, y=H-pad.b-(yv-yMin)*yS;
    yLabels+=`<text x="${pad.l-4}" y="${y+4}" text-anchor="end" font-size="10" fill="#555">${Math.round(yv)}</text>`;
    yLabels+=`<line x1="${pad.l}" y1="${y}" x2="${W-pad.r}" y2="${y}" stroke="#eee" stroke-width="1"/>`;
  }
  const xLabel = g.xLabel ? `<text x="${W/2}" y="${H-2}" text-anchor="middle" font-size="11" fill="#666">${esc(g.xLabel)}</text>` : '';
  const yLabel = g.yLabel ? `<text x="10" y="${H/2}" text-anchor="middle" font-size="11" fill="#666" transform="rotate(-90,10,${H/2})">${esc(g.yLabel)}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="display:block;margin:8px 0">
    ${yLabels}${content}${xLabels}${xLabel}${yLabel}
    <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H-pad.b}" stroke="#999" stroke-width="1.5"/>
    <line x1="${pad.l}" y1="${H-pad.b}" x2="${W-pad.r}" y2="${H-pad.b}" stroke="#999" stroke-width="1.5"/>
  </svg>`;
}

function svgDotplot(g) {
  const allVals = (g.datasets||[]).flatMap(ds=>ds.data);
  const min=Math.min(...allVals), max=Math.max(...allVals);
  const colors=['#4f8ef7','#f59e0b','#22c55e','#ef4444'];
  const rowH=70, pad={l:80,r:20,t:20,b:30};
  const xStep=35;
  const W=pad.l+(max-min+2)*xStep+pad.r;
  const H=pad.t+(g.datasets.length)*rowH+pad.b;
  let content='';
  (g.datasets||[]).forEach((ds,di)=>{
    const rowY=pad.t+di*rowH+rowH*0.7;
    content+=`<text x="${pad.l-8}" y="${rowY}" text-anchor="end" font-size="11" font-weight="bold" fill="#333">${esc(ds.label||'')}</text>`;
    const counts={};
    ds.data.forEach(v=>counts[v]=(counts[v]||0)+1);
    for(let v=min;v<=max;v++){
      const cx=pad.l+(v-min)*xStep;
      for(let i=0;i<(counts[v]||0);i++){
        content+=`<circle cx="${cx}" cy="${rowY-i*14-4}" r="5" fill="${ds.color||colors[di]}" opacity="0.85"/>`;
      }
      content+=`<text x="${cx}" y="${rowY+16}" text-anchor="middle" font-size="10" fill="#555">${v}</text>`;
    }
    content+=`<line x1="${pad.l-xStep/2}" y1="${rowY+4}" x2="${pad.l+(max-min+0.5)*xStep}" y2="${rowY+4}" stroke="#ccc" stroke-width="1"/>`;
  });
  const xLabel = g.xLabel ? `<text x="${W/2}" y="${H-4}" text-anchor="middle" font-size="11" fill="#666">${esc(g.xLabel)}</text>` : '';
  const title = g.title ? `<text x="${W/2}" y="14" text-anchor="middle" font-size="12" font-weight="bold" fill="#333">${esc(g.title)}</text>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="display:block;margin:8px 0">
    ${title}${content}${xLabel}
  </svg>`;
}

function svgDesmos(g) {
  // Render equations on a coordinate plane as static SVG
  const exprs = g.expressions || [];
  const xMin=g.xMin||(-2), xMax=g.xMax||14, yMin=g.yMin||(-5), yMax=g.yMax||20;
  const W=480, H=260, pad={l:45,r:10,t:20,b:35};
  const xS=(W-pad.l-pad.r)/(xMax-xMin), yS=(H-pad.t-pad.b)/(yMax-yMin);
  const toX=x=>pad.l+(x-xMin)*xS, toY=y=>H-pad.b-(y-yMin)*yS;
  const colors=['#e74c3c','#3498db','#27ae60','#f39c12'];

  let grid='', axes='', labels='', curves='';
  // Grid
  for(let x=Math.ceil(xMin);x<=xMax;x++){
    grid+=`<line x1="${toX(x)}" y1="${pad.t}" x2="${toX(x)}" y2="${H-pad.b}" stroke="#eee" stroke-width="1"/>`;
    if(x!==0) labels+=`<text x="${toX(x)}" y="${toY(0)+14}" text-anchor="middle" font-size="10" fill="#999">${x}</text>`;
  }
  for(let y=Math.ceil(yMin);y<=yMax;y++){
    grid+=`<line x1="${pad.l}" y1="${toY(y)}" x2="${W-pad.r}" y2="${toY(y)}" stroke="#eee" stroke-width="1"/>`;
    if(y!==0) labels+=`<text x="${toX(0)-6}" y="${toY(y)+4}" text-anchor="end" font-size="10" fill="#999">${y}</text>`;
  }
  // Axes
  if(yMin<=0&&yMax>=0) axes+=`<line x1="${pad.l}" y1="${toY(0)}" x2="${W-pad.r}" y2="${toY(0)}" stroke="#666" stroke-width="1.5"/>`;
  if(xMin<=0&&xMax>=0) axes+=`<line x1="${toX(0)}" y1="${pad.t}" x2="${toX(0)}" y2="${H-pad.b}" stroke="#666" stroke-width="1.5"/>`;

  // Plot each expression
  exprs.forEach((expr, ei) => {
    // Convert LaTeX-ish to JS eval-able
    let jsExpr = expr
      .replace(/\^{([^}]+)}/g,'**($1)')
      .replace(/\^(\d)/g,'**$1')
      .replace(/(\d)(x)/g,'$1*$2')
      .replace(/(\d)\(/g,'$1*(')
      .replace(/y\s*=\s*/,'');
    let pts = [];
    for(let xi=xMin;xi<=xMax;xi+=(xMax-xMin)/300){
      try {
        const x=xi;
        const y=eval(jsExpr);
        if(isFinite(y)&&y>=yMin-1&&y<=yMax+1) pts.push(`${toX(xi).toFixed(1)},${toY(y).toFixed(1)}`);
        else if(pts.length) { curves+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${colors[ei]}" stroke-width="2.5"/>`; pts=[]; }
      } catch(e){ pts=[]; }
    }
    if(pts.length) curves+=`<polyline points="${pts.join(' ')}" fill="none" stroke="${colors[ei]}" stroke-width="2.5"/>`;
    curves+=`<text x="${W-pad.r-5}" y="${pad.t+14+ei*16}" text-anchor="end" font-size="11" fill="${colors[ei]}" font-weight="bold">${esc(expr)}</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" style="display:block;margin:8px 0">
    ${grid}${axes}${labels}${curves}
  </svg>`;
}

function renderGraph(g) {
  if (!g) return '';
  if (g.type === 'desmos') return svgDesmos(g);
  if (g.type === 'chartjs') {
    if (g.chartType === 'bar') return svgBar(g);
    if (g.chartType === 'line') return svgLine(g);
    if (g.chartType === 'scatter') return svgScatter(g);
    if (g.chartType === 'dotplot') return svgDotplot(g);
  }
  return '';
}

// ── Build HTML ─────────────────────────────────────────────────────────────
const questions = [];
let qNum = 0;

for (const [testId, t] of Object.entries(qb)) {
  for (const [section, mods] of Object.entries(t.modules)) {
    const sLabel = section === 'RW' ? 'Reading & Writing' : 'Math';
    const testNum = testId.replace('bbpt','');
    for (const q of mods) {
      if (!q.answer) continue;
      qNum++;
      const choicesHtml = Object.entries(q.choices||{}).map(([k,v]) =>
        `<div class="choice"><b>${k})</b> ${esc(v)}</div>`
      ).join('');
      const graphSvg = renderGraph(q.graph);

      questions.push(`<div class="q">
  <div class="qh"><span class="qn">Q${qNum}</span> <span class="qm">Test ${testNum} · ${sLabel} · Q${q.num} · <code>${q.id}</code></span></div>
  ${q.passage&&q.passage.length>10 ? `<div class="passage"><div class="pl">PASSAGE</div>${esc(q.passage)}</div>` : ''}
  ${graphSvg ? `<div class="graph">${graphSvg}</div>` : ''}
  <div class="qt">${esc(q.text)}</div>
  ${choicesHtml ? `<div class="choices">${choicesHtml}</div>` : '<div class="spr">Student-produced response (no choices)</div>'}
  <div class="ans">✓ Correct Answer: <b>${q.answer}</b></div>
</div>`);
    }
  }
}

const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>AllaML SAT — ${qNum} Questions</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:13px;color:#1a1a1a;background:#fff;padding:24px;max-width:800px;margin:0 auto}
h1{font-size:18px;margin-bottom:4px}
.sub{color:#666;font-size:12px;margin-bottom:24px}
.q{border:1px solid #ddd;border-radius:6px;padding:14px;margin-bottom:18px;page-break-inside:avoid}
.qh{display:flex;align-items:center;gap:8px;margin-bottom:8px}
.qn{background:#1a1a2e;color:#fff;font-weight:700;font-size:11px;padding:2px 7px;border-radius:3px}
.qm{color:#888;font-size:11px}
code{background:#f0f0f0;padding:1px 4px;border-radius:3px;font-size:11px}
.passage{background:#f8f9fa;border-left:3px solid #4f8ef7;padding:8px 12px;margin-bottom:8px;font-size:12px;line-height:1.6;border-radius:0 4px 4px 0}
.pl{font-size:10px;font-weight:700;color:#4f8ef7;margin-bottom:4px;letter-spacing:.5px}
.graph{background:#fafafa;border:1px solid #eee;border-radius:4px;padding:10px;margin-bottom:8px;overflow-x:auto}
.qt{font-size:13px;line-height:1.6;margin-bottom:8px}
.choices{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:8px}
.choice{background:#f8f9fa;border:1px solid #e0e0e0;border-radius:3px;padding:5px 8px;font-size:12px}
.spr{color:#888;font-size:12px;font-style:italic;margin-bottom:6px}
.ans{background:#e8f5e9;border:1px solid #a5d6a7;border-radius:3px;padding:5px 10px;font-size:12px;color:#2e7d32}
@media print{.q{page-break-inside:avoid}}
</style>
</head>
<body>
<h1>📚 AllaML SAT Practice — All Questions</h1>
<div class="sub">${qNum} questions with correct answers · ${new Date().toLocaleDateString()}</div>
${questions.join('\n')}
</body>
</html>`;

fs.writeFileSync('gemini_questions.html', html);
const size = (html.length/1024).toFixed(1);
console.log(`Generated gemini_questions.html — ${qNum} questions, ${size} KB`);
console.log('Graphs rendered as static SVG (no JavaScript needed)');
console.log('\nNow converting to PDF via Chrome...');

const { execSync } = require('child_process');
const chrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const out = 'C:\\AllamlSAT\\gemini_questions.pdf';
const src = 'file:///C:/AllamlSAT/gemini_questions.html';
try {
  execSync(`"${chrome}" --headless=new --disable-gpu --print-to-pdf="${out}" --print-to-pdf-no-header --no-margins "${src}"`, { timeout: 120000 });
  const mb = (fs.statSync(out).size/1024/1024).toFixed(1);
  console.log(`PDF saved: ${out} (${mb} MB)`);
  console.log('\nUpload gemini_questions.pdf to Gemini — all graphs are embedded as static images.');
} catch(e) {
  console.log('Chrome error:', e.message.slice(0,100));
  console.log('Open gemini_questions.html in Chrome → File > Print > Save as PDF');
}
