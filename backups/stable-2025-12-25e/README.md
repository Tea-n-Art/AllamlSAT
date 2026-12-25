# Backup: stable-2025-12-25e

Deployment: `deployment-01MANEEBBN8G78X539WG6J0W4W`
Commit: `a527c39`

## Root cause of blank page

`_fix_explain_ps.ps1` used `[System.IO.File]::WriteAllLines` to write `index.html`. This corrupted the file structure — it removed the closing `}` of `renderTestView()` and created a duplicate `renderDesmosAsSVG` function nested inside it. The JS script had a syntax error (`Unexpected end of input`) so the entire script block failed to parse. `renderHome()` never ran. Page was blank.

All backups from `stable-2025-12-25` through `stable-2025-12-25d` are corrupted.

## Fix

Restored from `stable-2025-12-24c` (last known-good) and re-applied all Session 7+8+9 fixes via `_apply_all_fixes.js` — a Node.js script that:
1. Reads the file preserving original line endings
2. Applies all 7 fixes using index-based splicing
3. Runs `node --check` syntax verification before writing
4. Prints spot-check results for all invariants

## All fixes included (Sessions 7+8+9)
1. `w.document.open()` guarded with `if (!isMobile && w)`
2. `closeExplainOverlay` moved to global scope
3. `overflow:hidden` only reset by `closeExplainOverlay()`
4. `AbortController` only created when fetch is needed
5. Extra `{` brace in catch removed
6. `closeExplainOverlay()` called in `showHome()` and `renderTestView()`
7. `html.themed body { background: var(--bg) }` — dark fallback always present

## CRLF Rule
NEVER use PowerShell `[System.IO.File]::WriteAllLines` or `Set-Content` to write `index.html`.
Always use Node.js: `fs.readFileSync` / `fs.writeFileSync` preserving original line endings.
Always run `node --check _temp_script.js` before deploying any index.html change.
