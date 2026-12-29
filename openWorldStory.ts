import { STAGES } from './clubs';
import {
  CareerMode,
  CareerState,
  LastMatchReport,
  LiveEventSpeaker,
  ManagerCareerState,
  OpenWorldActionKind,
  OpenWorldDistrictId,
  ShotVariant,
  SkillVariant,
} from './types';

export const LAST_MATCH_REPORT_KEY = 'fc27_last_match_report_v1';
export const OPEN_WORLD_HALF_SIZE = 150;

export type OpenWorldFastZoneId =
  | 'match_tunnel'
  | 'locker_booth'
  | 'world_scout'
  | 'sky_lift'
  | 'training_pitch'
  | 'gym_hall'
  | 'booking_pitch'
  | 'beach_match';

export interface OpenWorldDistrictDef {
  id: OpenWorldDistrictId;
  nameAr: string;
  shortNameAr: string;
  x: number;
  z: number;
  spawnX?: number;
  spawnZ?: number;
  spawnYaw?: number;
  radius: number;
  accentHex: string;
  surfaceTag: 'plaza' | 'street' | 'beach' | 'grassroots' | 'academy' | 'market' | 'gym' | 'park';
  fastTravelZoneId?: OpenWorldFastZoneId;
}

export const OPEN_WORLD_DISTRICTS: OpenWorldDistrictDef[] = [
  {
    id: 'central_stadium',
    nameAr: 'ساحة الاستاد المركزي',
    shortNameAr: 'الاستاد المركزي',
    x: 0,
    z: -14,
    spawnX: 0,
    spawnZ: 4,
    spawnYaw: 0,
    radius: 26,
    accentHex: '#38bdf8',
    surfaceTag: 'plaza',
    fastTravelZoneId: 'match_tunnel',
  },
  {
    id: 'club_plaza',
    nameAr: 'ساحة النادي والمقهى الاجتماعي',
    shortNameAr: 'ساحة النادي',
    x: 20,
    z: 10,
    spawnX: 14,
    spawnZ: 17,
    spawnYaw: -0.7,
    radius: 19,
    accentHex: '#f59e0b',
    surfaceTag: 'plaza',
    fastTravelZoneId: 'sky_lift',
  },
  {
    id: 'fan_market',
    nameAr: 'سوق المشجعين والحي التجاري',
    shortNameAr: 'سوق المشجعين',
    x: -20,
    z: 16,
    spawnX: -20,
    spawnZ: 10,
    spawnYaw: Math.PI,
    radius: 19,
    accentHex: '#ec4899',
    surfaceTag: 'market',
    fastTravelZoneId: 'world_scout',
  },
  {
    id: 'street_district',
    nameAr: 'حي كرة قدم الشوارع',
    shortNameAr: 'ملاعب الشوارع',
    x: -46,
    z: -10,
    spawnX: -41,
    spawnZ: -4,
    spawnYaw: 0.45,
    radius: 24,
    accentHex: '#fb923c',
    surfaceTag: 'street',
  },
  {
    id: 'beach_district',
    nameAr: 'منطقة الشاطئ والتدريب البحري',
    shortNameAr: 'منطقة الشاطئ',
    x: -72,
    z: 34,
    spawnX: -62,
    spawnZ: 34,
    spawnYaw: 0.9,
    radius: 30,
    accentHex: '#06b6d4',
    surfaceTag: 'beach',
    fastTravelZoneId: 'beach_match',
  },
  {
    id: 'grassroots_zone',
    nameAr: 'الحي الشعبي وملاعب الحي',
    shortNameAr: 'الحي الشعبي',
    x: 46,
    z: 34,
    spawnX: 43,
    spawnZ: 38,
    spawnYaw: -0.55,
    radius: 26,
    accentHex: '#84cc16',
    surfaceTag: 'grassroots',
  },
  {
    id: 'academy_mountain',
    nameAr: 'الأكاديمية ومركز التدريب الجبلي',
    shortNameAr: 'الأكاديمية',
    x: 52,
    z: -38,
    spawnX: 50,
    spawnZ: -20,
    spawnYaw: 0.15,
    radius: 24,
    accentHex: '#22c55e',
    surfaceTag: 'academy',
    fastTravelZoneId: 'training_pitch',
  },
  {
    id: 'gym_district',
    nameAr: 'صالة اللياقة والحديد (الجيم)',
    shortNameAr: 'صالة الجيم',
    x: 34,
    z: -56,
    spawnX: 34,
    spawnZ: -46,
    spawnYaw: Math.PI,
    radius: 17,
    accentHex: '#38bdf8',
    surfaceTag: 'gym',
    fastTravelZoneId: 'gym_hall',
  },
  {
    id: 'grand_park',
    nameAr: 'الحديقة الملكية وملعب حجز الأصدقاء',
    shortNameAr: 'ملعب الحجز والحديقة',
    x: 16,
    z: 96,
    spawnX: 16,
    spawnZ: 84,
    spawnYaw: 0,
    radius: 36,
    accentHex: '#10b981',
    surfaceTag: 'park',
    fastTravelZoneId: 'booking_pitch',
  },
];

export interface OpenWorldNpcDef {
  id: string;
  nameAr: string;
  roleAr: string;
  districtId: OpenWorldDistrictId;
  character: LiveEventSpeaker;
  x: number;
  z: number;
  yaw: number;
  shirtHex: string;
  shortHex: string;
  patrolWaypoints?: [number, number][];
  paceSpeed?: number;
  activity?: 'walk' | 'jog' | 'warmup';
  actionZoneId?: OpenWorldFastZoneId;
  actionLabelAr?: string;
}

export const OPEN_WORLD_NPCS: OpenWorldNpcDef[] = [
  {
    id: 'plaza_friends',
    nameAr: 'شباب المقهى وساحة النادي',
    roleAr: 'أصدقاء النادي',
    districtId: 'club_plaza',
    character: 'ziad',
    x: 20,
    z: 10,
    yaw: -2.4,
    shirtHex: '#f59e0b',
    shortHex: '#1e293b',
    patrolWaypoints: [
      [20, 10],
      [26, 8],
      [25, 19],
      [16, 17],
    ],
    paceSpeed: 2.0,
    activity: 'walk',
    actionZoneId: 'match_tunnel',
    actionLabelAr: 'انطلق لنفق الاستاد',
  },
  {
    id: 'market_vendor',
    nameAr: 'يحيى وبائع متجر FC',
    roleAr: 'متجر المشجعين',
    districtId: 'fan_market',
    character: 'yahya',
    x: -20,
    z: 16,
    yaw: 0.7,
    shirtHex: '#ec4899',
    shortHex: '#0f172a',
    patrolWaypoints: [
      [-20, 16],
      [-26, 14],
      [-18, 22],
      [-14, 15],
    ],
    paceSpeed: 1.75,
    activity: 'walk',
    actionZoneId: 'world_scout',
    actionLabelAr: 'افتح سوق الأندية والـ AI',
  },
  {
    id: 'street_omar',
    nameAr: 'عمر وأبطال الشوارع',
    roleAr: 'حريف ملاعب الشوارع',
    districtId: 'street_district',
    character: 'omar',
    x: -44,
    z: -16,
    yaw: 1.4,
    shirtHex: '#fb923c',
    shortHex: '#0f172a',
    patrolWaypoints: [
      [-44, -16],
      [-54, -16],
      [-54, -26],
      [-38, -22],
    ],
    paceSpeed: 2.5,
    activity: 'jog',
    actionZoneId: 'booking_pitch',
    actionLabelAr: 'احجز ماتش شوارع مع عمر',
  },
  {
    id: 'beach_ziad',
    nameAr: 'زياد على الكورنيش',
    roleAr: 'تحدي الكرة الشاطئية',
    districtId: 'beach_district',
    character: 'ziad',
    x: -68,
    z: 30,
    yaw: 0.8,
    shirtHex: '#06b6d4',
    shortHex: '#1e293b',
    patrolWaypoints: [
      [-68, 30],
      [-56, 26],
      [-56, 52],
      [-68, 48],
    ],
    paceSpeed: 2.3,
    activity: 'jog',
    actionZoneId: 'beach_match',
    actionLabelAr: 'العب في ملعب شاطئ FC 27',
  },
  {
    id: 'grassroots_friends',
    nameAr: 'أولاد الحي الشعبي',
    roleAr: 'ملاعب الحي الشعبي',
    districtId: 'grassroots_zone',
    character: 'omar',
    x: 42,
    z: 32,
    yaw: -1.1,
    shirtHex: '#84cc16',
    shortHex: '#1e293b',
    patrolWaypoints: [
      [42, 32],
      [42, 44],
      [64, 44],
      [64, 24],
    ],
    paceSpeed: 2.15,
    activity: 'walk',
    actionZoneId: 'booking_pitch',
    actionLabelAr: 'احجز مباراة مع أصحابك',
  },
  {
    id: 'gym_squad',
    nameAr: 'كابتن اللياقة وزملاء الجيم',
    roleAr: 'صالة الجيم والبدنية',
    districtId: 'gym_district',
    character: 'ziad',
    x: 34,
    z: -48,
    yaw: -0.6,
    shirtHex: '#38bdf8',
    shortHex: '#0f172a',
    patrolWaypoints: [
      [34, -48],
      [40, -52],
      [31, -54],
      [29, -46],
    ],
    paceSpeed: 1.7,
    activity: 'warmup',
    actionZoneId: 'gym_hall',
    actionLabelAr: 'ادخل صالة الجيم وتمرّن',
  },
  {
    id: 'academy_marwan',
    nameAr: 'الكابتن محمد مروان',
    roleAr: 'المدير الفني والأكاديمية',
    districtId: 'academy_mountain',
    character: 'marwan',
    x: 54,
    z: -42,
    yaw: -2.2,
    shirtHex: '#0f172a',
    shortHex: '#334155',
    patrolWaypoints: [
      [54, -42],
      [64, -42],
      [64, -30],
      [52, -32],
    ],
    paceSpeed: 1.6,
    activity: 'walk',
    actionZoneId: 'match_tunnel',
    actionLabelAr: 'تشكيلة الماتش الرسمي',
  },
  {
    id: 'academy_salah',
    nameAr: 'الحارس صلاح',
    roleAr: 'حارس العرين بمركز التدريب',
    districtId: 'academy_mountain',
    character: 'salah',
    x: 56,
    z: -22,
    yaw: -1.6,
    shirtHex: '#facc15',
    shortHex: '#0f172a',
    patrolWaypoints: [
      [56, -22],
      [62, -22],
      [62, -16],
      [54, -16],
    ],
    paceSpeed: 2.4,
    activity: 'warmup',
    actionZoneId: 'training_pitch',
    actionLabelAr: 'ابدأ التدريب مع الحارس والزملاء',
  },
  {
    id: 'park_friends',
    nameAr: 'شلة الحجز والحديقة الملكية',
    roleAr: 'تنظيم حجز المباريات',
    districtId: 'grand_park',
    character: 'yahya',
    x: 16,
    z: 88,
    yaw: 0.4,
    shirtHex: '#10b981',
    shortHex: '#0f172a',
    patrolWaypoints: [
      [16, 88],
      [28, 92],
      [26, 108],
      [6, 104],
    ],
    paceSpeed: 2.35,
    activity: 'jog',
    actionZoneId: 'booking_pitch',
    actionLabelAr: 'احجز مباراة 5 ضد 5 الآن',
  },
  {
    id: 'north_runner',
    nameAr: 'كريم (عدّاء الكورنيش)',
    roleAr: 'تحدي اللياقة والجري',
    districtId: 'central_stadium',
    character: 'omar',
    x: -8,
    z: 22,
    yaw: 0,
    shirtHex: '#a855f7',
    shortHex: '#1e293b',
    patrolWaypoints: [
      [-8, 22],
      [-8, 62],
      [12, 62],
      [12, 22],
    ],
    paceSpeed: 3.1,
    activity: 'jog',
    actionZoneId: 'gym_hall',
    actionLabelAr: 'انضم لتمرين الجيم',
  },
];

export interface OpenWorldDialogueResult {
  npcId: string;
  npcNameAr: string;
  npcRoleAr: string;
  character: LiveEventSpeaker;
  playerLineAr: string;
  npcReplyAr: string;
  badgeAr: string;
  actionZoneId?: OpenWorldFastZoneId;
  actionLabelAr?: string;
}

export function getDistrictAtPosition(x: number, z: number): OpenWorldDistrictDef {
  let best = OPEN_WORLD_DISTRICTS[0];
  let bestScore = Infinity;
  for (const d of OPEN_WORLD_DISTRICTS) {
    const dist = Math.hypot(x - d.x, z - d.z);
    const normalized = dist / Math.max(1, d.radius);
    if (normalized < bestScore) {
      bestScore = normalized;
      best = d;
    }
  }
  return best;
}

export function worldToMinimap(
  x: number,
  z: number,
  mapSize: number,
  worldHalfSize: number = OPEN_WORLD_HALF_SIZE,
): { mx: number; my: number } {
  const nx = Math.max(0, Math.min(1, (x + worldHalfSize) / (worldHalfSize * 2)));
  const nz = Math.max(0, Math.min(1, (z + worldHalfSize) / (worldHalfSize * 2)));
  return {
    mx: Number((nx * mapSize).toFixed(2)),
    my: Number((nz * mapSize).toFixed(2)),
  };
}

export function getOpenWorldGroundHeight(x: number, z: number): number {
  // Elevated Coastal Highway Bridge deck (z in [-13.5, -4.5])
  if (z >= -13.5 && z <= -4.5 && x <= -30 && x >= -135) {
    if (x <= -44) return 3.2;
    const t = Math.max(0, Math.min(1, (-30 - x) / 14));
    return 3.2 * t;
  }
  // Northeast Mountain Academy Plateau
  if (x >= 72 && z <= -54) {
    const tx = Math.max(0, Math.min(1, (x - 72) / 14));
    const tz = Math.max(0, Math.min(1, (-54 - z) / 12));
    return 6.2 * tx * tz;
  }
  return 0;
}

export function clampOpenWorldPosition(
  pos: { x: number; z: number },
  halfLimit: number = 142,
): void {
  pos.x = Math.max(-halfLimit, Math.min(halfLimit, pos.x));
  pos.z = Math.max(-halfLimit, Math.min(halfLimit, pos.z));

  // Prevent walking directly into deep ocean water far west (except on boardwalk/beach sand & bridge!)
  const onBridge = pos.z >= -14.5 && pos.z <= -3.5 && pos.x >= -130;
  const inWaterBand = pos.x < -82 && !onBridge;
  if (inWaterBand) {
    pos.x = -82;
  }
  // North-west harbor water inlet (north of beach, west of bridge/street)
  if (pos.x < -58 && pos.z > -3.5 && pos.z < 10 && !onBridge) {
    pos.z = Math.abs(pos.z - -3.5) < Math.abs(pos.z - 10) ? -3.5 : 10;
  }

  // Keep player outside the central stadium wall ring so they walk on the concourse around it
  const stDx = pos.x - 0;
  const stDz = pos.z - -24;
  const stDist = Math.hypot(stDx, stDz);
  if (stDist < 12.2) {
    const inv = stDist > 0.05 ? 1 / stDist : 1;
    pos.x = stDx * inv * 12.2;
    pos.z = -24 + stDz * inv * 12.2;
  }
}

function describeSkillAr(skills: SkillVariant[]): string {
  if (skills.includes('rainbow')) return 'الرينبو فليك';
  if (skills.includes('elastico')) return 'الإيلاستيكو';
  if (skills.includes('lane_change')) return 'تغيير المسار';
  return 'الترقيصة';
}

function describeShotAr(shots: ShotVariant[]): string {
  if (shots.includes('power')) return 'الباور شوت الصاروخية';
  if (shots.includes('finesse_r2')) return 'شوطة R2 المقوسة';
  if (shots.includes('lob')) return 'الكرة اللوب فوق الحارس';
  return 'التسديدة';
}

export function buildLastMatchReportFromOutcome(params: {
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
  skillVariantsUsed?: SkillVariant[];
  shotVariantsUsed?: ShotVariant[];
  teammatePasses?: number;
  gkSaves?: number;
  lastGoalMinute?: number;
  shotsTaken: number;
  shotsOnTarget: number;
  coachTrust: number;
  tacticsSummaryAr?: string;
}): LastMatchReport {
  return {
    mode: params.mode,
    stageId: params.stageId,
    clubNameAr: params.clubNameAr,
    opponentNameAr: params.opponentNameAr,
    goals: params.goals,
    theirGoals: params.theirGoals,
    won: params.won,
    draw: params.draw,
    matchNumber: params.matchNumber,
    matchesRequired: params.matchesRequired,
    skillsCompleted: params.skillsCompleted,
    skillVariantsUsed: params.skillVariantsUsed ?? [],
    shotVariantsUsed: params.shotVariantsUsed ?? [],
    teammatePasses: params.teammatePasses ?? 0,
    gkSaves: params.gkSaves ?? 0,
    lastGoalMinute: params.lastGoalMinute ?? (params.goals > 0 ? 84 : 0),
    shotsTaken: params.shotsTaken,
    shotsOnTarget: params.shotsOnTarget,
    isStarterPromoted: params.won || params.coachTrust >= 60,
    tacticsSummaryAr: params.tacticsSummaryAr,
    timestamp: Date.now(),
  };
}

export function buildMatchAwareDialogue(params: {
  npcId?: string | null;
  intent: OpenWorldActionKind;
  districtId: OpenWorldDistrictId;
  career: CareerState;
  manager: ManagerCareerState;
  careerMode: CareerMode;
  lastMatch: LastMatchReport | null;
}): OpenWorldDialogueResult {
  const { intent, districtId, career, manager, careerMode, lastMatch } = params;
  const activeStage = STAGES[career.currentStageIndex] ?? STAGES[0];
  const npc =
    OPEN_WORLD_NPCS.find((n) => n.id === params.npcId) ??
    OPEN_WORLD_NPCS.find((n) => n.districtId === districtId) ?? {
      id: 'companion_yahya',
      nameAr: 'يحيى (زميلك المرافق #27)',
      roleAr: 'رفيق الملعب والشارع',
      districtId,
      character: 'yahya' as LiveEventSpeaker,
      x: 0,
      z: 0,
      yaw: 0,
      shirtHex: activeStage.kitPrimary,
      shortHex: activeStage.kitSecondary,
      actionZoneId: 'match_tunnel' as const,
      actionLabelAr: 'ادخل نفق المباراة',
    };

  const clubName =
    careerMode === 'manager' ? manager.clubName : activeStage.clubNameAr;
  const scoreStr = lastMatch
    ? `${lastMatch.goals}-${lastMatch.theirGoals}`
    : `${career.totalGoals > 0 ? 'تألقك' : 'رحلتك'}`;

  let playerLineAr = '';
  let npcReplyAr = '';
  let badgeAr = '';

  if (lastMatch) {
    const skillName = describeSkillAr(lastMatch.skillVariantsUsed);
    const shotName = describeShotAr(lastMatch.shotVariantsUsed);
    const lateGoal = lastMatch.lastGoalMinute >= 80 && lastMatch.goals > 0;

    if (intent === 'greet') {
      playerLineAr = lastMatch.won
        ? `أهلاً يا شباب! لسه طالعين من فوز ${scoreStr} على ${lastMatch.opponentNameAr}!`
        : `سلام يا أبطال! بنستعد نعوّض بعد ماتش ${lastMatch.opponentNameAr}!`;
      npcReplyAr = lastMatch.won
        ? `يا نجم ${clubName}! المنطقة كلها بتحكي عن أدائك قدام ${lastMatch.opponentNameAr}.`
        : `ولا يهمك، شد حيلك في التدريب والجولة الجاية بتاعتنا!`;
      badgeAr = `آخر ماتش: ${lastMatch.clubNameAr} ${scoreStr} ${lastMatch.opponentNameAr}`;
    } else if (intent === 'celebrate') {
      if (lateGoal) {
        playerLineAr = `أنا: "شفت الجون اللي جبته في الدقيقة ${lastMatch.lastGoalMinute}؟!"`;
      } else if (lastMatch.goals >= 2) {
        playerLineAr = `أنا: "الماتش كان حكاية.. كسبنا ${scoreStr} وسجلت ${lastMatch.goals} أهداف!"`;
      } else if (lastMatch.won) {
        playerLineAr = `أنا: "المدرب قالي أنا أساسي الماتش الجاي في ${clubName}!"`;
      } else {
        playerLineAr = `أنا: "الروح عالية ومجهزين مفاجأة في الماتش الجاي!"`;
      }
      npcReplyAr =
        npc.id === 'gym_squad'
          ? `المدرب مروان إشاد بيك جداً على الأسيست واللياقة، كمل يا بطل!`
          : npc.id === 'academy_marwan'
            ? `مستواك قدام ${lastMatch.opponentNameAr} يثبت إنك تستاهل التشكيلة الأساسية يا ${career.playerName}!`
            : `عاش يا بطل! احتفال عالمي والجمهور في ${npc.nameAr} وراك دايماً!`;
      badgeAr = lateGoal
        ? `هدف الدقيقة ${lastMatch.lastGoalMinute}`
        : `تألق ${clubName}`;
    } else if (intent === 'skill') {
      playerLineAr =
        lastMatch.skillsCompleted > 0
          ? `أنا: "شوف مهارة ${skillName} اللي خبلت بيها دفاع ${lastMatch.opponentNameAr}!"`
          : `أنا: "تفرج على ${shotName} والكونترول في العالم المفتوح!"`;
      npcReplyAr =
        npc.id === 'academy_salah'
          ? `رمية ولمسة معلم! بس في التدريب هصدلك ${shotName} لو قدرت!`
          : `إيه الحلاوة دي! ${skillName} دي خلت كل اللي في الحي يسقفوا!`;
      badgeAr = `استعراض ${skillName}`;
    } else {
      // 'talk' — district- & match-aware storytelling matching all reference scenes
      if (npc.id === 'grassroots_friends') {
        playerLineAr = lastMatch.won
          ? `أنا: "الماتش كان حكاية.. كسبنا ${scoreStr} قدام ${lastMatch.opponentNameAr}!"`
          : `أنا: "لعبنا ماتش صعب (${scoreStr}) قدام ${lastMatch.opponentNameAr} وهنردها المرة الجاية!"`;
        npcReplyAr = lastMatch.won
          ? `الحي الشعبي كله فرحان بيك يا ${career.playerName}، ولسه بنستناك تلعب معانا هنا!`
          : `إحنا في ضهرك دايماً، شوية تقسيمة في ملعب الحي وهترجع أقوى!`;
      } else if (npc.id === 'plaza_friends') {
        playerLineAr = lateGoal
          ? `أنا: "شفت الجون اللي جبته في الدقيقة ${lastMatch.lastGoalMinute}؟"`
          : `أنا: "تخيل كسبنا ${scoreStr} في ماتش ${lastMatch.clubNameAr}!"`;
        npcReplyAr = `يا أخي الجون ولحظة النهاية قدام ${lastMatch.opponentNameAr} كانت خيالية.. تحب تنضم للجلسة ولا نروح نلعب؟`;
      } else if (npc.id === 'market_vendor') {
        playerLineAr =
          lastMatch.goals >= 2
            ? `أنا: "شفت الماتش؟ الجون التاني في ${lastMatch.opponentNameAr} كان عالمي!"`
            : `أنا: "الجماهير مولعة النهاردة بعد ماتش ${lastMatch.clubNameAr}!"`;
        npcReplyAr = `تيشيرت رقم ${career.jerseyNumber} خلص من السوق النهاردة! الكل بيسأل عن نجم ${clubName}!`;
      } else if (npc.id === 'gym_squad') {
        playerLineAr =
          lastMatch.teammatePasses > 0
            ? `أنا: "المدرب باركلي على الأسيست الأخير واللعب الجماعي!"`
            : `أنا: "جاهز أرفع اللياقة والسرعة بعد ماتش ${lastMatch.opponentNameAr}!"`;
        npcReplyAr = `أرقامك البدنية نار! شوية تمرين حديد وهتعدي من أي مدافع في الدوري.`;
      } else if (npc.id === 'academy_marwan') {
        playerLineAr = lastMatch.isStarterPromoted
          ? `أنا: "المدرب قالي أنا أساسي الماتش الجاي!"`
          : `أنا: "يا كابتن مروان، جاهز أصلّح أخطاء الماتش اللي فات!"`;
        npcReplyAr =
          careerMode === 'manager'
            ? `خطة ${manager.formation} في ${manager.clubName} عاملة شغل كبير.. جهّز اللعيبة للتحدي القادم!`
            : lastMatch.won
              ? `أدائك قدام ${lastMatch.opponentNameAr} (${lastMatch.shotsOnTarget} تسديدة على المرمى) أقنعني تماماً — أنت أساسي!`
              : `لازم نركّز على ${shotName} والضغط العالي في التدريب قبل الجولة الجاية.`;
      } else if (npc.id === 'academy_salah') {
        playerLineAr = `أنا: "يا صلاح، شفت تصدياتنا وشغلنا قدام ${lastMatch.opponentNameAr}؟"`;
        npcReplyAr =
          lastMatch.gkSaves > 0
            ? `صدّينا ${lastMatch.gkSaves} كور خطيرة الماتش اللي فات! تعال نكمل تدريبات حراسة وتصويب في الملعب!`
            : `أنا جاهز في الجول عشان تدرّب تسديداتك وتبقي ماكينة أهداف!`;
      } else if (npc.id === 'beach_ziad') {
        playerLineAr = `أنا: "مفيش أحلى من المشي على شاطئ FC 27 بعد ${lastMatch.won ? 'الفوز' : 'الماتش'}!"`;
        npcReplyAr = `أيوة بقى! جرب تحاور بالكرة على الرمل أو تروح الكرة الهوائية فوق السحاب!`;
      } else {
        playerLineAr = `أنا: "حي الشوارع هو اللي علّمني ${skillName}.. ولسه اللي جاي أقوى!"`;
        npcReplyAr = `الشارع بيتك الأول يا ${career.playerName}! كلنا فخورين بيك في ${clubName}.`;
      }
      badgeAr = `مراقبة الماتش · ${lastMatch.goals}-${lastMatch.theirGoals} ضد ${lastMatch.opponentNameAr}`;
    }
  } else {
    // Story-aware dialogue before the first match report is recorded
    if (intent === 'celebrate') {
      playerLineAr = `أنا: "رحلتي مع ${clubName} بدأت، والهدف القادم هو البطولة!"`;
    } else if (intent === 'skill') {
      playerLineAr = `أنا: "مهارات الشارع هي سلاحي في الاختبارات والملاعب الكبيرة!"`;
    } else if (intent === 'greet') {
      playerLineAr = `أنا: "أهلاً بيكم! جاهز أثبت نفسي في ${activeStage.chapterTitleAr}!"`;
    } else {
      playerLineAr = `أنا: "${activeStage.story.headline} — لازم أقدّم كل اللي عندي!"`;
    }
    npcReplyAr =
      npc.id === 'academy_marwan'
        ? `نفق الاستاد مستنيك يا ${career.playerName}! العب ماتش وسجّل عشان العالم كله يتكلم عنك.`
        : `كل اللي في ${npc.nameAr} عارفين موهبتك في ${clubName}.. انطلق للملعب وأبهرنا!`;
    badgeAr = `القصة الحالية: ${activeStage.clubNameAr}`;
  }

  return {
    npcId: npc.id,
    npcNameAr: npc.nameAr,
    npcRoleAr: npc.roleAr,
    character: npc.character,
    playerLineAr,
    npcReplyAr,
    badgeAr,
    actionZoneId: npc.actionZoneId,
    actionLabelAr: npc.actionLabelAr,
  };
}

export function loadLastMatchReport(): LastMatchReport | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(LAST_MATCH_REPORT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastMatchReport>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.goals !== 'number' ||
      !Number.isFinite(parsed.goals) ||
      typeof parsed.opponentNameAr !== 'string'
    ) {
      return null;
    }
    return {
      mode: parsed.mode === 'manager' ? 'manager' : 'player',
      stageId: typeof parsed.stageId === 'string' ? parsed.stageId : 'zm-street',
      clubNameAr: typeof parsed.clubNameAr === 'string' ? parsed.clubNameAr : 'نادي الشارع',
      opponentNameAr: parsed.opponentNameAr,
      goals: parsed.goals,
      theirGoals:
        typeof parsed.theirGoals === 'number' && Number.isFinite(parsed.theirGoals)
          ? parsed.theirGoals
          : 0,
      won: Boolean(parsed.won),
      draw: Boolean(parsed.draw),
      matchNumber:
        typeof parsed.matchNumber === 'number' && Number.isFinite(parsed.matchNumber)
          ? parsed.matchNumber
          : 1,
      matchesRequired:
        typeof parsed.matchesRequired === 'number' && Number.isFinite(parsed.matchesRequired)
          ? parsed.matchesRequired
          : 1,
      skillsCompleted:
        typeof parsed.skillsCompleted === 'number' && Number.isFinite(parsed.skillsCompleted)
          ? parsed.skillsCompleted
          : 0,
      skillVariantsUsed: Array.isArray(parsed.skillVariantsUsed)
        ? parsed.skillVariantsUsed
        : [],
      shotVariantsUsed: Array.isArray(parsed.shotVariantsUsed)
        ? parsed.shotVariantsUsed
        : [],
      teammatePasses:
        typeof parsed.teammatePasses === 'number' && Number.isFinite(parsed.teammatePasses)
          ? parsed.teammatePasses
          : 0,
      gkSaves:
        typeof parsed.gkSaves === 'number' && Number.isFinite(parsed.gkSaves)
          ? parsed.gkSaves
          : 0,
      lastGoalMinute:
        typeof parsed.lastGoalMinute === 'number' && Number.isFinite(parsed.lastGoalMinute)
          ? parsed.lastGoalMinute
          : 0,
      shotsTaken:
        typeof parsed.shotsTaken === 'number' && Number.isFinite(parsed.shotsTaken)
          ? parsed.shotsTaken
          : 0,
      shotsOnTarget:
        typeof parsed.shotsOnTarget === 'number' && Number.isFinite(parsed.shotsOnTarget)
          ? parsed.shotsOnTarget
          : 0,
      isStarterPromoted: Boolean(parsed.isStarterPromoted),
      tacticsSummaryAr:
        typeof parsed.tacticsSummaryAr === 'string' ? parsed.tacticsSummaryAr : undefined,
      timestamp:
        typeof parsed.timestamp === 'number' && Number.isFinite(parsed.timestamp)
          ? parsed.timestamp
          : Date.now(),
    };
  } catch {
    return null;
  }
}

export function saveLastMatchReport(report: LastMatchReport): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LAST_MATCH_REPORT_KEY, JSON.stringify(report));
    }
  } catch {
    // Ignore storage error
  }
}
