export type OrganizationType = 'school' | 'club' | 'independent';
export type SeasonStatus = 'active' | 'upcoming' | 'completed' | 'archived';
export type PlayerStatus = 'active' | 'limited' | 'injured' | 'away' | 'inactive' | 'graduated' | 'guest';
export type DominantHand = 'right' | 'left' | 'ambidextrous';
export type ScheduleEventType = 'match' | 'practice' | 'tournament' | 'scrimmage' | 'team-event' | 'tryout';
export type ScheduleEventStatus = 'draft' | 'scheduled' | 'changed' | 'cancelled' | 'completed';
export type ScheduleLocationType = 'home' | 'away' | 'neutral';
export type MatchFormat = 'best-of-3' | 'best-of-5';
export type MatchStatus = 'setup' | 'live' | 'completed';
export type MatchSide = 'home' | 'away';
export type TryoutSessionStatus = 'draft' | 'open' | 'evaluating' | 'closed';
export type TryoutDecision = 'pending' | 'accepted' | 'waitlist' | 'declined';
export type TryoutRecommendation = '' | 'strong-yes' | 'yes' | 'maybe' | 'no';
export type AvailabilityStatus = 'going' | 'maybe' | 'out' | 'unknown';
export type AttendanceStatus = 'present' | 'late' | 'absent' | 'excused' | 'unknown';

export type TeamPortalSettings = {
  shareSchedule: boolean;
  shareResults: boolean;
  shareStats: boolean;
  shareRecord: boolean;
  intro: string;
};

export type Organization = { id:string; name:string; type:OrganizationType; city:string; state:string; archived:boolean; createdAt:string };
export type Team = {
  id: string;
  organizationId: string;
  name: string;
  level: string;
  abbreviation: string;
  primaryColor: string;
  secondaryColor: string;
  homeCourt: string;
  logoUrl: string;
  archived: boolean;
  createdAt: string;
  defaultMatchFormat: MatchFormat;
  defaultRegularSetTarget: number;
  defaultDecidingSetTarget: number;
  defaultWinByTwo: boolean;
  defaultInitialServe: MatchSide;
  defaultRotationSystem: '4-2' | '5-1' | '5-1-no-libero' | '6-2' | '6-2-no-libero' | 'custom';
  portalSettings: TeamPortalSettings;
};
export type Season = { id:string; teamId:string; name:string; startDate:string; endDate:string; status:SeasonStatus; archived:boolean; createdAt:string };
export type Player = { id:string; organizationId:string; firstName:string; lastName:string; preferredName:string; photoUrl:string; graduationYear:string; height:string; dominantHand:DominantHand; primaryPosition:string; secondaryPosition:string; notes:string; archived:boolean; createdAt:string };
export type RosterMembership = {
  id: string;
  playerId: string;
  teamId: string;
  seasonId: string;
  jerseyNumber: string;
  position: string;
  status: PlayerStatus;
  captain: boolean;
  libero: boolean;
  starter: boolean;
  portalVisible: boolean;
  notes: string;
  createdAt: string;
};
export type ScheduleEvent = { id:string; teamId:string; seasonId:string; type:ScheduleEventType; title:string; date:string; startTime:string; arrivalTime:string; endTime:string; opponent:string; locationType:ScheduleLocationType; venue:string; address:string; court:string; travelNotes:string; notes:string; status:ScheduleEventStatus; createdAt:string; updatedAt:string };

export type MatchSetRecord = { number:number; homeScore:number; awayScore:number; winner:MatchSide | ''; completedAt:string };
export type MatchEventRecord = {
  id:string;
  kind:string;
  label:string;
  at:string;
  atIso:string;
  setNumber:number;
  homeScore:number;
  awayScore:number;
  playerId:string;
  side:MatchSide | '';
};
export type MatchRuntimeSnapshot = {
  homeScore:number;
  awayScore:number;
  set:number;
  homeSets:number;
  awaySets:number;
  serving:MatchSide;
  rotation:number;
  courtIds:string[];
  benchIds:string[];
  positions:Record<string,{x:number;y:number}>;
  homeTimeouts:number;
  awayTimeouts:number;
  liberoOnCourt:boolean;
  liberoReplacedPlayerId:string;
  selectedPlayerId:string;
  phase:'playing' | 'set-complete' | 'match-complete';
  pendingSetWinner:MatchSide | '';
  completed:boolean;
  winner:MatchSide | '';
};
export type MatchRecord = {
  id:string;
  scheduleEventId:string;
  teamId:string;
  seasonId:string;
  opponent:string;
  locationType:ScheduleLocationType;
  format:MatchFormat;
  regularSetTarget:number;
  decidingSetTarget:number;
  winByTwo:boolean;
  initialServe:MatchSide;
  startingPlayerIds:string[];
  liberoPlayerId:string;
  rotationPlanId?:string;
  rotationPlanName?:string;
  rotationSystem?:string;
  status:MatchStatus;
  sets:MatchSetRecord[];
  events:MatchEventRecord[];
  runtime?:MatchRuntimeSnapshot;
  coachNotes:string;
  winner:MatchSide | '';
  startedAt:string;
  completedAt:string;
  updatedAt:string;
};

export type TryoutSession = {
  id: string;
  teamId: string;
  seasonId: string;
  scheduleEventId: string;
  title: string;
  date: string;
  startTime: string;
  venue: string;
  capacity: number;
  status: TryoutSessionStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
};

export type TryoutCandidate = {
  id: string;
  sessionId: string;
  firstName: string;
  lastName: string;
  preferredName: string;
  graduationYear: string;
  height: string;
  positionInterest: string;
  notes: string;
  tryoutNumber: string;
  checkedIn: boolean;
  decision: TryoutDecision;
  recommendation: TryoutRecommendation;
  recommendedPosition: string;
  ratings: Record<string, number>;
  evaluationNotes: string;
  convertedPlayerId: string;
  createdAt: string;
  updatedAt: string;
};

export type EventAvailability = {
  id: string;
  eventId: string;
  playerId: string;
  status: AvailabilityStatus;
  note: string;
  updatedAt: string;
};

export type EventAttendance = {
  id: string;
  eventId: string;
  playerId: string;
  status: AttendanceStatus;
  note: string;
  updatedAt: string;
};

export type WorkspaceData = {
  organizations: Organization[];
  teams: Team[];
  seasons: Season[];
  players: Player[];
  rosterMemberships: RosterMembership[];
  scheduleEvents: ScheduleEvent[];
  matches: MatchRecord[];
  tryoutSessions: TryoutSession[];
  tryoutCandidates: TryoutCandidate[];
  eventAvailability: EventAvailability[];
  eventAttendance: EventAttendance[];
  activeOrganizationId: string;
  activeTeamId: string;
  activeSeasonId: string;
  coachProfile: {
    displayName: string;
    title: string;
    photoUrl: string;
    initials: string;
  };
};
export type OrganizationInput = Pick<Organization,'name'|'type'|'city'|'state'>;
export type TeamInput = Pick<Team, 'organizationId' | 'name' | 'level' | 'abbreviation' | 'primaryColor' | 'secondaryColor' | 'homeCourt'> & {
  logoUrl?: string;
};
export type TeamUpdateInput = Partial<Omit<Team, 'id' | 'createdAt' | 'archived'>>;
export type CoachProfileInput = Partial<WorkspaceData['coachProfile']>;
export type SeasonInput = Pick<Season,'teamId'|'name'|'startDate'|'endDate'|'status'>;
export type PlayerInput = Pick<Player,'organizationId'|'firstName'|'lastName'|'preferredName'|'photoUrl'|'graduationYear'|'height'|'dominantHand'|'primaryPosition'|'secondaryPosition'|'notes'>;
export type RosterMembershipInput = Pick<
  RosterMembership,
  'playerId' | 'teamId' | 'seasonId' | 'jerseyNumber' | 'position' | 'status' | 'captain' | 'libero' | 'starter' | 'portalVisible' | 'notes'
>;
export type ScheduleEventInput = Pick<ScheduleEvent,'teamId'|'seasonId'|'type'|'title'|'date'|'startTime'|'arrivalTime'|'endTime'|'opponent'|'locationType'|'venue'|'address'|'court'|'travelNotes'|'notes'|'status'>;
export type MatchInput = Pick<MatchRecord,'scheduleEventId'|'teamId'|'seasonId'|'opponent'|'locationType'|'format'|'regularSetTarget'|'decidingSetTarget'|'winByTwo'|'initialServe'|'startingPlayerIds'|'liberoPlayerId'> & {
  rotationPlanId?: string;
  rotationPlanName?: string;
  rotationSystem?: string;
};
export type TryoutSessionInput = Pick<TryoutSession, 'teamId' | 'seasonId' | 'scheduleEventId' | 'title' | 'date' | 'startTime' | 'venue' | 'capacity' | 'status' | 'notes'>;
export type TryoutCandidateInput = Pick<
  TryoutCandidate,
  | 'sessionId'
  | 'firstName'
  | 'lastName'
  | 'preferredName'
  | 'graduationYear'
  | 'height'
  | 'positionInterest'
  | 'notes'
  | 'tryoutNumber'
  | 'checkedIn'
  | 'decision'
  | 'recommendation'
  | 'recommendedPosition'
  | 'ratings'
  | 'evaluationNotes'
  | 'convertedPlayerId'
>;
export type EventAvailabilityInput = Pick<EventAvailability, 'eventId' | 'playerId' | 'status' | 'note'>;
export type EventAttendanceInput = Pick<EventAttendance, 'eventId' | 'playerId' | 'status' | 'note'>;
export type TeamPortalSettingsInput = Partial<TeamPortalSettings>;