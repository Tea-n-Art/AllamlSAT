const qb = require('./question_bank.json');
let total=0, dup=0, garbage=0, longChoice=0;
const garbageSamples = [];
for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) {
      total++;
      const isDup = q.text && q.text.length > 500;
      const isGarbage = q.text && /EEE|eee|\{By|landu|\|re\s*\[|@ [A-Z]only|ae [A-Z]/.test(q.text);
      if (isDup) dup++;
      if (isGarbage) { garbage++; if (garbageSamples.length < 3) garbageSamples.push({id:q.id, len:q.text.length, snippet:q.text.slice(0,120)}); }
      if (Array.isArray(q.choices) && q.choices.some(c => c && c.length > 200)) longChoice++;
    }
  }
}
console.log('total:', total, '| long text (>500):', dup, '| garbage patterns:', garbage, '| long choices:', longChoice);
console.log('\nSamples:');
garbageSamples.forEach(s => console.log(s.id, 'len:', s.len, '\n', s.snippet, '\n'));
