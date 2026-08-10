# Practice Planning

## Purpose

Turn match observations and season goals into organized, reusable practices.

## Implemented foundation

- Open scheduled Practice events inside the active organization, team, and season
- Build a timed practice timeline
- Add custom blocks with category, duration, notes, and equipment
- Add common blocks from a reusable quick-drill library
- Reorder and remove timeline blocks
- Track total planned minutes
- Save primary focus, coaching notes, and completion status locally
- Use the workspace without an internet connection
- Responsive phone and iPad layouts

## Match pain points (Phase 5)

Practice closes the coaching loop from Match Summary:

1. Summary focus chips link to `/practice?fromMatch=<matchId>&focus=<id>`
2. Practice shows a **From Match Summary** handoff with the same heuristics
3. Coach can **Apply to plan** (focus + drills), **Focus only**, or **Add drills**
4. Suggested drills are mapped from focus ids (serve, receive, attack, defense)
5. Plans store `sourceMatchId` / `appliedFocusIds` for provenance

Module: `src/features/practice/` (types, storage, drills, suggestions).  
Focus heuristics remain owned by `src/features/match-summary` (`buildPracticeFocus`).

## Planned capabilities

- Create or duplicate practices directly from the Practice workspace
- Save full plans as reusable templates
- Custom organization drill libraries
- Drag-and-drop timeline ordering
- Attendance and player groups
- Share selected plans with assistants or players
- Post-practice review and completion notes

## Future connections

- Rotation-specific drills
- Player development goals
- Recurring practice schedules
- Live timers during practice

Practice planning should remain useful without requiring advanced statistics or an internet connection.

## Attendance (Phase 14)

- Roll call on the open practice: present / late / absent / excused
- Seed from Schedule RSVP or mark all present
- Season roster status remains separate
