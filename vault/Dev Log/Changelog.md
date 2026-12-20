# Changelog

## 2026-12-20 — AI Tutor Fix + UI Polish
- Fixed Groq model: switched from `llama-3.3-70b-versatile` (not available) to `openai/gpt-oss-120b`
- Fixed `/questions` route to include `passage` and `answer` fields (were missing, causing blank passages)
- Added `explainMode` — clicking Explain shows ✓/✗ on choices immediately
- Chat panel auto-scrolls to latest message
- FAQ modal with ❓ button in header (ESC/click-outside to close)
- Edition notice on home page with exact PDF update dates per test
- Donate card on home page (Stripe)
- Test labels: "Practice Test N" with descriptive section names
- Math OCR: added toolbar crop (18%) to match RW quality
- Improved passage cleaning: strip `cy)`, `zal 4)`, pipe separators, toolbar noise

## 2026-12-19 — Column-Split OCR + Full Context AI
- RW OCR rewritten: split each page at 38% width → clean LEFT (passage) + RIGHT (question)
- AI tutor now receives full context: passage, choices, student answer, correct answer
- Domain-specific tutoring: RW cites passage, Math shows every step
- Explain button on every question nav bar
- Groq error handling: properly catches API errors and empty responses

## 2026-12-18 — Initial Launch
- Full Bluebook-replica test UI (timed modules, question map, flag & review)
- 11 practice tests (BBPT #1–11), Math + R&W modules
- OCR pipeline: PyMuPDF + Tesseract → question_bank.json
- Deployed to Fly.io at sat.allaml.ai
- Cloudflare DNS + worker route exclusion configured
- GitHub: https://github.com/Tea-n-Art/AllamlSAT
