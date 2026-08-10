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
8. Reports from permanent match events (Phase 7)
9. Tryouts — sessions, evaluation, roster conversion (Phase 8)
10. Team Portal — coach preview, privacy, share pack (Phase 9)
11. Match Trends — side-out, serving runs, rotations (Phase 10)
12. PWA polish, offline awareness, a11y, release readiness (Phase 11)
13. Exports & opponent comparisons (Phase 12)
14. Rotation → Live Match handoff (Phase 13)
15. Event availability & attendance (Phase 14)
16. Match result cards (Phase 15)
17. Shareable player cards (Phase 16)
18. Advanced analytics / AI / video (later)
19. Cloud offline sync engine (later)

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

### Done — Phase 3 Match Summary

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

### Done — Phase 4 Rotation Studio polish

- Systems 4–2 / 5–1 / 6–2 / custom with real roster role assignments
- Formation tabs + eased Preview / Play Sequence / Stop
- Real Libero In/Out (display overlay; separate from suggested subs)
- Accept/Dismiss suggested substitutions
- Teach mode + copyable teach brief; Export / print
- Perspective court polish; exit to Prepare hub

### Done — Phase 5 Practice pain points

- Handoff from Match Summary focus chips into Practice (`?fromMatch=` / `?focus=`)
- Apply focus line + suggested drills onto the next scheduled practice plan
- Pain-point drill mapping (serve / receive / attack / defense)
- Review hub CTAs carry the same match context

### Done — Phase 6 Settings / branding / defaults

- Per-team branding editor (colors, home court, abbreviation, logo)
- Match defaults (format, set targets, serve, win-by-two)
- Default rotation system for new plans
- Coach profile for shell identity
- Settings route + shell footer entry

### Done — Phase 7 Reports from permanent match events

- Season record + team totals from completed matches
- Match log into Match Summary
- Player season sheet + touch leaders
- Copyable season brief

### Done — Phase 8 Tryouts

- Tryout sessions linked to schedule (`type: tryout`)
- Coach-entered candidates, check-in, 1–5 ratings
- Accept / waitlist / decline
- Accept & add to roster (Player + membership)

### Done — Phase 9 Team Portal

- Coach preview of parent/player read-only snapshot
- Share controls + portal intro
- Per-player portal visibility on Roster
- Copyable portal pack

### Done — Phase 10 Match Trends

- Side-out conversion from permanent score events
- Serving runs + rotation point differentials
- Insight chips and per-match trend lines

### Done — Phase 11 PWA polish & release readiness

- Installable icons / manifest
- Offline banner + update prompt
- Accessibility skip link / focus polish
- Device backup export/import in Settings

### Done — Phase 12 Exports & opponent comparisons

- CSV export pack from Season Reports
- Shareable season report image (Save image / share sheet)
- Opponent head-to-head rollups on Reports

### Done — Phase 13 Rotation → Live Match handoff

- Match Setup picks a Rotation Studio plan
- Seed starters, libero, R, and court positions from plan zones
- Live chrome shows plan; Snap to receive formation
- Rotation Studio **Use in Match** deep link

### Done — Phase 14 Event availability & attendance

- Per-event RSVP on Schedule (going / maybe / out)
- Practice attendance roll call (present / late / absent / excused)
- Seed attendance from RSVP; Today Hub short-bench / missing RSVP alerts

### Done — Phase 15 Match result cards

- Shareable match result image from Match Summary
- Full active roster on the card (not a top-touches cap)
- Copyable one-line result for group chat
- Save image / share sheet (mobile-first, no print)

### Next — Shareable player cards (Phase 16)

- ESPN-style player card graphic from Roster / Team HQ
- Season stats from completed match events
- Save image / share sheet (mobile-first, no print)

### Later

- Hosted parent/player login and auth
- Public QR registration + hosted forms
- Cloud offline sync engine
- Heat maps / AI / video analytics

## Design constraints that stay fixed

- Mobile and iPad first; preferred viewport `1180×820`
- Dark premium frosted-glass ScoreFlow identity
- Score and stats remain independent in Live Match
- Players page owns profiles; Roster owns lineup/roles
- Do not prematurely redesign as generic SaaS
- Keep build green after every major change

## Planning rule

Before beginning a major feature PR, document its effect on future systems, shared entities, offline behavior, permissions, and mobile/iPad workflows.
