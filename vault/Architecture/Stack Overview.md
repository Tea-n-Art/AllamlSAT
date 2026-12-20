# Stack Overview

## Runtime
| Layer | Technology |
|-------|-----------|
| Language | Node.js 22 (no TypeScript) |
| Framework | Express 5 |
| Question Bank | Pre-built JSON (question_bank.json) |
| AI Tutor | Groq API (llama-3.3-70b-versatile) → Ollama fallback |
| Process manager | PM2 (local dev only) |
| OS | Windows (local) / Linux (Fly.io Docker) |

## File Map
| File | Role |
|------|------|
| `server.js` | All backend — routes, question bank, AI chat, sessions, rate limiting |
| `public/index.html` | Full SPA — Bluebook-like test UI, timer, question map, AI tutor chat |
| `question_bank.json` | Pre-built question bank — committed to repo, shipped in Docker image |
| `build_question_bank.js` | Local script — parses OCR text into question_bank.json |
| `ocr_pdfs.py` | Local script — OCRs Bluebook PDFs to text using Tesseract |
| `render_pdf_pages.py` | Local helper — renders PDF pages to PNG via PyMuPDF |
| `run_builder.ps1` | Background runner for OCR + build pipeline |
| `stop_builder.ps1` | Stops the background builder |
| `deploy.ps1` | Git push + Fly.io deploy |
| `Dockerfile` | node:22-slim, no Chromium needed |
| `fly.toml` | Fly.io app config — 256MB, port 8080 |
| `ecosystem.config.js` | PM2 config — port 7001, local dev only |
| `Digital SAT BBPT#*.pdf` | Source PDFs — gitignored, local only |
| `ocr_text/` | OCR output text files — gitignored, local only |

## Startup Sequence
1. `server.listen()` — health check passes immediately
2. Load `question_bank.json` into memory (instant)
3. Server ready — all routes available

## Data Flow
```
Bluebook PDFs (image-based)
  → PyMuPDF renders pages to PNG
  → Tesseract OCR extracts text
  → build_question_bank.js parses questions + answers
  → question_bank.json committed to repo
  → Docker image ships JSON
  → server.js loads JSON at startup (instant)
```

## Related Notes
- [[Question Bank Pipeline]]
- [[AI Tutor]]
- [[../Deployment/Fly.io]]
