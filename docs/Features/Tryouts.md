# Tryouts

## Purpose

Give coaches one connected workflow for scheduling tryouts, collecting registrations, evaluating candidates, making decisions, and converting accepted candidates into permanent players and season roster memberships.

## Route

- `/tryouts` — session list (Team mode)
- `/tryouts/:sessionId` — evaluation board

## Workflow (Phase 8)

Create session → Add candidates (coach-entered) → Check-in → Rate categories → Accept / Waitlist / Decline → Accept & add to roster

## Core entities

### TryoutSession
Links team, season, and an optional schedule event (`type: tryout`). Stores title, date, venue, capacity, status (`draft` | `open` | `evaluating` | `closed`), and notes.

### TryoutCandidate
Registration + evaluation on one record for the single-coach local-first path: tryout number, check-in, decision, recommendation, per-category ratings (1–5), evaluation notes, and `convertedPlayerId` after roster conversion.

### Evaluation template (default)
Serving, passing, setting, attacking, blocking, defense, court awareness, effort.

## Conversion

**Accept & add to roster** creates (or reuses a same-name org profile) a `Player`, adds a season `RosterMembership`, and links `convertedPlayerId`. Duplicate season roster memberships are avoided.

## Offline behavior

Sessions and candidates persist in the local workspace (`scoreflow-coach-workspace-v1`) with the rest of Coach data.

## Out of scope for Phase 8

- Public QR / hosted registration forms (needs backend tokens, spam, consent)
- Multi-evaluator score sheets that never overwrite one another
- Waitlist automation and portal sharing

## Planned next

- Public registration framework + QR
- Multi-evaluator evaluations
- Stronger duplicate matching beyond first/last name
