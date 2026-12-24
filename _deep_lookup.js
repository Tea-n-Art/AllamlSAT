// _deep_lookup.js — look up OCR for all flagged questions
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`, 'i').test(f)); }
function around(text, str, b = 300, a = 1200) { const i = text.indexOf(str); return i < 0 ? null : text.slice(Math.max(0, i - b), i + a); }

const targets = [
  { id: 'bbpt3_RW_12', test: 3, sec: 'R&W', search: 'Political scientists' },
  { id: 'bbpt5_RW_9',  test: 5, sec: 'R&W', search: 'temperature change' },
  { id: 'bbpt5_RW_16', test: 5, sec: 'R&W', search: 'Boston Saloon' },
  { id: 'bbpt5_RW_17', test: 5, sec: 'R&W', search: 'Milkmaid' },
  { id: 'bbpt6_RW_6',  test: 6, sec: 'R&W', search: 'Chicano movement' },
  { id: 'bbpt6_RW_7',  test: 6, sec: 'R&W', search: 'Bosco Verticale' },
  { id: 'bbpt6_RW_16', test: 6, sec: 'R&W', search: 'pinhole camera' },
  { id: 'bbpt6_RW_17', test: 6, sec: 'R&W', search: 'Jacques-Louis David' },
  { id: 'bbpt6_RW_18', test: 6, sec: 'R&W', search: 'Sophie Calle' },
  { id: 'bbpt6_RW_19', test: 6, sec: 'R&W', search: 'Richard' },
  { id: 'bbpt6_RW_20', test: 6, sec: 'R&W', search: 'Byropsis' },
  { id: 'bbpt6_RW_21', test: 6, sec: 'R&W', search: 'Moana' },
  { id: 'bbpt6_RW_25', test: 6, sec: 'R&W', search: 'researching a topic' },
  { id: 'bbpt9_RW_24', test: 9, sec: 'R&W', search: 'researching a topic' },
  { id: 'bbpt10_RW_6', test: 10, sec: 'R&W', search: '' },
  { id: 'bbpt7_Math_14', test: 7, sec: 'Math', search: 'gt + ky' },
];

for (const t of targets) {
  const fname = getFile(t.test, t.sec);
  if (!fname) { console.log(`\n${t.id}: FILE NOT FOUND`); continue; }
  const text = fs.readFileSync(path.join(OCR_DIR, fname), 'utf8');
  const ctx = t.search ? around(text, t.search) : null;
  console.log(`\n${'='.repeat(60)}`);
  console.log(`${t.id}`);
  if (ctx) console.log(ctx);
  else {
    // For bbpt10_RW_6 find question 6
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (/^6\s*[|(\[]/.test(lines[i])) {
        const leftStart = (() => { for (let j = i - 1; j >= Math.max(0, i - 60); j--) if (/--- LEFT ---/.test(lines[j])) return j; return -1; })();
        if (leftStart >= 0) console.log('LEFT:\n' + lines.slice(leftStart, leftStart + 30).join('\n'));
        console.log('RIGHT:\n' + lines.slice(i, i + 20).join('\n'));
        break;
      }
    }
  }
}
