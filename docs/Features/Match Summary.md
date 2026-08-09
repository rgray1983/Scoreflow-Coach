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
- Actions: Reopen match, Practice, Rotation Studio, Back to Review

## Principles

- Read from workspace `MatchRecord` events/sets — no shadow reporting database
- Score and stats remain independent; summary aggregates both
- Corrections via Reopen Live Match must flow back into this surface
- Keep the first viewport score-first, not a SaaS analytics wall

## Later

- Shareable result card / PDF
- Season rollups and opponent comparisons (Reports)
- Stronger rotation / side-out analytics
