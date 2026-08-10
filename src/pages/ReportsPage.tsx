import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  buildOpponentComparisons,
  buildOpponentsCsv,
  downloadCsv,
  downloadSeasonExportPack,
  drawSeasonReportCard,
  REPORT_CARD_HEIGHT,
  REPORT_CARD_WIDTH,
  saveSeasonReportCard,
  slugFilename
} from '../features/exports';
import {
  buildSeasonBrief,
  buildSeasonReport,
  filterSeasonMatches,
  formatPassAvg,
  formatPct
} from '../features/reports';
import { formatDate } from '../lib/dateFormat';

export default function ReportsPage() {
  const workspace = useWorkspace();
  const team = workspace.activeTeam;
  const season = workspace.activeSeason;
  const [copied, setCopied] = useState(false);
  const [exported, setExported] = useState(false);
  const [imageFlash, setImageFlash] = useState<string | null>(null);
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

  const seasonMatches = useMemo(
    () => filterSeasonMatches(workspace.matches, workspace.activeTeamId, workspace.activeSeasonId),
    [workspace.matches, workspace.activeTeamId, workspace.activeSeasonId]
  );

  const report = useMemo(
    () => buildSeasonReport(seasonMatches, workspace.players, jerseyByPlayerId, workspace.scheduleEvents),
    [seasonMatches, workspace.players, jerseyByPlayerId, workspace.scheduleEvents]
  );

  const opponents = useMemo(() => buildOpponentComparisons(report), [report]);

  const accent = team?.primaryColor ?? '#ef3340';
  const recordLabel = `${report.wins}–${report.losses}`;

  const cardInput = useMemo(() => {
    if (!team || !season) return null;
    return {
      teamName: team.name,
      seasonName: season.name,
      accent,
      report,
      opponents
    };
  }, [team, season, accent, report, opponents]);

  useEffect(() => {
    if (!cardInput || report.matchCount === 0 || !cardCanvasRef.current) return;
    drawSeasonReportCard(cardInput, cardCanvasRef.current);
  }, [cardInput, report.matchCount]);

  async function copyBrief() {
    if (!team || !season) return;
    const text = buildSeasonBrief({
      teamName: team.name,
      seasonName: season.name,
      report
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  function exportCsv() {
    if (!team || !season || report.matchCount === 0) return;
    downloadSeasonExportPack({
      teamName: team.name,
      seasonName: season.name,
      report
    });
    downloadCsv(
      `${slugFilename(team.name)}-${slugFilename(season.name)}-opponents.csv`,
      buildOpponentsCsv(opponents)
    );
    setExported(true);
    window.setTimeout(() => setExported(false), 1800);
  }

  async function saveImage() {
    if (!cardInput || report.matchCount === 0) return;
    try {
      const result = await saveSeasonReportCard(cardInput);
      setImageFlash(result === 'shared' ? 'Shared' : 'Saved image');
      window.setTimeout(() => setImageFlash(null), 1800);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      setImageFlash('Could not save');
      window.setTimeout(() => setImageFlash(null), 1800);
    }
  }

  if (!team || !season) {
    return (
      <div className="reports-workspace">
        <ContextBar label="Reports context" />
        <section className="panel reports-empty">
          <p className="eyebrow">Reports</p>
          <h2>Choose a team and season</h2>
          <p>Season reports roll up completed Live Match events for the active program context.</p>
          <Link className="button button-primary" to="/teams">
            Open program setup
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="reports-workspace" style={{ ['--reports-accent' as string]: accent }}>
      <ContextBar label="Reports context" showManageLink={false} />

      <section className="reports-hero panel">
        <div className="reports-hero-copy">
          <p className="eyebrow">Season report</p>
          <h2>{team.name}</h2>
          <p>
            {season.name} · totals from permanent Match Summary events
            {report.matchCount ? ` · ${report.matchCount} completed` : ''}.
          </p>
          <div className="hero-actions">
            <NavLink className="button button-primary" to="/review">
              Back to Review
            </NavLink>
            <button
              className="button button-quiet"
              type="button"
              onClick={exportCsv}
              disabled={report.matchCount === 0}
            >
              {exported ? 'Exported CSV' : 'Export CSV'}
            </button>
            <button
              className="button button-quiet"
              type="button"
              onClick={saveImage}
              disabled={report.matchCount === 0}
            >
              {imageFlash ?? 'Save image'}
            </button>
            <button className="button button-quiet" type="button" onClick={copyBrief} disabled={report.matchCount === 0}>
              {copied ? 'Copied brief' : 'Copy season brief'}
            </button>
            <NavLink className="button button-quiet" to="/live-match">
              Play a match
            </NavLink>
          </div>
        </div>
        <aside className="reports-record-card" aria-label="Season record">
          <span className="card-kicker">Record</span>
          <strong className="reports-record">{recordLabel}</strong>
          <div className="reports-record-meta">
            <span>
              Sets <b>{report.setsFor}–{report.setsAgainst}</b>
            </span>
            <span>
              Attack <b>{formatPct(report.attackPct)}</b>
            </span>
            <span>
              Ace rate <b>{formatPct(report.servePct)}</b>
            </span>
          </div>
        </aside>
      </section>

      {report.matchCount === 0 ? (
        <section className="panel reports-empty">
          <h3>No completed matches yet</h3>
          <p>
            Finish a Live Match to build season totals, opponent head-to-heads, CSV export, a
            shareable report image, and a copyable brief from permanent events.
          </p>
          <NavLink className="button button-primary" to="/live-match">
            Enter Match Mode
          </NavLink>
        </section>
      ) : (
        <>
          <section className="panel reports-card reports-share-card" aria-label="Season report image">
            <div className="panel-heading compact">
              <div>
                <p className="eyebrow">Share</p>
                <h3>Season report card</h3>
              </div>
              <button className="button button-quiet" type="button" onClick={saveImage}>
                {imageFlash ?? 'Save image'}
              </button>
            </div>
            <p className="reports-muted">
              One visual snapshot for Messages, Photos, or AirDrop. On mobile, Save image opens the
              share sheet when available.
            </p>
            <div className="reports-card-preview">
              <canvas
                ref={cardCanvasRef}
                className="reports-card-canvas"
                width={REPORT_CARD_WIDTH}
                height={REPORT_CARD_HEIGHT}
                aria-label={`${team.name} season report card`}
              />
            </div>
          </section>

          <section className="reports-metrics" aria-label="Season team totals">
            <Metric label="Kills" value={report.totals.kills} />
            <Metric label="Attack err" value={report.totals.attackErrors} />
            <Metric label="Aces" value={report.totals.aces} />
            <Metric label="Serve err" value={report.totals.serveErrors} />
            <Metric label="Digs" value={report.totals.digs} />
            <Metric label="Blocks" value={report.totals.soloBlocks + report.totals.blockTouches} />
            <Metric label="Assists" value={report.totals.assists} />
            <Metric label="Points" value={`${report.totals.pointsHome}–${report.totals.pointsAway}`} />
          </section>

          <section className="reports-grid">
            <article className="panel reports-card">
              <div className="panel-heading compact">
                <div>
                  <p className="eyebrow">Results</p>
                  <h3>Match log</h3>
                </div>
                <NavLink className="text-link" to="/review">
                  Summaries
                </NavLink>
              </div>
              <div className="reports-match-list">
                {report.matches.map((match) => {
                  const outcome = match.winner === 'home' ? 'W' : match.winner === 'away' ? 'L' : '—';
                  return (
                    <NavLink className="reports-match-row" key={match.matchId} to={`/review/match/${match.matchId}`}>
                      <span className={`reports-outcome is-${outcome === 'W' ? 'win' : outcome === 'L' ? 'loss' : 'open'}`}>
                        {outcome}
                      </span>
                      <div>
                        <strong>
                          {match.homeSets}–{match.awaySets} vs {match.opponent}
                        </strong>
                        <small>
                          {match.date ? formatDate(match.date) : 'Date TBD'}
                          {` · ${match.locationType}`}
                          {match.eventCount ? ` · ${match.eventCount} events` : ''}
                          {` · ${match.kills}K / ${match.aces}A / ${match.digs}D`}
                        </small>
                      </div>
                      <em>Summary</em>
                    </NavLink>
                  );
                })}
              </div>
            </article>

            <article className="panel reports-card">
              <div className="panel-heading compact">
                <div>
                  <p className="eyebrow">Leaders</p>
                  <h3>Season touch leaders</h3>
                </div>
              </div>
              <div className="reports-leader-grid">
                <Leader label="Kills" player={report.leaders.kills?.name} value={report.leaders.kills?.kills} />
                <Leader label="Aces" player={report.leaders.aces?.name} value={report.leaders.aces?.aces} />
                <Leader label="Digs" player={report.leaders.digs?.name} value={report.leaders.digs?.digs} />
                <Leader
                  label="Blocks"
                  player={report.leaders.blocks?.name}
                  value={
                    report.leaders.blocks
                      ? report.leaders.blocks.soloBlocks + report.leaders.blocks.blockTouches
                      : undefined
                  }
                />
                <Leader label="Assists" player={report.leaders.assists?.name} value={report.leaders.assists?.assists} />
              </div>
            </article>
          </section>

          <section className="panel reports-card">
            <div className="panel-heading compact">
              <div>
                <p className="eyebrow">Scouting</p>
                <h3>Opponent comparisons</h3>
              </div>
            </div>
            {opponents.length === 0 ? (
              <p className="reports-muted">No opponents in completed matches yet.</p>
            ) : (
              <div className="reports-opponent-list">
                {opponents.map((row) => {
                  const winRate =
                    row.wins + row.losses > 0
                      ? `${Math.round((row.wins / (row.wins + row.losses)) * 100)}%`
                      : '—';
                  return (
                    <div className="reports-opponent-row" key={row.opponent}>
                      <div>
                        <strong>
                          {row.wins}–{row.losses} vs {row.opponent}
                        </strong>
                        <small>
                          {row.matches} match{row.matches === 1 ? '' : 'es'}
                          {` · sets ${row.setsFor}–${row.setsAgainst}`}
                          {` · win ${winRate}`}
                          {` · ${row.kills}K / ${row.aces}A / ${row.digs}D`}
                          {row.lastDate ? ` · last ${formatDate(row.lastDate)}` : ''}
                        </small>
                      </div>
                      <em>
                        {row.unfinished > 0 ? `${row.unfinished} open` : 'H2H'}
                      </em>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="panel reports-card reports-players">
            <div className="panel-heading compact">
              <div>
                <p className="eyebrow">Players</p>
                <h3>Season stat sheet</h3>
              </div>
            </div>
            {report.players.length === 0 ? (
              <p className="reports-muted">Completed matches have no tracked player stats yet.</p>
            ) : (
              <div className="reports-table-wrap">
                <table className="reports-table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Player</th>
                      <th>MP</th>
                      <th>K</th>
                      <th>AE</th>
                      <th>Att%</th>
                      <th>Ace</th>
                      <th>SE</th>
                      <th>Dig</th>
                      <th>Blk</th>
                      <th>Ast</th>
                      <th>Pass</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.players.map((player) => (
                      <tr key={player.playerId}>
                        <td>{player.number}</td>
                        <td>{player.name}</td>
                        <td>{player.matchesPlayed}</td>
                        <td>{player.kills}</td>
                        <td>{player.attackErrors}</td>
                        <td>{formatPct(player.attackPct)}</td>
                        <td>{player.aces}</td>
                        <td>{player.serveErrors}</td>
                        <td>{player.digs}</td>
                        <td>{player.soloBlocks + player.blockTouches}</td>
                        <td>{player.assists}</td>
                        <td>{formatPassAvg(player.passAverage)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="reports-metric panel">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Leader({
  label,
  player,
  value
}: {
  label: string;
  player?: string;
  value?: number;
}) {
  return (
    <div className="reports-leader">
      <span>{label}</span>
      <strong>{player ?? '—'}</strong>
      <small>{value != null ? value : 'No data'}</small>
    </div>
  );
}
