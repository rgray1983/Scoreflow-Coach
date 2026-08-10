# Settings

## Purpose

Per-team branding and coaching defaults — reachable from Team mode and the shell footer, not a sixth primary nav mode.

## Route

`/settings`

## Content (Phase 6)

- **Team identity:** name, level, abbreviation, home court, primary/secondary colors
- **Match defaults:** format, regular/deciding set targets, win-by-two, initial serve
- **Rotation default:** system used when creating a new Rotation Studio plan
- Live brand preview swatch
- `updateTeam` persistence inside `scoreflow-coach-workspace-v1`

## Consumers

- Match Setup pre-fills from team match defaults
- Rotation Studio new-plan draft uses `defaultRotationSystem`
- Existing Live / Rotation / Today surfaces already read `primaryColor` / `secondaryColor`

## Module

`src/features/settings/` — default constants, normalization, `hydrateTeam`

## Out of scope

- Logo upload
- Org-level branding
- Staff roles / auth
- Global app chrome retheme (ScoreFlow red/gold product chrome stays)
- Team Portal
