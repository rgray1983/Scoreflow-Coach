# PR — Phase 16 Player Cards

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase16-player-cards-e5c4`

## Purpose

Ship shareable ESPN-style player cards from Team HQ / Roster — the individual counterpart to season report cards and match result cards.

## Scope

- Canvas player card (`src/features/exports/playerCard.ts`) with team branding, jersey, roles, season stats, optional photo / monogram
- Roster focus panel: live preview + **Save image** (share sheet when available)
- Season stats on Roster (grid / leaders / focus) now roll up from completed match events instead of seeded demo numbers
- Docs: Players and Rosters, Exports, ROADMAP, blueprint, PR note

## Out of scope

- PDF / print
- Hosted share links / parent portal push
- Background removal / studio headshot pipeline
- Recruiting profile packs / achievements
- AI narratives

## How to verify

1. Open **Team → Roster** and select a player
2. Confirm the focus panel shows a **Player card** preview with team accent + season stats
3. **Save image** shares/downloads a PNG
4. After completing a Live Match with tagged stats, confirm the card / focus stats update from permanent events
