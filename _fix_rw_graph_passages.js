// Fix RW graph passages — strip OCR chart image noise, keep only the real text passage
const fs = require('fs'), path = require('path');
const OCR_DIR = 'ocr_text';
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }
function getFile(n, s) { return fs.readdirSync(OCR_DIR).find(f => new RegExp(`BBPT#${n}\\s+${s}`,'i').test(f)); }
function around(text, str, b=100, a=1500) { const i=text.indexOf(str); return i<0?null:text.slice(Math.max(0,i-b),i+a); }

// For each affected question, extract just the real passage text from OCR LEFT column
// The real passage text starts after the graph OCR noise

const fixes = {
  // bbpt5_RW_11: passage is entirely wrong graph OCR — real passage is about national parks
  // The actual passage text for this question is the graph description + study text
  'bbpt5_RW_11': `[See line graph: National Park Visits During Peak Season, 2021 — shows monthly recreation visits (thousands) for Yellowstone, Grand Canyon, Rocky Mountain, and Zion national parks]\n\nIn 2021, four of the United States national parks that were among the most visited were Grand Canyon National Park, Rocky Mountain National Park, Yellowstone National Park, and Zion National Park. The graph shows the number of visits for recreation to each of these parks during the three-month period with the highest number of visitors. A student notes that among the parks shown in the graph, the park with the highest monthly recreation visits in all three months was`,

  // bbpt11_RW_10: passage starts with "Three Sponges zg 14..." — OCR of bar chart
  // Real passage is about sponges and sharks
  'bbpt11_RW_10': `[See bar chart: Percent of Drawings Containing an Example of Each Animal Group — shows mammals ~80%, birds ~40%, insects ~35%]\n\nResearchers Kate Howlett and Edgar Turner asked 401 schoolchildren in the United Kingdom to draw and label local wildlife. The researchers suggest that the children may be more aware of mammals than of other animals in their environments.`,

  // bbpt4_RW_10: passage starts with "US States with the Great Organic Farms i 2,800..." — OCR of bar chart
  // Real passage is about organic farming
  'bbpt4_RW_10': `[See bar chart: US States with the Greatest Number of Organic Farms, 2016 — shows California ~2,700, Wisconsin/Iowa ~1,300, Pennsylvania ~1,250, New York ~750, Washington ~700]\n\nOrganic farming is a method of growing food that tries to reduce environmental harm by using natural forms of pest control and avoiding fertilizers made with synthetic materials. Organic farms are still a small fraction of the total farms in the United States, but they have been becoming more popular. According to the US Department of Agriculture, in 2016 California had between 2,600 and 2,800 organic farms and`,

  // bbpt8_RW_8: passage starts with "Political Information, an. of Voting z~ (00..." — OCR of line chart
  // Real passage is about Charles and Stephens voting study
  'bbpt8_RW_8': `[See line graph: Political Information, Orientation, and Probability of Voting — shows probability of voting (0-100%) vs. political orientation (1=strong Democrat to 7=strong Republican) for high-information and low-information voters]\n\nEconomists Kerwin Kofi Charles and Melvin Stephens Jr. investigated factors that influence voter turnout in the United States. Using survey data, they examined how respondents voted in national elections and how knowledgeable they were about politics. Charles and Stephens claim that the likelihood of voting depends on potential voters' confidence in their assessments of candidates: the more informed voters are about politics, the more confident they are that candidates share their views, and thus the more likely they are to vote.`,
};

for (const [id, passage] of Object.entries(fixes)) {
  const q = findQ(id);
  if (!q) { console.log(`SKIP ${id}`); continue; }
  q.passage = passage;
  console.log(`✓ ${id}: passage cleaned`);
}

// bbpt3_RW_15: passage has partial OCR noise at start but real text follows — just strip the noise prefix
const q315 = findQ('bbpt3_RW_15');
if (q315) {
  // Current: "Voters' political orien (1 = strong Democrat, 4 = independent..." — strip this graph OCR
  q315.passage = `[See line graph: Political Information, Orientation, and Probability of Voting — shows probability of voting vs. political orientation for high-information and low-information voters]\n\nEconomists Kerwin Kofi Charles and Melvin Stephens Jr. investigated factors that influence voter turnout in the United States. Using survey data, they examined how respondents voted in national elections and how knowledgeable they were about politics. Charles and Stephens claim that the likelihood of voting depends on potential voters' confidence in their assessments of candidates: the more informed voters are about politics, the more confident they are that candidates share their views, and thus the more likely they are to vote.`;
  console.log(`✓ bbpt3_RW_15: passage cleaned`);
}

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nSaved.');
