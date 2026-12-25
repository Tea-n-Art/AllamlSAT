# Backup: stable-2025-12-25d

Deployment: `deployment-01MANB4Q7H9HJA6074QFGADMB9`
Commit: `cefe5a3`

## Fix in this backup (Session 9 — Mobile blank page on fresh load)

**Root cause**: `html.themed body { background: transparent }` — when the holiday/seasonal theme is active (Dec 1–Jan 6), the body background was fully transparent. The page content depends entirely on `#themeScene` rendering (complex data-URI SVG + multiple radial-gradients). If that CSS fails on mobile (low-end device, browser quirk), the entire page appears blank — no background, no content visible.

**Fix**: Changed to `html.themed body { background: var(--bg); }` — body always has the dark `#0f1117` background as a fallback. The theme still renders on top via `#themeScene` at z-index 0 when it works. Content in `#app` at z-index 1 is always visible.

## Seasonal theme z-index stack (unchanged)
- `#themeScene`: z-index 0, position fixed, inset 0 — theme background
- `#app`: z-index 1 — all page content
- `body`: now always has `var(--bg)` as base fallback
