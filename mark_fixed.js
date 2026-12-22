// mark_fixed.js — marks questions whose choices no longer look split/truncated
// so fix_split_choices.js skips them on re-run
const fs = require('fs');
const qb = require('./question_bank.json');

const SPLIT_PATTERN = /split.*OCR|OCR.*split|Choice.*fragment|fragment.*Choice|truncated.*OCR|OCR.*truncated|split across|split by OCR|garbled.*choice|choice.*garbled/i;

// A choice looks truncated if it ends with a preposition/article/conjunction
const TRUNCATED = /\b(and|or|but|the|a|an|in|of|to|for|with|that|as|at|by|from|on|than|which|who|whose|when|where|while|although|because|since|if|unless|until|after|before|though|even|so|yet|nor|not|is|are|was|were|be|been|being|have|has|had|do|does|did|will|would|could|should|may|might|shall|can|must|about|into|through|during|including|without|across|behind|beyond|plus|except|up|out|around|down|off|above|below|between|among|against|along|following|across|behind|beyond|near|over|since|toward|upon|within)\s*$/i;

let marked = 0, stillNeed = 0;

for (const t of Object.values(qb))
  for (const mods of Object.values(t.modules))
    for (const q of mods) {
      if (!q.explanation || !SPLIT_PATTERN.test(q.explanation)) continue;
      if (q.choicesFixed) continue;
      
      // Check if choices still look truncated
      const choiceVals = Object.values(q.choices || {});
      const hasTruncated = choiceVals.some(v => v && TRUNCATED.test(v.trim()));
      
      if (!hasTruncated && choiceVals.length >= 4) {
        // Choices look complete — mark as fixed
        q.choicesFixed = true;
        marked++;
      } else {
        stillNeed++;
      }
    }

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('Marked as fixed:', marked);
console.log('Still need fixing:', stillNeed);
