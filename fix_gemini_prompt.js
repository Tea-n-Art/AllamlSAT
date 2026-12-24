const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');
s = s.replace(
  "  const geminiPrompt = encodeURIComponent(buildGeminiPrompt());\n  const geminiUrl = 'https://gemini.google.com/app?q=' + geminiPrompt;\n\n  // Always offer Gemini for deeper exploration\n  res.json({ reply, ai: !!llmReply, geminiUrl: 'https://gemini.google.com/app', geminiPrompt: geminiPrompt });",
  "  const geminiPrompt = buildGeminiPrompt();\n\n  // Always offer Gemini link for deeper exploration\n  res.json({ reply, ai: !!llmReply, geminiUrl: 'https://gemini.google.com/app', geminiPrompt });"
);
fs.writeFileSync('server.js', s);
console.log('done');
console.log(s.slice(s.indexOf('const geminiPrompt'), s.indexOf('const geminiPrompt')+150));
