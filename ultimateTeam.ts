import {
  DRAFT_124_REWARD_POOL,
  DRAFT_PLAYER_POOL,
  PACK_EXTRA_GOLD_CARDS,
  POINTS_SHOP_PLAYERS,
} from './ultimateTeamCatalog';

import {
  FC_EVENTS,
  FcEventId,
  getEventMissions,
  getFcEventById,
} from './fcEvents';
import {
  computeDuplicateConversion,
  ECONOMY_GUARDRAILS,
  EVENT_MATCHES_REQUIRED_TO_UNLOCK,
  EventPackOddsTier,
  EventQualificationStageConfig,
  getDailyEventCycleMultiplier,
  getQualificationStageConfig,
  rollEventPackOddsTier,
} from './economyBalance';

export {
  DRAFT_124_REWARD_POOL,
  DRAFT_PLAYER_POOL,
  PACK_EXTRA_GOLD_CARDS,
  POINTS_SHOP_PLAYERS,
};

export type FutSlotId = 'GK' | 'LB' | 'CM1' | 'RW' | 'ST';

export type FutPosition =
  | 'GK'
  | 'LB'
  | 'CB'
  | 'RB'
  | 'CM'
  | 'CAM'
  | 'LW'
  | 'ST'
  | 'RW';

export type FutRarity =
  | 'gold'
  | 'master'
  | 'icon'
  | 'utots'
  | 'shapeshifters'
  | 'winter'
  | 'rivals'
  | 'ballon_dor'
  | 'towers'
  | 'anniversary'
  | 'toty'
  | 'tots';

export type FutPortraitKey = 'onana_rw' | 'maguire_st' | 'koller_gk';

export interface FutCardStatItem {
  label: string;
  value: number;
}

export interface FutCardTemplate {
  templateId: string;
  name: string;
  nameAr: string;
  ovr: number;
  position: FutPosition;
  rarity: FutRarity;
  nation: string;
  nationFlag: string;
  club: string;
  eventLabel?: string;
  portraitKey?: FutPortraitKey;
  accentColor: string;
  isShapeshifter?: boolean;
  stats: [
    FutCardStatItem,
    FutCardStatItem,
    FutCardStatItem,
    FutCardStatItem,
    FutCardStatItem,
    FutCardStatItem,
  ];
  quickSellCoins: number;
}

export interface FutOwnedCard extends FutCardTemplate {
  instanceId: string;
  acquiredAt: number;
  baseOvr?: number;
  rankLevel?: number; // 0..6 (each level = +1 OVR)
}

export interface FutPackOpenResult {
  card: FutOwnedCard;
  isWalkout: boolean;
  isGuaranteedShapeshifter: boolean;
  isDuplicate: boolean;
  pityAfter: number;
}

export interface FutMatchProgressSummary {
  matchesInCycle: number;
  rewardedTenPacks: boolean;
  coinsEarned: number;
  pointsEarned: number;
}

export interface PointsShopPlayer extends FutCardTemplate {
  pointsCost: number;
}

export type DraftStatus = 'picking' | 'in_progress' | 'won_champion' | 'eliminated';

export interface DraftState {
  status: DraftStatus;
  choicesBySlot: Record<FutSlotId, FutCardTemplate[]>;
  selectedBySlot: Record<FutSlotId, FutCardTemplate | null>;
  wins: number;
  losses: number;
  draftedTeamOvr: number;
  draftedChemistry: number;
  rewardClaimed: boolean;
  rewardCards: FutOwnedCard[];
  draftNumber: number;
}

export interface DraftMatchSummary {
  roundPlayed: number;
  won: boolean;
  draw: boolean;
  winsTotal: number;
  lossesTotal: number;
  championUnlocked: boolean;
  rewardCards: FutOwnedCard[];
  coinsEarned: number;
  pointsEarned: number;
  packProgress: FutMatchProgressSummary;
}

export interface EventHubProgress {
  /** Progress inside current 3-match qualification cycle: 0..2 (resets to 0 on 3/3 unlock) */
  matchesCompleted: number;
  /** Number of unlocked earned packs waiting to be opened */
  qualifiedPacksReady: number;
  /** Total earned packs opened in this event */
  totalPacksOpened: number;
  /** Total full 3-match cycles completed in this event */
  totalCyclesCompleted: number;
  /** Pity counter towards guaranteed event_top / flagship_max pull (resets on hit or target) */
  pityCounter: number;
  /** Cycles completed today (used for anti-inflation soft cap) */
  dailyCyclesCompleted: number;
  lastCycleDate: string;
}

export interface EventMissionStats {
  eventMatchesPlayed: number;
  eventCyclesCompleted: number;
  eventPointsEarned: number;
  eventPacksOpened: number;
  playerUpgradesDone: number;
}

export interface UltimateTeamState {
  clubName: string;
  coins: number;
  points: number;
  rankUpPoints: number;
  lastRankUpClaimDate: string; // YYYY-MM-DD
  packInventory: number;
  matchesInCycle: number; // 0..3 -> at 3, grants 10 packs and resets to 0
  pityCounter: number; // 0..9 -> on 10th pack guarantees Shapeshifters 122-124 (100%) and resets to 0
  totalMatchesPlayed: number;
  totalPacksOpened: number;
  totalTenPackRewardsEarned: number;
  inventory: FutOwnedCard[];
  activeSquad: Record<FutSlotId, string | null>;
  draft: DraftState;
  redeemedCodes?: string[];
  /** Legacy field preserved for migration only; never grants unearned free packs */
  claimedEventPackIds?: FcEventId[];
  /** Event Hub currency (earned strictly from missions & qualification matches) */
  eventPoints: number;
  /** Per-event 3-match qualification gate & pity tracking */
  eventHubById: Record<FcEventId, EventHubProgress>;
  /** Claimed Event Mission IDs (idempotent, no double-claim) */
  claimedEventMissionIds: string[];
  /** Claimed Event Points progression milestone IDs */
  claimedEventMilestoneIds: string[];
  /** Cumulative stats powering event mission progress */
  eventMissionStats: EventMissionStats;
}

export function createDefaultEventHubEntry(today: string = getTodayDateKey()): EventHubProgress {
  return {
    matchesCompleted: 0,
    qualifiedPacksReady: 0,
    totalPacksOpened: 0,
    totalCyclesCompleted: 0,
    pityCounter: 0,
    dailyCyclesCompleted: 0,
    lastCycleDate: today,
  };
}

export function createInitialEventHubMap(
  today: string = getTodayDateKey(),
): Record<FcEventId, EventHubProgress> {
  const map = {} as Record<FcEventId, EventHubProgress>;
  for (const ev of FC_EVENTS) {
    map[ev.id] = createDefaultEventHubEntry(today);
  }
  return map;
}

export const FUT_STORAGE_KEY = 'fc27_ultimate_team_state_v1';
export const FUT_SINGLE_PACK_COST = 15000;
export const FUT_TEN_PACK_COST = 135000;
export const FUT_MATCHES_FOR_REWARD = 3;
export const FUT_PACKS_PER_REWARD = 10;
export const FUT_PITY_TARGET = 10;
export const FUT_REGULAR_GOLDEN_CHANCE = 0.1; // 10% chance in non-guaranteed packs (1-9)
export const FUT_STARTING_POINTS = 3000;
export const FUT_DRAFT_MATCHES_REQUIRED = 4;
export const FUT_SQUAD_SIZE = 5;
export const FUT_MAX_CHEMISTRY = 15; // 5 slots * 3
export const FUT_DAILY_RANK_UP_POINTS = 5000;
export const FUT_MAX_RANK_LEVEL = 6;
// Sums to exactly 5,000 so one day's grant can max one player from +0 to +6 OVR (e.g. 124 -> 130)
export const FUT_RANK_UP_COSTS: readonly number[] = [500, 600, 700, 800, 1000, 1400];

export const FUT_5V5_SLOTS: {
  slotId: FutSlotId;
  requiredPos: FutPosition;
  acceptedPositions: FutPosition[];
  labelAr: string;
  topPct: number;
  leftPct: number;
}[] = [
  { slotId: 'ST', requiredPos: 'ST', acceptedPositions: ['ST', 'LW', 'RW', 'CAM'], labelAr: 'مهاجم صريح', topPct: 16, leftPct: 50 },
  { slotId: 'RW', requiredPos: 'RW', acceptedPositions: ['RW', 'LW', 'ST', 'CAM'], labelAr: 'جناح أيمن', topPct: 36, leftPct: 76 },
  { slotId: 'CM1', requiredPos: 'CM', acceptedPositions: ['CM', 'CAM'], labelAr: 'لاعب وسط', topPct: 48, leftPct: 28 },
  { slotId: 'LB', requiredPos: 'LB', acceptedPositions: ['LB', 'CB', 'RB'], labelAr: 'مدافع', topPct: 68, leftPct: 36 },
  { slotId: 'GK', requiredPos: 'GK', acceptedPositions: ['GK'], labelAr: 'حارس مرمى', topPct: 86, leftPct: 50 },
];

export const FUT_433_SLOTS = FUT_5V5_SLOTS;

// Golden Shapeshifters Out-of-Position Trio (Equal 33.3% each)
export const SHAPESHIFTERS_ONANA_RW: FutCardTemplate = {
  templateId: 'ss_onana_124_rw',
  name: 'André Onana',
  nameAr: 'أندريه أونانا',
  ovr: 124,
  position: 'RW',
  rarity: 'shapeshifters',
  nation: 'Cameroon',
  nationFlag: '🇨🇲',
  club: 'Shapeshifters FC',
  eventLabel: 'SHAPESHIFTERS',
  portraitKey: 'onana_rw',
  accentColor: '#a3e635',
  isShapeshifter: true,
  stats: [
    { label: 'PAC', value: 126 },
    { label: 'SHO', value: 121 },
    { label: 'PAS', value: 119 },
    { label: 'DRI', value: 125 },
    { label: 'DEF', value: 78 },
    { label: 'PHY', value: 112 },
  ],
  quickSellCoins: 180000,
};

export const SHAPESHIFTERS_MAGUIRE_ST: FutCardTemplate = {
  templateId: 'ss_maguire_123_st',
  name: 'Harry Maguire',
  nameAr: 'هاري ماجواير',
  ovr: 123,
  position: 'ST',
  rarity: 'shapeshifters',
  nation: 'England',
  nationFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  club: 'Shapeshifters FC',
  eventLabel: 'SHAPESHIFTERS',
  portraitKey: 'maguire_st',
  accentColor: '#38bdf8',
  isShapeshifter: true,
  stats: [
    { label: 'PAC', value: 116 },
    { label: 'SHO', value: 125 },
    { label: 'PAS', value: 112 },
    { label: 'DRI', value: 115 },
    { label: 'DEF', value: 98 },
    { label: 'PHY', value: 126 },
  ],
  quickSellCoins: 240000,
};

export const SHAPESHIFTERS_KOLLER_GK: FutCardTemplate = {
  templateId: 'ss_koller_122_gk',
  name: 'Jan Koller',
  nameAr: 'يان كولر',
  ovr: 122,
  position: 'GK',
  rarity: 'shapeshifters',
  nation: 'Czechia',
  nationFlag: '🇨🇿',
  club: 'Shapeshifters FC',
  eventLabel: 'SHAPESHIFTERS',
  portraitKey: 'koller_gk',
  accentColor: '#c084fc',
  isShapeshifter: true,
  stats: [
    { label: 'DIV', value: 124 },
    { label: 'HAN', value: 122 },
    { label: 'KIC', value: 116 },
    { label: 'REF', value: 125 },
    { label: 'SPD', value: 108 },
    { label: 'POS', value: 123 },
  ],
  quickSellCoins: 320000,
};

export const SHAPESHIFTERS_POOL: {
  card: FutCardTemplate;
  probability: number; // Equal 33.3% (1/3) each
}[] = [
  { card: SHAPESHIFTERS_ONANA_RW, probability: 1 / 3 },
  { card: SHAPESHIFTERS_MAGUIRE_ST, probability: 1 / 3 },
  { card: SHAPESHIFTERS_KOLLER_GK, probability: 1 / 3 },
];

// Exclusive Secret Code Reward ("Rareman"): Mohamed Salah 124 OVR RW
export const RAREMAN_SALAH_RW: FutCardTemplate = {
  templateId: 'secret_rareman_salah_124_rw',
  name: 'M. Salah',
  nameAr: 'محمد صلاح',
  ovr: 124,
  position: 'RW',
  rarity: 'utots',
  nation: 'Egypt',
  nationFlag: '🇪🇬',
  club: 'Liverpool',
  eventLabel: 'RAREMAN 124',
  accentColor: '#facc15',
  stats: [
    { label: 'PAC', value: 126 },
    { label: 'SHO', value: 124 },
    { label: 'PAS', value: 121 },
    { label: 'DRI', value: 126 },
    { label: 'DEF', value: 82 },
    { label: 'PHY', value: 114 },
  ],
  quickSellCoins: 200000,
};

// Exclusive App Message Reward: Roberto Carlos 127 OVR LB
export const ROBERTO_CARLOS_127_LB: FutCardTemplate = {
  templateId: 'app_msg_roberto_carlos_127_lb',
  name: 'Roberto Carlos',
  nameAr: 'روبرتو كارلوس',
  ovr: 127,
  position: 'LB',
  rarity: 'icon',
  nation: 'Brazil',
  nationFlag: '🇧🇷',
  club: 'Real Madrid',
  eventLabel: 'LEGEND 127',
  accentColor: '#facc15',
  stats: [
    { label: 'PAC', value: 129 },
    { label: 'SHO', value: 127 },
    { label: 'PAS', value: 124 },
    { label: 'DRI', value: 123 },
    { label: 'DEF', value: 125 },
    { label: 'PHY', value: 126 },
  ],
  quickSellCoins: 350000,
};

// Standard & High-Tier FC Mobile Cards (Strictly <= 121 OVR)
export const REGULAR_CARD_POOL: FutCardTemplate[] = [
  // Gold Starter & Pack Cards (98 - 104)
  {
    templateId: 'gold_el_shenawy_100',
    name: 'M. El Shenawy',
    nameAr: 'محمد الشناوي',
    ovr: 100,
    position: 'GK',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Cairo Giants',
    accentColor: '#f59e0b',
    stats: [
      { label: 'DIV', value: 101 },
      { label: 'HAN', value: 99 },
      { label: 'KIC', value: 96 },
      { label: 'REF', value: 103 },
      { label: 'SPD', value: 84 },
      { label: 'POS', value: 102 },
    ],
    quickSellCoins: 6000,
  },
  {
    templateId: 'gold_fatouh_99',
    name: 'A. Fatouh',
    nameAr: 'أحمد فتوح',
    ovr: 99,
    position: 'LB',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Zamalek',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 102 },
      { label: 'SHO', value: 88 },
      { label: 'PAS', value: 98 },
      { label: 'DRI', value: 100 },
      { label: 'DEF', value: 96 },
      { label: 'PHY', value: 94 },
    ],
    quickSellCoins: 5500,
  },
  {
    templateId: 'gold_abdelmonem_101',
    name: 'M. Abdelmonem',
    nameAr: 'محمد عبد المنعم',
    ovr: 101,
    position: 'CB',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Nice',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 97 },
      { label: 'SHO', value: 78 },
      { label: 'PAS', value: 92 },
      { label: 'DRI', value: 91 },
      { label: 'DEF', value: 103 },
      { label: 'PHY', value: 102 },
    ],
    quickSellCoins: 6500,
  },
  {
    templateId: 'gold_elwensh_100',
    name: 'M. El Wensh',
    nameAr: 'محمود الونش',
    ovr: 100,
    position: 'CB',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Zamalek',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 93 },
      { label: 'SHO', value: 74 },
      { label: 'PAS', value: 88 },
      { label: 'DRI', value: 86 },
      { label: 'DEF', value: 102 },
      { label: 'PHY', value: 104 },
    ],
    quickSellCoins: 6000,
  },
  {
    templateId: 'gold_gaber_98',
    name: 'O. Gaber',
    nameAr: 'عمر جابر',
    ovr: 98,
    position: 'RB',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Zamalek',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 100 },
      { label: 'SHO', value: 86 },
      { label: 'PAS', value: 96 },
      { label: 'DRI', value: 97 },
      { label: 'DEF', value: 95 },
      { label: 'PHY', value: 93 },
    ],
    quickSellCoins: 5000,
  },
  {
    templateId: 'gold_elniny_101',
    name: 'M. Elneny',
    nameAr: 'محمد النني',
    ovr: 101,
    position: 'CM',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Al Jazira',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 93 },
      { label: 'SHO', value: 94 },
      { label: 'PAS', value: 103 },
      { label: 'DRI', value: 98 },
      { label: 'DEF', value: 97 },
      { label: 'PHY', value: 100 },
    ],
    quickSellCoins: 6500,
  },
  {
    templateId: 'gold_emam_103',
    name: 'Emam Ashour',
    nameAr: 'إمام عاشور',
    ovr: 103,
    position: 'CM',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Cairo Giants',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 102 },
      { label: 'SHO', value: 104 },
      { label: 'PAS', value: 102 },
      { label: 'DRI', value: 103 },
      { label: 'DEF', value: 94 },
      { label: 'PHY', value: 101 },
    ],
    quickSellCoins: 8000,
  },
  {
    templateId: 'gold_shikabala_102',
    name: 'Shikabala',
    nameAr: 'شيكابالا',
    ovr: 102,
    position: 'CAM',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Zamalek',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 98 },
      { label: 'SHO', value: 103 },
      { label: 'PAS', value: 105 },
      { label: 'DRI', value: 106 },
      { label: 'DEF', value: 64 },
      { label: 'PHY', value: 88 },
    ],
    quickSellCoins: 7500,
  },
  {
    templateId: 'gold_trezeguet_104',
    name: 'Trezeguet',
    nameAr: 'تريزيجيه',
    ovr: 104,
    position: 'LW',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Trabzon',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 107 },
      { label: 'SHO', value: 103 },
      { label: 'PAS', value: 99 },
      { label: 'DRI', value: 106 },
      { label: 'DEF', value: 72 },
      { label: 'PHY', value: 96 },
    ],
    quickSellCoins: 9000,
  },
  {
    templateId: 'gold_marmoush_104',
    name: 'O. Marmoush',
    nameAr: 'عمر مرموش',
    ovr: 104,
    position: 'ST',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Man City',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 109 },
      { label: 'SHO', value: 105 },
      { label: 'PAS', value: 98 },
      { label: 'DRI', value: 106 },
      { label: 'DEF', value: 66 },
      { label: 'PHY', value: 95 },
    ],
    quickSellCoins: 9500,
  },
  {
    templateId: 'gold_zizo_104',
    name: 'A. Sayed Zizo',
    nameAr: 'أحمد سيد زيزو',
    ovr: 104,
    position: 'RW',
    rarity: 'gold',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Zamalek',
    accentColor: '#f59e0b',
    stats: [
      { label: 'PAC', value: 106 },
      { label: 'SHO', value: 103 },
      { label: 'PAS', value: 105 },
      { label: 'DRI', value: 105 },
      { label: 'DEF', value: 76 },
      { label: 'PHY', value: 98 },
    ],
    quickSellCoins: 9500,
  },

  // Master Tier (106 - 112)
  {
    templateId: 'master_courtois_110',
    name: 'T. Courtois',
    nameAr: 'تيبو كورتوا',
    ovr: 110,
    position: 'GK',
    rarity: 'master',
    nation: 'Belgium',
    nationFlag: '🇧🇪',
    club: 'Madrid',
    accentColor: '#10b981',
    stats: [
      { label: 'DIV', value: 111 },
      { label: 'HAN', value: 112 },
      { label: 'KIC', value: 102 },
      { label: 'REF', value: 113 },
      { label: 'SPD', value: 91 },
      { label: 'POS', value: 112 },
    ],
    quickSellCoins: 16000,
  },
  {
    templateId: 'master_theo_109',
    name: 'T. Hernández',
    nameAr: 'ثيو هيرنانديز',
    ovr: 109,
    position: 'LB',
    rarity: 'master',
    nation: 'France',
    nationFlag: '🇫🇷',
    club: 'AC Milan',
    accentColor: '#10b981',
    stats: [
      { label: 'PAC', value: 115 },
      { label: 'SHO', value: 98 },
      { label: 'PAS', value: 104 },
      { label: 'DRI', value: 108 },
      { label: 'DEF', value: 107 },
      { label: 'PHY', value: 110 },
    ],
    quickSellCoins: 15000,
  },
  {
    templateId: 'master_saliba_111',
    name: 'W. Saliba',
    nameAr: 'ويليام ساليبا',
    ovr: 111,
    position: 'CB',
    rarity: 'master',
    nation: 'France',
    nationFlag: '🇫🇷',
    club: 'North London',
    accentColor: '#10b981',
    stats: [
      { label: 'PAC', value: 107 },
      { label: 'SHO', value: 82 },
      { label: 'PAS', value: 101 },
      { label: 'DRI', value: 99 },
      { label: 'DEF', value: 114 },
      { label: 'PHY', value: 113 },
    ],
    quickSellCoins: 17500,
  },
  {
    templateId: 'master_hakimi_110',
    name: 'A. Hakimi',
    nameAr: 'أشرف حكيمي',
    ovr: 110,
    position: 'RB',
    rarity: 'master',
    nation: 'Morocco',
    nationFlag: '🇲🇦',
    club: 'Paris SG',
    accentColor: '#10b981',
    stats: [
      { label: 'PAC', value: 116 },
      { label: 'SHO', value: 97 },
      { label: 'PAS', value: 106 },
      { label: 'DRI', value: 109 },
      { label: 'DEF', value: 105 },
      { label: 'PHY', value: 106 },
    ],
    quickSellCoins: 16500,
  },
  {
    templateId: 'master_valverde_111',
    name: 'F. Valverde',
    nameAr: 'فيديريكو فالفيردي',
    ovr: 111,
    position: 'CM',
    rarity: 'master',
    nation: 'Uruguay',
    nationFlag: '🇺🇾',
    club: 'Madrid',
    accentColor: '#10b981',
    stats: [
      { label: 'PAC', value: 112 },
      { label: 'SHO', value: 109 },
      { label: 'PAS', value: 110 },
      { label: 'DRI', value: 108 },
      { label: 'DEF', value: 106 },
      { label: 'PHY', value: 111 },
    ],
    quickSellCoins: 18000,
  },
  {
    templateId: 'master_wirtz_112',
    name: 'F. Wirtz',
    nameAr: 'فلوريان فيرتز',
    ovr: 112,
    position: 'CAM',
    rarity: 'master',
    nation: 'Germany',
    nationFlag: '🇩🇪',
    club: 'Leverkusen',
    accentColor: '#10b981',
    stats: [
      { label: 'PAC', value: 109 },
      { label: 'SHO', value: 108 },
      { label: 'PAS', value: 114 },
      { label: 'DRI', value: 115 },
      { label: 'DEF', value: 78 },
      { label: 'PHY', value: 96 },
    ],
    quickSellCoins: 19500,
  },
  {
    templateId: 'master_rafael_leao_111',
    name: 'Rafael Leão',
    nameAr: 'رافاييل لياو',
    ovr: 111,
    position: 'LW',
    rarity: 'master',
    nation: 'Portugal',
    nationFlag: '🇵🇹',
    club: 'AC Milan',
    accentColor: '#10b981',
    stats: [
      { label: 'PAC', value: 116 },
      { label: 'SHO', value: 108 },
      { label: 'PAS', value: 105 },
      { label: 'DRI', value: 114 },
      { label: 'DEF', value: 65 },
      { label: 'PHY', value: 105 },
    ],
    quickSellCoins: 18500,
  },
  {
    templateId: 'master_lautaro_112',
    name: 'L. Martínez',
    nameAr: 'لاوتارو مارتينيز',
    ovr: 112,
    position: 'ST',
    rarity: 'master',
    nation: 'Argentina',
    nationFlag: '🇦🇷',
    club: 'Inter',
    accentColor: '#10b981',
    stats: [
      { label: 'PAC', value: 110 },
      { label: 'SHO', value: 114 },
      { label: 'PAS', value: 102 },
      { label: 'DRI', value: 112 },
      { label: 'DEF', value: 72 },
      { label: 'PHY', value: 111 },
    ],
    quickSellCoins: 20000,
  },
  {
    templateId: 'master_saka_112',
    name: 'B. Saka',
    nameAr: 'بوكايو ساكا',
    ovr: 112,
    position: 'RW',
    rarity: 'master',
    nation: 'England',
    nationFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    club: 'North London',
    accentColor: '#10b981',
    stats: [
      { label: 'PAC', value: 113 },
      { label: 'SHO', value: 110 },
      { label: 'PAS', value: 111 },
      { label: 'DRI', value: 115 },
      { label: 'DEF', value: 82 },
      { label: 'PHY', value: 101 },
    ],
    quickSellCoins: 20000,
  },

  // Icon Tier (114 - 119)
  {
    templateId: 'icon_maldini_117',
    name: 'P. Maldini',
    nameAr: 'باولو مالديني',
    ovr: 117,
    position: 'CB',
    rarity: 'icon',
    nation: 'Italy',
    nationFlag: '🇮🇹',
    club: 'ICON',
    eventLabel: 'ICON',
    accentColor: '#eab308',
    stats: [
      { label: 'PAC', value: 113 },
      { label: 'SHO', value: 88 },
      { label: 'PAS', value: 109 },
      { label: 'DRI', value: 106 },
      { label: 'DEF', value: 120 },
      { label: 'PHY', value: 117 },
    ],
    quickSellCoins: 36000,
  },
  {
    templateId: 'icon_cafu_116',
    name: 'Cafu',
    nameAr: 'كافو',
    ovr: 116,
    position: 'RB',
    rarity: 'icon',
    nation: 'Brazil',
    nationFlag: '🇧🇷',
    club: 'ICON',
    eventLabel: 'ICON',
    accentColor: '#eab308',
    stats: [
      { label: 'PAC', value: 119 },
      { label: 'SHO', value: 101 },
      { label: 'PAS', value: 113 },
      { label: 'DRI', value: 114 },
      { label: 'DEF', value: 114 },
      { label: 'PHY', value: 112 },
    ],
    quickSellCoins: 34000,
  },
  {
    templateId: 'icon_carlos_116',
    name: 'R. Carlos',
    nameAr: 'روبرتو كارلوس',
    ovr: 116,
    position: 'LB',
    rarity: 'icon',
    nation: 'Brazil',
    nationFlag: '🇧🇷',
    club: 'ICON',
    eventLabel: 'ICON',
    accentColor: '#eab308',
    stats: [
      { label: 'PAC', value: 120 },
      { label: 'SHO', value: 115 },
      { label: 'PAS', value: 113 },
      { label: 'DRI', value: 112 },
      { label: 'DEF', value: 111 },
      { label: 'PHY', value: 114 },
    ],
    quickSellCoins: 34000,
  },
  {
    templateId: 'icon_zidane_118',
    name: 'Z. Zidane',
    nameAr: 'زين الدين زيدان',
    ovr: 118,
    position: 'CAM',
    rarity: 'icon',
    nation: 'France',
    nationFlag: '🇫🇷',
    club: 'ICON',
    eventLabel: 'ICON',
    accentColor: '#eab308',
    stats: [
      { label: 'PAC', value: 112 },
      { label: 'SHO', value: 117 },
      { label: 'PAS', value: 120 },
      { label: 'DRI', value: 121 },
      { label: 'DEF', value: 94 },
      { label: 'PHY', value: 113 },
    ],
    quickSellCoins: 42000,
  },
  {
    templateId: 'icon_gullit_119',
    name: 'R. Gullit',
    nameAr: 'رود خوليت',
    ovr: 119,
    position: 'CM',
    rarity: 'icon',
    nation: 'Netherlands',
    nationFlag: '🇳🇱',
    club: 'ICON',
    eventLabel: 'ICON',
    accentColor: '#eab308',
    stats: [
      { label: 'PAC', value: 116 },
      { label: 'SHO', value: 118 },
      { label: 'PAS', value: 118 },
      { label: 'DRI', value: 117 },
      { label: 'DEF', value: 114 },
      { label: 'PHY', value: 120 },
    ],
    quickSellCoins: 48000,
  },
  {
    templateId: 'icon_vandijk_115',
    name: 'V. van Dijk',
    nameAr: 'فيرجيل فان دايك',
    ovr: 115,
    position: 'CB',
    rarity: 'icon',
    nation: 'Netherlands',
    nationFlag: '🇳🇱',
    club: 'Liverpool',
    accentColor: '#eab308',
    stats: [
      { label: 'PAC', value: 111 },
      { label: 'SHO', value: 92 },
      { label: 'PAS', value: 108 },
      { label: 'DRI', value: 104 },
      { label: 'DEF', value: 118 },
      { label: 'PHY', value: 119 },
    ],
    quickSellCoins: 31000,
  },
  {
    templateId: 'icon_alisson_115',
    name: 'Alisson',
    nameAr: 'أليسون بيكر',
    ovr: 115,
    position: 'GK',
    rarity: 'icon',
    nation: 'Brazil',
    nationFlag: '🇧🇷',
    club: 'Liverpool',
    accentColor: '#eab308',
    stats: [
      { label: 'DIV', value: 116 },
      { label: 'HAN', value: 115 },
      { label: 'KIC', value: 114 },
      { label: 'REF', value: 117 },
      { label: 'SPD', value: 96 },
      { label: 'POS', value: 116 },
    ],
    quickSellCoins: 31000,
  },

  // UTOTS Walkout Tier (120 - 121 OVR Max Regular)
  {
    templateId: 'utots_salah_121',
    name: 'M. Salah',
    nameAr: 'محمد صلاح',
    ovr: 121,
    position: 'RW',
    rarity: 'utots',
    nation: 'Egypt',
    nationFlag: '🇪🇬',
    club: 'Liverpool',
    eventLabel: 'UTOTS',
    accentColor: '#38bdf8',
    stats: [
      { label: 'PAC', value: 122 },
      { label: 'SHO', value: 121 },
      { label: 'PAS', value: 118 },
      { label: 'DRI', value: 122 },
      { label: 'DEF', value: 76 },
      { label: 'PHY', value: 110 },
    ],
    quickSellCoins: 75000,
  },
  {
    templateId: 'utots_mbappe_121',
    name: 'K. Mbappé',
    nameAr: 'كيليان مبابي',
    ovr: 121,
    position: 'ST',
    rarity: 'utots',
    nation: 'France',
    nationFlag: '🇫🇷',
    club: 'Madrid',
    eventLabel: 'UTOTS',
    accentColor: '#38bdf8',
    stats: [
      { label: 'PAC', value: 124 },
      { label: 'SHO', value: 121 },
      { label: 'PAS', value: 114 },
      { label: 'DRI', value: 122 },
      { label: 'DEF', value: 64 },
      { label: 'PHY', value: 111 },
    ],
    quickSellCoins: 75000,
  },
  {
    templateId: 'utots_vinicius_120',
    name: 'Vini Jr.',
    nameAr: 'فينيسيوس جونيور',
    ovr: 120,
    position: 'LW',
    rarity: 'utots',
    nation: 'Brazil',
    nationFlag: '🇧🇷',
    club: 'Madrid',
    eventLabel: 'UTOTS',
    accentColor: '#38bdf8',
    stats: [
      { label: 'PAC', value: 123 },
      { label: 'SHO', value: 117 },
      { label: 'PAS', value: 115 },
      { label: 'DRI', value: 123 },
      { label: 'DEF', value: 62 },
      { label: 'PHY', value: 105 },
    ],
    quickSellCoins: 68000,
  },
  {
    templateId: 'utots_bellingham_120',
    name: 'J. Bellingham',
    nameAr: 'جود بيلينجهام',
    ovr: 120,
    position: 'CM',
    rarity: 'utots',
    nation: 'England',
    nationFlag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    club: 'Madrid',
    eventLabel: 'UTOTS',
    accentColor: '#38bdf8',
    stats: [
      { label: 'PAC', value: 117 },
      { label: 'SHO', value: 118 },
      { label: 'PAS', value: 119 },
      { label: 'DRI', value: 120 },
      { label: 'DEF', value: 112 },
      { label: 'PHY', value: 118 },
    ],
    quickSellCoins: 68000,
  },
];

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

let uidCounter = 1;
export function createOwnedCard(template: FutCardTemplate): FutOwnedCard {
  uidCounter += 1;
  return {
    ...template,
    stats: template.stats.map((s) => ({ ...s })) as FutCardTemplate['stats'],
    instanceId: `${template.templateId}_${Date.now().toString(36)}_${uidCounter}_${Math.floor(Math.random() * 9999)}`,
    acquiredAt: Date.now(),
    baseOvr: template.ovr,
    rankLevel: 0,
  };
}

export function createInitialFutState(): UltimateTeamState {
  const goldPool = REGULAR_CARD_POOL.filter((c) => c.rarity === 'gold');
  const usedTemplateIds = new Set<string>();
  const pickStarter = (pos: FutPosition): FutCardTemplate => {
    const found =
      goldPool.find((c) => c.position === pos && !usedTemplateIds.has(c.templateId)) ??
      goldPool.find((c) => !usedTemplateIds.has(c.templateId)) ??
      goldPool[0];
    usedTemplateIds.add(found.templateId);
    return found;
  };

  const inventory: FutOwnedCard[] = [
    createOwnedCard(pickStarter('GK')),
    createOwnedCard(pickStarter('LB')),
    createOwnedCard(pickStarter('CM')),
    createOwnedCard(pickStarter('RW')),
    createOwnedCard(pickStarter('ST')),
  ];

  const activeSquad: Record<FutSlotId, string | null> = {
    GK: inventory[0].instanceId,
    LB: inventory[1].instanceId,
    CM1: inventory[2].instanceId,
    RW: inventory[3].instanceId,
    ST: inventory[4].instanceId,
  };

  const today = getTodayDateKey();
  return {
    clubName: 'نادي أساطير FC 27',
    coins: 75000,
    points: FUT_STARTING_POINTS,
    rankUpPoints: FUT_DAILY_RANK_UP_POINTS,
    lastRankUpClaimDate: today,
    packInventory: 2,
    matchesInCycle: 0,
    pityCounter: 0,
    totalMatchesPlayed: 0,
    totalPacksOpened: 0,
    totalTenPackRewardsEarned: 0,
    inventory,
    activeSquad,
    draft: createNewDraftState(1),
    redeemedCodes: [],
    claimedEventPackIds: [],
    eventPoints: 0,
    eventHubById: createInitialEventHubMap(today),
    claimedEventMissionIds: [],
    claimedEventMilestoneIds: [],
    eventMissionStats: {
      eventMatchesPlayed: 0,
      eventCyclesCompleted: 0,
      eventPointsEarned: 0,
      eventPacksOpened: 0,
      playerUpgradesDone: 0,
    },
  };
}

export function loadFutState(): UltimateTeamState {
  try {
    const raw = window.localStorage.getItem(FUT_STORAGE_KEY);
    if (!raw) return createInitialFutState();
    const parsed = JSON.parse(raw) as Partial<UltimateTeamState>;
    if (!parsed || !Array.isArray(parsed.inventory) || !parsed.activeSquad) {
      return createInitialFutState();
    }
    const base = createInitialFutState();
    const cleanInventory = parsed.inventory
      .filter(
        (c): c is FutOwnedCard =>
          Boolean(
            c &&
              typeof c === 'object' &&
              typeof c.instanceId === 'string' &&
              typeof c.templateId === 'string' &&
              typeof c.name === 'string' &&
              typeof c.nameAr === 'string' &&
              typeof c.ovr === 'number' &&
              Number.isFinite(c.ovr) &&
              typeof c.position === 'string' &&
              Array.isArray(c.stats) &&
              c.stats.length >= 6,
          ),
      )
      .map((c) => {
        const rankLevel =
          typeof c.rankLevel === 'number' && Number.isFinite(c.rankLevel)
            ? Math.min(FUT_MAX_RANK_LEVEL, Math.max(0, Math.floor(c.rankLevel)))
            : 0;
        const baseOvr =
          typeof c.baseOvr === 'number' && Number.isFinite(c.baseOvr)
            ? Math.floor(c.baseOvr)
            : Math.floor(c.ovr) - rankLevel;
        return {
          ...c,
          rankLevel,
          baseOvr,
          ovr: baseOvr + rankLevel,
        };
      });

    const finalInventory =
      cleanInventory.length >= FUT_SQUAD_SIZE ? cleanInventory : base.inventory;

    const loadedDraftRaw =
      parsed.draft &&
      parsed.draft.choicesBySlot &&
      parsed.draft.selectedBySlot
        ? parsed.draft
        : null;

    const loadedDraft: DraftState = loadedDraftRaw
      ? {
          ...base.draft,
          ...loadedDraftRaw,
          choicesBySlot: {
            GK: loadedDraftRaw.choicesBySlot.GK ?? base.draft.choicesBySlot.GK,
            LB: loadedDraftRaw.choicesBySlot.LB ?? base.draft.choicesBySlot.LB,
            CM1: loadedDraftRaw.choicesBySlot.CM1 ?? base.draft.choicesBySlot.CM1,
            RW: loadedDraftRaw.choicesBySlot.RW ?? base.draft.choicesBySlot.RW,
            ST: loadedDraftRaw.choicesBySlot.ST ?? base.draft.choicesBySlot.ST,
          },
          selectedBySlot: {
            GK: loadedDraftRaw.selectedBySlot.GK ?? null,
            LB: loadedDraftRaw.selectedBySlot.LB ?? null,
            CM1: loadedDraftRaw.selectedBySlot.CM1 ?? null,
            RW: loadedDraftRaw.selectedBySlot.RW ?? null,
            ST: loadedDraftRaw.selectedBySlot.ST ?? null,
          },
          rewardCards: Array.isArray(loadedDraftRaw.rewardCards)
            ? loadedDraftRaw.rewardCards
            : [],
        }
      : base.draft;

    const parsedSquad = parsed.activeSquad as Partial<Record<FutSlotId, string | null>>;
    const mergedSquad: Record<FutSlotId, string | null> = {
      GK: parsedSquad.GK ?? null,
      LB: parsedSquad.LB ?? null,
      CM1: parsedSquad.CM1 ?? null,
      RW: parsedSquad.RW ?? null,
      ST: parsedSquad.ST ?? null,
    };

    const validIds = new Set(finalInventory.map((c) => c.instanceId));
    const needsSquadRepair = FUT_5V5_SLOTS.some(
      (s) => !mergedSquad[s.slotId] || !validIds.has(mergedSquad[s.slotId]!),
    );

    const today = getTodayDateKey();
    const rawRankPts =
      typeof parsed.rankUpPoints === 'number' && Number.isFinite(parsed.rankUpPoints)
        ? Math.max(0, Math.floor(parsed.rankUpPoints))
        : 0;
    const prevClaimDate =
      typeof parsed.lastRankUpClaimDate === 'string' ? parsed.lastRankUpClaimDate : '';
    // Automatically grant daily 5,000 rank-up points if migrating from old save without field
    const rankUpPoints = prevClaimDate === '' ? rawRankPts + FUT_DAILY_RANK_UP_POINTS : rawRankPts;
    const lastRankUpClaimDate = prevClaimDate === '' ? today : prevClaimDate;

    const loadedState: UltimateTeamState = {
      ...base,
      ...parsed,
      inventory: finalInventory,
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, parsed.coins) : base.coins,
      points: typeof parsed.points === 'number' && Number.isFinite(parsed.points) ? Math.max(0, parsed.points) : base.points,
      rankUpPoints,
      lastRankUpClaimDate,
      packInventory:
        typeof parsed.packInventory === 'number' && Number.isFinite(parsed.packInventory)
          ? Math.max(0, parsed.packInventory)
          : base.packInventory,
      matchesInCycle:
        typeof parsed.matchesInCycle === 'number' && Number.isFinite(parsed.matchesInCycle)
          ? Math.min(FUT_MATCHES_FOR_REWARD - 1, Math.max(0, parsed.matchesInCycle))
          : 0,
      pityCounter:
        typeof parsed.pityCounter === 'number' && Number.isFinite(parsed.pityCounter)
          ? Math.min(FUT_PITY_TARGET - 1, Math.max(0, parsed.pityCounter))
          : 0,
      activeSquad: mergedSquad,
      draft: loadedDraft,
      redeemedCodes: Array.isArray(parsed.redeemedCodes) ? parsed.redeemedCodes : [],
      claimedEventPackIds: Array.isArray(parsed.claimedEventPackIds)
        ? parsed.claimedEventPackIds
        : [],
      eventPoints:
        typeof parsed.eventPoints === 'number' && Number.isFinite(parsed.eventPoints)
          ? Math.max(0, Math.floor(parsed.eventPoints))
          : 0,
      eventHubById: (() => {
        const defaults = createInitialEventHubMap(today);
        const rawMap = parsed.eventHubById;
        if (!rawMap || typeof rawMap !== 'object') return defaults;
        for (const ev of FC_EVENTS) {
          const entry = rawMap[ev.id];
          if (entry && typeof entry === 'object') {
            const isSameDay = entry.lastCycleDate === today;
            defaults[ev.id] = {
              matchesCompleted:
                typeof entry.matchesCompleted === 'number' && Number.isFinite(entry.matchesCompleted)
                  ? Math.min(EVENT_MATCHES_REQUIRED_TO_UNLOCK - 1, Math.max(0, Math.floor(entry.matchesCompleted)))
                  : 0,
              qualifiedPacksReady:
                typeof entry.qualifiedPacksReady === 'number' && Number.isFinite(entry.qualifiedPacksReady)
                  ? Math.max(0, Math.floor(entry.qualifiedPacksReady))
                  : 0,
              totalPacksOpened:
                typeof entry.totalPacksOpened === 'number' && Number.isFinite(entry.totalPacksOpened)
                  ? Math.max(0, Math.floor(entry.totalPacksOpened))
                  : 0,
              totalCyclesCompleted:
                typeof entry.totalCyclesCompleted === 'number' && Number.isFinite(entry.totalCyclesCompleted)
                  ? Math.max(0, Math.floor(entry.totalCyclesCompleted))
                  : 0,
              pityCounter:
                typeof entry.pityCounter === 'number' && Number.isFinite(entry.pityCounter)
                  ? Math.min(ECONOMY_GUARDRAILS.eventPackPityTarget - 1, Math.max(0, Math.floor(entry.pityCounter)))
                  : 0,
              dailyCyclesCompleted: isSameDay && typeof entry.dailyCyclesCompleted === 'number'
                ? Math.max(0, Math.floor(entry.dailyCyclesCompleted))
                : 0,
              lastCycleDate: today,
            };
          }
        }
        return defaults;
      })(),
      claimedEventMissionIds: Array.isArray(parsed.claimedEventMissionIds)
        ? parsed.claimedEventMissionIds
        : [],
      claimedEventMilestoneIds: Array.isArray(parsed.claimedEventMilestoneIds)
        ? parsed.claimedEventMilestoneIds
        : [],
      eventMissionStats: {
        eventMatchesPlayed:
          typeof parsed.eventMissionStats?.eventMatchesPlayed === 'number'
            ? Math.max(0, Math.floor(parsed.eventMissionStats.eventMatchesPlayed))
            : 0,
        eventCyclesCompleted:
          typeof parsed.eventMissionStats?.eventCyclesCompleted === 'number'
            ? Math.max(0, Math.floor(parsed.eventMissionStats.eventCyclesCompleted))
            : 0,
        eventPointsEarned:
          typeof parsed.eventMissionStats?.eventPointsEarned === 'number'
            ? Math.max(0, Math.floor(parsed.eventMissionStats.eventPointsEarned))
            : 0,
        eventPacksOpened:
          typeof parsed.eventMissionStats?.eventPacksOpened === 'number'
            ? Math.max(0, Math.floor(parsed.eventMissionStats.eventPacksOpened))
            : 0,
        playerUpgradesDone:
          typeof parsed.eventMissionStats?.playerUpgradesDone === 'number'
            ? Math.max(0, Math.floor(parsed.eventMissionStats.playerUpgradesDone))
            : 0,
      },
    };

    return needsSquadRepair ? autoBuildBestSquad(loadedState) : loadedState;
  } catch {
    return createInitialFutState();
  }
}

export function saveFutState(state: UltimateTeamState): void {
  try {
    window.localStorage.setItem(FUT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota error
  }
}

export function isGoldenCardTemplate(
  card: Pick<FutCardTemplate, 'rarity' | 'isShapeshifter'>,
): boolean {
  return Boolean(card.isShapeshifter || card.rarity === 'shapeshifters' || card.rarity === 'gold');
}

/**
 * Equal 33.3% (1/3) drop rate for each Golden Shapeshifter card:
 * - 124 OVR André Onana (RW): 33.3%
 * - 123 OVR Harry Maguire (ST): 33.3%
 * - 122 OVR Jan Koller (GK): 33.3%
 * Strictly excludes already-owned Golden cards when ownedTemplateIds is provided.
 */
export function rollShapeshifterPity(
  rng: () => number = Math.random,
  ownedTemplateIds?: Set<string>,
): FutCardTemplate {
  const candidates = ownedTemplateIds
    ? SHAPESHIFTERS_POOL.filter((item) => !ownedTemplateIds.has(item.card.templateId))
    : SHAPESHIFTERS_POOL;

  const activePool = candidates.length > 0 ? candidates : SHAPESHIFTERS_POOL;
  const r = Math.min(0.9999999, Math.max(0, rng()));
  const idx = Math.min(activePool.length - 1, Math.floor(r * activePool.length));
  return activePool[idx].card;
}

/**
 * Regular pack drop pool (strictly <= 121 OVR), balanced tiers (not flooded with 100 OVR gold):
 * - 30% Gold (98-104)
 * - 38% Master (109-112)
 * - 22% Icon (115-119)
 * - 10% UTOTS Walkout (120-121)
 * Never pulls an already-owned Golden card.
 */
export function rollRegularPackCard(
  rng: () => number = Math.random,
  ownedTemplateIds?: Set<string>,
): FutCardTemplate {
  const tierRoll = rng();
  let rarity: FutRarity = 'gold';
  if (tierRoll >= 0.90) rarity = 'utots';
  else if (tierRoll >= 0.68) rarity = 'icon';
  else if (tierRoll >= 0.30) rarity = 'master';

  const combinedRegularPool = [...REGULAR_CARD_POOL, ...PACK_EXTRA_GOLD_CARDS];
  let pool = combinedRegularPool.filter((c) => c.rarity === rarity);

  if (ownedTemplateIds) {
    if (rarity === 'gold') {
      const unownedGold = pool.filter((c) => !ownedTemplateIds.has(c.templateId));
      if (unownedGold.length > 0) {
        pool = unownedGold;
      } else {
        // Impossible to get the same gold card twice -> automatically upgrade to non-gold tier
        const upgradedUnowned = REGULAR_CARD_POOL.filter(
          (c) => c.rarity !== 'gold' && !ownedTemplateIds.has(c.templateId),
        );
        pool =
          upgradedUnowned.length > 0
            ? upgradedUnowned
            : REGULAR_CARD_POOL.filter((c) => c.rarity !== 'gold');
      }
    } else {
      const unownedInTier = pool.filter((c) => !ownedTemplateIds.has(c.templateId));
      if (unownedInTier.length > 0) pool = unownedInTier;
    }
  }

  const pickIdx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[pickIdx] ?? REGULAR_CARD_POOL[0];
}

function pickNonDuplicateGoldenOrReward(
  ownedTemplateIds: Set<string>,
  rng: () => number,
): FutCardTemplate {
  const unownedShapeshifters = SHAPESHIFTERS_POOL.filter(
    (entry) => !ownedTemplateIds.has(entry.card.templateId),
  );
  if (unownedShapeshifters.length > 0) {
    const r = Math.min(0.9999999, Math.max(0, rng()));
    const idx = Math.min(
      unownedShapeshifters.length - 1,
      Math.floor(r * unownedShapeshifters.length),
    );
    return unownedShapeshifters[idx].card;
  }

  // All 3 Golden Shapeshifters are already owned -> pull an unowned 124/high star instead
  // so it is strictly impossible to ever receive the same Golden card twice in packs.
  const unownedBonus = [
    ...DRAFT_124_REWARD_POOL,
    ...POINTS_SHOP_PLAYERS,
    ...REGULAR_CARD_POOL.filter((c) => c.rarity !== 'gold'),
  ].filter((c) => !ownedTemplateIds.has(c.templateId));

  if (unownedBonus.length > 0) {
    const r = Math.min(0.9999999, Math.max(0, rng()));
    const idx = Math.min(unownedBonus.length - 1, Math.floor(r * unownedBonus.length));
    return unownedBonus[idx];
  }

  const nonGolden = REGULAR_CARD_POOL.filter((c) => c.rarity !== 'gold');
  const idx = Math.min(nonGolden.length - 1, Math.floor(rng() * nonGolden.length));
  return nonGolden[idx] ?? REGULAR_CARD_POOL[REGULAR_CARD_POOL.length - 1];
}

export function openFutPack(
  state: UltimateTeamState,
  rng: () => number = Math.random,
): { nextState: UltimateTeamState; result: FutPackOpenResult } | null {
  if (state.packInventory <= 0) return null;

  const ownedTemplateIds = new Set(state.inventory.map((c) => c.templateId));
  const nextPityRaw = state.pityCounter + 1;
  const isGuaranteedShapeshifter = nextPityRaw >= FUT_PITY_TARGET;

  // Guaranteed 10th pack: 100% Golden Shapeshifter (never duplicate owned Golden card)
  // Non-guaranteed packs (1-9): 10% chance for Golden Shapeshifter!
  const hitRegularGolden = !isGuaranteedShapeshifter && rng() < FUT_REGULAR_GOLDEN_CHANCE;
  const isGoldenPull = isGuaranteedShapeshifter || hitRegularGolden;

  const template = isGoldenPull
    ? pickNonDuplicateGoldenOrReward(ownedTemplateIds, rng)
    : rollRegularPackCard(rng, ownedTemplateIds);

  const isDuplicate = ownedTemplateIds.has(template.templateId);
  const owned = createOwnedCard(template);
  const pityAfter = isGuaranteedShapeshifter ? 0 : nextPityRaw;

  const nextState: UltimateTeamState = {
    ...state,
    packInventory: state.packInventory - 1,
    points: state.points + 120,
    pityCounter: pityAfter,
    totalPacksOpened: state.totalPacksOpened + 1,
    inventory: [owned, ...state.inventory],
  };

  return {
    nextState,
    result: {
      card: owned,
      isWalkout: Boolean(owned.isShapeshifter) || owned.ovr >= 120,
      isGuaranteedShapeshifter,
      isDuplicate,
      pityAfter,
    },
  };
}

export function openUpToTenPacks(
  state: UltimateTeamState,
  rng: () => number = Math.random,
): {
  nextState: UltimateTeamState;
  results: FutPackOpenResult[];
  highlightResult: FutPackOpenResult | null;
} {
  const count = Math.min(10, state.packInventory);
  let cur = state;
  const results: FutPackOpenResult[] = [];
  for (let i = 0; i < count; i++) {
    const opened = openFutPack(cur, rng);
    if (!opened) break;
    cur = opened.nextState;
    results.push(opened.result);
  }

  let highlightResult: FutPackOpenResult | null = null;
  for (const res of results) {
    if (
      !highlightResult ||
      (res.isGuaranteedShapeshifter && !highlightResult.isGuaranteedShapeshifter) ||
      res.card.ovr > highlightResult.card.ovr
    ) {
      highlightResult = res;
    }
  }

  return { nextState: cur, results, highlightResult };
}

export function buyFutPacks(
  state: UltimateTeamState,
  count: 1 | 10,
): { nextState: UltimateTeamState; purchased: boolean } {
  const cost = count === 10 ? FUT_TEN_PACK_COST : FUT_SINGLE_PACK_COST;
  if (state.coins < cost) return { nextState: state, purchased: false };
  return {
    purchased: true,
    nextState: {
      ...state,
      coins: state.coins - cost,
      packInventory: state.packInventory + count,
    },
  };
}

export function buyPlayerWithPoints(
  state: UltimateTeamState,
  templateId: string,
): {
  nextState: UltimateTeamState;
  purchased: boolean;
  reason?: 'not_found' | 'already_owned' | 'insufficient_points';
  card?: FutOwnedCard;
} {
  const item = POINTS_SHOP_PLAYERS.find((p) => p.templateId === templateId);
  if (!item) return { nextState: state, purchased: false, reason: 'not_found' };
  if (state.inventory.some((c) => c.templateId === templateId)) {
    return { nextState: state, purchased: false, reason: 'already_owned' };
  }
  if (state.points < item.pointsCost) {
    return { nextState: state, purchased: false, reason: 'insufficient_points' };
  }

  const { pointsCost: _cost, ...template } = item;
  const owned = createOwnedCard(template);
  return {
    purchased: true,
    card: owned,
    nextState: {
      ...state,
      points: state.points - item.pointsCost,
      inventory: [owned, ...state.inventory],
    },
  };
}

export function redeemRaremanCode(state: UltimateTeamState): {
  nextState: UltimateTeamState;
  card: FutOwnedCard;
  alreadyRedeemed: boolean;
} {
  const existing = state.inventory.find(
    (c) => c.templateId === RAREMAN_SALAH_RW.templateId,
  );
  const prevCodes = Array.isArray(state.redeemedCodes) ? state.redeemedCodes : [];
  const alreadyFlagged = prevCodes.includes('rareman');

  if (existing || alreadyFlagged) {
    return {
      nextState: state,
      card: existing ?? createOwnedCard(RAREMAN_SALAH_RW),
      alreadyRedeemed: true,
    };
  }

  const owned = createOwnedCard(RAREMAN_SALAH_RW);
  return {
    alreadyRedeemed: false,
    card: owned,
    nextState: {
      ...state,
      inventory: [owned, ...state.inventory],
      redeemedCodes: [...prevCodes, 'rareman'],
    },
  };
}

export function grantRobertoCarlos127(state: UltimateTeamState): {
  nextState: UltimateTeamState;
  card: FutOwnedCard;
  alreadyOwned: boolean;
} {
  const existing = state.inventory.find(
    (c) => c.templateId === ROBERTO_CARLOS_127_LB.templateId,
  );
  const prevCodes = Array.isArray(state.redeemedCodes) ? state.redeemedCodes : [];
  const alreadyFlagged = prevCodes.includes('roberto_carlos_127');

  if (existing || alreadyFlagged) {
    return {
      nextState: state,
      card: existing ?? createOwnedCard(ROBERTO_CARLOS_127_LB),
      alreadyOwned: true,
    };
  }

  const owned = createOwnedCard(ROBERTO_CARLOS_127_LB);
  return {
    alreadyOwned: false,
    card: owned,
    nextState: {
      ...state,
      inventory: [owned, ...state.inventory],
      redeemedCodes: [...prevCodes, 'roberto_carlos_127'],
    },
  };
}

export function recordFutMatchCompleted(
  state: UltimateTeamState,
  outcome: { won: boolean; draw: boolean },
): { nextState: UltimateTeamState; summary: FutMatchProgressSummary } {
  const coinsEarned = outcome.won ? 25000 : outcome.draw ? 14000 : 8000;
  const pointsEarned = outcome.won ? 450 : outcome.draw ? 250 : 150;
  const incremented = state.matchesInCycle + 1;
  const rewardedTenPacks = incremented >= FUT_MATCHES_FOR_REWARD;
  const matchesInCycle = rewardedTenPacks ? 0 : incremented;

  const nextState: UltimateTeamState = {
    ...state,
    coins: state.coins + coinsEarned,
    points: state.points + pointsEarned,
    matchesInCycle,
    packInventory: state.packInventory + (rewardedTenPacks ? FUT_PACKS_PER_REWARD : 0),
    totalMatchesPlayed: state.totalMatchesPlayed + 1,
    totalTenPackRewardsEarned:
      state.totalTenPackRewardsEarned + (rewardedTenPacks ? 1 : 0),
  };

  return {
    nextState,
    summary: {
      matchesInCycle,
      rewardedTenPacks,
      coinsEarned,
      pointsEarned,
    },
  };
}

export function assignPlayerToSlot(
  state: UltimateTeamState,
  slotId: FutSlotId,
  instanceId: string,
): UltimateTeamState {
  const cardExists = state.inventory.some((c) => c.instanceId === instanceId);
  if (!cardExists) return state;

  const nextSquad = { ...state.activeSquad };
  const prevInSlot = nextSquad[slotId];

  // If the chosen player is already assigned elsewhere, swap cleanly
  const existingSlot = (Object.keys(nextSquad) as FutSlotId[]).find(
    (k) => nextSquad[k] === instanceId,
  );
  if (existingSlot && existingSlot !== slotId) {
    nextSquad[existingSlot] = prevInSlot;
  }
  nextSquad[slotId] = instanceId;

  return {
    ...state,
    activeSquad: nextSquad,
  };
}

export function autoBuildBestSquad(state: UltimateTeamState): UltimateTeamState {
  const sorted = [...state.inventory].sort((a, b) => b.ovr - a.ovr);
  const used = new Set<string>();
  const nextSquad: Record<FutSlotId, string | null> = {
    GK: null,
    LB: null,
    CM1: null,
    RW: null,
    ST: null,
  };

  // Pass 1: exact position matches
  for (const slot of FUT_5V5_SLOTS) {
    const match = sorted.find(
      (c) => c.position === slot.requiredPos && !used.has(c.instanceId),
    );
    if (match) {
      nextSquad[slot.slotId] = match.instanceId;
      used.add(match.instanceId);
    }
  }

  // Pass 2: accepted secondary positions
  for (const slot of FUT_433_SLOTS) {
    if (nextSquad[slot.slotId]) continue;
    const alt = sorted.find(
      (c) =>
        slot.acceptedPositions.includes(c.position) && !used.has(c.instanceId),
    );
    if (alt) {
      nextSquad[slot.slotId] = alt.instanceId;
      used.add(alt.instanceId);
    }
  }

  // Pass 3: fill any remaining empty slots
  for (const slot of FUT_433_SLOTS) {
    if (nextSquad[slot.slotId]) continue;
    const anyCard = sorted.find((c) => !used.has(c.instanceId));
    if (anyCard) {
      nextSquad[slot.slotId] = anyCard.instanceId;
      used.add(anyCard.instanceId);
    }
  }

  return {
    ...state,
    activeSquad: nextSquad,
  };
}

export function getDuplicateCardIds(state: UltimateTeamState): Set<string> {
  const activeSet = new Set(
    Object.values(state.activeSquad).filter((v): v is string => Boolean(v)),
  );
  const grouped = new Map<string, FutOwnedCard[]>();
  for (const card of state.inventory) {
    const arr = grouped.get(card.templateId) ?? [];
    arr.push(card);
    grouped.set(card.templateId, arr);
  }

  const dupes = new Set<string>();
  for (const cards of grouped.values()) {
    if (cards.length <= 1) continue;
    // Keep the one in activeSquad (or newest/first) and mark extras as duplicates
    const sorted = [...cards].sort((a, b) => {
      const aActive = activeSet.has(a.instanceId) ? 1 : 0;
      const bActive = activeSet.has(b.instanceId) ? 1 : 0;
      if (aActive !== bActive) return bActive - aActive;
      return b.ovr - a.ovr;
    });
    for (let i = 1; i < sorted.length; i++) {
      dupes.add(sorted[i].instanceId);
    }
  }
  return dupes;
}

export function quickSellCard(
  state: UltimateTeamState,
  instanceId: string,
): { nextState: UltimateTeamState; coinsGained: number } {
  const target = state.inventory.find((c) => c.instanceId === instanceId);
  if (!target) return { nextState: state, coinsGained: 0 };

  // Prevent dropping below 5 cards so 5v5 squad remains playable
  if (state.inventory.length <= FUT_SQUAD_SIZE) {
    return { nextState: state, coinsGained: 0 };
  }

  const nextSquad = { ...state.activeSquad };
  const remaining = state.inventory.filter((c) => c.instanceId !== instanceId);

  for (const slot of FUT_433_SLOTS) {
    if (nextSquad[slot.slotId] === instanceId) {
      const activeIds = new Set(
        Object.values(nextSquad).filter((v): v is string => Boolean(v) && v !== instanceId),
      );
      const replacement =
        remaining.find((c) => c.position === slot.requiredPos && !activeIds.has(c.instanceId)) ??
        remaining.find((c) => !activeIds.has(c.instanceId)) ??
        null;
      nextSquad[slot.slotId] = replacement ? replacement.instanceId : null;
    }
  }

  return {
    coinsGained: target.quickSellCoins,
    nextState: {
      ...state,
      coins: state.coins + target.quickSellCoins,
      inventory: remaining,
      activeSquad: nextSquad,
    },
  };
}

export function quickSellAllDuplicates(
  state: UltimateTeamState,
): { nextState: UltimateTeamState; soldCount: number; coinsGained: number } {
  const dupes = getDuplicateCardIds(state);
  if (dupes.size === 0) {
    return { nextState: state, soldCount: 0, coinsGained: 0 };
  }
  let coinsGained = 0;
  let remainingCount = state.inventory.length;
  const kept: FutOwnedCard[] = [];
  for (const card of state.inventory) {
    if (dupes.has(card.instanceId) && remainingCount > FUT_SQUAD_SIZE) {
      coinsGained += card.quickSellCoins;
      remainingCount -= 1;
    } else {
      kept.push(card);
    }
  }

  return {
    soldCount: state.inventory.length - kept.length,
    coinsGained,
    nextState: {
      ...state,
      coins: state.coins + coinsGained,
      inventory: kept,
    },
  };
}

export function calculateFutSquadMetrics(state: UltimateTeamState): {
  teamOvr: number;
  chemistry: number;
  filledCount: number;
  hasOnanaRw: boolean;
  hasMaguireSt: boolean;
  hasKollerGk: boolean;
  starters: { slotId: FutSlotId; card: FutOwnedCard | null }[];
} {
  const byId = new Map(state.inventory.map((c) => [c.instanceId, c]));
  let ovrSum = 0;
  let filledCount = 0;
  let chemistry = 0;
  let hasOnanaRw = false;
  let hasMaguireSt = false;
  let hasKollerGk = false;

  const starters = FUT_433_SLOTS.map((slot) => {
    const id = state.activeSquad[slot.slotId];
    const card = id ? (byId.get(id) ?? null) : null;
    if (card) {
      filledCount += 1;
      ovrSum += card.ovr;
      if (card.position === slot.requiredPos) chemistry += 3;
      else if (slot.acceptedPositions.includes(card.position)) chemistry += 2;
      else chemistry += 1;

      if (card.templateId === SHAPESHIFTERS_ONANA_RW.templateId) hasOnanaRw = true;
      if (card.templateId === SHAPESHIFTERS_MAGUIRE_ST.templateId) hasMaguireSt = true;
      if (card.templateId === SHAPESHIFTERS_KOLLER_GK.templateId) hasKollerGk = true;
    }
    return { slotId: slot.slotId, card };
  });

  const teamOvr = filledCount > 0 ? Math.round(ovrSum / filledCount) : 0;

  return {
    teamOvr,
    chemistry: Math.min(FUT_MAX_CHEMISTRY, chemistry),
    filledCount,
    hasOnanaRw,
    hasMaguireSt,
    hasKollerGk,
    starters,
  };
}

/* ===========================
   FUT DRAFT ENGINE (120-127 OVR, 4 MATCHES UNDEFEATED -> 3x 124 OVR DIFFERENT POSITIONS)
   =========================== */

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function computeDraftMetrics(
  selectedBySlot: Record<FutSlotId, FutCardTemplate | null>,
): { ovr: number; chemistry: number; filledCount: number } {
  let sum = 0;
  let filledCount = 0;
  let chemistry = 0;
  for (const slot of FUT_433_SLOTS) {
    const card = selectedBySlot[slot.slotId];
    if (!card) continue;
    filledCount += 1;
    sum += card.ovr;
    if (card.position === slot.requiredPos) chemistry += 3;
    else if (slot.acceptedPositions.includes(card.position)) chemistry += 2;
    else chemistry += 1;
  }
  return {
    ovr: filledCount > 0 ? Math.round(sum / filledCount) : 0,
    chemistry: Math.min(FUT_MAX_CHEMISTRY, chemistry),
    filledCount,
  };
}

export function createNewDraftState(
  draftNumber = 1,
  rng: () => number = Math.random,
): DraftState {
  const usedIds = new Set<string>();
  const choicesBySlot = {} as Record<FutSlotId, FutCardTemplate[]>;
  const selectedBySlot = {} as Record<FutSlotId, FutCardTemplate | null>;

  for (const slot of FUT_433_SLOTS) {
    const exactCandidates = shuffleWithRng(
      DRAFT_PLAYER_POOL.filter(
        (c) => c.position === slot.requiredPos && !usedIds.has(c.templateId),
      ),
      rng,
    );
    const secondaryCandidates = shuffleWithRng(
      DRAFT_PLAYER_POOL.filter(
        (c) =>
          c.position !== slot.requiredPos &&
          slot.acceptedPositions.includes(c.position) &&
          !usedIds.has(c.templateId),
      ),
      rng,
    );
    const combined = [...exactCandidates, ...secondaryCandidates].slice(0, 4);
    for (const pick of combined) {
      usedIds.add(pick.templateId);
    }
    choicesBySlot[slot.slotId] = combined;
    selectedBySlot[slot.slotId] = null;
  }

  return {
    status: 'picking',
    choicesBySlot,
    selectedBySlot,
    wins: 0,
    losses: 0,
    draftedTeamOvr: 0,
    draftedChemistry: 0,
    rewardClaimed: false,
    rewardCards: [],
    draftNumber,
  };
}

export function selectDraftSlotPlayer(
  state: UltimateTeamState,
  slotId: FutSlotId,
  templateId: string,
): UltimateTeamState {
  if (state.draft.status !== 'picking') return state;
  const choices = state.draft.choicesBySlot[slotId] ?? [];
  const chosen = choices.find((c) => c.templateId === templateId);
  if (!chosen) return state;

  const nextSelected = {
    ...state.draft.selectedBySlot,
    [slotId]: chosen,
  };
  const metrics = computeDraftMetrics(nextSelected);
  const allFilled = metrics.filledCount === FUT_433_SLOTS.length;

  return {
    ...state,
    draft: {
      ...state.draft,
      selectedBySlot: nextSelected,
      draftedTeamOvr: metrics.ovr,
      draftedChemistry: metrics.chemistry,
      status: allFilled ? 'in_progress' : 'picking',
    },
  };
}

export function autoPickRemainingDraft(
  state: UltimateTeamState,
  rng: () => number = Math.random,
): UltimateTeamState {
  if (state.draft.status !== 'picking') return state;
  const nextSelected = { ...state.draft.selectedBySlot };

  for (const slot of FUT_433_SLOTS) {
    if (nextSelected[slot.slotId]) continue;
    const choices = state.draft.choicesBySlot[slot.slotId] ?? [];
    if (choices.length === 0) continue;
    // Prefer top-OVR choices with light variety
    const sorted = [...choices].sort((a, b) => b.ovr - a.ovr);
    const idx = Math.min(sorted.length - 1, Math.floor(rng() * Math.min(2, sorted.length)));
    nextSelected[slot.slotId] = sorted[idx];
  }

  const metrics = computeDraftMetrics(nextSelected);
  const allFilled = metrics.filledCount === FUT_433_SLOTS.length;

  return {
    ...state,
    draft: {
      ...state.draft,
      selectedBySlot: nextSelected,
      draftedTeamOvr: metrics.ovr,
      draftedChemistry: metrics.chemistry,
      status: allFilled ? 'in_progress' : 'picking',
    },
  };
}

export function pickThreeDraft124Rewards(
  inventory: FutOwnedCard[],
  rng: () => number = Math.random,
): FutCardTemplate[] {
  const ownedIds = new Set(inventory.map((c) => c.templateId));
  const defPositions: FutPosition[] = ['GK', 'LB', 'CB', 'RB'];
  const midPositions: FutPosition[] = ['CM', 'CAM'];
  const attPositions: FutPosition[] = ['LW', 'ST', 'RW'];

  const pickFromGroup = (
    positions: FutPosition[],
    usedPos: Set<FutPosition>,
    usedIds: Set<string>,
  ): FutCardTemplate | null => {
    const groupPool = DRAFT_124_REWARD_POOL.filter(
      (c) =>
        c.ovr === 124 &&
        positions.includes(c.position) &&
        !usedPos.has(c.position) &&
        !usedIds.has(c.templateId),
    );
    const unowned = groupPool.filter((c) => !ownedIds.has(c.templateId));
    const candidates = shuffleWithRng(unowned.length > 0 ? unowned : groupPool, rng);
    return candidates[0] ?? null;
  };

  const usedPos = new Set<FutPosition>();
  const usedIds = new Set<string>();
  const picked: FutCardTemplate[] = [];

  for (const group of [attPositions, midPositions, defPositions]) {
    const card = pickFromGroup(group, usedPos, usedIds);
    if (card) {
      picked.push(card);
      usedPos.add(card.position);
      usedIds.add(card.templateId);
    }
  }

  // Safety backfill if fewer than 3
  if (picked.length < 3) {
    const remaining = shuffleWithRng(
      DRAFT_124_REWARD_POOL.filter(
        (c) => c.ovr === 124 && !usedPos.has(c.position) && !usedIds.has(c.templateId),
      ),
      rng,
    );
    for (const extra of remaining) {
      if (picked.length >= 3) break;
      picked.push(extra);
      usedPos.add(extra.position);
      usedIds.add(extra.templateId);
    }
  }

  return picked;
}

export function recordDraftMatchResult(
  state: UltimateTeamState,
  outcome: { won: boolean; draw: boolean },
  rng: () => number = Math.random,
): { nextState: UltimateTeamState; summary: DraftMatchSummary } {
  const roundPlayed = Math.min(FUT_DRAFT_MATCHES_REQUIRED, state.draft.wins + 1);
  const { nextState: stateAfterPackProgress, summary: packProgress } =
    recordFutMatchCompleted(state, outcome);

  if (state.draft.status !== 'in_progress') {
    return {
      nextState: stateAfterPackProgress,
      summary: {
        roundPlayed,
        won: outcome.won,
        draw: outcome.draw,
        winsTotal: state.draft.wins,
        lossesTotal: state.draft.losses,
        championUnlocked: false,
        rewardCards: [],
        coinsEarned: packProgress.coinsEarned,
        pointsEarned: packProgress.pointsEarned,
        packProgress,
      },
    };
  }

  if (outcome.draw) {
    // Draw does not eliminate or record a loss; player can replay this round to keep undefeated streak
    return {
      nextState: stateAfterPackProgress,
      summary: {
        roundPlayed,
        won: false,
        draw: true,
        winsTotal: state.draft.wins,
        lossesTotal: state.draft.losses,
        championUnlocked: false,
        rewardCards: [],
        coinsEarned: packProgress.coinsEarned,
        pointsEarned: packProgress.pointsEarned,
        packProgress,
      },
    };
  }

  if (outcome.won) {
    const winsTotal = state.draft.wins + 1;
    const championUnlocked = winsTotal >= FUT_DRAFT_MATCHES_REQUIRED && state.draft.losses === 0;
    const extraCoins = championUnlocked ? 120000 : 15000;
    const extraPoints = championUnlocked ? 2000 : 250;
    const extraPacks = championUnlocked ? 2 : 0;

    const rewardTemplates = championUnlocked
      ? pickThreeDraft124Rewards(stateAfterPackProgress.inventory, rng)
      : [];
    const rewardCards = rewardTemplates.map((tpl) => createOwnedCard(tpl));

    const nextState: UltimateTeamState = {
      ...stateAfterPackProgress,
      coins: stateAfterPackProgress.coins + extraCoins,
      points: stateAfterPackProgress.points + extraPoints,
      packInventory: stateAfterPackProgress.packInventory + extraPacks,
      inventory: [...rewardCards, ...stateAfterPackProgress.inventory],
      draft: {
        ...stateAfterPackProgress.draft,
        wins: winsTotal,
        status: championUnlocked ? 'won_champion' : 'in_progress',
        rewardClaimed: championUnlocked,
        rewardCards,
      },
    };

    return {
      nextState,
      summary: {
        roundPlayed,
        won: true,
        draw: false,
        winsTotal,
        lossesTotal: state.draft.losses,
        championUnlocked,
        rewardCards,
        coinsEarned: packProgress.coinsEarned + extraCoins,
        pointsEarned: packProgress.pointsEarned + extraPoints,
        packProgress,
      },
    };
  }

  // Lost a match -> undefeated Draft run ends with consolation bonus based on wins
  const consolationCoins = state.draft.wins * 10000;
  const consolationPoints = state.draft.wins * 150;
  const nextState: UltimateTeamState = {
    ...stateAfterPackProgress,
    coins: stateAfterPackProgress.coins + consolationCoins,
    points: stateAfterPackProgress.points + consolationPoints,
    draft: {
      ...stateAfterPackProgress.draft,
      losses: state.draft.losses + 1,
      status: 'eliminated',
    },
  };

  return {
    nextState,
    summary: {
      roundPlayed,
      won: false,
      draw: false,
      winsTotal: state.draft.wins,
      lossesTotal: state.draft.losses + 1,
      championUnlocked: false,
      rewardCards: [],
      coinsEarned: packProgress.coinsEarned + consolationCoins,
      pointsEarned: packProgress.pointsEarned + consolationPoints,
      packProgress,
    },
  };
}

export function restartFutDraft(
  state: UltimateTeamState,
  rng: () => number = Math.random,
): UltimateTeamState {
  return {
    ...state,
    draft: createNewDraftState(state.draft.draftNumber + 1, rng),
  };
}

/* ===========================
   DAILY RANK-UP / REFINEMENT SYSTEM (5,000 PTS/DAY, MAX 6 UPGRADES = +6 OVR)
   =========================== */

export function canClaimDailyRankUp(
  state: UltimateTeamState,
  dateKey: string = getTodayDateKey(),
): boolean {
  return state.lastRankUpClaimDate !== dateKey;
}

export function claimDailyRankUpPoints(
  state: UltimateTeamState,
  dateKey: string = getTodayDateKey(),
): { nextState: UltimateTeamState; claimed: boolean; pointsAdded: number } {
  if (!canClaimDailyRankUp(state, dateKey)) {
    return { nextState: state, claimed: false, pointsAdded: 0 };
  }
  return {
    claimed: true,
    pointsAdded: FUT_DAILY_RANK_UP_POINTS,
    nextState: {
      ...state,
      rankUpPoints: state.rankUpPoints + FUT_DAILY_RANK_UP_POINTS,
      lastRankUpClaimDate: dateKey,
    },
  };
}

export function getCardRankLevel(card: Pick<FutOwnedCard, 'rankLevel'>): number {
  return typeof card.rankLevel === 'number' && Number.isFinite(card.rankLevel)
    ? Math.min(FUT_MAX_RANK_LEVEL, Math.max(0, Math.floor(card.rankLevel)))
    : 0;
}

export function getCardBaseOvr(
  card: Pick<FutOwnedCard, 'ovr' | 'baseOvr' | 'rankLevel'>,
): number {
  const rank = getCardRankLevel(card);
  return typeof card.baseOvr === 'number' && Number.isFinite(card.baseOvr)
    ? Math.floor(card.baseOvr)
    : Math.floor(card.ovr) - rank;
}

export function getNextRankUpCost(
  card: Pick<FutOwnedCard, 'rankLevel'>,
): number | null {
  const rank = getCardRankLevel(card);
  if (rank >= FUT_MAX_RANK_LEVEL) return null;
  return FUT_RANK_UP_COSTS[rank] ?? FUT_RANK_UP_COSTS[FUT_RANK_UP_COSTS.length - 1];
}

export function rankUpCard(
  state: UltimateTeamState,
  instanceId: string,
): {
  nextState: UltimateTeamState;
  upgraded: boolean;
  reason?: 'not_found' | 'max_rank' | 'insufficient_points';
  card?: FutOwnedCard;
  cost?: number;
} {
  const idx = state.inventory.findIndex((c) => c.instanceId === instanceId);
  if (idx < 0) return { nextState: state, upgraded: false, reason: 'not_found' };

  const current = state.inventory[idx];
  const curRank = getCardRankLevel(current);
  const cost = getNextRankUpCost(current);
  if (curRank >= FUT_MAX_RANK_LEVEL || cost === null) {
    return { nextState: state, upgraded: false, reason: 'max_rank', card: current };
  }
  if (state.rankUpPoints < cost) {
    return {
      nextState: state,
      upgraded: false,
      reason: 'insufficient_points',
      card: current,
      cost,
    };
  }
  const baseOvr = getCardBaseOvr(current);
  const nextRank = curRank + 1;
  // Every stage adds +1 OVR (preserving 124 -> 130 cap).
  // Stage 6 is the high-impact final stage: extra +2 mastery bonus across all 6 stats!
  const isFinalMasteryStage = nextRank === FUT_MAX_RANK_LEVEL;
  const statDelta = 1 + (isFinalMasteryStage ? ECONOMY_GUARDRAILS.stage6MasteryStatBonus : 0);

  const nextCard: FutOwnedCard = {
    ...current,
    baseOvr,
    rankLevel: nextRank,
    ovr: baseOvr + nextRank,
    stats: current.stats.map((s) => ({
      ...s,
      value: s.value + statDelta,
    })) as FutCardTemplate['stats'],
  };

  const nextInventory = [...state.inventory];
  nextInventory[idx] = nextCard;
  const prevStats = state.eventMissionStats ?? {
    eventMatchesPlayed: 0,
    eventCyclesCompleted: 0,
    eventPointsEarned: 0,
    eventPacksOpened: 0,
    playerUpgradesDone: 0,
  };

  return {
    upgraded: true,
    card: nextCard,
    cost,
    nextState: {
      ...state,
      rankUpPoints: state.rankUpPoints - cost,
      inventory: nextInventory,
      eventMissionStats: {
        ...prevStats,
        playerUpgradesDone: prevStats.playerUpgradesDone + 1,
      },
    },
  };
}

/** Returns per-stage upgrade summary for the 6-Node Upgrade Canvas UI */
export function getRankUpStageSummary(stage: number): {
  stage: number;
  cost: number;
  ovrDelta: number;
  statDelta: number;
  isFinalMastery: boolean;
} {
  const clamped = Math.min(FUT_MAX_RANK_LEVEL, Math.max(1, Math.floor(stage)));
  const isFinalMastery = clamped === FUT_MAX_RANK_LEVEL;
  return {
    stage: clamped,
    cost: FUT_RANK_UP_COSTS[clamped - 1] ?? FUT_RANK_UP_COSTS[FUT_RANK_UP_COSTS.length - 1],
    ovrDelta: 1,
    statDelta: 1 + (isFinalMastery ? ECONOMY_GUARDRAILS.stage6MasteryStatBonus : 0),
    isFinalMastery,
  };
}

/* ===========================
   EVENT HUB: EARN-TO-OPEN 3-MATCH QUALIFICATION GATE & BALANCED PACK OPENER
   - NO free/unearned pack claims inside events.
   - Completing 3 varied stages (0/3 -> 3/3) unlocks +1 earned pack and resets counter to 0/3.
   - Balanced weighted odds + pity guarantee at 5th earned pack.
   - Anti-inflation duplicate conversion caps & daily soft-cap scaling.
   =========================== */

export function getEventHubProgress(
  state: UltimateTeamState,
  eventId: FcEventId,
  today: string = getTodayDateKey(),
): EventHubProgress {
  const existing = state.eventHubById?.[eventId];
  if (!existing) return createDefaultEventHubEntry(today);
  if (existing.lastCycleDate !== today) {
    return { ...existing, dailyCyclesCompleted: 0, lastCycleDate: today };
  }
  return existing;
}

export function advanceEventMatch(
  state: UltimateTeamState,
  eventId: FcEventId,
  dateKey: string = getTodayDateKey(),
): {
  nextState: UltimateTeamState;
  stageCompleted: EventQualificationStageConfig;
  matchesNow: number;
  unlockedPack: boolean;
  eventPointsAdded: number;
  rankUpPointsAdded: number;
  coinsAdded: number;
  softCapApplied: boolean;
} {
  const entry = getEventHubProgress(state, eventId, dateKey);
  const stageCompleted = getQualificationStageConfig(entry.matchesCompleted);
  const mult = getDailyEventCycleMultiplier(entry.dailyCyclesCompleted);
  const softCapApplied = mult < 1;

  const eventPointsAdded = Math.round(stageCompleted.eventPointsReward * mult);
  const rankUpPointsAdded = Math.round(stageCompleted.rankUpPointsReward * mult);
  const coinsAdded = Math.round(stageCompleted.coinsReward * mult);

  const rawNextMatches = entry.matchesCompleted + 1;
  const unlockedPack = rawNextMatches >= EVENT_MATCHES_REQUIRED_TO_UNLOCK;
  // Reset qualification counter to 0/3 immediately upon unlocking pack for next cycle
  const nextMatches = unlockedPack ? 0 : rawNextMatches;

  const updatedEntry: EventHubProgress = {
    ...entry,
    matchesCompleted: nextMatches,
    qualifiedPacksReady: unlockedPack
      ? entry.qualifiedPacksReady + 1
      : entry.qualifiedPacksReady,
    totalCyclesCompleted: unlockedPack
      ? entry.totalCyclesCompleted + 1
      : entry.totalCyclesCompleted,
    dailyCyclesCompleted: unlockedPack
      ? entry.dailyCyclesCompleted + 1
      : entry.dailyCyclesCompleted,
    lastCycleDate: dateKey,
  };

  const prevStats = state.eventMissionStats ?? {
    eventMatchesPlayed: 0,
    eventCyclesCompleted: 0,
    eventPointsEarned: 0,
    eventPacksOpened: 0,
    playerUpgradesDone: 0,
  };

  return {
    stageCompleted,
    matchesNow: unlockedPack ? EVENT_MATCHES_REQUIRED_TO_UNLOCK : nextMatches,
    unlockedPack,
    eventPointsAdded,
    rankUpPointsAdded,
    coinsAdded,
    softCapApplied,
    nextState: {
      ...state,
      coins: state.coins + coinsAdded,
      rankUpPoints: state.rankUpPoints + rankUpPointsAdded,
      eventPoints: (state.eventPoints ?? 0) + eventPointsAdded,
      totalMatchesPlayed: state.totalMatchesPlayed + 1,
      eventHubById: {
        ...(state.eventHubById ?? createInitialEventHubMap(dateKey)),
        [eventId]: updatedEntry,
      },
      eventMissionStats: {
        ...prevStats,
        eventMatchesPlayed: prevStats.eventMatchesPlayed + 1,
        eventCyclesCompleted:
          prevStats.eventCyclesCompleted + (unlockedPack ? 1 : 0),
        eventPointsEarned: prevStats.eventPointsEarned + eventPointsAdded,
      },
    },
  };
}

export function openFcEventPack(
  state: UltimateTeamState,
  eventId: FcEventId,
  rng: () => number = Math.random,
  dateKey: string = getTodayDateKey(),
): {
  nextState: UltimateTeamState;
  opened: boolean;
  wasFree: boolean;
  reason?: 'not_found' | 'locked_requires_3_matches';
  card?: FutOwnedCard;
  oddsTier?: EventPackOddsTier;
  isDuplicate?: boolean;
  duplicateCoinsRefunded?: number;
  bonusRankUpPoints?: number;
  bonusEventPoints?: number;
  pityTriggered?: boolean;
} {
  const event = getFcEventById(eventId);
  if (!event || event.featuredCards.length === 0) {
    return { nextState: state, opened: false, wasFree: false, reason: 'not_found' };
  }

  const entry = getEventHubProgress(state, eventId, dateKey);
  // Strict Earn-to-Open gate: NO free/unearned pack openings allowed
  if (entry.qualifiedPacksReady <= 0) {
    return {
      nextState: state,
      opened: false,
      wasFree: false,
      reason: 'locked_requires_3_matches',
    };
  }

  const r = Math.min(0.999999, Math.max(0, rng()));
  const pityTriggered = entry.pityCounter >= ECONOMY_GUARDRAILS.eventPackPityTarget - 1;
  const oddsEntry = rollEventPackOddsTier(r, entry.pityCounter);

  // Filter event featured cards into the rolled tier, fallback gracefully to full event pool
  const minOvr = event.maxOvr + oddsEntry.minOvrOffsetFromMax;
  const maxOvr = event.maxOvr + oddsEntry.maxOvrOffsetFromMax;
  const tierCandidates = event.featuredCards.filter(
    (c) => c.ovr >= minOvr && c.ovr <= maxOvr,
  );
  const pool =
    tierCandidates.length > 0
      ? tierCandidates
      : oddsEntry.tier === 'flagship_max'
        ? [event.featuredCards.reduce((best, c) => (c.ovr > best.ovr ? c : best))]
        : event.featuredCards;

  const picked = pool[Math.floor(Math.min(0.999999, Math.max(0, rng())) * pool.length)];
  const ownedTemplateIds = new Set(state.inventory.map((c) => c.templateId));
  const isDuplicate = ownedTemplateIds.has(picked.templateId);
  const dupRewards = isDuplicate
    ? computeDuplicateConversion(picked.quickSellCoins)
    : { coinsRefunded: 0, rankUpShards: 0 };

  const ownedCard = createOwnedCard(picked);
  const bonusRankUpPoints =
    oddsEntry.guaranteedRankUpBonus + dupRewards.rankUpShards;
  const bonusEventPoints = oddsEntry.guaranteedEventPointsBonus;

  const hitHighTier =
    oddsEntry.tier === 'event_top' || oddsEntry.tier === 'flagship_max';
  const nextPityCounter = hitHighTier || pityTriggered ? 0 : entry.pityCounter + 1;

  const updatedEntry: EventHubProgress = {
    ...entry,
    qualifiedPacksReady: Math.max(0, entry.qualifiedPacksReady - 1),
    totalPacksOpened: entry.totalPacksOpened + 1,
    pityCounter: nextPityCounter,
    lastCycleDate: dateKey,
  };

  const prevStats = state.eventMissionStats ?? {
    eventMatchesPlayed: 0,
    eventCyclesCompleted: 0,
    eventPointsEarned: 0,
    eventPacksOpened: 0,
    playerUpgradesDone: 0,
  };

  return {
    opened: true,
    wasFree: false,
    card: ownedCard,
    oddsTier: oddsEntry.tier,
    isDuplicate,
    duplicateCoinsRefunded: dupRewards.coinsRefunded,
    bonusRankUpPoints,
    bonusEventPoints,
    pityTriggered,
    nextState: {
      ...state,
      coins: state.coins + dupRewards.coinsRefunded,
      rankUpPoints: state.rankUpPoints + bonusRankUpPoints,
      eventPoints: (state.eventPoints ?? 0) + bonusEventPoints,
      totalPacksOpened: state.totalPacksOpened + 1,
      inventory: [ownedCard, ...state.inventory],
      eventHubById: {
        ...(state.eventHubById ?? createInitialEventHubMap(dateKey)),
        [eventId]: updatedEntry,
      },
      eventMissionStats: {
        ...prevStats,
        eventPacksOpened: prevStats.eventPacksOpened + 1,
        eventPointsEarned: prevStats.eventPointsEarned + bonusEventPoints,
      },
    },
  };
}

/**
 * Purchases and opens one of the 7 FC Event Packs directly from the Packs Store tab
 * using club Coins (distinct from the free-free Earn-to-Open Event Hub 3-match gate).
 * Prefers unowned event players first, uses balanced weighted odds + pity, and applies
 * duplicate anti-inflation conversion caps.
 */
export function buyAndOpenEventPack(
  state: UltimateTeamState,
  eventId: FcEventId,
  rng: () => number = Math.random,
  dateKey: string = getTodayDateKey(),
): {
  nextState: UltimateTeamState;
  opened: boolean;
  reason?: 'not_found' | 'insufficient_coins';
  card?: FutOwnedCard;
  oddsTier?: EventPackOddsTier;
  isDuplicate?: boolean;
  duplicateCoinsRefunded?: number;
  bonusRankUpPoints?: number;
  bonusEventPoints?: number;
  pityTriggered?: boolean;
} {
  const event = getFcEventById(eventId);
  if (!event || event.featuredCards.length === 0) {
    return { nextState: state, opened: false, reason: 'not_found' };
  }
  if (state.coins < event.packCostCoins) {
    return { nextState: state, opened: false, reason: 'insufficient_coins' };
  }

  const entry = getEventHubProgress(state, eventId, dateKey);
  const r = Math.min(0.999999, Math.max(0, rng()));
  const pityTriggered = entry.pityCounter >= ECONOMY_GUARDRAILS.eventPackPityTarget - 1;
  const oddsEntry = rollEventPackOddsTier(r, entry.pityCounter);

  const ownedTemplateIds = new Set(state.inventory.map((c) => c.templateId));
  const minOvr = event.maxOvr + oddsEntry.minOvrOffsetFromMax;
  const maxOvr = event.maxOvr + oddsEntry.maxOvrOffsetFromMax;
  const tierCandidates = event.featuredCards.filter(
    (c) => c.ovr >= minOvr && c.ovr <= maxOvr,
  );
  const basePool = tierCandidates.length > 0 ? tierCandidates : event.featuredCards;
  const unownedInPool = basePool.filter((c) => !ownedTemplateIds.has(c.templateId));
  const unownedAny = event.featuredCards.filter((c) => !ownedTemplateIds.has(c.templateId));
  const finalPool =
    unownedInPool.length > 0
      ? unownedInPool
      : unownedAny.length > 0
        ? unownedAny
        : basePool;

  const picked =
    finalPool[Math.floor(Math.min(0.999999, Math.max(0, rng())) * finalPool.length)];
  const isDuplicate = ownedTemplateIds.has(picked.templateId);
  const dupRewards = isDuplicate
    ? computeDuplicateConversion(picked.quickSellCoins)
    : { coinsRefunded: 0, rankUpShards: 0 };

  const ownedCard = createOwnedCard(picked);
  const bonusRankUpPoints = oddsEntry.guaranteedRankUpBonus + dupRewards.rankUpShards;
  const bonusEventPoints = oddsEntry.guaranteedEventPointsBonus;
  const hitHighTier =
    oddsEntry.tier === 'event_top' || oddsEntry.tier === 'flagship_max';
  const nextPityCounter = hitHighTier || pityTriggered ? 0 : entry.pityCounter + 1;

  const updatedEntry: EventHubProgress = {
    ...entry,
    totalPacksOpened: entry.totalPacksOpened + 1,
    pityCounter: nextPityCounter,
    lastCycleDate: dateKey,
  };

  const prevStats = state.eventMissionStats ?? {
    eventMatchesPlayed: 0,
    eventCyclesCompleted: 0,
    eventPointsEarned: 0,
    eventPacksOpened: 0,
    playerUpgradesDone: 0,
  };

  return {
    opened: true,
    card: ownedCard,
    oddsTier: oddsEntry.tier,
    isDuplicate,
    duplicateCoinsRefunded: dupRewards.coinsRefunded,
    bonusRankUpPoints,
    bonusEventPoints,
    pityTriggered,
    nextState: {
      ...state,
      coins: state.coins - event.packCostCoins + dupRewards.coinsRefunded,
      rankUpPoints: state.rankUpPoints + bonusRankUpPoints,
      eventPoints: (state.eventPoints ?? 0) + bonusEventPoints,
      totalPacksOpened: state.totalPacksOpened + 1,
      inventory: [ownedCard, ...state.inventory],
      eventHubById: {
        ...(state.eventHubById ?? createInitialEventHubMap(dateKey)),
        [eventId]: updatedEntry,
      },
      eventMissionStats: {
        ...prevStats,
        eventPacksOpened: prevStats.eventPacksOpened + 1,
        eventPointsEarned: prevStats.eventPointsEarned + bonusEventPoints,
      },
    },
  };
}

export function getMissionCurrentProgress(
  state: UltimateTeamState,
  metric: ReturnType<typeof getEventMissions>[number]['metric'],
): number {
  const stats = state.eventMissionStats;
  if (!stats) return 0;
  switch (metric) {
    case 'event_matches_played':
      return stats.eventMatchesPlayed;
    case 'event_cycles_completed':
      return stats.eventCyclesCompleted;
    case 'event_points_earned':
      return stats.eventPointsEarned;
    case 'event_packs_opened':
      return stats.eventPacksOpened;
    case 'player_upgrades_done':
      return stats.playerUpgradesDone;
  }
}

export function claimEventMission(
  state: UltimateTeamState,
  eventId: FcEventId,
  missionId: string,
): {
  nextState: UltimateTeamState;
  claimed: boolean;
  reason?: 'not_found' | 'already_claimed' | 'incomplete';
  rewardEventPoints?: number;
  rewardRankUpPoints?: number;
  rewardCoins?: number;
} {
  const missions = getEventMissions(eventId);
  const mission = missions.find((m) => m.id === missionId);
  if (!mission) {
    return { nextState: state, claimed: false, reason: 'not_found' };
  }
  const claimedIds = Array.isArray(state.claimedEventMissionIds)
    ? state.claimedEventMissionIds
    : [];
  if (claimedIds.includes(missionId)) {
    return { nextState: state, claimed: false, reason: 'already_claimed' };
  }
  const progress = getMissionCurrentProgress(state, mission.metric);
  if (progress < mission.target) {
    return { nextState: state, claimed: false, reason: 'incomplete' };
  }

  const prevStats = state.eventMissionStats ?? {
    eventMatchesPlayed: 0,
    eventCyclesCompleted: 0,
    eventPointsEarned: 0,
    eventPacksOpened: 0,
    playerUpgradesDone: 0,
  };

  return {
    claimed: true,
    rewardEventPoints: mission.rewardEventPoints,
    rewardRankUpPoints: mission.rewardRankUpPoints,
    rewardCoins: mission.rewardCoins,
    nextState: {
      ...state,
      coins: state.coins + mission.rewardCoins,
      rankUpPoints: state.rankUpPoints + mission.rewardRankUpPoints,
      eventPoints: (state.eventPoints ?? 0) + mission.rewardEventPoints,
      claimedEventMissionIds: [...claimedIds, missionId],
      eventMissionStats: {
        ...prevStats,
        eventPointsEarned: prevStats.eventPointsEarned + mission.rewardEventPoints,
      },
    },
  };
}

export function claimEventPointMilestone(
  state: UltimateTeamState,
  milestoneId: string,
): {
  nextState: UltimateTeamState;
  claimed: boolean;
  reason?: 'not_found' | 'already_claimed' | 'insufficient_event_points';
  rewardRankUpPoints?: number;
  rewardCoins?: number;
} {
  const milestone = ECONOMY_GUARDRAILS.eventPointMilestones.find(
    (m) => m.id === milestoneId,
  );
  if (!milestone) {
    return { nextState: state, claimed: false, reason: 'not_found' };
  }
  const claimedIds = Array.isArray(state.claimedEventMilestoneIds)
    ? state.claimedEventMilestoneIds
    : [];
  if (claimedIds.includes(milestoneId)) {
    return { nextState: state, claimed: false, reason: 'already_claimed' };
  }
  if ((state.eventPoints ?? 0) < milestone.threshold) {
    return { nextState: state, claimed: false, reason: 'insufficient_event_points' };
  }

  return {
    claimed: true,
    rewardRankUpPoints: milestone.rankUpPoints,
    rewardCoins: milestone.coins,
    nextState: {
      ...state,
      coins: state.coins + milestone.coins,
      rankUpPoints: state.rankUpPoints + milestone.rankUpPoints,
      claimedEventMilestoneIds: [...claimedIds, milestoneId],
    },
  };
}

