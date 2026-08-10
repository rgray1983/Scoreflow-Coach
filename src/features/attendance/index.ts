import type {
  AttendanceStatus,
  AvailabilityStatus,
  EventAttendance,
  EventAvailability,
  Player,
  RosterMembership
} from '../../types/workspace';

export const AVAILABILITY_OPTIONS: { id: AvailabilityStatus; label: string; short: string }[] = [
  { id: 'going', label: 'Going', short: 'In' },
  { id: 'maybe', label: 'Maybe', short: '?' },
  { id: 'out', label: 'Out', short: 'Out' },
  { id: 'unknown', label: 'Unknown', short: '—' }
];

export const ATTENDANCE_OPTIONS: { id: AttendanceStatus; label: string; short: string }[] = [
  { id: 'present', label: 'Present', short: 'Here' },
  { id: 'late', label: 'Late', short: 'Late' },
  { id: 'absent', label: 'Absent', short: 'Abs' },
  { id: 'excused', label: 'Excused', short: 'Exc' },
  { id: 'unknown', label: 'Unknown', short: '—' }
];

export type RosterPlayerRow = {
  playerId: string;
  name: string;
  jersey: string;
  position: string;
  seasonStatus: RosterMembership['status'];
  starter: boolean;
  libero: boolean;
};

export type AvailabilitySummary = {
  total: number;
  going: number;
  maybe: number;
  out: number;
  unknown: number;
  responded: number;
};

export type AttendanceSummary = {
  total: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  unknown: number;
  checkedIn: number;
};

export function buildRosterRows(
  memberships: RosterMembership[],
  players: Player[],
  teamId: string,
  seasonId: string
): RosterPlayerRow[] {
  return memberships
    .filter((item) => item.teamId === teamId && item.seasonId === seasonId)
    .map((membership) => {
      const player = players.find((item) => item.id === membership.playerId && !item.archived);
      if (!player) return null;
      return {
        playerId: player.id,
        name: `${player.preferredName || player.firstName} ${player.lastName}`.trim(),
        jersey: membership.jerseyNumber || '—',
        position: membership.position || player.primaryPosition || '—',
        seasonStatus: membership.status,
        starter: membership.starter,
        libero: membership.libero
      } satisfies RosterPlayerRow;
    })
    .filter((row): row is RosterPlayerRow => row !== null)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function availabilityForEvent(
  records: EventAvailability[],
  eventId: string
): Map<string, EventAvailability> {
  const map = new Map<string, EventAvailability>();
  for (const record of records) {
    if (record.eventId === eventId) map.set(record.playerId, record);
  }
  return map;
}

export function attendanceForEvent(
  records: EventAttendance[],
  eventId: string
): Map<string, EventAttendance> {
  const map = new Map<string, EventAttendance>();
  for (const record of records) {
    if (record.eventId === eventId) map.set(record.playerId, record);
  }
  return map;
}

export function summarizeAvailability(
  roster: RosterPlayerRow[],
  byPlayer: Map<string, EventAvailability>
): AvailabilitySummary {
  const summary: AvailabilitySummary = {
    total: roster.length,
    going: 0,
    maybe: 0,
    out: 0,
    unknown: 0,
    responded: 0
  };
  for (const row of roster) {
    const status = byPlayer.get(row.playerId)?.status ?? 'unknown';
    summary[status] += 1;
    if (status !== 'unknown') summary.responded += 1;
  }
  return summary;
}

export function summarizeAttendance(
  roster: RosterPlayerRow[],
  byPlayer: Map<string, EventAttendance>
): AttendanceSummary {
  const summary: AttendanceSummary = {
    total: roster.length,
    present: 0,
    late: 0,
    absent: 0,
    excused: 0,
    unknown: 0,
    checkedIn: 0
  };
  for (const row of roster) {
    const status = byPlayer.get(row.playerId)?.status ?? 'unknown';
    summary[status] += 1;
    if (status === 'present' || status === 'late') summary.checkedIn += 1;
  }
  return summary;
}

export function availabilityToAttendance(status: AvailabilityStatus): AttendanceStatus {
  switch (status) {
    case 'going':
      return 'present';
    case 'out':
      return 'absent';
    case 'maybe':
    case 'unknown':
    default:
      return 'unknown';
  }
}

export function formatAvailabilityCounts(summary: AvailabilitySummary): string {
  if (summary.total === 0) return 'No roster';
  if (summary.responded === 0) return `${summary.total} unknown`;
  return `${summary.going} in · ${summary.out} out · ${summary.maybe}?`;
}

export function formatAttendanceCounts(summary: AttendanceSummary): string {
  if (summary.total === 0) return 'No roster';
  return `${summary.checkedIn}/${summary.total} here`;
}
