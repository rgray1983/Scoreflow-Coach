import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import EventRosterStatus from '../components/EventRosterStatus';
import SelectField from '../components/SelectField';
import SlideOver from '../components/SlideOver';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  attendanceForEvent,
  buildRosterRows,
  formatAttendanceCounts,
  summarizeAttendance
} from '../features/attendance';
import {
  PRACTICE_CATEGORIES,
  QUICK_DRILLS,
  appendBlocks,
  buildMatchPracticeSuggestions,
  emptyPlan,
  makeBlockId,
  readPracticePlans,
  upsertPlan,
  writePracticePlans,
  type MatchPracticeSuggestions,
  type PracticeBlockInput,
  type PracticePlan
} from '../features/practice';
import { formatDate, formatTime } from '../lib/dateFormat';
import type { AttendanceStatus } from '../types/workspace';

export default function PracticePage() {
  const workspace = useWorkspace();
  const [searchParams, setSearchParams] = useSearchParams();
  const fromMatchId = searchParams.get('fromMatch') ?? '';
  const preferredFocusId = searchParams.get('focus') ?? '';

  const practices = useMemo(
    () =>
      workspace.scheduleEvents
        .filter(
          (event) =>
            event.teamId === workspace.activeTeamId &&
            event.seasonId === workspace.activeSeasonId &&
            event.type === 'practice' &&
            event.status !== 'cancelled'
        )
        .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)),
    [workspace.scheduleEvents, workspace.activeTeamId, workspace.activeSeasonId]
  );

  const jerseyByPlayerId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const membership of workspace.rosterMemberships) {
      if (membership.teamId === workspace.activeTeamId && membership.seasonId === workspace.activeSeasonId) {
        map[membership.playerId] = membership.jerseyNumber || '—';
      }
    }
    return map;
  }, [workspace.rosterMemberships, workspace.activeTeamId, workspace.activeSeasonId]);

  const completedMatches = useMemo(
    () =>
      workspace.matches
        .filter(
          (match) =>
            match.teamId === workspace.activeTeamId &&
            match.seasonId === workspace.activeSeasonId &&
            match.status === 'completed'
        )
        .sort((a, b) => (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt)),
    [workspace.matches, workspace.activeTeamId, workspace.activeSeasonId]
  );

  const sourceMatch = useMemo(() => {
    if (fromMatchId) return completedMatches.find((match) => match.id === fromMatchId) ?? workspace.matches.find((match) => match.id === fromMatchId);
    return completedMatches[0];
  }, [completedMatches, fromMatchId, workspace.matches]);

  const suggestions = useMemo<MatchPracticeSuggestions | null>(() => {
    if (!sourceMatch) return null;
    return buildMatchPracticeSuggestions(sourceMatch, workspace.players, jerseyByPlayerId, preferredFocusId || undefined);
  }, [sourceMatch, workspace.players, jerseyByPlayerId, preferredFocusId]);

  const [plans, setPlans] = useState<PracticePlan[]>(readPracticePlans);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [editorOpen, setEditorOpen] = useState(false);
  const [flash, setFlash] = useState('');

  useEffect(() => {
    if (!practices.some((event) => event.id === selectedEventId)) {
      const today = new Date().toISOString().slice(0, 10);
      const upcoming = practices.find((event) => event.date >= today) ?? practices[0];
      setSelectedEventId(upcoming?.id ?? '');
    }
  }, [practices, selectedEventId]);

  useEffect(() => {
    writePracticePlans(plans);
  }, [plans]);

  const event = practices.find((item) => item.id === selectedEventId);
  const plan =
    plans.find((item) => item.eventId === selectedEventId) ??
    emptyPlan(event?.id ?? '', workspace.activeTeamId, workspace.activeSeasonId);
  const total = plan.blocks.reduce((sum, block) => sum + block.duration, 0);

  const roster = useMemo(
    () => buildRosterRows(workspace.rosterMemberships, workspace.players, workspace.activeTeamId, workspace.activeSeasonId),
    [workspace.rosterMemberships, workspace.players, workspace.activeTeamId, workspace.activeSeasonId]
  );
  const attendanceMap = useMemo(
    () => (selectedEventId ? attendanceForEvent(workspace.eventAttendance, selectedEventId) : new Map()),
    [workspace.eventAttendance, selectedEventId]
  );
  const attendanceSummary = useMemo(
    () => summarizeAttendance(roster, attendanceMap),
    [roster, attendanceMap]
  );

  function showFlash(message: string) {
    setFlash(message);
    window.setTimeout(() => setFlash(''), 1600);
  }

  function savePlan(patch: Partial<PracticePlan>) {
    if (!selectedEventId) return;
    setPlans((current) => {
      const existing = current.find((item) => item.eventId === selectedEventId);
      const next: PracticePlan = {
        ...(existing ?? emptyPlan(selectedEventId, workspace.activeTeamId, workspace.activeSeasonId)),
        ...patch,
        updatedAt: new Date().toISOString()
      };
      return upsertPlan(current, next);
    });
  }

  function addBlock(input: PracticeBlockInput) {
    savePlan({ blocks: [...plan.blocks, { ...input, id: makeBlockId() }] });
  }

  function removeBlock(id: string) {
    savePlan({ blocks: plan.blocks.filter((block) => block.id !== id) });
  }

  function moveBlock(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= plan.blocks.length) return;
    const blocks = [...plan.blocks];
    [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
    savePlan({ blocks });
  }

  function applyMatchSuggestions(mode: 'focus' | 'drills' | 'both') {
    if (!event || !suggestions) return;
    let next = { ...plan };
    if (mode === 'focus' || mode === 'both') {
      next = { ...next, focus: suggestions.focusLine };
    }
    if (mode === 'drills' || mode === 'both') {
      next = appendBlocks(next, suggestions.drills);
    }
    next = {
      ...next,
      sourceMatchId: suggestions.matchId,
      appliedFocusIds: suggestions.focuses.map((item) => item.id),
      updatedAt: new Date().toISOString()
    };
    setPlans((current) => upsertPlan(current, next));
    showFlash(mode === 'focus' ? 'Focus applied from match.' : mode === 'drills' ? 'Suggested drills added.' : 'Focus + drills applied.');
  }

  function clearHandoff() {
    setSearchParams({}, { replace: true });
  }

  const eventOptions = practices.map((item) => ({
    value: item.id,
    label: `${formatDate(item.date)} · ${item.title}`
  }));

  return (
    <div className="practice-workspace">
      <ContextBar label="Practice context" />

      {suggestions && (
        <section className="practice-match-handoff panel" aria-label="Match practice suggestions">
          <div className="practice-match-handoff-copy">
            <p className="eyebrow">From Match Summary</p>
            <h3>vs {suggestions.opponent}</h3>
            <p>Pain points from the match become this practice’s focus and drill suggestions.</p>
            <div className="practice-focus-chips">
              {suggestions.focuses.map((focus) => (
                <button
                  key={focus.id}
                  type="button"
                  className={`practice-focus-chip tone-${focus.tone}${preferredFocusId === focus.id ? ' is-active' : ''}`}
                  onClick={() => {
                    const params = new URLSearchParams(searchParams);
                    params.set('fromMatch', suggestions.matchId);
                    params.set('focus', focus.id);
                    setSearchParams(params, { replace: true });
                  }}
                >
                  <strong>{focus.title}</strong>
                  <small>{focus.detail}</small>
                </button>
              ))}
            </div>
          </div>
          <div className="practice-match-handoff-actions">
            <button className="button button-primary" type="button" disabled={!event} onClick={() => applyMatchSuggestions('both')}>
              Apply to plan
            </button>
            <button className="button button-quiet" type="button" disabled={!event} onClick={() => applyMatchSuggestions('focus')}>
              Focus only
            </button>
            <button className="button button-quiet" type="button" disabled={!event} onClick={() => applyMatchSuggestions('drills')}>
              Add drills
            </button>
            {fromMatchId ? (
              <button className="button button-quiet" type="button" onClick={clearHandoff}>
                Dismiss
              </button>
            ) : (
              <Link className="button button-quiet" to={`/review/match/${suggestions.matchId}`}>
                Open summary
              </Link>
            )}
            {!event && <small className="practice-handoff-hint">Schedule a practice first, then apply.</small>}
          </div>
        </section>
      )}

      <section className="practice-header panel">
        <div>
          <p className="eyebrow">Practice planning</p>
          <h2>{event?.title ?? 'Choose a scheduled practice'}</h2>
          <p>
            {event
              ? `${formatDate(event.date)} · ${formatTime(event.startTime)} · ${event.venue || 'Location not set'}`
              : 'Create a Practice event in Schedule first.'}
          </p>
        </div>
        <div className="practice-event-picker">
          <span>Scheduled practice</span>
          <SelectField
            value={selectedEventId}
            onChange={setSelectedEventId}
            options={eventOptions.length ? eventOptions : [{ value: '', label: 'No practices scheduled' }]}
            disabled={!eventOptions.length}
          />
        </div>
        <div className="practice-total">
          <span>Plan length</span>
          <strong>{total} min</strong>
          <small>{plan.blocks.length} blocks</small>
        </div>
      </section>

      {event ? (
        <section className="practice-attendance-card panel" aria-label="Practice attendance">
          <div className="attendance-summary">
            <div>
              <p className="eyebrow">Roll call</p>
              <strong>{formatAttendanceCounts(attendanceSummary)}</strong>
            </div>
            <div className="attendance-actions">
              <button
                className="button button-quiet"
                type="button"
                disabled={roster.length === 0}
                onClick={() =>
                  workspace.seedAttendanceFromAvailability(
                    event.id,
                    roster.map((row) => row.playerId)
                  )
                }
              >
                Seed from RSVP
              </button>
              <button
                className="button button-quiet"
                type="button"
                disabled={roster.length === 0}
                onClick={() =>
                  workspace.markAllPresent(
                    event.id,
                    roster.map((row) => row.playerId)
                  )
                }
              >
                Mark all present
              </button>
            </div>
          </div>
          <EventRosterStatus
            mode="attendance"
            roster={roster}
            valueFor={(playerId) => attendanceMap.get(playerId)?.status ?? 'unknown'}
            onChange={(playerId, status: AttendanceStatus) =>
              workspace.setEventAttendance({
                eventId: event.id,
                playerId,
                status,
                note: attendanceMap.get(playerId)?.note ?? ''
              })
            }
          />
        </section>
      ) : null}

      <section className="practice-body">
        <div className="practice-main panel">
          <header>
            <div>
              <p className="eyebrow">Timed timeline</p>
              <h3>Practice plan</h3>
            </div>
            <button className="button button-primary" disabled={!event} onClick={() => setEditorOpen(true)} type="button">
              ＋ Add block
            </button>
          </header>
          <label className="practice-focus">
            <span>Primary focus</span>
            <input
              disabled={!event}
              value={plan.focus}
              placeholder="Example: Serve receive and rotations 2/5"
              onChange={(e) => savePlan({ focus: e.target.value })}
            />
          </label>
          {plan.sourceMatchId && (
            <p className="practice-source-note">
              Seeded from match ·{' '}
              <Link to={`/review/match/${plan.sourceMatchId}`}>Open summary</Link>
            </p>
          )}
          <div className="practice-timeline">
            {plan.blocks.map((block, index) => (
              <article className="practice-block" key={block.id}>
                <span className="practice-time">
                  {block.duration}
                  <small>min</small>
                </span>
                <div>
                  <span className="practice-category">{block.category}</span>
                  <h4>{block.title}</h4>
                  {block.notes && <p>{block.notes}</p>}
                  {block.equipment && <small>Equipment: {block.equipment}</small>}
                </div>
                <div className="practice-block-actions">
                  <button disabled={index === 0} onClick={() => moveBlock(index, -1)} type="button">
                    ↑
                  </button>
                  <button disabled={index === plan.blocks.length - 1} onClick={() => moveBlock(index, 1)} type="button">
                    ↓
                  </button>
                  <button onClick={() => removeBlock(block.id)} type="button">
                    ×
                  </button>
                </div>
              </article>
            ))}
            {event && plan.blocks.length === 0 && (
              <div className="practice-empty">
                <span>＋</span>
                <p>Add drills or apply match suggestions to build this practice.</p>
              </div>
            )}
            {!event && (
              <div className="practice-empty">
                <span>▦</span>
                <p>No scheduled practice is available in this team and season.</p>
              </div>
            )}
          </div>
        </div>

        <aside className="practice-side panel">
          <section>
            <p className="eyebrow">Quick drill library</p>
            <h3>Common blocks</h3>
            <div className="quick-drill-list">
              {QUICK_DRILLS.map((drill) => (
                <button disabled={!event} key={drill.title} onClick={() => addBlock(drill)} type="button">
                  <span>＋</span>
                  <div>
                    <strong>{drill.title}</strong>
                    <small>
                      {drill.category} · {drill.duration} min
                    </small>
                  </div>
                </button>
              ))}
            </div>
          </section>
          {suggestions && suggestions.drills.length > 0 && (
            <section>
              <p className="eyebrow">Suggested from match</p>
              <h3>Pain-point drills</h3>
              <div className="quick-drill-list is-suggested">
                {suggestions.drills.map((drill) => (
                  <button disabled={!event} key={drill.title} onClick={() => addBlock(drill)} type="button">
                    <span>＋</span>
                    <div>
                      <strong>{drill.title}</strong>
                      <small>
                        {drill.category} · {drill.duration} min
                      </small>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
          <section className="practice-notes">
            <p className="eyebrow">Coach notes</p>
            <textarea
              disabled={!event}
              rows={5}
              value={plan.coachNotes}
              placeholder="Equipment, player groups, reminders..."
              onChange={(e) => savePlan({ coachNotes: e.target.value })}
            />
            <label>
              <input
                disabled={!event}
                checked={plan.completed}
                onChange={(e) => savePlan({ completed: e.target.checked })}
                type="checkbox"
              />{' '}
              Mark practice complete
            </label>
          </section>
        </aside>
      </section>

      <SlideOver open={editorOpen} title="Add practice block" onClose={() => setEditorOpen(false)}>
        <BlockForm
          onCancel={() => setEditorOpen(false)}
          onSave={(input) => {
            addBlock(input);
            setEditorOpen(false);
          }}
        />
      </SlideOver>

      {flash && <div className="practice-flash">{flash}</div>}
    </div>
  );
}

function BlockForm({
  onCancel,
  onSave
}: {
  onCancel: () => void;
  onSave: (input: PracticeBlockInput) => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSave({
      title: String(data.get('title') ?? '').trim(),
      category: String(data.get('category') ?? 'Team Play'),
      duration: Number(data.get('duration') ?? 15),
      notes: String(data.get('notes') ?? '').trim(),
      equipment: String(data.get('equipment') ?? '').trim()
    });
  }
  return (
    <form className="practice-editor-form" onSubmit={submit}>
      <div className="editor-grid">
        <label>
          <span>Block name</span>
          <input autoFocus name="title" required />
        </label>
        <label>
          <span>Category</span>
          <SelectField
            name="category"
            defaultValue="Team Play"
            options={PRACTICE_CATEGORIES.map((value) => ({ value, label: value }))}
          />
        </label>
        <label>
          <span>Duration</span>
          <SelectField
            name="duration"
            defaultValue="15"
            options={[5, 10, 15, 20, 25, 30, 40, 45, 60].map((value) => ({
              value: String(value),
              label: `${value} minutes`
            }))}
          />
        </label>
        <label>
          <span>Equipment</span>
          <input name="equipment" placeholder="Volleyballs, cones..." />
        </label>
      </div>
      <label className="notes-field">
        <span>Coaching notes</span>
        <textarea name="notes" rows={5} />
      </label>
      <div className="slide-form-actions">
        <button className="button button-quiet" onClick={onCancel} type="button">
          Cancel
        </button>
        <button className="button button-primary" type="submit">
          Add block
        </button>
      </div>
    </form>
  );
}
