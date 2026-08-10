# Live Match Hub

## Purpose

Bring independent scoreboard control, two-touch stat entry, current rotation, substitutions, libero replacements, timeouts, and the event timeline into one reliable courtside workflow.

## Match Mode

Live Match is a fullscreen execution mode rather than a normal management page.

- Sidebar, app header, and mobile navigation disappear
- A small Home control remains available in the upper-left corner
- Leaving Match Mode requires a deliberate Resume, Save & Exit, or Reset choice
- The score, court, timeline, sets, and runtime snapshot persist locally and on the workspace `MatchRecord`

## Court-first interaction

The active players are the stat interface.

- Tap the player where they are positioned on the court
- Tap the stat result
- The court rotates visually when the team rotates (manual or side-out)
- Bench players remain visible for substitutions
- Libero replacement is a separate workflow from normal substitutions

## Independent scoring and statistics

Score controls and statistics intentionally remain separate.

A recorded block, dig, attack, or serve does not automatically change the score. The scorer records the official point with the persistent Home and Away score controls after the whistle.

## Lifecycle (Phase 2)

- Configurable set targets, win-by-two, best-of-3 / best-of-5
- Set Complete overlay when a set is won
- Next-set transition with alternating first serve and deciding-set target
- Match Complete overlay with set list
- Persistent `MatchSet` records + permanent timeline events on `MatchRecord`
- Full state-snapshot Undo (score, serve, rotate, sub, libero, timeout, stat, set)
- Serve-aware rotation on home side-out (serve pill remains manually tappable)
- Schedule event marked completed when the match is saved complete
- Reopen completed matches from Match Setup or Review (`/live-match?reopen=<id>`)

## Rotation plan handoff (Phase 13)

- Match Setup **Rotation plan** picker seeds starters, libero, R, and positions from Rotation Studio
- Deep link `/live-match?plan=<id>` from Rotation Studio **Use in Match**
- `MatchRecord` stores `rotationPlanId` / name / system when used
- Live chrome shows the plan; **Snap recv** repositions court players to the receive formation for the current R
- Incomplete plans cannot start until roles / six are assigned

## Two-touch foundation

Initial actions include Kill, Attack error, Ace, Serve error, Dig, Block touch, Solo block, Assist, Pass 0–3.

## Data principles

- Start from the active team, season, and scheduled match when available
- Save every important action locally first (`scoreflow-live-match-v4`) and sync runtime to workspace
- Record timeline events with unique IDs and ISO timestamps
- Keep official scoring independent from statistical events
- Continue operating without internet
