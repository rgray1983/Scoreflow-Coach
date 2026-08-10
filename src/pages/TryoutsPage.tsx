import { useMemo, useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import SlideOver from '../components/SlideOver';
import { useWorkspace } from '../context/WorkspaceContext';
import { sessionCounts } from '../features/tryouts';
import { formatDate, formatTime, todayValue } from '../lib/dateFormat';
import type { TryoutSessionStatus } from '../types/workspace';

const statusLabels: Record<TryoutSessionStatus, string> = {
  draft: 'Draft',
  open: 'Open',
  evaluating: 'Evaluating',
  closed: 'Closed'
};

export default function TryoutsPage() {
  const workspace = useWorkspace();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const canCreate = Boolean(workspace.activeTeamId && workspace.activeSeasonId);
  const sessions = useMemo(
    () =>
      workspace.tryoutSessions
        .filter((session) => session.teamId === workspace.activeTeamId && session.seasonId === workspace.activeSeasonId)
        .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)),
    [workspace.tryoutSessions, workspace.activeTeamId, workspace.activeSeasonId]
  );

  function createSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspace.activeTeam || !workspace.activeSeason) return;
    const data = new FormData(event.currentTarget);
    const title = String(data.get('title') ?? '').trim() || 'Team tryout';
    const date = String(data.get('date') ?? todayValue());
    const startTime = String(data.get('startTime') ?? '');
    const venue = String(data.get('venue') ?? '').trim() || workspace.activeTeam.homeCourt || '';
    const capacity = Number.parseInt(String(data.get('capacity') ?? '0'), 10) || 0;
    const notes = String(data.get('notes') ?? '').trim();
    const status = String(data.get('status') ?? 'open') as TryoutSessionStatus;

    const scheduleEventId = workspace.addScheduleEvent({
      teamId: workspace.activeTeamId,
      seasonId: workspace.activeSeasonId,
      type: 'tryout',
      title,
      date,
      startTime,
      arrivalTime: '',
      endTime: '',
      opponent: '',
      locationType: 'home',
      venue,
      address: '',
      court: '',
      travelNotes: '',
      notes,
      status: status === 'closed' ? 'completed' : 'scheduled'
    });

    const sessionId = workspace.addTryoutSession({
      teamId: workspace.activeTeamId,
      seasonId: workspace.activeSeasonId,
      scheduleEventId,
      title,
      date,
      startTime,
      venue,
      capacity,
      status,
      notes
    });

    setCreating(false);
    navigate(`/tryouts/${sessionId}`);
  }

  return (
    <div className="tryouts-workspace">
      <ContextBar label="Tryouts context" />

      <section className="tryouts-hero panel">
        <div>
          <p className="eyebrow">Team · Tryouts</p>
          <h2>Evaluate. Decide. Roster.</h2>
          <p>
            Local-first tryout sessions for {workspace.activeTeam?.name ?? 'this team'}. Add candidates courtside, rate them,
            then convert accepts onto the season roster.
          </p>
          <div className="hero-actions">
            <button className="button button-primary" type="button" disabled={!canCreate} onClick={() => setCreating(true)}>
              New tryout session
            </button>
            <NavLink className="button button-quiet" to="/rosters">
              Open roster
            </NavLink>
          </div>
        </div>
        <div className="mode-metric-strip" aria-label="Tryout snapshot">
          <div>
            <span>Sessions</span>
            <strong>{sessions.length}</strong>
          </div>
          <div>
            <span>Candidates</span>
            <strong>
              {workspace.tryoutCandidates.filter((candidate) => sessions.some((session) => session.id === candidate.sessionId)).length}
            </strong>
          </div>
          <div>
            <span>Accepted</span>
            <strong className="success-text">
              {
                workspace.tryoutCandidates.filter(
                  (candidate) =>
                    candidate.decision === 'accepted' && sessions.some((session) => session.id === candidate.sessionId)
                ).length
              }
            </strong>
          </div>
          <div>
            <span>On roster</span>
            <strong>
              {
                workspace.tryoutCandidates.filter(
                  (candidate) =>
                    Boolean(candidate.convertedPlayerId) && sessions.some((session) => session.id === candidate.sessionId)
                ).length
              }
            </strong>
          </div>
        </div>
      </section>

      <section className="panel tryouts-list-card">
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Sessions</p>
            <h3>{workspace.activeSeason?.name ?? 'Season'} tryouts</h3>
          </div>
        </div>
        <div className="tryouts-session-list">
          {sessions.length === 0 && (
            <div className="tryouts-empty">
              <strong>No tryout sessions yet</strong>
              <p>Create a session to register candidates, check them in, and evaluate on-device.</p>
            </div>
          )}
          {sessions.map((session) => {
            const candidates = workspace.tryoutCandidates.filter((candidate) => candidate.sessionId === session.id);
            const counts = sessionCounts(candidates);
            return (
              <Link className="tryouts-session-row" key={session.id} to={`/tryouts/${session.id}`}>
                <span className={`tryouts-status is-${session.status}`}>{statusLabels[session.status]}</span>
                <div>
                  <strong>{session.title}</strong>
                  <small>
                    {session.date ? formatDate(session.date) : 'Date TBD'}
                    {session.startTime ? ` · ${formatTime(session.startTime)}` : ''}
                    {session.venue ? ` · ${session.venue}` : ''}
                    {` · ${counts.total} candidates · ${counts.checkedIn} in · ${counts.accepted} accepted`}
                  </small>
                </div>
                <em>Open</em>
              </Link>
            );
          })}
        </div>
      </section>

      <SlideOver open={creating} title="New tryout session" eyebrow="Tryouts" onClose={() => setCreating(false)}>
        <form className="tryout-form" onSubmit={createSession}>
          <label>
            <span>Title</span>
            <input name="title" defaultValue="Varsity tryouts" required />
          </label>
          <div className="tryout-form-row">
            <label>
              <span>Date</span>
              <input name="date" type="date" defaultValue={todayValue()} required />
            </label>
            <label>
              <span>Start</span>
              <input name="startTime" type="time" defaultValue="16:00" />
            </label>
          </div>
          <label>
            <span>Venue</span>
            <input name="venue" defaultValue={workspace.activeTeam?.homeCourt ?? ''} />
          </label>
          <div className="tryout-form-row">
            <label>
              <span>Capacity</span>
              <input name="capacity" type="number" min={0} defaultValue={24} />
            </label>
            <label>
              <span>Status</span>
              <select name="status" defaultValue="open">
                <option value="draft">Draft</option>
                <option value="open">Open</option>
                <option value="evaluating">Evaluating</option>
                <option value="closed">Closed</option>
              </select>
            </label>
          </div>
          <label>
            <span>Notes</span>
            <textarea name="notes" rows={3} placeholder="Stations, age groups, or focus skills" />
          </label>
          <div className="tryout-form-actions">
            <button className="button button-primary" type="submit">
              Create session
            </button>
            <button className="button button-quiet" type="button" onClick={() => setCreating(false)}>
              Cancel
            </button>
          </div>
        </form>
      </SlideOver>
    </div>
  );
}
