# Exports & Opponent Comparisons

## Purpose

Give coaches a local way to take season Reports off-device (CSV + print/PDF) and compare completed matches by opponent — without cloud sync or AI.

## Route

`/reports` (Review mode) — Export CSV, Print / PDF, Opponent comparisons

## Phase 12 scope

- CSV export pack from Season Report:
  - totals
  - matches
  - players
  - opponents (head-to-head rollup)
- Print / PDF via browser print stylesheet (chrome hidden)
- Opponent comparisons list on Reports (record, sets, key event totals, last played)

## Data sources

- Same `buildSeasonReport` rollup used by Reports (completed matches for active team/season)
- `src/features/exports/` pure helpers — no shadow store

## Principles

- Local-first downloads only
- Print uses existing Reports layout (no separate PDF library yet)
- Opponent keys are trimmed opponent names from completed matches
- Stay on Reports; do not invent a second analytics surface

## Out of scope

- Hosted share links / email delivery
- True PDF generation library
- Cloud sync of exports
- Heat maps / AI scouting narratives
