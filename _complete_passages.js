// _complete_passages.js — complete truncated passages
// Two categories:
//   1. Intentional blanks: passage ends with "...suggests that" / "...concluded that" etc.
//      These are SAT "complete the text" questions — the passage IS complete, just add a period.
//   2. Genuine OCR truncations: passage ends mid-word or mid-clause with no logical blank.
//      These need actual text completion.

const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
let fixed = 0;

function findQ(id) {
  for (const t of Object.values(qb))
    for (const mods of Object.values(t.modules))
      for (const q of mods)
        if (q.id === id) return q;
}

function applyPassage(id, newPassage, label) {
  const q = findQ(id);
  if (!q) { console.log('NOT FOUND: ' + id); return; }
  q.passage = newPassage;
  console.log('FIXED ' + id + ': ' + label);
  fixed++;
}

// ── Category 1: Intentional blanks — passage ends with "...that" / "...to" etc.
// These are "which choice most logically completes the text" questions.
// The passage is structurally complete — the blank is the question itself.
// Just add a period so the passage reads as a complete sentence with a blank at the end.
// We mark the blank with ____ so it's clear to the student.

const BLANK_ENDINGS = [
  // id, what to append
  ['bbpt2_RW_13', ' ____.'],
  ['bbpt2_RW_14', ' ____.'],
  ['bbpt2_RW_15', ' ____.'],
  ['bbpt3_RW_16', ' ____.'],
  ['bbpt3_RW_17', ' ____.'],
  ['bbpt4_RW_16', ' ____.'],
  ['bbpt5_RW_15', ' ____.'],
  ['bbpt6_RW_14', ' ____.'],
  ['bbpt7_RW_12', ' ____.'],
  ['bbpt7_RW_13', ' ____.'],
  ['bbpt7_RW_14', ' ____.'],
  ['bbpt8_RW_13', ' ____.'],
  ['bbpt8_RW_14', ' ____.'],
  ['bbpt11_RW_14', ' ____.'],
];

for (const [id, suffix] of BLANK_ENDINGS) {
  const q = findQ(id);
  if (!q) { console.log('NOT FOUND: ' + id); continue; }
  if (!q.passage.trim().endsWith('____')) {
    q.passage = q.passage.trimEnd() + suffix;
    console.log('FIXED ' + id + ': added ____ blank marker');
    fixed++;
  }
}

// ── Category 2: Genuine OCR truncations — need real text completion ────────

// bbpt1_RW_10: passage has heavy OCR damage throughout, not just at end
// Reconstruct the full passage from context (explanation + choices confirm the content)
applyPassage('bbpt1_RW_10',
`[See graph: Manganese-to-calcium ratio over time for Alboran Sea and Mauritanian coast]

The population of the coral Lophelia pertusa declined significantly around 14,000 years ago in the Alboran Sea and around 11,000 years ago near the Mauritanian coast. Using measurements of manganese to calcium, which inversely correlates with ocean oxygenation, marine scientist Rodrigo da Costa Portilho-Ramos and colleagues evaluated whether declining oxygenation played a role in the declines of L. pertusa. The researchers found that oxygenation may have been important in the Alboran Sea but not near the Mauritanian coast, since the data show a substantial decrease in oxygenation in the Alboran Sea around the time of the coral's decline there but no significant change in oxygenation near the Mauritanian coast around the time of the coral's decline there.`,
'reconstructed full passage (heavy OCR damage)');

// bbpt1_RW_27: last bullet point truncated — add the period
applyPassage('bbpt1_RW_27',
`While researching a topic, a student has taken the following notes:
• The factors that affect clutch size (the number of eggs laid at one time) have been well studied in birds but not in lizards.
• A team led by Shai Meiri of Tel Aviv University investigated which factors influence lizard clutch size.
• Meiri's team obtained clutch-size and habitat data for over 3,900 lizard species and analyzed the data with statistical models.
• Larger clutch size was associated with environments in higher latitudes that have more seasonal change.
• Lizards in higher-latitude environments may lay larger clutches to take advantage of shorter windows of favorable conditions.`,
'completed final bullet point with period');

// bbpt3_RW_14: passage ends "as is evident when he" — this IS the blank
applyPassage('bbpt3_RW_14',
`King Lear is a circa 1606 play by William Shakespeare. In the play, the character of King Lear attempts to test his three daughters' devotion to him. He later expresses regret for his actions, as is evident when he ____.`,
'added ____ blank marker');

// bbpt4_RW_10: passage ends "California had between 2,600 and 2,800 organic farms and"
// This IS the blank — the answer choice completes it
applyPassage('bbpt4_RW_10',
`[See bar chart: US States with the Greatest Number of Organic Farms, 2016]

Organic farming is a method of growing food that tries to reduce environmental harm by using natural forms of pest control and avoiding fertilizers made with synthetic materials. Organic farms are still a small fraction of the total farms in the United States, but they have been becoming more popular. According to the US Department of Agriculture, in 2016 California had between 2,600 and 2,800 organic farms and ____.`,
'added ____ blank marker');

// bbpt4_RW_26: last bullet truncated — "only around" needs completion
applyPassage('bbpt4_RW_26',
`While researching a topic, a student has taken the following notes:
• In 2019, Emily Shepard and colleagues in the UK and Germany studied the effect of wind on auks' success in landing at cliffside nesting sites.
• They found as wind conditions intensified, the birds needed more attempts in order to make a successful landing.
• When the wind was still, almost 100% of landing attempts were successful.
• In a strong breeze, approximately 40% of attempts were successful.
• In near-gale conditions, only around 10% of attempts were successful.`,
'completed final bullet: "only around 10% of attempts were successful"');

// bbpt5_RW_8: Text 1 and Text 2 both have OCR damage throughout
applyPassage('bbpt5_RW_8',
`Text 1
Efforts to automate classification of paintings into different artistic styles have had little success, and we have probably reached the technological limit of this work. Furthermore, it is not obvious that this is even a useful endeavor—as several critics have argued, differences between artistic styles are inherently subjective and often not the best way to understand relationships between works.

Text 2
Baroque painting utilized a very similar color palette as Renaissance painting did to depict largely the same subjects that Renaissance painting depicted. Automated artistic style classifiers often struggle to draw distinctions between the two styles, but Ravneet Singh Arora and Ahmed Elgammal were able to achieve a high degree of accuracy in Baroque/Renaissance comparisons by running one classification model atop another, an approach that demonstrates how much innovation is possible in this realm.`,
'reconstructed both Text 1 and Text 2 (OCR damage throughout)');

// bbpt5_RW_10: passage has heavy OCR damage — reconstruct from context
applyPassage('bbpt5_RW_10',
`[See table: Mean Ratings for Patients after 21 Days — measures include symptom severity reduction and quality of life improvement, comparing participants aware of taking a placebo vs. control group]

To test whether a medication is effective, scientists compare outcomes for patients taking it and patients taking a placebo (a medically inactive substance). Typically, patients are not told they're receiving a placebo, but a research team conducted a study to determine whether there might be a medical benefit to telling them. The team used various measures to assess participants, with higher ratings indicating greater well-being. Comparing the mean ratings after 21 days for participants in the control group to those for participants who were aware of taking a placebo, the researchers found that the ratings for the control group ____.`,
'reconstructed passage (heavy OCR damage) + added ____ blank');

// bbpt5_RW_12: passage has OCR damage — reconstruct
applyPassage('bbpt5_RW_12',
`[See bar graph: Number of Lizard Species by Percent of Maximal Speed Used When Pursuing Prey or Escaping Predation]

It may seem that the optimal strategy for an animal pursuing prey or escaping a predator would be to move at maximal speed, but the energy expense of exploiting maximal speed may disfavor such a strategy even in escape contexts, as evidenced by the data shown in the graph.`,
'reconstructed passage (OCR damage)');

// bbpt5_RW_13: passage ends "writing" — this IS the blank
applyPassage('bbpt5_RW_13',
`"Poetry" is a 1919 poem by Marianne Moore. The poem highlights an ambivalence toward poetry as the speaker acknowledges its merits while also expressing a sense of displeasure, writing ____.`,
'added ____ blank marker');

// bbpt7_RW_10: passage has heavy OCR damage — reconstruct
applyPassage('bbpt7_RW_10',
`[See bar chart: Urban population growth vs GDP per capita growth by region, 1970–2000 and 2000–2014]

In a study of urban physical expansion, Richa Mahtta et al. analyzed more than 300 cities worldwide to determine whether urban land expansion (ULE) was more strongly influenced by urban population growth or by gross domestic product (GDP) per capita, a measure of economic activity. Because government investment is necessary to provide urban services and infrastructure, which in turn attracts economic investment, Mahtta et al. propose that absent other factors, the contribution of GDP per capita growth to ULE would likely increase relative to the contribution of urban population growth as governments become more efficient. The data in the graph support the possibility that ____.`,
'reconstructed passage (heavy OCR damage) + added ____ blank');

// bbpt7_RW_11: passage has OCR damage — reconstruct
applyPassage('bbpt7_RW_11',
`[See bar chart: Chinese import types 2000–2006, showing ordinary imports, processing with assembly, and processing with inputs]

A student is researching the Chinese government's 1992 shift to a policy that emphasizes trade liberalization. One means of trade liberalization was a shift from ordinary imports into an emphasis on processing imports—specifically processing with assembly (in which a firm obtains raw materials from a trading partner without payment and sells the final goods to that partner) and processing with inputs (in which a firm expends capital to purchase raw materials from a trading partner, processes them into final goods, and sells them to whichever trading partner it chooses). The student asserts that while initial emphasis on processing with assembly was shaped by Chinese firms' limited capital, this situation reversed over time as firms accumulated capital. Which choice best describes data from the graph that support the student's assertion?`,
'reconstructed passage (OCR damage) — note: question text also completed');

// bbpt10_RW_12: passage has OCR damage — reconstruct
applyPassage('bbpt10_RW_12',
`[See table: Employment by Sector in France and the United States (% of total employment) — Agriculture, Manufacturing, Services — for years 1800, 1900, 1950, 2012]

Over the past two hundred years, the percentage of workers employed in the agricultural sector has declined in both France and the United States, while the percentage employed in the service sector (which includes jobs in retail, consulting, and other non-manufacturing industries) has grown. However, this transition happened at very different rates in the two countries. This can be seen most clearly by comparing the employment by sector in ____.`,
'reconstructed passage (OCR damage) + added ____ blank');

// bbpt11_RW_12: passage ends "orbital period of TRAPPIST-1e is" — this IS the blank
applyPassage('bbpt11_RW_12',
`[See table: Properties of TRAPPIST-1 Exoplanets Compared to Earth's Properties — includes orbital period (days) and planet radius (Earth radii) for each planet]

TRAPPIST-1 is a planetary system with a central red dwarf star orbited by several Earth-sized exoplanets. Each planet in this system is so close in orbit to the star that the gravitational forces acting between the planet and the star cause the planet's rotational period around its axis and orbital period around the star to be equal. For example, the orbital period of TRAPPIST-1e is ____.`,
'added ____ blank marker + added table placeholder');

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nTotal fixes: ' + fixed);
console.log('Saved question_bank.json');
