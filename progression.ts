import { POSITION_DEFINITIONS, PositionDefinition, STAGES } from './clubs';
import {
  CareerState,
  DifficultyLevel,
  MatchSummary,
  OpenWorldBookingConfig,
  OpenWorldGymExerciseId,
  OpponentFixture,
  OrientationPref,
  PlayerPosition,
  PlayerSkills,
  ShotVariant,
  SkillKey,
  SkillVariant,
  StageConfig,
  StoryChoice,
} from './types';
import { WORLD_CLUBS, buildWorldClubStage, getWorldClubById } from './worldClubs';

export const CAREER_STORAGE_KEY = 'street_to_camp_nou_career_v2';

export interface GameplayModifiers {
  walkSpeed: number;
  sprintSpeed: number;
  shotPowerMin: number;
  shotPowerMax: number;
  shotSpreadRad: number;
  nutmegRadius: number;
  skillCooldownSec: number;
  staminaDrainPerSec: number;
  staminaRegenPerSec: number;
  dribbleSnap: number;
}

export function getPositionDefinition(pos: PlayerPosition): PositionDefinition {
  return (
    POSITION_DEFINITIONS.find((p) => p.code === pos) ?? POSITION_DEFINITIONS[0]
  );
}

export function createInitialCareerState(
  playerName = 'أحمد المصري',
  position: PlayerPosition = 'ST',
): CareerState {
  const posDef = getPositionDefinition(position);
  return {
    playerName,
    position,
    jerseyNumber: 10,
    bootColor: '#FACC15',
    difficulty: 'medium',
    orientationPref: 'auto',
    introSeen: false,
    currentStageIndex: 0,
    highestUnlockedStage: 0,
    completedStages: [],
    stageMatchProgress: {},
    unlockedWorldTransfer: false,
    selectedWorldClubId: null,
    trophies: [],
    resolvedStories: {},
    skills: { ...posDef.baseSkills },
    skillPoints: 2,
    totalGoals: 0,
    totalNutmegs: 0,
    totalShots: 0,
    totalShotsOnTarget: 0,
    matchesPlayed: 0,
    coachTrust: 55,
    fanHype: 40,
    form: 75,
    bestRatings: {},
  };
}

export function getActiveStage(career: CareerState): StageConfig {
  if (career.selectedWorldClubId) {
    const wc = getWorldClubById(career.selectedWorldClubId);
    if (wc) {
      return buildWorldClubStage(wc);
    }
  }
  return STAGES[career.currentStageIndex] ?? STAGES[0];
}

export function getStageProgressCount(
  career: CareerState,
  stageId: string,
): number {
  return Math.max(0, career.stageMatchProgress[stageId] ?? 0);
}

export function getCurrentMatchNumber(
  career: CareerState,
  stage: StageConfig,
): number {
  const wonMatches = getStageProgressCount(career, stage.id);
  return Math.min(stage.matchesRequired, wonMatches + 1);
}

export function getActiveOpponent(
  stage: StageConfig,
  matchNumber: number,
): OpponentFixture {
  if (stage.opponents && stage.opponents.length > 0) {
    const idx = Math.max(0, matchNumber - 1) % stage.opponents.length;
    return stage.opponents[idx];
  }
  return {
    nameAr: stage.opponentNameAr,
    kitPrimary: stage.opponentKitPrimary,
    kitSecondary: stage.opponentKitSecondary,
  };
}

export function markIntroSeen(
  state: CareerState,
  playerName?: string,
  position?: PlayerPosition,
): CareerState {
  let next = {
    ...state,
    introSeen: true,
    playerName:
      playerName && playerName.trim().length > 0
        ? playerName.trim()
        : state.playerName,
  };
  if (position && position !== state.position) {
    next = selectPlayerPosition(next, position);
  }
  return next;
}

export function updateLockerCustomization(
  state: CareerState,
  updates: {
    playerName?: string;
    position?: PlayerPosition;
    jerseyNumber?: number;
    bootColor?: string;
  },
): CareerState {
  let next = { ...state };
  if (updates.playerName !== undefined) {
    const trimmed = updates.playerName.trim();
    if (trimmed.length > 0) {
      next.playerName = trimmed;
    }
  }
  if (updates.jerseyNumber !== undefined) {
    next.jerseyNumber = Math.max(1, Math.min(99, Math.round(updates.jerseyNumber)));
  }
  if (updates.bootColor !== undefined && updates.bootColor.trim()) {
    next.bootColor = updates.bootColor;
  }
  if (updates.position && updates.position !== next.position) {
    next = selectPlayerPosition(next, updates.position);
  }
  return next;
}

export function setDifficultyPreference(
  state: CareerState,
  difficulty: DifficultyLevel,
): CareerState {
  return { ...state, difficulty };
}

export function setOrientationPreference(
  state: CareerState,
  orientationPref: OrientationPref,
): CareerState {
  return { ...state, orientationPref };
}

export function selectCareerStage(
  state: CareerState,
  stageIndex: number,
): CareerState {
  if (stageIndex > state.highestUnlockedStage) return state;
  return {
    ...state,
    selectedWorldClubId: null,
    currentStageIndex: Math.max(0, Math.min(STAGES.length - 1, stageIndex)),
  };
}

export function transferToWorldClub(
  state: CareerState,
  worldClubId: string,
): CareerState {
  if (!state.unlockedWorldTransfer) return state;
  const club = getWorldClubById(worldClubId);
  if (!club) return state;
  return {
    ...state,
    selectedWorldClubId: club.id,
  };
}

export function selectPlayerPosition(
  state: CareerState,
  position: PlayerPosition,
): CareerState {
  const posDef = getPositionDefinition(position);
  const isFreshCareer =
    state.matchesPlayed === 0 &&
    state.completedStages.length === 0 &&
    state.skillPoints === 2 &&
    Object.keys(state.resolvedStories).length === 0;

  return {
    ...state,
    position,
    skills: isFreshCareer ? { ...posDef.baseSkills } : state.skills,
  };
}

export function calculateOverallRating(skills: PlayerSkills): number {
  const avg =
    (skills.pace +
      skills.dribbling +
      skills.shooting +
      skills.passing +
      skills.composure) /
    5;
  // Scale 1..10 -> 60..96 OVR
  return Math.round(56 + avg * 4);
}

export function getSkillUpgradeCost(currentLevel: number): number {
  if (currentLevel >= 10) return Infinity;
  if (currentLevel <= 3) return 1;
  if (currentLevel <= 6) return 2;
  return 3;
}

export function canUpgradeSkill(state: CareerState, key: SkillKey): boolean {
  const current = state.skills[key];
  const cost = getSkillUpgradeCost(current);
  return current < 10 && state.skillPoints >= cost;
}

export function upgradeSkill(state: CareerState, key: SkillKey): CareerState {
  const current = state.skills[key];
  const cost = getSkillUpgradeCost(current);
  if (current >= 10 || state.skillPoints < cost) {
    return state;
  }
  return {
    ...state,
    skillPoints: state.skillPoints - cost,
    skills: {
      ...state.skills,
      [key]: current + 1,
    },
  };
}

export function getPhysicsModifiers(skills: PlayerSkills): GameplayModifiers {
  const p = skills.pace - 1;
  const d = skills.dribbling - 1;
  const s = skills.shooting - 1;
  const pass = skills.passing - 1;
  const c = skills.composure - 1;

  return {
    walkSpeed: 6.2 + p * 0.25,
    sprintSpeed: 9.2 + p * 0.42,
    shotPowerMin: 15 + s * 0.7,
    shotPowerMax: 28 + s * 1.35,
    shotSpreadRad: Math.max(0.015, 0.095 - s * 0.008),
    nutmegRadius: 2.5 + d * 0.18,
    skillCooldownSec: Math.max(1.5, 3.6 - pass * 0.22),
    staminaDrainPerSec: Math.max(10, 22 - c * 1.1),
    staminaRegenPerSec: 15 + c * 1.3,
    dribbleSnap: 10 + d * 1.1,
  };
}

export function applyStoryChoice(
  state: CareerState,
  stageId: string,
  choice: StoryChoice,
): CareerState {
  if (state.resolvedStories[stageId]) {
    return state;
  }
  const clamp100 = (n: number) => Math.max(0, Math.min(100, n));
  return {
    ...state,
    resolvedStories: {
      ...state.resolvedStories,
      [stageId]: choice.id,
    },
    skillPoints: state.skillPoints + (choice.effects.skillPoints ?? 0),
    coachTrust: clamp100(state.coachTrust + (choice.effects.coachTrust ?? 0)),
    fanHype: clamp100(state.fanHype + (choice.effects.fanHype ?? 0)),
    form: clamp100(state.form + (choice.effects.form ?? 0)),
  };
}

export interface RawMatchResult {
  goals: number;
  theirGoals?: number;
  skillsCompleted: number;
  shotsTaken: number;
  shotsOnTarget: number;
  possessionsLost: number;
  timeUsed: number;
  abortedByTackles: boolean;
  skillVariantsUsed?: SkillVariant[];
  shotVariantsUsed?: ShotVariant[];
  teammatePasses?: number;
  gkSaves?: number;
  lastGoalMinute?: number;
}

export function evaluateMatchOutcome(
  career: CareerState,
  stage: StageConfig,
  raw: RawMatchResult,
): { nextCareer: CareerState; summary: MatchSummary } {
  const prevProgress = getStageProgressCount(career, stage.id);
  const matchNumber = Math.min(stage.matchesRequired, prevProgress + 1);
  const opponent = getActiveOpponent(stage, matchNumber);
  const theirGoals = Math.max(0, raw.theirGoals ?? 0);

  const goalTargetMet = raw.goals >= stage.targetGoals;
  const skillBonusMet = raw.skillsCompleted >= stage.targetSkills;
  // Trial matches win immediately on 1 goal; standard 2:30 matches win by outscoring the opponent!
  const won = stage.isTrial
    ? !raw.abortedByTackles && goalTargetMet
    : !raw.abortedByTackles && goalTargetMet && raw.goals > theirGoals;
  const draw = !stage.isTrial && !raw.abortedByTackles && raw.goals === theirGoals;

  const accuracy =
    raw.shotsTaken > 0 ? raw.shotsOnTarget / raw.shotsTaken : 0.5;
  const goalRatio = Math.min(1.4, raw.goals / Math.max(1, stage.targetGoals));
  const skillRatio = Math.min(
    1.3,
    raw.skillsCompleted / Math.max(1, stage.targetSkills),
  );
  const rawRating =
    5.4 +
    goalRatio * 2.5 +
    skillRatio * 1.1 +
    accuracy * 1.0 -
    theirGoals * 0.45 -
    raw.possessionsLost * 0.25;
  const rating = Number(
    Math.max(4.5, Math.min(10.0, rawRating)).toFixed(1),
  );

  const nextProgress = won
    ? Math.min(stage.matchesRequired, prevProgress + 1)
    : prevProgress;
  const stageMatchProgress = {
    ...career.stageMatchProgress,
    [stage.id]: nextProgress,
  };

  const seasonCompleted =
    won && nextProgress >= stage.matchesRequired && prevProgress < stage.matchesRequired;
  const alreadyCompleted = career.completedStages.includes(stage.id);

  const skillPointsEarned = won
    ? (seasonCompleted ? stage.baseSkillPointReward + 2 : 1) +
      (skillBonusMet || rating >= 8.5 ? 1 : 0)
    : 1; // Always grant 1 training point so players can upgrade and retry

  const completedStages =
    won && nextProgress >= stage.matchesRequired && !alreadyCompleted
      ? [...career.completedStages, stage.id]
      : career.completedStages;

  const isCoreStoryStage = stage.stageIndex < STAGES.length && !career.selectedWorldClubId;
  const nextStageIdx = stage.stageIndex + 1;
  const unlockedNextStage =
    isCoreStoryStage &&
    won &&
    nextProgress >= stage.matchesRequired &&
    nextStageIdx < STAGES.length &&
    nextStageIdx > career.highestUnlockedStage;

  const highestUnlockedStage =
    isCoreStoryStage && won && nextProgress >= stage.matchesRequired
      ? Math.min(
          STAGES.length - 1,
          Math.max(career.highestUnlockedStage, nextStageIdx),
        )
      : career.highestUnlockedStage;

  const finishedBarcelona =
    won && stage.id === 'barcelona' && nextProgress >= stage.matchesRequired;
  const unlockedWorldTransfer =
    career.unlockedWorldTransfer || finishedBarcelona;

  const trophies = [...career.trophies];
  if (seasonCompleted && !stage.isTrial) {
    const trophyName =
      stage.id === 'barcelona'
        ? 'بطل كامب نو وأوروبا — برشلونة'
        : `بطل ${stage.leagueNameAr} — ${stage.clubNameAr}`;
    if (!trophies.includes(trophyName)) {
      trophies.push(trophyName);
    }
  }

  const prevBest = career.bestRatings[stage.id] ?? 0;
  const bestRatings = {
    ...career.bestRatings,
    [stage.id]: Math.max(prevBest, rating),
  };

  const nextCareer: CareerState = {
    ...career,
    highestUnlockedStage,
    completedStages,
    stageMatchProgress,
    unlockedWorldTransfer,
    trophies,
    skillPoints: career.skillPoints + skillPointsEarned,
    totalGoals: career.totalGoals + raw.goals,
    totalNutmegs: career.totalNutmegs + raw.skillsCompleted,
    totalShots: career.totalShots + raw.shotsTaken,
    totalShotsOnTarget: career.totalShotsOnTarget + raw.shotsOnTarget,
    matchesPlayed: career.matchesPlayed + 1,
    coachTrust: Math.max(
      0,
      Math.min(100, career.coachTrust + (won ? 6 : -2)),
    ),
    fanHype: Math.max(
      0,
      Math.min(100, career.fanHype + (won ? 8 : 2) + raw.skillsCompleted * 2),
    ),
    bestRatings,
  };

  const valuationAnchor = career.selectedWorldClubId
    ? stage.contractValueEuro
    : STAGES[highestUnlockedStage].contractValueEuro;
  const ovrMultiplier =
    1 + (calculateOverallRating(nextCareer.skills) - 64) * 0.018;
  const newMarketValueEuro =
    Math.round((valuationAnchor * ovrMultiplier) / 1000) * 1000;

  return {
    nextCareer,
    summary: {
      stageId: stage.id,
      clubNameAr: stage.clubNameAr,
      opponentNameAr: opponent.nameAr,
      won,
      draw,
      goals: raw.goals,
      theirGoals,
      targetGoals: stage.targetGoals,
      skillsCompleted: raw.skillsCompleted,
      targetSkills: stage.targetSkills,
      shotsTaken: raw.shotsTaken,
      shotsOnTarget: raw.shotsOnTarget,
      timeUsed: Math.round(raw.timeUsed),
      rating,
      skillPointsEarned,
      newMarketValueEuro,
      matchNumber: nextProgress,
      matchesRequired: stage.matchesRequired,
      seasonCompleted,
      unlockedNextStage,
      unlockedWorldTransfer: finishedBarcelona && !career.unlockedWorldTransfer,
      finishedBarcelona,
    },
  };
}

export function applyGymWorkoutReward(
  career: CareerState,
  exerciseId: OpenWorldGymExerciseId,
): { nextCareer: CareerState; skillPointsGained: number; boostedStatAr: string } {
  const boostedStatAr =
    exerciseId === 'dumbbells'
      ? 'القوة والتسديد'
      : exerciseId === 'squats'
        ? 'الثبات والالتحام'
        : 'السرعة والتحمّل';
  const nextCareer: CareerState = {
    ...career,
    skillPoints: career.skillPoints + 1,
    form: Math.min(100, career.form + 12),
    coachTrust: Math.min(100, career.coachTrust + 3),
    fanHype: Math.min(100, career.fanHype + 2),
  };
  return {
    nextCareer,
    skillPointsGained: 1,
    boostedStatAr,
  };
}

export function evaluateBookingMatchOutcome(
  career: CareerState,
  booking: OpenWorldBookingConfig,
  raw: RawMatchResult,
): {
  nextCareer: CareerState;
  summary: MatchSummary;
  promotedToClubNameAr: string | null;
} {
  const theirGoals = Math.max(0, raw.theirGoals ?? 0);
  const won = !raw.abortedByTackles && raw.goals > theirGoals;
  const draw = !raw.abortedByTackles && raw.goals === theirGoals;
  const goalDiff = raw.goals - theirGoals;

  // Winning awards skill points (extra point on decisive win or flashy skill play)
  const skillPointsEarned = won
    ? 1 + (goalDiff >= 2 || raw.skillsCompleted >= 2 ? 1 : 0)
    : draw
      ? 1
      : 0;

  let nextStageIdx = career.currentStageIndex;
  let highestUnlockedStage = career.highestUnlockedStage;
  let selectedWorldClubId = career.selectedWorldClubId;
  let unlockedWorldTransfer = career.unlockedWorldTransfer;
  let promotedToClubNameAr: string | null = null;
  let unlockedNextStage = false;

  if (won) {
    if (career.selectedWorldClubId) {
      const idx = WORLD_CLUBS.findIndex((c) => c.id === career.selectedWorldClubId);
      const nextWc = WORLD_CLUBS[(idx + 1) % WORLD_CLUBS.length];
      if (nextWc) {
        selectedWorldClubId = nextWc.id;
        promotedToClubNameAr = nextWc.nameAr;
        unlockedNextStage = true;
      }
    } else if (career.currentStageIndex < STAGES.length - 1) {
      nextStageIdx = career.currentStageIndex + 1;
      highestUnlockedStage = Math.max(career.highestUnlockedStage, nextStageIdx);
      promotedToClubNameAr = STAGES[nextStageIdx].clubNameAr;
      unlockedNextStage = true;
    } else {
      unlockedWorldTransfer = true;
      const firstWc = WORLD_CLUBS[0];
      if (firstWc) {
        selectedWorldClubId = firstWc.id;
        promotedToClubNameAr = firstWc.nameAr;
        unlockedNextStage = true;
      }
    }
  }

  const activeStage = getActiveStage(career);
  const accuracy = raw.shotsTaken > 0 ? raw.shotsOnTarget / raw.shotsTaken : 0.6;
  const rawRating =
    5.8 +
    Math.min(2.5, raw.goals * 0.9) +
    Math.min(1.0, raw.skillsCompleted * 0.45) +
    accuracy * 0.8 -
    theirGoals * 0.4;
  const rating = Number(Math.max(4.5, Math.min(10.0, rawRating)).toFixed(1));

  const nextCareer: CareerState = {
    ...career,
    currentStageIndex: nextStageIdx,
    highestUnlockedStage,
    selectedWorldClubId,
    unlockedWorldTransfer,
    skillPoints: career.skillPoints + skillPointsEarned,
    totalGoals: career.totalGoals + raw.goals,
    totalNutmegs: career.totalNutmegs + raw.skillsCompleted,
    totalShots: career.totalShots + raw.shotsTaken,
    totalShotsOnTarget: career.totalShotsOnTarget + raw.shotsOnTarget,
    matchesPlayed: career.matchesPlayed + 1,
    coachTrust: Math.max(0, Math.min(100, career.coachTrust + (won ? 8 : draw ? 2 : -2))),
    fanHype: Math.max(0, Math.min(100, career.fanHype + (won ? 10 : 3))),
  };

  const targetClubStage = getActiveStage(nextCareer);
  const ovrMultiplier =
    1 + (calculateOverallRating(nextCareer.skills) - 64) * 0.018;
  const newMarketValueEuro =
    Math.round((targetClubStage.contractValueEuro * ovrMultiplier) / 1000) * 1000;

  return {
    nextCareer,
    promotedToClubNameAr,
    summary: {
      stageId: `booking_${booking.pitchId}`,
      clubNameAr: promotedToClubNameAr
        ? `حجز الأصدقاء · انتقال إلى ${promotedToClubNameAr}`
        : `${booking.friendTeamNameAr} (${activeStage.clubNameAr})`,
      opponentNameAr: booking.opponentTeamNameAr,
      won,
      draw,
      goals: raw.goals,
      theirGoals,
      targetGoals: 1,
      skillsCompleted: raw.skillsCompleted,
      targetSkills: 1,
      shotsTaken: raw.shotsTaken,
      shotsOnTarget: raw.shotsOnTarget,
      timeUsed: Math.round(raw.timeUsed),
      rating,
      skillPointsEarned,
      newMarketValueEuro,
      matchNumber: 1,
      matchesRequired: 1,
      seasonCompleted: won,
      unlockedNextStage,
      unlockedWorldTransfer: unlockedWorldTransfer && !career.unlockedWorldTransfer,
      finishedBarcelona: false,
    },
  };
}

export function formatEuro(amount: number): string {
  if (amount >= 1_000_000) {
    return `€${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `€${Math.round(amount / 1_000)}K`;
  }
  return `€${amount}`;
}

export function loadCareerState(): CareerState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createInitialCareerState();
    }
    const raw = window.localStorage.getItem(CAREER_STORAGE_KEY);
    if (!raw) return createInitialCareerState();
    const parsed = JSON.parse(raw) as Partial<CareerState>;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialCareerState();
    }
    const base = createInitialCareerState();
    const num = (val: unknown, fallback: number, min = 0, max = 1_000_000) =>
      typeof val === 'number' && Number.isFinite(val)
        ? Math.max(min, Math.min(max, val))
        : fallback;
    const clampSkill = (val: unknown, fallback: number) =>
      Math.round(num(val, fallback, 1, 10));

    const highestUnlockedStage = Math.round(
      num(parsed.highestUnlockedStage, base.highestUnlockedStage, 0, STAGES.length - 1),
    );
    const currentStageIndex = Math.round(
      num(parsed.currentStageIndex, base.currentStageIndex, 0, highestUnlockedStage),
    );
    const validPos: PlayerPosition =
      parsed.position === 'ST' ||
      parsed.position === 'LW' ||
      parsed.position === 'CAM' ||
      parsed.position === 'CM'
        ? parsed.position
        : base.position;
    const validDiff: DifficultyLevel =
      parsed.difficulty === 'easy' ||
      parsed.difficulty === 'medium' ||
      parsed.difficulty === 'hard' ||
      parsed.difficulty === 'legendary'
        ? parsed.difficulty
        : base.difficulty;
    const validOrientation: OrientationPref =
      parsed.orientationPref === 'auto' ||
      parsed.orientationPref === 'landscape' ||
      parsed.orientationPref === 'portrait'
        ? parsed.orientationPref
        : base.orientationPref;

    const rawSkills = (parsed.skills ?? {}) as Partial<PlayerSkills>;

    return {
      ...base,
      ...parsed,
      playerName:
        typeof parsed.playerName === 'string' && parsed.playerName.trim()
          ? parsed.playerName.trim().slice(0, 40)
          : base.playerName,
      position: validPos,
      jerseyNumber: Math.round(num(parsed.jerseyNumber, base.jerseyNumber, 1, 99)),
      bootColor:
        typeof parsed.bootColor === 'string' && parsed.bootColor.trim()
          ? parsed.bootColor
          : base.bootColor,
      difficulty: validDiff,
      orientationPref: validOrientation,
      introSeen: Boolean(parsed.introSeen),
      currentStageIndex,
      highestUnlockedStage,
      unlockedWorldTransfer: Boolean(parsed.unlockedWorldTransfer),
      selectedWorldClubId:
        typeof parsed.selectedWorldClubId === 'string' && parsed.selectedWorldClubId.trim()
          ? parsed.selectedWorldClubId
          : null,
      skills: {
        pace: clampSkill(rawSkills.pace, base.skills.pace),
        dribbling: clampSkill(rawSkills.dribbling, base.skills.dribbling),
        shooting: clampSkill(rawSkills.shooting, base.skills.shooting),
        passing: clampSkill(rawSkills.passing, base.skills.passing),
        composure: clampSkill(rawSkills.composure, base.skills.composure),
      },
      skillPoints: Math.round(num(parsed.skillPoints, base.skillPoints, 0, 999)),
      totalGoals: Math.round(num(parsed.totalGoals, base.totalGoals)),
      totalNutmegs: Math.round(num(parsed.totalNutmegs, base.totalNutmegs)),
      totalShots: Math.round(num(parsed.totalShots, base.totalShots)),
      totalShotsOnTarget: Math.round(num(parsed.totalShotsOnTarget, base.totalShotsOnTarget)),
      matchesPlayed: Math.round(num(parsed.matchesPlayed, base.matchesPlayed)),
      coachTrust: Math.round(num(parsed.coachTrust, base.coachTrust, 0, 100)),
      fanHype: Math.round(num(parsed.fanHype, base.fanHype, 0, 100)),
      form: Math.round(num(parsed.form, base.form, 0, 100)),
      completedStages: Array.isArray(parsed.completedStages)
        ? parsed.completedStages.filter((s): s is string => typeof s === 'string')
        : [],
      stageMatchProgress:
        parsed.stageMatchProgress && typeof parsed.stageMatchProgress === 'object'
          ? parsed.stageMatchProgress
          : {},
      trophies: Array.isArray(parsed.trophies)
        ? parsed.trophies.filter((t): t is string => typeof t === 'string')
        : [],
      resolvedStories:
        parsed.resolvedStories && typeof parsed.resolvedStories === 'object'
          ? parsed.resolvedStories
          : {},
      bestRatings:
        parsed.bestRatings && typeof parsed.bestRatings === 'object'
          ? parsed.bestRatings
          : {},
    };
  } catch {
    return createInitialCareerState();
  }
}

export function saveCareerState(state: CareerState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function resetCareerState(): CareerState {
  const fresh = createInitialCareerState();
  saveCareerState(fresh);
  return fresh;
}
