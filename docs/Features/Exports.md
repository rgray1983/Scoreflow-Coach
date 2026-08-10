# Exports & Opponent Comparisons

## Purpose

Give coaches a local way to take season Reports off-device (CSV + shareable image) and compare completed matches by opponent — without cloud sync or AI.

## Route

`/reports` (Review mode) — Export CSV, Save image, Opponent comparisons

## Phase 12 scope

- CSV export pack from Season Report:
  - totals
  - matches
  - players
  - opponents (head-to-head rollup)
- Shareable **season report card** PNG (canvas-drawn)
  - Preview on Reports
  - **Save image** uses the native share sheet when available; otherwise downloads PNG
- Opponent comparisons list on Reports (record, sets, key event totals, last played)

## Data sources

- Same `buildSeasonReport` rollup used by Reports (completed matches for active team/season)
- `src/features/exports/` pure helpers — no shadow store

## Principles

- Local-first downloads / share only
- Mobile/iPad first: image share beats print dialogs
- Opponent keys are trimmed opponent names from completed matches
- Stay on Reports; do not invent a second analytics surface

## Out of scope

- Hosted share links / email delivery
- Browser print / PDF generation
- Cloud sync of exports
- Heat maps / AI scouting narratives

## Match result cards (Phase 15)

- Per-match canvas graphic from Match Summary (`src/features/exports/matchCard.ts`)
- Lists the active season roster (court + bench) with per-player K/A/D/B; canvas height grows with roster size
- Same Save image / share-sheet pattern as the season report card
- Copyable one-line result text for Messages / group chat

## Player cards (Phase 16)

- Per-player canvas graphic from Roster / Team HQ (`src/features/exports/playerCard.ts`)
- Team branding + season stats from completed matches
- Same Save image / share-sheet pattern as season and match cards
