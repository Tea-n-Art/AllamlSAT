const fs = require('fs');
const b = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

function fixNotation(text) {
  if (!text) return text;
  return text
    // LaTeX operators
    .replace(/\\le\b/g, '≤').replace(/\\ge\b/g, '≥')
    .replace(/\\neq\b/g, '≠').replace(/\\approx\b/g, '≈')
    .replace(/\\times\b/g, '×').replace(/\\cdot\b/g, '·')
    .replace(/\\div\b/g, '÷').replace(/\\pm\b/g, '±')
    .replace(/\\infty\b/g, '∞').replace(/\\pi\b/g, 'π')
    .replace(/\\alpha\b/g, 'α').replace(/\\beta\b/g, 'β')
    .replace(/\\theta\b/g, 'θ').replace(/\\Delta\b/g, 'Δ')
    // LaTeX fractions: \frac{a}{b} → a/b
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    // LaTeX sqrt: \sqrt{x} → √x, \sqrt{x²} → √(x²)
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\sqrt\b/g, '√')
    // LaTeX superscripts: x^{2} → x², x^2 → x²
    .replace(/\^{2}/g, '²').replace(/\^2\b/g, '²')
    .replace(/\^{3}/g, '³').replace(/\^3\b/g, '³')
    .replace(/\^{n}/g, 'ⁿ').replace(/\^{x}/g, 'ˣ')
    .replace(/\^\{([^}]+)\}/g, '^$1')
    // Remove dollar sign math delimiters but keep content
    .replace(/\$([^$]+)\$/g, '$1')
    .replace(/\$/g, '')
    // Clean up double backslashes
    .replace(/\\\\/g, '')
    // Fix remaining single backslashes before letters
    .replace(/\\([a-zA-Z]+)/g, '$1')
    // Superscript ? artifacts (cm? → cm²)
    .replace(/cm\?/g, 'cm²').replace(/cm"/g, 'cm²')
    .replace(/x\?(?=\s|$|[^a-zA-Z])/g, 'x²')
    .replace(/a\?(?=\s|$|[^a-zA-Z])/g, 'a²')
    // Clean up extra spaces
    .replace(/\s+/g, ' ').trim();
}

let fixedQ = 0, fixedC = 0, fixedP = 0;

Object.values(b).forEach(t => {
  Object.values(t.modules).forEach(qs => {
    qs.forEach(q => {
      const origText = q.text;
      const origPassage = q.passage;
      q.text = fixNotation(q.text);
      if (q.text !== origText) fixedQ++;
      if (q.passage) {
        q.passage = fixNotation(q.passage);
        if (q.passage !== origPassage) fixedP++;
      }
      Object.keys(q.choices).forEach(k => {
        const orig = q.choices[k];
        q.choices[k] = fixNotation(q.choices[k]);
        if (q.choices[k] !== orig) fixedC++;
      });
    });
  });
});

fs.writeFileSync('question_bank.json', JSON.stringify(b, null, 2));
console.log('Fixed question text:', fixedQ);
console.log('Fixed passages:', fixedP);
console.log('Fixed choices:', fixedC);
console.log('Total fields fixed:', fixedQ + fixedP + fixedC);
