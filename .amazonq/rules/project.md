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
   - **Fixes `e ` OCR bullet artifact** in notes-style passages (`e Capital` → `• Capital` after newline, colon, or period)
   - Strips garbage prefixes from passages (rag] ed, mal a], Al A], jf > Q, B ce, —oOneeeee, One dl ea, etc.)
   - Strips SPR direction boilerplate from question text ("If you find more than one correct answer...")
   - **Strips OCR right-column bleed** from question text — catches both `| (A) text | ay |` and `| @) text |` patterns; strips trailing pipes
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
- **`closeExplainOverlay()` MUST be global** — defined outside `askHint()`, just before `openChat()`; overlay close button calls it via `onclick=` which requires global scope
- **`overflow:hidden` lifecycle**: set when overlay opens (inside `askHint`); cleared ONLY by `closeExplainOverlay()` — never reset in fetch callbacks
- **`w.document.*` calls MUST be guarded** with `if (!isMobile && w)` — `w` is `null` on mobile
- Syntax rule: never use single quotes inside single-quoted JS strings in HTML — use a named function instead
- `_explainWin` — tracks the open popup window; closed before opening a new one to prevent duplicates

## Graph Visualizations
- `q.graph` field in question_bank.json — added to questions that reference charts/graphs
- Two render types: `{ type: 'desmos', expressions: [...] }` and `{ type: 'chartjs', chartType: 'bar'|'line'|'scatter'|'dotplot', ... }`
- Desmos used for equation graphs (rendered as **self-contained SVG** — no API key, no CDN dependency)
- Chart.js used for histograms, bar charts, line graphs, scatter plots (loaded from CDN)
- Dot plots rendered as inline SVG (no library needed)
- `renderGraph(q)` called after `container.innerHTML = html` in `renderQuestion()`
- `#graphContainer` div injected into **passage-pane for RW questions** (so graph appears alongside passage); injected into question-pane for Math questions
- RW graphs render above the passage text in the left pane — students see chart + passage together
- RW graph passages use `[See graph/bar chart: description]` placeholder at the start so the passage text is clean; the actual chart renders via `q.graph`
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

## Question Bank State (as of 2025-12-24)
- 457 total questions | **457 answers (100%)** | 457 explanations (100%)
- 25 graphs | 22 tables | 191 choicesFixed
- 0 no-answer questions — complete coverage achieved
- 0 truncated passages — all 27 completed
- 0 OCR passage artifacts — comprehensive sweep complete
- Per-test coverage: all tests 100% except bbpt2=95%, bbpt3=96%, bbpt5=94%, bbpt6=92%
- Latest deployment: `deployment-01MANAR63W3PERXQZS0YJEECAS`
- Latest backup: `backups/stable-2025-12-25b/`

## SPR Answer Recovery — Process for Missing Equations/Figures
When OCR fails to capture equations, graphs, or figures for SPR questions:
1. Run `node _coverage_check.js` to identify SPR questions without answers
2. Run `node _solve_spr.js` — attempts Gemini API with rich context prompts (Gemini-first chain)
3. For questions Gemini cannot solve via API, run `node _gen_gemini_doc.js` to generate `_spr_gemini_request.md`
4. Upload `_spr_gemini_request.md` to https://gemini.google.com — ask Gemini to look up each question in the specified College Board Bluebook PDF
5. Apply responses with `node _apply_gemini_answers.js` (edit the ANSWERS dict first)
6. Run `node _regen_spr_explanations.js` to regenerate stale explanations for newly answered questions
7. Run all 4 audits to confirm 0 issues
- **SPR mislabeled as MCQ**: some questions have `spr=true` but also have A-D choices — set `spr=false` and use letter answer
- **bbpt7_Math_26**: was mislabeled SPR, corrected to MCQ with answer=B (slope≈2); graph line updated to slope=2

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
- `_deep_audit.js` — exhaustive per-field audit of every passage, question text, and choice for garbage prefixes, OCR artifacts, column bleed, placeholders; writes `_deep_audit.txt`
- `_answer_audit.js` — structural answer audit: answer-not-in-choices, SPR letter answers, duplicate choices, corrupted placeholders
- `_answer_sense_check.js` — semantic answer audit: explanation-letter mismatches, garbage in answer text; writes `_answer_sense.txt`
- `_comprehensive_audit.js` — full quality audit of passages, questions, explanations and choices for truncation, corruption, placeholder text, and grammar issues
- `_regen_explanations.js` — regenerates stale explanations (wrong letter reference); model chain: gemini-3.5-flash → gemini-3.1-flash-lite → groq; resume-safe
- `export_pdf.js` — exports all questions to static SVG HTML + PDF for Gemini batch processing
- `import_explanations.js` — imports Gemini explanation responses into question_bank.json
- `validate_explanations.js` — validates explanation batch files before importing
- `test_gemini2.js` — tests which Gemini models are currently available (200 OK)
- Known OCR issues: `cm?` = `cm²`, `cm"` = `cm²`, `x?` = `x²` (Tesseract misreads superscripts)
- Known false positives in `deep_scan.js`: short valid SAT choices (`is`, `ax`, `6a`), `[See bar graph:]` prefix in bbpt5_RW_12 passage
- `_full_audit.js` false positives (suppressed in script): CHOICE_CUTOFF (SAT choices validly end without terminal punctuation), PASSAGE_CONTAINS_CHOICE (q24–27 "notes" style questions where passage IS the bullet-point notes), ANSWER_NOT_IN_CHOICES for SPR (numeric answers with empty choices is correct by design)
- `_dump_truncated.js` — scans for passages/questions ending mid-sentence; should report 0 after all fixes applied
- `_scan_passages.js` — targeted OCR artifact scan (Ina, EF prefix, stray letters, Abd'a8tart, etc.)
- `_scan_blanks.js` — scans for garbled blank patterns (`____—_—`, `____word`) across all passages and question text
- `_deep_scan_all.js` — exhaustive passage scan: stray punctuation, bracket artifacts, OCR tokens, sentence capitalization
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

## Full Audit — Confirmed Fixed Issues (2025-12-24)
Run `node _full_audit.js` + `node _deep_audit.js` + `node _answer_audit.js` + `node _answer_sense_check.js` + `node _dump_truncated.js` after any question bank change. Current state: **0 issues across all audits, 0 truncated passages**.

### Session 1 (initial quality sweep — 100+ questions):
- **Corrupt/identical choices** replaced: bbpt11_RW_9, bbpt10_RW_8, bbpt11_RW_15
- **Garbled/truncated question text** fixed: bbpt11_Math_4/8/12/14/19, bbpt10_Math_18, bbpt4_RW_5, bbpt5_RW_8, bbpt9_RW_14
- **OCR right-column bleed** stripped: bbpt9_RW_1/18, bbpt8_RW_22, bbpt4_RW_7, bbpt11_RW_2/3/4/18/19/20
- **Missing passages** restored: bbpt9_RW_9 (Wagner/orchestra), bbpt10_RW_6 (jazz tap dance)
- **Passage garbage prefixes** stripped (3 passes): 60+ passages across bbpt1–9 (rag], rad, fag], mal, al fa, a 3], dl 3], real is, One dl ea, etc.)
- **`e` bullet OCR artifact fixed**: 34 notes-style passages; `clean_question_bank.js` Step 2 converts `\n e Capital` → `\n • Capital`
- **RW graph passages cleaned**: bbpt3_RW_15, bbpt4_RW_10, bbpt5_RW_11, bbpt8_RW_8, bbpt11_RW_10
- **Passage inline OCR artifacts fixed**: 30 passages (stray W/V/E/L/Z/0/1, doubled letters)
- **Question text garbage prefixes stripped**: 24 questions (ee dl, ad bs, tile, fae | a, 'he student etc.)
- **Backslash artifacts fixed**: LaTeX `\%` → `%`, stray `\` from 4 questions
- **`_answer_sense_check.js` allowlist**: bbpt2_RW_18, bbpt2_RW_20, bbpt11_RW_15, bbpt11_RW_16
- **Stale explanations regenerated**: 62 questions across bbpt1–11
- **Wrong answer corrected**: bbpt8_RW_23 C → A
- **SPR answers recovered**: 29 previously unanswered SPR questions
- **SPR mislabeling fixed**: bbpt7_Math_26 spr=true → spr=false (MCQ), answer=B
- **Bleed detection hardened**: `clean_question_bank.js` Step 3 auto-strips `| @) text |` + trailing pipes; 34 additional questions fixed
- **Placeholder explanations regenerated**: 19 questions
- **Truncated passages reconstructed**: bbpt8_RW_6, bbpt10_RW_24, bbpt5_RW_27, bbpt2_RW_27, bbpt3_RW_2
- **Truncated question text completed**: bbpt7_RW_2, bbpt8_RW_1, bbpt8_RW_4

### Session 2 (passage OCR artifact sweep — 19 fixes across 12 questions):
- **Stray letter/symbol artifacts stripped**: bbpt1_RW_16 (`_` `~` `(—` `= `), bbpt1_RW_27 (`7] a]`), bbpt2_RW_2 (stray `A`), bbpt2_RW_21 (`C4]` stray `E` `_` `f` `>`), bbpt2_RW_22 (stray `A`, `Asia- .`, `]`), bbpt7_RW_14 (`EF` prefix), bbpt10_RW_25 (stray `E`), bbpt11_RW_15 (`___—_—sit` → `___`, `Black C` → `Black Chicago`)
- **OCR ligature**: bbpt2_RW_15 `Mufioz` → `Muñoz-Rodríguez`
- **OCR digit in name**: bbpt7_RW_14 `Abd'a8tart` → `Abd'astart`
- **Passage content**: bbpt2_RW_14 (`a] "` `ensuring = that` `their me agricultural`), bbpt4_RW_20 (added `The`), bbpt4_RW_26 (`Ina` → `In a`, `Innear` → `In near`), bbpt5_RW_17 (`Ina` → `In a`), bbpt7_RW_10 (`Ina` → `In a`)
- **Question text**: bbpt2_RW_14 (`(hich` → `Which`, stripped choice bleed), bbpt2_RW_22 (`=nglish` → `English`), bbpt10_RW_25 (stripped choice bleed)
- **bbpt8_RW_9**: garbled OCR table reconstructed as clean markdown; `paleontologists F Emily` → `paleontologists like Emily`; `force n significantly` → `force is significantly`
- **`Ina`/`Innear` auto-fix** added to `clean_question_bank.js` Step 3
- **bbpt8_RW_9 + bbpt10_RW_12 table data** added to `clean_question_bank.js` Step 6 (tables: 21 → 22)

### Session 4 (garbled blank OCR artifacts — 6 passages):
- **`____—_—s<word>`** pattern fixed: bbpt3_RW_21 (Charpentier/CRISPR `bacteria____—_—sa tool`), bbpt11_RW_15 (`___—_—sit would become`)
- **`____<letter>` merge** fixed: bbpt1_RW_2 (`butless____sin` → `but less ____ in`), bbpt1_RW_20 (`_____in` → `____ in`), bbpt2_RW_17 (`____a television` → `____ a television`), bbpt2_RW_22 (`____its` → `____ its`)
- **Additional passage artifacts**: bbpt1_RW_20 (stray `,` and `]`), bbpt2_RW_17 (stray `,` and `]`)
- **Auto-fixes added to `clean_question_bank.js` Step 3**: `____—_—s<word>` → `____ <word>` and `____<letter>` → `____ <letter>`

### Session 6 (mobile explain crashes — 4 bugs fixed):
- **`callGemini` used `gemini-3.8-flash`** (503 high demand) — changed to `gemini-3.5-flash`; was causing 20s hang on every Groq failure
- **Desktop cached explanation never showed** — popup opened with spinner but `return` fired before writing explanation into it; fixed to write `q.explanation` into popup before returning
- **Mobile overlay stuck / page frozen** — `document.body.style.overflow = ''` was reset while overlay was still open on the cached path; removed premature reset
- **Timeout errors silently swallowed on mobile** — `AbortError` was excluded from catch block leaving spinner spinning forever; now shows "Request timed out" message
- **Frontend abort timeout** increased 25s → 30s to give server's 20s LLM timeout room to complete
- **Duplicate graph block** in `buildGeminiPrompt` removed
- **Wrong Gemini rate limit comment** fixed (was "20 req/day", is "15 req/min")

### Session 7 (mobile explain close button — 4 bugs fixed, fully hardened):
- **`w.document.open()` crash on mobile** — was called unconditionally; `w=null` on mobile → `TypeError` crashed entire `askHint()` before fetch started; wrapped in `if (!isMobile && w)`
- **Close button did nothing** — `closeExplainOverlay` was a local function inside `askHint()`; `onclick="closeExplainOverlay()"` calls it as a global which didn't exist; moved to global scope just before `openChat()`
- **`overflow:hidden` reset while overlay still open** — fetch success and catch paths both called `document.body.style.overflow = ''` while overlay was still visible; removed both — only `closeExplainOverlay()` resets overflow
- **`AbortController` leak on cached path** — timer created before the `if (q.explanation) { return; }` check, so it fired 30s later on every cached explain; moved `AbortController` + `fetch` into the else branch after the cached check
- **Extra `{` brace** in catch block removed (cosmetic)
- **Final `askHint` invariants**: `overflow=hidden` set once on overlay open; `overflow=''` only in `closeExplainOverlay()`; all `w.document.*` calls guarded by `if (!isMobile && w)` or `else if (w && !w.closed)`; `AbortController` only created when fetch is actually needed

### Session 5 (comprehensive RW passage sweep — 140+ fixes across all 11 tests):
- **Stray punctuation** (`, ` mid-sentence, `. ` artifacts): bbpt1_RW_1/3/4/17/18/19/21/22/23/24, bbpt2_RW_4/11/16/19/23/24, bbpt3_RW_3/8
- **Stray bracket artifacts** (`] `, `[ `): bbpt1_RW_17/18/19/21/22, bbpt2_RW_16/19/23, bbpt3_RW_6
- **Garbled blanks** (`__` → `____`): bbpt1_RW_1/3/5/17/18/19/21/22, bbpt2_RW_6/23, bbpt3_RW_1/3/18/19/20/22, bbpt4_RW_15/17/18/21/22/23, bbpt5_RW_17, bbpt6_RW_15/17/18/20/21, bbpt11_RW_2/4/13/19/20
- **`0)` OCR artifacts**: bbpt11_RW_16/18/20
- **Stray OCR tokens** (`qq`, `= oO]`, `Lone =`, `Mo `, `m7]`, `= al`, `eal`): bbpt1_RW_26, bbpt2_RW_5, bbpt6_RW_8/26/27, bbpt7_RW_27, bbpt8_RW_27, bbpt10_RW_27
- **Sentence capitalization**: bbpt1_RW_23 (`the Sun` → `The Sun`), bbpt2_RW_24 (`archaeologists'` → `Archaeologists'`)
- **`e •` bullet artifacts**: bbpt11_RW_24/27, bbpt9_RW_25
- **Choice bleed in question text**: bbpt8_RW_10
- **10 full passage reconstructions**: bbpt1_RW_15 (tanager/carotenoid), bbpt2_RW_7 (mixopterid eurypterids), bbpt3_RW_9 (phytoplankton Text 1+2), bbpt4_RW_5 (maple sap harvesting), bbpt4_RW_9 (panther worm Text 1+2), bbpt6_RW_13 (precipitation/aquifer table), bbpt6_RW_19 (Richard Serra), bbpt8_RW_7 (Lewis Carroll crowd scene), bbpt8_RW_12 (deep-sea fish table), bbpt9_RW_6 (phytoplankton Text 1+2), bbpt9_RW_7 (mixopterid eurypterids), bbpt10_RW_10 (marmot/squirrel torpor), bbpt11_RW_21/22/23 (topographic maps, Quaoar ring, Dust Bowl)

### Session 3 (complete all 27 truncated passages):
- **14 intentional blanks** (`____` marker added): bbpt2_RW_13/14/15, bbpt3_RW_14/16/17, bbpt4_RW_16, bbpt5_RW_15, bbpt6_RW_14, bbpt7_RW_12/13/14, bbpt8_RW_13/14, bbpt11_RW_14
- **8 OCR-damaged passages reconstructed**: bbpt1_RW_10 (coral/oxygenation), bbpt5_RW_8 (Text 1+2 automation/art), bbpt5_RW_10 (placebo study), bbpt5_RW_12 (lizard speed), bbpt7_RW_10 (urban expansion), bbpt7_RW_11 (Chinese imports + question text restored), bbpt10_RW_12 (France/US employment), bbpt4_RW_26 (auks landing, final bullet: "only around 10%")
- **5 partial truncations completed**: bbpt1_RW_27 (final bullet period), bbpt3_RW_14 (`____`), bbpt4_RW_10 (`____`), bbpt5_RW_13 (`____`), bbpt11_RW_12 (`____` + table placeholder)
- **`____` blank auto-marker** added to `clean_question_bank.js` Step 3
- **0 truncated passages remaining**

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
