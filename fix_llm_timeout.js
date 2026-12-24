const fs = require('fs');
let s = fs.readFileSync('server.js', 'utf8');

// Add 20s timeout wrapper to callLLM
const oldLLM = s.slice(s.indexOf('async function callLLM'), s.indexOf('\nconst app = express'));
const newLLM = `async function callLLM(system, user) {
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('LLM timeout')), 20000));
  async function _call() {
    if (GEMINI_API_KEY) {
      try { return await callGemini(system, user); } catch (e) { console.error('Gemini error:', e.message); }
    }
    if (GROQ_API_KEY) {
      try { return await callGroq(system, user); } catch (e) { console.error('Groq error:', e.message); }
    }
    try { return await callOllama(system, user); } catch (e) { console.error('Ollama error:', e.message); }
    return null;
  }
  try { return await Promise.race([_call(), timeout]); } catch(e) { console.error('callLLM:', e.message); return null; }
}
`;

s = s.replace(oldLLM, newLLM);
fs.writeFileSync('server.js', s);
console.log('done');
