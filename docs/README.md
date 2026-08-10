# ScoreFlow Documentation

This directory is the living source of truth for ScoreFlow product direction, architecture, interface rules, feature planning, and pull-request history.

## Working rule

Before starting a major feature PR, ask:

> Does this feature affect any future systems?

If yes, update the relevant documentation before implementation so the feature does not create conflicts with later modules.

## Sections

- `REDESIGN_BLUEPRINT.md` — five-mode IA and screen-by-screen redesign plan
- `Features/Match Summary.md` — post-match Review surface
- `Features/Reports.md` — season rollup from permanent match events
- `Features/Tryouts.md` — tryout sessions, evaluation, roster conversion
- `Features/Team Portal.md` — parent/player preview and privacy
- `Features/Match Trends.md` — side-out, serving runs, rotation differentials
- `Features/PWA and Release.md` — installable PWA, offline, backup
- `Vision/` — product direction, milestones, and future ideas
- `Architecture/` — data model, Firebase, routing, authentication, and system boundaries
- `UI/` — design system and shared component rules
- `Features/` — living specifications for product modules
- `PRs/` — implementation records and testing checklists
