# Backup: stable-2025-12-25b

Deployment: `deployment-01MANAR63W3PERXQZS0YJEECAS`
Commit: `d42c3b3`

## Fixes in this backup (Session 7 — Mobile Explain fully hardened)

All 4 bugs fixed in `public/index.html`:

1. **`w.document.open()` crash on mobile**: Guarded with `if (!isMobile && w)`.
2. **Close button did nothing**: `closeExplainOverlay` moved to global scope.
3. **`overflow:hidden` reset while overlay open**: Removed resets from fetch success + catch — only `closeExplainOverlay()` resets it.
4. **`AbortController` leak on cached path**: Moved `AbortController` + `fetch` after the `if (q.explanation) { return; }` check — timer no longer fires on cached explains.

## Final `askHint` invariants
- `overflow=hidden` set once when overlay opens
- `overflow=''` only in `closeExplainOverlay()` (global)
- All `w.document.*` calls guarded by `if (!isMobile && w)` or `else if (w && !w.closed)`
- `AbortController` only created when fetch is actually needed
- No stray braces in catch block
