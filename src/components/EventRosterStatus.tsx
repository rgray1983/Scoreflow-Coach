import {
  ATTENDANCE_OPTIONS,
  AVAILABILITY_OPTIONS,
  type RosterPlayerRow
} from '../features/attendance';
import type { AttendanceStatus, AvailabilityStatus } from '../types/workspace';

type AvailabilityProps = {
  mode: 'availability';
  roster: RosterPlayerRow[];
  valueFor: (playerId: string) => AvailabilityStatus;
  onChange: (playerId: string, status: AvailabilityStatus) => void;
};

type AttendanceProps = {
  mode: 'attendance';
  roster: RosterPlayerRow[];
  valueFor: (playerId: string) => AttendanceStatus;
  onChange: (playerId: string, status: AttendanceStatus) => void;
};

type Props = AvailabilityProps | AttendanceProps;

export default function EventRosterStatus(props: Props) {
  const options = props.mode === 'availability' ? AVAILABILITY_OPTIONS : ATTENDANCE_OPTIONS;

  if (props.roster.length === 0) {
    return <p className="event-status-empty">Add roster players to track who’s coming.</p>;
  }

  return (
    <ul className="event-status-list" aria-label={props.mode === 'availability' ? 'Availability' : 'Attendance'}>
      {props.roster.map((row) => {
        const value = props.valueFor(row.playerId);
        return (
          <li className="event-status-row" key={row.playerId}>
            <div className="event-status-player">
              <strong>
                #{row.jersey} {row.name}
              </strong>
              <small>
                {row.position}
                {row.starter ? ' · starter' : ''}
                {row.libero ? ' · libero' : ''}
                {row.seasonStatus !== 'active' ? ` · ${row.seasonStatus}` : ''}
              </small>
            </div>
            <div className="event-status-toggles" role="group" aria-label={`${row.name} status`}>
              {options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={value === option.id ? 'is-selected' : undefined}
                  aria-pressed={value === option.id}
                  onClick={() => {
                    if (props.mode === 'availability') {
                      props.onChange(row.playerId, option.id as AvailabilityStatus);
                    } else {
                      props.onChange(row.playerId, option.id as AttendanceStatus);
                    }
                  }}
                >
                  {option.short}
                </button>
              ))}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
