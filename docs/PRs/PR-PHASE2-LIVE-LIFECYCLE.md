# PR — Phase 2 Live Match lifecycle

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase2-live-match-lifecycle-e5c4`

## Purpose

Finish Live Match lifecycle truth: set/match completion, persistence, snapshot undo, serve-aware rotate, libero workflow, schedule completion, and reopen.

## Scope

- `src/features/live-match/` rules, rotation, persistence
- Live Match page lifecycle overlays + libero mode
- MatchRecord events + runtime snapshot
- Review reopen links; Match Setup reopen list
- Docs: Live Match feature, roadmap, blueprint

## Stacked on

Includes Phase 1 commits until Phase 1 merges to `main`.

## Testing

See PR description for iPad/mobile lifecycle checklist.
