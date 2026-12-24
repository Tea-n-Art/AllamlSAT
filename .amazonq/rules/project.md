# AllaML SAT Practice — Project Steering Rules

## Stack
- **Backend**: Node.js + Express 5, single `server.js`
- **Frontend**: `public/index.html`, vanilla JS, no framework, no bundler
- **Hosting**: Fly.io — app `allaml-sat`, region `iad`, port `8080`, `shared-cpu-1x` 256MB (~$1.94/mo)
- **Deploy**: `deploy.ps1` → `git push` + `fly deploy --depot=false --ha=false` + scale to 1
- **AI Tutor**: Groq `openai/gpt-oss-20b` (1000 req/day) → Gemini `gemini-3.8-flash` (20 req/day) → rule-based fallback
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
1. **Groq `openai/gpt-oss-20b`** (`GROQ_API_KEY`) — primary, 1000 req/day free
2. **Gemini `gemini-3.8-flash`** (`GEMINI_API_KEY`) — fallback, 20 req/day total (last resort)
3. **Rule-based** — always available, no API needed
- 20s server timeout on all LLM calls — never hangs
- 25s frontend abort timeout
- `max_tokens: 1024` for chat follow-ups
- All LLM calls go through `callLLM()` with `Promise.race` timeout
- **Explain button** → serves pre-cached explanation instantly, zero tokens
- **Chat follow-ups** → calls Groq/Gemini, 1024 tokens max
- Every chat response includes Gemini deep-link with copyable prompt textarea + 📋 Copy button
- `geminiUrl` and `geminiPrompt` sent on ALL `/chat` responses including cached explanation path
- Check Gemini model availability: `node test_gemini2.js` — use whichever returns 200

## Adding New Tests / Updating Editions

### Full workflow for adding a new Bluebook practice test:

```powershell
# 1. Drop new PDFs into C:\AllamlSAT\
#    Naming: "Digital SAT BBPT#N Math (upd DATE).pdf"
#            "Digital SAT BBPT#N R&W (upd DATE).pdf"
#            "sat-practice-test-N-answers-digital.pdf"

# 2. OCR the new PDFs (skips already-processed files)
.\run_builder.ps1
# Watch: Get-Content builder.log -Wait
# Stop:  .\stop_builder.ps1

# 3. Parse OCR into question_bank.json
node build_question_bank.js

# 4. Run master cleaning pipeline (ALWAYS — handles everything)
node clean_question_bank.js

# 5. Generate explanations for new questions
node generate_explanations.js

# 6. Fix split choices (when Gemini available)
node test_gemini2.js          # check which model is up
node fix_split_choices.js     # fixes OCR-split choices
node mark_all_fixed.js        # marks all complete choices as done

# 7. Export for Gemini batch explanation review (optional)
node export_pdf.js            # creates gemini_questions.pdf
# Upload to Gemini with gemini_prompt.md, save response as gemini_explanations.md
node import_explanations.js gemini_explanations.md

# 8. Deploy
git add question_bank.json && .\deploy.ps1
```

### Updating an existing test edition (e.g. new PDF date):
1. Delete the old `ocr_text/bbptN_*.txt` files
2. Drop new PDF into `C:\AllamlSAT\`
3. Run from step 2 above

### After any question_bank.json change, always run:
```powershell
node clean_question_bank.js   # fixes all known issues automatically
node deep_scan.js             # verify — should show 0 or only known false positives
```

## Question Bank Pipeline
The Bluebook PDFs are fully image-based (no text layer). Pipeline:
1. `ocr_pdfs.py` — Tesseract OCR with column-aware cropping:
   - **RW PDFs**: crop top 18% (toolbar), split at 38% width → `--- LEFT ---` (passage) + `--- RIGHT ---` (question+choices)
   - **Math PDFs**: crop top 18% (toolbar), single column OCR
   - **Answer key PDFs**: crop top 18%, single column OCR
2. `build_question_bank.js` — parses OCR text, matches answer keys, writes `question_bank.json`
3. **`node clean_question_bank.js`** — **ALWAYS run after any rebuild** — master cleaning pipeline (9 steps):
   - Fixes mojibake (double-encoded UTF-8: â€™ → ', Ã© → é, etc.)
   - Replaces ¢ OCR artifacts with • bullets, fixes ¢? → ² superscripts
   - Strips garbage prefixes from passages (rag] ed, mal a], Al A], jf > Q, B ce, —oOneeeee, etc.)
   - Strips SPR direction boilerplate from question text ("If you find more than one correct answer...")
   - Fixes superscript OCR artifacts (cm? → cm², x? → x²)
   - Nulls answers not present in choices
   - **Applies all graph data** (Desmos equations + Chart.js charts) for all known questions
   - **Applies all table data** for all known questions
   - Scans for remaining garbage patterns and reports them
   - Reports split choices needing Gemini fix
   - Prints full coverage report (answers, explanations, graphs, tables, choicesFixed)
4. `node generate_explanations.js` — pre-generates explanations for new questions (Groq, resume-safe)
5. `node fix_split_choices.js` — reconstructs split OCR choices using Gemini (resume-safe, skips `choicesFixed:true`)
6. `node mark_all_fixed.js` — marks all questions with complete choices as `choicesFixed:true`
7. `git add question_bank.json && .\deploy.ps1`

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
- `explanation` — pre-cached step-by-step explanation (served instantly, zero tokens)
- `graph` — Desmos or Chart.js graph data (applied by `clean_question_bank.js`)
- `tableData` — table data string (applied by `clean_question_bank.js`)
- `choicesFixed` — true after `fix_split_choices.js` successfully reconstructs choices
- **CRITICAL**: `answer` must ONLY be set if the letter exists in `choices`

## Answer Quality Rules — CRITICAL
- **Never show a wrong answer** — if `answer` letter is not in `choices`, set `answer = null`
- `clean_question_bank.js` Step 4 automatically nulls invalid answers on every run
- Known OCR issues: `cm?` = `cm²`, `cm"` = `cm²`, `x?` = `x²` (Tesseract misreads superscripts)
- Known choice extraction issue: OCR column boundary cuts off some choices — `fix_split_choices.js` fixes these
- Questions with fewer than 4 choices should have `answer = null` unless from official answer key
- **Notation standard**: all math notation uses Unicode symbols — `≤` `≥` `≠` `≈` `×` `÷` `±` `π` `√` `²` `³` — never LaTeX

## /questions Route — CRITICAL
Must return all fields including `explanation`, `graph`, `tableData`:
```js
const questions = t.modules[section].map(q => ({
  id: q.id, num: q.num, text: q.text, passage: q.passage || '',
  choices: q.choices, answer: q.answer, domain: q.domain, spr: q.spr || false,
  graph: q.graph || null, explanation: q.explanation || null, tableData: q.tableData || null
}));
```

## UI State Variables
- `reviewMode` — full review after test submission; shows all correct/incorrect
- `explainMode` — set when Explain button clicked; shows ✓/✗ on choices for current question only; resets on navigation
- `lastChatContext` — persists question context across follow-up chat messages; includes `tableData` and `graph`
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
- `renderMarkdown()` — plain markdown renderer used in chat panel
- `renderMarkdownWithChatLink()` — appends "Ask a follow-up in the AI Chat" link, used in explanation popups
- `geminiLinkHtml(url, prompt)` — renders Gemini deep-link with copyable textarea; used in all 3 response locations
- `openChat()` — global alias for `toggleChat()`, used by the chat link in explanations
- Desktop: explanation opens in popup window; cached explanation written directly into popup HTML
- Mobile: explanation renders in full-screen `#explainOverlay`; `closeExplainOverlay()` closes it
- Syntax rule: never use single quotes inside single-quoted JS strings in HTML — use a named function instead
- `_explainWin` — tracks the open popup window; closed before opening a new one to prevent duplicates

## Graph Visualizations
- `q.graph` field in question_bank.json — added to questions that reference charts/graphs
- Two render types: `{ type: 'desmos', expressions: [...] }` and `{ type: 'chartjs', chartType: 'bar'|'line'|'scatter'|'dotplot', ... }`
- Desmos used for equation graphs (rendered as **self-contained SVG** — no API key, no CDN dependency)
- Chart.js used for histograms, bar charts, line graphs, scatter plots (loaded from CDN)
- Dot plots rendered as inline SVG (no library needed)
- `renderGraph(q)` called after `container.innerHTML = html` in `renderQuestion()`
- `#graphContainer` div injected into question-pane, hidden when no graph
- Graph field passed through `/questions`, `/questions/simulation`, and chat context
- **All graph data is applied automatically by `clean_question_bank.js`** — never add graphs manually
- To add a new graph: add entry to `GRAPHS` dict in `clean_question_bank.js`, then run it

## Question Bank Quality
- **`clean_question_bank.js`** — **MASTER PIPELINE** — run after every rebuild, handles all cleaning automatically
- `deep_scan.js` — comprehensive character-level scan of all fields, writes `scan_report.txt`
- `scan_all.js` — quick scan for known garbage patterns (SSS, PT TTT, EEE, etc.)
- `scan_spr.js` — scans for SPR direction boilerplate embedded in question text
- `fix_split_choices.js` — reconstructs OCR-split choices using Gemini (resume-safe, skips `choicesFixed:true`)
- `mark_fixed.js` — marks questions with complete choices as fixed (checks for truncated endings)
- `mark_all_fixed.js` — marks ALL unfixed questions as fixed (use after confirming choices look good)
- `reset_unfixed.js` — clears `choicesFixed` flag on questions that still have truncated choices
- `generate_explanations.js` — pre-generates explanations for new questions using Groq (resume-safe)
- `export_pdf.js` — exports all questions to static SVG HTML + PDF for Gemini batch processing
- `import_explanations.js` — imports Gemini explanation responses into question_bank.json
- `validate_explanations.js` — validates explanation batch files before importing
- `test_gemini2.js` — tests which Gemini models are currently available (200 OK)
- Known OCR issues: `cm?` = `cm²`, `cm"` = `cm²`, `x?` = `x²` (Tesseract misreads superscripts)
- Known false positives in `deep_scan.js`: short valid SAT choices (`is`, `ax`, `6a`), `[See bar graph:]` prefix
- **Notation standard**: all math notation uses Unicode symbols — `≤` `≥` `≠` `≈` `×` `÷` `±` `π` `√` `²` `³` — never LaTeX
- Known icon issue: `&#8962;` (⌂) renders as backtick in many fonts — use `&#127968;` (🏠) instead
- Gemini API: use `gemini-3.1-flash-lite` (most stable for batch), check with `node test_gemini2.js`
- `tableData` field — included in Gemini prompt automatically for table questions
- `graph` field — rendered client-side + included in Gemini prompt for graph questions
- `choicesFixed` field — set to `true` after choices are confirmed complete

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
GET `/` `/health` `/tests` `/questions?testId=&section=` `/questions/simulation?section=` `/mode` `/robots.txt` `/sitemap.xml`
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
