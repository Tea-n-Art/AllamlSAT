# Stack Overview

## Runtime
| Layer | Technology |
|-------|-----------|
| Language | Node.js 22 (no TypeScript) |
| Framework | Express 5 |
| Question Bank | Pre-built JSON (question_bank.json) |
| AI Tutor | Groq `openai/gpt-oss-120b` → Ollama fallback → rule-based |
| Process manager | PM2 (local dev only) |
| OS | Windows (local) / Linux (Fly.io Docker) |

## File Map
| File | Role |
|------|------|
| `server.js` | All backend — routes, question bank, AI chat, sessions, rate limiting |
| `public/index.html` | Full SPA — Bluebook-like test UI, timer, question map, AI tutor, FAQ modal |
| `question_bank.json` | Pre-built question bank — committed to repo, shipped in Docker image |
| `build_question_bank.js` | Local script — parses OCR text into question_bank.json |
| `ocr_pdfs.py` | Local script — OCRs Bluebook PDFs to text (column-split RW, toolbar-cropped Math) |
| `render_pdf_pages.py` | Local helper — renders PDF pages to PNG via PyMuPDF |
| `run_builder.ps1` | Background runner for OCR + build pipeline |
| `stop_builder.ps1` | Stops the background builder |
| `deploy.ps1` | Git push + Fly.io deploy |
| `Dockerfile` | node:22-slim, no Chromium, no pdf2json at runtime |
| `fly.toml` | Fly.io config — app `allaml-sat`, 256MB, port 8080 |
| `ecosystem.config.js` | PM2 config — port 7001, local dev only |

## Startup Sequence
1. `server.listen()` — health check passes immediately
2. Load `question_bank.json` into memory (instant)
3. Server ready — all routes available

## Data Flow
```
Bluebook PDFs (image-based)
  → ocr_pdfs.py: PyMuPDF renders pages → Tesseract OCR
      RW: crop toolbar (18%), split columns at 38% → LEFT/RIGHT sections
      Math: crop toolbar (18%), single column
  → build_question_bank.js: parse questions + match answer keys
  → question_bank.json committed to repo
  → Docker image ships JSON
  → server.js loads JSON at startup (instant)
```

## Groq Model — CRITICAL
- **Use `openai/gpt-oss-120b`** — available on this account
- **Never use `llama-3.3-70b-versatile`** — not available, causes parse errors
- Available: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` (vision only)

## UI State
- `reviewMode` — full review after test submission
- `explainMode` — shows ✓/✗ on choices when Explain clicked; resets on navigation
- `chatOpen` — AI tutor panel visibility

## Related Notes
- [[Question Bank Pipeline]]
- [[AI Tutor]]
- [[../Deployment/Fly.io]]
