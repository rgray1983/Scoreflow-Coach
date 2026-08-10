# PR — Phase 14 Availability & Attendance

## Status

Draft — awaiting approval (do not merge)

## Branch

`cursor/phase14-availability-attendance-e5c4`

## Purpose

Ship coach-entered event availability (RSVP) and practice attendance roll call — the next local-first ops gap after the Prepare→Live→Review loop closed in Phases 1–13.

## Scope

- Workspace `eventAvailability` / `eventAttendance` + hydrate / cascade delete
- Schedule event editor RSVP list + agenda chips
- Practice roll call with Seed from RSVP / Mark all present
- Today Hub alerts for missing RSVPs, many outs, short bench
- Docs: feature note, Schedule / Practice, ROADMAP, blueprint, PR note

## Out of scope

- Parent self-RSVP, push notifications, calendar sync, hosted auth

## How to verify

1. Open Schedule → edit an event → mark players Going / Out
2. Confirm agenda row shows `N in · N out`
3. Open Practice → Seed from RSVP / Mark all present
4. Today alerts react when next match has no RSVPs or many outs
