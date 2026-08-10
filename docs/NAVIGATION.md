# Navigation

Primary coach modes (sidebar + mobile):

1. **Today** (`/`) — next match, resume live, today’s practice, alerts
2. **Team** (`/team`) — roster, lineup, players, availability, program setup
3. **Prepare** (`/prepare`) — schedule, practice, Rotation Studio
4. **Live** (`/live-match`) — fullscreen match execution
5. **Review** (`/review`) — match summary, reports, trends

## Setup surfaces (not primary nav peers)

| Surface | Route | Reached from |
|---|---|---|
| Roster / Team HQ | `/rosters` | Team |
| Players | `/players` | Team |
| Program (orgs/teams/seasons) | `/teams` | Team |
| Settings | `/settings` | Team |
| Tryouts | `/tryouts` | Team |
| Team Portal | `/portal` | Team |
| Schedule | `/schedule` | Prepare |
| Practice | `/practice` | Prepare |
| Rotation Studio | `/rotations` | Prepare (fullscreen shell) |
| Match Summary | `/review/match/:matchId` | Review |
| Reports | `/reports` | Review |
| Trends | `/trends` | Review |

## Fullscreen shells

- Live Match hides sidebar, topbar, and mobile nav
- Rotation Studio hides sidebar, topbar, and mobile nav

See `docs/REDESIGN_BLUEPRINT.md` for the screen-by-screen redesign plan.
