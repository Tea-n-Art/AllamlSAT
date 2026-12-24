// _fix_passages.js — fix OCR artifacts in passages and question text
const fs = require('fs');
const qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));

let fixed = 0;
function fix(q, field, oldVal, newVal, label) {
  if (q[field] !== oldVal) { console.log('MISMATCH ' + q.id + ' [' + field + ']: expected value not found'); return; }
  q[field] = newVal;
  console.log('FIXED ' + q.id + ' [' + field + ']: ' + label);
  fixed++;
}

function each(fn) {
  for (const t of Object.values(qb))
    for (const [s, mods] of Object.entries(t.modules))
      for (const q of mods) fn(q, s);
}

each(q => {
  // ── bbpt1_RW_16: strip OCR artifacts from passage ─────────────────────
  if (q.id === 'bbpt1_RW_16') {
    const old = q.passage;
    let p = q.passage;
    p = p.replace(/,\s*_\s*macaque/, ', macaque');
    p = p.replace(/\(\s*arranged/, '(arranged');
    p = p.replace(/anda\s+nose/, 'and a nose');
    p = p.replace(/~\s+live/, 'live');
    p = p.replace(/\(—\s+parental/, 'parental');
    p = p.replace(/suggesting\s*=\s*that\./, 'suggesting that.');
    if (p !== old) { q.passage = p; console.log('FIXED bbpt1_RW_16 [passage]: stripped OCR artifacts'); fixed++; }
  }

  // ── bbpt1_RW_27: strip "7] a] " prefix ────────────────────────────────
  if (q.id === 'bbpt1_RW_27') {
    const old = q.passage;
    q.passage = q.passage.replace(/^While researching a topic, a student has taken the following notes:\s*7\]\s*a\]\s*•/, 'While researching a topic, a student has taken the following notes:\n•');
    if (q.passage !== old) { console.log('FIXED bbpt1_RW_27 [passage]: stripped 7] a] prefix'); fixed++; }
  }

  // ── bbpt2_RW_2: strip stray "A " prefix, fix "Cole's his" ─────────────
  if (q.id === 'bbpt2_RW_2') {
    const old = q.passage;
    let p = q.passage;
    // Strip leading "A " stray letter
    p = p.replace(/^A\s+Nigerian/, 'Nigerian');
    // Fix "Cole's his two passions" — "his" is OCR bleed, the blank is the fill-in
    p = p.replace(/Cole's his two passions/, "Cole's ____ his two passions");
    // Fix "culminates in , his 2017" — stray comma
    p = p.replace(/culminates in\s*,\s*his 2017/, 'culminates in his 2017');
    if (p !== old) { q.passage = p; console.log('FIXED bbpt2_RW_2 [passage]: stripped stray A, fixed Cole\'s blank'); fixed++; }
  }

  // ── bbpt2_RW_14: strip multiple OCR artifacts ─────────────────────────
  if (q.id === 'bbpt2_RW_14') {
    const oldP = q.passage;
    let p = q.passage;
    p = p.replace(/is an a\]\s*"\s*international/, 'is an international');
    p = p.replace(/ensuring\s*=\s*that/, 'ensuring that');
    p = p.replace(/when their me\s+agricultural/, 'when their agricultural');
    if (p !== oldP) { q.passage = p; console.log('FIXED bbpt2_RW_14 [passage]: stripped a], =, me artifacts'); fixed++; }

    // Fix question text: "(hich choice" and "(@)" bleed
    const oldT = q.text;
    let t = q.text;
    t = t.replace(/^\(hich choice/, 'Which choice');
    // Strip everything after the actual question (choice bleed)
    t = t.replace(/\s*\(@\)\s+diminishing.*$/s, '');
    if (t !== oldT) { q.text = t; console.log('FIXED bbpt2_RW_14 [text]: fixed (hich, stripped choice bleed'); fixed++; }
  }

  // ── bbpt2_RW_15: fix Muñoz OCR ligature ───────────────────────────────
  if (q.id === 'bbpt2_RW_15') {
    const old = q.passage;
    q.passage = q.passage.replace(/Mufioz-Rodriguez/, 'Muñoz-Rodríguez');
    if (q.passage !== old) { console.log('FIXED bbpt2_RW_15 [passage]: Muñoz-Rodríguez'); fixed++; }
  }

  // ── bbpt2_RW_21: strip multiple OCR artifacts ─────────────────────────
  if (q.id === 'bbpt2_RW_21') {
    const old = q.passage;
    let p = q.passage;
    p = p.replace(/^C4\]\s*/, '');
    p = p.replace(/Hawai'i\s+E\s+Register/, "Hawai'i Register");
    p = p.replace(/\[\s*Okinaka/, 'Okinaka');
    p = p.replace(/such\s+_\s+decisions\s+__/, 'such decisions');
    p = p.replace(/fields of architecture,\s+f\s+archaeology/, 'fields of architecture, archaeology');
    p = p.replace(/and\s+>\s+Hawaiian/, 'and Hawaiian');
    p = p.replace(/\s*\[\s*$/, '');
    if (p !== old) { q.passage = p; console.log('FIXED bbpt2_RW_21 [passage]: stripped C4], E, _, f, > artifacts'); fixed++; }
  }

  // ── bbpt2_RW_22: strip OCR artifacts ──────────────────────────────────
  if (q.id === 'bbpt2_RW_22') {
    const old = q.passage;
    let p = q.passage;
    p = p.replace(/^A\s+Formed/, 'Formed');
    p = p.replace(/Asia-\s*\.\s*Pacific/, 'Asia-Pacific');
    p = p.replace(/Association of\s*,\s*Southeast/, 'Association of Southeast');
    p = p.replace(/originally\s*\]\s*made/, 'originally made');
    p = p.replace(/organization\s*____/, 'organization ____');
    if (p !== old) { q.passage = p; console.log('FIXED bbpt2_RW_22 [passage]: stripped A, Asia- ., ,, ] artifacts'); fixed++; }

    // Fix question text "=nglish" → "English"
    const oldT = q.text;
    q.text = q.text.replace(/Standard\s*=nglish/, 'Standard English');
    if (q.text !== oldT) { console.log('FIXED bbpt2_RW_22 [text]: =nglish → English'); fixed++; }
  }

  // ── bbpt4_RW_20: add "The" before Bengali ─────────────────────────────
  if (q.id === 'bbpt4_RW_20') {
    const old = q.passage;
    q.passage = q.passage.replace(/^Bengali author/, 'The Bengali author');
    if (q.passage !== old) { console.log('FIXED bbpt4_RW_20 [passage]: added The'); fixed++; }
  }

  // ── bbpt4_RW_26: fix "Ina" and "Innear" ───────────────────────────────
  if (q.id === 'bbpt4_RW_26') {
    const old = q.passage;
    let p = q.passage;
    p = p.replace(/•\s*Ina\s+strong\s+breeze/, '• In a strong breeze');
    p = p.replace(/•\s*Innear-gale/, '• In near-gale');
    if (p !== old) { q.passage = p; console.log('FIXED bbpt4_RW_26 [passage]: Ina → In a, Innear → In near'); fixed++; }
  }

  // ── bbpt5_RW_17: fix "Ina painting" ───────────────────────────────────
  if (q.id === 'bbpt5_RW_17') {
    const old = q.passage;
    q.passage = q.passage.replace(/^Ina\s+painting/, 'In a painting');
    if (q.passage !== old) { console.log('FIXED bbpt5_RW_17 [passage]: Ina → In a'); fixed++; }
  }

  // ── bbpt7_RW_10: fix "Ina study" ──────────────────────────────────────
  if (q.id === 'bbpt7_RW_10') {
    const old = q.passage;
    q.passage = q.passage.replace(/\nIna\s+study/, '\nIn a study');
    if (q.passage !== old) { console.log('FIXED bbpt7_RW_10 [passage]: Ina → In a'); fixed++; }
  }

  // ── bbpt7_RW_14: strip "EF " prefix, fix Abd'a8tart ──────────────────
  if (q.id === 'bbpt7_RW_14') {
    const old = q.passage;
    let p = q.passage;
    p = p.replace(/^EF\s+/, '');
    p = p.replace(/Abd'a8tart/g, "Abd'astart");
    if (p !== old) { q.passage = p; console.log("FIXED bbpt7_RW_14 [passage]: stripped EF, fixed Abd'astart"); fixed++; }
  }

  // ── bbpt10_RW_25: strip "E " prefix, strip choice bleed from text ─────
  if (q.id === 'bbpt10_RW_25') {
    const oldP = q.passage;
    q.passage = q.passage.replace(/^E\s+While/, 'While');
    if (q.passage !== oldP) { console.log('FIXED bbpt10_RW_25 [passage]: stripped E prefix'); fixed++; }

    const oldT = q.text;
    // Strip everything from "| @" onward (choice bleed)
    q.text = q.text.replace(/\s*\|\s*@.*$/s, '');
    if (q.text !== oldT) { console.log('FIXED bbpt10_RW_25 [text]: stripped choice bleed'); fixed++; }
  }

  // ── bbpt11_RW_15: fix blank placeholder and "Black C Renaissance" ─────
  if (q.id === 'bbpt11_RW_15') {
    const old = q.passage;
    let p = q.passage;
    // Fix garbled blank "___—_—sit" → "___" and fix "Black C Renaissance"
    p = p.replace(/___—_—sit\s+it/, '___ it');
    p = p.replace(/Chicago Black C Renaissance/, 'Chicago Black Renaissance');
    if (p !== old) { q.passage = p; console.log('FIXED bbpt11_RW_15 [passage]: fixed blank, Black C Renaissance'); fixed++; }
  }
});

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log('\nTotal fixes: ' + fixed);
console.log('Saved question_bank.json');
