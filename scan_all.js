const fs = require('fs');
const qb = require('./question_bank.json');

const GARBAGE_PATTERNS = [
  /SSS SSS|9898989|UH#4H|PT TTT|EEE eee/,
  /^(rag\]|mal a\]|Al [aA]\]|[a-z]{1,3}\] ed)/,
  /[|]{3,}/,                          // 3+ pipe chars
  /[S]{4,}/,                          // 4+ repeated S
  /\b[a-z]{1,2}\s[a-z]{1,2}\s[a-z]{1,2}\s[a-z]{1,2}\s[a-z]{1,2}\b/, // 5 consecutive 1-2 char words
  /[@#]{3,}/,                         // 3+ @ or # chars
  /»|——\.\.|9090909/,                 // specific garbage sequences
  /\bae ee\b|\bss ss\b/i,             // repeated noise
];

const issues = [];

for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) {
      const fields = {
        text: q.text || '',
        passage: q.passage || '',
        ...Object.fromEntries(Object.entries(q.choices||{}).map(([k,v])=>['choice_'+k, v||'']))
      };
      for (const [field, val] of Object.entries(fields)) {
        for (const pat of GARBAGE_PATTERNS) {
          if (pat.test(val)) {
            issues.push({ id: q.id, field, snippet: val.slice(0,80) });
            break;
          }
        }
      }
    }
  }
}

console.log('Total issues found:', issues.length);
issues.forEach(i => console.log(i.id, '|', i.field, '|', i.snippet));
