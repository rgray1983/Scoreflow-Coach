# ScoreFlow Coach Routing

## Primary modes (nav)

| Mode | Hub route |
|---|---|
| Today | `/` |
| Team | `/team` |
| Prepare | `/prepare` |
| Live | `/live-match` |
| Review | `/review` |

## Deep routes (preserved)

| Surface | Route | Mode |
|---|---|---|
| Roster / Team HQ | `/rosters` | Team |
| Players | `/players` | Team |
| Program (orgs/teams/seasons) | `/teams` | Team |
| Settings | `/settings` | Team |
| Tryouts | `/tryouts` | Team |
| Schedule | `/schedule` | Prepare |
| Practice | `/practice` | Prepare |
| Rotation Studio | `/rotations` | Prepare |
| Match Summary | `/review/match/:matchId` | Review |
| Reports | `/reports` | Review |
| Trends | `/trends` | Review |
| Tryouts | `/tryouts`, `/tryouts/:sessionId` | Team |
| Team Portal | `/portal` | Team |

Canonical IA: `docs/REDESIGN_BLUEPRINT.md` and `docs/NAVIGATION.md`.

## Fullscreen shells

- `/live-match` and `/rotations` hide sidebar, topbar, and mobile nav.

## Routing rules

- Routes remain usable as installed PWA deep links.
- Phone and iPad primary nav show the five coach modes only.
- Setup surfaces stay reachable under Team / Prepare / Review hubs.
- A route should not own data that belongs to another module; it reads shared entities through services and typed models.
- Route-level code splitting may be added when feature modules grow.
