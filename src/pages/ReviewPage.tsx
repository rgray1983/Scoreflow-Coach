import { NavLink } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatDate } from '../lib/dateFormat';

export default function ReviewPage() {
  const { activeTeam, activeSeason, matches, scheduleEvents } = useWorkspace();
  const completed = matches
    .filter((match) => match.teamId === activeTeam?.id && match.seasonId === activeSeason?.id && match.status === 'completed')
    .sort((a, b) => (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt));
  const recentScheduled = scheduleEvents
    .filter((event) => event.teamId === activeTeam?.id && event.seasonId === activeSeason?.id && event.type === 'match' && event.status === 'completed')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  return (
    <div className="mode-hub">
      <ContextBar label="Review context" showManageLink={false} />
      <section className="mode-hero panel">
        <div>
          <p className="eyebrow">Review mode</p>
          <h2>After the whistle.</h2>
          <p className="hero-summary">
            Completed matches now persist sets and permanent events from Live Match. Full Match Summary polish is Phase 3 — reopen here to correct a result.
          </p>
          <div className="hero-actions">
            <NavLink className="button button-primary" to="/live-match">Open Live</NavLink>
            <NavLink className="button button-quiet" to="/practice">Practice focus</NavLink>
          </div>
        </div>
        <div className="mode-metric-strip" aria-label="Review snapshot">
          <div><span>Completed</span><strong>{completed.length}</strong></div>
          <div><span>Scheduled done</span><strong>{recentScheduled.length}</strong></div>
          <div><span>Live records</span><strong>{matches.filter((match) => match.status === 'live').length}</strong></div>
          <div><span>Events</span><strong>{completed.reduce((sum, match) => sum + (match.events?.length ?? 0), 0)}</strong></div>
        </div>
      </section>

      <section className="review-panels">
        <article className="panel today-block">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Match Summary</p>
              <h3>Recent results</h3>
            </div>
            <NavLink className="text-link" to="/live-match">Live</NavLink>
          </div>
          <div className="practice-list">
            {completed.length === 0 && recentScheduled.length === 0 && (
              <div className="practice-row is-active">
                <span>○</span>
                <div>
                  <strong>No completed matches yet</strong>
                  <small>Complete a Live Match to save sets and timeline events here.</small>
                </div>
              </div>
            )}
            {completed.map((match) => {
              const homeSets = match.sets.filter((set) => set.winner === 'home').length;
              const awaySets = match.sets.filter((set) => set.winner === 'away').length;
              return (
                <NavLink className="practice-row" key={match.id} to={`/live-match?reopen=${match.id}`}>
                  <span>M</span>
                  <div>
                    <strong>vs {match.opponent || 'Opponent'}</strong>
                    <small>
                      {homeSets}–{awaySets}
                      {match.winner ? ` · ${match.winner} win` : ''}
                      {match.events?.length ? ` · ${match.events.length} events` : ''}
                      {match.completedAt ? ` · ${formatDate(match.completedAt.slice(0, 10))}` : ''}
                    </small>
                  </div>
                  <em>Reopen</em>
                </NavLink>
              );
            })}
            {completed.length === 0 && recentScheduled.map((event) => (
              <div className="practice-row" key={event.id}>
                <span>M</span>
                <div>
                  <strong>{event.title}</strong>
                  <small>{formatDate(event.date)} · marked completed on schedule</small>
                </div>
              </div>
            ))}
          </div>
        </article>

        <article className="panel today-block">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Loop</p>
              <h3>Send pain points to practice</h3>
            </div>
          </div>
          <div className="mode-destination-grid is-compact">
            <NavLink className="mode-destination tone-green" to="/practice">
              <span className="mode-destination-icon" aria-hidden="true">◇</span>
              <span>
                <strong>Practice planner</strong>
                <small>Carry match notes into the next timed plan</small>
              </span>
              <span className="arrow" aria-hidden="true">›</span>
            </NavLink>
            <NavLink className="mode-destination tone-gold" to="/rotations">
              <span className="mode-destination-icon" aria-hidden="true">↻</span>
              <span>
                <strong>Rotation Studio</strong>
                <small>Fix formation issues before the next match</small>
              </span>
              <span className="arrow" aria-hidden="true">›</span>
            </NavLink>
            <NavLink className="mode-destination tone-blue" to="/reports">
              <span className="mode-destination-icon" aria-hidden="true">▥</span>
              <span>
                <strong>Reports</strong>
                <small>Season and player reports once events are permanent</small>
              </span>
              <span className="arrow" aria-hidden="true">›</span>
            </NavLink>
          </div>
        </article>
      </section>
    </div>
  );
}
