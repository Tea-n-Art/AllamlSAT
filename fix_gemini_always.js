const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

// Replace the conditional Gemini link with always-on
const idx = s.indexOf('const isFallback = !llmReply;');
const end = s.indexOf('res.json({ reply, ai: !!llmReply,', idx) + 200;
const block = s.slice(idx, end);
console.log('Found block:', JSON.stringify(block.slice(0,100)));

const newBlock = "// Always offer Gemini for deeper exploration\n  res.json({ reply, ai: !!llmReply, geminiUrl: 'https://gemini.google.com/app', geminiPrompt: geminiPrompt });";
s = s.slice(0, idx) + newBlock + s.slice(s.indexOf('\n', end));
fs.writeFileSync('server.js', s);
console.log('done');
