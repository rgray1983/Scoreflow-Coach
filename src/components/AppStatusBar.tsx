import { useOnlineStatus, useServiceWorkerUpdate } from '../features/pwa';

export default function AppStatusBar() {
  const online = useOnlineStatus();
  const { needRefresh, offlineReady, applyUpdate, dismiss } = useServiceWorkerUpdate();

  return (
    <>
      <div className="sr-only" aria-live="polite">
        {online ? 'Connection restored. Online.' : 'You are offline. Working from device storage.'}
        {offlineReady ? ' App ready for offline use.' : ''}
        {needRefresh ? ' A new ScoreFlow Coach version is available.' : ''}
      </div>

      {!online && (
        <div className="app-banner is-offline" role="status">
          <strong>Offline</strong>
          <span>Working from device storage. Live Match and edits still save locally.</span>
        </div>
      )}

      {needRefresh && (
        <div className="app-banner is-update" role="status">
          <strong>Update ready</strong>
          <span>A newer ScoreFlow Coach build is waiting.</span>
          <div className="app-banner-actions">
            <button className="button button-primary" type="button" onClick={() => void applyUpdate()}>
              Reload
            </button>
            <button className="button button-quiet" type="button" onClick={dismiss}>
              Later
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function ConnectionPill() {
  const online = useOnlineStatus();
  return (
    <span className={`connection-pill${online ? ' is-online' : ' is-offline'}`} title={online ? 'Online' : 'Offline'}>
      <i aria-hidden="true" />
      <span>{online ? 'Online' : 'Offline'}</span>
    </span>
  );
}
