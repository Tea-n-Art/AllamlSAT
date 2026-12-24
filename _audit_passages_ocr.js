// Look up full passage text from OCR for all flagged questions
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`, 'i').test(f)); }
function around(text, str, b=200, a=1500) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// All flagged IDs with their search terms
const targets = [
  { id:'bbpt1_RW_8',  test:1, search:'electoral consequenc' },
  { id:'bbpt1_RW_11', test:1, search:'Chambi' },
  { id:'bbpt1_RW_12', test:1, search:'Art collectives' },
  { id:'bbpt1_RW_13', test:1, search:'decline in the population' },
  { id:'bbpt1_RW_14', test:1, search:'ethnographers' },
  { id:'bbpt1_RW_16', test:1, search:'social animals' },
  { id:'bbpt2_RW_7',  test:2, search:'fossil evidence' },
  { id:'bbpt2_RW_8',  test:2, search:'aesthetic concept' },
  { id:'bbpt2_RW_9',  test:2, search:'Young Girl' },
  { id:'bbpt2_RW_10', test:2, search:'Maggie Pogue Johnson' },
  { id:'bbpt2_RW_12', test:2, search:'Barbacenia' },
  { id:'bbpt2_RW_13', test:2, search:'Ancestral Puebloans' },
  { id:'bbpt2_RW_15', test:2, search:'sweet potato' },
  { id:'bbpt2_RW_20', test:2, search:'silica glass' },
  { id:'bbpt2_RW_26', test:2, search:'researching a topic' },
  { id:'bbpt5_RW_13', test:5, search:'Poetry.*1919\|Marianne Moore' },
  { id:'bbpt5_RW_15', test:5, search:'moral goodness' },
  { id:'bbpt5_RW_21', test:5, search:'domesticated g' },
  { id:'bbpt6_RW_9',  test:6, search:'extraterrestrial' },
  { id:'bbpt6_RW_10', test:6, search:'Lines Written in Early Spring' },
  { id:'bbpt6_RW_15', test:6, search:'Escoffier' },
  { id:'bbpt7_RW_8',  test:7, search:'Early Earth' },
  { id:'bbpt8_RW_13', test:8, search:'increasing adopt' },
  { id:'bbpt9_RW_10', test:9, search:'Keltner' },
  { id:'bbpt9_RW_25', test:9, search:'researching a topic' },
  { id:'bbpt9_RW_27', test:9, search:'researching a topic' },
];

for (const t of targets) {
  const fname = getFile(t.test, 'R&W');
  if (!fname) { console.log(`\n${t.id}: NO FILE`); continue; }
  const text = fs.readFileSync(path.join(OCR_DIR, fname), 'utf8');
  const ctx = around(text, t.search.replace('\\|.*',''));
  const q = findQ(t.id);
  console.log(`\n=== ${t.id} ===`);
  console.log(`CURRENT: "${(q.passage||'').slice(0,80)}"`);
  if (ctx) {
    // Find the LEFT column content
    const leftMatch = ctx.match(/--- LEFT ---\r?\n([\s\S]*?)(?:College Bored|--- RIGHT ---)/);
    if (leftMatch) console.log(`OCR LEFT:\n${leftMatch[1].trim().slice(0,400)}`);
    else console.log(`OCR CTX:\n${ctx.slice(0,400)}`);
  } else console.log('NOT FOUND IN OCR');
}
