# PWA & Release Readiness

## Purpose

Make ScoreFlow Coach installable, offline-aware, accessible, and safer to run as a local-first PWA before cloud sync arrives.

## Phase 11 scope

- PWA icons (any + maskable) and polished web manifest
- Apple touch / theme / install meta tags
- Online / offline connection pill in the shell
- Offline banner + service-worker update prompt (Reload / Later)
- Skip-to-main-content link and broader focus-visible styles
- Settings → **Device & release**: install app, export/import JSON backup, local storage size

## Backup keys

Export/import covers:

- `scoreflow-coach-workspace-v1`
- `scoreflow-live-match-v4` (+ legacy v3)
- `scoreflow-coach-practice-plans-v1`
- `scoreflow-rotation-plans-v1`

## Out of scope

- Cloud sync engine / conflict resolution
- Multi-device live collaboration
- Push notifications
- Heat maps / AI / video (still later)

## Module

`src/features/pwa/` — backup, connectivity, install prompt, SW update hook
