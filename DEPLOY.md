# AllaML SAT Practice — Deployment Guide

## Architecture
```
Browser -> sat.allaml.ai -> Cloudflare Tunnel -> localhost:7001 -> Node.js server
```

## Step 1: Cloudflare DNS
In your Cloudflare dashboard (allaml.ai zone), add:
- Type: CNAME
- Name: sat
- Target: e322eb28-3c86-4e84-b073-2e5218f3fd8a.cfargotunnel.com
- Proxy status: Proxied (orange cloud)

Also add a tunnel route in Cloudflare Zero Trust:
- Go to Zero Trust -> Networks -> Tunnels -> your tunnel
- Add a Public Hostname: sat.allaml.ai -> http://localhost:7001

## Step 2: Start Locally

```powershell
cd C:\AllamlSAT
.\start_sat.ps1
```

This starts PM2 on port 7001 and the Cloudflare tunnel.

## Step 3: Verify
- Local: http://localhost:7001
- Public: https://sat.allaml.ai

## Files

| File | Purpose |
|------|---------|
| server.js | Express backend, PDF parsing, AI chat |
| public/index.html | Frontend SPA (Bluebook-like UI) |
| ecosystem.config.js | PM2 config (port 7001) |
| sat-tunnel-config.yml | Cloudflare tunnel config |
| start_sat.ps1 | One-command startup |
| package.json | Dependencies (express, pdf2json) |

## PDF Files
Place all Bluebook PDF files directly in C:\AllamlSAT\
The server parses them automatically on startup.

Current PDFs detected:
- Digital SAT BBPT#1-11 Math and R&W modules
- Practice essays and scoring explanations

## Local Dev
```powershell
cd C:\AllamlSAT
node server.js
```
Opens browser automatically at http://localhost:7001

## PM2 Commands
```powershell
pm2 status          # check running apps
pm2 logs allaml-sat # view logs
pm2 restart allaml-sat
pm2 stop allaml-sat
```
