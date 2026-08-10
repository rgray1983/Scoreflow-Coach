# Availability & Attendance

## Purpose

Coach-entered, local-first tracking of who’s coming (RSVP) and who showed (roll call) for schedule events — without parent portals or push notifications.

## Surfaces

- **Schedule** (`/schedule`) — per-event availability on the event editor; agenda chips show going/out counts
- **Practice** (`/practice`) — attendance roll call for the open practice; seed from RSVP or mark all present
- **Today** (`/`) — alerts for missing RSVPs, many outs, or a short bench before the next match/practice

## Status models

### Availability (pre-event)

`going` · `maybe` · `out` · `unknown`

### Attendance (at event)

`present` · `late` · `absent` · `excused` · `unknown`

Season roster status (`injured` / `away` / …) stays separate from per-event RSVP.

## Data

- `EventAvailability` / `EventAttendance` on workspace (`eventId` + `playerId`)
- Hydrated safely for older local backups
- Deleting a schedule event cascades related RSVP / attendance rows

## Out of scope

- Parent/player self-RSVP
- Push / SMS reminders
- Calendar sync
- Hosted auth
