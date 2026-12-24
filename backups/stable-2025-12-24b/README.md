# Stable Backup — 2025-12-24b

## State
- 457 questions | 457 answers (100%) | 457 explanations (100%)
- 25 graphs | 22 tables | 191 choicesFixed
- 0 truncated passages | 0 OCR passage artifacts | 0 audit issues
- Deployment: deployment-01MAN3K0DPZKVN01RQ9FZSBFEY

## What was fixed in this session
- Session 4: 6 garbled blank OCR artifacts (bbpt3_RW_21 Charpentier, bbpt11_RW_15, bbpt1_RW_2/20, bbpt2_RW_17/22)
- Session 5: Comprehensive RW passage sweep — 140+ fixes across all 11 tests:
  stray punctuation/brackets, garbled blanks, 0) artifacts, OCR tokens,
  sentence capitalization, bullet artifacts, choice bleed, 13 full reconstructions

## Files
- question_bank.json — 457 questions, fully cleaned
- server.js — Express backend
- clean_question_bank.js — master pipeline (Steps 1–11)
- generate_explanations.js, fix_split_choices.js, infer_answers.js — pipeline scripts
- _full_audit.js, _deep_audit.js, _answer_audit.js, _answer_sense_check.js — audit suite
- _comprehensive_audit.js — full quality audit
- _regen_explanations.js — stale explanation regeneration
- _audit_graphs.js — graph coverage audit
- _scan_passages.js — targeted OCR artifact scan
- _scan_blanks.js — garbled blank pattern scan
- _dump_truncated.js — truncation scan (reports 0)
- _deep_scan_all.js — exhaustive passage/text scan
- index.html — frontend SPA
