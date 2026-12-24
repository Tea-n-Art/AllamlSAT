const fs = require('fs');
const qb = require('./question_bank.json');

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods) if (q.id === id) return q;
}

// bbpt1_RW_9 — Lord Chancellor, choices split across A/B
const q1 = findQ('bbpt1_RW_9');
if (q1) {
  q1.text = 'Based on the text, how does the Lord Chancellor respond to the crowd?';
  q1.choices = {
    A: 'He describes the crowd as being united, even though the crowd clearly appears otherwise.',
    B: 'He asks about the meaning of the crowd\'s shouting, even though he claims to know what the crowd wants.',
    C: 'He indicates a desire to speak to the crowd, even though the crowd has asked to speak to the Sub-Warden.',
    D: 'He expresses sympathy for the crowd\'s demands, even though the crowd\'s shouting annoys him.'
  };
  q1.answer = 'A'; // From explanation: "He describes the crowd as being united, even though the crowd clearly appears otherwise"
  console.log('Fixed bbpt1_RW_9');
}

// bbpt11_Math_20 — polynomial factors, garbage at end of text
const q2 = findQ('bbpt11_Math_20');
if (q2) {
  q2.text = 'For the polynomial function f, the graph of y = f(x) in the xy-plane passes through the points (-5, 0), (1, 0), and (4, 0). Which of the following must be a factor of f(x)?';
  console.log('Fixed bbpt11_Math_20');
}

// bbpt11_RW_10 — shark sponge graph, choices embedded in text
const q3 = findQ('bbpt11_RW_10');
if (q3) {
  q3.text = 'Which choice best describes data from the graph that support the underlined claim?';
  // Choices already correct from the data we read
  console.log('Fixed bbpt11_RW_10 text');
}

// bbpt4_RW_10 — organic farms graph, choices embedded in text
const q4 = findQ('bbpt4_RW_10');
if (q4) {
  q4.text = 'Which choice most effectively uses data from the graph to complete the text?';
  console.log('Fixed bbpt4_RW_10 text');
}

// bbpt5_RW_14 — pterosaur, choices embedded in text, wrong answer
const q5 = findQ('bbpt5_RW_14');
if (q5) {
  q5.text = 'Which choice most logically completes the text?';
  q5.choices = {
    A: 'flew for longer distances than did other pterosaur species that had oversized head crests.',
    B: 'had longer wings than other pterosaur species considered to have been comfortable walking.',
    C: 'had a smaller head than researchers expected based on the earlier T. navigans skull specimens.',
    D: 'spent more time walking on the ground than flying, given its long hind legs and short wings.'
  };
  // From explanation: the team concluded it was better suited for walking than sustained flight
  q5.answer = 'D';
  console.log('Fixed bbpt5_RW_14');
}

// Also fix bbpt4_RW_11 — mosasaur, split choices
const q6 = findQ('bbpt4_RW_11');
if (q6) {
  q6.choices = {
    A: 'Mosasaurs\' likely body temperatures are easier to determine from tooth enamel than from bone.',
    B: 'Several mosasaur fossils have been found in regions known to be near the poles during the Late Cretaceous, while few fossils of non-endothermic marine reptiles have been found in those locations.',
    C: 'Mosasaurs\' body temperatures were likely similar to those of modern endothermic marine animals.',
    D: 'During the Late Cretaceous, seawater temperatures were likely higher in polar regions than they are today.'
  };
  q6.answer = 'B'; // From explanation: fossils found in polar regions supports endothermy claim
  console.log('Fixed bbpt4_RW_11');
}

// Also fix bbpt11_RW_11 — music streaming, split choices
const q7 = findQ('bbpt11_RW_11');
if (q7) {
  q7.choices = {
    A: '"When I create playlists or choose songs to listen to, I often pick songs that I think will make me look good to my followers, even if they\'re not what I\'d normally listen to."',
    B: '"I find that the algorithm\'s recommendations can feel overly repetitive and unvarying."',
    C: '"The social aspects of music streaming make it really easy to create a sense of community with people who share your taste."',
    D: '"Sharing playlists with friends makes it feel like we\'re all listening together in the same room."'
  };
  q7.answer = 'A'; // From explanation: user picks songs mindful of how they're perceived
  console.log('Fixed bbpt11_RW_11');
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));

// Final scan
const { execSync } = require('child_process');
const result = execSync('node fix_rw_garbled.js').toString();
console.log('\nRemaining issues after fix:', result.includes('Issues remaining: 0') ? '0 ✓' : result.split('Issues remaining:')[1]);
