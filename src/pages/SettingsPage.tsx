import { useEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import ContextBar from '../components/ContextBar';
import SelectField from '../components/SelectField';
import { useWorkspace } from '../context/WorkspaceContext';
import {
  DECIDING_TARGET_OPTIONS,
  DEFAULT_TEAM_SETTINGS,
  SET_TARGET_OPTIONS,
  formatLabel,
  hydrateTeam
} from '../features/settings';
import { SYSTEM_OPTIONS, type RotationSystem } from '../features/rotation-studio';
import type { MatchFormat, MatchSide } from '../types/workspace';

export default function SettingsPage() {
  const workspace = useWorkspace();
  const team = workspace.activeTeam;
  const [saved, setSaved] = useState(false);

  const [name, setName] = useState('');
  const [level, setLevel] = useState('');
  const [abbreviation, setAbbreviation] = useState('');
  const [homeCourt, setHomeCourt] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#ef3340');
  const [secondaryColor, setSecondaryColor] = useState('#f4c95d');
  const [format, setFormat] = useState<MatchFormat>(DEFAULT_TEAM_SETTINGS.defaultMatchFormat);
  const [regularTarget, setRegularTarget] = useState(DEFAULT_TEAM_SETTINGS.defaultRegularSetTarget);
  const [decidingTarget, setDecidingTarget] = useState(DEFAULT_TEAM_SETTINGS.defaultDecidingSetTarget);
  const [winByTwo, setWinByTwo] = useState(DEFAULT_TEAM_SETTINGS.defaultWinByTwo);
  const [initialServe, setInitialServe] = useState<MatchSide>(DEFAULT_TEAM_SETTINGS.defaultInitialServe);
  const [rotationSystem, setRotationSystem] = useState<RotationSystem>(DEFAULT_TEAM_SETTINGS.defaultRotationSystem);

  useEffect(() => {
    if (!team) return;
    const hydrated = hydrateTeam(team);
    setName(hydrated.name);
    setLevel(hydrated.level);
    setAbbreviation(hydrated.abbreviation);
    setHomeCourt(hydrated.homeCourt);
    setPrimaryColor(hydrated.primaryColor);
    setSecondaryColor(hydrated.secondaryColor);
    setFormat(hydrated.defaultMatchFormat);
    setRegularTarget(hydrated.defaultRegularSetTarget);
    setDecidingTarget(hydrated.defaultDecidingSetTarget);
    setWinByTwo(hydrated.defaultWinByTwo);
    setInitialServe(hydrated.defaultInitialServe);
    setRotationSystem(hydrated.defaultRotationSystem);
  }, [team]);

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

  function saveBranding(event: FormEvent) {
    event.preventDefault();
    if (!team) return;
    workspace.updateTeam(team.id, {
      name: name.trim() || team.name,
      level: level.trim(),
      abbreviation: abbreviation.trim().toUpperCase().slice(0, 4) || team.abbreviation,
      homeCourt: homeCourt.trim(),
      primaryColor,
      secondaryColor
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
        <div className="settings-brand-preview" aria-hidden="true">
          <span className="settings-mark">{abbreviation || team.abbreviation}</span>
          <div>
            <strong>{name || team.name}</strong>
            <small>
              {formatLabel(format)} · sets to {regularTarget} · {SYSTEM_OPTIONS.find((item) => item.id === rotationSystem)?.label}
            </small>
          </div>
        </div>
        {saved && <em className="settings-saved">Saved</em>}
      </section>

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
      </section>
    </div>
  );
}
