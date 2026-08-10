# Reports

## Purpose

Season Reports roll up permanent Live Match events into a coach-readable record, leaders, and player sheet for the active team/season — without a separate reporting database.

## Route

`/reports` (Review mode)

## Content (Phase 7)

- Season record (W–L) and set totals from completed `MatchRecord`s
- Team totals: kills, attack errors, aces, serve errors, digs, blocks, assists, points
- Attack % and ace rate derived from those totals
- Match log linking each result into Match Summary
- Touch leaders (kills / aces / digs / blocks / assists)
- Season player stat sheet (MP, K, AE, Att%, Ace, SE, Dig, Blk, Ast, Pass avg)
- Copyable season brief for chalk talk / group texts

## Data sources

- Workspace `matches` filtered to active team + season + `status === 'completed'`
- Reuses Match Summary aggregators (`buildPlayerStats`, `buildMatchTotals`, `setScoreline`)
- Schedule events supply match dates when linked

## Principles

- Read from permanent match events/sets — corrections via Reopen flow through automatically
- Score and stats stay independent; reports aggregate both
- Keep the first viewport record-first, not a SaaS analytics wall
- No shadow reporting store

## Later

- PDF / CSV export
- Opponent comparison and rotation efficiency
- Practice / attendance reports
- Shareable graphic result cards
- Trends (side-out %, serving runs)
