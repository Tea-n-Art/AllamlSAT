const fs = require('fs');
const qb = require('./question_bank.json');

const file = process.argv[2] || 'sat_explanations_batch1.md';
const raw = fs.readFileSync(file, 'utf8');

// Build lookup
const lookup = {};
for (const t of Object.values(qb)) {
  for (const mods of Object.values(t.modules)) {
    for (const q of mods) lookup[q.id] = q;
  }
}

const blocks = raw.split(/\n---+\n/).filter(b => b.trim());
let ok = 0, warnings = [], errors = [];

for (const block of blocks) {
  const idMatch = block.match(/ID:\s*(bbpt\w+)/i);
  if (!idMatch) { errors.push('Block missing ID: ' + block.slice(0,40)); continue; }
  const id = idMatch[1].trim();

  if (!lookup[id]) { errors.push('ID not in question bank: ' + id); continue; }

  const expMatch = block.match(/EXPLANATION:\s*([\s\S]+?)(?=\nGRAPH:|\s*$)/i);
  if (!expMatch || expMatch[1].trim().length < 20) { errors.push('Missing/short explanation: ' + id); continue; }

  const exp = expMatch[1].trim();

  // Check ends with the required phrase
  if (!exp.includes('Feel free to ask me any follow-up questions in the chat!')) {
    warnings.push('Missing closing phrase: ' + id);
  }

  // Check for markdown inside explanation
  if (/\*\*|#{1,3}\s|\n-\s/.test(exp)) {
    warnings.push('Contains markdown formatting: ' + id);
  }

  // Check length
  const words = exp.split(/\s+/).length;
  if (words > 300) warnings.push('Long explanation (' + words + ' words): ' + id);
  if (words < 30) warnings.push('Very short explanation (' + words + ' words): ' + id);

  // Check if answer mentioned
  const q = lookup[id];
  if (q.answer && !exp.includes(q.answer)) {
    warnings.push('Correct answer ' + q.answer + ' not mentioned: ' + id);
  }

  ok++;
}

console.log('=== Validation Report: ' + file + ' ===');
console.log('Valid entries:', ok);
console.log('Errors:', errors.length);
console.log('Warnings:', warnings.length);
if (errors.length) { console.log('\nERRORS:'); errors.forEach(e => console.log('  ✗', e)); }
if (warnings.length) { console.log('\nWARNINGS:'); warnings.forEach(w => console.log('  ⚠', w)); }
if (!errors.length && !warnings.length) console.log('\n✓ All good — safe to import!');
else if (!errors.length) console.log('\n✓ No errors — warnings are minor, safe to import.');
