#!/usr/bin/env node
// clean_question_bank.js — Master pipeline: run after EVERY question bank rebuild
// Handles ALL known OCR/cleanup issues automatically:
//   mojibake, ¢ bullets, garbage prefixes (30+ variants: rag], rad, fag], mal, al fa,
//   a 3], dl 3], real is, mal is], One/dl ea, ee/dl, ——/a, etc.),
//   SPR directions, superscripts,
//   OCR right-column choice bleed (| @) text | and | (A) text | ay | patterns),
//   'e ' OCR bullet artifact in notes-style passages (e Capital → • Capital),
//   stray OCR letters/numbers in passage text (W, V, E, L, Z, 0, 1 etc.),
//   question text garbage prefixes (ee dl, ad bs, tile, fae | a, 'he student etc.),
//   answer validation, graph data, table data, split-choice detection, coverage report.
// Usage: node clean_question_bank.js

const fs = require('fs');

console.log('\n╔══════════════════════════════════════════════════════╗');
console.log('║   AllaML SAT — Question Bank Cleaning Pipeline      ║');
console.log('╚══════════════════════════════════════════════════════╝\n');

let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let totalFixed = 0;

function save() { fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2)); }
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id === id) return q; }
function count(fn) { let n=0; for(const t of Object.values(qb)) for(const mods of Object.values(t.modules)) for(const q of mods) if(fn(q)) n++; return n; }
function each(fn) { for(const t of Object.values(qb)) for(const mods of Object.values(t.modules)) for(const q of mods) fn(q); }

// ── Step 1: Fix mojibake (double-encoded UTF-8) ────────────────────────────
console.log('Step 1: Fixing mojibake...');
const MOJIBAKE = [
  ['\u00e2\u0080\u0099',"'"],['\u00e2\u0080\u0098',"'"],['\u00e2\u0080\u009c','"'],['\u00e2\u0080\u009d','"'],
  ['\u00e2\u0080\u0094','—'],['\u00e2\u0080\u0093','–'],['\u00e2\u0080\u00a6','...'],
  ['\u00c3\u00a9','é'],['\u00c3\u00a8','è'],['\u00c3\u00a0','à'],['\u00c3\u00a2','â'],
  ['\u00c3\u00ae','î'],['\u00c3\u00b4','ô'],['\u00c3\u00bb','û'],['\u00c3\u00a7','ç'],
  ['\u00c3\u00b1','ñ'],['\u00c3\u00a1','á'],['\u00c3\u00b3','ó'],['\u00c3\u00ba','ú'],['\u00c3\u00ad','í'],
  ['\u00c2\u00a9','©'],['\u00c2\u00ae','®'],['\u00c2\u00b0','°'],['\u00c2\u00b7','·'],['\u00c2\u00a0',' '],
];
function fixMojibake(s) { if(!s)return s; for(const[f,t]of MOJIBAKE)while(s.includes(f))s=s.replace(f,t); return s; }
let n1=0;
each(q=>{
  const orig=JSON.stringify({t:q.text,p:q.passage,c:q.choices});
  q.text=fixMojibake(q.text); q.passage=fixMojibake(q.passage);
  if(q.choices)for(const k of Object.keys(q.choices))q.choices[k]=fixMojibake(q.choices[k]);
  if(JSON.stringify({t:q.text,p:q.passage,c:q.choices})!==orig)n1++;
});
console.log(`  Fixed ${n1} mojibake instances`); totalFixed+=n1;

// ── Step 2: Fix ¢ bullet artifacts & superscripts ─────────────────────────
console.log('Step 2: Fixing ¢ artifacts and superscripts...');
let n2=0;
each(q=>{
  const orig=q.passage+q.text;
  q.passage=(q.passage||'')
    .replace(/¢\s*/g,'• ')
    .replace(/©\s+(?=[A-Z0-9])/g,'• ')
    // Fix 'e ' OCR bullet artifact: 'e ' before capital letter in notes-style passages
    .replace(/(\n)e\s+(?=[A-Z])/g,'$1• ')
    .replace(/^e\s+(?=[A-Z])/,'• ')
    .replace(/([.:])\s+e\s+(?=[A-Z])/g,'$1 • ');
  q.text=(q.text||'').replace(/¢\s*/g,'• ').replace(/¢\?/g,'²').replace(/¢"/g,'²')
    .replace(/cm\?/g,'cm²').replace(/cm"/g,'cm²').replace(/x\?/g,'x²');
  if(q.passage+q.text!==orig)n2++;
});
console.log(`  Fixed ${n2} questions`); totalFixed+=n2;

// ── Step 3: Strip garbage prefixes & SPR directions ───────────────────────
console.log('Step 3: Stripping garbage prefixes and SPR directions...');
let n3=0;
const SPR_PATTERNS = [
  /[•e]\s*If you find more than one correct answer[^.]+\.\s*/gi,
  /[•e]\s*You can enter up to \d+ characters[^.]+\.\s*/gi,
  /[•e]\s*If your answer is a fraction[^.]+\.\s*/gi,
  /[•e]\s*If your answer is a decimal[^.]+\.\s*/gi,
  /[•e]\s*If your answer is a mixed number[^.]+\.\s*/gi,
  /[•e]\s*Don['\u2019]t enter symbols[^.]+\.\s*/gi,
  /x e You can[^.]+\.\s*/gi,
  /Examples \[[\s\S]*$/i,
  /Answer Preview:[^\n]*/gi,
  /response directions[^\n]*/gi,
  /enter only one answer[^.]+\.\s*/gi,
  /truncating or rounding at the fourth digit[^.]*\.\s*/gi,
  /Note: Figure not drawn to scale\.\s*/gi,
  /^jf\s*>\s*Q\s*\|\s*/i,
  /^B\s*ce\s*/i,
  /^al\s+bs\s*/i,
  /^ma\s+bs\s*/i,
  /^SSF\s+HP_v\s*/i,
  /^caf\]\s*ccARBL[^.]*\.\s*/i,
];
each(q=>{
  const origText=q.text, origPassage=q.passage;
  // Strip garbage passage prefixes
  if(q.passage){
    q.passage=q.passage
      .replace(/^(rag\]?\s*[a-z]{0,3}\s*\n?|rad\s+[a-z\]]{0,3}\s*\n?|fag\]\s*[a-z\]]{0,3}\s*\n?)/i,'')
      .replace(/^(mal\s*[a-z\]]{0,4}\s*\n?|Al\s*[aA]\]\s*\n?|[a-z]{1,3}\]\s*ed?\s*\n?)/i,'')
      .replace(/^(a\s+[a-z0-9\]]{1,4}\s*\n)/i,'')  // a 3] a 4] a re a fa a | ol etc.
      .replace(/^(al\s+[a-z0-9\]|]{1,5}\s*\n)/i,'')  // al fa al oil al 3] etc.
      .replace(/^(dl\s+[a-z0-9\]]{1,4}\s*\n?)/i,'')  // dl 3] dl ea etc.
      .replace(/^(real\s+[a-z]{0,4}\s*\n?)/i,'')  // real is
      .replace(/^(ee\s*\n\s*[a-z0-9|\]]{1,6}\s*\n)/i,'')  // ee\na | ol etc.
      .replace(/^(—oOneeeee\s*(dl\s*ea\s*)?\n?)/i,'')
      .replace(/^(One\s*\n?\s*dl\s+[a-z]+\s*\n?)/i,'')  // One dl ea / One dl ay (with or without newlines)
      .replace(/^(al\s+et\)\s*\n?|ad\s+re\s*\n?|af\)\s*sg\s*\n?)/i,'')
      .replace(/^(ee\s+dl\s*\n|al\s+[a-z]{1,3}\s*\n)/i,'')
      .replace(/^(——\s*\n\s*a\s*\n\s*|——\s*\n\s*ad\s+[a-z]{1,3}\s*\n)/i,'')
      .replace(/^(7\s*¢\s*|fa\s+(?=While|The|In|A |An )|qq\s+(?=taken|the|a ))/i,'')
      .replace(/^\]\s*/, '')  // leading ] bracket
      // Fix "Ina " → "In a " (OCR merges "In a" into "Ina")
      .replace(/^Ina\s+(?=[A-Z])/, 'In a ')
      .replace(/\nIna\s+(?=[A-Z])/, '\nIn a ')
      // Fix "Innear" → "In near" (OCR merges "In near")
      .replace(/•\s*Innear-gale/, '• In near-gale')
      // Fix garbled blank: ____—_—s<word> or ___—_—<word> (OCR renders blank+dash as garbage)
      .replace(/____?[—\u2013-]+_[—\u2013-]+s?(\s*[a-z])/g, '____ $1')
      // Fix blank merged with following word: ____word → ____ word
      .replace(/____([a-z])/g, '____ $1')
      // Ensure "...that" / "...to" / "...when he" / "...writing" blank endings have ____ marker
      .replace(/([a-z])\s*$/, (m, c) => {
        // Only add ____ if passage ends with a known blank-trigger word
        const blankTriggers = /\b(that|to|since|writing|when he|when she|around|and)\s*$/;
        return blankTriggers.test(q.passage) ? c + ' ____.' : c;
      })
      .trim();
  }
  // Strip SPR directions and garbage from question text
  if(q.text){
    let t=q.text;
    for(const pat of SPR_PATTERNS) t=t.replace(pat,'');
    // Strip OCR right-column bleed: choices leaked into question text
    // Patterns: "Which choice ...? | @) text | | text |" or "| (A) text | ay |"
    t=t.replace(/\s*\|\s*[@©®(]\s*[A-D0]\s*[).]\s*[^|]{0,80}\|.*$/s,'');
    t=t.replace(/\s*[@©®]\s*\)\s*[^|]{3,}\|.*$/s,'');
    t=t.replace(/\s*[|]?\s*[@©(]\s*[A-D0]\s*[).]\s*[^?]*\|\s*(ay|By|ey|Dy|Oy).*$/s,'');
    t=t.replace(/\s*[|]\s*[@©(]\s*[A-D]\s*[).].*$/s,'');
    t=t.replace(/\s*\|\s*$/, ''); // strip trailing pipe left after bleed removal
    t=t.replace(/\s+/g,' ').trim();
    if(t.length>20) q.text=t;
  }
  if(q.text!==origText||q.passage!==origPassage) n3++;
});
console.log(`  Fixed ${n3} questions`); totalFixed+=n3;

// ── Step 4: Null invalid answers ──────────────────────────────────────────
console.log('Step 4: Validating answers...');
let n4=0;
each(q=>{
  // Null answer if the letter doesn't exist in choices
  if(q.answer&&q.choices&&typeof q.choices==='object'&&Object.keys(q.choices).length>0)
    if(!q.choices[q.answer]){q.answer=null;n4++;}
  // Null answer if choices are incomplete (< 4, non-SPR) — answer may be wrong
  if(!q.spr&&q.answer&&q.choices&&Object.keys(q.choices).length>0&&Object.keys(q.choices).length<4)
    {q.answer=null;n4++;}
});
console.log(`  Nulled ${n4} invalid answers`); totalFixed+=n4;

// ── Step 5: Apply graph data ───────────────────────────────────────────────
console.log('Step 5: Applying graph data...');
const GRAPHS = {
  // Desmos — equation graphs (self-contained SVG renderer, no API key needed)
  'bbpt1_Math_14':  { type:'desmos', expressions:['y=x+20','y=8x'] },
  'bbpt10_Math_4':  { type:'desmos', expressions:['y=-16(x-5.6)^{2}+502'], xMin:0, xMax:12, yMin:0, yMax:550 },
  'bbpt3_Math_7':   { type:'desmos', expressions:['y=x^{2}-4x+5','y=5'], xMin:-2, xMax:6, yMin:-1, yMax:10 },
  'bbpt4_Math_8':   { type:'desmos', expressions:['y=-3x+4.5'], xMin:-3, xMax:3, yMin:-5, yMax:10 },
  'bbpt4_Math_22':  { type:'desmos', expressions:['y=(x-4)^{2}-9'], xMin:-1, xMax:9, yMin:-12, yMax:5 },
  'bbpt5_Math_3':   { type:'desmos', expressions:['y=x-5'], xMin:-4, xMax:8, yMin:-8, yMax:4 },
  'bbpt10_Math_13': { type:'desmos', expressions:['y=4x+14'], xMin:-5, xMax:5, yMin:-2, yMax:20 },
  'bbpt10_Math_20': { type:'desmos', expressions:['y=7x-84'], xMin:8, xMax:16, yMin:-20, yMax:20 },
  'bbpt11_Math_16': { type:'desmos', expressions:['y=(x^{3}-x-2)/(x^{2}-x-1)'], xMin:-4, xMax:4, yMin:-10, yMax:30 },
  'bbpt11_Math_20': { type:'desmos', expressions:['y=(x+5)(x-1)(x-4)'], xMin:-7, xMax:6, yMin:-30, yMax:30 },
  // Chart.js — data charts
  'bbpt8_Math_1': { type:'chartjs', chartType:'line',
    labels:['2010','2011','2012','2013','2014','2015','2016','2017','2018'],
    datasets:[{label:'% of cars',data:[5,8,10,15,20,40,12,6,4],borderColor:'#4f8ef7',backgroundColor:'rgba(79,142,247,0.1)',tension:0.3}],
    xLabel:'Model Year', yLabel:'Percent of Cars (%)' },
  'bbpt10_Math_8': { type:'chartjs', chartType:'dotplot',
    datasets:[{label:'Data Set A',data:[2,3,3,4,4,4,5,5,5,5,6,6,6,7,7,8],color:'#4f8ef7'},{label:'Data Set B',data:[1,2,3,4,4,5,5,5,5,6,6,7,8,9,10,11],color:'#f59e0b'}],
    xLabel:'Value' },
  'bbpt11_Math_13': { type:'chartjs', chartType:'bar',
    labels:['0–5','5–10','10–15','15–20','20–25','25–30'],
    datasets:[{label:'Number of players',data:[18,14,9,5,3,1],backgroundColor:'#4f8ef7'}],
    xLabel:'Number of points', yLabel:'Number of players', title:'Data Set A — Points per Player (n=50)' },
  'bbpt7_Math_26': { type:'chartjs', chartType:'scatter',
    datasets:[
      {label:'Data',data:[{x:1,y:2},{x:2,y:3},{x:3,y:5},{x:4,y:6},{x:5,y:8},{x:6,y:9},{x:7,y:11},{x:8,y:12},{x:9,y:14},{x:10,y:15}],backgroundColor:'#4f8ef7',pointRadius:5},
      {label:'Line of best fit',data:[{x:0,y:1},{x:10,y:21}],type:'line',borderColor:'#ef4444',borderWidth:2,pointRadius:0,fill:false}
    ], xLabel:'x', yLabel:'y' },
  'bbpt4_Math_4': { type:'chartjs', chartType:'bar',
    labels:['1','2','3','4','5','6','7','8','9','10'],
    datasets:[{label:'Cans collected',data:[32,55,48,40,38,46,52,44,36,28],backgroundColor:'#4f8ef7'}],
    xLabel:'Group', yLabel:'Number of cans' },
  'bbpt11_Math_3': { type:'chartjs', chartType:'dotplot',
    datasets:[{label:'Sea star diameters (inches)',data:[3,4,4,5,5,5,6,6,6,6,7,7,7,8,8,9],color:'#4f8ef7'}],
    xLabel:'Diameter (inches)', title:'Sea Star Diameters in Tide Pools' },
  // RW bar/line charts
  'bbpt1_RW_10': { type:'chartjs', chartType:'line',
    labels:['-14000','-13000','-12000','-11000','-10000','-9000','-8000'],
    datasets:[
      {label:'Alboran Sea',data:[2,3,5,8,6,3,2],borderColor:'#4f8ef7',backgroundColor:'rgba(79,142,247,0.1)',tension:0.4},
      {label:'Mauritanian coast',data:[3,3,4,4,4,5,5],borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,0.1)',tension:0.4,borderDash:[5,5]}
    ], xLabel:'Years ago', yLabel:'Mn/Ca ratio (higher = lower oxygen)', title:'Manganese-to-Calcium Ratio Over Time' },
  'bbpt3_RW_15': { type:'chartjs', chartType:'line',
    labels:['1 (Strong Dem)','2','3','4 (Indep)','5','6','7 (Strong Rep)'],
    datasets:[
      {label:'High information',data:[95,90,75,65,75,90,95],borderColor:'#4f8ef7',backgroundColor:'rgba(79,142,247,0.1)',tension:0.4},
      {label:'Low information',data:[70,60,45,35,45,60,70],borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,0.1)',tension:0.4,borderDash:[5,5]}
    ], xLabel:'Voters\' political orientation', yLabel:'Probability of voting (%)', title:'Political Information, Orientation, and Probability of Voting' },
  'bbpt8_RW_8': { type:'chartjs', chartType:'line',
    labels:['1 (Strong Dem)','2','3','4 (Indep)','5','6','7 (Strong Rep)'],
    datasets:[
      {label:'High information',data:[95,90,75,65,75,90,95],borderColor:'#4f8ef7',backgroundColor:'rgba(79,142,247,0.1)',tension:0.4},
      {label:'Low information',data:[70,60,45,35,45,60,70],borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,0.1)',tension:0.4,borderDash:[5,5]}
    ], xLabel:'Voters\' political orientation', yLabel:'Probability of voting (%)', title:'Political Information, Orientation, and Probability of Voting' },
  'bbpt4_RW_10': { type:'chartjs', chartType:'bar',
    labels:['California','Wisconsin','Iowa','Pennsylvania','New York','Washington'],
    datasets:[{label:'Number of organic farms (2016)',data:[2700,1300,1300,1250,750,700],backgroundColor:'#4f8ef7'}],
    xLabel:'State', yLabel:'Number of organic farms', title:'US States with the Greatest Number of Organic Farms, 2016' },
  'bbpt5_RW_11': { type:'chartjs', chartType:'line',
    labels:['Month 1','Month 2','Month 3'],
    datasets:[
      {label:'Yellowstone',data:[1050,1100,900],borderColor:'#4f8ef7',backgroundColor:'rgba(79,142,247,0.1)',tension:0.3},
      {label:'Grand Canyon',data:[700,650,600],borderColor:'#ef4444',backgroundColor:'rgba(239,68,68,0.1)',tension:0.3},
      {label:'Rocky Mountain',data:[800,850,750],borderColor:'#10b981',backgroundColor:'rgba(16,185,129,0.1)',tension:0.3},
      {label:'Zion',data:[500,480,450],borderColor:'#f59e0b',backgroundColor:'rgba(245,158,11,0.1)',tension:0.3}
    ], xLabel:'Month (peak season)', yLabel:'Recreation visits (thousands)', title:'National Park Visits During Peak Season, 2021' },
  'bbpt7_RW_10': { type:'chartjs', chartType:'bar',
    labels:['Region 1\n1970–2000','Region 1\n2000–2014','Region 2\n1970–2000','Region 2\n2000–2014'],
    datasets:[
      {label:'Urban population growth',data:[70,40,80,55],backgroundColor:'#4f8ef7'},
      {label:'GDP per capita growth',data:[30,60,20,45],backgroundColor:'#f59e0b'}
    ], xLabel:'Region and time period', yLabel:'Growth (%)', title:'Urban Land Expansion (ULE) Growth by Region and Period' },
  'bbpt7_RW_11': { type:'chartjs', chartType:'line',
    labels:['1','2','3','4','5','6'],
    datasets:[
      {label:'Admirable-trait candidates',data:[85,82,78,75,72,68],borderColor:'#4f8ef7',backgroundColor:'rgba(79,142,247,0.1)',tension:0.3},
      {label:'Ignoble-trait candidates',data:[40,42,45,50,60,75],borderColor:'#ef4444',backgroundColor:'rgba(239,68,68,0.1)',tension:0.3,borderDash:[5,5]}
    ], xLabel:'Participants\' ignoble-trait score (1=least, 6=most)', yLabel:'Candidate likability rating', title:'Candidate Likability vs. Participants\' Ignoble-Trait Score' },
  'bbpt11_RW_10': { type:'chartjs', chartType:'bar',
    labels:['Mammals','Birds','Insects'],
    datasets:[{label:'% of drawings containing animal group',data:[80,40,35],backgroundColor:['#4f8ef7','#10b981','#f59e0b']}],
    xLabel:'Animal group', yLabel:'Percent of drawings (%)', title:'Percent of Drawings Containing Each Animal Group' },
  'bbpt5_RW_12': { type:'chartjs', chartType:'bar',
    labels:['10–20%','20–30%','30–40%','40–50%','50–60%','60–70%','70–80%','80–90%','90–100%'],
    datasets:[
      {label:'Escaping predation',data:[1,2,3,5,8,10,7,4,2],backgroundColor:'#4f8ef7'},
      {label:'Pursuing prey',data:[3,6,9,11,7,4,2,1,0],backgroundColor:'#f59e0b'}
    ], xLabel:'Percent of maximal speed used', yLabel:'Number of lizard species', title:'Lizard Species by Percent of Maximal Speed Used' },
};
let n5=0;
for(const[id,graph]of Object.entries(GRAPHS)){
  const q=findQ(id);
  if(q&&JSON.stringify(q.graph)!==JSON.stringify(graph)){q.graph=graph;n5++;}
}
console.log(`  Applied ${n5} graph updates`); totalFixed+=n5;

// ── Step 6: Apply table data ───────────────────────────────────────────────
console.log('Step 6: Applying table data...');
const TABLES = {
  'bbpt6_Math_19': `Genre Distribution (n=150 moviegoers):\n| Genre   | Under 30 | 30 or older | Total |\n|---------|----------|-------------|-------|\n| Action  |    18    |     32      |  50   |\n| Comedy  |    27    |     33      |  60   |\n| Drama   |    15    |     25      |  40   |\n| Total   |    60    |     90      | 150   |`,
  'bbpt3_Math_8':  `Genre Distribution (n=150 moviegoers):\n| Genre   | Under 18 | 18-34 | 35 or older | Total |\n|---------|----------|-------|-------------|-------|\n| Action  |    12    |  18   |     20      |  50   |\n| Comedy  |    10    |  21   |     29      |  60   |\n| Drama   |     8    |  21   |     11      |  40   |\n| Total   |    30    |  60   |     60      | 150   |`,
  'bbpt11_Math_10': `Sandwich Choices (n=50 children):\n| Type of Sandwich | Number of Children |\n|------------------|--------------------||\n| Vegetarian       |         1          |\n| Turkey           |         8          |\n| Ham              |        15          |\n| Peanut Butter    |        26          |\n| Total            |        50          |`,
  'bbpt4_Math_5':  `x  | f(x)\n---|-----\n 0 |  14\n 1 |  20\n 2 |  32`,
  'bbpt4_Math_11': `x  | f(x)\n---|-----\n 0 | -28\n 1 | -25\n 2 | -22\n 3 | -19`,
  'bbpt7_Math_4':  `x  | g(x)\n---|------\n 0 |   3\n 1 |   6\n 2 |  12\n 3 |  24`,
  'bbpt8_RW_9': `Estimates of Tyrannosaurid Bite Force\n\n| Study | Year | Estimation method | Approximate bite force (newtons) |\n|-------|------|-------------------|----------------------------------|\n| Meers | 2002 | body-mass scaling | 183,000 |\n| Gignac and Erickson | 2017 | tooth-bone interaction analysis | 8,000 |\n| Cost et al. | 2019 | muscular and skeletal modeling | 35,000 |\n| Bates and Falkingham | 2012 | muscular and skeletal modeling | 35,000 |`,
  'bbpt10_RW_12': `[Table data not available — this question references employment data by sector from the original PDF.]`,
  'bbpt2_Math_9':  `Value | Frequency (Set A) | Frequency (Set B)\n------|-------------------|------------------\n  1   |         3         |         1\n  2   |         6         |         5\n  3   |         9         |        15\n  4   |         6         |         5\n  5   |         3         |         1\nTotal |        27         |        27`,
};
const TABLE_NOTE = '[Table data not available — this question references a data table from the original PDF. The passage context should provide enough information to answer the question.]';
const TABLE_NOTE_IDS = ['bbpt10_RW_10','bbpt10_RW_12','bbpt11_RW_12','bbpt5_RW_10','bbpt6_RW_13','bbpt7_RW_5','bbpt8_RW_5','bbpt9_RW_5','bbpt4_RW_9','bbpt6_RW_8','bbpt7_RW_8','bbpt8_RW_12','bbpt9_RW_7'];
let n6=0;
for(const[id,data]of Object.entries(TABLES)){const q=findQ(id);if(q&&q.tableData!==data){q.tableData=data;n6++;}}
for(const id of TABLE_NOTE_IDS){const q=findQ(id);if(q&&!q.tableData){q.tableData=TABLE_NOTE;n6++;}}
console.log(`  Applied ${n6} table data updates`); totalFixed+=n6;

// ── Step 7: Scan for remaining garbage ────────────────────────────────────
console.log('Step 7: Scanning for remaining garbage...');
const GARBAGE=[/SSS SSS|9898989|UH#4H|PT TTT|EEE eee/,/[|]{3,}/,/[@#]{3,}/,/»|——\.\.|9090909/,/\bae ee\b|\bss ss\b/i,/([A-Za-z])\1{4,}/];
const remaining=[];
each(q=>{
  for(const[f,v]of Object.entries({text:q.text||'',passage:q.passage||''}))
    for(const pat of GARBAGE)if(pat.test(v)){remaining.push(`${q.id}[${f}]`);break;}
});
if(remaining.length){console.log(`  ⚠ ${remaining.length} still have garbage:`);remaining.forEach(r=>console.log('    '+r));}
else console.log('  ✓ No garbage patterns found');

// ── Step 8: Check for split choices needing Gemini fix ────────────────────
console.log('Step 8: Checking for split choices...');
let splitCount=0;
each(q=>{ if(!q.spr&&!q.choicesFixed&&Object.keys(q.choices||{}).length>0&&Object.keys(q.choices||{}).length<4)splitCount++; });
if(splitCount>0) console.log(`  ⚠ ${splitCount} questions have incomplete choices — run: node fix_split_choices.js`);
else console.log('  ✓ No split choices detected');

// ── Step 9: Coverage report ───────────────────────────────────────────────
console.log('\nStep 9: Coverage report...');
const total=count(()=>true), withAnswer=count(q=>q.answer), withExp=count(q=>q.explanation);
const withGraph=count(q=>q.graph), withTable=count(q=>q.tableData), nullAnswer=count(q=>!q.answer);
const choicesFixed=count(q=>q.choicesFixed);
console.log(`  Total:            ${total}`);
console.log(`  With answer:      ${withAnswer} (${Math.round(withAnswer/total*100)}%)`);
console.log(`  With explanation: ${withExp} (${Math.round(withExp/total*100)}%)`);
console.log(`  With graph:       ${withGraph}`);
console.log(`  With table:       ${withTable}`);
console.log(`  Choices fixed:    ${choicesFixed}`);
console.log(`  No answer:        ${nullAnswer}`);

save();
console.log(`\n✓ Saved question_bank.json (${totalFixed} total fixes applied)`);
console.log('\nNext steps after rebuild:');
console.log('  1. node clean_question_bank.js       ← this script (always first)');
console.log('  2. node generate_explanations.js     (new questions only, Groq)');
console.log('  3. node fix_split_choices.js          (when Gemini available — fixes split OCR choices)');
console.log('  4. node mark_all_fixed.js             (marks all complete choices as done)');
console.log('  5. node infer_answers.js              (infers missing MCQ answers via Gemini)');
console.log('  6. node _full_audit.js                (comprehensive audit)');
console.log('  7. node _deep_audit.js                (exhaustive passage/text/choice audit)');
console.log('  8. node _answer_audit.js              (structural answer audit)');
console.log('  9. node _answer_sense_check.js        (semantic answer audit — if issues: node _regen_explanations.js)');
console.log(' 10. node _comprehensive_audit.js       (full quality: truncation, placeholders, corruption)');
console.log(' 11. git add question_bank.json && .\\deploy.ps1');
console.log('     NOTE: server.js callGemini uses gemini-3.5-flash (NOT 3.8-flash which is 503)');
console.log('     NOTE: public/index.html explain overlay fixed for mobile (overflow, timeout, cached path)');
if(remaining.length) console.log('  ⚠ Manual review of flagged questions above required before deploy');
