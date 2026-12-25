# Backup: stable-2025-12-25c

Deployment: `deployment-01MANAXG002X1GMT7GCK44A5K0`
Commit: `9903d86`

## Fix in this backup (Session 8 — Mobile blank page on navigation)

**Root cause**: `overflow:hidden` set on `body` when explain overlay opens, but never cleared if student navigated away (Back to Tests, start new test) without closing the overlay. The overlay div persists in the DOM across renders, so `overflow:hidden` stayed permanently — page content invisible, only background theme visible.

**Fix**: Added `closeExplainOverlay()` call at the top of:
- `showHome()` — covers Back to Tests, home button
- `renderTestView()` — covers starting a test, reviewing answers, module transitions, finishTest flow

`closeExplainOverlay()` is safe to call even when no overlay is open (guards with `if(o)`).
