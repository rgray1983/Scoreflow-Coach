import type { CSSProperties, ChangeEvent, RefObject } from 'react';

type TeamMarkProps = {
  abbreviation: string;
  logoUrl?: string;
  primaryColor?: string;
  secondaryColor?: string;
  className?: string;
  editable?: boolean;
  inputRef?: RefObject<HTMLInputElement | null>;
  onPickFile?: (event: ChangeEvent<HTMLInputElement>) => void;
  onClear?: () => void;
  label?: string;
};

export default function TeamMark({
  abbreviation,
  logoUrl = '',
  primaryColor = '#ef3340',
  secondaryColor = '#f4c95d',
  className = '',
  editable = false,
  inputRef,
  onPickFile,
  onClear,
  label = 'Team mark'
}: TeamMarkProps) {
  const style = {
    '--mark-primary': primaryColor,
    '--mark-secondary': secondaryColor
  } as CSSProperties;

  return (
    <span className={`team-mark${logoUrl ? ' has-logo' : ''}${editable ? ' is-editable' : ''}${className ? ` ${className}` : ''}`} style={style} aria-label={label}>
      {logoUrl ? <img src={logoUrl} alt="" /> : <span className="team-mark-text">{abbreviation || 'SF'}</span>}
      {editable && (
        <>
          <button
            className="team-mark-add"
            type="button"
            aria-label={logoUrl ? 'Change team logo' : 'Upload team logo'}
            onClick={() => inputRef?.current?.click()}
          >
            +
          </button>
          <input
            ref={inputRef}
            className="team-mark-file"
            type="file"
            accept="image/*"
            onChange={onPickFile}
          />
          {logoUrl && onClear && (
            <button className="team-mark-clear" type="button" onClick={onClear}>
              Remove logo
            </button>
          )}
        </>
      )}
    </span>
  );
}
