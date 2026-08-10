import { NavLink } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import { useWorkspace } from '../context/WorkspaceContext';
import { setScoreline } from '../features/match-summary';
import { practiceHandoffPath } from '../features/practice';
import { formatDate } from '../lib/dateFormat';

export default function ReviewPage() {
  const { activeTeam, activeSeason, matches, scheduleEvents } = useWorkspace();
  const completed = matches
    .filter((match) => match.teamId === activeTeam?.id && match.seasonId === activeSeason?.id && match.status === 'completed')
    .sort((a, b) => (b.completedAt || b.updatedAt).localeCompare(a.completedAt || a.updatedAt));
  const live = matches.filter((match) => match.teamId === activeTeam?.id && match.seasonId === activeSeason?.id && match.status === 'live');
  const recentScheduled = scheduleEvents
    .filter((event) => event.teamId === activeTeam?.id && event.seasonId === activeSeason?.id && event.type === 'match' && event.status === 'completed')
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);
  const latest = completed[0];
  const latestScore = latest ? setScoreline(latest) : null;

  return (
    <div className="mode-hub">
      <ContextBar label="Review context" showManageLink={false} />
      <section className="mode-hero panel">
        <div>
          <p className="eyebrow">Review mode</p>
          <h2>After the whistle.</h2>
          <p className="hero-summary">
            {latest
              ? `Latest: vs ${latest.opponent || 'Opponent'} · ${latestScore?.home}–${latestScore?.away}. Open Match Summary for sets, stats, timeline, and practice focus.`
              : 'Match Summary is the first Review surface — final score, sets, key stats, timeline, and notes from permanent Live Match events.'}
          </p>
          <div className="hero-actions">
            {latest ? (
              <NavLink className="button button-primary" to={`/review/match/${latest.id}`}>Open latest summary</NavLink>
            ) : (
              <NavLink className="button button-primary" to="/live-match">Play a match</NavLink>
            )}
            <NavLink className="button button-quiet" to={latest ? practiceHandoffPath(latest.id) : '/practice'}>Practice focus</NavLink>
            <NavLink className="button button-quiet" to="/reports">Season report</NavLink>
            <NavLink className="button button-quiet" to="/trends">Trends</NavLink>
          </div>
        </div>
        <div className="mode-metric-strip" aria-label="Review snapshot">
          <div><span>Completed</span><strong>{completed.length}</strong></div>
          <div><span>Scheduled done</span><strong>{recentScheduled.length}</strong></div>
          <div><span>Live</span><strong>{live.length}</strong></div>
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
                  <small>Finish Live Match to open the first Match Summary.</small>
                </div>
              </div>
            )}
            {completed.map((match) => {
              const score = setScoreline(match);
              return (
                <NavLink className="practice-row" key={match.id} to={`/review/match/${match.id}`}>
                  <span>M</span>
                  <div>
                    <strong>vs {match.opponent || 'Opponent'}</strong>
                    <small>
                      {score.home}–{score.away}
                      {match.winner ? ` · ${match.winner} win` : ''}
                      {match.events?.length ? ` · ${match.events.length} events` : ''}
                      {match.completedAt ? ` · ${formatDate(match.completedAt.slice(0, 10))}` : ''}
                    </small>
                  </div>
                  <em>Summary</em>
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
            <NavLink className="mode-destination tone-green" to={latest ? practiceHandoffPath(latest.id) : '/practice'}>
              <span className="mode-destination-icon" aria-hidden="true">◇</span>
              <span>
                <strong>Practice planner</strong>
                <small>Carry summary focus chips into the next timed plan</small>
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
                <strong>Season report</strong>
                <small>Record, leaders, and stat sheet from permanent match events</small>
              </span>
              <span className="arrow" aria-hidden="true">›</span>
            </NavLink>
            <NavLink className="mode-destination tone-red" to="/trends">
              <span className="mode-destination-icon" aria-hidden="true">↗</span>
              <span>
                <strong>Match trends</strong>
                <small>Side-out rate, serving runs, and rotation differentials</small>
              </span>
              <span className="arrow" aria-hidden="true">›</span>
            </NavLink>
          </div>
        </article>
      </section>
    </div>
  );
}
