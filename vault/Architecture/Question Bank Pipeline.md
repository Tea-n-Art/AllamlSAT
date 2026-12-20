# Question Bank Pipeline

The Bluebook PDFs are fully image-based — no selectable text. The pipeline uses local OCR to extract questions.

## Tools Required (local only)
- Python 3.9+
- PyMuPDF (`pip install pymupdf`)
- Tesseract OCR at `C:\Program Files\Tesseract-OCR\tesseract.exe`
- pytesseract + Pillow (`pip install pytesseract pillow`) — already installed (shared with BetterNotesDBA)

## Step 1 — OCR the PDFs
```powershell
.\run_builder.ps1
```
Runs `ocr_pdfs.py` in the background. Outputs to `ocr_text/`.
- Resumes automatically — already-OCR'd files are skipped
- ~10-20 minutes for all 22 PDFs
- Watch: `Get-Content C:\AllamlSAT\builder.log -Wait`
- Stop: `.\stop_builder.ps1`

## Step 2 — Parse OCR text into JSON
```powershell
node build_question_bank.js
```
Runs in seconds. Reads `ocr_text/*.txt`, outputs `question_bank.json`.

## Step 3 — Commit and deploy
```powershell
git add question_bank.json
.\deploy.ps1
```

## PDF Format
Each Bluebook PDF page contains exactly one question. The question number appears in the footer as "Question N of 22" or "Question N of 27". Choices are labeled A–D.

## Answer Keys
Answer key PDFs are extracted from the zip bundles:
```powershell
Add-Type -AssemblyName System.IO.Compression.FileSystem
Get-ChildItem 'C:\AllamlSAT\*.zip' | ForEach-Object {
    $zip = [System.IO.Compression.ZipFile]::OpenRead($_.FullName)
    $zip.Entries | Where-Object { $_.Name -like '*answers*' } | ForEach-Object {
        $dest = 'C:\AllamlSAT\' + $_.Name
        if (-not (Test-Path $dest)) { [System.IO.Compression.ZipFileExtensions]::ExtractToFile($_, $dest) }
    }
    $zip.Dispose()
}
```

## Adding New PDFs
1. Drop new `Digital SAT BBPT#N Math/R&W (upd DATE).pdf` into `C:\AllamlSAT\`
2. Extract answer key from zip bundle
3. `.\run_builder.ps1` (skips already-processed PDFs)
4. `node build_question_bank.js`
5. `git add question_bank.json && .\deploy.ps1`

## question_bank.json Structure
```json
{
  "bbpt1": {
    "testId": "bbpt1",
    "testNum": 1,
    "modules": {
      "Math": [
        {
          "id": "bbpt1_Math_1",
          "num": 1,
          "text": "question text...",
          "choices": { "A": "...", "B": "...", "C": "...", "D": "..." },
          "answer": "C",
          "explanation": null,
          "domain": "math",
          "testId": "bbpt1",
          "section": "Math"
        }
      ],
      "RW": [ ... ]
    }
  }
}
```
