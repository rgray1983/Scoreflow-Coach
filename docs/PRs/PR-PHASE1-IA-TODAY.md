# PR — Phase 1 IA + Today Hub

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase1-ia-today-hub-e5c4`

## Purpose

Land Phase 1 of the Coach redesign: five-mode information architecture, Today Hub, and mode shells — without breaking Live Match or Rotation Studio.

## Scope

- `docs/REDESIGN_BLUEPRINT.md` screen-by-screen plan
- Primary nav: Today / Team / Prepare / Live / Review
- Today Hub: resume live, next match, practice lane, alerts
- Team / Prepare / Review hubs wrapping existing deep routes
- Nav + routing docs updates

## Out of scope

- Live Match lifecycle (Phase 2)
- Match Summary depth (Phase 3)
- Rotation Studio polish (Phase 4)

## Testing

- `npm run typecheck` — pass
- `npm run build` — pass
- Manual iPad/mobile steps in the PR description
