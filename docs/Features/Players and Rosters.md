# Players and Rosters

## Player profiles

Player profiles are reusable across seasons and teams where permissions allow. Planned fields include name, photo, contact details, dominant hand, graduation year, height, reach, vertical, notes, and optional recruiting information.

## Roster memberships

A roster membership connects a player to a team and season and stores season-specific information:

- Jersey number
- Position
- Active, injured, inactive, graduated, or guest status
- Captain or leadership designation
- Season-specific notes
- Portal visibility

## Player cards

Premium player cards may include headshot, team branding, jersey number, position, season stats, recent performance, achievements, and shareable social graphics.

### Shareable cards (Phase 16)

- Roster / Team HQ focus panel draws a canvas player card (`src/features/exports/playerCard.ts`)
- Team accent, jersey, roles, class year, height / hand, season K/A/D/B/Ast/Attack%
- Optional `photoUrl` when present; otherwise a monogram placeholder
- **Save image** uses the native share sheet when available (same pattern as season / match cards)
- Season numbers come from completed Live Match events via `buildSeasonReport` (no seeded demo stats on Roster)

## Design rules

- Do not duplicate the full player profile for each season.
- Historical roster records remain intact after jersey numbers or positions change.
- Private contact and coach notes are never exposed in public or parent/player views without explicit permission.
