import type { PlayerInput, RosterMembershipInput, TryoutCandidate } from '../../types/workspace';
import { candidateDisplayName } from './model';

export type ConvertCandidateResult = {
  playerInput: PlayerInput;
  rosterInput: Omit<RosterMembershipInput, 'playerId'>;
  alreadyConverted: boolean;
  duplicatePlayerId: string | null;
};

export function findDuplicatePlayerId(
  candidate: TryoutCandidate,
  players: Array<{ id: string; organizationId: string; firstName: string; lastName: string; preferredName: string; archived: boolean }>,
  organizationId: string
): string | null {
  const first = candidate.firstName.trim().toLowerCase();
  const last = candidate.lastName.trim().toLowerCase();
  const match = players.find(
    (player) =>
      !player.archived &&
      player.organizationId === organizationId &&
      player.firstName.trim().toLowerCase() === first &&
      player.lastName.trim().toLowerCase() === last
  );
  return match?.id ?? null;
}

export function buildConvertPlan(input: {
  candidate: TryoutCandidate;
  organizationId: string;
  teamId: string;
  seasonId: string;
  players: Array<{ id: string; organizationId: string; firstName: string; lastName: string; preferredName: string; archived: boolean }>;
  existingRosterPlayerIds: string[];
  jerseyNumber: string;
}): ConvertCandidateResult {
  const { candidate, organizationId, teamId, seasonId, players, existingRosterPlayerIds, jerseyNumber } = input;
  if (candidate.convertedPlayerId) {
    return {
      playerInput: {
        organizationId,
        firstName: candidate.firstName,
        lastName: candidate.lastName,
        preferredName: candidate.preferredName,
        photoUrl: '',
        graduationYear: candidate.graduationYear,
        height: candidate.height,
        dominantHand: 'right',
        primaryPosition: candidate.recommendedPosition || candidate.positionInterest || '',
        secondaryPosition: '',
        notes: candidate.notes
      },
      rosterInput: {
        teamId,
        seasonId,
        jerseyNumber,
        position: abbreviatePosition(candidate.recommendedPosition || candidate.positionInterest),
        status: 'active',
        captain: false,
        libero: (candidate.recommendedPosition || candidate.positionInterest).toLowerCase().includes('libero'),
        starter: false,
        portalVisible: true,
        notes: `Converted from tryout #${candidate.tryoutNumber || '—'} (${candidateDisplayName(candidate)})`
      },
      alreadyConverted: true,
      duplicatePlayerId: candidate.convertedPlayerId
    };
  }

  const duplicatePlayerId = findDuplicatePlayerId(candidate, players, organizationId);
  const playerInput: PlayerInput = {
    organizationId,
    firstName: candidate.firstName.trim(),
    lastName: candidate.lastName.trim(),
    preferredName: candidate.preferredName.trim(),
    photoUrl: '',
    graduationYear: candidate.graduationYear.trim(),
    height: candidate.height.trim(),
    dominantHand: 'right',
    primaryPosition: candidate.recommendedPosition || candidate.positionInterest || '',
    secondaryPosition: '',
    notes: [candidate.notes.trim(), candidate.evaluationNotes.trim() ? `Tryout notes: ${candidate.evaluationNotes.trim()}` : '']
      .filter(Boolean)
      .join('\n')
  };

  return {
    playerInput,
    rosterInput: {
      teamId,
      seasonId,
      jerseyNumber: jerseyNumber.trim() || candidate.tryoutNumber || '',
      position: abbreviatePosition(candidate.recommendedPosition || candidate.positionInterest),
      status: 'active',
      captain: false,
      libero: (candidate.recommendedPosition || candidate.positionInterest).toLowerCase().includes('libero'),
      starter: false,
      portalVisible: true,
      notes: `Converted from tryout #${candidate.tryoutNumber || '—'}`
    },
    alreadyConverted: false,
    duplicatePlayerId:
      duplicatePlayerId && existingRosterPlayerIds.includes(duplicatePlayerId) ? duplicatePlayerId : duplicatePlayerId
  };
}

function abbreviatePosition(value: string): string {
  const normalized = value.trim().toLowerCase();
  if (normalized.includes('outside')) return 'OH';
  if (normalized.includes('middle')) return 'MB';
  if (normalized.includes('opposite')) return 'OPP';
  if (normalized.includes('setter')) return 'S';
  if (normalized.includes('libero')) return 'L';
  if (normalized.includes('defensive')) return 'DS';
  return value.trim().slice(0, 3).toUpperCase() || '';
}
