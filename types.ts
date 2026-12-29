export type ClubId = string;

export type LeagueId =
  | 'egypt'
  | 'scotland'
  | 'italy'
  | 'spain'
  | 'england'
  | 'france';

export type SkillKey = 'pace' | 'dribbling' | 'shooting' | 'passing' | 'composure';

export type PlayerPosition = 'ST' | 'LW' | 'CAM' | 'CM';

export type DifficultyLevel = 'easy' | 'medium' | 'hard' | 'legendary';

export type OrientationPref = 'auto' | 'landscape' | 'portrait';

export type PlayMode =
  | 'career_3d'
  | 'manager_3d'
  | 'sky_aerial'
  | 'local_2d'
  | 'two_v_two'
  | 'open_world'
  | 'training';

export type WeeklyPowerId =
  | 'guaranteed_power_shot'
  | 'ertugrul_curve_shot'
  | 'invisible_phase_dribble'
  | 'gk_helpless';

export type SkillVariant =
  | 'default'
  | 'rainbow'
  | 'lane_change'
  | 'elastico'
  | 'auto_tackle';

export type ShotVariant =
  | 'normal'
  | 'finesse_r2'
  | 'power'
  | 'fake'
  | 'lob';

export type PassVariant = 'ground' | 'lofted_cross' | 'driven_rocket';

export type ThroughVariant = 'through' | 'gk_rush' | 'second_defender';

export type LiveEventSpeaker = 'omar' | 'ziad' | 'yahya' | 'marwan' | 'salah';

export interface LiveStoryCue {
  id: number;
  character: LiveEventSpeaker;
  pose: 1 | 2 | 3 | 4 | 5 | 6;
  speakerAr: string;
  lineAr: string;
}

export type GameScreenState =
  | 'story_intro'
  | 'title'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'career'
  | 'open_world'
  | 'local_2d'
  | 'ultimate_team';

export interface PlayerSkills {
  pace: number;       // 1 - 10
  dribbling: number;  // 1 - 10
  shooting: number;   // 1 - 10
  passing: number;    // 1 - 10
  composure: number;  // 1 - 10
}

export interface StoryChoice {
  id: string;
  label: string;
  outcomeText: string;
  effects: {
    skillPoints?: number;
    coachTrust?: number;
    fanHype?: number;
    form?: number;
  };
}

export interface StoryChapter {
  speaker: string;
  speakerRole: string;
  headline: string;
  narrative: string;
  choices: StoryChoice[];
}

export interface ClubEnvironmentConfig {
  skyColor: string;
  fogColor: string;
  fogDensity: number;
  pitchColor: string;
  lineColor: string;
  wallColor: string;
  accentColor: string;
  secondaryColor: string;
  surfaceType:
    | 'asphalt'
    | 'wet_concrete'
    | 'stone_cage'
    | 'turia_turf'
    | 'camp_turf'
    | 'club_stadium'
    | 'biagi_cage'
    | 'beach_sand'
    | 'sky_glass';
  hasRain: boolean;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
}

export interface DefenderWaveConfig {
  chaserCount: number;
  interceptorCount: number;
  tacklerCount: number;
  defenderSpeed: number;
  gkReactionSpeed: number;
}

export interface OpponentFixture {
  nameAr: string;
  kitPrimary: string;
  kitSecondary: string;
}

export interface StageConfig {
  id: string;
  stageIndex: number;
  clubId: ClubId;
  clubNameAr: string;
  clubNameEn: string;
  leagueId: LeagueId;
  cityAr: string;
  arenaNameAr: string;
  chapterTitleAr: string;
  leagueNameAr: string;
  contractValueEuro: number;
  weeklyWageEuro: number;
  jerseyNumber: number;
  kitPrimary: string;
  kitSecondary: string;
  opponentKitPrimary: string;
  opponentKitSecondary: string;
  opponentNameAr: string;
  opponents?: OpponentFixture[];
  matchesRequired: number;
  isTrial?: boolean;
  isSkyAerial?: boolean;
  isBeachStadium?: boolean;
  isGiantTwoVTwo?: boolean;
  targetGoals: number;
  targetSkills: number;
  durationSec: number;
  baseSkillPointReward: number;
  environment: ClubEnvironmentConfig;
  defenders: DefenderWaveConfig;
  story: StoryChapter;
  tacticalTipAr: string;
}

export interface WorldClub {
  id: string;
  nameAr: string;
  nameEn: string;
  leagueId: LeagueId;
  leagueNameAr: string;
  cityAr: string;
  stadiumAr: string;
  kitPrimary: string;
  kitSecondary: string;
  contractValueEuro: number;
  weeklyWageEuro: number;
  difficulty: number; // 1 - 5
}

export interface CareerState {
  playerName: string;
  position: PlayerPosition;
  jerseyNumber: number;
  bootColor: string;
  difficulty: DifficultyLevel;
  orientationPref: OrientationPref;
  introSeen: boolean;
  currentStageIndex: number;
  highestUnlockedStage: number;
  completedStages: string[];
  stageMatchProgress: Record<string, number>; // stageId/worldClubId -> matches won (0..matchesRequired)
  unlockedWorldTransfer: boolean;
  selectedWorldClubId: string | null;
  trophies: string[];
  resolvedStories: Record<string, string>; // stageId -> choiceId
  skills: PlayerSkills;
  skillPoints: number;
  totalGoals: number;
  totalNutmegs: number;
  totalShots: number;
  totalShotsOnTarget: number;
  matchesPlayed: number;
  coachTrust: number; // 0 - 100
  fanHype: number;    // 0 - 100
  form: number;       // 0 - 100
  bestRatings: Record<string, number>;
}

export interface LiveMatchHud {
  goals: number;
  theirGoals: number;
  targetGoals: number;
  skillsCompleted: number;
  targetSkills: number;
  shotsTaken: number;
  shotsOnTarget: number;
  timeRemaining: number;
  stamina: number;        // 0 - 100
  shotCharge: number;     // 0 - 1
  skillCooldown: number;  // seconds remaining
  possessionsLost: number;
  maxPossessionsLost: number;
  streak: number;
  lastEventText: string;
  lastEventTone: 'goal' | 'skill' | 'save' | 'tackle' | 'info';
  pointerLocked: boolean;
  matchNumber: number;
  matchesRequired: number;
  opponentNameAr: string;
  opponentHasBall: boolean;
  teammateHasBall: boolean;
  isManagerMode: boolean;
  isSkyAerial: boolean;
  isGiantTwoVTwo: boolean;
  isElevenVsEleven?: boolean;
  ourTeamCount?: number;
  opponentTeamCount?: number;
  isTrainingMode: boolean;
  isWalkoutActive?: boolean;
  weeklyPowerId: WeeklyPowerId;
  formation: ManagerFormation;
  storyCue: LiveStoryCue | null;
  activeOvr?: number;
  ovrTier?: 'low' | 'mid' | 'high' | 'legend';
  specialPowerTitleAr?: string;
  specialPowerDescAr?: string;
  activePlayerName?: string;
  attackerOvr?: number;
  defenderOvr?: number;
}

export interface MatchSummary {
  stageId: string;
  clubNameAr: string;
  opponentNameAr: string;
  won: boolean;
  draw?: boolean;
  goals: number;
  theirGoals: number;
  targetGoals: number;
  skillsCompleted: number;
  targetSkills: number;
  shotsTaken: number;
  shotsOnTarget: number;
  timeUsed: number;
  rating: number;
  skillPointsEarned: number;
  newMarketValueEuro: number;
  matchNumber: number;
  matchesRequired: number;
  seasonCompleted: boolean;
  unlockedNextStage: boolean;
  unlockedWorldTransfer: boolean;
  finishedBarcelona: boolean;
}

export interface TouchControlsState {
  analogX: number; // -1..1 (left/right steer & strafe)
  analogY: number; // -1..1 (forward/backward; +1 = up)
  sprintHeld: boolean;
  shootPressed: boolean;
  skillTriggered: boolean;
  passTriggered: boolean;
  throughTriggered: boolean;
  queuedSkill: SkillVariant | null;
  queuedShot: ShotVariant | null;
  queuedPass: PassVariant | null;
  queuedThrough: ThroughVariant | null;
}

export type CareerMode = 'player' | 'manager';

export type ManagerPlayerRole = 'GK' | 'DEF' | 'MID' | 'FWD';

export type ManagerFormation = '4-3-3' | '4-4-2' | '4-2-3-1' | '3-5-2';

export type ManagerMentality = 'attacking' | 'balanced' | 'defensive';

export type ManagerFacilityKey = 'stadium' | 'training' | 'academy' | 'medical';

export interface PlayerAttributes6 {
  pace: number;
  shooting: number;
  passing: number;
  dribbling: number;
  defending: number;
  physical: number;
}

export interface ManagerPlayer {
  id: string;
  nameAr: string;
  nameEn?: string;
  role: ManagerPlayerRole;
  age: number;
  ovr: number; // 58 - 96
  priceUsd: number; // Randomized $1,000,000 .. $100,000,000
  nationalityAr: string;
  clubAr?: string;
  isStarter: boolean;
  stats?: PlayerAttributes6;
}

export interface ManagerMatchEvent {
  minute: number;
  textAr: string;
  tone: 'goal' | 'opponent_goal' | 'save' | 'chance' | 'info';
}

export interface ManagerMatchOutcome {
  opponentNameAr: string;
  opponentOvr: number;
  ourGoals: number;
  theirGoals: number;
  won: boolean;
  draw: boolean;
  rewardUsd: number; // $1,000,000,000 on win
  events: ManagerMatchEvent[];
  scorerNames: string[];
}

export interface ManagerCareerState {
  managerName: string;
  clubName: string;
  budgetUsd: number;
  formation: ManagerFormation;
  mentality: ManagerMentality;
  difficulty: DifficultyLevel;
  facilities: Record<ManagerFacilityKey, number>; // Level 1..5
  squad: ManagerPlayer[];
  marketPool: ManagerPlayer[];
  matchesPlayed: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  leaguePoints: number;
  clubTier: number; // 1..5
  lastMatchOutcome: ManagerMatchOutcome | null;
}

export type OpenWorldCamMode = 'companion' | 'chase' | 'workout_3rd';

export type OpenWorldActionKind = 'talk' | 'greet' | 'celebrate' | 'skill';

export type OpenWorldGymExerciseId = 'dumbbells' | 'squats' | 'treadmill';

export type OpenWorldDistrictId =
  | 'central_stadium'
  | 'club_plaza'
  | 'fan_market'
  | 'street_district'
  | 'beach_district'
  | 'grassroots_zone'
  | 'academy_mountain'
  | 'gym_district'
  | 'grand_park';

export interface OpenWorldFriendChatMsg {
  id: string;
  sender: 'user' | 'friend';
  text: string;
  timestamp: number;
}

export interface OpenWorldBookingConfig {
  pitchId: 'biagi_cage' | 'street_cage' | 'grassroots_turf' | 'beach_arena';
  pitchNameAr: string;
  friendNpcId: string;
  friendTeamNameAr: string;
  opponentTeamNameAr: string;
  durationSec: number;
}

export interface LastMatchReport {
  mode: CareerMode;
  stageId: string;
  clubNameAr: string;
  opponentNameAr: string;
  goals: number;
  theirGoals: number;
  won: boolean;
  draw: boolean;
  matchNumber: number;
  matchesRequired: number;
  skillsCompleted: number;
  skillVariantsUsed: SkillVariant[];
  shotVariantsUsed: ShotVariant[];
  teammatePasses: number;
  gkSaves: number;
  lastGoalMinute: number;
  shotsTaken: number;
  shotsOnTarget: number;
  isStarterPromoted: boolean;
  tacticsSummaryAr?: string;
  timestamp: number;
}
