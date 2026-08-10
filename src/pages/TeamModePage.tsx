import { NavLink } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import { useWorkspace } from '../context/WorkspaceContext';

const destinations = [
  {
    path: '/rosters',
    label: 'Roster / Team HQ',
    detail: 'Lineup, roles, starters, libero, captains, availability',
    icon: '≡',
    tone: 'gold'
  },
  {
    path: '/tryouts',
    label: 'Tryouts',
    detail: 'Sessions, evaluations, accept → roster conversion',
    icon: '◎',
    tone: 'gold'
  },
  {
    path: '/portal',
    label: 'Team portal',
    detail: 'Parent/player preview, share pack, privacy controls',
    icon: '▦',
    tone: 'green'
  },
  {
    path: '/players',
    label: 'Players',
    detail: 'Profiles, photos, positions — assignment stays on Roster',
    icon: '●',
    tone: 'blue'
  },
  {
    path: '/teams',
    label: 'Program setup',
    detail: 'Organizations, teams, seasons, and team colors',
    icon: '◆',
    tone: 'red'
  },
  {
    path: '/settings',
    label: 'Settings',
    detail: 'Team branding, match defaults, rotation system',
    icon: '⚙',
    tone: 'gold'
  }
] as const;

export default function TeamModePage() {
  const { activeTeam, activeSeason, rosterMemberships, players } = useWorkspace();
  const roster = rosterMemberships.filter((item) => item.teamId === activeTeam?.id && item.seasonId === activeSeason?.id);
  const available = roster.filter((item) => item.status === 'active').length;
  const starters = roster.filter((item) => item.starter).length;
  const orgPlayers = players.filter((player) => !player.archived && player.organizationId === activeTeam?.organizationId).length;

  return (
    <div className="mode-hub">
      <ContextBar label="Team context" showManageLink={false} />
      <section className="mode-hero panel">
        <div>
          <p className="eyebrow">Team mode</p>
          <h2>Who plays. How you set them.</h2>
          <p className="hero-summary">
            Daily coaching uses Roster truth. Players and program setup live here so they stop competing with Live Match in the primary nav.
          </p>
        </div>
        <div className="mode-metric-strip" aria-label="Roster snapshot">
          <div><span>Roster</span><strong>{roster.length}</strong></div>
          <div><span>Available</span><strong className="success-text">{available}</strong></div>
          <div><span>Starters</span><strong>{starters}</strong></div>
          <div><span>Profiles</span><strong>{orgPlayers}</strong></div>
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
