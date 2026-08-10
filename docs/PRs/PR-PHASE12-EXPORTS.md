# PR — Phase 12 Exports & Opponent Comparisons

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase12-exports-opponents-e5c4`

## Purpose

Ship local CSV exports, print-to-PDF, and opponent head-to-head rollups on Season Reports — the next roadmap item that ships without cloud/AI.

## Scope

- `src/features/exports/` CSV helpers + opponent comparison builder
- Reports hero: **Export CSV**, **Print / PDF**
- Reports: Opponent comparisons section
- Print CSS hides shell chrome
- Docs: Exports feature, Reports update, ROADMAP, blueprint, PR note

## Stacked on

`main` after Phase 11 merged.

## How to verify

1. Open Review → Season report (`/#/reports`) with completed matches.
2. **Export CSV** downloads totals, matches, players, and opponents CSVs.
3. **Print / PDF** opens print preview without sidebar/topbar.
4. Opponent comparisons lists W–L / sets / event totals by opponent.
