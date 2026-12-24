// Load .env then run
require('fs').readFileSync('C:\\BetterNotesDBA\\.env','utf8').split('\n').forEach(l=>{const[k,...v]=l.split('=');if(k&&v.length)process.env[k.trim()]=v.join('=').trim();});
require('./_regen_explanations.js');
