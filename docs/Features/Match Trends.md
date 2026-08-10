# Match Trends

## Purpose

Turn permanent Live Match score and rotation events into coach-readable side-out, serving-run, and rotation differential trends for the active team/season.

## Route

`/trends` (Review mode)

## Content (Phase 10)

- Season side-out conversion rate
- Longest home serving run
- Point differential by rotation (R1–R6)
- Insight chips (strength / focus / note)
- Per-match trend lines linking into Match Summary
- Latest-match top serving runs

## Data sources

- Completed `MatchRecord` events (`score`, `rotation`, serve `system` labels)
- Side-out inferred when home scores while away was serving (labels include `side-out → R#`)
- No shadow analytics database

## Principles

- Trends are derived, not stored separately
- Reopen corrections flow through automatically
- Keep the surface coaching-first — not a SaaS analytics wall
- Heat maps / AI / video remain later (need richer court contact data)

## Later

- Shot charts and heat maps
- Opponent scouting packs
- AI narrative recaps
- Passer-by-rotation and serve-receive maps
