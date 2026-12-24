const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

s = s.replace(
  "        return res.json({ reply: q.explanation, ai: true, cached: true });",
  "        const cachedGeminiPrompt = 'I am studying for the SAT. Please provide a deeper explanation for this question:\\n\\n' + (context.questionText || '') + (context.choices ? '\\nChoices: ' + Object.entries(context.choices).map(([k,v])=>k+') '+v).join(' | ') : '') + (context.correct ? '\\nCorrect answer: ' + context.correct : '');\n        return res.json({ reply: q.explanation, ai: true, cached: true, geminiUrl: 'https://gemini.google.com/app', geminiPrompt: cachedGeminiPrompt });"
);

fs.writeFileSync('server.js', s);
console.log('done');
