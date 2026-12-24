const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

// 1. Increase max_tokens from 512 to 1024
s = s.replace('      max_tokens: 512', '      max_tokens: 1024');

// 2. Fix Gemini URL — just open gemini.google.com/app, send prompt as separate field
s = s.replace(
  "  const geminiPrompt = encodeURIComponent(buildGeminiPrompt());\n\n  const geminiUrl = 'https://gemini.google.com/app?q=' + geminiPrompt;",
  "  const geminiPrompt = buildGeminiPrompt();"
);
s = s.replace(
  "  res.json({ reply, ai: !!llmReply, geminiUrl: sendGeminiLink ? geminiUrl : null });",
  "  res.json({ reply, ai: !!llmReply, geminiUrl: sendGeminiLink ? 'https://gemini.google.com/app' : null, geminiPrompt: sendGeminiLink ? geminiPrompt : null });"
);

fs.writeFileSync('server.js', s);
console.log('server.js done');
