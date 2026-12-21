# AllaML SAT Practice — Project Steering Rules

## Stack
- **Backend**: Node.js + Express 5, single `server.js`
- **Frontend**: `public/index.html`, vanilla JS, no framework, no bundler
- **Hosting**: Fly.io — app `allaml-sat`, region `iad`, port `8080`, `shared-cpu-1x` 256MB (~$1.94/mo)
- **Deploy**: `deploy.ps1` → `git push` + `fly deploy --depot=false --ha=false` + scale to 1
- **AI Tutor**: Gemini 1.5 Flash (1500 req/day free) → Groq `openai/gpt-oss-120b` (100 req/day) → rule-based fallback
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

## AI Tutor — Model Chain
1. **Gemini 1.5 Flash** (`GEMINI_API_KEY`) — primary, 1500 req/day free, no credit card
2. **Groq `openai/gpt-oss-120b`** (`GROQ_API_KEY`) — fallback, 100 req/day
3. **Rule-based** — always available, no API needed
- **NEVER use `llama-3.3-70b-versatile`** — not on this Groq account
- Available Groq models: `openai/gpt-oss-120b`, `openai/gpt-oss-20b`, `qwen/qwen3.8-27b` (vision only)
- Get Gemini key free at: https://aistudio.google.com/apikey
- Set: `fly secrets set GEMINI_API_KEY=AIza... GROQ_API_KEY=gsk_... -a allaml-sat`

## Question Bank Pipeline
The Bluebook PDFs are fully image-based (no text layer). Pipeline:
1. `ocr_pdfs.py` — Tesseract OCR with column-aware cropping:
   - **RW PDFs**: crop top 18% (toolbar), split at 38% width → `--- LEFT ---` (passage) + `--- RIGHT ---` (question+choices)
   - **Math PDFs**: crop top 18% (toolbar), single column OCR
   - **Answer key PDFs**: crop top 18%, single column OCR
2. `build_question_bank.js` — parses OCR text, matches answer keys, writes `question_bank.json`
3. `fill_answers.js` — uses Gemini/Groq/Ollama to fill missing answers (resume-safe)
4. `git add question_bank.json && .\deploy.ps1`

Run: `.\run_builder.ps1` | Watch: `Get-Content builder.log -Wait` | Stop: `.\stop_builder.ps1`

- Tesseract at: `C:\Program Files\Tesseract-OCR\tesseract.exe`
- `ocr_text/` is gitignored — only `question_bank.json` is committed
- To re-OCR: delete relevant `ocr_text/*.txt` files, then run `.\run_builder.ps1`
- PDFs are gitignored — never commit them

## question_bank.json Fields
Each question has: `id`, `num`, `text`, `passage`, `choices`, `answer`, `domain`, `spr`
- `passage` — LEFT column text for RW; empty string for Math
- `answer` — correct letter or null (null = answer key unavailable OR choices incomplete)
- `spr` — true for Math student-produced response questions (no A-D choices)
- **CRITICAL**: `answer` must ONLY be set if the letter exists in `choices` — never set answer to a letter not in choices

## Answer Quality Rules — CRITICAL
- **Never show a wrong answer** — if `answer` letter is not in `choices`, set `answer = null`
- Run `node audit.js` after any question bank rebuild to verify zero invalid answers
- Run `node fix_all.js` to null all invalid answers and fix superscript OCR artifacts
- Known OCR issues: `cm?` = `cm²`, `cm"` = `cm²`, `x?` = `x²` (Tesseract misreads superscripts)
- Known choice extraction issue: only 38% of questions have all 4 choices (OCR column boundary cuts off choices B/C/D)
- Questions with fewer than 4 choices should have `answer = null` unless from official answer key
- **Notation standard**: all math notation uses Unicode symbols — `≤` `≥` `≠` `≈` `×` `÷` `±` `π` `√` `²` `³` — never LaTeX (`\le`, `\frac{}{}`, `$...$`)
- Run `node fix_notation.js` after any rebuild to clean up LaTeX artifacts
- Run `node fix_all_choices.js` to fix garbled/split choices using Gemini
- Run `node fix_garbled.js` to reconstruct completely garbled questions using Gemini

## /questions Route — CRITICAL
Must return `passage` and `answer` fields:
```js
const questions = t.modules[section].map(q => ({
  id: q.id, num: q.num, text: q.text, passage: q.passage || '',
  choices: q.choices, answer: q.answer, domain: q.domain, spr: q.spr || false
}));
```

## UI State Variables
- `reviewMode` — full review after test submission; shows all correct/incorrect
- `explainMode` — set when Explain button clicked; shows ✓/✗ on choices for current question only; resets on navigation
- `lastChatContext` — persists question context across follow-up chat messages
- Both use the same `.correct` / `.incorrect` CSS classes on choice buttons

## Seasonal Themes
- Same 10 themes as Jackpot Analyzer, auto-selected by visitor local date
- Build script: `tools/themes/build-themes.cjs` — rewrites two marker blocks in `public/index.html`
- After any theme edit: `node tools/themes/build-themes.cjs` then deploy
- Preview: `?theme=holiday`, `?theme=halloween`, etc. | Disable: `?theme=off`
- Calendar: holiday(Dec1–Jan6), winter, valentine, stpatrick, spring, summer, july4, fall, halloween, thanksgiving
- z-index stack: `#themeScene` at 0, `#app` at 1 (theme behind content)
- `html.themed` forces `background:transparent` on `html`; base color goes on `body`

## Explanation Popup
- `max_tokens: 8192` on all LLM calls — prevents truncation
- `renderMarkdown()` appends a clickable llama icon "Ask a follow-up in the AI Chat" link after every explanation
- `openChat()` — global alias for `toggleChat()`, used by the chat link in explanations
- Desktop: explanation opens in popup window; uses `window.opener.openChat()` to open chat on parent page
- Mobile: explanation renders in full-screen `#explainOverlay`; `closeExplainOverlay()` closes it
- Syntax rule: never use single quotes inside single-quoted JS strings in HTML — use a named function instead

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
