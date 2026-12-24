# AllaML SAT Practice — Project Steering Rules

## Stack
- **Backend**: Node.js + Express 5, single `server.js`
- **Frontend**: `public/index.html`, vanilla JS, no framework, no bundler
- **Hosting**: Fly.io — app `allaml-sat`, region `iad`, port `8080`, `shared-cpu-1x` 256MB (~$1.94/mo)
- **Deploy**: `deploy.ps1` → `git push` + `fly deploy --depot=false --ha=false` + scale to 1
- **AI Tutor**: Groq `openai/gpt-oss-20b` (1000 req/day) → Gemini `gemini-3.5-flash` / `gemini-3.1-flash-lite` → rule-based fallback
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
2. **Gemini `gemini-3.5-flash`** (`GEMINI_API_KEY`) — fallback, switches to `gemini-3.1-flash-lite` on 429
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

# 7. Infer missing MCQ answers via Gemini
node infer_answers.js         # uses gemini-3.1-flash-lite, resume-safe

# 8. Export for Gemini batch explanation review (optional)
node export_pdf.js            # creates gemini_questions.pdf
# Upload to Gemini with gemini_prompt.md, save response as gemini_explanations.md
node import_explanations.js gemini_explanations.md

# 9. Deploy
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
7. `node infer_answers.js` — infers missing MCQ answers via Gemini from question+explanation (resume-safe)
8. `git add question_bank.json && .\deploy.ps1`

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
- Current graph coverage: 25 questions (10 Desmos equation graphs, 15 Chart.js data charts)
- RW graphs added: bbpt1_RW_10, bbpt3_RW_15, bbpt4_RW_10, bbpt5_RW_11, bbpt5_RW_12, bbpt7_RW_10, bbpt7_RW_11, bbpt8_RW_8, bbpt11_RW_10
- **Graph audit false positives** — questions mentioning "graph"/"figure" that do NOT need a visual chart:
  - Math "graph of y=f(x)" questions: equation-solving context, no chart needed
  - Math "in the figure shown" questions: geometry diagrams, cannot render as Chart.js
  - RW questions with "figure" in literary/art passage text: not a data chart
  - Run `node _audit_graphs.js` to re-audit; remaining 25 flagged are all confirmed false positives

## Question Bank State (as of 2025-01-28)
- 457 total questions | 428 answers (94%) | 457 explanations (100%)
- 25 graphs | 21 tables | 190 choicesFixed
- 29 no-answer = SPR from tests 1–3 (no answer key PDFs exist — expected, by design)
- Per-test coverage: bbpt9=100%, bbpt10=100%, bbpt4=93%, bbpt7=96%, bbpt8=95%, bbpt11=95%, bbpt1=90%, bbpt2=88%, bbpt3=89%, bbpt5=88%, bbpt6=89%
- Latest deployment: `deployment-01MAM4C8P0P6D6MPHHPB4WN0TD`
- Latest backup: `backups/stable-2025-01-28/`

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
- `generate_missing_explanations.js` — generates explanations for questions missing them regardless of answer (handles SPR)
- `infer_answers.js` — infers missing MCQ answers via Gemini using question+choices+explanation (resume-safe)
- `_audit_graphs.js` — audits all questions referencing graphs/charts; flags those missing graph data
- `_full_audit.js` — comprehensive 18-category audit: corrupt choices, garbled text, OCR bleed, passage quality, answer consistency; writes `_full_audit.txt`
- `export_pdf.js` — exports all questions to static SVG HTML + PDF for Gemini batch processing
- `import_explanations.js` — imports Gemini explanation responses into question_bank.json
- `validate_explanations.js` — validates explanation batch files before importing
- `test_gemini2.js` — tests which Gemini models are currently available (200 OK)
- Known OCR issues: `cm?` = `cm²`, `cm"` = `cm²`, `x?` = `x²` (Tesseract misreads superscripts)
- Known false positives in `deep_scan.js`: short valid SAT choices (`is`, `ax`, `6a`), `[See bar graph:]` prefix in bbpt5_RW_12 passage
- `_full_audit.js` false positives (suppressed in script): CHOICE_CUTOFF (SAT choices validly end without terminal punctuation), PASSAGE_CUTOFF (OCR column width truncation — structural, not fixable), PASSAGE_CONTAINS_CHOICE (q24–27 "notes" style questions where passage IS the bullet-point notes), ANSWER_NOT_IN_CHOICES for SPR (numeric answers with empty choices is correct by design)
- **Notation standard**: all math notation uses Unicode symbols — `≤` `≥` `≠` `≈` `×` `÷` `±` `π` `√` `²` `³` — never LaTeX
- Known icon issue: `&#8962;` (⌂) renders as backtick in many fonts — use `&#127968;` (🏠) instead
- Gemini API: `gemini-3.5-flash` (primary, 15 req/min) → `gemini-3.1-flash-lite` on 429. Check with `node test_gemini2.js`
- `gemini-3.8-flash` = 503 (high demand, do not use)
- `tableData` field — included in Gemini prompt automatically for table questions
- `graph` field — rendered client-side + included in Gemini prompt for graph questions
- `choicesFixed` field — set to `true` after choices are confirmed complete

## Graph Audit — Confirmed False Positives
These questions mention "graph" or "figure" but do NOT need a visual chart (confirmed by `node _audit_graphs.js`):
- **Math equation questions** ("graph of y=f(x)" = algebraic context, no chart): bbpt2_Math_22, bbpt2_Math_38, bbpt4_Math_16, bbpt5_Math_8, bbpt8_Math_3, bbpt8_Math_4, bbpt8_Math_11, bbpt9_Math_6, bbpt9_Math_19
- **Geometry diagram questions** ("figure shown" = geometric diagram, cannot render): bbpt3_Math_11, bbpt6_Math_17, bbpt7_Math_5, bbpt11_Math_9, bbpt11_Math_15, bbpt11_Math_18
- **bbpt6_Math_6** — original graph unrecoverable from OCR (noted in question text already)
- **RW literary/art questions** ("figure" in passage text, not a data chart): bbpt1_RW_11, bbpt1_RW_18, bbpt2_RW_1, bbpt3_RW_5, bbpt5_RW_26, bbpt6_RW_6, bbpt7_RW_2, bbpt7_RW_15, bbpt8_RW_22

## Full Audit — Confirmed Fixed Issues (2025-01-28)
Run `node _full_audit.js` after any question bank change. Current state: **0 issues**.
Fixed in this session (27 questions across 6 categories):
- **Corrupt/identical choices** replaced from OCR: bbpt11_RW_9 (all 4 identical), bbpt10_RW_8 (A=B dupe), bbpt11_RW_15 (B/C/D corrupted)
- **Garbled/truncated question text** fixed: bbpt11_Math_4, bbpt11_Math_8, bbpt11_Math_12, bbpt11_Math_14, bbpt11_Math_19, bbpt10_Math_18, bbpt4_RW_5, bbpt5_RW_8, bbpt9_RW_14
- **Choices embedded in question text** stripped: bbpt9_RW_1, bbpt9_RW_18, bbpt8_RW_22, bbpt4_RW_7
- **Missing passage** restored from OCR: bbpt9_RW_9 (Wagner/orchestra passage + correct question + choices)
- **OCR garbage** stripped from text: bbpt8_Math_18 (`sss` prefix + SPR directions)
- **Generic question text** completed: bbpt4_RW_5, bbpt5_RW_6, bbpt6_RW_10, bbpt6_RW_27, bbpt7_RW_5
- **Passage OCR noise** cleaned: bbpt3_RW_15 (graph image bleed removed)
- **Answer inferred** via Gemini: bbpt10_Math_18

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
