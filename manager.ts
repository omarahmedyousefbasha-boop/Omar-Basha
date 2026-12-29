import {
  DifficultyLevel,
  ManagerCareerState,
  ManagerFacilityKey,
  ManagerFormation,
  ManagerMatchEvent,
  ManagerMatchOutcome,
  ManagerMentality,
  ManagerPlayer,
  ManagerPlayerRole,
  PlayerAttributes6,
  StageConfig,
} from './types';

export const MANAGER_STORAGE_KEY = 'zlatean_mn_manager_career_v1';
export const MANAGER_WIN_REWARD_USD = 1_000_000_000; // مليار دولار ($1B)
export const MIN_PLAYER_PRICE_USD = 1_000_000; // $1M
export const MAX_PLAYER_PRICE_USD = 100_000_000; // $100M

export const MANAGER_FACILITY_DEFS: {
  key: ManagerFacilityKey;
  nameAr: string;
  descriptionAr: string;
  baseCostUsd: number;
  benefitAr: string;
}[] = [
  {
    key: 'stadium',
    nameAr: 'ملعب Zlatean MN والمدرجات',
    descriptionAr: 'توسيع السعة الجماهيرية وتحسين أرضية الملعب لرفع هيبة النادي.',
    baseCostUsd: 120_000_000,
    benefitAr: '+أفضلية الأرض والجمهور في كل مباراة',
  },
  {
    key: 'training',
    nameAr: 'مركز التدريب والتكتيك',
    descriptionAr: 'رفع كفاءة التمارين اليومية وتطوير تقييم لاعبي الفريق.',
    baseCostUsd: 95_000_000,
    benefitAr: '+تطوير أسرع للاعبين وOVR الفريق',
  },
  {
    key: 'academy',
    nameAr: 'أكاديمية الناشئين والكشافة',
    descriptionAr: 'استقطاب مواهب شابة وإظهار نجوم أعلى تقييماً في السوق.',
    baseCostUsd: 85_000_000,
    benefitAr: '+جودة أعلى في سوق الانتقالات',
  },
  {
    key: 'medical',
    nameAr: 'العيادة الرياضية والاستشفاء',
    descriptionAr: 'الحفاظ على جاهزية التشكيل الأساسي وتقليل إرهاق المباريات.',
    baseCostUsd: 70_000_000,
    benefitAr: '+ثبات أعلى للأداء في الشوط الثاني',
  },
];

export const CLUB_TIER_NAMES_AR: Record<number, string> = {
  1: 'نادي ناشئ · الدرجة الثالثة',
  2: 'فريق صاعد · الدرجة الثانية',
  3: 'منافس قوي · الدوري الممتاز',
  4: 'نادي نخبة · البطولات القارية',
  5: 'عملاق عالمي · أبطال العالم',
};

const OPPONENTS_BY_TIER: { nameAr: string; ovr: number }[] = [
  { nameAr: 'شباب الوادي', ovr: 60 },
  { nameAr: 'نجوم المستقبل', ovr: 63 },
  { nameAr: 'اتحاد الساحل', ovr: 66 },
  { nameAr: 'الأهرام سيتي', ovr: 69 },
  { nameAr: 'أولمبيك الشرق', ovr: 72 },
  { nameAr: 'فالنسيا المتحد', ovr: 75 },
  { nameAr: 'ميلانو كالتشيو', ovr: 79 },
  { nameAr: 'رويال مدريد', ovr: 84 },
  { nameAr: 'مانشستر ستارز', ovr: 86 },
  { nameAr: 'بايرن أوروبا', ovr: 88 },
];

const FIRST_NAMES_AR = [
  'يوسف',
  'كريم',
  'عمر',
  'طارق',
  'أحمد',
  'زياد',
  'مروان',
  'حسام',
  'بلال',
  'رامي',
  'لوكا',
  'ماركو',
  'ماتيو',
  'رافا',
  'سيرجيو',
  'إبراهيم',
  'دييغو',
  'نبيل',
  'فريد',
  'ليون',
];

const LAST_NAMES_AR = [
  'زلاتان',
  'منصور',
  'سالم',
  'عاشور',
  'فتحي',
  'سيلفا',
  'نوفا',
  'راموس',
  'كوستا',
  'صلاح',
  'مرسي',
  'شريف',
  'لوبيز',
  'فان دايك',
  'بيريز',
  'حمدي',
  'غالي',
  'كافاني',
  'مورينو',
  'زكي',
];

const NATIONALITIES_AR = [
  'مصر',
  'إسبانيا',
  'البرازيل',
  'الأرجنتين',
  'فرنسا',
  'إيطاليا',
  'إنجلترا',
  'المغرب',
  'البرتغال',
  'ألمانيا',
];

export function randomPlayerPriceUsd(rng: () => number = Math.random): number {
  const millions = 1 + Math.floor(rng() * 100); // 1 .. 100 inclusive
  return Math.max(
    MIN_PLAYER_PRICE_USD,
    Math.min(MAX_PLAYER_PRICE_USD, millions * 1_000_000),
  );
}

export function formatUsd(amount: number): string {
  if (amount >= 1_000_000_000) {
    const billions = amount / 1_000_000_000;
    const text = Number.isInteger(billions)
      ? `${billions}`
      : billions.toFixed(2).replace(/\.?0+$/, '');
    return `$${text}B`;
  }
  if (amount >= 1_000_000) {
    return `$${Math.round(amount / 1_000_000)}M`;
  }
  return `$${Math.round(amount).toLocaleString('en-US')}`;
}

export function formatUsdArabic(amount: number): string {
  if (amount >= 1_000_000_000) {
    const billions = amount / 1_000_000_000;
    const text = Number.isInteger(billions)
      ? `${billions}`
      : billions.toFixed(2).replace(/\.?0+$/, '');
    return `${text} مليار دولار ($${text}B)`;
  }
  const millions = Math.round(amount / 1_000_000);
  return `${millions} مليون دولار ($${millions}M)`;
}

function createRandomPlayer(
  id: string,
  role: ManagerPlayerRole,
  minOvr: number,
  maxOvr: number,
  isStarter: boolean,
  rng: () => number = Math.random,
): ManagerPlayer {
  const f = FIRST_NAMES_AR[Math.floor(rng() * FIRST_NAMES_AR.length)];
  const l = LAST_NAMES_AR[Math.floor(rng() * LAST_NAMES_AR.length)];
  const nat = NATIONALITIES_AR[Math.floor(rng() * NATIONALITIES_AR.length)];
  const ovr = Math.min(
    96,
    Math.max(55, minOvr + Math.floor(rng() * (maxOvr - minOvr + 1))),
  );
  const priceUsd = randomPlayerPriceUsd(rng);
  const age = 18 + Math.floor(rng() * 14);

  const base = ovr;
  const stats = computeDefaultAttributes6(role, base, rng);

  return {
    id,
    nameAr: `${f} ${l}`,
    role,
    age,
    ovr,
    priceUsd,
    nationalityAr: nat,
    isStarter,
    stats,
  };
}

export function computeDefaultAttributes6(
  role: ManagerPlayerRole,
  ovr: number,
  rng: () => number = Math.random,
): PlayerAttributes6 {
  const jitter = () => Math.round((rng() - 0.5) * 6);
  const clamp = (n: number) => Math.max(35, Math.min(97, Math.round(n)));
  if (role === 'FWD') {
    return {
      pace: clamp(ovr + 3 + jitter()),
      shooting: clamp(ovr + 4 + jitter()),
      passing: clamp(ovr - 6 + jitter()),
      dribbling: clamp(ovr + 2 + jitter()),
      defending: clamp(42 + jitter()),
      physical: clamp(ovr - 3 + jitter()),
    };
  }
  if (role === 'MID') {
    return {
      pace: clamp(ovr - 2 + jitter()),
      shooting: clamp(ovr - 4 + jitter()),
      passing: clamp(ovr + 5 + jitter()),
      dribbling: clamp(ovr + 2 + jitter()),
      defending: clamp(ovr - 8 + jitter()),
      physical: clamp(ovr - 2 + jitter()),
    };
  }
  if (role === 'DEF') {
    return {
      pace: clamp(ovr - 4 + jitter()),
      shooting: clamp(48 + jitter()),
      passing: clamp(ovr - 5 + jitter()),
      dribbling: clamp(ovr - 9 + jitter()),
      defending: clamp(ovr + 5 + jitter()),
      physical: clamp(ovr + 4 + jitter()),
    };
  }
  // GK
  return {
    pace: clamp(54 + jitter()),
    shooting: clamp(40 + jitter()),
    passing: clamp(ovr - 8 + jitter()),
    dribbling: clamp(52 + jitter()),
    defending: clamp(ovr + 2 + jitter()),
    physical: clamp(ovr + 1 + jitter()),
  };
}

export function getPlayerAttributes6(player: ManagerPlayer): PlayerAttributes6 {
  if (player.stats) return player.stats;
  // Deterministic fallback based on id hash
  let seed = 17;
  for (let i = 0; i < player.id.length; i++) {
    seed = (seed * 31 + player.id.charCodeAt(i)) % 10000;
  }
  const detRng = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed % 1000) / 1000;
  };
  return computeDefaultAttributes6(player.role, player.ovr, detRng);
}

export function generateTransferPool(
  academyLevel = 1,
  rng: () => number = Math.random,
): ManagerPlayer[] {
  const roles: ManagerPlayerRole[] = [
    'GK',
    'DEF',
    'DEF',
    'DEF',
    'MID',
    'MID',
    'MID',
    'FWD',
    'FWD',
    'FWD',
    'MID',
    'FWD',
  ];
  const minOvr = 64 + (academyLevel - 1) * 4;
  const maxOvr = Math.min(95, 82 + (academyLevel - 1) * 3);
  const stamp = Date.now().toString(36);

  return roles.map((role, idx) =>
    createRandomPlayer(
      `mkt-${stamp}-${idx}-${Math.floor(rng() * 10000)}`,
      role,
      minOvr,
      maxOvr,
      false,
      rng,
    ),
  );
}

export function createInitialManagerState(
  rng: () => number = Math.random,
): ManagerCareerState {
  const starterSpecs: { nameAr: string; role: ManagerPlayerRole; ovr: number }[] = [
    { nameAr: 'عمر فتحي', role: 'GK', ovr: 61 },
    { nameAr: 'زياد سالم', role: 'DEF', ovr: 60 },
    { nameAr: 'مروان عاشور', role: 'DEF', ovr: 62 },
    { nameAr: 'حسام حمدي', role: 'DEF', ovr: 59 },
    { nameAr: 'كريم منصور', role: 'DEF', ovr: 61 },
    { nameAr: 'طارق مرسي', role: 'MID', ovr: 63 },
    { nameAr: 'أحمد زكي', role: 'MID', ovr: 62 },
    { nameAr: 'بلال شريف', role: 'MID', ovr: 61 },
    { nameAr: 'يوسف غالي', role: 'FWD', ovr: 64 },
    { nameAr: 'رامي صلاح', role: 'FWD', ovr: 63 },
    { nameAr: 'إبراهيم سيلفا', role: 'FWD', ovr: 62 },
  ];

  const benchSpecs: { nameAr: string; role: ManagerPlayerRole; ovr: number }[] = [
    { nameAr: 'نبيل حمدي', role: 'GK', ovr: 58 },
    { nameAr: 'فريد كوستا', role: 'DEF', ovr: 59 },
    { nameAr: 'لوكا نوفا', role: 'MID', ovr: 60 },
    { nameAr: 'مازن شريف', role: 'FWD', ovr: 60 },
  ];

  const squad: ManagerPlayer[] = [
    ...starterSpecs.map((p, idx) => ({
      id: `zmn-init-${idx}`,
      nameAr: p.nameAr,
      role: p.role,
      age: 19 + (idx % 7),
      ovr: p.ovr,
      priceUsd: randomPlayerPriceUsd(rng),
      nationalityAr: 'مصر',
      isStarter: true,
    })),
    ...benchSpecs.map((p, idx) => ({
      id: `zmn-bench-${idx}`,
      nameAr: p.nameAr,
      role: p.role,
      age: 18 + (idx % 5),
      ovr: p.ovr,
      priceUsd: randomPlayerPriceUsd(rng),
      nationalityAr: 'مصر',
      isStarter: false,
    })),
  ];

  return {
    managerName: 'المدير الفني',
    clubName: 'Zlatean MN',
    budgetUsd: 50_000_000, // Start small with $50M; win a match to earn $1,000,000,000!
    formation: '4-3-3',
    mentality: 'balanced',
    difficulty: 'medium',
    facilities: {
      stadium: 1,
      training: 1,
      academy: 1,
      medical: 1,
    },
    squad,
    marketPool: generateTransferPool(1, rng),
    matchesPlayed: 0,
    wins: 0,
    draws: 0,
    losses: 0,
    goalsFor: 0,
    goalsAgainst: 0,
    leaguePoints: 0,
    clubTier: 1,
    lastMatchOutcome: null,
  };
}

export function calculateTeamOvr(state: ManagerCareerState): number {
  const starters = state.squad.filter((p) => p.isStarter);
  const group = starters.length > 0 ? starters : state.squad;
  if (group.length === 0) return 60;
  const avg = group.reduce((sum, p) => sum + p.ovr, 0) / group.length;
  const facilityBonus =
    (state.facilities.training - 1) * 1.2 +
    (state.facilities.stadium - 1) * 0.5 +
    (state.facilities.medical - 1) * 0.5;
  return Math.min(99, Math.round(avg + facilityBonus));
}

export function calculateSquadValueUsd(state: ManagerCareerState): number {
  return state.squad.reduce((sum, p) => sum + p.priceUsd, 0);
}

export function computeClubTier(state: ManagerCareerState): number {
  const ovr = calculateTeamOvr(state);
  const avgFacility =
    (state.facilities.stadium +
      state.facilities.training +
      state.facilities.academy +
      state.facilities.medical) /
    4;
  if (ovr >= 85 && avgFacility >= 4) return 5;
  if (ovr >= 78 && avgFacility >= 3) return 4;
  if (ovr >= 72 || avgFacility >= 2.2) return 3;
  if (ovr >= 66 || state.wins >= 2) return 2;
  return 1;
}

export function getFacilityUpgradeCost(
  key: ManagerFacilityKey,
  currentLevel: number,
): number {
  if (currentLevel >= 5) return Infinity;
  const def = MANAGER_FACILITY_DEFS.find((f) => f.key === key);
  const base = def?.baseCostUsd ?? 100_000_000;
  return base * currentLevel;
}

export function upgradeClubFacility(
  state: ManagerCareerState,
  key: ManagerFacilityKey,
): ManagerCareerState {
  const currentLevel = state.facilities[key];
  if (currentLevel >= 5) return state;
  const cost = getFacilityUpgradeCost(key, currentLevel);
  if (state.budgetUsd < cost) return state;

  const nextFacilities = {
    ...state.facilities,
    [key]: currentLevel + 1,
  };
  const nextState: ManagerCareerState = {
    ...state,
    budgetUsd: state.budgetUsd - cost,
    facilities: nextFacilities,
  };
  return {
    ...nextState,
    clubTier: computeClubTier(nextState),
  };
}

export function signMarketPlayer(
  state: ManagerCareerState,
  playerId: string,
): ManagerCareerState {
  const target = state.marketPool.find((p) => p.id === playerId);
  if (!target) return state;
  if (state.budgetUsd < target.priceUsd) return state;
  if (state.squad.some((p) => p.id === target.id)) return state;

  // Auto-promote into Starting XI if better than lowest starter of the same role
  const sameRoleStarters = state.squad
    .filter((p) => p.isStarter && p.role === target.role)
    .sort((a, b) => a.ovr - b.ovr);

  let nextSquad = [...state.squad];
  let makeStarter = false;
  if (
    sameRoleStarters.length > 0 &&
    target.ovr > sameRoleStarters[0].ovr
  ) {
    const demotedId = sameRoleStarters[0].id;
    nextSquad = nextSquad.map((p) =>
      p.id === demotedId ? { ...p, isStarter: false } : p,
    );
    makeStarter = true;
  }

  nextSquad.push({ ...target, isStarter: makeStarter });

  const nextState: ManagerCareerState = {
    ...state,
    budgetUsd: state.budgetUsd - target.priceUsd,
    squad: nextSquad,
    marketPool: state.marketPool.filter((p) => p.id !== target.id),
  };

  return {
    ...nextState,
    clubTier: computeClubTier(nextState),
  };
}

export function sellSquadPlayer(
  state: ManagerCareerState,
  playerId: string,
): ManagerCareerState {
  if (state.squad.length <= 11) return state;
  const player = state.squad.find((p) => p.id === playerId);
  if (!player) return state;

  let nextSquad = state.squad.filter((p) => p.id !== playerId);
  if (player.isStarter) {
    // Promote highest OVR bench player
    const bestBench = nextSquad
      .filter((p) => !p.isStarter)
      .sort((a, b) => b.ovr - a.ovr)[0];
    if (bestBench) {
      nextSquad = nextSquad.map((p) =>
        p.id === bestBench.id ? { ...p, isStarter: true } : p,
      );
    }
  }

  const nextState: ManagerCareerState = {
    ...state,
    budgetUsd: state.budgetUsd + player.priceUsd,
    squad: nextSquad,
  };
  return {
    ...nextState,
    clubTier: computeClubTier(nextState),
  };
}

export function togglePlayerStarter(
  state: ManagerCareerState,
  playerId: string,
): ManagerCareerState {
  const target = state.squad.find((p) => p.id === playerId);
  if (!target) return state;

  const starterCount = state.squad.filter((p) => p.isStarter).length;
  if (target.isStarter && starterCount <= 11) {
    // Swap with best bench player of same role (or any bench player)
    const replacement =
      state.squad.find((p) => !p.isStarter && p.role === target.role) ??
      state.squad.find((p) => !p.isStarter);
    if (!replacement) return state;
    const nextSquad = state.squad.map((p) => {
      if (p.id === target.id) return { ...p, isStarter: false };
      if (p.id === replacement.id) return { ...p, isStarter: true };
      return p;
    });
    return { ...state, squad: nextSquad };
  }

  if (!target.isStarter && starterCount >= 11) {
    const lowestStarter = state.squad
      .filter((p) => p.isStarter && p.role === target.role)
      .sort((a, b) => a.ovr - b.ovr)[0] ??
      state.squad.filter((p) => p.isStarter).sort((a, b) => a.ovr - b.ovr)[0];
    if (!lowestStarter) return state;
    const nextSquad = state.squad.map((p) => {
      if (p.id === target.id) return { ...p, isStarter: true };
      if (p.id === lowestStarter.id) return { ...p, isStarter: false };
      return p;
    });
    return { ...state, squad: nextSquad };
  }

  const nextSquad = state.squad.map((p) =>
    p.id === target.id ? { ...p, isStarter: !p.isStarter } : p,
  );
  return { ...state, squad: nextSquad };
}

export function trainSquadPlayer(
  state: ManagerCareerState,
  playerId: string,
): ManagerCareerState {
  const player = state.squad.find((p) => p.id === playerId);
  if (!player || player.ovr >= 96) return state;
  const costUsd = 15_000_000;
  if (state.budgetUsd < costUsd) return state;

  const nextSquad = state.squad.map((p) =>
    p.id === playerId
      ? {
          ...p,
          ovr: Math.min(96, p.ovr + 2),
          priceUsd: Math.min(MAX_PLAYER_PRICE_USD, p.priceUsd + 4_000_000),
        }
      : p,
  );
  const nextState: ManagerCareerState = {
    ...state,
    budgetUsd: state.budgetUsd - costUsd,
    squad: nextSquad,
  };
  return {
    ...nextState,
    clubTier: computeClubTier(nextState),
  };
}

export function refreshTransferMarket(
  state: ManagerCareerState,
  rng: () => number = Math.random,
): ManagerCareerState {
  return {
    ...state,
    marketPool: generateTransferPool(state.facilities.academy, rng),
  };
}

export function addPlayerToTransferMarket(
  state: ManagerCareerState,
  player: ManagerPlayer,
): ManagerCareerState {
  const cleanName = player.nameAr.trim().toLowerCase();
  const existsInMarket = state.marketPool.some(
    (p) => p.nameAr.trim().toLowerCase() === cleanName,
  );
  const existsInSquad = state.squad.some(
    (p) => p.nameAr.trim().toLowerCase() === cleanName,
  );
  if (existsInMarket || existsInSquad) {
    return state;
  }
  return {
    ...state,
    marketPool: [player, ...state.marketPool],
  };
}

export function updateManagerTactics(
  state: ManagerCareerState,
  updates: {
    managerName?: string;
    formation?: ManagerFormation;
    mentality?: ManagerMentality;
    difficulty?: DifficultyLevel;
  },
): ManagerCareerState {
  return {
    ...state,
    managerName:
      updates.managerName && updates.managerName.trim()
        ? updates.managerName.trim()
        : state.managerName,
    formation: updates.formation ?? state.formation,
    mentality: updates.mentality ?? state.mentality,
    difficulty: updates.difficulty ?? state.difficulty,
  };
}

export function getNextManagerOpponent(state: ManagerCareerState): {
  nameAr: string;
  ovr: number;
} {
  const idx = state.matchesPlayed % OPPONENTS_BY_TIER.length;
  const base = OPPONENTS_BY_TIER[idx];
  const tierScale = (state.clubTier - 1) * 3;
  return {
    nameAr: base.nameAr,
    ovr: Math.min(92, Math.max(58, base.ovr + tierScale)),
  };
}

export function simulateManagerMatch(
  state: ManagerCareerState,
  rng: () => number = Math.random,
): { nextState: ManagerCareerState; outcome: ManagerMatchOutcome } {
  const teamOvr = calculateTeamOvr(state);
  const opponent = getNextManagerOpponent(state);
  const ovrDiff = teamOvr - opponent.ovr;

  const mentalityAttack =
    state.mentality === 'attacking'
      ? 0.45
      : state.mentality === 'defensive'
        ? -0.25
        : 0.1;
  const mentalityDefense =
    state.mentality === 'defensive'
      ? -0.35
      : state.mentality === 'attacking'
        ? 0.25
        : 0;

  const expectedFor = Math.max(0.7, 1.55 + ovrDiff * 0.08 + mentalityAttack);
  const expectedAgainst = Math.max(
    0.35,
    1.15 - ovrDiff * 0.06 + mentalityDefense,
  );

  const sampleGoals = (lambda: number) => {
    let g = 0;
    const steps = 6;
    const p = Math.min(0.65, lambda / steps);
    for (let i = 0; i < steps; i++) {
      if (rng() < p) g++;
    }
    return g;
  };

  let ourGoals = sampleGoals(expectedFor);
  const theirGoals = sampleGoals(expectedAgainst);

  // Give well-built Zlatean MN squads a decisive edge when OVR >= opponent OVR + 2
  if (ovrDiff >= 2 && ourGoals <= theirGoals && rng() < 0.65) {
    ourGoals = theirGoals + 1;
  }

  const won = ourGoals > theirGoals;
  const draw = ourGoals === theirGoals;
  const rewardUsd = won ? MANAGER_WIN_REWARD_USD : 0;

  const attackers = state.squad.filter(
    (p) => p.isStarter && (p.role === 'FWD' || p.role === 'MID'),
  );
  const scorerPool = attackers.length > 0 ? attackers : state.squad;

  const events: ManagerMatchEvent[] = [
    {
      minute: 1,
      textAr: `انطلقت المباراة! Zlatean MN (${state.formation}) في مواجهة ${opponent.nameAr}`,
      tone: 'info',
    },
  ];
  const scorerNames: string[] = [];

  for (let i = 0; i < ourGoals; i++) {
    const scorer = scorerPool[Math.floor(rng() * scorerPool.length)];
    const minute = Math.min(89, 10 + i * 22 + Math.floor(rng() * 14));
    const name = scorer?.nameAr ?? 'مهاجم Zlatean MN';
    scorerNames.push(name);
    events.push({
      minute,
      textAr: `هدف لـ Zlatean MN! ${name} يهز الشباك بتسديدة رائعة!`,
      tone: 'goal',
    });
  }

  for (let i = 0; i < theirGoals; i++) {
    const minute = Math.min(88, 16 + i * 24 + Math.floor(rng() * 12));
    events.push({
      minute,
      textAr: `${opponent.nameAr} يسجل هدفاً في مرمى Zlatean MN.`,
      tone: 'opponent_goal',
    });
  }

  if (ourGoals === 0 && theirGoals === 0) {
    events.push({
      minute: 58,
      textAr: 'تصدّي حاسم من حارس Zlatean MN يحافظ على نظافة الشباك.',
      tone: 'save',
    });
  }

  events.sort((a, b) => a.minute - b.minute);
  events.push({
    minute: 90,
    textAr: won
      ? `صافرة النهاية! فوز Zlatean MN (${ourGoals} - ${theirGoals}) ومكافأة 1 مليار دولار!`
      : draw
        ? `نهاية المباراة بالتعادل (${ourGoals} - ${theirGoals}).`
        : `نهاية المباراة بخسارة Zlatean MN (${ourGoals} - ${theirGoals}). طوّر الفريق للمباراة القادمة!`,
    tone: won ? 'goal' : 'info',
  });

  const outcome: ManagerMatchOutcome = {
    opponentNameAr: opponent.nameAr,
    opponentOvr: opponent.ovr,
    ourGoals,
    theirGoals,
    won,
    draw,
    rewardUsd,
    events,
    scorerNames,
  };

  const nextState: ManagerCareerState = {
    ...state,
    budgetUsd: state.budgetUsd + rewardUsd,
    matchesPlayed: state.matchesPlayed + 1,
    wins: state.wins + (won ? 1 : 0),
    draws: state.draws + (draw ? 1 : 0),
    losses: state.losses + (!won && !draw ? 1 : 0),
    goalsFor: state.goalsFor + ourGoals,
    goalsAgainst: state.goalsAgainst + theirGoals,
    leaguePoints: state.leaguePoints + (won ? 3 : draw ? 1 : 0),
    lastMatchOutcome: outcome,
  };

  return {
    nextState: {
      ...nextState,
      clubTier: computeClubTier(nextState),
    },
    outcome,
  };
}

export function recordLiveManagerMatchResult(
  state: ManagerCareerState,
  won: boolean,
  goalsFor: number,
  goalsAgainst = 0,
): { nextState: ManagerCareerState; outcome: ManagerMatchOutcome } {
  const opponent = getNextManagerOpponent(state);
  const draw = !won && goalsFor === goalsAgainst;
  const rewardUsd = won ? MANAGER_WIN_REWARD_USD : 0;
  const ourGoals = Math.max(0, goalsFor);
  const theirGoals = Math.max(0, goalsAgainst);

  const outcome: ManagerMatchOutcome = {
    opponentNameAr: opponent.nameAr,
    opponentOvr: opponent.ovr,
    ourGoals,
    theirGoals,
    won,
    draw,
    rewardUsd,
    events: [
      {
        minute: 90,
        textAr: won
          ? `فوز حاسم في الملعب! حصد نادي Zlatean MN مكافأة 1 مليار دولار ($1B)!`
          : draw
            ? `انتهت المباراة بالتعادل (${ourGoals} - ${theirGoals}) أمام ${opponent.nameAr}.`
            : `لم ينجح الهجوم أمام ${opponent.nameAr} (${ourGoals} - ${theirGoals}) — حاول مجدداً لحصد المليار دولار.`,
        tone: won ? 'goal' : 'info',
      },
    ],
    scorerNames: won ? [state.managerName] : [],
  };

  const nextState: ManagerCareerState = {
    ...state,
    budgetUsd: state.budgetUsd + rewardUsd,
    matchesPlayed: state.matchesPlayed + 1,
    wins: state.wins + (won ? 1 : 0),
    draws: state.draws + (draw ? 1 : 0),
    losses: state.losses + (!won && !draw ? 1 : 0),
    goalsFor: state.goalsFor + ourGoals,
    goalsAgainst: state.goalsAgainst + theirGoals,
    leaguePoints: state.leaguePoints + (won ? 3 : draw ? 1 : 0),
    lastMatchOutcome: outcome,
  };

  return {
    nextState: {
      ...nextState,
      clubTier: computeClubTier(nextState),
    },
    outcome,
  };
}

export function buildZlateanStageConfig(state: ManagerCareerState): StageConfig {
  const opp = getNextManagerOpponent(state);
  const teamOvr = calculateTeamOvr(state);
  const tier = state.clubTier;
  return {
    id: 'zlatean-mn',
    stageIndex: 0,
    clubId: 'zlatean-mn',
    clubNameAr: state.clubName,
    clubNameEn: 'Zlatean MN',
    leagueId: 'egypt',
    cityAr: 'مقر نادي Zlatean MN',
    arenaNameAr: `ملعب Zlatean MN (مستوى ${state.facilities.stadium})`,
    chapterTitleAr: `تطوير نادي ${state.clubName}`,
    leagueNameAr: CLUB_TIER_NAMES_AR[tier] ?? CLUB_TIER_NAMES_AR[1],
    contractValueEuro: calculateSquadValueUsd(state),
    weeklyWageEuro: Math.round(teamOvr * 1000),
    jerseyNumber: 10,
    kitPrimary: '#0F172A',
    kitSecondary: '#10B981',
    opponentKitPrimary: '#DC2626',
    opponentKitSecondary: '#F8FAFC',
    opponentNameAr: opp.nameAr,
    matchesRequired: 1,
    isTrial: false,
    targetGoals: 1,
    targetSkills: 1,
    durationSec: 150,
    baseSkillPointReward: 2,
    environment: {
      skyColor: tier >= 3 ? '#090D16' : '#1E293B',
      fogColor: tier >= 3 ? '#064E3B' : '#1E293B',
      fogDensity: 0.011,
      pitchColor: '#15803D',
      lineColor: '#F8FAFC',
      wallColor: tier >= 3 ? '#065F46' : '#334155',
      accentColor: '#10B981',
      secondaryColor: '#FACC15',
      surfaceType: 'club_stadium',
      hasRain: false,
      sunColor: '#FDE047',
      sunIntensity: 1.85,
      hemiSky: '#60A5FA',
      hemiGround: '#064E3B',
    },
    defenders: {
      chaserCount: tier >= 3 ? 2 : 1,
      interceptorCount: 1,
      tacklerCount: tier >= 2 ? 1 : 0,
      defenderSpeed: Math.min(6.4, 4.2 + tier * 0.35),
      gkReactionSpeed: Math.min(6.3, 3.6 + tier * 0.45),
    },
    story: {
      speaker: 'إدارة نادي Zlatean MN',
      speakerRole: 'مهنة المدير الفني',
      headline: 'ابني نادي Zlatean MN من الصفر نحو القمة',
      narrative:
        'أنت المدير الفني لنادي Zlatean MN! كل فوز يحقق مكافأة مليار دولار ($1B) لتطوير النادي والتعاقد مع نجوم بقيمة من مليون إلى 100 مليون دولار.',
      choices: [],
    },
    tacticalTipAr: 'قُد فريق Zlatean MN للفوز وسجل هدف الحسم لإضافة 1 مليار دولار لخزينة النادي.',
  };
}

function sanitizeManagerPlayer(raw: unknown, idx: number): ManagerPlayer | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Partial<ManagerPlayer>;
  const role: ManagerPlayerRole =
    p.role === 'GK' || p.role === 'DEF' || p.role === 'MID' || p.role === 'FWD'
      ? p.role
      : 'MID';
  const ovr =
    typeof p.ovr === 'number' && Number.isFinite(p.ovr)
      ? Math.max(45, Math.min(99, Math.round(p.ovr)))
      : 75;
  const priceUsd =
    typeof p.priceUsd === 'number' && Number.isFinite(p.priceUsd)
      ? Math.max(MIN_PLAYER_PRICE_USD, Math.round(p.priceUsd))
      : MIN_PLAYER_PRICE_USD * 10;
  return {
    id: typeof p.id === 'string' && p.id.trim() ? p.id : `player-${idx}`,
    nameAr: typeof p.nameAr === 'string' && p.nameAr.trim() ? p.nameAr : 'لاعب الفريق',
    nameEn: typeof p.nameEn === 'string' && p.nameEn.trim() ? p.nameEn : undefined,
    role,
    age:
      typeof p.age === 'number' && Number.isFinite(p.age)
        ? Math.max(16, Math.min(45, Math.round(p.age)))
        : 24,
    ovr,
    priceUsd,
    nationalityAr:
      typeof p.nationalityAr === 'string' && p.nationalityAr.trim()
        ? p.nationalityAr
        : 'دولي',
    clubAr: typeof p.clubAr === 'string' ? p.clubAr : undefined,
    isStarter: Boolean(p.isStarter),
    stats:
      p.stats && typeof p.stats === 'object'
        ? p.stats
        : computeDefaultAttributes6(role, ovr),
  };
}

export function loadManagerState(): ManagerCareerState {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createInitialManagerState();
    }
    const raw = window.localStorage.getItem(MANAGER_STORAGE_KEY);
    if (!raw) return createInitialManagerState();
    const parsed = JSON.parse(raw) as Partial<ManagerCareerState>;
    if (!parsed || typeof parsed !== 'object') {
      return createInitialManagerState();
    }
    const base = createInitialManagerState();
    const num = (val: unknown, fallback: number, min = 0) =>
      typeof val === 'number' && Number.isFinite(val) ? Math.max(min, val) : fallback;

    const cleanSquad = Array.isArray(parsed.squad)
      ? parsed.squad
          .map((p, idx) => sanitizeManagerPlayer(p, idx))
          .filter((p): p is ManagerPlayer => p !== null)
      : [];
    const cleanMarket = Array.isArray(parsed.marketPool)
      ? parsed.marketPool
          .map((p, idx) => sanitizeManagerPlayer(p, idx))
          .filter((p): p is ManagerPlayer => p !== null)
      : [];

    const validFormation: ManagerFormation =
      parsed.formation === '4-3-3' ||
      parsed.formation === '4-4-2' ||
      parsed.formation === '4-2-3-1' ||
      parsed.formation === '3-5-2'
        ? parsed.formation
        : base.formation;
    const validMentality: ManagerMentality =
      parsed.mentality === 'attacking' ||
      parsed.mentality === 'balanced' ||
      parsed.mentality === 'defensive'
        ? parsed.mentality
        : base.mentality;
    const validDiff: DifficultyLevel =
      parsed.difficulty === 'easy' ||
      parsed.difficulty === 'medium' ||
      parsed.difficulty === 'hard' ||
      parsed.difficulty === 'legendary'
        ? parsed.difficulty
        : base.difficulty;

    const rawFac = (parsed.facilities ?? {}) as Partial<ManagerCareerState['facilities']>;
    const clampFac = (val: unknown, fb: number) =>
      Math.min(5, Math.max(1, Math.round(num(val, fb, 1))));

    return {
      ...base,
      ...parsed,
      clubName:
        typeof parsed.clubName === 'string' && parsed.clubName.trim()
          ? parsed.clubName
          : base.clubName,
      managerName:
        typeof parsed.managerName === 'string' && parsed.managerName.trim()
          ? parsed.managerName
          : base.managerName,
      clubTier: Math.min(5, Math.max(1, Math.round(num(parsed.clubTier, base.clubTier, 1)))),
      budgetUsd: num(parsed.budgetUsd, base.budgetUsd, 0),
      formation: validFormation,
      mentality: validMentality,
      difficulty: validDiff,
      matchesPlayed: Math.round(num(parsed.matchesPlayed, base.matchesPlayed)),
      wins: Math.round(num(parsed.wins, base.wins)),
      draws: Math.round(num(parsed.draws, base.draws)),
      losses: Math.round(num(parsed.losses, base.losses)),
      goalsFor: Math.round(num(parsed.goalsFor, base.goalsFor)),
      goalsAgainst: Math.round(num(parsed.goalsAgainst, base.goalsAgainst)),
      leaguePoints: Math.round(num(parsed.leaguePoints, base.leaguePoints)),
      facilities: {
        stadium: clampFac(rawFac.stadium, base.facilities.stadium),
        training: clampFac(rawFac.training, base.facilities.training),
        academy: clampFac(rawFac.academy, base.facilities.academy),
        medical: clampFac(rawFac.medical, base.facilities.medical),
      },
      squad: cleanSquad.length > 0 ? cleanSquad : base.squad,
      marketPool: cleanMarket.length > 0 ? cleanMarket : base.marketPool,
    };
  } catch {
    return createInitialManagerState();
  }
}

export function saveManagerState(state: ManagerCareerState): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(MANAGER_STORAGE_KEY, JSON.stringify(state));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function resetManagerState(): ManagerCareerState {
  const fresh = createInitialManagerState();
  saveManagerState(fresh);
  return fresh;
}
