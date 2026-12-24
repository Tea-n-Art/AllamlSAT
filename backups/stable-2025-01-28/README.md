# AllaML SAT Practice Platform

A full-length Digital SAT practice platform replicating the official College Board Bluebook app experience. Hosted at **https://sat.allaml.ai**.

---

## Architecture

```
Browser → sat.allaml.ai → Cloudflare (DNS only) → Fly.io (Docker) → Node.js server
```

- **Backend**: Node.js + Express 5, single `server.js`
- **Frontend**: `public/index.html`, vanilla JS, no framework
- **Hosting**: Fly.io — app `allaml-sat`, region `iad`, 256MB machine (~$1.94/mo)
- **AI Tutor**: Groq `openai/gpt-oss-20b` (primary) → Gemini `gemini-3.5-flash` / `gemini-3.1-flash-lite` (fallback) → rule-based
- **Question Bank**: Pre-built JSON from OCR'd Bluebook PDFs

---

## Repository

- GitHub: https://github.com/Tea-n-Art/AllamlSAT
- Live: https://sat.allaml.ai

---

## Project Structure

```
C:\AllamlSAT\
├── server.js                  # Express backend — routes, AI chat, question bank
├── public/
│   └── index.html             # Frontend SPA — Bluebook-like test UI
├── question_bank.json         # Pre-built question bank (committed to repo)
├── build_question_bank.js     # Node script — parses OCR text into question_bank.json
├── clean_question_bank.js     # MASTER PIPELINE — run after every rebuild (9 steps)
├── generate_explanations.js   # Pre-generates explanations via Groq (resume-safe)
├── generate_missing_explanations.js  # Generates explanations for SPR/missing questions
├── fix_split_choices.js       # Reconstructs OCR-split choices via Gemini (resume-safe)
├── infer_answers.js           # Infers missing MCQ answers via Gemini (resume-safe)
├── mark_all_fixed.js          # Marks all complete choices as choicesFixed:true
├── import_explanations.js     # Imports Gemini batch explanation responses
├── deep_scan.js               # Comprehensive character-level scan, writes scan_report.txt
├── _audit_graphs.js           # Audits questions referencing graphs; flags missing graph data
├── _full_audit.js             # Comprehensive 18-category audit of all questions + passages
├── _deep_audit.js             # Exhaustive per-field audit: garbage prefixes, OCR bleed, placeholders
├── _answer_audit.js           # Structural answer audit: answer-in-choices, SPR, duplicates
├── _answer_sense_check.js     # Semantic answer audit: explanation-letter mismatches
├── _comprehensive_audit.js    # Full quality audit: passages, questions, explanations, choices
├── _regen_explanations.js     # Regenerates stale explanations via Gemini → Groq fallback chain
├── _coverage_check.js         # Per-test answer/explanation coverage breakdown
├── _solve_spr.js              # Attempts to solve SPR questions with missing answers via Gemini
├── _gen_gemini_doc.js         # Generates _spr_gemini_request.md for manual Gemini PDF lookup
├── _regen_spr_explanations.js # Regenerates explanations for newly answered SPR questions
├── _status.js                 # Quick status: garbage, SPR bad answers, partial choices
├── _breakdown.js              # Per-test answer coverage breakdown
├── test_gemini2.js            # Tests which Gemini models are currently available
├── ocr_pdfs.py                # Python script — OCRs PDFs to text using Tesseract
├── render_pdf_pages.py        # Python helper — renders PDF pages to PNG via PyMuPDF
├── run_builder.ps1            # Runs OCR + build in background with logging
├── stop_builder.ps1           # Stops the background builder
├── deploy.ps1                 # Git push + Fly.io deploy
├── Dockerfile                 # Docker image (node:22-slim, no Chromium needed)
├── fly.toml                   # Fly.io app config
├── package.json               # Runtime deps: express only
├── ecosystem.config.js        # PM2 config for local dev (port 7001)
├── start_sat.ps1              # Local dev startup (PM2 + Cloudflare tunnel)
├── sat-tunnel-config.yml      # Cloudflare tunnel config (local only)
├── backups/                   # Local backups of key files (gitignored)
├── Digital SAT BBPT#*.pdf     # Source PDFs (gitignored, local only)
├── ocr_text/                  # OCR output text files (gitignored, local only)
└── builder.log                # Background build log (gitignored)
```

---

## One-Time Setup

### Prerequisites

- Node.js 22+
- Python 3.9+
- Fly.io CLI (`winget install Fly-io.flyctl`)
- Git

### Install Python dependencies

```powershell
pip install pymupdf pytesseract pillow
```

### Install Tesseract OCR

Download from https://github.com/UB-Mannheim/tesseract/wiki and install to:
`C:\Program Files\Tesseract-OCR\tesseract.exe`

(Already installed on this machine — confirmed in BetterNotesDBA `.env`)

### Install Node dependencies

```powershell
cd C:\AllamlSAT
npm install
```

---

## Building the Question Bank

The question bank is built locally from the Bluebook PDFs and committed as `question_bank.json`. This only needs to be re-run when new PDFs are added.

### Step 1 — OCR the PDFs (slow, run once)

```powershell
cd C:\AllamlSAT
.\run_builder.ps1
```

This runs in the background. Watch progress:

```powershell
Get-Content C:\AllamlSAT\builder.log -Wait
```

Stop it:

```powershell
.\stop_builder.ps1
```

The OCR step processes all `Digital SAT BBPT#*.pdf` files and writes text to `ocr_text/`. It resumes automatically if interrupted — already-OCR'd files are skipped.

**Time estimate**: ~10-20 minutes for all 22 PDFs (Tesseract runs locally, no rate limits).

### Step 2 — Parse OCR text into question_bank.json (fast)

```powershell
node build_question_bank.js
```

### Step 3 — Run the master cleaning pipeline

```powershell
node clean_question_bank.js
```

Always run this after any rebuild. Fixes mojibake, garbage prefixes (expanded to catch `a 3]`, `al fa`, `dl 3]`, `real is`, `mal is]`, `One dl ea` and 20+ other OCR prefix variants), **fixes `e` OCR bullet artifact in notes passages**, **strips stray OCR letters/numbers from passage text**, **strips garbage prefixes from question text** (`ee dl`, `tile`, `'he student` etc.), superscripts, **strips OCR right-column choice bleed from question text**, applies all graph/table data, validates answers.

### Step 4 — Generate explanations (new questions only)

```powershell
node generate_explanations.js
```

### Step 5 — Fix split choices and infer missing answers

```powershell
node test_gemini2.js          # check which Gemini model is available
node fix_split_choices.js     # reconstruct OCR-split choices via Gemini
node mark_all_fixed.js        # mark all complete choices as done
node infer_answers.js         # infer missing MCQ answers via Gemini
```

### Step 5b — Recover missing SPR answers (if any)

```powershell
node _coverage_check.js       # identify SPR questions without answers
node _solve_spr.js            # attempt Gemini API solve with rich context
# If questions remain unsolved:
node _gen_gemini_doc.js       # generates _spr_gemini_request.md
# Upload _spr_gemini_request.md to https://gemini.google.com
# Edit ANSWERS dict in _apply_gemini_answers.js, then:
node _apply_gemini_answers.js
node _regen_spr_explanations.js
```

### Step 6 — Run full audit suite

```powershell
node _full_audit.js           # 0 issues expected
node _deep_audit.js           # 0 issues expected
node _answer_audit.js         # 0 issues expected
node _answer_sense_check.js   # 0 issues expected
node _comprehensive_audit.js  # check for truncation, placeholders, corruption
# If _answer_sense_check.js flags stale explanations: node _regen_explanations.js
```

### Step 7 — Commit and deploy

```powershell
git add question_bank.json
.\deploy.ps1
```

### Adding new PDFs

1. Drop new `Digital SAT BBPT#N Math/R&W (upd DATE).pdf` into `C:\AllamlSAT\`
2. Extract answer key from the corresponding zip bundle if not already extracted
3. Run `.\run_builder.ps1` (skips already-processed PDFs)
4. Run `node build_question_bank.js`
5. Run `node clean_question_bank.js`
6. Run `node generate_explanations.js`
7. Run `node fix_split_choices.js` then `node mark_all_fixed.js`
8. Run `node infer_answers.js`
9. Run full audit suite: `node _full_audit.js && node _deep_audit.js && node _answer_audit.js && node _answer_sense_check.js`
10. `git add question_bank.json && .\deploy.ps1`

---

## PDF Source Files

All PDFs live in `C:\AllamlSAT\` root and are **gitignored** (too large for git).

| File pattern | Contents |
|---|---|
| `Digital SAT BBPT#1-11 Math (upd DATE).pdf` | Math modules, questions only (image-based) |
| `Digital SAT BBPT#1-11 R&W (upd DATE).pdf` | Reading & Writing modules (image-based) |
| `sat-practice-test-N-answers-digital.pdf` | Answer keys (extracted from zip bundles) |
| `scoring-sat-practice-test-N-digital.pdf` | Scoring guides |
| `full-length-sat-paper-practice-test_-bundle-N.zip` | Original zip bundles from College Board |

### Extracting answer keys from zips

```powershell
Add-Type -AssemblyName System.IO.Compression.FileSystem
Get-ChildItem 'C:\AllamlSAT\*.zip' | ForEach-Object {
    $zip = [System.IO.Compression.ZipFile]::OpenRead($_.FullName)
    $zip.Entries | Where-Object { $_.Name -like '*answers*' -or $_.Name -like '*scoring*' } | ForEach-Object {
        $dest = 'C:\AllamlSAT\' + $_.Name
        if (-not (Test-Path $dest)) { [System.IO.Compression.ZipFileExtensions]::ExtractToFile($_, $dest) }
    }
    $zip.Dispose()
}
```

---

## Deployment

### Deploy to Fly.io

```powershell
cd C:\AllamlSAT
git add -A
.\deploy.ps1
```

The deploy script:
1. Commits staged changes with a timestamp message
2. Pushes to GitHub (https://github.com/Tea-n-Art/AllamlSAT)
3. Runs `fly deploy --depot=false --ha=false` (single machine, no HA duplicate)
4. Scales to 1 machine
5. Waits for health check to pass

### First-time Fly.io setup (already done)

```powershell
fly launch --name allaml-sat --region iad --no-deploy
fly deploy --depot=false --ha=false
fly scale count 1 --yes -a allaml-sat
fly certs add sat.allaml.ai -a allaml-sat
```

### Fly.io secrets

```powershell
fly secrets set GROQ_API_KEY=gsk_... -a allaml-sat
```

### Useful Fly.io commands

```powershell
fly status -a allaml-sat              # machine status
fly logs -a allaml-sat --no-tail      # recent logs
fly machines list -a allaml-sat       # list machines
fly machine restart <id> -a allaml-sat
fly certs check sat.allaml.ai -a allaml-sat
```

---

## Cloudflare Setup (already done)

### DNS (allaml.ai zone)

| Type | Name | Target | Proxy |
|------|------|--------|-------|
| CNAME | sat | allaml-sat.fly.dev | DNS only (grey cloud) |

**Important**: Must be DNS only (not proxied) for Fly.io TLS to work — same as `jackpot.allaml.ai`.

### Worker route exclusion

`sat.allaml.ai/*` is set to **no worker** so the `*.allaml.ai/*` wildcard Worker route doesn't intercept SAT traffic. This was added via API:

```powershell
$token = "YOUR_WRANGLER_OAUTH_TOKEN"
$zone = "YOUR_ZONE_ID"
Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/zones/$zone/workers/routes" `
  -Method POST `
  -Headers @{ "Authorization" = "Bearer $token"; "Content-Type" = "application/json" } `
  -Body '{"pattern":"sat.allaml.ai/*","script":null}'
```

The Wrangler OAuth token is at:
`C:\Users\Upstairs\AppData\Roaming\xdg.config\.wrangler\config\default.toml`

---

## AI Tutor

The AI tutor uses **Groq** (free tier) as primary with **Gemini** as fallback.

- Primary model: `openai/gpt-oss-20b` via Groq (1000 req/day)
- Fallback: `gemini-3.5-flash` → `gemini-3.1-flash-lite` on 429 (`GEMINI_API_KEY`)
- Rule-based fallback always available (no API needed)
- `gemini-3.8-flash` = 503 high demand — do not use
- Check model availability: `node test_gemini2.js`

### Setting the Groq API key

The same key used by BetterNotesDBA (`C:\BetterNotesDBA\.env`):

```powershell
fly secrets set GROQ_API_KEY=gsk_... -a allaml-sat
```

---

## Local Development

```powershell
cd C:\AllamlSAT
node server.js
```

Opens browser at `http://localhost:7001` automatically.

For PM2 (persistent local server):

```powershell
.\start_sat.ps1     # starts PM2 on port 7001
pm2 logs allaml-sat
pm2 restart allaml-sat
pm2 stop allaml-sat
```

---

## SAT Test Structure (Bluebook)

| Section | Modules | Questions/Module | Time/Module | Total |
|---------|---------|-----------------|-------------|-------|
| Reading & Writing | 2 | 27 | 32 min | 64 min |
| Math | 2 | 22 | 35 min | 70 min |
| **Total** | **4** | | | **134 min** |

- Score range: 400–1600 (200–800 per section)
- Adaptive: Module 2 difficulty based on Module 1 performance
- No penalty for wrong answers — always guess

---

## Related Projects

| Project | URL | Location |
|---------|-----|----------|
| Jackpot Analyzer | https://jackpot.allaml.ai | `C:\Jackpot` |
| AllaML SAT | https://sat.allaml.ai | `C:\AllamlSAT` |
| BetterNotesDBA | localhost:5001 | `C:\BetterNotesDBA` |
| AllaML Landing | https://allaml.ai | `E:\workspace\trademl\website` |
