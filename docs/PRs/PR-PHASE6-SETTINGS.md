# PR — Phase 6 Settings / Branding / Defaults

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase6-settings-branding-defaults-e5c4`

## Purpose

Replace the Settings placeholder with a real per-team branding + match/rotation defaults surface, and wire those defaults into Match Setup and Rotation Studio.

## Scope

- `/settings` page + `src/features/settings/`
- Team fields for colors (editable) and match/rotation defaults
- `updateTeam` in workspace context + hydrate migration for older storage
- Sidebar footer link to Settings
- Match Setup + Rotation Studio consume defaults

## Stacked on

Includes Phase 4–5 until those merge to `main`. Phases 1–3 are already on `main`.
