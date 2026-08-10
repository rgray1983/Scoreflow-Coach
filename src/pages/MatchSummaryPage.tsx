import { useEffect, useMemo, useState } from 'react';
import { NavLink, Navigate, useParams } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  buildMatchTotals,
  buildPlayerStats,
  buildPracticeFocus,
  setScoreline
} from '../features/match-summary';
import { practiceHandoffPath } from '../features/practice';
import { formatDate, formatTime } from '../lib/dateFormat';

export default function MatchSummaryPage() {
  const { matchId = '' } = useParams();
  const workspace = useWorkspace();
  const match = workspace.matches.find((item) => item.id === matchId);

  const jerseyByPlayerId = useMemo(() => {
    const map: Record<string, string> = {};
    for (const membership of workspace.rosterMemberships) {
      if (membership.teamId === workspace.activeTeamId && membership.seasonId === workspace.activeSeasonId) {
        map[membership.playerId] = membership.jerseyNumber || '—';
      }
    }
    return map;
  }, [workspace.rosterMemberships, workspace.activeTeamId, workspace.activeSeasonId]);

  const [notes, setNotes] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);

  useEffect(() => {
    setNotes(match?.coachNotes ?? '');
  }, [match?.id, match?.coachNotes]);

  if (!match) {
    return <Navigate replace to="/review" />;
  }

  const summaryMatch = match;
  const teamName = workspace.activeTeam?.name ?? 'Home';
  const score = setScoreline(summaryMatch);
  const playerStats = buildPlayerStats(summaryMatch.events ?? [], workspace.players, jerseyByPlayerId);
  const totals = buildMatchTotals(summaryMatch.events ?? [], summaryMatch.sets ?? []);
  const focuses = buildPracticeFocus(totals, playerStats);
  const scheduled = workspace.scheduleEvents.find((event) => event.id === summaryMatch.scheduleEventId);
  const timeline = [...(summaryMatch.events ?? [])].slice(0, 40);
  const winnerLabel = summaryMatch.winner === 'home' ? teamName : summaryMatch.winner === 'away' ? summaryMatch.opponent : 'Result open';
  const accent = workspace.activeTeam?.primaryColor ?? '#ef3340';

  function saveNotes() {
    workspace.updateMatch(summaryMatch.id, { coachNotes: notes.trim() });
    setNotesSaved(true);
    window.setTimeout(() => setNotesSaved(false), 1200);
  }

  return (
    <div className="match-summary" style={{ ['--summary-accent' as string]: accent }}>
      <ContextBar label="Match summary context" showManageLink={false} />

      <section className="summary-hero panel">
        <div className="summary-hero-copy">
          <div className="status-line">
            <span className={`live-dot${summaryMatch.status === 'completed' ? '' : ' is-live'}`} />
            <span>{summaryMatch.status === 'completed' ? 'Completed match' : 'Open for correction'}</span>
          </div>
          <p className="eyebrow">{workspace.activeSeason?.name ?? 'Season'}</p>
          <h2>{teamName} vs {summaryMatch.opponent || 'Opponent'}</h2>
          <p className="hero-summary">
            {winnerLabel}{summaryMatch.winner ? ' wins' : ''} · {score.home}–{score.away} sets
            {scheduled ? ` · ${formatDate(scheduled.date)}${scheduled.startTime ? ` · ${formatTime(scheduled.startTime)}` : ''}` : summaryMatch.completedAt ? ` · ${formatDate(summaryMatch.completedAt.slice(0, 10))}` : ''}
            {scheduled?.venue ? ` · ${scheduled.venue}` : ''}
          </p>
          <div className="hero-actions">
            <NavLink className="button button-primary" to={`/live-match?reopen=${summaryMatch.id}`}>Reopen match</NavLink>
            <NavLink className="button button-quiet" to={practiceHandoffPath(summaryMatch.id)}>Send to practice</NavLink>
            <NavLink className="button button-quiet" to="/reports">Season report</NavLink>
            <NavLink className="button button-quiet" to="/trends">Trends</NavLink>
            <NavLink className="button button-quiet" to="/review">Back to Review</NavLink>
          </div>
        </div>
        <aside className="summary-final-card" aria-label="Final score">
          <span className="card-kicker">Final</span>
          <div className="summary-final-score">
            <div>
              <small>{teamName}</small>
              <strong>{score.home}</strong>
            </div>
            <span>sets</span>
            <div>
              <small>{summaryMatch.opponent || 'Away'}</small>
              <strong>{score.away}</strong>
            </div>
          </div>
          <div className="summary-set-pills">
            {(summaryMatch.sets ?? []).map((set) => (
              <span key={set.number} className={set.winner === 'home' ? 'is-home' : set.winner === 'away' ? 'is-away' : ''}>
                S{set.number} {set.homeScore}–{set.awayScore}
              </span>
            ))}
            {(summaryMatch.sets ?? []).length === 0 && <span>No set records</span>}
          </div>
          <div className="match-meta">
            <span>{summaryMatch.format === 'best-of-5' ? 'Best of 5' : 'Best of 3'}</span>
            <strong>{summaryMatch.locationType}</strong>
            <span>{(summaryMatch.events ?? []).length} events</span>
          </div>
        </aside>
      </section>

      <section className="summary-metrics">
        <Metric label="Kills" value={totals.kills} />
        <Metric label="Attack err" value={totals.attackErrors} />
        <Metric label="Aces" value={totals.aces} />
        <Metric label="Serve err" value={totals.serveErrors} />
        <Metric label="Digs" value={totals.digs} />
        <Metric label="Blocks" value={totals.soloBlocks + totals.blockTouches} />
        <Metric label="Assists" value={totals.assists} />
        <Metric label="Points" value={`${totals.pointsHome}–${totals.pointsAway}`} />
      </section>

      <section className="summary-grid">
        <article className="panel today-block">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Players</p>
              <h3>Key statistics</h3>
            </div>
            <span className="sync-pill"><span /> From permanent events</span>
          </div>
          <div className="summary-stat-table-wrap">
            <table className="summary-stat-table">
              <thead>
                <tr>
                  <th>Player</th>
                  <th>K</th>
                  <th>AE</th>
                  <th>Aces</th>
                  <th>SE</th>
                  <th>Dig</th>
                  <th>Blk</th>
                  <th>Ast</th>
                  <th>Pass</th>
                </tr>
              </thead>
              <tbody>
                {playerStats.length === 0 && (
                  <tr>
                    <td colSpan={9}>No player stats recorded — score and wheel actions will appear here after the next match.</td>
                  </tr>
                )}
                {playerStats.map((row) => {
                  const passes = row.pass0 + row.pass1 + row.pass2 + row.pass3;
                  const passAvg = passes
                    ? ((row.pass1 * 1 + row.pass2 * 2 + row.pass3 * 3) / passes).toFixed(1)
                    : '—';
                  return (
                    <tr key={row.playerId}>
                      <td>
                        <strong>#{row.number} {row.name}</strong>
                      </td>
                      <td>{row.kills || '—'}</td>
                      <td>{row.attackErrors || '—'}</td>
                      <td>{row.aces || '—'}</td>
                      <td>{row.serveErrors || '—'}</td>
                      <td>{row.digs || '—'}</td>
                      <td>{row.soloBlocks + row.blockTouches || '—'}</td>
                      <td>{row.assists || '—'}</td>
                      <td>{passAvg}{passes ? ` (${passes})` : ''}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </article>

        <div className="summary-side">
          <article className="panel today-block">
            <div className="panel-heading compact">
              <div>
                <p className="eyebrow">Practice loop</p>
                <h3>Focus next session</h3>
              </div>
            </div>
            <div className="summary-focus-list">
              {focuses.map((focus) => (
                <NavLink className={`summary-focus tone-${focus.tone}`} key={focus.id} to={practiceHandoffPath(summaryMatch.id, focus.id)}>
                  <strong>{focus.title}</strong>
                  <small>{focus.detail}</small>
                </NavLink>
              ))}
            </div>
            <div className="summary-loop-actions">
              <NavLink className="button button-quiet" to="/rotations">Fix rotations</NavLink>
              <NavLink className="button button-quiet" to={practiceHandoffPath(summaryMatch.id)}>Open practice</NavLink>
            </div>
          </article>

          <article className="panel today-block">
            <div className="panel-heading compact">
              <div>
                <p className="eyebrow">Coach notes</p>
                <h3>After the whistle</h3>
              </div>
              {notesSaved && <em className="notes-saved">Saved</em>}
            </div>
            <textarea
              className="summary-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="What to fix, who stepped up, rotation notes…"
              rows={5}
            />
            <button className="button button-primary" type="button" onClick={saveNotes}>Save notes</button>
          </article>
        </div>
      </section>

      <section className="panel today-block summary-timeline-panel">
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Timeline</p>
            <h3>Permanent match events</h3>
          </div>
          <span className="text-link">{totals.timeouts} TO · {totals.substitutions} sub · {totals.liberoChanges} libero · {totals.rotations} rotate</span>
        </div>
        <div className="summary-timeline">
          {timeline.length === 0 && <p className="timeline-empty">No events stored on this match yet.</p>}
          {timeline.map((event) => (
            <article key={event.id}>
              <time>{event.at}</time>
              <span className={`event-${event.kind}`}>S{event.setNumber} · {event.kind}</span>
              <p>{event.label}</p>
              <small>{event.homeScore}–{event.awayScore}</small>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="summary-metric panel">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
