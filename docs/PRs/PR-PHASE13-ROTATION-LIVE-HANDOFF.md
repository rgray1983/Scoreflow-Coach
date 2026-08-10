# PR — Phase 13 Rotation → Live Match Handoff

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase13-rotation-live-handoff-e5c4`

## Purpose

Close the Prepare spine: Rotation Studio plans seed Match Setup / Live Match lineup, libero, starting rotation, and court positions — without cloud/AI.

## Scope

- `src/features/live-match/handoff.ts` — plan readiness, zone→court seeding, snap-to-formation
- Match Setup: **Rotation plan** picker (locks lineup when seeded)
- Deep link `/live-match?plan=<id>` from Rotation Studio **Use in Match**
- Persist `rotationPlanId` / name / system on `MatchRecord` + live state
- Live chrome shows plan · **Snap recv** repositions to receive formation for current R
- Docs: Rotations, Live Match, ROADMAP, blueprint, PR note

## Out of scope

- Auto-apply suggested substitutions mid-match
- Full formation switching / choreography during rallies
- Cloud sync of plans

## How to verify

1. Build a Rotation Studio plan with all roles assigned.
2. Click **Use in Match** (or open Live Match and pick the plan).
3. Confirm starting six + libero + R seed from the plan; Start Match.
4. Scorebar shows plan name; **Snap recv** moves tokens to receive shape for current R.
