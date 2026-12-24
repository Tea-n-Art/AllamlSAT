// fix_text_quality.js — batch clean garbled questions using Gemini 2.5 Flash
const fs = require('fs');
const https = require('https');

if (fs.existsSync('.env')) {
  fs.readFileSync('.env','utf8').split('\n').forEach(l => {
    const m = l.match(/^([^#=]+)=(.*)$/);
    if (m) process.env[m[1].trim()] = m[2].trim();
  });
}

const KEY = process.env.GEMINI_API_KEY;
if (!KEY) { console.error('Set GEMINI_API_KEY in .env'); process.exit(1); }

function callGemini(prompt) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 8192 }
    });
    const req = https.request({
      hostname: 'generativelanguage.googleapis.com',
      path: `/v1beta/models/gemini-3.5-flash:generateContent?key=${encodeURIComponent(KEY)}`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, res => {
      let d = ''; res.on('data', c => d += c);
      res.on('end', () => {
        try {
          const j = JSON.parse(d);
          if (res.statusCode !== 200) { reject(new Error('HTTP ' + res.statusCode + ': ' + JSON.stringify(j).slice(0,300))); return; }
          resolve(j.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '');
        } catch(e) { reject(e); }
      });
    });
    req.on('error', reject);
    req.write(body); req.end();
  });
}

function needsCleaning(q) {
  if (!q.text) return false;
  if (q.text.length > 500) return true;
  if (/EEE|eee|\{By|landu|\|re\s*\[|@ [A-Z]only|ae [A-Z]|ids, Fee|al is ids/.test(q.text)) return true;
  return false;
}

async function main() {
  const qb = require('./question_bank.json');
  const dirty = [];
  for (const t of Object.values(qb)) {
    for (const mods of Object.values(t.modules)) {
      for (const q of mods) {
        if (needsCleaning(q)) dirty.push(q);
      }
    }
  }
  console.log('Questions needing cleaning:', dirty.length);

  const BATCH = 20;
  let fixed = 0;

  for (let i = 0; i < dirty.length; i += BATCH) {
    const batch = dirty.slice(i, i + BATCH);
    const items = batch.map(q => `ID: ${q.id}\nRAW: ${q.text.slice(0, 600)}`).join('\n\n---\n\n');

    const prompt = `You are cleaning OCR-extracted SAT question text. Each item has garbled/duplicated OCR artifacts.
For each item, return the clean question stem only — no answer choices, no OCR garbage, no duplicate text.
If a question references a graph/chart, keep a brief note like "[See histogram]" or "[See table]".

Return ONLY a valid JSON object mapping each ID to its cleaned text. No markdown, no explanation.
Example: {"bbpt1_Math_17": "clean question here", "bbpt2_RW_5": "clean question here"}

Items to clean:
${items}`;

    console.log(`\nBatch ${Math.floor(i/BATCH)+1}/${Math.ceil(dirty.length/BATCH)}: ${batch.map(q=>q.id).join(', ')}`);
    try {
      const reply = await callGemini(prompt);
      const jsonMatch = reply.match(/\{[\s\S]*\}/);
      if (!jsonMatch) { console.log('No JSON found in reply:\n', reply.slice(0,200)); continue; }
      const cleaned = JSON.parse(jsonMatch[0]);
      for (const q of batch) {
        if (cleaned[q.id] && cleaned[q.id].length > 10) {
          q.text = cleaned[q.id];
          fixed++;
          console.log(`  ✓ ${q.id} (${q.text.length} chars)`);
        } else {
          console.log(`  ✗ ${q.id} — no result`);
        }
      }
      fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
      if (i + BATCH < dirty.length) await new Promise(r => setTimeout(r, 4000)); // 15 RPM = 1 per 4s
    } catch(e) {
      console.log('Batch error:', e.message);
      await new Promise(r => setTimeout(r, 10000));
      i -= BATCH; // retry batch
    }
  }

  fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
  console.log(`\nDone. fixed=${fixed}/${dirty.length}`);
}

main();
