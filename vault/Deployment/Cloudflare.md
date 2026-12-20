# Cloudflare Setup

## DNS (allaml.ai zone)
| Type | Name | Target | Proxy |
|------|------|--------|-------|
| CNAME | sat | allaml-sat.fly.dev | DNS only (grey cloud) |

**Must be DNS only** — not proxied. Same as `jackpot.allaml.ai`. Fly.io handles TLS directly.

## Worker Route Exclusion
The zone has a wildcard Worker route `*.allaml.ai/*` → `trademl` Worker (the allaml.ai landing page). Without an exclusion, `sat.allaml.ai` would serve the landing page instead of the SAT app.

The exclusion route `sat.allaml.ai/*` with **no worker** was added via API:

```powershell
$token = "YOUR_WRANGLER_OAUTH_TOKEN"  # from C:\Users\Upstairs\AppData\Roaming\xdg.config\.wrangler\config\default.toml
$zone = "YOUR_ZONE_ID"                # from Cloudflare dashboard → allaml.ai → right sidebar
Invoke-RestMethod -Uri "https://api.cloudflare.com/client/v4/zones/$zone/workers/routes" `
  -Method POST `
  -Headers @{ "Authorization" = "Bearer $token"; "Content-Type" = "application/json" } `
  -Body '{"pattern":"sat.allaml.ai/*","script":null}'
```

## TLS Certificate
Managed by Fly.io via Let's Encrypt. Added with:
```powershell
fly certs add sat.allaml.ai -a allaml-sat
fly certs check sat.allaml.ai -a allaml-sat
```
Renews automatically. Expires every ~90 days, auto-renewed by Fly.

## Verification
```powershell
curl https://sat.allaml.ai/health
# Should return 200 OK from Fly.io (not the Cloudflare Worker landing page)
```
