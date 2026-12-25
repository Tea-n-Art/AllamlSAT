# Backup: stable-2025-12-25f

Deployment: `deployment-01MANEXN4CCFC1CGJDYE49H86B`
Commit: `6035bf4`

## Fix (Session 10 — cache bust)

Students were loading the old syntax-broken version from browser cache.

- `server.js`: Changed `Cache-Control: no-cache` → `no-store, no-cache, must-revalidate` on `/` route
- `index.html`: Added `<meta http-equiv="Cache-Control" content="no-store, no-cache, must-revalidate">` and `<meta http-equiv="Pragma" content="no-cache">` in `<head>`

## State
All Session 7+8+9 fixes present (syntax verified):
- closeExplainOverlay global, w.document guarded, overflow only in closeExplainOverlay
- AbortController only when fetch needed
- showHome + renderTestView call closeExplainOverlay
- html.themed body has var(--bg) fallback
