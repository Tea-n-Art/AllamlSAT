const fs = require('fs');

// Read as buffer, convert to string
let content = fs.readFileSync('question_bank.json', 'utf8');

// These are UTF-8 sequences that got double-encoded (UTF-8 read as Latin-1 then re-encoded)
const fixes = [
  ['\u00e2\u0080\u0099', "'"],   // â€™ → '
  ['\u00e2\u0080\u0098', "'"],   // â€˜ → '
  ['\u00e2\u0080\u009c', '"'],   // â€œ → "
  ['\u00e2\u0080\u009d', '"'],   // â€  → "
  ['\u00e2\u0080\u0094', '—'],   // â€" → —
  ['\u00e2\u0080\u0093', '–'],   // â€" → –
  ['\u00e2\u0080\u00a6', '...'], // â€¦ → ...
  ['\u00c3\u00a9', 'é'],         // Ã© → é
  ['\u00c3\u00a8', 'è'],         // Ã¨ → è
  ['\u00c3\u00a0', 'à'],         // Ã  → à
  ['\u00c3\u00a2', 'â'],         // Ã¢ → â
  ['\u00c3\u00ae', 'î'],         // Ã® → î
  ['\u00c3\u00b4', 'ô'],         // Ã´ → ô
  ['\u00c3\u00bb', 'û'],         // Ã» → û
  ['\u00c3\u00a7', 'ç'],         // Ã§ → ç
  ['\u00c3\u00b1', 'ñ'],         // Ã± → ñ
  ['\u00c3\u00a1', 'á'],         // Ã¡ → á
  ['\u00c3\u00b3', 'ó'],         // Ã³ → ó
  ['\u00c3\u00ba', 'ú'],         // Ã º → ú
  ['\u00c3\u00ad', 'í'],         // Ã­ → í
  ['\u00c2\u00a9', '©'],         // Â© → ©
  ['\u00c2\u00ae', '®'],         // Â® → ®
  ['\u00c2\u00b0', '°'],         // Â° → °
  ['\u00c2\u00b7', '·'],         // Â· → ·
  ['\u00c2\u00a3', '£'],         // Â£ → £
  ['\u00c2\u00a0', ' '],         // Â  → space
  ['\u00c3\u0083', 'Ã'],         // ÃÃ → Ã (avoid double-fix)
];

let count = 0;
for (const [from, to] of fixes) {
  const before = content.length;
  while (content.includes(from)) {
    content = content.replace(from, to);
    count++;
  }
}

fs.writeFileSync('question_bank.json', content, 'utf8');
console.log('Fixed', count, 'mojibake instances');

// Verify
const remaining = (content.match(/\u00e2\u0080|\u00c3\u00a9|\u00c3\u00a8/g)||[]).length;
console.log('Remaining mojibake sequences:', remaining);
