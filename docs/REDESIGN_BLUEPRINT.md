# ScoreFlow Coach Redesign Blueprint

Product thesis: ScoreFlow Coach is a **court-side volleyball coaching operating system** — live broadcast console + whiteboard + playbook. Not a generic stats app, not club SaaS, not a dashboard product.

Primary viewport: **iPad landscape `1180×820`**. Identity: dark premium frosted-glass ScoreFlow with team-color accents.

Connected loop to protect:

```
Schedule → Practice → Rotations → Live Match → Summary → Practice focus
```

Unique surfaces that must stay elevated:

- Court-first Live Match (players on court are the UI)
- Radial two-touch SVG stat wheel
- Independent score and stats
- Formation-sequence Rotation Studio with real roster roles
- Dark premium ScoreFlow look, iPad-first

---

## Phase map

| Phase | Scope | Status |
|---|---|---|
| 0 | Import standalone Coach root onto `Scoreflow-Coach` main; typecheck/build green | Done |
| 1 | IA + Today Hub + 5-mode nav shell; keep Live Match + Rotation Studio routes | This PR |
| 2 | Live Match lifecycle truth (sets, undo, serve-aware rotate, libero, persistence) | This PR |
| 3 | Match Summary as first Review surface | This PR |
| 4 | Rotation Studio polish (systems, roles, formations, share/teach) | This PR |
| 5 | Practice linked to match pain points | This PR |
| 6 | Settings / branding / defaults | This PR |
| 7 | Reports from permanent match events | This PR |
| 8 | Tryouts — sessions, evaluation, roster conversion | This PR |
| 9 | Team Portal — coach preview, privacy, share pack | This PR |
| 10 | Match Trends — side-out, serving runs, rotations | This PR |
| 11 | PWA polish, offline awareness, a11y, release readiness | This PR |
| 12 | Exports & opponent comparisons + shareable report image | Done |
| 13 | Rotation → Live Match handoff | Done |
| 14 | Event availability & attendance | Done |
| 15 | Match result cards | Done |
| 16 | Shareable player cards | This PR |
| Later | Hosted parent login, heat maps / AI / video, public QR, cloud sync | Deferred |

---

## Information architecture — five coach modes

Primary navigation collapses to five modes. Teams / Players / Settings are **setup**, not daily peers of Live Match.

| Mode | Route hub | Owns | Deep routes (preserved) |
|---|---|---|---|
| **Today** | `/` | Next match, resume live, today’s practice, alerts | — |
| **Team** | `/team` | Roster, lineup, players, availability, program setup | `/rosters`, `/players`, `/teams` |
| **Prepare** | `/prepare` | Schedule, practice, Rotation Studio | `/schedule`, `/practice`, `/rotations` |
| **Live** | `/live-match` | Fullscreen match execution | `/live-match` |
| **Review** | `/review` | Match summary, reports, trends | `/reports` |

Settings lives at `/settings` (Phase 6), reachable from Team setup and the shell footer — not a sixth primary mode.

### Shell rules

- Sidebar (desktop/iPad) and bottom nav (phone) show only the five modes.
- Live Match and Rotation Studio remain **fullscreen shells** that hide sidebar / topbar / mobile nav.
- Active mode highlighting follows deep routes (e.g. `/schedule` activates Prepare).
- Context bar (org / team / season) remains on management surfaces; not on Live or Rotation Studio.

---

## Screen-by-screen plan

### 1. Today (`/`) — coach operating hub

**Job:** Answer “what do I do right now?” in one composition. Not a dashboard of equal widgets.

**First viewport (1180×820):**

1. **Primary strip** — one dominant action zone:
   - If a live match snapshot / `MatchRecord.status === 'live'` exists → **Resume Live Match** (primary CTA)
   - Else if a match is scheduled today / next → **Enter Match Mode** with opponent, time, venue
   - Else if practice is today → **Open today’s practice**
   - Else → prompt to schedule or open Prepare
2. **Today lane** — today’s practice (or next practice) + short notes focus
3. **Alerts** — availability gaps, missing starters, incomplete lineup, unfinished live state
4. **Secondary jump** — compact links into Team / Prepare / Review (not competing hero cards)

**Do not put in the first viewport:** season stats grids, equal-weight tool catalogs, multi-promo strips, SaaS metric walls.

**Data sources (Phase 1):** workspace schedule, roster memberships, local `scoreflow-live-match-v3`, workspace `matches`.

**Phase 2+ additions:** set/match completion alerts, reopen completed match, schedule event completion badges.

---

### 2. Team (`/team`) — roster truth + setup

**Job:** One place for who plays and how the program is configured.

**Hub layout:**

| Zone | Purpose | Links to |
|---|---|---|
| Roster / Team HQ | Lineup, roles, starters, libero, captains, availability | `/rosters` |
| Players | Profiles owned here; jersey/role assignment stays on Roster | `/players` |
| Program | Organizations, teams, seasons, branding colors | `/teams` |
| Settings entry | Defaults, branding polish | `/settings` |
| Tryouts | Sessions, evaluations, accept → roster | `/tryouts` |
| Team Portal | Parent/player preview + privacy | `/portal` |

**Phase 1:** Mode landing with ContextBar + destination rows into existing pages. No rewrite of Roster/Players/Teams internals.

**Phase 8:** Local-first tryout sessions under Team; public QR registration remains deferred until hosted forms exist.

**Phase 9:** Coach-side portal preview and privacy controls; hosted parent auth remains deferred.

**Later:** Availability calendar, guest players, captain tools — still under Team, never as top-level nav.

---

### 3. Prepare (`/prepare`) — before whistle

**Job:** Build the week’s plan and the formations that enter Live Match.

| Surface | Purpose | Route |
|---|---|---|
| Schedule | Matches, practices, tournaments, status | `/schedule` |
| Practice | Timed plan, focus, drill blocks | `/practice` |
| Rotation Studio | Formation-sequence creator (fullscreen) | `/rotations` |

**Phase 1:** Prepare hub cards that route into existing Schedule / Practice / Rotation Studio without changing their internal UX.

**Phase 4:** Rotation Studio depth (systems, roles, formation preview, teach/share).  
**Phase 5:** Practice suggestions from Review / Match Summary pain points; Schedule → Match Setup handoff remains the spine.  
**Phase 13:** Rotation Studio plans seed Match Setup / Live (lineup, libero, R, positions); Snap to formation during live.

---

### 4. Live (`/live-match`) — fullscreen execution

**Job:** Courtside broadcast console. Protect existing interaction model.

**Keep sacred:**

- Players on court are the UI
- Two-touch radial SVG wheel
- Score independent of stats
- Bench substitutions, timeouts, timeline
- Fullscreen shell; deliberate exit (Resume / Save & Exit / New match)

**Phase 2 (not this PR) — lifecycle truth:**

1. Real set-completion rules + Set Complete overlay
2. Next-set transition + deciding set target
3. Match completion + persistent `MatchSet` / `Match` result
4. Full state-snapshot Undo
5. Serve-aware rotation on side-out
6. Libero replacement workflow separate from subs
7. Schedule event completion
8. Reopen completed match
9. Permanent match events for Reports

Phase 1 only ensures Live remains reachable as a primary mode and that Today can **resume** an in-progress snapshot.

---

### 5. Review (`/review`) — after the whistle

**Job:** Close the coaching loop — what happened, what to fix at practice.

| Surface | Purpose | Timing |
|---|---|---|
| Match Summary | Final score, sets, key stats, timeline, coach notes | Phase 3 (this PR) |
| Reports | Season record, leaders, player sheet from permanent events | Phase 7 |
| Trends | Side-out, serving runs, rotation performance | Phase 10 |

**Phase 3:** Dedicated Match Summary route reads permanent `MatchRecord` sets/events, surfaces practice focus, and remains the post-match handoff from Live.

**Phase 7:** `/reports` season rollup reuses Match Summary aggregators — no shadow reporting database.

**Phase 10:** `/trends` derives side-out, serving runs, and rotation differentials from permanent score/rotation events.

---

## Visual / UX constraints (non-negotiable)

- Mobile + iPad first; prefer `1180×820`
- Hide visible scrollbars
- Frosted-glass ScoreFlow look; team primary/secondary accents
- Compact professional corners (existing radius tokens)
- No purple SaaS / generic AI dashboard aesthetics
- Do not copy iStatVball / SoloStats chrome
- No endless CSS override piles — extend tokens cleanly
- Explicit TypeScript; no unsafe silencing
- Build/typecheck green after every major change

---

## Phase 1 implementation checklist

- [x] Force-update `main` from `ScoreFlow-App` `export/coach-standalone`
- [x] Verify `package.json`, `src/`, `docs/` at repo root; `npm install` / `typecheck` / `build`
- [x] Five-mode primary nav (sidebar + mobile)
- [x] Today Hub with resume-live / next-match / today’s practice / alerts
- [x] Team / Prepare / Review mode hubs
- [x] Preserve `/live-match` and `/rotations` fullscreen routes
- [x] Keep `/schedule`, `/practice`, `/rosters`, `/players`, `/teams`, `/reports`, `/settings`
- [x] Update `docs/NAVIGATION.md` + this blueprint
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Explicit non-goals for Phase 1

- Rewriting Live Match scoring rules or Undo
- Rebuilding Rotation Studio internals
- Match Summary content depth
- Tryouts / Portal / AI / video
- Replacing Teams/Players pages — only re-homing them under Team mode

---

## Phase 4 implementation checklist

- [x] Systems + roster role assignment polish (4–2 / 5–1 / 6–2 / custom)
- [x] Formation tabs with short labels; Prev/Next; R1–R6 stepper
- [x] Eased Preview Transition + Play Sequence + Stop
- [x] Real Libero In/Out (display overlay; separate from suggested subs)
- [x] Accept / Dismiss suggested substitutions
- [x] Teach mode + copyable teach brief; Export / print
- [x] Perspective court polish (depth fade, libero token, mobile actions)
- [x] Exit returns to Prepare hub
- [x] Docs: Rotations feature, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 5 implementation checklist

- [x] `src/features/practice/` module (types, storage, drills, suggestions)
- [x] Practice handoff panel from Match Summary focus heuristics
- [x] `/practice?fromMatch=&focus=` query wiring
- [x] Apply focus / drills / both onto scheduled practice plan
- [x] Summary + Review CTAs use `practiceHandoffPath`
- [x] Docs: Practice Planning, Match Summary, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 6 implementation checklist

- [x] `/settings` page replaces placeholder
- [x] Per-team branding editor + color preview
- [x] Match defaults (format, targets, win-by-two, serve)
- [x] Default rotation system for new Rotation Studio plans
- [x] `updateTeam` + hydrate migration for stored teams
- [x] Match Setup + Rotation Studio consume defaults
- [x] Shell footer + Team hub entry
- [x] Docs: Settings feature, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 7 implementation checklist

- [x] `src/features/reports/` season rollup + copyable brief
- [x] `/reports` page replaces placeholder
- [x] Season record, team totals, match log → Match Summary
- [x] Touch leaders + player season stat sheet
- [x] Review hub + Match Summary entry points
- [x] Docs: Reports feature, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 8 implementation checklist

- [x] `TryoutSession` / `TryoutCandidate` in workspace + hydrate
- [x] `src/features/tryouts/` template, averages, convert plan
- [x] `/tryouts` session list + `/tryouts/:sessionId` evaluation board
- [x] Check-in, 1–5 ratings, decisions, accept → roster
- [x] Schedule `tryout` event type on session create
- [x] Team hub + nav highlighting
- [x] Docs: Tryouts feature, ROADMAP, blueprint, routing, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 9 implementation checklist

- [x] `Team.portalSettings` + roster `portalVisible` with hydrate
- [x] `src/features/portal/` public-safe view + copyable brief
- [x] `/portal` coach preview (record, results, schedule, player cards)
- [x] Share section toggles + portal intro
- [x] Roster focus: Show / Hide from portal
- [x] Team hub entry + nav highlighting
- [x] Docs: Team Portal feature, ROADMAP, blueprint, routing, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 10 implementation checklist

- [x] `src/features/trends/` side-out / serve-run / rotation analyzers
- [x] `/trends` Review surface
- [x] Insight chips + rotation differentials + match trend lines
- [x] Review hub + Match Summary entry points
- [x] Docs: Match Trends feature, ROADMAP, blueprint, routing, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 11 implementation checklist

- [x] PWA icons + polished manifest / HTML meta
- [x] Online/offline pill + offline banner
- [x] Service worker update prompt (Reload / Later)
- [x] Skip link + focus-visible polish
- [x] Settings Device & release: install, export/import backup
- [x] Docs: PWA feature, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 12 implementation checklist

- [x] `src/features/exports/` CSV download + opponent comparison helpers
- [x] Canvas season report card + Save image / share sheet
- [x] Reports hero: Export CSV + Save image (no Print/PDF)
- [x] Opponent comparisons section on `/reports`
- [x] Docs: Exports feature, Reports, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 13 implementation checklist

- [x] `src/features/live-match/handoff.ts` zone seeding + snap helpers
- [x] Match Setup rotation plan picker + readiness gate
- [x] `/live-match?plan=` + Rotation Studio **Use in Match**
- [x] Persist plan ids on MatchRecord / live state
- [x] Live chrome plan label + Snap recv
- [x] Docs: Rotations, Live Match, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 14 implementation checklist

- [x] Workspace EventAvailability / EventAttendance + hydrate
- [x] Schedule RSVP editor + agenda chips
- [x] Practice attendance roll call + seed from RSVP
- [x] Today Hub RSVP / short-bench alerts
- [x] Docs: Availability feature, Schedule, Practice, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 15 implementation checklist

- [x] `src/features/exports/matchCard.ts` canvas result card + share
- [x] Match Summary preview + Save image + Copy result
- [x] Docs: Match Summary, Exports, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)

---

## Phase 16 implementation checklist

- [x] `src/features/exports/playerCard.ts` canvas player card + share
- [x] Roster focus preview + Save image
- [x] Roster season stats from completed match events
- [x] Docs: Players and Rosters, Exports, ROADMAP, blueprint, PR note
- [x] Typecheck + build green on feature branch
- [x] Draft PR (do not merge until approved)
