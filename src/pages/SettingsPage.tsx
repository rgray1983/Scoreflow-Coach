import { useEffect, useMemo, useRef, useState, type ChangeEvent, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import SelectField from '../components/SelectField';
import TeamMark from '../components/TeamMark';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  DECIDING_TARGET_OPTIONS,
  DEFAULT_TEAM_SETTINGS,
  SET_TARGET_OPTIONS,
  fileToDataUrl,
  formatLabel,
  hydrateCoachProfile,
  hydrateTeam,
  initialsFromName
} from '../features/settings';
import {
  downloadBackup,
  estimateLocalStorageBytes,
  formatBytes,
  readBackupFile,
  restoreLocalBackup,
  useInstallPrompt,
  useOnlineStatus
} from '../features/pwa';
import { SYSTEM_OPTIONS, type RotationSystem } from '../features/rotation-studio';
import type { MatchFormat, MatchSide } from '../types/workspace';

export default function SettingsPage() {
  const workspace = useWorkspace();
  const team = workspace.activeTeam;
  const logoInputRef = useRef<HTMLInputElement>(null);
  const coachInputRef = useRef<HTMLInputElement>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);
  const [saved, setSaved] = useState(false);
  const [mediaError, setMediaError] = useState('');
  const [deviceFlash, setDeviceFlash] = useState('');
  const [deviceError, setDeviceError] = useState('');
  const online = useOnlineStatus();
  const { canInstall, installed, promptInstall } = useInstallPrompt();
  const storageBytes = estimateLocalStorageBytes();

  const [name, setName] = useState('');
  const [level, setLevel] = useState('');
  const [abbreviation, setAbbreviation] = useState('');
  const [homeCourt, setHomeCourt] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#ef3340');
  const [secondaryColor, setSecondaryColor] = useState('#f4c95d');
  const [format, setFormat] = useState<MatchFormat>(DEFAULT_TEAM_SETTINGS.defaultMatchFormat);
  const [regularTarget, setRegularTarget] = useState(DEFAULT_TEAM_SETTINGS.defaultRegularSetTarget);
  const [decidingTarget, setDecidingTarget] = useState(DEFAULT_TEAM_SETTINGS.defaultDecidingSetTarget);
  const [winByTwo, setWinByTwo] = useState(DEFAULT_TEAM_SETTINGS.defaultWinByTwo);
  const [initialServe, setInitialServe] = useState<MatchSide>(DEFAULT_TEAM_SETTINGS.defaultInitialServe);
  const [rotationSystem, setRotationSystem] = useState<RotationSystem>(DEFAULT_TEAM_SETTINGS.defaultRotationSystem);

  const [coachName, setCoachName] = useState(workspace.coachProfile.displayName);
  const [coachTitle, setCoachTitle] = useState(workspace.coachProfile.title);
  const [coachInitials, setCoachInitials] = useState(workspace.coachProfile.initials);
  const [coachPhoto, setCoachPhoto] = useState(workspace.coachProfile.photoUrl);

  useEffect(() => {
    if (!team) return;
    const hydrated = hydrateTeam(team);
    setName(hydrated.name);
    setLevel(hydrated.level);
    setAbbreviation(hydrated.abbreviation);
    setHomeCourt(hydrated.homeCourt);
    setLogoUrl(hydrated.logoUrl);
    setPrimaryColor(hydrated.primaryColor);
    setSecondaryColor(hydrated.secondaryColor);
    setFormat(hydrated.defaultMatchFormat);
    setRegularTarget(hydrated.defaultRegularSetTarget);
    setDecidingTarget(hydrated.defaultDecidingSetTarget);
    setWinByTwo(hydrated.defaultWinByTwo);
    setInitialServe(hydrated.defaultInitialServe);
    setRotationSystem(hydrated.defaultRotationSystem);
  }, [team]);

  useEffect(() => {
    const coach = hydrateCoachProfile(workspace.coachProfile);
    setCoachName(coach.displayName);
    setCoachTitle(coach.title);
    setCoachInitials(coach.initials);
    setCoachPhoto(coach.photoUrl);
  }, [workspace.coachProfile]);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash !== '#coach' && hash !== '#device') return;
    window.requestAnimationFrame(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const previewStyle = useMemo(
    () =>
      ({
        '--settings-primary': primaryColor,
        '--settings-secondary': secondaryColor
      }) as CSSProperties,
    [primaryColor, secondaryColor]
  );

  function showSaved() {
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1400);
  }

  async function onLogoFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || !team) return;
    try {
      setMediaError('');
      const dataUrl = await fileToDataUrl(file, { maxSize: 512 });
      setLogoUrl(dataUrl);
      workspace.updateTeam(team.id, { logoUrl: dataUrl });
      showSaved();
    } catch (error) {
      setMediaError(error instanceof Error ? error.message : 'Could not upload logo.');
    }
  }

  async function onCoachFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      setMediaError('');
      const dataUrl = await fileToDataUrl(file, { maxSize: 320 });
      setCoachPhoto(dataUrl);
      workspace.updateCoachProfile({ photoUrl: dataUrl });
      showSaved();
    } catch (error) {
      setMediaError(error instanceof Error ? error.message : 'Could not upload photo.');
    }
  }

  function clearLogo() {
    if (!team) return;
    setLogoUrl('');
    workspace.updateTeam(team.id, { logoUrl: '' });
    showSaved();
  }

  function saveBranding(event: FormEvent) {
    event.preventDefault();
    if (!team) return;
    workspace.updateTeam(team.id, {
      name: name.trim() || team.name,
      level: level.trim(),
      abbreviation: abbreviation.trim().toUpperCase().slice(0, 4) || team.abbreviation,
      homeCourt: homeCourt.trim(),
      primaryColor,
      secondaryColor,
      logoUrl
    });
    showSaved();
  }

  function saveDefaults(event: FormEvent) {
    event.preventDefault();
    if (!team) return;
    workspace.updateTeam(team.id, {
      defaultMatchFormat: format,
      defaultRegularSetTarget: regularTarget,
      defaultDecidingSetTarget: decidingTarget,
      defaultWinByTwo: winByTwo,
      defaultInitialServe: initialServe,
      defaultRotationSystem: rotationSystem
    });
    showSaved();
  }

  function saveCoach(event: FormEvent) {
    event.preventDefault();
    const nextInitials = coachInitials.trim().toUpperCase().slice(0, 3) || initialsFromName(coachName, 'RG');
    workspace.updateCoachProfile({
      displayName: coachName.trim() || 'Coach',
      title: coachTitle.trim() || 'Head Coach',
      initials: nextInitials,
      photoUrl: coachPhoto
    });
    setCoachInitials(nextInitials);
    showSaved();
  }

  function resetDefaults() {
    setFormat(DEFAULT_TEAM_SETTINGS.defaultMatchFormat);
    setRegularTarget(DEFAULT_TEAM_SETTINGS.defaultRegularSetTarget);
    setDecidingTarget(DEFAULT_TEAM_SETTINGS.defaultDecidingSetTarget);
    setWinByTwo(DEFAULT_TEAM_SETTINGS.defaultWinByTwo);
    setInitialServe(DEFAULT_TEAM_SETTINGS.defaultInitialServe);
    setRotationSystem(DEFAULT_TEAM_SETTINGS.defaultRotationSystem);
  }

  if (!team) {
    return (
      <div className="settings-workspace">
        <ContextBar label="Settings context" />
        <section className="panel settings-empty">
          <p className="eyebrow">Settings</p>
          <h2>Select a team first</h2>
          <p>Branding and defaults are stored per team. Choose a team in Program setup, then return here.</p>
          <Link className="button button-primary" to="/teams">
            Open Program
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="settings-workspace" style={previewStyle}>
      <ContextBar label="Settings context" />

      <section className="settings-hero panel">
        <div>
          <p className="eyebrow">Team settings</p>
          <h2>{team.name}</h2>
          <p>
            Branding and match defaults for this team. Live Match setup and new Rotation plans use these values.
          </p>
        </div>
        <div className="settings-brand-preview">
          <TeamMark
            className="settings-mark"
            abbreviation={abbreviation || team.abbreviation}
            logoUrl={logoUrl}
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            editable
            inputRef={logoInputRef}
            onPickFile={onLogoFile}
            onClear={logoUrl ? clearLogo : undefined}
          />
          <div>
            <strong>{name || team.name}</strong>
            <small>
              {formatLabel(format)} · sets to {regularTarget} · {SYSTEM_OPTIONS.find((item) => item.id === rotationSystem)?.label}
            </small>
          </div>
        </div>
        {saved && <em className="settings-saved">Saved</em>}
      </section>

      {mediaError && <p className="settings-media-error">{mediaError}</p>}

      <section className="settings-grid">
        <form className="panel settings-card" onSubmit={saveBranding}>
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Branding</p>
              <h3>Team identity</h3>
            </div>
          </div>
          <div className="settings-form-grid">
            <label className="field-wide">
              <span>Team name</span>
              <input value={name} onChange={(event) => setName(event.target.value)} required />
            </label>
            <label>
              <span>Level</span>
              <input value={level} onChange={(event) => setLevel(event.target.value)} />
            </label>
            <label>
              <span>Abbreviation</span>
              <input value={abbreviation} maxLength={4} onChange={(event) => setAbbreviation(event.target.value)} />
            </label>
            <label className="field-wide">
              <span>Home court</span>
              <input value={homeCourt} onChange={(event) => setHomeCourt(event.target.value)} />
            </label>
            <label>
              <span>Primary color</span>
              <input type="color" value={primaryColor} onChange={(event) => setPrimaryColor(event.target.value)} />
            </label>
            <label>
              <span>Secondary color</span>
              <input type="color" value={secondaryColor} onChange={(event) => setSecondaryColor(event.target.value)} />
            </label>
          </div>
          <div className="settings-actions">
            <button className="button button-primary" type="submit">
              Save branding
            </button>
            <Link className="button button-quiet" to="/teams">
              Program setup
            </Link>
          </div>
        </form>

        <form className="panel settings-card" onSubmit={saveDefaults}>
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Defaults</p>
              <h3>Match & rotations</h3>
            </div>
          </div>
          <div className="settings-form-grid">
            <label>
              <span>Match format</span>
              <SelectField
                value={format}
                onChange={(value) => setFormat(value as MatchFormat)}
                options={[
                  { value: 'best-of-5', label: 'Best of 5' },
                  { value: 'best-of-3', label: 'Best of 3' }
                ]}
              />
            </label>
            <label>
              <span>Regular set target</span>
              <SelectField
                value={String(regularTarget)}
                onChange={(value) => setRegularTarget(Number(value))}
                options={SET_TARGET_OPTIONS.map((value) => ({ value: String(value), label: `${value} points` }))}
              />
            </label>
            <label>
              <span>Deciding set target</span>
              <SelectField
                value={String(decidingTarget)}
                onChange={(value) => setDecidingTarget(Number(value))}
                options={DECIDING_TARGET_OPTIONS.map((value) => ({ value: String(value), label: `${value} points` }))}
              />
            </label>
            <label>
              <span>Initial serve</span>
              <SelectField
                value={initialServe}
                onChange={(value) => setInitialServe(value as MatchSide)}
                options={[
                  { value: 'home', label: 'Home serves first' },
                  { value: 'away', label: 'Away serves first' }
                ]}
              />
            </label>
            <label className="field-wide">
              <span>Default rotation system</span>
              <SelectField
                value={rotationSystem}
                onChange={(value) => setRotationSystem(value as RotationSystem)}
                options={SYSTEM_OPTIONS.map((item) => ({ value: item.id, label: item.label }))}
              />
            </label>
            <label className="settings-check field-wide">
              <input type="checkbox" checked={winByTwo} onChange={(event) => setWinByTwo(event.target.checked)} />
              <span>Win by two on set target</span>
            </label>
          </div>
          <div className="settings-actions">
            <button className="button button-primary" type="submit">
              Save defaults
            </button>
            <button className="button button-quiet" type="button" onClick={resetDefaults}>
              Reset to ScoreFlow defaults
            </button>
          </div>
        </form>

        <form className="panel settings-card settings-coach-card" id="coach" onSubmit={saveCoach}>
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Coach profile</p>
              <h3>Your shell identity</h3>
            </div>
          </div>
          <div className="settings-coach-row">
            <button
              className={`settings-coach-avatar${coachPhoto ? ' has-photo' : ''}`}
              type="button"
              aria-label={coachPhoto ? 'Change coach photo' : 'Upload coach photo'}
              onClick={() => coachInputRef.current?.click()}
            >
              {coachPhoto ? <img src={coachPhoto} alt="" /> : <span>{coachInitials || 'RG'}</span>}
              <i>+</i>
            </button>
            <input ref={coachInputRef} className="team-mark-file" type="file" accept="image/*" onChange={onCoachFile} />
            <div className="settings-form-grid settings-coach-fields">
              <label>
                <span>Display name</span>
                <input
                  value={coachName}
                  onChange={(event) => {
                    setCoachName(event.target.value);
                    if (!coachInitials || coachInitials === initialsFromName(coachName, 'RG')) {
                      setCoachInitials(initialsFromName(event.target.value, 'RG'));
                    }
                  }}
                />
              </label>
              <label>
                <span>Title</span>
                <input value={coachTitle} onChange={(event) => setCoachTitle(event.target.value)} />
              </label>
              <div className="settings-coach-actions-row">
                <label className="settings-initials-field">
                  <span>Initials</span>
                  <input
                    value={coachInitials}
                    maxLength={3}
                    onChange={(event) => setCoachInitials(event.target.value.toUpperCase())}
                  />
                </label>
                <div className="settings-coach-inline-actions">
                  <button className="button button-primary" type="submit">
                    Save coach profile
                  </button>
                  {coachPhoto && (
                    <button
                      className="button button-quiet"
                      type="button"
                      onClick={() => {
                        setCoachPhoto('');
                        workspace.updateCoachProfile({ photoUrl: '' });
                        showSaved();
                      }}
                    >
                      Remove photo
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </form>

        <section className="panel settings-card settings-device-card" id="device">
          <div className="panel-heading compact">
            <div>
              <p className="eyebrow">Device & release</p>
              <h3>Install, offline, backup</h3>
            </div>
          </div>
          <div className="settings-device-grid">
            <div className="settings-device-stat">
              <span>Connection</span>
              <strong>{online ? 'Online' : 'Offline'}</strong>
            </div>
            <div className="settings-device-stat">
              <span>Install</span>
              <strong>{installed ? 'Installed PWA' : canInstall ? 'Ready to install' : 'Browser / tab'}</strong>
            </div>
            <div className="settings-device-stat">
              <span>Local storage</span>
              <strong>{formatBytes(storageBytes)}</strong>
            </div>
          </div>
          <p className="settings-device-note">
            ScoreFlow Coach is local-first. Workspace, live match snapshots, practice plans, and rotations save on this
            device. Export a backup before clearing browser data.
          </p>
          <div className="settings-actions">
            <button
              className="button button-primary"
              type="button"
              disabled={!canInstall}
              onClick={() => {
                void promptInstall().then((result) => {
                  if (result === 'accepted') setDeviceFlash('Install started');
                  if (result === 'unavailable') setDeviceError('Install is not available in this browser right now.');
                });
              }}
            >
              {installed ? 'Already installed' : 'Install app'}
            </button>
            <button
              className="button button-quiet"
              type="button"
              onClick={() => {
                downloadBackup();
                setDeviceError('');
                setDeviceFlash('Backup downloaded');
              }}
            >
              Export backup
            </button>
            <button className="button button-quiet" type="button" onClick={() => backupInputRef.current?.click()}>
              Import backup
            </button>
            <input
              ref={backupInputRef}
              className="team-mark-file"
              type="file"
              accept="application/json,.json"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (!file) return;
                void readBackupFile(file)
                  .then((payload) => {
                    if (
                      !window.confirm(
                        'Import this backup? It replaces local ScoreFlow Coach data on this device, then reloads.'
                      )
                    ) {
                      return;
                    }
                    restoreLocalBackup(payload);
                    setDeviceError('');
                    setDeviceFlash('Backup restored — reloading');
                    window.setTimeout(() => window.location.reload(), 500);
                  })
                  .catch((error: unknown) => {
                    setDeviceFlash('');
                    setDeviceError(error instanceof Error ? error.message : 'Could not import backup.');
                  });
              }}
            />
          </div>
          {deviceFlash && <p className="settings-device-flash">{deviceFlash}</p>}
          {deviceError && <p className="settings-device-flash is-error">{deviceError}</p>}
        </section>
      </section>
    </div>
  );
}
