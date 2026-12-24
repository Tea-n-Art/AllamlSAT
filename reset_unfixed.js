const fs = require('fs');
const qb = require('./question_bank.json');

// A choice is truncated if it ends with a preposition/article/conjunction
const TRUNCATED = /\b(and|or|but|the|a|an|in|of|to|for|with|that|as|at|by|from|on|than|which|who|whose|when|where|while|although|because|since|if|unless|until|after|before|though|even|so|yet|nor|not|is|are|was|were|be|been|being|have|has|had|do|does|did|will|would|could|should|may|might|shall|can|must|about|into|through|during|including|without|across|behind|beyond|near|over|since|toward|upon|within|responsiveness|renunciation|mastery|ambivalence)\s*$/i;

let cleared = 0;
const stillBad = [];

for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (!q.choicesFixed) continue;
      const choiceVals = Object.values(q.choices || {});
      const hasTruncated = choiceVals.some(v => v && TRUNCATED.test(v.trim()));
      if (hasTruncated) {
        delete q.choicesFixed;
        cleared++;
        stillBad.push({ id: q.id, bad: choiceVals.filter(v => v && TRUNCATED.test(v.trim())).slice(0,2) });
      }
    }

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Cleared choicesFixed from', cleared, 'questions that still have truncated choices:');
stillBad.forEach(q => console.log(' ', q.id, '|', q.bad.join(' | ')));
