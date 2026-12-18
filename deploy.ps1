# deploy.ps1 — push to GitHub then deploy to Fly.io
# Stage your changes first: git add -A

Write-Host ""
Write-Host " Pushing to GitHub..." -ForegroundColor Cyan
git commit -m "Deploy $(Get-Date -Format 'yyyy-MM-dd HH:mm')" 2>$null
git push
if ($LASTEXITCODE -ne 0) { Write-Host " Git push failed." -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host " Deploying to Fly.io..." -ForegroundColor Cyan
fly deploy --depot=false
if ($LASTEXITCODE -ne 0) { Write-Host " Deploy failed." -ForegroundColor Red; exit 1 }

Write-Host ""
Write-Host " Scaling to 1 machine..." -ForegroundColor Cyan
fly scale count 1 --yes -a allaml-sat

Write-Host ""
fly status -a allaml-sat
Write-Host ""
Write-Host " Done. Live at https://sat.allaml.ai" -ForegroundColor Green
Write-Host " GitHub: https://github.com/Tea-n-Art/AllamlSAT" -ForegroundColor Gray
Write-Host ""
