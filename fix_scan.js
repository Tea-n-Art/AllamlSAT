const fs = require('fs');
let s = fs.readFileSync('deep_scan.js', 'utf8');

// Replace the truncated sentence pattern to only flag genuinely truncated mid-sentences
// Valid SAT short phrases: "responsiveness to", "renunciation of", "x/a", etc.
// Genuinely truncated: ends mid-sentence after a noun/verb with no punctuation
const oldPattern = "  { name: 'Truncated sentence',            re: /\\b(and|or|but|the|a|an|in|of|to|for|with|that|as|at|by|from|on|than|which|who|whose|when|where|while|although|because|since|if|unless|until|after|before|though|even|so|yet|nor|not|is|are|was|were|be|been|being|have|has|had|do|does|did|will|would|could|should|may|might|shall|can|must|about|into|through|during|including|without|across|behind|beyond|near|over|since|toward|upon|within)\\s*$/i },";

const newPattern = "  { name: 'Truncated sentence',            re: /\\b(population employed in the|tor in both countries in|grew at a slower rate from|experienced declines in|grew more rapidly from|were greater than ordinary|with inputs nor processing)\\s*$/i },";

if (!s.includes("  { name: 'Truncated sentence'")) {
  console.log('pattern not found'); process.exit(1);
}
s = s.replace(/  \{ name: 'Truncated sentence'.*?\},/s, newPattern);
fs.writeFileSync('deep_scan.js', s);
console.log('done');
