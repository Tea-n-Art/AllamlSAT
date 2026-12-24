// _dump_real_issues.js
const qb = require('./question_bank.json');
// Real issues to inspect
const ids = [
  'bbpt8_RW_26',  // "a oy"
  'bbpt2_RW_5','bbpt4_RW_11','bbpt6_RW_26','bbpt7_RW_9', // ina merge
  'bbpt11_RW_22', // stray [
  'bbpt7_RW_27','bbpt9_RW_7', // stray ] that look non-legitimate
  'bbpt1_RW_17','bbpt1_RW_18','bbpt1_RW_19','bbpt1_RW_22', // stray ]
  'bbpt2_RW_16','bbpt2_RW_19','bbpt2_RW_23', // stray ]
  'bbpt1_RW_23', // "the Sun releases" lowercase after period
  'bbpt2_RW_24', // "archaeologists'" lowercase after period
  'bbpt5_RW_16', // "by businessman" lowercase after period
  'bbpt8_RW_7',  // "heard such shouting" lowercase after period
  'bbpt9_RW_25', // "e•" artifact
  'bbpt11_RW_24','bbpt11_RW_27', // "e 1938:" "e 1983:" bullet artifacts
  // symbol runs that look wrong (not ____ blanks)
  'bbpt1_RW_1','bbpt1_RW_3','bbpt1_RW_4','bbpt1_RW_5',
  'bbpt11_RW_3','bbpt11_RW_4','bbpt11_RW_19','bbpt11_RW_23',
  'bbpt2_RW_1','bbpt2_RW_3','bbpt2_RW_6',
  'bbpt3_RW_2','bbpt3_RW_18','bbpt3_RW_19','bbpt3_RW_20','bbpt3_RW_22',
  'bbpt4_RW_15','bbpt4_RW_17','bbpt4_RW_18','bbpt4_RW_21','bbpt4_RW_23',
  'bbpt5_RW_19','bbpt5_RW_21',
  'bbpt6_RW_15','bbpt6_RW_18','bbpt6_RW_20','bbpt6_RW_21',
  'bbpt8_RW_12',
  'bbpt4_RW_9', // "the gene. functions"
  'bbpt10_RW_10', // "b ground squirrels"
];
const seen = new Set();
for (const t of Object.values(qb))
  for (const [s, mods] of Object.entries(t.modules))
    for (const q of mods)
      if (ids.includes(q.id) && !seen.has(q.id)) {
        seen.add(q.id);
        console.log('\n=== ' + q.id + ' ===');
        console.log(q.passage);
      }
