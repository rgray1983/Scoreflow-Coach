import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { coachModes, pageTitleForPath } from './navigation';
import { useWorkspace } from './context/WorkspaceContext';
import SchedulePage from './pages/SchedulePage';
import PracticePage from './pages/PracticePage';
import TeamsPage from './pages/TeamsPage';
import PlayersPage from './pages/PlayersPage';
import RosterPage from './pages/RosterPage';
import LiveMatchPage from './pages/LiveMatchPage';
import RotationPage from './pages/RotationPage';
import TodayPage from './pages/TodayPage';
import TeamModePage from './pages/TeamModePage';
import PreparePage from './pages/PreparePage';
import ReviewPage from './pages/ReviewPage';
import MatchSummaryPage from './pages/MatchSummaryPage';
import SettingsPage from './pages/SettingsPage';

function PlaceholderPage({ title, summary }: { title: string; summary: string }) {
  return (
    <section className="placeholder-view panel">
      <span className="placeholder-icon" aria-hidden="true">▥</span>
      <p className="eyebrow">ScoreFlow Coach</p>
      <h2>{title}</h2>
      <p>{summary}</p>
      <NavLink className="button button-primary" to="/">Back to Today</NavLink>
    </section>
  );
}

function App() {
  const workspace = useWorkspace();
  const coach = workspace.coachProfile;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const location = useLocation();
  const pageTitle = pageTitleForPath(location.pathname);
  const isLiveMatch = location.pathname === '/live-match';
  const isRotationStudio = location.pathname === '/rotations';

  useEffect(() => setIsMenuOpen(false), [location.pathname]);

  return (
    <div className={`app-shell${isLiveMatch ? ' is-live-match' : ''}${isRotationStudio ? ' is-rotation-studio' : ''}`}>
      <aside className={`sidebar${isMenuOpen ? ' is-open' : ''}`} aria-label="Primary navigation">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true"><span>S</span></div>
          <div className="brand-copy">
            <strong>ScoreFlow</strong>
            <span>Coach</span>
          </div>
        </div>
        <nav className="nav-list">
          {coachModes.map((mode) => (
            <NavLink
              className={() => `nav-item${mode.match(location.pathname) ? ' is-active' : ''}`}
              end={mode.path === '/'}
              key={mode.id}
              to={mode.path}
              title={mode.label}
            >
              <span className="nav-icon" aria-hidden="true">{mode.icon}</span>
              <span className="nav-label">{mode.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-footer">
          <NavLink className="sidebar-footer-link" to="/settings#coach" aria-label="Open coach settings">
            <span className={`avatar${coach.photoUrl ? ' has-photo' : ''}`}>
              {coach.photoUrl ? <img src={coach.photoUrl} alt="" /> : coach.initials}
            </span>
            <div>
              <strong>{coach.displayName}</strong>
              <small>{coach.title}</small>
            </div>
          </NavLink>
        </div>
      </aside>

      {isMenuOpen && (
        <button className="menu-backdrop" type="button" aria-label="Close navigation" onClick={() => setIsMenuOpen(false)} />
      )}

      <main className="main-content">
        <header className="topbar">
          <button
            className="menu-button"
            type="button"
            aria-label="Open navigation"
            aria-expanded={isMenuOpen}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            ☰
          </button>
          <div className="page-title">
            <p className="eyebrow">ScoreFlow Coach</p>
            <h1>{pageTitle}</h1>
          </div>
          <div className="topbar-actions">
            <button className="icon-button" type="button" aria-label="Search">⌕</button>
            <button className="icon-button notification-button" type="button" aria-label="Notifications">●</button>
            <NavLink
              className={`profile-button${coach.photoUrl ? ' has-photo' : ''}`}
              to="/settings#coach"
              aria-label={`${coach.displayName} settings`}
            >
              {coach.photoUrl ? <img src={coach.photoUrl} alt="" /> : coach.initials}
            </NavLink>
          </div>
        </header>

        <div className="route-viewport">
          <Routes>
            <Route path="/" element={<TodayPage />} />
            <Route path="/team" element={<TeamModePage />} />
            <Route path="/prepare" element={<PreparePage />} />
            <Route path="/review" element={<ReviewPage />} />
            <Route path="/review/match/:matchId" element={<MatchSummaryPage />} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/practice" element={<PracticePage />} />
            <Route path="/rosters" element={<RosterPage />} />
            <Route path="/players" element={<PlayersPage />} />
            <Route path="/teams" element={<TeamsPage />} />
            <Route path="/live-match" element={<LiveMatchPage />} />
            <Route path="/rotations" element={<RotationPage />} />
            <Route
              path="/reports"
              element={<PlaceholderPage title="Reports" summary="Reports will read permanent match events once Live Match lifecycle persistence lands. Use Review for the coaching loop until then." />}
            />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate replace to="/" />} />
          </Routes>
        </div>
      </main>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        {coachModes.map((mode) => (
          <NavLink
            className={() => `mobile-nav-item${mode.match(location.pathname) ? ' is-active' : ''}`}
            end={mode.path === '/'}
            key={mode.id}
            to={mode.path}
          >
            <span aria-hidden="true">{mode.icon}</span>
            <small>{mode.label}</small>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

export default App;
