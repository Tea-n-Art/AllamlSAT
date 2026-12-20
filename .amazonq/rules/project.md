# AllaML SAT Practice — Project Steering Rules

## Stack
- **Backend**: Node.js + Express 5, single `server.js`
- **Frontend**: `public/index.html`, vanilla JS, no framework, no bundler
- **Hosting**: Fly.io — app `allaml-sat`, region `iad`, port `8080`, `shared-cpu-1x` 256MB (~$1.94/mo)
- **Deploy**: `deploy.ps1` → `git push` + `fly deploy --depot=false --ha=false` + scale to 1
- **AI Tutor**: Groq `openai/gpt-oss-120b` → Ollama fallback → rule-based fallback
- **Question Bank**: `question_bank.json` — pre-built locally, committed to repo, shipped in Docker image
- **GitHub**: https://github.com/Tea-n-Art/AllamlSAT

## Architecture
```
Browser → sat.allaml.ai → Cloudflare (DNS only) → Fly.io (Docker, node server.js, port 8080)
```

## Coding Standards
- Keep all backend logic in `server.js` — no module splitting
- Keep all frontend in `public/index.html` — no build tools, no npm frontend deps
- Vanilla JS only in the browser (no React, Vue, TypeScript)
- Dark theme CSS vars: `--bg:#0f1117` `--card:#1a1d27` `--accent:#4f8ef7` `--yellow:#f59e0b`

## Groq Model — CRITICAL
- **Default model: `openai/gpt-oss-120b`** — this is what's available on this Groq account
- **NEVER use `llama-3.3-70b-versatile`** — it does not exist on this account, causes `Cannot read properties of undefined (reading '0')` error
- Available models on this account: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` (vision only)

## Question Bank Pipeline
The Bluebook PDFs are fully image-based (no text layer). Pipeline:
1. `ocr_pdfs.py` — Tesseract OCR with column-aware cropping:
   - **RW PDFs**: crop top 18% (toolbar), split at 38% width → `--- LEFT ---` (passage) + `--- RIGHT ---` (question+choices)
   - **Math PDFs**: crop top 18% (toolbar), single column OCR
   - **Answer key PDFs**: crop top 18%, single column OCR
2. `build_question_bank.js` — parses OCR text, matches answer keys, writes `question_bank.json`
3. `git add question_bank.json && .\deploy.ps1`

Run: `.\run_builder.ps1` | Watch: `Get-Content builder.log -Wait` | Stop: `.\stop_builder.ps1`

- Tesseract at: `C:\Program Files\Tesseract-OCR\tesseract.exe`
- `ocr_text/` is gitignored — only `question_bank.json` is committed
- To re-OCR: delete relevant `ocr_text/*.txt` files, then run `.\run_builder.ps1`
- PDFs are gitignored — never commit them

## question_bank.json Fields
Each question has: `id`, `num`, `text`, `passage`, `choices`, `answer`, `domain`, `spr`
- `passage` — LEFT column text for RW; empty string for Math
- `answer` — correct letter or null (answer keys only cover RW Module 1 currently)
- `spr` — true for Math student-produced response questions (no A-D choices)

## /questions Route — CRITICAL
Must return `passage` and `answer` fields — they were missing in early versions:
```js
const questions = t.modules[section].map(q => ({
  id: q.id, num: q.num, text: q.text, passage: q.passage || '',
  choices: q.choices, answer: q.answer, domain: q.domain, spr: q.spr || false
}));
```

## AI Tutor
- Primary: Groq `openai/gpt-oss-120b`
- Fallback: Ollama `http://localhost:11434` — `llama3.2:3b`
- Last resort: built-in rule-based SAT knowledge
- Context sent: passage, question stem, all choices, student's answer, correct answer, test/section/question number
- Handles null correct answer — AI reasons through the question itself
- Set on Fly: `fly secrets set GROQ_API_KEY=gsk_... -a allaml-sat`

## UI State Variables
- `reviewMode` — full review after test submission; shows all correct/incorrect
- `explainMode` — set when Explain button clicked; shows ✓/✗ on choices for current question only; resets on navigation
- Both use the same `.correct` / `.incorrect` CSS classes on choice buttons

## SAT Test Structure
- Section 1: Reading & Writing — 2 modules × 27 questions × 32 min = 64 min
- Section 2: Math — 2 modules × 22 questions × 35 min = 70 min
- Total: 134 minutes, score 400–1600
- Adaptive: Module 2 difficulty based on Module 1 performance
- No penalty for wrong answers

## Test Editions (exact PDF update dates)
Tests 1–6: Aug 2024 | Tests 7–10: Feb 2025 | Test 11: Feb 4, 2026
Always verify latest at bluebook.collegeboard.org

## Deployment
- Local dev: `node server.js` (port 7001)
- Production: `git add -A && .\deploy.ps1`
- CRITICAL: always `--ha=false` — prevents duplicate machines
- CRITICAL: always `fly scale count 1` after deploy

## Cloudflare
- DNS: CNAME `sat` → `allaml-sat.fly.dev`, DNS only (grey cloud)
- Worker exclusion: `sat.allaml.ai/*` → no worker (added via Cloudflare API)
- Wrangler OAuth token: `C:\Users\Upstairs\AppData\Roaming\xdg.config\.wrangler\config\default.toml`

## Docker Image
- Base: `node:22-slim` — no Chromium, no pdf2json at runtime
- Ships: `server.js`, `public/`, `question_bank.json`, `package.json`
- Excluded: PDFs, `ocr_text/`, `node_modules`, logs, dev scripts

## API Surface
GET `/` `/health` `/tests` `/questions?testId=&section=` `/mode` `/robots.txt` `/sitemap.xml`
POST `/submit` `/hint` `/chat`

## Rate Limits
`/chat` 30/min | `/submit` 20/min | `/hint` 20/min | global 120/min | 5 strikes → 24h ban

## Vault
Full project docs in `vault/` (Obsidian).
Amazon Q prompts: `@allamlsat-wiki` (deep reference), `@allamlsat-context` (quick context)

## Related Projects
| Project | URL | Location |
|---------|-----|----------|
| Jackpot Analyzer | https://jackpot.allaml.ai | `C:\Jackpot` |
| BetterNotesDBA | localhost:5001 | `C:\BetterNotesDBA` |
| AllaML Landing | https://allaml.ai | `E:\workspace\trademl\website` |
