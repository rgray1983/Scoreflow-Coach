import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import MatchSetupScreen, { type MatchSetupValue } from '../components/MatchSetupScreen';
import PlayerActionWheel, { type StatAction } from '../components/PlayerActionWheel';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  applyServeAwarePoint,
  clearLocalLiveState,
  cloneLiveState,
  currentSetTarget,
  DEFAULT_COURT_POINTS,
  evaluateMatchWinner,
  evaluateSetWinner,
  isDecidingSet,
  matchRecordPatch,
  nextSetFirstServe,
  readLocalLiveState,
  rotateHomeCourt,
  setsToWin,
  snapLiveToFormation,
  stateFromMatchRecord,
  systemShortLabel,
  writeLocalLiveState,
  type CourtPlayer,
  type LiveEvent,
  type LiveMatchState
} from '../features/live-match';
import { plansForContext, readRotationStore, type RotationPlan } from '../features/rotation-studio';
import type { MatchSide, Player, RosterMembership } from '../types/workspace';

const STAT_ACTIONS: StatAction[] = [
  'Kill', 'Attack error', 'Ace', 'Serve error', 'Dig', 'Block touch',
  'Solo block', 'Assist', 'Pass 0', 'Pass 1', 'Pass 2', 'Pass 3'
];

type LiberoMode = 'off' | 'replace-in' | 'replace-out';

export default function LiveMatchPage() {
  const workspace = useWorkspace();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const reopenId = searchParams.get('reopen') ?? '';
  const planQueryId = searchParams.get('plan') ?? '';

  const roster = useMemo(() => workspace.rosterMemberships
    .filter((membership) => membership.teamId === workspace.activeTeamId && membership.seasonId === workspace.activeSeasonId)
    .map((membership) => ({ membership, player: workspace.players.find((player) => player.id === membership.playerId) }))
    .filter((row): row is { membership: RosterMembership; player: Player } => row.player !== undefined)
    .filter((row) => !row.player.archived), [workspace.activeTeamId, workspace.activeSeasonId, workspace.rosterMemberships, workspace.players]);

  const players = useMemo<CourtPlayer[]>(() => roster.map(({ membership, player }) => ({
    id: player.id,
    name: `${player.preferredName || player.firstName} ${player.lastName}`,
    number: membership.jerseyNumber || '—',
    position: membership.position || player.primaryPosition || '—',
    libero: membership.libero,
    captain: membership.captain,
    starter: membership.starter,
    photoUrl: player.photoUrl || undefined
  })), [roster]);

  const rotationPlans = useMemo<RotationPlan[]>(() => {
    const store = readRotationStore();
    return plansForContext(store, workspace.activeTeamId, workspace.activeSeasonId);
  }, [workspace.activeTeamId, workspace.activeSeasonId]);

  const scheduledEvents = workspace.scheduleEvents.filter(    (event) => event.teamId === workspace.activeTeamId && event.seasonId === workspace.activeSeasonId
  );
  const teamMatches = workspace.matches.filter(
    (match) => match.teamId === workspace.activeTeamId && match.seasonId === workspace.activeSeasonId
  );
  const liveRecord = teamMatches.find((match) => match.status === 'live');
  const reopenRecord = teamMatches.find((match) => match.id === reopenId);

  const [setupVisible, setSetupVisible] = useState(() => {
    if (reopenRecord) return false;
    if (liveRecord) return false;
    const local = readLocalLiveState();
    return !(local?.started && !local.completed);
  });
  const [match, setMatch] = useState<LiveMatchState>(() => initialMatchState(players, liveRecord, reopenRecord, scheduledEvents[0]?.opponent || 'Opponent'));
  const [undoStack, setUndoStack] = useState<LiveMatchState[]>([]);
  const [showTimeline, setShowTimeline] = useState(false);
  const [showExit, setShowExit] = useState(false);
  const [wheelPlayerId, setWheelPlayerId] = useState('');
  const [draggingId, setDraggingId] = useState('');
  const [benchDraggingId, setBenchDraggingId] = useState('');
  const [benchDropTargetId, setBenchDropTargetId] = useState('');
  const [subOut, setSubOut] = useState('');
  const [liberoMode, setLiberoMode] = useState<LiberoMode>('off');
  const [flash, setFlash] = useState('');
  const dragMoved = useRef(false);
  const dragOrigin = useRef<{ x: number; y: number } | null>(null);
  const persistTimer = useRef<number | null>(null);
  const updateMatchRef = useRef(workspace.updateMatch);
  const didReopenRef = useRef(false);
  updateMatchRef.current = workspace.updateMatch;

  useEffect(() => {
    document.body.classList.add('live-match-active');
    return () => document.body.classList.remove('live-match-active');
  }, []);

  useEffect(() => {
    if (!match.started) return;
    writeLocalLiveState(match);
    if (persistTimer.current) window.clearTimeout(persistTimer.current);
    persistTimer.current = window.setTimeout(() => {
      if (!match.matchId) return;
      updateMatchRef.current(match.matchId, matchRecordPatch(match));
    }, 250);
    return () => {
      if (persistTimer.current) window.clearTimeout(persistTimer.current);
    };
  }, [match]);

  useEffect(() => {
    if (!reopenId || !reopenRecord || didReopenRef.current) return;
    const restored = restoreFromRecord(reopenRecord, players);
    if (!restored) return;
    didReopenRef.current = true;
    setMatch(restored);
    setUndoStack([]);
    setSetupVisible(false);
    updateMatchRef.current(reopenRecord.id, { status: 'live', completedAt: '', winner: '' });
    setSearchParams({}, { replace: true });
    setFlash('Match reopened for correction');
    window.setTimeout(() => setFlash(''), 1000);
  }, [reopenId, reopenRecord, players, setSearchParams]);

  const court = match.courtIds.map((id) => players.find((player) => player.id === id)).filter((player): player is CourtPlayer => player !== undefined);
  const bench = match.benchIds.map((id) => players.find((player) => player.id === id)).filter((player): player is CourtPlayer => player !== undefined);
  const wheelPlayer = players.find((player) => player.id === wheelPlayerId);
  const style = {
    '--live-primary': workspace.activeTeam?.primaryColor ?? '#ef3340',
    '--live-secondary': workspace.activeTeam?.secondaryColor ?? '#f4c95d'
  } as CSSProperties;
  const target = currentSetTarget(match);
  const deciding = isDecidingSet(match);

  function showFlash(message: string, ms = 1000) {
    setFlash(message);
    window.setTimeout(() => setFlash(''), ms);
  }

  function makeEvent(
    state: LiveMatchState,
    kind: LiveEvent['kind'],
    label: string,
    extras: Partial<LiveEvent> = {}
  ): LiveEvent {
    const now = new Date();
    return {
      id: `event-${now.getTime()}-${Math.random().toString(36).slice(2, 7)}`,
      kind,
      label,
      at: now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }),
      atIso: now.toISOString(),
      setNumber: state.set,
      homeScore: state.homeScore,
      awayScore: state.awayScore,
      ...extras
    };
  }

  function commit(mutator: (current: LiveMatchState) => LiveMatchState) {
    setMatch((current) => {
      const next = mutator(current);
      if (next === current) return current;
      setUndoStack((stack) => [...stack.slice(-39), cloneLiveState(current)]);
      return next;
    });
  }

  function undo() {
    setUndoStack((stack) => {
      if (stack.length === 0) {
        showFlash('Nothing to undo');
        return stack;
      }
      const previous = stack[stack.length - 1];
      setMatch(previous);
      showFlash('Undone');
      return stack.slice(0, -1);
    });
  }

  function startConfiguredMatch(config: MatchSetupValue) {
    const recordId = workspace.addMatch({
      scheduleEventId: config.scheduleEventId,
      teamId: workspace.activeTeamId,
      seasonId: workspace.activeSeasonId,
      opponent: config.opponent,
      locationType: config.locationType,
      format: config.format,
      regularSetTarget: config.regularSetTarget,
      decidingSetTarget: config.decidingSetTarget,
      winByTwo: config.winByTwo,
      initialServe: config.initialServe,
      startingPlayerIds: config.startingPlayerIds,
      liberoPlayerId: config.liberoPlayerId,
      rotationPlanId: config.rotationPlanId || undefined,
      rotationPlanName: config.rotationPlanName || undefined,
      rotationSystem: config.rotationSystem || undefined
    });
    workspace.updateMatch(recordId, { status: 'live', startedAt: new Date().toISOString() });
    clearLocalLiveState();
    const next = buildConfigured(players, config, recordId);
    setMatch(next);
    setUndoStack([]);
    setWheelPlayerId('');
    setLiberoMode('off');
    setSetupVisible(false);
    if (planQueryId) {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete('plan');
      setSearchParams(nextParams, { replace: true });
    }
  }

  function reopenMatch(matchId: string) {
    const record = teamMatches.find((item) => item.id === matchId);
    if (!record) return;
    const restored = restoreFromRecord(record, players);
    if (!restored) return;
    workspace.updateMatch(record.id, { status: 'live', completedAt: '' });
    setMatch({ ...restored, completed: false, phase: restored.phase === 'match-complete' ? 'playing' : restored.phase, winner: '' });
    setUndoStack([]);
    setSetupVisible(false);
    showFlash('Match reopened');
  }

  function score(side: MatchSide, delta: number) {
    if (match.phase !== 'playing' || match.completed) return;
    commit((current) => {
      if (current.phase !== 'playing' || current.completed) return current;
      const key = side === 'home' ? 'homeScore' : 'awayScore';
      const nextScore = Math.max(0, current[key] + delta);
      let next: LiveMatchState = { ...current, [key]: nextScore };
      let rotationNote = '';

      if (delta > 0) {
        const beforeServing = current.serving;
        next = applyServeAwarePoint(next, side);
        if (side === 'home' && beforeServing === 'away') {
          rotationNote = ` · side-out → R${next.rotation}`;
        }
      }

      const label = `${side === 'home' ? workspace.activeTeam?.name || 'Home' : current.opponent} ${delta > 0 ? '+1' : '−1'}${rotationNote}`;
      next = {
        ...next,
        events: [makeEvent(next, 'score', label, { side }), ...next.events].slice(0, 250)
      };

      if (delta > 0) {
        const winner = evaluateSetWinner(next.homeScore, next.awayScore, currentSetTarget(next), next.winByTwo);
        if (winner) {
          next = {
            ...next,
            phase: 'set-complete',
            pendingSetWinner: winner,
            events: [
              makeEvent(next, 'set', `Set ${next.set} complete · ${winner === 'home' ? workspace.activeTeam?.name || 'Home' : next.opponent} wins ${next.homeScore}–${next.awayScore}`, { side: winner }),
              ...next.events
            ].slice(0, 250)
          };
        }
      }
      return next;
    });
  }

  function recordStat(action: StatAction) {
    if (!wheelPlayer || match.phase !== 'playing') return;
    commit((current) => ({
      ...current,
      events: [
        makeEvent(current, 'stat', `#${wheelPlayer.number} ${wheelPlayer.name} · ${action}`, { playerId: wheelPlayer.id }),
        ...current.events
      ].slice(0, 250)
    }));
    showFlash(`${wheelPlayer.name}: ${action}`);
    setWheelPlayerId('');
  }

  function rotateManual() {
    if (match.phase !== 'playing') return;
    commit((current) => {
      const next = rotateHomeCourt(current);
      return {
        ...next,
        events: [makeEvent(next, 'rotation', `Manual rotate → R${next.rotation}`), ...next.events].slice(0, 250)
      };
    });
  }

  function toggleServe() {
    if (match.phase !== 'playing') return;
    commit((current) => {
      const serving: MatchSide = current.serving === 'home' ? 'away' : 'home';
      return {
        ...current,
        serving,
        events: [makeEvent({ ...current, serving }, 'system', `Serve set to ${serving === 'home' ? 'Home' : 'Away'}`), ...current.events].slice(0, 250)
      };
    });
  }

  function performSubstitution(outId: string, inId: string) {
    if (!outId || !inId || outId === inId || match.phase !== 'playing') return;
    const outgoing = players.find((player) => player.id === outId);
    const incoming = players.find((player) => player.id === inId);
    if (!outgoing || !incoming) return;
    // Libero replacements use the dedicated workflow.
    if (incoming.id === match.liberoPlayerId || outgoing.id === match.liberoPlayerId) {
      showFlash('Use Libero replace for libero changes');
      return;
    }
    commit((current) => {
      const slot = current.courtIds.indexOf(outId);
      if (slot < 0 || !current.benchIds.includes(inId)) return current;
      const positions = { ...current.positions, [inId]: current.positions[outId] ?? DEFAULT_COURT_POINTS[slot] };
      delete positions[outId];
      let next: LiveMatchState = {
        ...current,
        courtIds: current.courtIds.map((id) => (id === outId ? inId : id)),
        benchIds: [...current.benchIds.filter((id) => id !== inId), outId],
        positions,
        selectedPlayerId: inId
      };
      if (current.liberoReplacedPlayerId === outId) {
        next = { ...next, liberoReplacedPlayerId: inId };
      }
      return {
        ...next,
        events: [
          makeEvent(next, 'sub', `#${incoming.number} ${incoming.name} IN · #${outgoing.number} ${outgoing.name} OUT`, { playerId: incoming.id }),
          ...next.events
        ].slice(0, 250)
      };
    });
    showFlash(`${incoming.name} in · ${outgoing.name} out`, 1100);
    setSubOut('');
    setLiberoMode('off');
  }

  function beginLiberoFlow() {
    if (!match.liberoPlayerId) {
      showFlash('No libero selected in setup');
      return;
    }
    if (match.phase !== 'playing') return;
    if (match.liberoOnCourt) {
      setLiberoMode('replace-out');
      showFlash('Tap the libero on court to restore, or pick a new back-row player');
    } else {
      setLiberoMode('replace-in');
      showFlash('Tap the court player the libero will replace');
    }
  }

  function handleCourtTapForLibero(playerId: string) {
    if (liberoMode === 'off' || !match.liberoPlayerId) return;
    const liberoId = match.liberoPlayerId;

    if (liberoMode === 'replace-in') {
      if (playerId === liberoId) return;
      const outgoing = players.find((player) => player.id === playerId);
      const libero = players.find((player) => player.id === liberoId);
      if (!outgoing || !libero) return;
      commit((current) => {
        if (!current.courtIds.includes(playerId) || !current.benchIds.includes(liberoId)) return current;
        const slot = current.courtIds.indexOf(playerId);
        const positions = { ...current.positions, [liberoId]: current.positions[playerId] ?? DEFAULT_COURT_POINTS[slot] };
        delete positions[playerId];
        const next: LiveMatchState = {
          ...current,
          courtIds: current.courtIds.map((id) => (id === playerId ? liberoId : id)),
          benchIds: [...current.benchIds.filter((id) => id !== liberoId), playerId],
          positions,
          liberoOnCourt: true,
          liberoReplacedPlayerId: playerId,
          selectedPlayerId: liberoId
        };
        return {
          ...next,
          events: [
            makeEvent(next, 'libero', `Libero #${libero.number} ${libero.name} replaces #${outgoing.number} ${outgoing.name}`, { playerId: liberoId }),
            ...next.events
          ].slice(0, 250)
        };
      });
      showFlash('Libero in');
      setLiberoMode('off');
      return;
    }

    if (liberoMode === 'replace-out') {
      if (playerId === liberoId) {
        // Restore original replaced player.
        const restoreId = match.liberoReplacedPlayerId;
        if (!restoreId) {
          showFlash('No replaced player stored — pick who returns');
          return;
        }
        performLiberoOut(restoreId);
        return;
      }
      // Coach chose a different player to come in for the libero.
      if (match.benchIds.includes(playerId) || match.courtIds.includes(playerId)) {
        performLiberoOut(playerId);
      }
    }
  }

  function performLiberoOut(incomingId: string) {
    const liberoId = match.liberoPlayerId;
    const incoming = players.find((player) => player.id === incomingId);
    const libero = players.find((player) => player.id === liberoId);
    if (!incoming || !libero) return;
    commit((current) => {
      if (!current.courtIds.includes(liberoId)) return current;
      const slot = current.courtIds.indexOf(liberoId);
      const onBench = current.benchIds.includes(incomingId);
      const positions = { ...current.positions, [incomingId]: current.positions[liberoId] ?? DEFAULT_COURT_POINTS[slot] };
      delete positions[liberoId];
      const next: LiveMatchState = {
        ...current,
        courtIds: current.courtIds.map((id) => (id === liberoId ? incomingId : id)),
        benchIds: onBench
          ? [...current.benchIds.filter((id) => id !== incomingId), liberoId]
          : [...current.benchIds.filter((id) => id !== incomingId), liberoId],
        positions,
        liberoOnCourt: false,
        liberoReplacedPlayerId: '',
        selectedPlayerId: incomingId
      };
      return {
        ...next,
        events: [
          makeEvent(next, 'libero', `Libero #${libero.number} out · #${incoming.number} ${incoming.name} returns`, { playerId: incomingId }),
          ...next.events
        ].slice(0, 250)
      };
    });
    showFlash('Libero out');
    setLiberoMode('off');
  }

  function confirmSetComplete() {
    commit((current) => {
      if (current.phase !== 'set-complete' || !current.pendingSetWinner) return current;
      const completedAt = new Date().toISOString();
      const setRecord = {
        number: current.set,
        homeScore: current.homeScore,
        awayScore: current.awayScore,
        winner: current.pendingSetWinner,
        completedAt
      };
      const homeSets = current.homeSets + (current.pendingSetWinner === 'home' ? 1 : 0);
      const awaySets = current.awaySets + (current.pendingSetWinner === 'away' ? 1 : 0);
      const sets = [...current.sets, setRecord];
      const matchWinner = evaluateMatchWinner(homeSets, awaySets, current.format);

      if (matchWinner) {
        const next: LiveMatchState = {
          ...current,
          homeSets,
          awaySets,
          sets,
          winner: matchWinner,
          completed: true,
          phase: 'match-complete',
          pendingSetWinner: '',
          events: [
            makeEvent(
              { ...current, homeSets, awaySets },
              'match',
              `Match complete · ${matchWinner === 'home' ? workspace.activeTeam?.name || 'Home' : current.opponent} wins ${homeSets}–${awaySets}`,
              { side: matchWinner }
            ),
            ...current.events
          ].slice(0, 250)
        };
        return next;
      }

      const nextSet = current.set + 1;
      const serving = nextSetFirstServe(current.initialServe, current.set);
      const next: LiveMatchState = {
        ...current,
        homeSets,
        awaySets,
        sets,
        set: nextSet,
        homeScore: 0,
        awayScore: 0,
        serving,
        homeTimeouts: 0,
        awayTimeouts: 0,
        phase: 'playing',
        pendingSetWinner: '',
        events: [
          makeEvent(
            { ...current, set: nextSet, homeScore: 0, awayScore: 0, homeSets, awaySets, serving },
            'system',
            `Set ${nextSet} ready · ${serving === 'home' ? 'Home' : 'Away'} serves${isDecidingSet({ ...current, homeSets, awaySets }) ? ' · deciding set' : ''}`
          ),
          ...current.events
        ].slice(0, 250)
      };
      return next;
    });
    setLiberoMode('off');
  }

  function finishMatchToWorkspace() {
    if (!match.matchId) {
      navigate('/review');
      return;
    }
    const completedAt = new Date().toISOString();
    const finalized: LiveMatchState = { ...match, completed: true, phase: 'match-complete' };
    workspace.updateMatch(match.matchId, {
      ...matchRecordPatch(finalized),
      status: 'completed',
      completedAt,
      winner: match.winner
    });
    const scheduled = scheduledEvents.find((event) => event.id === match.scheduleEventId);
    if (scheduled) {
      workspace.updateScheduleEvent(scheduled.id, {
        teamId: scheduled.teamId,
        seasonId: scheduled.seasonId,
        type: scheduled.type,
        title: scheduled.title,
        date: scheduled.date,
        startTime: scheduled.startTime,
        arrivalTime: scheduled.arrivalTime,
        endTime: scheduled.endTime,
        opponent: scheduled.opponent,
        locationType: scheduled.locationType,
        venue: scheduled.venue,
        address: scheduled.address,
        court: scheduled.court,
        travelNotes: scheduled.travelNotes,
        notes: scheduled.notes,
        status: 'completed'
      });
    }
    clearLocalLiveState();
    navigate(`/review/match/${match.matchId}`);
  }

  function movePlayer(event: ReactPointerEvent<HTMLDivElement>) {
    if (!draggingId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = Math.max(7, Math.min(46, ((event.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(13, Math.min(87, ((event.clientY - rect.top) / rect.height) * 100));
    if (dragOrigin.current && Math.hypot(event.clientX - dragOrigin.current.x, event.clientY - dragOrigin.current.y) > 6) {
      dragMoved.current = true;
    }
    setMatch((current) => ({ ...current, positions: { ...current.positions, [draggingId]: { x, y } } }));
  }

  function finishDrag() {
    if (!draggingId) return;
    const playerId = draggingId;
    setDraggingId('');
    dragOrigin.current = null;
    if (!dragMoved.current) {
      if (liberoMode !== 'off') {
        handleCourtTapForLibero(playerId);
      } else {
        setWheelPlayerId(playerId);
      }
    }
  }

  function updateBenchDropTarget(clientX: number, clientY: number) {
    const target = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('[data-court-player-id]');
    setBenchDropTargetId(target?.dataset.courtPlayerId ?? '');
  }

  function beginBenchDrag(event: ReactPointerEvent<HTMLButtonElement>, playerId: string) {
    if (liberoMode !== 'off') {
      if (liberoMode === 'replace-out' && playerId !== match.liberoPlayerId) {
        performLiberoOut(playerId);
      }
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    setBenchDraggingId(playerId);
    setBenchDropTargetId('');
    setWheelPlayerId('');
  }

  function moveBenchDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!benchDraggingId) return;
    updateBenchDropTarget(event.clientX, event.clientY);
  }

  function finishBenchDrag(event: ReactPointerEvent<HTMLButtonElement>) {
    if (!benchDraggingId) return;
    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>('[data-court-player-id]');
    const outId = target?.dataset.courtPlayerId ?? benchDropTargetId;
    const inId = benchDraggingId;
    setBenchDraggingId('');
    setBenchDropTargetId('');
    if (outId) performSubstitution(outId, inId);
  }

  function snapFormation(kind: 'receive' | 'home' = 'receive') {
    const plan = rotationPlans.find((item) => item.id === match.rotationPlanId);
    if (!plan) {
      showFlash('No rotation plan on this match');
      return;
    }
    const snapped = snapLiveToFormation(match, plan, kind);
    if (!snapped) {
      showFlash('Could not snap to formation');
      return;
    }
    commit((current) => {
      const next = snapLiveToFormation(current, plan, kind) ?? current;
      if (next === current) return current;
      return {
        ...next,
        events: [
          makeEvent(next, 'rotation', `Snap to ${kind} · R${next.rotation}`),
          ...next.events
        ].slice(0, 250)
      };
    });
    showFlash(kind === 'home' ? 'Snapped to home' : 'Snapped to receive');
  }

  function saveExit() {
    if (match.matchId) workspace.updateMatch(match.matchId, matchRecordPatch(match));
    navigate('/');
  }

  function newMatch() {
    clearLocalLiveState();
    setWheelPlayerId('');
    setShowExit(false);
    setLiberoMode('off');
    setUndoStack([]);
    setSetupVisible(true);
  }

  if (setupVisible) {
    return (
      <div style={style}>
        <MatchSetupScreen
          teamName={workspace.activeTeam?.name ?? 'Home team'}
          events={scheduledEvents}
          players={players.map((player) => ({ ...player, photoUrl: player.photoUrl ?? '' }))}
          rotationPlans={rotationPlans}
          initialPlanId={planQueryId}
          completedMatches={teamMatches.filter((item) => item.status === 'completed')}
          defaults={
            workspace.activeTeam
              ? {
                  defaultMatchFormat: workspace.activeTeam.defaultMatchFormat,
                  defaultRegularSetTarget: workspace.activeTeam.defaultRegularSetTarget,
                  defaultDecidingSetTarget: workspace.activeTeam.defaultDecidingSetTarget,
                  defaultWinByTwo: workspace.activeTeam.defaultWinByTwo,
                  defaultInitialServe: workspace.activeTeam.defaultInitialServe
                }
              : undefined
          }
          onCancel={() => navigate('/')}
          onStart={startConfiguredMatch}
          onReopen={reopenMatch}
        />
      </div>
    );
  }

  return (
    <div className={`live-match-mode${benchDraggingId ? ' is-sub-dragging' : ''}${liberoMode !== 'off' ? ' is-libero-mode' : ''}`} style={style}>
      <header className="live-scorebar is-simplified">
        <button className="live-home" onClick={() => setShowExit(true)} type="button" aria-label="Leave match">⌂</button>
        <div className="live-match-cluster">
          <div className="live-team-score home">
            <div className="score-controls">
              <button onClick={() => score('home', -1)} type="button" disabled={match.phase !== 'playing'}>−</button>
              <strong>{match.homeScore}</strong>
              <button onClick={() => score('home', 1)} type="button" disabled={match.phase !== 'playing'}>+1</button>
            </div>
          </div>
          <div className="live-match-center">
            <small>
              SET {match.set}{deciding ? ' · DEC' : ''} · R{match.rotation} · TO {target}
              {match.rotationPlanName
                ? ` · ${match.rotationPlanName}${match.rotationSystem ? ` ${systemShortLabel(match.rotationSystem)}` : ''}`
                : ''}
            </small>
            <b>{match.homeSets} — {match.awaySets}</b>
            <button className={`serve-pill ${match.serving}`} onClick={toggleServe} type="button" disabled={match.phase !== 'playing'}>
              {match.serving === 'home' ? 'HOME' : 'AWAY'} SERVE
            </button>
          </div>
          <div className="live-team-score away">
            <div className="score-controls">
              <button onClick={() => score('away', -1)} type="button" disabled={match.phase !== 'playing'}>−</button>
              <strong>{match.awayScore}</strong>
              <button onClick={() => score('away', 1)} type="button" disabled={match.phase !== 'playing'}>+1</button>
            </div>
          </div>
        </div>
      </header>

      <main className="live-stage">
        <section className="live-court-wrap">
          <div className="live-court" onPointerMove={movePlayer} onPointerUp={finishDrag} onPointerCancel={finishDrag}>
            <div className="home-court-label"><span>{workspace.activeTeam?.name ?? 'Home team'}</span></div>
            <div className="opponent-zone"><span>{match.opponent}</span></div>
            <div className="court-net"><span>NET</span></div>
            {court.slice(0, 6).map((player, index) => {
              const point = match.positions[player.id] ?? DEFAULT_COURT_POINTS[index];
              return (
                <button
                  className={`court-player${match.selectedPlayerId === player.id ? ' is-selected' : ''}${player.id === match.liberoPlayerId ? ' is-libero' : ''}${player.photoUrl ? ' has-photo' : ''}${benchDropTargetId === player.id ? ' is-sub-target' : ''}`}
                  data-court-player-id={player.id}
                  style={{ left: `${point.x}%`, top: `${point.y}%` }}
                  key={player.id}
                  onPointerDown={(event) => {
                    if (benchDraggingId) return;
                    if (liberoMode !== 'off') {
                      event.preventDefault();
                      handleCourtTapForLibero(player.id);
                      return;
                    }
                    event.currentTarget.setPointerCapture(event.pointerId);
                    dragMoved.current = false;
                    dragOrigin.current = { x: event.clientX, y: event.clientY };
                    setDraggingId(player.id);
                    setMatch((current) => ({ ...current, selectedPlayerId: player.id }));
                  }}
                  type="button"
                >
                  {player.photoUrl && <img src={player.photoUrl} alt="" />}
                  <span className="court-player-copy">
                    <b>#{player.number}</b>
                    <strong>{player.name.split(' ')[0]}</strong>
                    <small>{player.position}</small>
                  </span>
                </button>
              );
            })}
            {wheelPlayer && match.positions[wheelPlayer.id] && liberoMode === 'off' && (
              <PlayerActionWheel
                player={wheelPlayer}
                actions={STAT_ACTIONS}
                position={match.positions[wheelPlayer.id]}
                onSelect={recordStat}
                onClose={() => setWheelPlayerId('')}
              />
            )}
          </div>
          <div className="live-bench">
            <span>Bench</span>
            {bench.map((player) => (
              <button
                className={`${player.photoUrl ? 'has-photo ' : ''}${benchDraggingId === player.id ? 'is-dragging' : ''}${player.id === match.liberoPlayerId ? 'is-libero-bench' : ''}`}
                key={player.id}
                onClick={() => setMatch((current) => ({ ...current, selectedPlayerId: player.id }))}
                onPointerDown={(event) => beginBenchDrag(event, player.id)}
                onPointerMove={moveBenchDrag}
                onPointerUp={finishBenchDrag}
                onPointerCancel={() => { setBenchDraggingId(''); setBenchDropTargetId(''); }}
                type="button"
              >
                {player.photoUrl && <img src={player.photoUrl} alt="" />}
                <span>
                  <b>#{player.number}</b>
                  <small>{player.name.split(' ')[0]}</small>
                </span>
              </button>
            ))}
            {benchDraggingId && <em className="sub-drag-hint">Drop on the player coming out</em>}
            {liberoMode !== 'off' && (
              <em className="sub-drag-hint libero-hint">
                {liberoMode === 'replace-in' ? 'Libero in — tap court player' : 'Libero out — tap libero or bench return'}
                <button type="button" onClick={() => setLiberoMode('off')}>Cancel</button>
              </em>
            )}
          </div>
        </section>

        <footer className="live-command-bar is-phase2">
          <button onClick={rotateManual} type="button" disabled={match.phase !== 'playing'}>↻ Rotate</button>
          <button
            onClick={() => snapFormation('receive')}
            type="button"
            disabled={match.phase !== 'playing' || !match.rotationPlanId}
            title={match.rotationPlanId ? 'Snap court positions to receive formation' : 'Start from a Rotation Studio plan to enable'}
          >
            Snap recv
          </button>
          <button onClick={beginLiberoFlow} type="button" disabled={match.phase !== 'playing' || !match.liberoPlayerId}>
            {match.liberoOnCourt ? 'Libero out' : 'Libero in'}
          </button>
          <button
            onClick={() => commit((current) => ({
              ...current,
              homeTimeouts: current.homeTimeouts + 1,
              events: [makeEvent(current, 'timeout', 'Home timeout'), ...current.events].slice(0, 250)
            }))}
            type="button"
            disabled={match.phase !== 'playing'}
          >
            Timeout {match.homeTimeouts}
          </button>
          <button onClick={undo} type="button">↶ Undo</button>
          <button onClick={() => setShowTimeline(true)} type="button">☷ Timeline</button>
          <div className="sub-console">
            <select value={subOut} onChange={(event) => setSubOut(event.target.value)} disabled={match.phase !== 'playing'}>
              <option value="">Player out</option>
              {court.filter((player) => player.id !== match.liberoPlayerId).map((player) => (
                <option key={player.id} value={player.id}>#{player.number} {player.name}</option>
              ))}
            </select>
            <select
              onChange={(event) => { performSubstitution(subOut, event.target.value); event.target.value = ''; }}
              value=""
              disabled={match.phase !== 'playing'}
            >
              <option value="">Player in</option>
              {bench.filter((player) => player.id !== match.liberoPlayerId).map((player) => (
                <option key={player.id} value={player.id}>#{player.number} {player.name}</option>
              ))}
            </select>
          </div>
        </footer>
      </main>

      {flash && <div className="live-flash">{flash}</div>}

      {showTimeline && (
        <div className="live-drawer-backdrop" onClick={() => setShowTimeline(false)}>
          <section className="live-timeline" onClick={(event) => event.stopPropagation()}>
            <header>
              <div>
                <span>Match timeline</span>
                <strong>{match.events.length} events · undo stack {undoStack.length}</strong>
              </div>
              <button onClick={() => setShowTimeline(false)} type="button">×</button>
            </header>
            <div>
              {match.events.map((event) => (
                <article key={event.id}>
                  <time>{event.at}</time>
                  <span className={`event-${event.kind}`}>{event.kind}</span>
                  <p>{event.label}</p>
                </article>
              ))}
              {match.events.length === 0 && (
                <p className="timeline-empty">Score changes, stats, rotations, substitutions, libero, and timeouts appear here permanently.</p>
              )}
            </div>
          </section>
        </div>
      )}

      {match.phase === 'set-complete' && (
        <div className="live-exit-backdrop">
          <section className="live-exit-card live-set-card">
            <span>Set {match.set} complete</span>
            <h2>
              {match.pendingSetWinner === 'home' ? workspace.activeTeam?.name || 'Home' : match.opponent} takes the set
            </h2>
            <p>
              Final {match.homeScore}–{match.awayScore}. Match sets {match.homeSets + (match.pendingSetWinner === 'home' ? 1 : 0)}–
              {match.awaySets + (match.pendingSetWinner === 'away' ? 1 : 0)} after confirm
              {match.homeSets + (match.pendingSetWinner === 'home' ? 1 : 0) >= setsToWin(match.format)
                || match.awaySets + (match.pendingSetWinner === 'away' ? 1 : 0) >= setsToWin(match.format)
                ? ' · this wins the match'
                : ` · next set to ${nextSetTargetPreview(match)}`}.
            </p>
            <button className="button button-primary" onClick={confirmSetComplete} type="button">
              {wouldWinMatch(match) ? 'Complete match' : 'Start next set'}
            </button>
            <button className="button button-quiet" onClick={undo} type="button">Undo last point</button>
          </section>
        </div>
      )}

      {match.phase === 'match-complete' && (
        <div className="live-exit-backdrop">
          <section className="live-exit-card live-set-card">
            <span>Match complete</span>
            <h2>
              {match.winner === 'home' ? workspace.activeTeam?.name || 'Home' : match.opponent} wins {match.homeSets}–{match.awaySets}
            </h2>
            <p>
              Sets saved to workspace
              {match.scheduleEventId ? ' · schedule event will mark completed' : ''}.
              Events are permanent for Review / Reports.
            </p>
            <ul className="live-set-list">
              {match.sets.map((set) => (
                <li key={set.number}>
                  Set {set.number}: {set.homeScore}–{set.awayScore}
                  <em>{set.winner === 'home' ? 'Home' : 'Away'}</em>
                </li>
              ))}
            </ul>
            <button className="button button-primary" onClick={finishMatchToWorkspace} type="button">Save & open Summary</button>
            <button className="button button-quiet" onClick={() => { setMatch((current) => ({ ...current, phase: 'playing', completed: false, winner: '' })); }} type="button">
              Keep editing
            </button>
          </section>
        </div>
      )}

      {showExit && (
        <div className="live-exit-backdrop">
          <section className="live-exit-card">
            <span>Live match</span>
            <h2>Leave Match Mode?</h2>
            <p>Score, court, timeline, and set records sync to this device and the workspace match record.</p>
            <button className="button button-primary" onClick={() => setShowExit(false)} type="button">Resume match</button>
            <button className="button button-quiet" onClick={saveExit} type="button">Save & exit</button>
            <button className="button button-quiet" onClick={newMatch} type="button">Start another match</button>
          </section>
        </div>
      )}
    </div>
  );
}

function wouldWinMatch(state: LiveMatchState): boolean {
  if (!state.pendingSetWinner) return false;
  const homeSets = state.homeSets + (state.pendingSetWinner === 'home' ? 1 : 0);
  const awaySets = state.awaySets + (state.pendingSetWinner === 'away' ? 1 : 0);
  return Boolean(evaluateMatchWinner(homeSets, awaySets, state.format));
}

function nextSetTargetPreview(state: LiveMatchState): number {
  const homeSets = state.homeSets + (state.pendingSetWinner === 'home' ? 1 : 0);
  const awaySets = state.awaySets + (state.pendingSetWinner === 'away' ? 1 : 0);
  return isDecidingSet({ format: state.format, homeSets, awaySets }) ? state.decidingSetTarget : state.regularSetTarget;
}

function buildConfigured(players: CourtPlayer[], config: MatchSetupValue, matchId: string): LiveMatchState {
  const courtIds = config.startingPlayerIds.slice(0, 6);
  const positions = config.seededPositions
    ? { ...config.seededPositions }
    : Object.fromEntries(courtIds.map((id, index) => [id, DEFAULT_COURT_POINTS[index]]));
  return {
    matchId,
    scheduleEventId: config.scheduleEventId,
    format: config.format,
    regularSetTarget: config.regularSetTarget,
    decidingSetTarget: config.decidingSetTarget,
    winByTwo: config.winByTwo,
    locationType: config.locationType,
    liberoPlayerId: config.liberoPlayerId,
    homeScore: 0,
    awayScore: 0,
    set: 1,
    homeSets: 0,
    awaySets: 0,
    sets: [],
    serving: config.initialServe,
    rotation: config.rotation,
    courtIds,
    benchIds: players.map((player) => player.id).filter((id) => !courtIds.includes(id)),
    positions,
    selectedPlayerId: courtIds[0] || '',
    events: [],
    homeTimeouts: 0,
    awayTimeouts: 0,
    opponent: config.opponent,
    started: true,
    completed: false,
    winner: '',
    liberoOnCourt: Boolean(config.liberoOnCourt),
    liberoReplacedPlayerId: config.liberoReplacedPlayerId ?? '',
    phase: 'playing',
    pendingSetWinner: '',
    initialServe: config.initialServe,
    rotationPlanId: config.rotationPlanId,
    rotationPlanName: config.rotationPlanName,
    rotationSystem: config.rotationSystem,
    startingFormationType: config.startingFormationType
  };
}

function buildShell(players: CourtPlayer[], opponent: string): LiveMatchState {
  const starters = players.filter((player) => player.starter && !player.libero).slice(0, 6);
  const fallback = players.filter((player) => !player.libero).slice(0, 6);
  const courtIds = (starters.length === 6 ? starters : fallback).map((player) => player.id);
  const positions = Object.fromEntries(courtIds.map((id, index) => [id, DEFAULT_COURT_POINTS[index]]));
  const liberoPlayerId = players.find((player) => player.libero)?.id ?? '';
  return {
    matchId: '',
    scheduleEventId: '',
    format: 'best-of-5',
    regularSetTarget: 25,
    decidingSetTarget: 15,
    winByTwo: true,
    locationType: 'home',
    liberoPlayerId,
    homeScore: 0,
    awayScore: 0,
    set: 1,
    homeSets: 0,
    awaySets: 0,
    sets: [],
    serving: 'home',
    rotation: 1,
    courtIds,
    benchIds: players.map((player) => player.id).filter((id) => !courtIds.includes(id)),
    positions,
    selectedPlayerId: courtIds[0] || players[0]?.id || '',
    events: [],
    homeTimeouts: 0,
    awayTimeouts: 0,
    opponent,
    started: true,
    completed: false,
    winner: '',
    liberoOnCourt: false,
    liberoReplacedPlayerId: '',
    phase: 'playing',
    pendingSetWinner: '',
    initialServe: 'home',
    rotationPlanId: '',
    rotationPlanName: '',
    rotationSystem: '',
    startingFormationType: ''
  };
}

function restoreFromRecord(
  record: import('../types/workspace').MatchRecord,
  playerList: CourtPlayer[]
): LiveMatchState | null {
  const restored = stateFromMatchRecord(record);
  if (!restored) return null;
  const ids = new Set(playerList.map((player) => player.id));
  const courtIds = restored.courtIds.filter((id) => ids.has(id)).slice(0, 6);
  const known = new Set(courtIds);
  const benchIds = [
    ...restored.benchIds.filter((id) => ids.has(id) && !known.has(id)),
    ...playerList.map((player) => player.id).filter((id) => !known.has(id) && !restored.benchIds.includes(id))
  ];
  const positions = {
    ...Object.fromEntries(courtIds.map((id, index) => [id, DEFAULT_COURT_POINTS[index]])),
    ...restored.positions
  };
  return {
    ...restored,
    courtIds: courtIds.length ? courtIds : buildShell(playerList, record.opponent).courtIds,
    benchIds,
    positions,
    completed: false,
    phase: restored.phase === 'match-complete' ? 'playing' : restored.phase
  };
}

function initialMatchState(
  players: CourtPlayer[],
  liveRecord: import('../types/workspace').MatchRecord | undefined,
  reopenRecord: import('../types/workspace').MatchRecord | undefined,
  opponent: string
): LiveMatchState {
  if (reopenRecord) {
    return restoreFromRecord(reopenRecord, players) ?? buildShell(players, opponent);
  }
  if (liveRecord) {
    const fromRecord = restoreFromRecord(liveRecord, players);
    if (fromRecord) return fromRecord;
  }
  const local = readLocalLiveState();
  if (local?.started && !local.completed) {
    const ids = new Set(players.map((player) => player.id));
    const courtIds = local.courtIds.filter((id) => ids.has(id)).slice(0, 6);
    const known = new Set(courtIds);
    const benchIds = [
      ...local.benchIds.filter((id) => ids.has(id) && !known.has(id)),
      ...players.map((player) => player.id).filter((id) => !known.has(id) && !local.benchIds.includes(id))
    ];
    return {
      ...local,
      courtIds: courtIds.length ? courtIds : local.courtIds,
      benchIds,
      opponent: local.opponent || opponent
    };
  }
  return buildShell(players, opponent);
}
