# Team Portal

## Purpose

Give coaches a coach-approved, privacy-filtered parent/player snapshot of the team — schedule, results, record, and player cards — without exposing coach notes, contacts, or tryout evaluations.

## Route

`/portal` (Team mode)

## Content (Phase 9)

- Coach preview of the read-only parent/player view
- Share controls: record, results, schedule, player stats
- Optional portal intro note for families
- Per-player **portal visibility** on Roster (`portalVisible`)
- **Copy portal pack** text brief for group messages
- Branding from team colors / logo / abbreviation

## Privacy rules

- Never include coach notes, player private notes, or tryout ratings
- Hidden roster players (`portalVisible: false`) are omitted from cards/stats
- Disabled share sections omit that entire block from preview and pack

## Data sources

- Team `portalSettings` (hydrated defaults)
- Roster memberships + Players (visible only)
- Schedule events (upcoming, non-cancelled)
- Completed matches via Reports season rollup aggregators

## Out of scope for Phase 9

- Hosted parent/player login and auth
- Live sync of portal pages to the cloud
- Availability responses from parents
- Public QR deep links

## Later

- Authenticated read-only portal with org sharing
- Push updates when matches complete
- Parent availability / RSVP workflows
