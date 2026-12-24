const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

// 1. Remove the cached explanation short-circuit for chat panel
// (it should only serve cached for isExplainRequest, not general chat)
const oldCached = `  // Serve cached explanation if student is asking about the current question\n\n  if (context && context.questionId && !context.isExplainRequest) {\n    const isAskingAboutQuestion = /explain|why|how|what|correct|wrong|answer|choice|option|step|solve|work|understand|confused|help/i.test(message) && message.length < 200;\n    if (isAskingAboutQuestion) {\n      const q = Object.values(_questionBank).flatMap(t => Object.values(t.modules).flat()).find(q => q.id === context.questionId);\n      if (q && q.explanation) {\n        return res.json({ reply: q.explanation, ai: true, cached: true });\n      }\n    }\n  }`;

if (!s.includes(oldCached)) { console.log('cached block not found'); process.exit(1); }
s = s.replace(oldCached, '  // Chat panel always calls LLM for genuine follow-up questions');

// 2. Fix system prompt — remove the "tell them to click Explain" instruction
s = s.replace(
  "    'Keep your response under 150 words. Be direct and focused â€" the student already has the full explanation.\\n' +\n    'If they ask to re-explain the whole question, tell them to click the Explain button instead.\\n\\n' +",
  "    'Be thorough but concise. If asked to walk through a solution, do so step by step.\\n\\n' +"
);

fs.writeFileSync('server.js', s);
console.log('done');
