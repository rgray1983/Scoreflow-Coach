# PR — Phase 15 Match Result Cards

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase15-match-result-cards-e5c4`

## Purpose

Ship shareable per-match result graphics from Match Summary — the post-whistle share path that season report cards never covered.

## Scope

- Canvas match result card (team branding, set score, set pills, key totals, full team roster)
- Match Summary: preview + **Save image** (share sheet when available) + **Copy result** one-liner
- Card lists the active season roster (court + bench), not a top-5 touch leaderboard; canvas height grows with roster size
- Reuses Phase 12 PNG share/download helpers
- Docs: Match Summary, Exports, ROADMAP, blueprint, PR note

## Out of scope

- PDF / print
- Hosted share links
- ESPN-style player cards
- Parent portal push of graphics

## How to verify

1. Complete or reopen a match → Match Summary
2. Confirm result card preview renders with the full team under **TEAM** (more than the 6 on court when roster is larger)
3. **Save image** shares/downloads PNG
4. **Copy result** copies a one-line scoreline for group chat
