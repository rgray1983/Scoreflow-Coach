import { useEffect, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import TeamMark from '../components/TeamMark';
import { useWorkspace } from '../context/WorkspaceContext';
import { buildPortalBrief, buildPortalView, hydratePortalSettings } from '../features/portal';
import { formatDate, formatTime } from '../lib/dateFormat';
import type { TeamPortalSettings } from '../types/workspace';

export default function PortalPage() {
  const workspace = useWorkspace();
  const team = workspace.activeTeam;
  const season = workspace.activeSeason;
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const settings = hydratePortalSettings(team?.portalSettings);
  const [introDraft, setIntroDraft] = useState(settings.intro);

  useEffect(() => {
    setIntroDraft(settings.intro);
  }, [team?.id, settings.intro]);

  const view = useMemo(() => {
    if (!team || !season) return null;
    return buildPortalView({
      team,
      seasonId: season.id,
      seasonName: season.name,
      players: workspace.players,
      rosterMemberships: workspace.rosterMemberships,
      scheduleEvents: workspace.scheduleEvents,
      matches: workspace.matches
    });
  }, [team, season, workspace.players, workspace.rosterMemberships, workspace.scheduleEvents, workspace.matches]);

  function patchSettings(patch: Partial<TeamPortalSettings>) {
    if (!team) return;
    workspace.updateTeam(team.id, {
      portalSettings: hydratePortalSettings({ ...settings, ...patch })
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1200);
  }

  async function copyPack() {
    if (!view) return;
    try {
      await navigator.clipboard.writeText(buildPortalBrief(view));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  }

  if (!team || !season || !view) {
    return (
      <div className="portal-workspace">
        <ContextBar label="Portal context" />
        <section className="panel portal-empty">
          <p className="eyebrow">Team portal</p>
          <h2>Choose a team and season</h2>
          <p>Portal preview shows the coach-approved parent/player snapshot for the active program.</p>
          <Link className="button button-primary" to="/teams">
            Open program setup
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div
      className="portal-workspace"
      style={{
        ['--portal-primary' as string]: team.primaryColor,
        ['--portal-secondary' as string]: team.secondaryColor
      }}
    >
      <ContextBar label="Portal context" showManageLink={false} />

      <section className="portal-hero panel">
        <div className="portal-hero-copy">
          <p className="eyebrow">Team portal · Coach preview</p>
          <h2>{team.name}</h2>
          <p>
            Read-only parent/player snapshot for {season.name}. Coach notes, contacts, and tryout ratings stay private.
            Hosted parent login comes later — copy a share pack for now.
          </p>
          <div className="hero-actions">
            <button className="button button-primary" type="button" onClick={copyPack}>
              {copied ? 'Copied pack' : 'Copy portal pack'}
            </button>
            <NavLink className="button button-quiet" to="/rosters">
              Privacy on roster
            </NavLink>
            <NavLink className="button button-quiet" to="/team">
              Team hub
            </NavLink>
            {saved && <em className="portal-saved">Privacy saved</em>}
          </div>
        </div>
        <aside className="portal-brand-card">
          <TeamMark
            abbreviation={team.abbreviation}
            logoUrl={team.logoUrl}
            primaryColor={team.primaryColor}
            secondaryColor={team.secondaryColor}
          />
          <div>
            <strong>{team.name}</strong>
            <small>{season.name}</small>
          </div>
          {view.record && (
            <div className="portal-record">
              <span>Record</span>
              <b>
                {view.record.wins}–{view.record.losses}
              </b>
            </div>
          )}
        </aside>
      </section>

      <section className="portal-privacy panel">
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Share controls</p>
            <h3>What parents can see</h3>
          </div>
        </div>
        <div className="portal-privacy-grid">
          <PrivacyToggle
            label="Season record"
            checked={settings.shareRecord}
            onChange={(checked) => patchSettings({ shareRecord: checked })}
          />
          <PrivacyToggle
            label="Recent results"
            checked={settings.shareResults}
            onChange={(checked) => patchSettings({ shareResults: checked })}
          />
          <PrivacyToggle
            label="Upcoming schedule"
            checked={settings.shareSchedule}
            onChange={(checked) => patchSettings({ shareSchedule: checked })}
          />
          <PrivacyToggle
            label="Player cards / stats"
            checked={settings.shareStats}
            onChange={(checked) => patchSettings({ shareStats: checked })}
          />
        </div>
        <label className="portal-intro-field">
          <span>Portal intro</span>
          <textarea
            rows={2}
            value={introDraft}
            placeholder="Optional note for families (practice times, bus info, etc.)"
            onChange={(event) => setIntroDraft(event.target.value)}
            onBlur={() => {
              if (introDraft.trim() !== settings.intro) patchSettings({ intro: introDraft.trim() });
            }}
          />
        </label>
        {view.hiddenPlayerCount > 0 && (
          <p className="portal-muted">{view.hiddenPlayerCount} player(s) hidden via Roster → Hide from portal.</p>
        )}
      </section>

      <section className="portal-preview panel" aria-label="Parent portal preview">
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Preview</p>
            <h3>Parent / player view</h3>
          </div>
          <span className="sync-pill">
            <span /> Read-only
          </span>
        </div>

        {view.intro && <p className="portal-intro">{view.intro}</p>}

        <div className="portal-preview-grid">
          {view.record && (
            <article className="portal-preview-card">
              <p className="eyebrow">Record</p>
              <strong className="portal-big-record">
                {view.record.wins}–{view.record.losses}
              </strong>
              <small>
                Sets {view.record.setsFor}–{view.record.setsAgainst}
              </small>
            </article>
          )}

          {settings.shareResults && (
            <article className="portal-preview-card portal-span">
              <p className="eyebrow">Results</p>
              <div className="portal-list">
                {view.results.length === 0 && <p className="portal-muted">No completed matches yet.</p>}
                {view.results.map((result) => {
                  const outcome = result.winner === 'home' ? 'W' : result.winner === 'away' ? 'L' : '—';
                  return (
                    <div className="portal-list-row" key={result.matchId}>
                      <span className={`portal-outcome is-${outcome === 'W' ? 'win' : outcome === 'L' ? 'loss' : 'open'}`}>
                        {outcome}
                      </span>
                      <div>
                        <strong>
                          {result.homeSets}–{result.awaySets} vs {result.opponent}
                        </strong>
                        <small>
                          {result.date ? formatDate(result.date) : 'Date TBD'} · {result.locationType}
                        </small>
                      </div>
                    </div>
                  );
                })}
              </div>
            </article>
          )}

          {settings.shareSchedule && (
            <article className="portal-preview-card portal-span">
              <p className="eyebrow">Upcoming</p>
              <div className="portal-list">
                {view.schedule.length === 0 && <p className="portal-muted">No upcoming events on the schedule.</p>}
                {view.schedule.map((event) => (
                  <div className="portal-list-row" key={event.id}>
                    <span className="portal-type">{event.type.slice(0, 1).toUpperCase()}</span>
                    <div>
                      <strong>{event.title}</strong>
                      <small>
                        {event.date ? formatDate(event.date) : 'TBD'}
                        {event.startTime ? ` · ${formatTime(event.startTime)}` : ''}
                        {event.venue ? ` · ${event.venue}` : ''}
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          )}

          {settings.shareStats && (
            <article className="portal-preview-card portal-full">
              <p className="eyebrow">Players</p>
              <div className="portal-player-grid">
                {view.players.length === 0 && <p className="portal-muted">No portal-visible players yet.</p>}
                {view.players.map((player) => (
                  <div className="portal-player-card" key={player.playerId}>
                    <span className="portal-player-number">#{player.number}</span>
                    <div>
                      <strong>{player.name}</strong>
                      <small>
                        {player.position || '—'}
                        {player.captain ? ' · Captain' : ''}
                        {player.libero ? ' · Libero' : ''}
                      </small>
                      <em>
                        {player.kills}K · {player.aces}A · {player.digs}D · {player.blocks}B · Att {player.attackPct}
                      </em>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          )}
        </div>
      </section>
    </div>
  );
}

function PrivacyToggle({
  label,
  checked,
  onChange
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="portal-toggle">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      <span>{label}</span>
    </label>
  );
}
