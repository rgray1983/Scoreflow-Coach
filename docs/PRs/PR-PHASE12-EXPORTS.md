# PR — Phase 12 Exports & Opponent Comparisons

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase12-exports-opponents-e5c4`

## Purpose

Ship local CSV exports, a shareable season report image, and opponent head-to-head rollups on Season Reports — without cloud/AI. Print/PDF is intentionally omitted for mobile/iPad-first use.

## Scope

- `src/features/exports/` CSV helpers + opponent comparison builder + canvas report card
- Reports hero: **Export CSV**, **Save image**
- On-page season report card preview
- Opponent comparisons section
- Docs: Exports feature, Reports update, ROADMAP, blueprint, PR note

## Stacked on

`main` after Phase 11 merged.

## How to verify

1. Open Review → Season report (`/#/reports`) with completed matches.
2. **Export CSV** downloads totals, matches, players, and opponents CSVs.
3. Confirm the season report card preview renders with team branding accent.
4. **Save image** opens the share sheet on supporting mobile browsers, or downloads a PNG.
5. Opponent comparisons lists W–L / sets / event totals by opponent.
