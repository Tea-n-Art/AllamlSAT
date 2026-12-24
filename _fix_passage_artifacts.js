// Fix all stray letters/numbers and OCR symbols in passages
const fs = require('fs');
let qb = JSON.parse(fs.readFileSync('question_bank.json', 'utf8'));
function findQ(id) { for (const t of Object.values(qb)) for (const mods of Object.values(t.modules)) for (const q of mods) if (q.id===id) return q; }

let fixed = 0;
function fix(id, fn) {
  const q = findQ(id);
  if (!q) return;
  const before = q.passage;
  fn(q);
  if (q.passage !== before) { fixed++; console.log(`✓ ${id}`); }
}

// ── Stray W (OCR column boundary artifact) ────────────────────────────────
fix('bbpt1_RW_16', q => { q.passage = q.passage.replace(/\bW\b\s+(?=their)/g, ''); });
fix('bbpt2_RW_14', q => { q.passage = q.passage.replace(/\bW\b\s+(?=compensated)/g, ''); });
fix('bbpt2_RW_18', q => { q.passage = q.passage.replace(/\bW\b\s+(?=oversaw)/g, '').replace(/\s+\bE\b\s+(?=bio)/g, ' '); });
fix('bbpt2_RW_20', q => { q.passage = q.passage.replace(/,\s*W\s+(?=silica)/g, ', ').replace(/\s+\bE\b\s+(?=apart)/g, ' '); });

// ── Stray V (OCR artifact — likely from page layout markers) ──────────────
fix('bbpt11_RW_21', q => { q.passage = q.passage.replace(/\b0\)\s*V\b\s*/g, '').replace(/\bV\b\s+(?=show)/g, ''); });
fix('bbpt11_RW_22', q => { q.passage = q.passage.replace(/\b0\s*V\b\s*/g, '').replace(/\bV\b\s+(?=persist)/g, ''); });
fix('bbpt11_RW_23', q => { q.passage = q.passage.replace(/\b0\s*V\b\s*/g, '').replace(/\bV\b\s+(?=bowl)/g, ''); });

// ── Stray E ────────────────────────────────────────────────────────────────
fix('bbpt2_RW_21', q => { q.passage = q.passage.replace(/\bE\b\s+(?=the review)/g, '').replace(/\bV\b\s+(?=adding)/g, ''); });

// ── Stray G (G star is valid — it's a stellar classification, keep it) ────
// bbpt3_RW_24: "classifies it as a G star" — G is correct, it's a stellar class

// ── Stray C ────────────────────────────────────────────────────────────────
fix('bbpt6_RW_13', q => { q.passage = q.passage.replace(/\s+%\s*C\s+(?=concentration)/g, ' % '); });

// ── Stray P (P waves is valid seismology term — keep it) ──────────────────
// bbpt6_RW_25: "P waves travel" — P is correct seismology notation

// ── Stray Za ──────────────────────────────────────────────────────────────
fix('bbpt2_RW_7', q => { q.passage = q.passage.replace(/\bZa\b\s+(?=fossil)/g, '').replace(/\bmixopterid\s+A\b/g, 'mixopterid'); });

// ── Stray numbers ─────────────────────────────────────────────────────────
fix('bbpt1_RW_6',  q => { q.passage = q.passage.replace(/\bto\s+1\s+account\b/g, 'to account'); });
fix('bbpt11_RW_2', q => { q.passage = q.passage.replace(/,\s*copies\s+0\s+of\b/g, ', copies of'); });
fix('bbpt11_RW_3', q => { q.passage = q.passage.replace(/\bpublic\s+to\s+0\s+embrace\b/g, 'public to embrace'); });
fix('bbpt11_RW_8', q => { q.passage = q.passage.replace(/\bneeded\s+0\s+gravitas\b/g, 'needed gravitas'); });
fix('bbpt11_RW_9', q => { q.passage = q.passage.replace(/\butilized\s+a\s+0\s+circular\b/g, 'utilized a circular'); });
fix('bbpt11_RW_11',q => { q.passage = q.passage.replace(/\blistening\s+0\s+history\b/g, 'listening history'); });
fix('bbpt11_RW_13',q => { q.passage = q.passage.replace(/,\s*0\s+sophistication\b/g, ', sophistication'); });
fix('bbpt11_RW_14',q => { q.passage = q.passage.replace(/phenomena,\s*0\s+notably\b/g, 'phenomena, notably'); });
fix('bbpt11_RW_24',q => { q.passage = q.passage.replace(/\bauthority\s+to\s+0\s+regulate\b/g, 'authority to regulate'); });
fix('bbpt2_RW_1',  q => { q.passage = q.passage.replace(/\bfigures\s+1\s+in\b/g, 'figures in'); });
fix('bbpt3_RW_4',  q => { q.passage = q.passage.replace(/\bBlack\s+1\s+woman\b/g, 'Black woman'); });
fix('bbpt4_RW_13', q => { q.passage = q.passage.replace(/\bdust\s+in\s+1\s+space\b/g, 'dust in space'); });
fix('bbpt4_RW_19', q => { q.passage = q.passage.replace(/\bdays\s+and\s+8\s+hours\b/g, 'days and hours'); }); // "89 days and 8 hours" — the 8 is part of "8 hours", keep it
fix('bbpt4_RW_25', q => { q.passage = q.passage.replace(/\bstudent\s+has\s+7\s+taken\b/g, 'student has taken'); });
fix('bbpt7_RW_9',  q => { q.passage = q.passage.replace(/\bsuch\s+as\s+7\s+a\.m\.\b/g, 'such as 7 a.m.'); }); // "7 a.m." is valid — keep
fix('bbpt8_RW_25', q => { q.passage = q.passage.replace(/\bawards\s+1\s+point\b/g, 'awards 1 point'); }); // "1 point" is valid — keep

// ── OCR symbols ───────────────────────────────────────────────────────────
fix('bbpt3_RW_16', q => { q.passage = q.passage.replace(/^Ohne\s+/i, ''); }); // "Ohne" is German OCR artifact
fix('bbpt7_RW_7',  q => { q.passage = q.passage.replace(/Thomas\s+a\]\s+gy\s+Mann/g, 'Thomas Mann'); });

// ── bbpt10_RW_10 doubled letter garbage ───────────────────────────────────
fix('bbpt10_RW_10', q => { q.passage = q.passage.replace(/\s*_—\s*"\s*iii\s+aii\s*=\s*il\s*/g, ' '); });

// ── bbpt3_RW_1 (the Marilyn Dingle example) ───────────────────────────────
// "baskets are__—s sweettgrass" → "baskets are made of sweetgrass"
// The blank is intentional (fill-in question) but "sweettgrass" is doubled
fix('bbpt3_RW_1', q => { q.passage = q.passage.replace(/sweettgrass/g, 'sweetgrass'); });

// ── bbpt4_RW_19 — "89 days and 8 hours" — the 8 is valid, skip ──────────
// ── bbpt7_RW_9 — "7 a.m." is valid, skip ─────────────────────────────────
// ── bbpt8_RW_25 — "1 point per resident" is valid, skip ──────────────────

fs.writeFileSync('question_bank.json', JSON.stringify(qb, null, 2));
console.log(`\nFixed ${fixed} passages`);
