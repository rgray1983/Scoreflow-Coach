# Match Summary

## Purpose

Match Summary is the first Review surface after Live Match. It turns permanent set records and timeline events into a coach-readable debrief, then loops back into Practice and Rotation Studio.

## Route

`/review/match/:matchId`

## Content (Phase 3)

- Final set score and per-set pills
- Team totals derived from permanent events
- Player key stats (kills, errors, aces, digs, blocks, assists, pass average)
- Practice focus chips inferred from the same event stream
- Editable coach notes stored on `MatchRecord.coachNotes`
- Timeline of permanent match events
- Actions: Reopen match, Practice (with `?fromMatch=` handoff), Rotation Studio, Back to Review

## Practice handoff (Phase 5)

Focus chips and “Send to practice” open `/practice?fromMatch=<id>&focus=<optional>` so Practice can apply the focus line and suggested drills to the next scheduled plan.

## Principles

- Read from workspace `MatchRecord` events/sets — no shadow reporting database
- Score and stats remain independent; summary aggregates both
- Corrections via Reopen Live Match must flow back into this surface
- Keep the first viewport score-first, not a SaaS analytics wall

## Result card (Phase 15)

- Canvas match result graphic with team accent, set pills, key totals, and the full active roster (not a top-5 list)
- Players without tagged touches still appear with zeros so the court six and bench are visible
- **Save image** (share sheet on mobile when available; PNG download fallback)
- **Copy result** one-liner for group chat

## Later

- Shareable result card / PDF
- Stronger rotation / side-out analytics

## Season rollup (Phase 7)

`/reports` aggregates the same permanent events across completed matches for the active team/season (record, leaders, player sheet, copyable brief).
