import { useMemo } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  availabilityForEvent,
  buildRosterRows,
  summarizeAvailability
} from '../features/attendance';
import { formatDate, formatTime, todayValue } from '../lib/dateFormat';
import { readLiveMatchSnapshot } from '../lib/liveMatchSnapshot';

export default function TodayPage() {
  const location = useLocation();
  const workspace = useWorkspace();
  const { activeOrganization, activeTeam, activeSeason, rosterMemberships, scheduleEvents, matches } = workspace;
  const today = todayValue();
  const liveSnapshot = useMemo(() => readLiveMatchSnapshot(), [location.key]);
  const liveRecord = matches.find((match) => match.teamId === activeTeam?.id && match.seasonId === activeSeason?.id && match.status === 'live');
  const canResumeLive = Boolean(liveSnapshot || liveRecord);

  const teamEvents = scheduleEvents
    .filter((event) => event.teamId === activeTeam?.id && event.seasonId === activeSeason?.id && event.status !== 'cancelled')
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));

  const todaysEvents = teamEvents.filter((event) => event.date === today);
  const todaysMatch = todaysEvents.find((event) => event.type === 'match');
  const todaysPractice = todaysEvents.find((event) => event.type === 'practice');
  const nextMatch = teamEvents.find((event) => event.type === 'match' && event.date >= today && event.status !== 'completed');
  const nextPractice = teamEvents.find((event) => event.type === 'practice' && event.date >= today && event.status !== 'completed');
  const upcoming = teamEvents.filter((event) => event.date >= today).slice(0, 4);
  const focusEvent = todaysMatch ?? todaysPractice ?? nextMatch ?? nextPractice;

  const roster = rosterMemberships.filter((item) => item.teamId === activeTeam?.id && item.seasonId === activeSeason?.id);
  const rosterRows = useMemo(
    () => buildRosterRows(rosterMemberships, workspace.players, activeTeam?.id ?? '', activeSeason?.id ?? ''),
    [rosterMemberships, workspace.players, activeTeam?.id, activeSeason?.id]
  );
  const focusAvailability = useMemo(() => {
    if (!focusEvent) return null;
    return summarizeAvailability(rosterRows, availabilityForEvent(workspace.eventAvailability, focusEvent.id));
  }, [focusEvent, rosterRows, workspace.eventAvailability]);
  const available = roster.filter((item) => item.status === 'active').length;
  const starters = roster.filter((item) => item.starter);
  const outPlayers = roster.filter((item) => ['injured', 'away', 'inactive'].includes(item.status));
  const missingStarters = starters.length > 0 && starters.length < 6;
  const noLibero = roster.length > 0 && !roster.some((item) => item.libero);

  const alerts: Array<{ id: string; tone: 'warn' | 'info' | 'live'; title: string; detail: string; to: string }> = [];
  if (canResumeLive) {
    alerts.push({
      id: 'resume',
      tone: 'live',
      title: 'Live match in progress',
      detail: liveSnapshot
        ? `Set ${liveSnapshot.set} · ${liveSnapshot.homeScore}–${liveSnapshot.awayScore} vs ${liveSnapshot.opponent}`
        : `Active match vs ${liveRecord?.opponent ?? 'opponent'}`,
      to: '/live-match'
    });
  }
  if (!activeTeam || !activeSeason) {
    alerts.push({ id: 'context', tone: 'warn', title: 'Select team context', detail: 'Set organization, team, and season before coaching.', to: '/team' });
  }
  if (roster.length === 0 && activeTeam) {
    alerts.push({ id: 'roster', tone: 'warn', title: 'Roster is empty', detail: 'Add players and set lineup roles in Team HQ.', to: '/rosters' });
  }
  if (missingStarters) {
    alerts.push({ id: 'starters', tone: 'warn', title: 'Starting six incomplete', detail: `${starters.length} starters marked · need 6 for match setup.`, to: '/rosters' });
  }
  if (noLibero && roster.length > 0) {
    alerts.push({ id: 'libero', tone: 'info', title: 'No libero designated', detail: 'Optional, but recommended before Live Match setup.', to: '/rosters' });
  }
  if (outPlayers.length > 0) {
    alerts.push({ id: 'season-status', tone: 'info', title: `${outPlayers.length} player${outPlayers.length === 1 ? '' : 's'} unavailable`, detail: 'Season status (injured / away) — separate from event RSVP.', to: '/rosters' });
  }
  if (focusEvent && focusAvailability && focusAvailability.total > 0) {
    if (focusAvailability.out >= 3) {
      alerts.push({
        id: 'rsvp-out',
        tone: 'warn',
        title: `${focusAvailability.out} out for ${focusEvent.title}`,
        detail: `${focusAvailability.going} going · ${focusAvailability.maybe} maybe · check the lineup.`,
        to: '/schedule'
      });
    } else if (focusAvailability.responded === 0) {
      alerts.push({
        id: 'rsvp-empty',
        tone: 'info',
        title: `No RSVPs for ${focusEvent.type === 'match' ? 'next match' : 'next practice'}`,
        detail: 'Tap the event in Schedule to mark who’s going.',
        to: '/schedule'
      });
    } else if (focusAvailability.going + focusAvailability.maybe < 6 && focusEvent.type === 'match') {
      alerts.push({
        id: 'rsvp-short',
        tone: 'warn',
        title: 'Short bench for next match',
        detail: `Only ${focusAvailability.going} marked going (${focusAvailability.maybe} maybe).`,
        to: '/schedule'
      });
    }
  }

  const teamLabel = activeTeam ? `${activeTeam.name} · ${activeTeam.level}` : 'No active team';
  const initials = activeTeam?.abbreviation || 'SF';

  let heroEyebrow = 'Today';
  let heroTitle = activeTeam ? 'Ready for the next point.' : 'Build your volleyball program.';
  let heroSummary = activeTeam
    ? `Working inside ${activeOrganization?.name ?? 'your program'} · ${activeSeason?.name ?? 'select a season'}.`
    : 'Create an organization, team, and season so Schedule, Practice, Rotations, and Live Match share one context.';
  let primaryLabel = 'Open Prepare';
  let primaryTo = '/prepare';
  let secondaryLabel = 'Open Team';
  let secondaryTo = '/team';

  if (canResumeLive) {
    heroEyebrow = 'Live in progress';
    heroTitle = `Resume vs ${liveSnapshot?.opponent ?? liveRecord?.opponent ?? 'Opponent'}`;
    heroSummary = liveSnapshot
      ? `Set ${liveSnapshot.set} · sets ${liveSnapshot.homeSets}–${liveSnapshot.awaySets} · score ${liveSnapshot.homeScore}–${liveSnapshot.awayScore} · ${liveSnapshot.eventsCount} timeline events on device.`
      : 'A live MatchRecord is open for this team. Return to the court console.';
    primaryLabel = 'Resume Live Match';
    primaryTo = '/live-match';
    secondaryLabel = 'Open Team HQ';
    secondaryTo = '/rosters';
  } else if (todaysMatch) {
    heroEyebrow = 'Match day';
    heroTitle = todaysMatch.title;
    heroSummary = `${formatTime(todaysMatch.startTime)} · ${todaysMatch.venue || 'Venue TBD'}${todaysMatch.opponent ? ` · vs ${todaysMatch.opponent}` : ''}`;
    primaryLabel = 'Enter Match Mode';
    primaryTo = '/live-match';
    secondaryLabel = todaysPractice ? 'Open practice' : 'Review roster';
    secondaryTo = todaysPractice ? '/practice' : '/rosters';
  } else if (todaysPractice) {
    heroEyebrow = 'Practice today';
    heroTitle = todaysPractice.title;
    heroSummary = `${formatTime(todaysPractice.startTime)} · ${todaysPractice.venue || 'Court TBD'}${todaysPractice.notes ? ` · ${todaysPractice.notes}` : ''}`;
    primaryLabel = 'Open practice plan';
    primaryTo = '/practice';
    secondaryLabel = nextMatch ? 'Prep next match' : 'Rotation Studio';
    secondaryTo = nextMatch ? '/live-match' : '/rotations';
  } else if (nextMatch) {
    heroEyebrow = 'Next match';
    heroTitle = nextMatch.title;
    heroSummary = `${formatDate(nextMatch.date)}${nextMatch.startTime ? ` at ${formatTime(nextMatch.startTime)}` : ''} · ${nextMatch.venue || 'Location not set'}${nextMatch.opponent ? ` · vs ${nextMatch.opponent}` : ''}`;
    primaryLabel = 'Enter Match Mode';
    primaryTo = '/live-match';
    secondaryLabel = nextPractice ? 'Open practice' : 'Open schedule';
    secondaryTo = nextPractice ? '/practice' : '/schedule';
  }

  return (
    <div className="today-hub">
      <section className="today-hero panel" style={activeTeam ? { ['--team-accent' as string]: activeTeam.primaryColor } : undefined}>
        <div className="today-hero-copy">
          <div className="status-line">
            <span className={`live-dot${canResumeLive ? ' is-live' : ''}`} />
            <span>{canResumeLive ? 'Live match saved on device' : `Coach OS · ${activeSeason?.name ?? 'Season not selected'}`}</span>
          </div>
          <p className="eyebrow">{teamLabel}</p>
          <p className="today-kicker">{heroEyebrow}</p>
          <h2>{heroTitle}</h2>
          <p className="hero-summary">{heroSummary}</p>
          <div className="hero-actions">
            <NavLink className="button button-primary" to={primaryTo}>{primaryLabel}</NavLink>
            <NavLink className="button button-quiet" to={secondaryTo}>{secondaryLabel}</NavLink>
          </div>
        </div>
        <aside className="today-scorecard" aria-label="Active team snapshot">
          <span className="card-kicker">Active context</span>
          <div className="today-scorecard-teams">
            <div>
              <span
                className={`team-badge${activeTeam?.logoUrl ? ' has-logo' : ''}`}
                style={
                  activeTeam && !activeTeam.logoUrl
                    ? { background: `linear-gradient(145deg, ${activeTeam.primaryColor}, #6f101c)` }
                    : undefined
                }
              >
                {activeTeam?.logoUrl ? <img src={activeTeam.logoUrl} alt="" /> : initials}
              </span>
              <strong>{activeTeam?.name ?? 'Your team'}</strong>
            </div>
            <span className="versus">›</span>
            <div>
              <span className="team-badge opponent">{available || '—'}</span>
              <strong>{available ? `${available} available` : 'Build roster'}</strong>
            </div>
          </div>
          <div className="match-meta">
            <span>{activeOrganization?.type ?? 'Program'}</span>
            <strong>{activeTeam?.level ?? 'Team'}</strong>
            <span>{roster.length} players</span>
          </div>
        </aside>
      </section>

      <section className="today-rail">
        <article className="panel today-block">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Today / next</p>
              <h3>Session lane</h3>
            </div>
            <NavLink className="text-link" to="/prepare">Prepare</NavLink>
          </div>
          <div className="today-session-list">
            <SessionRow
              label="Match"
              title={todaysMatch?.title ?? nextMatch?.title ?? 'No match scheduled'}
              meta={todaysMatch
                ? `Today · ${formatTime(todaysMatch.startTime)}`
                : nextMatch
                  ? `${formatDate(nextMatch.date)} · ${formatTime(nextMatch.startTime)}`
                  : 'Add a match in Schedule'}
              cta={todaysMatch || nextMatch ? 'Live' : 'Schedule'}
              to={todaysMatch || nextMatch ? '/live-match' : '/schedule'}
              active={Boolean(todaysMatch || nextMatch)}
            />
            <SessionRow
              label="Practice"
              title={todaysPractice?.title ?? nextPractice?.title ?? 'No practice planned'}
              meta={todaysPractice
                ? `Today · ${formatTime(todaysPractice.startTime)}`
                : nextPractice
                  ? `${formatDate(nextPractice.date)} · ${formatTime(nextPractice.startTime)}`
                  : 'Build a practice plan'}
              cta="Open"
              to="/practice"
              active={Boolean(todaysPractice)}
            />
            <SessionRow
              label="Rotations"
              title="Formation sequence"
              meta="Prep stacks before match day"
              cta="Studio"
              to="/rotations"
              active={false}
            />
          </div>
        </article>

        <article className="panel today-block">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Alerts</p>
              <h3>Needs attention</h3>
            </div>
            <span className="sync-pill"><span /> On device</span>
          </div>
          <div className="today-alert-list">
            {alerts.slice(0, 4).map((alert) => (
              <NavLink className={`today-alert tone-${alert.tone}`} key={alert.id} to={alert.to}>
                <strong>{alert.title}</strong>
                <small>{alert.detail}</small>
              </NavLink>
            ))}
            {alerts.length === 0 && (
              <div className="today-alert tone-info is-static">
                <strong>All clear</strong>
                <small>Roster and schedule look ready for the next session.</small>
              </div>
            )}
          </div>
        </article>

        <article className="panel today-block">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Upcoming</p>
              <h3>Schedule pulse</h3>
            </div>
            <NavLink className="text-link" to="/schedule">View all</NavLink>
          </div>
          <div className="practice-list">
            {upcoming.map((event, index) => (
              <div className={`practice-row${index === 0 ? ' is-active' : ''}`} key={event.id}>
                <span>{event.type === 'match' ? 'M' : event.type === 'practice' ? 'P' : '·'}</span>
                <div>
                  <strong>{event.title}</strong>
                  <small>{formatDate(event.date)} · {formatTime(event.startTime)}</small>
                </div>
                {index === 0 && <em>Next</em>}
              </div>
            ))}
            {upcoming.length === 0 && (
              <div className="practice-row is-active">
                <span>＋</span>
                <div>
                  <strong>No events scheduled</strong>
                  <small>Add your first match or practice</small>
                </div>
                <em>Next</em>
              </div>
            )}
          </div>
        </article>
      </section>
    </div>
  );
}

function SessionRow({ label, title, meta, cta, to, active }: { label: string; title: string; meta: string; cta: string; to: string; active: boolean }) {
  return (
    <NavLink className={`today-session${active ? ' is-active' : ''}`} to={to}>
      <span>{label}</span>
      <div>
        <strong>{title}</strong>
        <small>{meta}</small>
      </div>
      <em>{cta}</em>
    </NavLink>
  );
}
