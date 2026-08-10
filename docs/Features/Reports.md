# Reports

## Purpose

Season Reports roll up permanent Live Match events into a coach-readable record, leaders, and player sheet for the active team/season — without a separate reporting database.

## Route

`/reports` (Review mode)

## Content (Phase 7 + Phase 12)

- Season record (W–L) and set totals from completed `MatchRecord`s
- Team totals: kills, attack errors, aces, serve errors, digs, blocks, assists, points
- Attack % and ace rate derived from those totals
- Match log linking each result into Match Summary
- Touch leaders (kills / aces / digs / blocks / assists)
- Season player stat sheet (MP, K, AE, Att%, Ace, SE, Dig, Blk, Ast, Pass avg)
- Copyable season brief for chalk talk / group texts
- CSV export pack (totals / matches / players / opponents)
- Shareable season report card image (Save image / native share when available)
- Opponent head-to-head comparisons (record, sets, event totals)

## Data sources

- Workspace `matches` filtered to active team + season + `status === 'completed'`
- Reuses Match Summary aggregators (`buildPlayerStats`, `buildMatchTotals`, `setScoreline`)
- Schedule events supply match dates when linked
- Export helpers in `src/features/exports/`

## Principles

- Read from permanent match events/sets — corrections via Reopen flow through automatically
- Score and stats stay independent; reports aggregate both
- Keep the first viewport record-first, not a SaaS analytics wall
- No shadow reporting store
- Local downloads / share only; image export preferred over print for mobile/iPad

## Later

- Hosted share links / email delivery
- Per-match result cards from Match Summary
- Rotation efficiency by opponent
- Practice / attendance reports
