# stop_builder.ps1
$PID_FILE = "C:\AllamlSAT\builder.pid"
if (Test-Path $PID_FILE) {
    $pid = Get-Content $PID_FILE
    Stop-Process -Id $pid -Force -ErrorAction SilentlyContinue
    Remove-Item $PID_FILE -Force
    Write-Host "Builder stopped (PID $pid)" -ForegroundColor Yellow
} else {
    Write-Host "Builder is not running" -ForegroundColor Gray
}
