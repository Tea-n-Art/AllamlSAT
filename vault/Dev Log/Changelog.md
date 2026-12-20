# Changelog

## 2026-12-18 — Initial Launch
- Full Bluebook-replica test UI (timed modules, question map, flag & review)
- 11 practice tests (BBPT #1–11), Math + R&W modules
- OCR pipeline: PyMuPDF + Tesseract → question_bank.json
- AI Tutor: Groq (llama-3.3-70b) → Ollama fallback → rule-based fallback
- Deployed to Fly.io at sat.allaml.ai
- Cloudflare DNS + worker route exclusion configured
- GitHub: https://github.com/Tea-n-Art/AllamlSAT
