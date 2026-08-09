# ScoreFlow Coach Roadmap

Updated after the 2026-08-05 audit of `agent/pr-010-match-lifecycle`.  
See `docs/AUDIT_2026-08-05.md` for the full status matrix.

## Active priority order

1. Standalone Coach repo import + stabilize (Phase 0)
2. Redesign IA: five coach modes + Today Hub (Phase 1)
3. Complete Live Match lifecycle truth (Phase 2 / remaining PR-010)
4. Match Summary as first Review surface (Phase 3)
5. Rotation Studio polish as formation-sequence creator (Phase 4)
6. Practice linked to match pain points (Phase 5)
7. Settings / branding / defaults (Phase 6)
8. Reports from permanent match events
9. Tryouts, Team Portal, advanced analytics (later)
10. Final PWA polish, offline behavior, accessibility, and release readiness

Canonical screen plan: `docs/REDESIGN_BLUEPRINT.md`.

## Phase status

### Done — Product foundation and daily coach tools

- PR workflow and repository rules
- React / TypeScript / Vite / PWA foundation
- Mobile/iPad-first design system
- Organizations, Teams, Seasons
- Players, Rosters, Team HQ
- Schedule foundation
- Practice planner
- Live Match court, score, radial stat wheel, timeline shell
- Match Setup UI and drag substitutions (PR-010 partial)
- Standalone `Scoreflow-Coach` repo import from `export/coach-standalone`

### In progress — Phase 3 Match Summary

- `/review/match/:matchId` summary from permanent sets/events
- Player key stats + practice focus chips + coach notes
- Live Match completion routes into Summary
- Review hub lists open Summary (reopen remains on the summary)

### Done — Phase 2 Live Match lifecycle

- Set completion rules + Set Complete overlay
- Next-set transition + deciding set target
- Match completion + persistent MatchSet / Match result + events
- Full state-snapshot Undo
- Serve-aware rotation on side-out
- Libero replacement workflow separate from subs
- Schedule event completion + reopen completed match

### Done — Phase 1 IA + Today Hub

- Primary nav collapsed to Today / Team / Prepare / Live / Review
- Today Hub: resume live, next match, practice lane, alerts
- Team / Prepare / Review mode hubs; deep routes preserved
- Live Match + Rotation Studio fullscreen shells unchanged

### Next — Rotation Studio polish (Phase 4)

- Real set and match completion rules
- Set Complete overlay and next-set transition
- Deciding set behavior
- Set-by-set and match result persistence
- Full snapshot Undo
- Serve-aware rotation
- Libero replacement workflow
- Schedule event completion
- Reopen completed matches
- Match summary
- Permanent event records for Reports

### Later

- Reports and season analytics
- Tryouts (QR signup → evaluation → convert to player)
- Settings / branding / defaults
- Team portal sharing
- Offline sync engine
- Advanced analytics and AI assists

## Design constraints that stay fixed

- Mobile and iPad first; preferred viewport `1180×820`
- Dark premium frosted-glass ScoreFlow identity
- Score and stats remain independent in Live Match
- Players page owns profiles; Roster owns lineup/roles
- Do not prematurely redesign as generic SaaS
- Keep build green after every major change

## Planning rule

Before beginning a major feature PR, document its effect on future systems, shared entities, offline behavior, permissions, and mobile/iPad workflows.
