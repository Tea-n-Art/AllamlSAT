# Fly.io Deployment

## App Details
- App name: `allaml-sat`
- Region: `iad` (US East)
- Machine: `shared-cpu-1x`, 256MB RAM
- Cost: ~$1.94/mo
- Health check: `GET /health` every 15s, 60s grace period

## Deploy
```powershell
cd C:\AllamlSAT
git add -A
.\deploy.ps1
```

The script:
1. `git commit` + `git push` to https://github.com/Tea-n-Art/AllamlSAT
2. `fly deploy --depot=false --ha=false` (single machine, no HA duplicate)
3. `fly scale count 1 --yes -a allaml-sat`
4. Waits for machine to reach `started` state

## Secrets
```powershell
fly secrets set GROQ_API_KEY=gsk_... -a allaml-sat
```

## Useful Commands
```powershell
fly status -a allaml-sat
fly logs -a allaml-sat --no-tail
fly machines list -a allaml-sat
fly machine restart <id> -a allaml-sat
fly certs check sat.allaml.ai -a allaml-sat
fly ssh console -a allaml-sat
```

## Why 256MB (not 1GB like Jackpot)
Jackpot needs 1GB because it runs Puppeteer/Chromium (~490MB). The SAT app has no Chromium — just Node.js + Express + in-memory JSON. Idle RSS is ~50MB, leaving plenty of headroom.

## Docker Image
- Base: `node:22-slim`
- No Chromium, no pdf2json at runtime
- Ships: `server.js`, `public/`, `question_bank.json`, `package.json`
- PDFs and OCR text are **excluded** via `.dockerignore`
- Build time: ~30s (small image)

## First-Time Setup (already done)
```powershell
fly launch --name allaml-sat --region iad --no-deploy
fly deploy --depot=false --ha=false
fly scale count 1 --yes -a allaml-sat
fly certs add sat.allaml.ai -a allaml-sat
```
