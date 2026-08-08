import { NavLink } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import { useWorkspace } from '../context/WorkspaceContext';
import { formatDate, formatTime, todayValue } from '../lib/dateFormat';

const destinations = [
  {
    path: '/schedule',
    label: 'Schedule',
    detail: 'Matches, practices, tournaments — the spine into Live Match',
    icon: '▦',
    tone: 'blue'
  },
  {
    path: '/practice',
    label: 'Practice',
    detail: 'Timed plans, focus areas, drill blocks for today’s court',
    icon: '◇',
    tone: 'green'
  },
  {
    path: '/rotations',
    label: 'Rotation Studio',
    detail: 'Formation sequences with real roster roles — fullscreen teach board',
    icon: '↻',
    tone: 'gold'
  }
] as const;

export default function PreparePage() {
  const { activeTeam, activeSeason, scheduleEvents } = useWorkspace();
  const today = todayValue();
  const events = scheduleEvents
    .filter((event) => event.teamId === activeTeam?.id && event.seasonId === activeSeason?.id && event.status !== 'cancelled')
    .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`));
  const nextMatch = events.find((event) => event.type === 'match' && event.date >= today && event.status !== 'completed');
  const nextPractice = events.find((event) => event.type === 'practice' && event.date >= today && event.status !== 'completed');

  return (
    <div className="mode-hub">
      <ContextBar label="Prepare context" />
      <section className="mode-hero panel">
        <div>
          <p className="eyebrow">Prepare mode</p>
          <h2>Before the whistle.</h2>
          <p className="hero-summary">
            Schedule the week, build practice, then lock formations in Rotation Studio. This is the path into Live Match — not a pile of admin tools.
          </p>
        </div>
        <div className="prepare-next-stack">
          <NextChip
            label="Next match"
            value={nextMatch ? nextMatch.title : 'Not scheduled'}
            meta={nextMatch ? `${formatDate(nextMatch.date)} · ${formatTime(nextMatch.startTime)}` : 'Open Schedule'}
            to={nextMatch ? '/live-match' : '/schedule'}
          />
          <NextChip
            label="Next practice"
            value={nextPractice ? nextPractice.title : 'Not planned'}
            meta={nextPractice ? `${formatDate(nextPractice.date)} · ${formatTime(nextPractice.startTime)}` : 'Open Practice'}
            to="/practice"
          />
        </div>
      </section>
      <section className="mode-destination-grid">
        {destinations.map((item) => (
          <NavLink className={`mode-destination tone-${item.tone}`} key={item.path} to={item.path}>
            <span className="mode-destination-icon" aria-hidden="true">{item.icon}</span>
            <span>
              <strong>{item.label}</strong>
              <small>{item.detail}</small>
            </span>
            <span className="arrow" aria-hidden="true">›</span>
          </NavLink>
        ))}
      </section>
    </div>
  );
}

function NextChip({ label, value, meta, to }: { label: string; value: string; meta: string; to: string }) {
  return (
    <NavLink className="prepare-next-chip" to={to}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{meta}</small>
    </NavLink>
  );
}
