# Stable Backup — 2025-12-24c

## State
- 457 questions | 457 answers (100%) | 457 explanations (100%)
- 25 graphs | 22 tables | 191 choicesFixed
- 0 truncated passages | 0 OCR passage artifacts | 0 audit issues
- Deployment: deployment-01MAN8WTX1RVEE22F5K0557QH6

## What was fixed in this session (Session 6 — mobile explain crashes)
- server.js: callGemini gemini-3.8-flash → gemini-3.5-flash (3.8 is 503)
- server.js: removed duplicate graph block in buildGeminiPrompt
- server.js: fixed wrong Gemini rate limit comment
- index.html: desktop cached explanation now written into popup before return
- index.html: mobile overlay no longer resets overflow on cached path (was freezing page)
- index.html: AbortError now shows "Request timed out" instead of silent spinner
- index.html: frontend abort timeout 25s → 30s

## Files
- question_bank.json — 457 questions, fully cleaned
- server.js — Express backend (explain bugs fixed)
- index.html — frontend SPA (mobile explain overlay fixed)
- clean_question_bank.js — master pipeline (Steps 1–11)
- generate_explanations.js, fix_split_choices.js, infer_answers.js — pipeline scripts
- _full_audit.js, _deep_audit.js, _answer_audit.js, _answer_sense_check.js — audit suite
- _comprehensive_audit.js, _regen_explanations.js, _audit_graphs.js — quality tools
- _scan_passages.js, _scan_blanks.js, _dump_truncated.js, _deep_scan_all.js — scan tools
