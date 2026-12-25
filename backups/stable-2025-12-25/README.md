# Backup: stable-2025-12-25

Deployment: `deployment-01MANADYVHZYPEB2ZR8H95SNTN`
Commits: `72b822c` → `124afaa`

## Fixes in this backup (Session 7 — Mobile Explain Close Button)

3 bugs fixed in `public/index.html`:

1. **`w.document.open()` crash on mobile** (prev session): Guarded with `if (!isMobile && w)` — was crashing entire `askHint()` on mobile since `w=null`.

2. **Close button did nothing**: `closeExplainOverlay` was defined as a local function *inside* `askHint()`. The overlay's `onclick="closeExplainOverlay()"` calls it as a global — which didn't exist. Moved to global scope (just before `openChat()`).

3. **`overflow:hidden` reset while overlay still open**: After fetch success and on error, `document.body.style.overflow = ''` was called while the overlay was still visible, making the page scrollable behind it. Removed both resets — only `closeExplainOverlay()` resets overflow now.

4. **Extra `{` brace in catch block**: Cosmetic but cleaned up.

## State
- 457 questions, 100% answers/explanations
- 0 truncated passages, 0 OCR artifacts
