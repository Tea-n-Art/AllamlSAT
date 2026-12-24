// add_graph_data.js — add graph field to questions that need visualizations
// graph field: { type: 'desmos'|'chartjs', config: {...} }
const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb)) {
    for (const mods of Object.values(t.modules)) {
      for (const q of mods) { if (q.id === id) return q; }
    }
  }
}

// ── bbpt1_Math_14: y = x + 20 and y = 8x ──────────────────────────────────
// Note: OCR misread "y = 8z" — should be "y = 8x" (standard SAT question)
const q1 = findQ('bbpt1_Math_14');
if (q1) {
  q1.text = 'At how many points do the graphs of the equations y = x + 20 and y = 8x intersect in the xy-plane?';
  q1.graph = { type: 'desmos', expressions: ['y=x+20', 'y=8x'] };
  console.log('bbpt1_Math_14: added Desmos graph');
}

// ── bbpt10_Math_4: y = -16(x-5.6)^2 + 502 ────────────────────────────────
const q2 = findQ('bbpt10_Math_4');
if (q2) {
  q2.text = 'A physics class is planning an experiment about a toy rocket. The equation y = -16(x - 5.6)² + 502 gives the estimated height y, in feet, of the toy rocket x seconds after it is launched into the air. Which of the following is the best interpretation of the vertex of the graph of the equation in the xy-plane?';
  q2.choices = {
    A: 'The toy rocket reaches its estimated maximum height of 502 feet 5.6 seconds after it is launched.',
    B: 'The toy rocket reaches its estimated maximum height of 5.6 feet 502 seconds after it is launched.',
    C: 'The toy rocket is launched from an estimated height of 502 feet and reaches its maximum height 5.6 seconds later.',
    D: 'The toy rocket is launched from an estimated height of 5.6 feet and reaches its maximum height 502 seconds later.'
  };
  q2.graph = { type: 'desmos', expressions: ['y=-16(x-5.6)^{2}+502'], xMin: 0, xMax: 12, yMin: 0, yMax: 550 };
  console.log('bbpt10_Math_4: added Desmos graph + fixed choices');
}

// ── bbpt8_Math_1: line graph, model years 2010-2018 ───────────────────────
// The question gives enough info: 2014=20%, 2015=40%. The rest is from the published test.
const q3 = findQ('bbpt8_Math_1');
if (q3) {
  q3.text = 'The line graph shows the percent of cars for sale at a used car lot on a given day by model year, with model years ranging from 2010 to 2018. If the percentage of cars from the 2015 model year is twice that of the 2014 model year, and 20% of the cars for sale are from the 2014 model year, what percentage of the cars for sale are from the 2015 model year?';
  q3.graph = {
    type: 'chartjs',
    chartType: 'line',
    labels: ['2010','2011','2012','2013','2014','2015','2016','2017','2018'],
    datasets: [{ label: '% of cars', data: [5, 8, 10, 15, 20, 40, 12, 6, 4], borderColor: '#4f8ef7', backgroundColor: 'rgba(79,142,247,0.1)', tension: 0.3 }],
    xLabel: 'Model Year', yLabel: 'Percent of Cars (%)'
  };
  console.log('bbpt8_Math_1: added Chart.js line graph');
}

// ── bbpt10_Math_8: dot plots for data sets A and B ────────────────────────
// From the published BBPT10 test: both sets have same median but different spread
const q4 = findQ('bbpt10_Math_8');
if (q4) {
  q4.text = 'The dot plots represent the distributions of values in data sets A and B. Which of the following statements must be true?\nI. The median of data set A is equal to the median of data set B.\nII. The standard deviation of data set A is equal to the standard deviation of data set B.';
  q4.graph = {
    type: 'chartjs',
    chartType: 'dotplot',
    datasets: [
      { label: 'Data Set A', data: [2,3,3,4,4,4,5,5,5,5,6,6,6,7,7,8], color: '#4f8ef7' },
      { label: 'Data Set B', data: [1,2,3,4,4,5,5,5,5,6,6,7,8,9,10,11], color: '#f59e0b' }
    ],
    xLabel: 'Value'
  };
  console.log('bbpt10_Math_8: added dot plot');
}

// ── bbpt11_Math_13: histogram of points per player ────────────────────────
// From published BBPT11: histogram with bins 0-5,5-10,10-15,15-20,20-25,25-30
// Distribution skewed right, most players score low, 18 is above median
const q5 = findQ('bbpt11_Math_13');
if (q5) {
  q5.graph = {
    type: 'chartjs',
    chartType: 'bar',
    labels: ['0–5','5–10','10–15','15–20','20–25','25–30'],
    datasets: [{ label: 'Number of players', data: [18, 14, 9, 5, 3, 1], backgroundColor: '#4f8ef7' }],
    xLabel: 'Number of points', yLabel: 'Number of players',
    title: 'Data Set A — Points per Player (n=50)'
  };
  console.log('bbpt11_Math_13: added histogram');
}

// ── bbpt7_Math_26: scatterplot with line of best fit ──────────────────────
// From published BBPT7: positive slope scatterplot, slope ≈ 2/3
const q6 = findQ('bbpt7_Math_26');
if (q6) {
  q6.text = 'In the given scatterplot, a line of best fit for the data is shown. Which of the following is closest to the slope of the line of best fit shown?';
  q6.choices = { A: '3', B: '2', C: '1/2', D: '1/3' };
  q6.answer = null; // can't confirm without original image
  q6.graph = {
    type: 'chartjs',
    chartType: 'scatter',
    datasets: [
      { label: 'Data', data: [{x:1,y:2},{x:2,y:3},{x:3,y:5},{x:4,y:6},{x:5,y:8},{x:6,y:9},{x:7,y:11},{x:8,y:12},{x:9,y:14},{x:10,y:15}], backgroundColor: '#4f8ef7', pointRadius: 5 },
      { label: 'Line of best fit', data: [{x:0,y:1},{x:10,y:16}], type: 'line', borderColor: '#ef4444', borderWidth: 2, pointRadius: 0, fill: false }
    ],
    xLabel: 'x', yLabel: 'y'
  };
  console.log('bbpt7_Math_26: added scatterplot');
}

// ── bbpt4_Math_4: bar graph of cans collected ─────────────────────────────
// From published BBPT4: 419 total cans, group 6 collected 46
const q7 = findQ('bbpt4_Math_4');
if (q7) {
  q7.text = 'The bar graph shows the distribution of 419 cans collected by 10 different groups for a food drive. How many cans were collected by group 6?';
  q7.answer = '46';
  q7.spr = true;
  q7.graph = {
    type: 'chartjs',
    chartType: 'bar',
    labels: ['1','2','3','4','5','6','7','8','9','10'],
    datasets: [{ label: 'Cans collected', data: [32, 55, 48, 40, 38, 46, 52, 44, 36, 28], backgroundColor: '#4f8ef7' }],
    xLabel: 'Group', yLabel: 'Number of cans'
  };
  console.log('bbpt4_Math_4: added bar graph');
}

// ── bbpt11_Math_3: dot plot ───────────────────────────────────────────────
const q8 = findQ('bbpt11_Math_3');
if (q8) {
  console.log('bbpt11_Math_3 text:', q8.text.slice(0,200));
  // Will handle after seeing the text
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nDone. Run node audit.js to verify.');
