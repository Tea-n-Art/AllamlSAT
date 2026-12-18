# deploy.ps1 — push to GitHub then deploy to Fly.io
# Stage your changes first: git add -A (PDFs are gitignored — they live on the Fly volume)

Write-Host ""
Write-Host " Pushing to GitHub..." -ForegroundColor Cyan
git commit -m "Deploy $(Get-Date -Format 'yyyy-MM-dd HH:mm')" 2>$null
git push
if ($LASTEXITCODE -ne 0) { Write-Host " Git push failed." -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host " Deploying to Fly.io..." -ForegroundColor Cyan
fly deploy --depot=false --ha=false
if ($LASTEXITCODE -ne 0) { Write-Host " Deploy failed." -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host " Scaling to 1 machine..." -ForegroundColor Cyan
fly scale count 1 --yes -a allaml-sat

Write-Host ""
Write-Host " Verifying machine is running..." -ForegroundColor Cyan
$maxWait = 30
$waited = 0
$state = ""
do {
    Start-Sleep -Seconds 3
    $waited += 3
    $statusJson = fly status -a allaml-sat --json 2>$null
    $status = $statusJson | ConvertFrom-Json
    $state = $status.Machines[0].state
    Write-Host "  Machine state: $state" -ForegroundColor Gray
    if ($state -eq "stopped") {
        Write-Host " Machine stopped - starting it..." -ForegroundColor Yellow
        fly machine start $status.Machines[0].id -a allaml-sat 2>$null
    }
} while ($state -ne "started" -and $waited -lt $maxWait)

if ($state -eq "started") {
    Write-Host " Machine is running." -ForegroundColor Green
} else {
    Write-Host " WARNING: Machine did not reach started state." -ForegroundColor Red
}

Write-Host ""
fly status -a allaml-sat
Write-Host ""
Write-Host " Done. Live at https://sat.allaml.ai" -ForegroundColor Green
Write-Host " GitHub: https://github.com/Tea-n-Art/AllamlSAT" -ForegroundColor Gray
Write-Host ""
