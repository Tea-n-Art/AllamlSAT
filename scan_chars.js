const fs = require('fs');
const qb = require('./question_bank.json');

const problems = [];

for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) {
      const fields = [
        ['text', q.text || ''],
        ['passage', q.passage || ''],
        ...Object.entries(q.choices || {}).map(([k,v]) => ['choice_'+k, v||''])
      ];
      for (const [field, val] of fields) {
        for (let i = 0; i < val.length; i++) {
          const c = val.charCodeAt(i);
          // Flag: control chars (except \n\t), C1 controls, backtick, replacement char
          if ((c < 32 && c !== 9 && c !== 10 && c !== 13) || 
              (c >= 128 && c <= 159) || 
              c === 96 || c === 65533) {
            problems.push({ id: q.id, field, char: c, hex: c.toString(16), context: JSON.stringify(val.slice(Math.max(0,i-15), i+20)) });
            break;
          }
        }
        // Also flag common OCR mojibake patterns
        const mojibake = val.match(/â€[™œ""]|Ã[©àèê]|¢|¬|â€¦|â€"|â€˜|â€™/g);
        if (mojibake) {
          problems.push({ id: q.id, field, char: 'mojibake', hex: mojibake[0], context: JSON.stringify(val.slice(0,80)) });
        }
        // Flag em-dash OCR artifacts
        const artifacts = val.match(/[—–].*[—–]/g);
        if (artifacts) {
          // Only flag if looks like OCR garbage (multiple dashes in short span)
        }
      }
    }
  }
}

if (problems.length === 0) {
  console.log('No invalid characters found in question bank.');
} else {
  console.log(problems.length + ' issues found:');
  problems.forEach(p => console.log(p.id, p.field, 'char:', p.hex, p.context));
}
