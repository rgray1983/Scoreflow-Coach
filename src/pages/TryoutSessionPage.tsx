import { useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import SelectField from '../components/SelectField';
import SlideOver from '../components/SlideOver';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  DEFAULT_TRYOUT_CATEGORIES,
  DECISION_LABELS,
  RECOMMENDATION_LABELS,
  TRYOUT_POSITIONS,
  averageRating,
  buildConvertPlan,
  candidateDisplayName,
  emptyRatings,
  formatAverage,
  nextTryoutNumber,
  sessionCounts,
  sortCandidates
} from '../features/tryouts';
import { formatDate, formatTime } from '../lib/dateFormat';
import type { TryoutCandidate, TryoutDecision, TryoutRecommendation, TryoutSessionStatus } from '../types/workspace';

const statusLabels: Record<TryoutSessionStatus, string> = {
  draft: 'Draft',
  open: 'Open',
  evaluating: 'Evaluating',
  closed: 'Closed'
};

type CandidateFilter = 'all' | 'checked-in' | 'pending' | 'accepted' | 'waitlist' | 'declined';

export default function TryoutSessionPage() {
  const { sessionId = '' } = useParams();
  const workspace = useWorkspace();
  const session = workspace.tryoutSessions.find((item) => item.id === sessionId);
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [filter, setFilter] = useState<CandidateFilter>('all');
  const [query, setQuery] = useState('');
  const [flash, setFlash] = useState('');

  const candidates = useMemo(
    () => sortCandidates(workspace.tryoutCandidates.filter((candidate) => candidate.sessionId === sessionId)),
    [workspace.tryoutCandidates, sessionId]
  );
  const counts = sessionCounts(candidates);
  const selected = candidates.find((candidate) => candidate.id === selectedId);

  const visible = candidates.filter((candidate) => {
    const haystack = `${candidateDisplayName(candidate)} ${candidate.tryoutNumber} ${candidate.positionInterest}`.toLowerCase();
    const matchesQuery = haystack.includes(query.trim().toLowerCase());
    const matchesFilter =
      filter === 'all' ||
      (filter === 'checked-in' && candidate.checkedIn) ||
      candidate.decision === filter;
    return matchesQuery && matchesFilter;
  });

  if (!session) {
    return <Navigate replace to="/tryouts" />;
  }

  const activeSession = session;

  function showFlash(message: string) {
    setFlash(message);
    window.setTimeout(() => setFlash(''), 1600);
  }

  function addCandidate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const firstName = String(data.get('firstName') ?? '').trim();
    const lastName = String(data.get('lastName') ?? '').trim();
    if (!firstName || !lastName) return;
    workspace.addTryoutCandidate({
      sessionId: activeSession.id,
      firstName,
      lastName,
      preferredName: String(data.get('preferredName') ?? '').trim(),
      graduationYear: String(data.get('graduationYear') ?? '').trim(),
      height: String(data.get('height') ?? '').trim(),
      positionInterest: String(data.get('positionInterest') ?? ''),
      notes: String(data.get('notes') ?? '').trim(),
      tryoutNumber: String(data.get('tryoutNumber') ?? '').trim() || nextTryoutNumber(candidates),
      checkedIn: false,
      decision: 'pending',
      recommendation: '',
      recommendedPosition: '',
      ratings: emptyRatings(),
      evaluationNotes: '',
      convertedPlayerId: ''
    });
    if (activeSession.status === 'draft' || activeSession.status === 'open') {
      workspace.updateTryoutSession(activeSession.id, { status: 'evaluating' });
    }
    setAdding(false);
    showFlash('Candidate added');
  }

  function convertCandidate(candidate: TryoutCandidate, jerseyNumber: string) {
    if (!workspace.activeOrganizationId || !workspace.activeTeamId || !workspace.activeSeasonId) return;
    const rosterPlayerIds = workspace.rosterMemberships
      .filter((item) => item.teamId === workspace.activeTeamId && item.seasonId === workspace.activeSeasonId)
      .map((item) => item.playerId);
    const plan = buildConvertPlan({
      candidate,
      organizationId: workspace.activeOrganizationId,
      teamId: workspace.activeTeamId,
      seasonId: workspace.activeSeasonId,
      players: workspace.players,
      existingRosterPlayerIds: rosterPlayerIds,
      jerseyNumber
    });

    if (plan.alreadyConverted) {
      showFlash('Already on roster from this tryout');
      return;
    }

    let playerId = plan.duplicatePlayerId;
    if (!playerId) {
      playerId = workspace.addPlayer(plan.playerInput);
    } else if (!rosterPlayerIds.includes(playerId)) {
      // reuse existing profile
    } else {
      workspace.updateTryoutCandidate(candidate.id, {
        decision: 'accepted',
        convertedPlayerId: playerId
      });
      showFlash('Already on this season roster');
      return;
    }

    if (!rosterPlayerIds.includes(playerId)) {
      workspace.addRosterMembership({
        playerId,
        ...plan.rosterInput
      });
    }

    workspace.updateTryoutCandidate(candidate.id, {
      decision: 'accepted',
      convertedPlayerId: playerId
    });
    showFlash(`Added ${candidateDisplayName(candidate)} to roster`);
  }

  return (
    <div className="tryouts-workspace tryout-session">
      <ContextBar label="Tryout session context" showManageLink={false} />

      <section className="tryout-session-hero panel">
        <div>
          <div className="status-line">
            <span className="live-dot" />
            <span>{statusLabels[activeSession.status]}</span>
          </div>
          <p className="eyebrow">Tryout session</p>
          <h2>{activeSession.title}</h2>
          <p>
            {activeSession.date ? formatDate(activeSession.date) : 'Date TBD'}
            {activeSession.startTime ? ` · ${formatTime(activeSession.startTime)}` : ''}
            {activeSession.venue ? ` · ${activeSession.venue}` : ''}
            {activeSession.capacity ? ` · cap ${activeSession.capacity}` : ''}
          </p>
          <div className="hero-actions">
            <button className="button button-primary" type="button" onClick={() => setAdding(true)}>
              Add candidate
            </button>
            <Link className="button button-quiet" to="/tryouts">
              All sessions
            </Link>
            <Link className="button button-quiet" to="/rosters">
              Roster
            </Link>
            <SelectField
              ariaLabel="Session status"
              value={activeSession.status}
              onChange={(value) => workspace.updateTryoutSession(activeSession.id, { status: value as TryoutSessionStatus })}
              options={Object.entries(statusLabels).map(([value, label]) => ({ value, label }))}
            />
          </div>
        </div>
        <div className="mode-metric-strip" aria-label="Session counts">
          <div><span>Total</span><strong>{counts.total}</strong></div>
          <div><span>Checked in</span><strong>{counts.checkedIn}</strong></div>
          <div><span>Accepted</span><strong className="success-text">{counts.accepted}</strong></div>
          <div><span>Converted</span><strong>{counts.converted}</strong></div>
        </div>
      </section>

      {flash && <p className="tryout-flash">{flash}</p>}

      <section className="panel tryouts-list-card">
        <div className="panel-heading compact">
          <div>
            <p className="eyebrow">Candidates</p>
            <h3>Evaluation board</h3>
          </div>
        </div>
        <div className="tryout-tools">
          <label className="tryout-search">
            <span aria-hidden="true">⌕</span>
            <input
              aria-label="Search candidates"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search name, number, or position"
            />
          </label>
          <div className="tryout-filters">
            {(['all', 'checked-in', 'pending', 'accepted', 'waitlist', 'declined'] as const).map((item) => (
              <button
                className={filter === item ? 'is-active' : ''}
                key={item}
                type="button"
                onClick={() => setFilter(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="tryout-candidate-list">
          {visible.map((candidate) => {
            const avg = averageRating(candidate.ratings);
            return (
              <div className="tryout-candidate-row" key={candidate.id}>
                <button className="tryout-candidate-main" type="button" onClick={() => setSelectedId(candidate.id)}>
                  <span className="tryout-number">#{candidate.tryoutNumber || '—'}</span>
                  <span>
                    <strong>{candidateDisplayName(candidate)}</strong>
                    <small>
                      {candidate.positionInterest || 'Position TBD'}
                      {candidate.graduationYear ? ` · ${candidate.graduationYear}` : ''}
                      {` · avg ${formatAverage(avg)}`}
                      {candidate.convertedPlayerId ? ' · on roster' : ''}
                    </small>
                  </span>
                </button>
                <button
                  className={`tryout-checkin${candidate.checkedIn ? ' is-on' : ''}`}
                  type="button"
                  onClick={() => workspace.updateTryoutCandidate(candidate.id, { checkedIn: !candidate.checkedIn })}
                >
                  {candidate.checkedIn ? 'In' : 'Out'}
                </button>
                <span className={`tryout-decision is-${candidate.decision}`}>{DECISION_LABELS[candidate.decision]}</span>
                <button className="tryout-edit-button" type="button" onClick={() => setSelectedId(candidate.id)} aria-label="Evaluate">
                  ›
                </button>
              </div>
            );
          })}
          {visible.length === 0 && (
            <div className="tryouts-empty">
              <strong>{candidates.length ? 'No candidates match this filter' : 'No candidates yet'}</strong>
              <p>Add walk-up registrations here. Public QR signup lands later with hosted forms.</p>
            </div>
          )}
        </div>
      </section>

      <SlideOver open={adding} title="Add candidate" eyebrow="Registration" onClose={() => setAdding(false)}>
        <form className="tryout-form" onSubmit={addCandidate}>
          <div className="tryout-form-row">
            <label>
              <span>First name</span>
              <input name="firstName" required />
            </label>
            <label>
              <span>Last name</span>
              <input name="lastName" required />
            </label>
          </div>
          <label>
            <span>Preferred name</span>
            <input name="preferredName" />
          </label>
          <div className="tryout-form-row">
            <label>
              <span>Tryout #</span>
              <input name="tryoutNumber" defaultValue={nextTryoutNumber(candidates)} />
            </label>
            <label>
              <span>Grad year</span>
              <input name="graduationYear" placeholder="2029" />
            </label>
          </div>
          <div className="tryout-form-row">
            <label>
              <span>Height</span>
              <input name="height" placeholder="5'8&quot;" />
            </label>
            <label>
              <span>Position interest</span>
              <select name="positionInterest" defaultValue="">
                <option value="">Unknown</option>
                {TRYOUT_POSITIONS.map((position) => (
                  <option key={position} value={position}>
                    {position}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label>
            <span>Notes</span>
            <textarea name="notes" rows={3} />
          </label>
          <div className="tryout-form-actions">
            <button className="button button-primary" type="submit">
              Save candidate
            </button>
            <button className="button button-quiet" type="button" onClick={() => setAdding(false)}>
              Cancel
            </button>
          </div>
        </form>
      </SlideOver>

      <SlideOver
        open={Boolean(selected)}
        title={selected ? candidateDisplayName(selected) : 'Candidate'}
        eyebrow={selected ? `Tryout #${selected.tryoutNumber || '—'}` : 'Evaluation'}
        onClose={() => setSelectedId(null)}
        footer={
          selected ? (
            <div className="tryout-form-actions">
              <button
                className="button button-quiet"
                type="button"
                onClick={() => {
                  if (window.confirm(`Remove ${candidateDisplayName(selected)} from this session?`)) {
                    workspace.deleteTryoutCandidate(selected.id);
                    setSelectedId(null);
                  }
                }}
              >
                Remove
              </button>
            </div>
          ) : null
        }
      >
        {selected && (
          <CandidateEditor
            key={selected.id}
            candidate={selected}
            onSave={(patch) => {
              workspace.updateTryoutCandidate(selected.id, patch);
              showFlash('Evaluation saved');
            }}
            onConvert={(jersey) => convertCandidate(selected, jersey)}
            onClose={() => setSelectedId(null)}
          />
        )}
      </SlideOver>
    </div>
  );
}

function CandidateEditor({
  candidate,
  onSave,
  onConvert,
  onClose
}: {
  candidate: TryoutCandidate;
  onSave: (patch: Partial<TryoutCandidate>) => void;
  onConvert: (jerseyNumber: string) => void;
  onClose: () => void;
}) {
  const [ratings, setRatings] = useState(candidate.ratings ?? emptyRatings());
  const [decision, setDecision] = useState<TryoutDecision>(candidate.decision);
  const [recommendation, setRecommendation] = useState<TryoutRecommendation>(candidate.recommendation);
  const [recommendedPosition, setRecommendedPosition] = useState(candidate.recommendedPosition);
  const [evaluationNotes, setEvaluationNotes] = useState(candidate.evaluationNotes);
  const [jerseyNumber, setJerseyNumber] = useState(candidate.tryoutNumber || '');
  const avg = averageRating(ratings);

  return (
    <div className="tryout-form">
      <div className="tryout-avg-pill">
        <span>Average</span>
        <strong>{formatAverage(avg)}</strong>
      </div>
      <div className="tryout-rating-grid">
        {DEFAULT_TRYOUT_CATEGORIES.map((category) => (
          <label key={category.id}>
            <span>{category.label}</span>
            <select
              value={ratings[category.id] ?? 0}
              onChange={(event) =>
                setRatings((current) => ({ ...current, [category.id]: Number(event.target.value) }))
              }
            >
              <option value={0}>—</option>
              {[1, 2, 3, 4, 5].map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      <div className="tryout-form-row">
        <label>
          <span>Decision</span>
          <select value={decision} onChange={(event) => setDecision(event.target.value as TryoutDecision)}>
            {Object.entries(DECISION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>Recommendation</span>
          <select value={recommendation} onChange={(event) => setRecommendation(event.target.value as TryoutRecommendation)}>
            <option value="">Unset</option>
            {Object.entries(RECOMMENDATION_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        <span>Recommended position</span>
        <select value={recommendedPosition} onChange={(event) => setRecommendedPosition(event.target.value)}>
          <option value="">Same as interest</option>
          {TRYOUT_POSITIONS.map((position) => (
            <option key={position} value={position}>
              {position}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Evaluation notes</span>
        <textarea rows={4} value={evaluationNotes} onChange={(event) => setEvaluationNotes(event.target.value)} />
      </label>
      <div className="tryout-form-actions">
        <button
          className="button button-primary"
          type="button"
          onClick={() =>
            onSave({
              ratings,
              decision,
              recommendation,
              recommendedPosition,
              evaluationNotes: evaluationNotes.trim(),
              checkedIn: candidate.checkedIn || decision !== 'pending'
            })
          }
        >
          Save evaluation
        </button>
        <button className="button button-quiet" type="button" onClick={onClose}>
          Close
        </button>
      </div>
      <div className="tryout-convert">
        <p className="eyebrow">Roster conversion</p>
        <label>
          <span>Jersey #</span>
          <input value={jerseyNumber} onChange={(event) => setJerseyNumber(event.target.value)} />
        </label>
        <button
          className="button button-primary"
          type="button"
          disabled={Boolean(candidate.convertedPlayerId)}
          onClick={() => {
            onSave({
              ratings,
              decision: 'accepted',
              recommendation: recommendation || 'yes',
              recommendedPosition,
              evaluationNotes: evaluationNotes.trim()
            });
            onConvert(jerseyNumber);
          }}
        >
          {candidate.convertedPlayerId ? 'Already converted' : 'Accept & add to roster'}
        </button>
      </div>
    </div>
  );
}
