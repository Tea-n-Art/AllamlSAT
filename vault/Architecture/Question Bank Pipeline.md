# Question Bank Pipeline

The Bluebook PDFs are fully image-based (no selectable text). Pipeline uses local OCR.

## Tools Required (local only)
- Python 3.9+
- PyMuPDF (`pip install pymupdf`)
- Tesseract OCR at `C:\Program Files\Tesseract-OCR\tesseract.exe`
- pytesseract + Pillow (`pip install pytesseract pillow`) — shared with BetterNotesDBA

## OCR Strategy

### RW PDFs (two-column layout)
Each page has the passage on the left (~38% width) and the question+choices on the right.
- Crop top 18% to remove Bluebook toolbar (Section header, timer, progress bar)
- Split at 38% width → LEFT column (passage) + RIGHT column (question+choices)
- Output format per page:
  ```
  --- PAGE N ---
  --- LEFT ---
  [passage text]
  --- RIGHT ---
  [question stem + choices]
  ```

### Math PDFs (single column)
- Crop top 18% to remove toolbar
- Single column OCR
- Question number appears as `N | Mark for Review`
- Choices appear as `@)` `®)` `©)` OCR symbols for A/B/C/D

### Answer Key PDFs
- Crop top 18%, single column
- Pattern: `QUESTION N` followed by `Choice X is the best answer`
- Currently only covers RW Module 1 (33 questions per test)

## Running the Pipeline

### Step 1 — OCR (slow, ~15 min per section type)
```powershell
.\run_builder.ps1
```
Runs `ocr_pdfs.py` in background. Outputs to `ocr_text/`.
- Resume-safe — already-OCR'd files are skipped
- To re-OCR: delete the relevant `ocr_text/*.txt` files first
- Watch: `Get-Content C:\AllamlSAT\builder.log -Wait`
- Stop: `.\stop_builder.ps1`

### Step 2 — Parse OCR text into JSON (fast, seconds)
```powershell
node build_question_bank.js
```

### Step 3 — Commit and deploy
```powershell
git add question_bank.json
.\deploy.ps1
```

## Adding New PDFs
1. Drop new `Digital SAT BBPT#N Math/R&W (upd DATE).pdf` into `C:\AllamlSAT\`
2. Extract answer key from zip bundle if available
3. `.\run_builder.ps1` (skips already-processed PDFs)
4. `node build_question_bank.js`
5. `git add question_bank.json && .\deploy.ps1`

## question_bank.json Structure
```json
{
  "bbpt1": {
    "testId": "bbpt1", "testNum": 1,
    "modules": {
      "Math": [{ "id": "bbpt1_Math_1", "num": 1,
                 "text": "Of 900,000 beads...",
                 "passage": "",
                 "choices": {"A":"8%","B":"36%","C":"72%","D":"92%"},
                 "answer": null, "domain": "math", "spr": false }],
      "RW": [{ "id": "bbpt1_RW_1", "num": 1,
               "text": "Which choice completes the text...",
               "passage": "In habitats with limited nutrients...",
               "choices": {"A":"overreacts","B":"reciprocates","C":"deviates"},
               "answer": "B", "domain": "rw" }]
    }
  }
}
```

## Known Limitations
- Math answers are `null` — answer keys only cover RW Module 1 currently
- Some choices partially extracted (OCR symbol mapping is inconsistent)
- Graph/chart questions extract poorly (no image understanding)
- SPR (student-produced response) Math questions have no choices — `spr: true`
- Some passage/stem noise from OCR (`. roots`, `, ,` punctuation artifacts near column boundary)

## Post-Build Fix Scripts
Run in this order after every rebuild:
```powershell
node build_question_bank.js   # parse OCR
node fill_answers.js          # fill missing answers (Gemini→Groq→Ollama)
node fix_notation.js          # convert LaTeX to Unicode (≤ ≥ √ ² etc.)
node fix_all_choices.js       # fix garbled/split choices via Gemini
node fix_garbled.js           # reconstruct completely garbled questions
node audit.js                 # verify: ALL QUESTIONS HAVE VALID ANSWERS ✓
git add question_bank.json
.\deploy.ps1
```

## Notation Standard
All math notation in question_bank.json uses Unicode — never LaTeX:
| LaTeX | Unicode |
|-------|--------|
| `\le` | ≤ |
| `\ge` | ≥ |
| `\frac{a}{b}` | a/b |
| `\sqrt{x}` | √(x) |
| `\pi` | π |
| `\times` | × |
| `x^2` | x² |
| `$...$` | (remove delimiters) |
