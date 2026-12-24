// Fix bbpt5_RW_11: correct passage (leave study) and correct graph (attentiveness scores)
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

const q = findQ('bbpt5_RW_11');

// Correct passage — the leave study, not national parks
q.passage = `[See line graph: Average Attentiveness Scores by Leave Time Condition — shows test scores across three test administrations for no-leave, 2-4 days leave, and 1-5 weeks leave groups]\n\nTo investigate potential cognitive benefits of taking leave from work, Packer and colleagues conducted a six-month study of Australian workers who took no leave from work during the study, took 2-4 days of leave, or took 1-5 weeks of leave. Tests of attentiveness were administered to participants throughout the study: at random for the no-leave staff, and for the rest, one week before their leave, one week following their return to work, and one week after the second test. After analyzing the results, the researchers concluded that longer leave times confer a greater cognitive benefit than shorter leave times do.`;

// Correct graph — attentiveness scores line chart (not national parks)
q.graph = {
  type: 'chartjs',
  chartType: 'line',
  title: 'Average Attentiveness Scores by Leave Time Condition',
  labels: ['First', 'Second', 'Third'],
  datasets: [
    { label: 'No leave', data: [480, 420, 390], borderColor: '#94a3b8', backgroundColor: 'rgba(148,163,184,0.1)', tension: 0.3 },
    { label: '2-4 days leave', data: [480, 510, 480], borderColor: '#f59e0b', backgroundColor: 'rgba(245,158,11,0.1)', tension: 0.3 },
    { label: '1-5 weeks leave', data: [480, 540, 570], borderColor: '#4f8ef7', backgroundColor: 'rgba(79,142,247,0.1)', tension: 0.3 },
  ],
  xLabel: 'Test administration',
  yLabel: 'Average attentiveness score',
};

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('✓ bbpt5_RW_11: passage and graph corrected to leave study');
console.log('passage:', q.passage.slice(0, 100));
