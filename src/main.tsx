import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { WorkspaceProvider } from './context/WorkspaceContext';
import './styles.css';
import './responsive.css';
import './teams.css';
import './glass-polish.css';
import './context-bar.css';
import './players.css';
import './controls.css';
import './schedule.css';
import './roster.css';
import './practice.css';
import './live-match.css';
import './live-match-header.css';
import './player-action-wheel.css';
import './player-photo.css';
import './match-setup.css';
import './app-scrollbars.css';
import './live-substitutions.css';
import './rotations.css';
import './match-summary.css';
import './settings.css';
import './reports.css';
import './tryouts.css';
import './portal.css';
import './trends.css';
import './pwa.css';

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error('ScoreFlow Coach root element was not found.');

createRoot(rootElement).render(
  <StrictMode>
    <HashRouter>
      <WorkspaceProvider>
        <App />
      </WorkspaceProvider>
    </HashRouter>
  </StrictMode>
);
