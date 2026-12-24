# run_builder.ps1 — OCR all PDFs then build question_bank.json
# Step 1 (slow, runs once): python ocr_pdfs.py
# Step 2 (fast): node build_question_bank.js
# Resumes automatically — already-OCR'd PDFs are skipped

$LOG = "C:\AllamlSAT\builder.log"
$ERR = "C:\AllamlSAT\builder_err.log"
$PID_FILE = "C:\AllamlSAT\builder.pid"

if (Test-Path $PID_FILE) {
    $oldPid = Get-Content $PID_FILE
    if (Get-Process -Id $oldPid -ErrorAction SilentlyContinue) {
        Write-Host "Builder already running (PID $oldPid)" -ForegroundColor Yellow
        Write-Host "Watch: Get-Content $LOG -Wait"
        exit 0
    }
    Remove-Item $PID_FILE -Force
}

# Load .env if present
if (Test-Path 'C:\AllamlSAT\.env') {
    Get-Content 'C:\AllamlSAT\.env' | ForEach-Object {
        if ($_ -match '^([A-Z_]+)=(.+)$') {
            [System.Environment]::SetEnvironmentVariable($Matches[1], $Matches[2].Trim(), 'Process')
        }
    }
    Write-Host "Loaded .env" -ForegroundColor Gray
}

# Run OCR + parse as a single background job
$script = @"
cd C:\AllamlSAT
python ocr_pdfs.py
node build_question_bank.js
"@

$proc = Start-Process -FilePath "powershell" `
    -ArgumentList "-NoProfile", "-Command", $script `
    -WorkingDirectory "C:\AllamlSAT" `
    -RedirectStandardOutput $LOG `
    -RedirectStandardError $ERR `
    -NoNewWindow `
    -PassThru

$proc.Id | Out-File $PID_FILE -Encoding ascii

Write-Host "Builder started (PID $($proc.Id))" -ForegroundColor Green
Write-Host "Watch:  Get-Content $LOG -Wait" -ForegroundColor White
Write-Host "Errors: Get-Content $ERR -Wait" -ForegroundColor White
Write-Host "Stop:   .\stop_builder.ps1" -ForegroundColor White
