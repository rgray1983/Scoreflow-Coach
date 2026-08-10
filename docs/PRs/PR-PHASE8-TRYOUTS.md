# PR — Phase 8 Tryouts

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase8-tryouts-e5c4`

## Purpose

Ship a local-first Tryouts workflow under Team mode: sessions, coach-entered candidates, check-in, ratings, decisions, and accept → player/roster conversion.

## Scope

- `TryoutSession` / `TryoutCandidate` workspace entities + hydration
- `src/features/tryouts/` (template, averages, convert plan)
- `/tryouts` and `/tryouts/:sessionId`
- Schedule event type `tryout` when creating a session
- Team hub entry + nav mode highlighting
- Docs: Tryouts feature, ROADMAP, blueprint, routing, PR note

## Stacked on

Branches from `main` after Phases 4–7 merged.
