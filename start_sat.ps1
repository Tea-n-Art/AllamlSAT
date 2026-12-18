# start_sat.ps1 — Start AllaML SAT locally with PM2 + Cloudflare Tunnel
Set-Location C:\AllamlSAT

Write-Host "Stopping existing processes..." -ForegroundColor Yellow
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Get-Process -Name "cloudflared" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Seconds 2

# Clean PM2 socket files
$sockFiles = @("$env:TEMP\rpc.sock", "$env:TEMP\pub.sock")
foreach ($f in $sockFiles) { if (Test-Path $f) { Remove-Item $f -Force -ErrorAction SilentlyContinue } }

pm2 kill 2>$null
Start-Sleep -Seconds 1
Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue

Write-Host "Starting PM2..." -ForegroundColor Green
pm2 start ecosystem.config.js
pm2 save

Write-Host "Starting Cloudflare Tunnel (sat.allaml.ai)..." -ForegroundColor Green
Start-Process -FilePath "cloudflared" -ArgumentList "tunnel --config sat-tunnel-config.yml run" -WindowStyle Minimized

Write-Host ""
Write-Host "AllaML SAT is running!" -ForegroundColor Cyan
Write-Host "  Local:  http://localhost:7001" -ForegroundColor White
Write-Host "  Public: https://sat.allaml.ai" -ForegroundColor White
Write-Host ""
Start-Process "http://localhost:7001"
