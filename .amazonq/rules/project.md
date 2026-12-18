# AllaML SAT Practice — Project Rules

## Stack
- **Backend**: Node.js + Express 5, single `server.js`
- **Frontend**: `public/index.html`, vanilla JS, no framework, no bundler
- **Hosting**: Local PM2 on port 7001 + Cloudflare Tunnel -> sat.allaml.ai
- **Tunnel config**: `sat-tunnel-config.yml` (reuses same tunnel ID as Jackpot)
- **PDF source**: All Bluebook PDFs in `C:\AllamlSAT\` root

## Architecture
```
Browser -> sat.allaml.ai -> Cloudflare Tunnel -> localhost:7001 -> server.js
```

## PDF Knowledge Source
- 11 Bluebook practice tests (BBPT #1-11), Math + R&W modules each
- Essay PDFs and scoring explanations
- PDFs are parsed at startup via pdf2json into an in-memory question bank
- Filename pattern: "Digital SAT BBPT#N Math/R&W (upd DATE).pdf"

## SAT Test Structure (Bluebook)
- Section 1: Reading & Writing — 2 modules x 27 questions x 32 min = 64 min
- Section 2: Math — 2 modules x 22 questions x 35 min = 70 min
- Total: 134 minutes, score 400-1600
- Adaptive: Module 2 difficulty based on Module 1 performance

## Coding Standards
- Keep all backend in server.js
- Keep all frontend in public/index.html
- Vanilla JS only, no React/Vue/TypeScript
- Dark theme CSS vars: --bg:#0f1117 --card:#1a1d27 --accent:#4f8ef7 --yellow:#f59e0b

## Deployment
- Local: `.\start_sat.ps1` (starts PM2 + cloudflared tunnel)
- PM2 config: ecosystem.config.js, port 7001
- Tunnel: sat-tunnel-config.yml -> sat.allaml.ai
- Add sat.allaml.ai CNAME in Cloudflare DNS pointing to the tunnel

## Cloudflare DNS Setup Required
Add in Cloudflare dashboard (allaml.ai zone):
- Type: CNAME
- Name: sat
- Target: (same tunnel ID as jackpot.allaml.ai)
- Proxy: Proxied
