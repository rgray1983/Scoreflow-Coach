import { useMemo } from 'react';
import { Link, NavLink } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import { useWorkspace } from '../context/WorkspaceContext';
import { filterSeasonMatches } from '../features/reports';
import { buildSeasonTrends, formatPct } from '../features/trends';
import { practiceHandoffPath } from '../features/practice';
import { formatDate } from '../lib/dateFormat';

export default function TrendsPage() {
  const workspace = useWorkspace();
  const team = workspace.activeTeam;
  const season = workspace.activeSeason;

  const matches = useMemo(
    () => filterSeasonMatches(workspace.matches, workspace.activeTeamId, workspace.activeSeasonId),
    [workspace.matches, workspace.activeTeamId, workspace.activeSeasonId]
  );

  const trends = useMemo(() => buildSeasonTrends(matches), [matches]);
  const accent = team?.primaryColor ?? '#ef3340';
  const latest = trends.matches[0];

  if (!team || !season) {
    return (
      <div className="trends-workspace">
        <ContextBar label="Trends context" />
        <section className="panel trends-empty">
          <p className="eyebrow">Trends</p>
          <h2>Choose a team and season</h2>
          <p>Match trends read permanent Live Match score and rotation events for the active program.</p>
          <Link className="button button-primary" to="/teams">
            Open program setup
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="trends-workspace" style={{ ['--trends-accent' as string]: accent }}>
      <ContextBar label="Trends context" showManageLink={false} />

      <section className="trends-hero panel">
        <div>
          <p className="eyebrow">Review · Trends</p>
          <h2>{team.name}</h2>
          <p>
            {season.name} · side-out, serving runs, and rotation differentials from permanent match events
            {trends.matchCount ? ` · ${trends.matchCount} completed` : ''}.
          </p>
          <div className="hero-actions">
            <NavLink className="button button-primary" to="/review">
              Back to Review
            </NavLink>
            <NavLink className="button button-quiet" to="/reports">
              Season report
            </NavLink>
            <NavLink className="button button-quiet" to="/rotations">
              Rotation Studio
            </NavLink>
            {latest && (
              <NavLink className="button button-quiet" to={practiceHandoffPath(latest.matchId)}>
                Practice focus
              </NavLink>
            )}
          </div>
        </div>
        <aside className="trends-hero-card" aria-label="Season side-out">
          <span className="card-kicker">Side-out</span>
          <strong>{formatPct(trends.totals.sideOutPct)}</strong>
          <small>
            {trends.totals.sideOuts}/{trends.totals.sideOutChances || 0} conversions
          </small>
          <div className="trends-hero-meta">
            <span>
              Longest run <b>{trends.totals.longestServeRun || '—'}</b>
            </span>
            <span>
              Points <b>
                {trends.totals.homePoints}–{trends.totals.awayPoints}
              </b>
            </span>
          </div>
        </aside>
      </section>

      {trends.matchCount === 0 ? (
        <section className="panel trends-empty">
          <h3>No completed matches yet</h3>
          <p>Finish Live Match with score tracking to unlock side-out rate, serving runs, and rotation trends.</p>
          <NavLink className="button button-primary" to="/live-match">
            Enter Match Mode
          </NavLink>
        </section>
      ) : (
        <>
          <section className="trends-insights" aria-label="Season insights">
            {trends.insights.map((insight) => (
              <article className={`panel trends-insight is-${insight.tone}`} key={insight.id}>
                <p className="eyebrow">{insight.tone === 'good' ? 'Strength' : insight.tone === 'warn' ? 'Focus' : 'Note'}</p>
                <h3>{insight.title}</h3>
                <p>{insight.detail}</p>
              </article>
            ))}
          </section>

          <section className="trends-grid">
            <article className="panel trends-card">
              <div className="panel-heading compact">
                <div>
                  <p className="eyebrow">Rotations</p>
                  <h3>Point differential by rotation</h3>
                </div>
              </div>
              <div className="trends-rotation-list">
                {trends.rotations.map((bucket) => {
                  const diff = bucket.pointsFor - bucket.pointsAgainst;
                  const touches = bucket.pointsFor + bucket.pointsAgainst;
                  const width = touches ? Math.max(8, Math.round((Math.abs(diff) / Math.max(1, trends.totals.homePoints + trends.totals.awayPoints)) * 100)) : 0;
                  return (
                    <div className="trends-rotation-row" key={bucket.rotation}>
                      <span className={`trends-rotation-label${trends.bestRotation === bucket.rotation ? ' is-best' : ''}${trends.weakestRotation === bucket.rotation ? ' is-weak' : ''}`}>
                        R{bucket.rotation}
                      </span>
                      <div className="trends-rotation-bar" aria-hidden="true">
                        <i
                          className={diff >= 0 ? 'is-plus' : 'is-minus'}
                          style={{ width: `${width}%` }}
                        />
                      </div>
                      <strong className={diff > 0 ? 'is-plus' : diff < 0 ? 'is-minus' : ''}>
                        {diff > 0 ? '+' : ''}
                        {diff}
                      </strong>
                      <small>
                        {bucket.pointsFor}–{bucket.pointsAgainst}
                        {bucket.sideOuts ? ` · ${bucket.sideOuts} SO` : ''}
                      </small>
                    </div>
                  );
                })}
              </div>
            </article>

            <article className="panel trends-card">
              <div className="panel-heading compact">
                <div>
                  <p className="eyebrow">Matches</p>
                  <h3>Recent trend lines</h3>
                </div>
              </div>
              <div className="trends-match-list">
                {trends.matches.map((match) => (
                  <NavLink className="trends-match-row" key={match.matchId} to={`/review/match/${match.matchId}`}>
                    <div>
                      <strong>vs {match.opponent}</strong>
                      <small>
                        {match.completedAt ? formatDate(match.completedAt.slice(0, 10)) : 'Date TBD'}
                        {` · SO ${formatPct(match.sideOutPct)}`}
                        {` · run ${match.longestServeRun}`}
                        {match.bestRotation ? ` · best R${match.bestRotation}` : ''}
                        {match.weakestRotation && match.weakestRotation !== match.bestRotation
                          ? ` · weak R${match.weakestRotation}`
                          : ''}
                      </small>
                    </div>
                    <em>
                      {match.homePoints}–{match.awayPoints}
                    </em>
                  </NavLink>
                ))}
              </div>
            </article>
          </section>

          {latest?.serveRuns.length ? (
            <section className="panel trends-card">
              <div className="panel-heading compact">
                <div>
                  <p className="eyebrow">Latest match</p>
                  <h3>Top serving runs vs {latest.opponent}</h3>
                </div>
                <NavLink className="text-link" to={`/review/match/${latest.matchId}`}>
                  Summary
                </NavLink>
              </div>
              <div className="trends-run-list">
                {latest.serveRuns.map((run, index) => (
                  <div className="trends-run-row" key={`${run.setNumber}-${run.startedAtScore}-${index}`}>
                    <strong>{run.points} pts</strong>
                    <span>
                      Set {run.setNumber} · {run.startedAtScore} → {run.endedAtScore}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
    </div>
  );
}
