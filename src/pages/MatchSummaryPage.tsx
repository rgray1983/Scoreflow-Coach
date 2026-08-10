import { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Navigate, useParams } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  buildMatchResultLine,
  drawMatchResultCard,
  MATCH_CARD_WIDTH,
  matchResultCardHeight,
  saveMatchResultCard
} from '../features/exports';
import {
  buildMatchTotals,
  buildPlayerStats,
  buildPracticeFocus,
  emptyPlayerStats,
  setScoreline,
  type PlayerMatchStats
} from '../features/match-summary';
import { practiceHandoffPath } from '../features/practice';
import { formatDate, formatTime } from '../lib/dateFormat';

const CARD_ROSTER_STATUSES = new Set(['active', 'limited', 'guest', 'injured', 'away']);

export default function MatchSummaryPage() {
  const { matchId = '' } = useParams();
  const workspace = useWorkspace();
  const match = workspace.matches.find((item) => item.id === matchId);
  const cardCanvasRef = useRef<HTMLCanvasElement>(null);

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
  const [imageFlash, setImageFlash] = useState<string | null>(null);
  const [copiedLine, setCopiedLine] = useState(false);

  useEffect(() => {
    setNotes(match?.coachNotes ?? '');
  }, [match?.id, match?.coachNotes]);

  const teamName = workspace.activeTeam?.name ?? 'Home';
  const seasonName = workspace.activeSeason?.name ?? 'Season';
  const accent = workspace.activeTeam?.primaryColor ?? '#ef3340';

  const score = useMemo(() => (match ? setScoreline(match) : { home: 0, away: 0 }), [match]);
  const playerStats = useMemo(
    () => (match ? buildPlayerStats(match.events ?? [], workspace.players, jerseyByPlayerId) : []),
    [match, workspace.players, jerseyByPlayerId]
  );
  const cardPlayers = useMemo(() => {
    if (!match) return [] as PlayerMatchStats[];
    const byId = new Map(playerStats.map((row) => [row.playerId, row]));
    const ensure = (playerId: string) => {
      if (!playerId || byId.has(playerId)) return;
      const player = workspace.players.find((item) => item.id === playerId);
      if (player?.archived) return;
      const name = player
        ? `${player.preferredName || player.firstName} ${player.lastName}`.trim()
        : 'Player';
      byId.set(playerId, emptyPlayerStats(playerId, name, jerseyByPlayerId[playerId] || '—'));
    };
    // Full active roster first — card should show the team, not only tagged touches
    for (const membership of workspace.rosterMemberships) {
      if (membership.teamId !== match.teamId || membership.seasonId !== match.seasonId) continue;
      if (!CARD_ROSTER_STATUSES.has(membership.status)) continue;
      ensure(membership.playerId);
    }
    for (const playerId of match.startingPlayerIds ?? []) ensure(playerId);
    if (match.liberoPlayerId) ensure(match.liberoPlayerId);
    for (const playerId of match.runtime?.courtIds ?? []) ensure(playerId);
    for (const playerId of match.runtime?.benchIds ?? []) ensure(playerId);
    return [...byId.values()].sort(
      (a, b) => b.totalTouches - a.totalTouches || b.kills - a.kills || a.name.localeCompare(b.name)
    );
  }, [match, playerStats, workspace.players, workspace.rosterMemberships, jerseyByPlayerId]);
  const cardHeight = matchResultCardHeight(cardPlayers.length);
  const totals = useMemo(
    () => (match ? buildMatchTotals(match.events ?? [], match.sets ?? []) : buildMatchTotals([], [])),
    [match]
  );
  const focuses = useMemo(() => buildPracticeFocus(totals, playerStats), [totals, playerStats]);
  const scheduled = useMemo(
    () => workspace.scheduleEvents.find((event) => event.id === match?.scheduleEventId),
    [workspace.scheduleEvents, match?.scheduleEventId]
  );
  const dateLabel = scheduled
    ? formatDate(scheduled.date)
    : match?.completedAt
      ? formatDate(match.completedAt.slice(0, 10))
      : '';
  const venueLabel = scheduled?.venue || '';
  const resultLine = useMemo(
    () =>
      match
        ? buildMatchResultLine({
            teamName,
            opponent: match.opponent,
            setsFor: score.home,
            setsAgainst: score.away,
            sets: match.sets,
            winner: match.winner
          })
        : '',
    [match, teamName, score.home, score.away]
  );

  const cardInput = useMemo(() => {
    if (!match) return null;
    return {
      teamName,
      seasonName,
      accent,
      match,
      setsFor: score.home,
      setsAgainst: score.away,
      totals,
      leaders: cardPlayers,
      dateLabel,
      venueLabel
    };
  }, [match, teamName, seasonName, accent, score.home, score.away, totals, cardPlayers, dateLabel, venueLabel]);

  useEffect(() => {
    if (!cardInput || !cardCanvasRef.current) return;
    drawMatchResultCard(cardInput, cardCanvasRef.current);
  }, [cardInput]);

  if (!match || !cardInput) {
    return <Navigate replace to="/review" />;
  }

  const summaryMatch = match;
  const shareCard = cardInput;
  const timeline = [...(summaryMatch.events ?? [])].slice(0, 40);
  const winnerLabel =
    summaryMatch.winner === 'home'
      ? teamName
      : summaryMatch.winner === 'away'
        ? summaryMatch.opponent
        : 'Result open';

  function saveNotes() {
    workspace.updateMatch(summaryMatch.id, { coachNotes: notes.trim() });
    setNotesSaved(true);
    window.setTimeout(() => setNotesSaved(false), 1200);
  }

  async function saveImage() {
    try {
      const result = await saveMatchResultCard(shareCard);
      setImageFlash(result === 'shared' ? 'Shared' : 'Saved image');
      window.setTimeout(() => setImageFlash(null), 1800);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setImageFlash('Could not save');
      window.setTimeout(() => setImageFlash(null), 1800);
    }
  }

  async function copyResultLine() {
    try {
      await navigator.clipboard.writeText(resultLine);
      setCopiedLine(true);
      window.setTimeout(() => setCopiedLine(false), 1400);
    } catch {
      setCopiedLine(false);
    }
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
          <p className="eyebrow">{seasonName}</p>
          <h2>{teamName} vs {summaryMatch.opponent || 'Opponent'}</h2>
          <p className="hero-summary">
            {winnerLabel}{summaryMatch.winner ? ' wins' : ''} · {score.home}–{score.away} sets
            {dateLabel ? ` · ${dateLabel}` : ''}
            {scheduled?.startTime ? ` · ${formatTime(scheduled.startTime)}` : ''}
            {venueLabel ? ` · ${venueLabel}` : ''}
          </p>
          <div className="hero-actions">
            <NavLink className="button button-primary" to={`/live-match?reopen=${summaryMatch.id}`}>Reopen match</NavLink>
            <button className="button button-quiet" type="button" onClick={saveImage}>
              {imageFlash ?? 'Save image'}
            </button>
            <button className="button button-quiet" type="button" onClick={copyResultLine}>
              {copiedLine ? 'Copied line' : 'Copy result'}
            </button>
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
              <span
                key={set.number}
                className={`summary-set-pill${set.winner === 'home' ? ' is-home' : set.winner === 'away' ? ' is-away' : ''}`}
              >
                <span>
                  S{set.number} {set.homeScore}–{set.awayScore}
                </span>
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

      <section className="panel summary-share-card" aria-label="Match result image">
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Share</p>
            <h3>Match result card</h3>
          </div>
          <div className="summary-share-actions">
            <button className="button button-quiet" type="button" onClick={copyResultLine}>
              {copiedLine ? 'Copied line' : 'Copy result'}
            </button>
            <button className="button button-quiet" type="button" onClick={saveImage}>
              {imageFlash ?? 'Save image'}
            </button>
          </div>
        </div>
        <p className="summary-share-hint">
          One visual for Messages, Photos, or AirDrop. On mobile, Save image opens the share sheet when available.
        </p>
        <p className="summary-result-line">{resultLine}</p>
        <div className="summary-card-preview">
          <canvas
            ref={cardCanvasRef}
            className="summary-card-canvas"
            width={MATCH_CARD_WIDTH}
            height={cardHeight}
            aria-label={`${teamName} vs ${summaryMatch.opponent || 'Opponent'} result card`}
          />
        </div>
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
