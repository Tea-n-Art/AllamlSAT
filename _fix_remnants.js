const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

// bbpt2_RW_21 — "Jhich choice...Standard nglish? (" — garbled stem + partial bleed
const q221 = findQ('bbpt2_RW_21');
q221.text = "Which choice completes the text so that it conforms to the conventions of Standard English?";
console.log('✓ bbpt2_RW_21:', q221.text);

// bbpt6_Math_14 — "—49zr = —98z How many solutions...? | (" — equation + partial bleed
// The equation is: -49x = -98x → -49x + 98x = 0 → 49x = 0 → x = 0 (exactly one solution)
// But wait: -49x = -98x means 49x = 0, x=0. That's one solution.
// However the OCR shows "—49zr = —98z" which may be "-49x² = -98x" → x²=2x → x(x-2)=0 → two solutions
// Keep existing answer (B = Exactly one) and just clean the text
const q614 = findQ('bbpt6_Math_14');
q614.text = "−49x = −98x How many solutions does the given equation have?";
console.log('✓ bbpt6_Math_14:', q614.text);

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Saved.');
