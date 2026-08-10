import { useEffect, useMemo, useState } from 'react';
import {
  evaluatePlanReadiness,
  seedFromRotationPlan,
  systemShortLabel
} from '../features/live-match';
import type { RotationPlan } from '../features/rotation-studio';
import type { MatchFormat, MatchRecord, MatchSide, ScheduleEvent, ScheduleLocationType } from '../types/workspace';
import { DEFAULT_TEAM_SETTINGS, type TeamMatchDefaults } from '../features/settings';

type SetupPlayer = { id: string; name: string; number: string; position: string; libero: boolean; captain: boolean; starter: boolean; photoUrl: string };
export type MatchSetupValue = {
  scheduleEventId: string;
  opponent: string;
  locationType: ScheduleLocationType;
  format: MatchFormat;
  regularSetTarget: number;
  decidingSetTarget: number;
  winByTwo: boolean;
  initialServe: MatchSide;
  startingPlayerIds: string[];
  liberoPlayerId: string;
  rotation: number;
  rotationPlanId: string;
  rotationPlanName: string;
  rotationSystem: string;
  startingFormationType: string;
  seededPositions?: Record<string, { x: number; y: number }>;
  liberoOnCourt?: boolean;
  liberoReplacedPlayerId?: string;
};

type Props = {
  teamName: string;
  events: ScheduleEvent[];
  players: SetupPlayer[];
  rotationPlans?: RotationPlan[];
  initialPlanId?: string;
  completedMatches?: MatchRecord[];
  defaults?: Partial<TeamMatchDefaults>;
  onCancel: () => void;
  onStart: (value: MatchSetupValue) => void;
  onReopen?: (matchId: string) => void;
};

export default function MatchSetupScreen({
  teamName,
  events,
  players,
  rotationPlans = [],
  initialPlanId = '',
  completedMatches = [],
  defaults,
  onCancel,
  onStart,
  onReopen
}: Props) {
  const matchDefaults = { ...DEFAULT_TEAM_SETTINGS, ...defaults };
  const matchEvents = useMemo(
    () => events.filter((event) => event.type === 'match' && event.status !== 'completed').sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`)),
    [events]
  );
  const [eventId, setEventId] = useState(matchEvents[0]?.id ?? 'quick');
  const selectedEvent = matchEvents.find((event) => event.id === eventId);
  const [quickOpponent, setQuickOpponent] = useState('');
  const [quickLocation, setQuickLocation] = useState<ScheduleLocationType>('home');
  const [format, setFormat] = useState<MatchFormat>(matchDefaults.defaultMatchFormat);
  const [regularTarget, setRegularTarget] = useState(matchDefaults.defaultRegularSetTarget);
  const [decidingTarget, setDecidingTarget] = useState(matchDefaults.defaultDecidingSetTarget);
  const [winByTwo, setWinByTwo] = useState(matchDefaults.defaultWinByTwo);
  const [serve, setServe] = useState<MatchSide>(matchDefaults.defaultInitialServe);
  const defaultLibero = players.find((player) => player.libero)?.id ?? '';
  const [liberoId, setLiberoId] = useState(defaultLibero);
  const defaultStarters = players.filter((player) => player.starter && player.id !== defaultLibero).slice(0, 6).map((player) => player.id);
  const [starters, setStarters] = useState<string[]>(
    defaultStarters.length === 6 ? defaultStarters : players.filter((player) => player.id !== defaultLibero).slice(0, 6).map((player) => player.id)
  );
  const [rotation, setRotation] = useState(1);
  const [planId, setPlanId] = useState(initialPlanId && rotationPlans.some((plan) => plan.id === initialPlanId) ? initialPlanId : '');
  const [seededPositions, setSeededPositions] = useState<Record<string, { x: number; y: number }> | undefined>();
  const [formationType, setFormationType] = useState('');
  const [liberoOnCourt, setLiberoOnCourt] = useState(false);
  const [liberoReplacedPlayerId, setLiberoReplacedPlayerId] = useState('');
  const selectedPlan = rotationPlans.find((plan) => plan.id === planId);
  const planReadiness = selectedPlan ? evaluatePlanReadiness(selectedPlan, rotation) : null;
  const opponent = selectedEvent?.opponent ?? quickOpponent.trim();
  const locationType = selectedEvent?.locationType ?? quickLocation;
  const canStart = Boolean(opponent && starters.length === 6 && (!selectedPlan || planReadiness?.ok));
  const reopenable = completedMatches.slice(0, 5);

  useEffect(() => {
    setFormat(matchDefaults.defaultMatchFormat);
    setRegularTarget(matchDefaults.defaultRegularSetTarget);
    setDecidingTarget(matchDefaults.defaultDecidingSetTarget);
    setWinByTwo(matchDefaults.defaultWinByTwo);
    setServe(matchDefaults.defaultInitialServe);
  }, [
    matchDefaults.defaultMatchFormat,
    matchDefaults.defaultRegularSetTarget,
    matchDefaults.defaultDecidingSetTarget,
    matchDefaults.defaultWinByTwo,
    matchDefaults.defaultInitialServe
  ]);

  useEffect(() => {
    if (!selectedPlan) {
      setSeededPositions(undefined);
      setFormationType('');
      setLiberoOnCourt(false);
      setLiberoReplacedPlayerId('');
      return;
    }
    const seed = seedFromRotationPlan(selectedPlan, { rotation, formationPreference: 'home' });
    if (!seed) return;
    setStarters(seed.startingPlayerIds);
    setLiberoId(seed.liberoPlayerId);
    setSeededPositions(seed.positions);
    setFormationType(seed.startingFormationType);
    setLiberoOnCourt(seed.liberoOnCourt);
    setLiberoReplacedPlayerId(seed.liberoReplacedPlayerId);
  }, [selectedPlan, rotation]);

  function clearPlan() {
    setPlanId('');
    setSeededPositions(undefined);
    setFormationType('');
    setLiberoOnCourt(false);
    setLiberoReplacedPlayerId('');
  }

  function toggleStarter(id: string) {
    if (planId) return;
    if (id === liberoId) return;
    setStarters((current) => (current.includes(id) ? current.filter((item) => item !== id) : current.length < 6 ? [...current, id] : current));
  }

  function changeLibero(id: string) {
    if (planId) return;
    setLiberoId(id);
    if (id) setStarters((current) => current.filter((playerId) => playerId !== id));
  }

  function submit() {
    if (!canStart) return;
    onStart({
      scheduleEventId: selectedEvent?.id ?? '',
      opponent,
      locationType,
      format,
      regularSetTarget: regularTarget,
      decidingSetTarget: decidingTarget,
      winByTwo,
      initialServe: serve,
      startingPlayerIds: starters,
      liberoPlayerId: liberoId,
      rotation,
      rotationPlanId: selectedPlan?.id ?? '',
      rotationPlanName: selectedPlan?.name ?? '',
      rotationSystem: selectedPlan?.system ?? '',
      startingFormationType: formationType,
      seededPositions,
      liberoOnCourt,
      liberoReplacedPlayerId
    });
  }

  return (
    <div className="match-setup-screen">
      <header className="match-setup-header">
        <button className="live-home" onClick={onCancel} type="button" aria-label="Return to Coach Hub">⌂</button>
        <div>
          <p className="eyebrow">ScoreFlow Coach</p>
          <h1>Match setup</h1>
        </div>
        <span className="setup-step">Ready room</span>
      </header>
      <main className="match-setup-layout">
        <section className="match-setup-panel setup-match-card">
          <div className="setup-heading">
            <div>
              <p className="eyebrow">Match</p>
              <h2>Choose today’s match</h2>
            </div>
            <span>{teamName}</span>
          </div>
          <div className="scheduled-match-grid">
            {matchEvents.map((event) => (
              <button className={eventId === event.id ? 'is-selected' : ''} key={event.id} onClick={() => setEventId(event.id)} type="button">
                <small>{formatDate(event.date)} · {formatTime(event.startTime)}</small>
                <strong>{event.opponent || event.title}</strong>
                <span>{event.locationType.toUpperCase()} · {event.venue || 'Venue not set'}</span>
              </button>
            ))}
            <button className={eventId === 'quick' ? 'is-selected' : ''} onClick={() => setEventId('quick')} type="button">
              <small>Unscheduled</small>
              <strong>Quick Match</strong>
              <span>Enter the opponent now</span>
            </button>
          </div>
          {eventId === 'quick' && (
            <div className="quick-match-fields">
              <label>
                <span>Opponent</span>
                <input value={quickOpponent} onChange={(event) => setQuickOpponent(event.target.value)} placeholder="Opponent team name" />
              </label>
              <label>
                <span>Location</span>
                <select value={quickLocation} onChange={(event) => setQuickLocation(event.target.value as ScheduleLocationType)}>
                  <option value="home">Home</option>
                  <option value="away">Away</option>
                  <option value="neutral">Neutral</option>
                </select>
              </label>
            </div>
          )}
          {reopenable.length > 0 && onReopen && (
            <div className="reopen-match-block">
              <p className="eyebrow">Reopen completed</p>
              <div className="reopen-match-list">
                {reopenable.map((item) => (
                  <button key={item.id} type="button" onClick={() => onReopen(item.id)}>
                    <strong>vs {item.opponent || 'Opponent'}</strong>
                    <small>{item.winner ? `Winner: ${item.winner}` : 'Result saved'} · {item.sets.length} sets</small>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="match-setup-panel setup-rules-card">
          <div className="setup-heading">
            <div>
              <p className="eyebrow">Rules</p>
              <h2>Match format</h2>
            </div>
          </div>
          <div className="format-toggle">
            <button className={format === 'best-of-3' ? 'is-selected' : ''} onClick={() => setFormat('best-of-3')} type="button">
              Best of 3<small>First to 2 sets</small>
            </button>
            <button className={format === 'best-of-5' ? 'is-selected' : ''} onClick={() => setFormat('best-of-5')} type="button">
              Best of 5<small>First to 3 sets</small>
            </button>
          </div>
          <div className="rules-grid">
            <label>
              <span>Regular sets</span>
              <select value={regularTarget} onChange={(event) => setRegularTarget(Number(event.target.value))}>
                <option value={25}>25 points</option>
                <option value={21}>21 points</option>
              </select>
            </label>
            <label>
              <span>Deciding set</span>
              <select value={decidingTarget} onChange={(event) => setDecidingTarget(Number(event.target.value))}>
                <option value={15}>15 points</option>
                <option value={25}>25 points</option>
              </select>
            </label>
            <label className="rule-check">
              <input type="checkbox" checked={winByTwo} onChange={(event) => setWinByTwo(event.target.checked)} />
              <span>Win by two</span>
            </label>
          </div>
          <div className="serve-choice">
            <span>First serve</span>
            <button className={serve === 'home' ? 'is-selected' : ''} onClick={() => setServe('home')} type="button">{teamName}</button>
            <button className={serve === 'away' ? 'is-selected' : ''} onClick={() => setServe('away')} type="button">{opponent || 'Opponent'}</button>
          </div>
        </section>

        <section className="match-setup-panel setup-lineup-card">
          <div className="setup-heading">
            <div>
              <p className="eyebrow">Lineup</p>
              <h2>Starting six</h2>
            </div>
            <strong>{starters.length}/6 selected</strong>
          </div>

          <div className="setup-plan-block">
            <label>
              <span>Rotation plan</span>
              <select
                value={planId}
                onChange={(event) => {
                  const next = event.target.value;
                  if (!next) clearPlan();
                  else setPlanId(next);
                }}
              >
                <option value="">Roster starters (no plan)</option>
                {rotationPlans.map((plan) => (
                  <option key={plan.id} value={plan.id}>
                    {plan.name} · {systemShortLabel(plan.system)}
                  </option>
                ))}
              </select>
            </label>
            {selectedPlan && planReadiness && !planReadiness.ok ? (
              <p className="setup-plan-warning">{planReadiness.reasons[0]}</p>
            ) : selectedPlan ? (
              <p className="setup-plan-hint">
                Seeding R{rotation} from {selectedPlan.name} ({systemShortLabel(selectedPlan.system)}
                {formationType ? ` · ${formationType}` : ''}). Lineup locks to the plan — clear the plan to edit manually.
              </p>
            ) : rotationPlans.length === 0 ? (
              <p className="setup-plan-hint">No Rotation Studio plans for this team/season yet.</p>
            ) : null}
          </div>

          <div className="setup-player-grid">
            {players.map((player) => {
              const isLibero = player.id === liberoId;
              const selected = starters.includes(player.id);
              return (
                <button
                  className={`${selected ? 'is-selected' : ''}${isLibero ? ' is-libero-card' : ''}`}
                  key={player.id}
                  onClick={() => toggleStarter(player.id)}
                  type="button"
                  aria-pressed={selected}
                  aria-disabled={isLibero || Boolean(planId)}
                >
                  <span className="setup-player-badges">
                    {player.captain && <em className="setup-badge captain">Captain</em>}
                    {isLibero && <em className="setup-badge libero">Libero</em>}
                  </span>
                  {player.photoUrl ? <img src={player.photoUrl} alt="" /> : <span className="setup-player-number">#{player.number}</span>}
                  <strong>{player.name}</strong>
                  <small>{player.position}</small>
                </button>
              );
            })}
          </div>
          <div className="lineup-footer">
            <label>
              <span>Libero</span>
              <select value={liberoId} onChange={(event) => changeLibero(event.target.value)} disabled={Boolean(planId)}>
                <option value="">No Libero</option>
                {players.map((player) => (
                  <option key={player.id} value={player.id}>#{player.number} {player.name}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Initial rotation</span>
              <select value={rotation} onChange={(event) => setRotation(Number(event.target.value))}>
                {[1, 2, 3, 4, 5, 6].map((value) => (
                  <option key={value} value={value}>Rotation {value}</option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <footer className="match-setup-actions">
          <div>
            <strong>{opponent ? `${teamName} vs. ${opponent}` : 'Choose or enter an opponent'}</strong>
            <small>
              {format === 'best-of-5' ? 'First to 3 sets' : 'First to 2 sets'} · {regularTarget} points · deciding set to {decidingTarget}
              {selectedPlan ? ` · ${selectedPlan.name}` : ''}
            </small>
          </div>
          <button className="button button-quiet" onClick={onCancel} type="button">Cancel</button>
          <button className="button button-primary" disabled={!canStart} onClick={submit} type="button">Start Match</button>
        </footer>
      </main>
    </div>
  );
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`));
}

function formatTime(value: string) {
  if (!value) return 'TBD';
  const [hours, minutes] = value.split(':').map(Number);
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(2000, 0, 1, hours, minutes));
}
