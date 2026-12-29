/* ============================================================================
 * Economy & Balance Guardrails Configuration
 * Single source of truth for Event Hub progression, 3-match qualification gate,
 * fair weighted pack odds, duplicate conversion caps, and daily inflation limits.
 * ============================================================================ */

export type EventQualificationStageType =
  | 'scenario_challenge'
  | 'bonus_point_match'
  | 'skill_showdown';

export interface EventQualificationStageConfig {
  stageIndex: 1 | 2 | 3;
  type: EventQualificationStageType;
  titleAr: string;
  titleEn: string;
  objectiveAr: string;
  objectiveEn: string;
  modifierAr: string;
  /** Guaranteed Event Points awarded on completing this stage (before soft-cap factor) */
  eventPointsReward: number;
  /** Guaranteed Rank-Up / Upgrade Points awarded on completing this stage */
  rankUpPointsReward: number;
  /** Guaranteed Coins awarded on completing this stage */
  coinsReward: number;
  /** Target goals / skills hint passed to match launch */
  targetGoals: number;
  targetSkills: number;
  durationSec: number;
  /** Multiplier applied to bonus Event Points when stage conditions are met */
  bonusMultiplier: number;
}

/**
 * 3 distinct match types required to unlock 1 Event Pack (0/3 -> 3/3 gate).
 * Once the player reaches 3/3, the pack unlocks (+1 earned pack) and the cycle
 * resets to 0/3 for the next run.
 */
export const EVENT_QUALIFICATION_STAGES: readonly EventQualificationStageConfig[] = [
  {
    stageIndex: 1,
    type: 'scenario_challenge',
    titleAr: '1. تحدي سيناريو العودة',
    titleEn: 'Scenario Challenge',
    objectiveAr: 'ابدأ متأخراً بهدف وسجّل هدفين قبل صافرة النهاية',
    objectiveEn: 'Start down 0-1 and score 2 goals before full time',
    modifierAr: 'ضغط عالٍ · هجمة مرتدة سريعة',
    eventPointsReward: 120,
    rankUpPointsReward: 150,
    coinsReward: 4500,
    targetGoals: 2,
    targetSkills: 1,
    durationSec: 75,
    bonusMultiplier: 1.0,
  },
  {
    stageIndex: 2,
    type: 'bonus_point_match',
    titleAr: '2. مباراة النقاط المضاعفة',
    titleEn: 'Bonus-Point Match',
    objectiveAr: 'نفّذ مهارتين وسجّل هدفاً لتفعيل مضاعف النقاط ×1.5',
    objectiveEn: 'Complete 2 skill moves and score to trigger 1.5x Event Points',
    modifierAr: 'نقاط الحدث ×1.5 · طاقة إضافية',
    eventPointsReward: 180,
    rankUpPointsReward: 200,
    coinsReward: 5500,
    targetGoals: 1,
    targetSkills: 2,
    durationSec: 80,
    bonusMultiplier: 1.5,
  },
  {
    stageIndex: 3,
    type: 'skill_showdown',
    titleAr: '3. المواجهة النهائية الحاسمة',
    titleEn: 'Final Skill Showdown',
    objectiveAr: 'تغلّب على تشكيلة الحدث النخبة لفتح باكة الحدث فوراً',
    objectiveEn: 'Defeat the featured Event Elite squad to unlock the Event Pack',
    modifierAr: 'مباراة نهائية · فتح الباك + مكافأة إكمال',
    eventPointsReward: 240,
    rankUpPointsReward: 300,
    coinsReward: 8000,
    targetGoals: 2,
    targetSkills: 2,
    durationSec: 90,
    bonusMultiplier: 2.0,
  },
];

export const EVENT_MATCHES_REQUIRED_TO_UNLOCK = 3;

export type EventPackOddsTier = 'standard' | 'event_mid' | 'event_top' | 'flagship_max';

export interface EventPackOddsEntry {
  tier: EventPackOddsTier;
  labelAr: string;
  labelEn: string;
  /** Probability expressed as percentage (0..100). All entries sum strictly to 100. */
  chancePct: number;
  /** Relative offset from event.maxOvr to classify cards into tiers */
  minOvrOffsetFromMax: number;
  maxOvrOffsetFromMax: number;
  guaranteedEventPointsBonus: number;
  guaranteedRankUpBonus: number;
}

/**
 * Balanced Event Pack odds table (sums strictly to 100%).
 * Prevents top-end OVR inflation while ensuring steady material progression.
 */
export const EVENT_PACK_ODDS_TABLE: readonly EventPackOddsEntry[] = [
  {
    tier: 'standard',
    labelAr: 'لاعب قياسي من الحدث / النادي',
    labelEn: 'Standard Event / Club Player',
    chancePct: 62,
    minOvrOffsetFromMax: -12,
    maxOvrOffsetFromMax: -3,
    guaranteedEventPointsBonus: 60,
    guaranteedRankUpBonus: 120,
  },
  {
    tier: 'event_mid',
    labelAr: 'نجم الحدث المتوسط',
    labelEn: 'Featured Event Mid Tier',
    chancePct: 28,
    minOvrOffsetFromMax: -2,
    maxOvrOffsetFromMax: -2,
    guaranteedEventPointsBonus: 80,
    guaranteedRankUpBonus: 180,
  },
  {
    tier: 'event_top',
    labelAr: 'نجم الحدث النخبة',
    labelEn: 'Featured Event Top Tier',
    chancePct: 8,
    minOvrOffsetFromMax: -1,
    maxOvrOffsetFromMax: -1,
    guaranteedEventPointsBonus: 120,
    guaranteedRankUpBonus: 260,
  },
  {
    tier: 'flagship_max',
    labelAr: 'أعلى تقييم في الحدث (Flagship)',
    labelEn: 'Flagship Max-OVR Card',
    chancePct: 2,
    minOvrOffsetFromMax: 0,
    maxOvrOffsetFromMax: 0,
    guaranteedEventPointsBonus: 200,
    guaranteedRankUpBonus: 400,
  },
];

export const ECONOMY_GUARDRAILS = {
  /** Strictly zero free/unearned pack claims inside Event Hub */
  freeUnearnedEventPacksAllowed: false,
  /** Full-value 3-match Event Pack cycles allowed per day before soft-cap kicks in */
  dailyFullRewardEventCyclesCap: 3,
  /** After dailyFullRewardEventCyclesCap, bonus event points/coins scale down to prevent grinding inflation */
  softCapRewardMultiplier: 0.4,
  /** Hard cap on daily free Rank-Up points claim */
  dailyRankUpClaimCap: 5000,
  /** Earned Event Pack pity guarantee: every 5th pack guarantees at least event_top or flagship_max */
  eventPackPityTarget: 5,
  /** Duplicate conversion rate (percentage of card base quickSellCoins) to prevent infinite coin loops */
  duplicateCoinRefundRate: 0.2,
  /** Maximum duplicate coin refund from a single Event Pack pull */
  duplicateCoinRefundHardCap: 35000,
  /** Guaranteed Rank-Up shard points awarded on duplicate pull instead of runaway coins */
  duplicateRankUpShardBonus: 150,
  /** Final 6th Rank-Up node high-impact stat surge across all 6 attributes (in addition to +1 OVR) */
  stage6MasteryStatBonus: 2,
  /** Progression milestones based on total Event Points earned */
  eventPointMilestones: [
    { id: 'ep_300', threshold: 300, rewardLabelAr: '300 نقطة تنقية', rankUpPoints: 300, coins: 5000 },
    { id: 'ep_750', threshold: 750, rewardLabelAr: '600 نقطة تنقية + 10,000 كوينز', rankUpPoints: 600, coins: 10000 },
    { id: 'ep_1500', threshold: 1500, rewardLabelAr: '1,000 نقطة تنقية + 20,000 كوينز', rankUpPoints: 1000, coins: 20000 },
    { id: 'ep_2500', threshold: 2500, rewardLabelAr: '1,500 نقطة تنقية + 35,000 كوينز', rankUpPoints: 1500, coins: 35000 },
  ],
} as const;

export function getOddsTableTotalPct(): number {
  return EVENT_PACK_ODDS_TABLE.reduce((acc, row) => acc + row.chancePct, 0);
}

/**
 * Picks an odds tier using weighted probability, honoring the pity guarantee
 * when pityCounter reaches eventPackPityTarget - 1 (5th pack).
 */
export function rollEventPackOddsTier(
  rngValue: number,
  pityCounter: number,
): EventPackOddsEntry {
  const clamped = Math.min(0.999999, Math.max(0, rngValue));
  if (pityCounter >= ECONOMY_GUARDRAILS.eventPackPityTarget - 1) {
    // Guaranteed Top (80% of pity hits) or Flagship Max (20% of pity hits)
    return clamped >= 0.8 ? EVENT_PACK_ODDS_TABLE[3] : EVENT_PACK_ODDS_TABLE[2];
  }
  const rollPct = clamped * getOddsTableTotalPct();
  let cumulative = 0;
  for (const entry of EVENT_PACK_ODDS_TABLE) {
    cumulative += entry.chancePct;
    if (rollPct < cumulative) return entry;
  }
  return EVENT_PACK_ODDS_TABLE[0];
}

/**
 * Computes duplicate conversion rewards under anti-inflation caps.
 */
export function computeDuplicateConversion(quickSellCoins: number): {
  coinsRefunded: number;
  rankUpShards: number;
} {
  const safeBase = Math.max(0, Math.floor(quickSellCoins));
  const raw = Math.floor(safeBase * ECONOMY_GUARDRAILS.duplicateCoinRefundRate);
  return {
    coinsRefunded: Math.min(ECONOMY_GUARDRAILS.duplicateCoinRefundHardCap, raw),
    rankUpShards: ECONOMY_GUARDRAILS.duplicateRankUpShardBonus,
  };
}

/**
 * Computes reward scaling factor based on how many event pack cycles were completed today.
 */
export function getDailyEventCycleMultiplier(dailyCyclesCompleted: number): number {
  return dailyCyclesCompleted >= ECONOMY_GUARDRAILS.dailyFullRewardEventCyclesCap
    ? ECONOMY_GUARDRAILS.softCapRewardMultiplier
    : 1.0;
}

export function getQualificationStageConfig(
  completedCount: number,
): EventQualificationStageConfig {
  const idx = Math.min(2, Math.max(0, Math.floor(completedCount)));
  return EVENT_QUALIFICATION_STAGES[idx];
}

/**
 * Exportable JSON specification snapshot for engineering handoff & telemetry audits.
 */
export const ECONOMY_CONFIG_JSON_SCHEMA = {
  schemaVersion: '1.0.0',
  packGate: {
    matchesRequired: EVENT_MATCHES_REQUIRED_TO_UNLOCK,
    freeUnearnedAllowed: ECONOMY_GUARDRAILS.freeUnearnedEventPacksAllowed,
    resetOnUnlock: true,
    stages: EVENT_QUALIFICATION_STAGES.map((s) => ({
      stageIndex: s.stageIndex,
      type: s.type,
      eventPointsReward: s.eventPointsReward,
      rankUpPointsReward: s.rankUpPointsReward,
      bonusMultiplier: s.bonusMultiplier,
    })),
  },
  oddsTablePct: EVENT_PACK_ODDS_TABLE.map((o) => ({
    tier: o.tier,
    chancePct: o.chancePct,
  })),
  guardrails: {
    dailyFullRewardCycles: ECONOMY_GUARDRAILS.dailyFullRewardEventCyclesCap,
    softCapMultiplier: ECONOMY_GUARDRAILS.softCapRewardMultiplier,
    pityTarget: ECONOMY_GUARDRAILS.eventPackPityTarget,
    duplicateRefundRate: ECONOMY_GUARDRAILS.duplicateCoinRefundRate,
    duplicateRefundHardCap: ECONOMY_GUARDRAILS.duplicateCoinRefundHardCap,
    duplicateShardBonus: ECONOMY_GUARDRAILS.duplicateRankUpShardBonus,
    stage6MasteryStatBonus: ECONOMY_GUARDRAILS.stage6MasteryStatBonus,
  },
} as const;
