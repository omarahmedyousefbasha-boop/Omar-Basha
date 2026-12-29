import {
  getPlayerSpecialPower,
  MatchOvrProfile,
  OvrScale,
  PlayerSpecialPower,
} from './ovrPower';
import { DefenderArchetype, getPitchBounds } from './physics';
import {
  CareerMode,
  CareerState,
  ManagerCareerState,
  ManagerFormation,
  StageConfig,
} from './types';
import {
  calculateFutSquadMetrics,
  FUT_433_SLOTS,
  UltimateTeamState,
} from './ultimateTeam';

export interface MatchRosterPlayer {
  id: string;
  nameAr: string;
  position: string;
  jerseyNumber: number;
  ovr: number;
  power: PlayerSpecialPower;
  homeX: number;
  homeZ: number;
  archetype: DefenderArchetype;
  skinHex: number;
  bootHex: number;
  isUserControlled?: boolean;
}

export interface MatchTeamRosters {
  isElevenVsEleven: boolean;
  isFiveVsFive?: boolean;
  ourTeamSize: number;
  opponentTeamSize: number;
  userPlayer: MatchRosterPlayer;
  ourTeammates: MatchRosterPlayer[];
  ourGk: { nameAr: string; ovr: number; jerseyNumber: number };
  opponents: MatchRosterPlayer[];
  oppGk: { nameAr: string; ovr: number; jerseyNumber: number };
}

interface FormationSlotCoord {
  slot: string;
  xRatio: number; // fraction of bounds.halfWidth
  zRatio: number; // fraction of bounds.halfLength (> 0 = our half, < 0 = opp half)
  archetype: DefenderArchetype;
}

const FORMATION_4_OUTFIELD: Record<ManagerFormation, FormationSlotCoord[]> = {
  '4-3-3': [
    { slot: 'ST', xRatio: 0, zRatio: 0.2, archetype: 'chaser' },
    { slot: 'RW', xRatio: 0.56, zRatio: 0.34, archetype: 'chaser' },
    { slot: 'CM1', xRatio: -0.18, zRatio: 0.5, archetype: 'tackler' },
    { slot: 'LB', xRatio: -0.42, zRatio: 0.72, archetype: 'interceptor' },
  ],
  '4-4-2': [
    { slot: 'ST', xRatio: -0.24, zRatio: 0.22, archetype: 'chaser' },
    { slot: 'RW', xRatio: 0.34, zRatio: 0.28, archetype: 'chaser' },
    { slot: 'CM1', xRatio: 0.08, zRatio: 0.52, archetype: 'tackler' },
    { slot: 'LB', xRatio: -0.34, zRatio: 0.72, archetype: 'interceptor' },
  ],
  '4-2-3-1': [
    { slot: 'ST', xRatio: 0, zRatio: 0.19, archetype: 'chaser' },
    { slot: 'RW', xRatio: 0.5, zRatio: 0.38, archetype: 'chaser' },
    { slot: 'CM1', xRatio: -0.42, zRatio: 0.44, archetype: 'tackler' },
    { slot: 'LB', xRatio: 0, zRatio: 0.72, archetype: 'interceptor' },
  ],
  '3-5-2': [
    { slot: 'ST', xRatio: -0.22, zRatio: 0.2, archetype: 'chaser' },
    { slot: 'RW', xRatio: 0.48, zRatio: 0.42, archetype: 'chaser' },
    { slot: 'CM1', xRatio: -0.46, zRatio: 0.46, archetype: 'tackler' },
    { slot: 'LB', xRatio: 0, zRatio: 0.74, archetype: 'interceptor' },
  ],
};

const CAREER_ALLY_POOL: { nameAr: string; position: string; number: number }[] = [
  { nameAr: 'عمر مرموش', position: 'ST', number: 9 },
  { nameAr: 'تريزيجيه', position: 'LW', number: 7 },
  { nameAr: 'أحمد سيد زيزو', position: 'RW', number: 25 },
  { nameAr: 'إمام عاشور', position: 'CAM', number: 8 },
  { nameAr: 'يحيى عادل', position: 'CM', number: 27 },
  { nameAr: 'نبيل دونجا', position: 'CM', number: 6 },
  { nameAr: 'أحمد فتوح', position: 'LB', number: 13 },
  { nameAr: 'حسام عبد المجيد', position: 'CB', number: 5 },
  { nameAr: 'محمود الونش', position: 'CB', number: 4 },
  { nameAr: 'عمر جابر', position: 'RB', number: 2 },
];

const OPPONENT_OUTFIELD_NAMES: Record<string, { nameAr: string; number: number }[]> = {
  egypt: [
    { nameAr: 'وسام أبو علي', number: 9 },
    { nameAr: 'حسين الشحات', number: 14 },
    { nameAr: 'بيرسي تاو', number: 10 },
    { nameAr: 'قفشة', number: 19 },
    { nameAr: 'مروان عطية', number: 13 },
    { nameAr: 'ديانج', number: 15 },
    { nameAr: 'علي معلول', number: 21 },
    { nameAr: 'عبد المنعم', number: 24 },
    { nameAr: 'رامي ربيعة', number: 5 },
    { nameAr: 'محمد هاني', number: 30 },
  ],
  scotland: [
    { nameAr: 'سيريل ديسيرز', number: 9 },
    { nameAr: 'توم لورانس', number: 11 },
    { nameAr: 'فاسلاف تشيرني', number: 18 },
    { nameAr: 'تود كانتويل', number: 13 },
    { nameAr: 'جون لاندسترام', number: 4 },
    { nameAr: 'بارون', number: 8 },
    { nameAr: 'ريدفان يلماز', number: 3 },
    { nameAr: 'سوتار', number: 5 },
    { nameAr: 'بالوجون', number: 27 },
    { nameAr: 'تافيرنير', number: 2 },
  ],
  italy: [
    { nameAr: 'لاوتارو مارتينيز', number: 10 },
    { nameAr: 'ماركوس تورام', number: 9 },
    { nameAr: 'نيكولو باريلا', number: 23 },
    { nameAr: 'تشان هان أوغلو', number: 20 },
    { nameAr: 'مخيتاريان', number: 22 },
    { nameAr: 'فراتيسي', number: 16 },
    { nameAr: 'ديماركو', number: 32 },
    { nameAr: 'باستوني', number: 95 },
    { nameAr: 'أتشيربي', number: 15 },
    { nameAr: 'دومفريس', number: 2 },
  ],
  spain: [
    { nameAr: 'فينيسيوس جونيور', number: 7 },
    { nameAr: 'كيليان مبابي', number: 9 },
    { nameAr: 'رودريجو', number: 11 },
    { nameAr: 'بيلينجهام', number: 5 },
    { nameAr: 'فالفيردي', number: 8 },
    { nameAr: 'كامافينجا', number: 6 },
    { nameAr: 'ميندي', number: 23 },
    { nameAr: 'روديجر', number: 22 },
    { nameAr: 'ميليتاو', number: 3 },
    { nameAr: 'كارفاخال', number: 2 },
  ],
};

const SKIN_PALETTE = [0xd3956b, 0x8d5524, 0xe0ac69, 0xb8764c, 0xc6865c];
const BOOT_PALETTE = [0x0ea5e9, 0xfacc15, 0x22c55e, 0xf43f5e, 0xa855f7];

function mapCardSlotToFormationIdx(slotId: string, slots: FormationSlotCoord[]): number {
  const exact = slots.findIndex((s) => s.slot === slotId);
  if (exact >= 0) return exact;
  return 0;
}

export function buildMatchTeamRosters(params: {
  stage: StageConfig;
  careerMode: CareerMode;
  career: CareerState;
  manager: ManagerCareerState;
  futState: UltimateTeamState;
  futMatchKind: 'none' | 'squad' | 'draft';
  ovrProfile: MatchOvrProfile;
}): MatchTeamRosters {
  const { stage, careerMode, career, manager, futState, futMatchKind, ovrProfile } = params;
  const isGiant = Boolean(stage.isGiantTwoVTwo);
  const isElevenVsEleven = !isGiant;
  const bounds = getPitchBounds(isGiant, isElevenVsEleven);
  const scale: OvrScale = ovrProfile.scale;

  // 1. Preserve 2v2 Giant stage contract strictly when explicitly chosen
  if (isGiant) {
    const userPower = ovrProfile.power;
    const matePower = ovrProfile.teammatePower;
    return {
      isElevenVsEleven: false,
      isFiveVsFive: false,
      ourTeamSize: 3,
      opponentTeamSize: 3,
      userPlayer: {
        id: 'user-player',
        nameAr: ovrProfile.activePlayerName || career.playerName,
        position: ovrProfile.activePositionLabel || career.position,
        jerseyNumber: career.jerseyNumber,
        ovr: ovrProfile.activeOvr,
        power: userPower,
        homeX: 0,
        homeZ: 18,
        archetype: 'chaser',
        skinHex: 0xd3956b,
        bootHex: 0x0ea5e9,
        isUserControlled: true,
      },
      ourTeammates: [
        {
          id: 'mate-1',
          nameAr: ovrProfile.teammateName,
          position: ovrProfile.teammatePositionLabel || 'ST',
          jerseyNumber: 27,
          ovr: ovrProfile.teammateOvr,
          power: matePower,
          homeX: -9.0,
          homeZ: 12.0,
          archetype: 'chaser',
          skinHex: 0xc6865c,
          bootHex: 0x38bdf8,
        },
      ],
      ourGk: { nameAr: 'محمد صلاح (ح)', ovr: ovrProfile.gkOvr, jerseyNumber: 1 },
      opponents: [
        {
          id: 'opp-1',
          nameAr: 'مدافع العمالقة 1',
          position: 'ST',
          jerseyNumber: 9,
          ovr: 84,
          power: getPlayerSpecialPower({ name: 'مدافع العمالقة 1', ovr: 84, position: 'ST', scale: 'career' }),
          homeX: -6.0,
          homeZ: -4.5,
          archetype: 'chaser',
          skinHex: SKIN_PALETTE[0],
          bootHex: 0xef4444,
        },
        {
          id: 'opp-2',
          nameAr: 'مدافع العمالقة 2',
          position: 'CB',
          jerseyNumber: 4,
          ovr: 84,
          power: getPlayerSpecialPower({ name: 'مدافع العمالقة 2', ovr: 84, position: 'CB', scale: 'career' }),
          homeX: 6.0,
          homeZ: -18.0,
          archetype: 'interceptor',
          skinHex: SKIN_PALETTE[1],
          bootHex: 0xf97316,
        },
      ],
      oppGk: { nameAr: 'حارس العمالقة', ovr: 84, jerseyNumber: 1 },
    };
  }

  // 2. 5 vs 5 Roster Setup (1 user + 3 AI teammates + 1 GK vs 4 AI opponents + 1 GK)
  const formationKey: ManagerFormation =
    futMatchKind !== 'none' ? '4-3-3' : careerMode === 'manager' ? manager.formation : '4-3-3';
  const slots = FORMATION_4_OUTFIELD[formationKey] ?? FORMATION_4_OUTFIELD['4-3-3'];

  let userPlayer: MatchRosterPlayer;
  const ourTeammates: MatchRosterPlayer[] = [];
  let ourGk = { nameAr: 'الحارس صلاح', ovr: ovrProfile.gkOvr, jerseyNumber: 1 };

  if (futMatchKind !== 'none') {
    const futStarters =
      futMatchKind === 'draft'
        ? FUT_433_SLOTS.map((s) => ({
            slotId: s.slotId,
            card: futState.draft.selectedBySlot[s.slotId] ?? null,
          }))
        : calculateFutSquadMetrics(futState).starters;

    const gkCard = futStarters.find((s) => s.slotId === 'GK')?.card ?? null;
    if (gkCard) {
      ourGk = { nameAr: gkCard.nameAr, ovr: gkCard.ovr, jerseyNumber: 1 };
    }

    const outfieldEntries = futStarters.filter((s) => s.slotId !== 'GK');
    // Pick lead attacker (or highest OVR outfield card) as user-controlled avatar
    let userEntryIdx = 0;
    let bestScore = -1;
    outfieldEntries.forEach((entry, idx) => {
      const card = entry.card;
      const isAtt = entry.slotId === 'ST' || entry.slotId === 'RW';
      const score = (card?.ovr ?? 100) + (isAtt ? 20 : 0);
      if (score > bestScore) {
        bestScore = score;
        userEntryIdx = idx;
      }
    });

    const userSlot = outfieldEntries[userEntryIdx];
    const userCoord = slots[mapCardSlotToFormationIdx(userSlot?.slotId ?? 'ST', slots)];
    const userName = userSlot?.card?.nameAr ?? ovrProfile.activePlayerName;
    const userOvr = userSlot?.card?.ovr ?? ovrProfile.activeOvr;
    const userPos = userSlot?.card?.position ?? userSlot?.slotId ?? 'ST';
    userPlayer = {
      id: 'user-player',
      nameAr: userName,
      position: userPos,
      jerseyNumber: 10,
      ovr: userOvr,
      power: getPlayerSpecialPower({ name: userName, ovr: userOvr, position: userPos, scale: 'fut' }),
      homeX: userCoord.xRatio * bounds.halfWidth,
      homeZ: userCoord.zRatio * bounds.halfLength,
      archetype: userCoord.archetype,
      skinHex: SKIN_PALETTE[0],
      bootHex: 0xa3e635,
      isUserControlled: true,
    };

    outfieldEntries.forEach((entry, idx) => {
      if (idx === userEntryIdx) return;
      const fallback = CAREER_ALLY_POOL[idx % CAREER_ALLY_POOL.length];
      const coord = slots[mapCardSlotToFormationIdx(entry.slotId, slots)];
      const card = entry.card;
      const mName = card?.nameAr ?? fallback.nameAr;
      const mOvr = card?.ovr ?? ovrProfile.teamOvr;
      const mPos = card?.position ?? entry.slotId;
      ourTeammates.push({
        id: `fut-mate-${entry.slotId}`,
        nameAr: mName,
        position: mPos,
        jerseyNumber: fallback.number,
        ovr: mOvr,
        power: getPlayerSpecialPower({ name: mName, ovr: mOvr, position: mPos, scale: 'fut' }),
        homeX: coord.xRatio * bounds.halfWidth,
        homeZ: coord.zRatio * bounds.halfLength,
        archetype: coord.archetype,
        skinHex: SKIN_PALETTE[(idx + 1) % SKIN_PALETTE.length],
        bootHex: BOOT_PALETTE[(idx + 1) % BOOT_PALETTE.length],
      });
    });
  } else if (careerMode === 'manager') {
    const starters = manager.squad.filter((p) => p.isStarter);
    const pool = starters.length >= 5 ? starters : manager.squad;
    const gkPlayer = pool.find((p) => p.role === 'GK');
    if (gkPlayer) {
      ourGk = { nameAr: gkPlayer.nameAr, ovr: gkPlayer.ovr, jerseyNumber: 1 };
    }
    const outfieldPool = pool.filter((p) => p.id !== gkPlayer?.id).slice(0, 4);
    // Ensure 4 outfielders even if custom squad has fewer
    while (outfieldPool.length < 4) {
      const fb = CAREER_ALLY_POOL[outfieldPool.length % CAREER_ALLY_POOL.length];
      outfieldPool.push({
        id: `mgr-fb-${outfieldPool.length}`,
        nameAr: fb.nameAr,
        role: fb.position === 'ST' || fb.position === 'LW' || fb.position === 'RW' ? 'FWD' : fb.position === 'CB' || fb.position === 'LB' || fb.position === 'RB' ? 'DEF' : 'MID',
        age: 22,
        ovr: ovrProfile.teamOvr,
        priceUsd: 5_000_000,
        nationalityAr: 'مصر',
        isStarter: true,
      });
    }

    const userIdx = Math.max(
      0,
      outfieldPool.findIndex((p) => p.role === 'FWD'),
    );
    const lead = outfieldPool[userIdx];
    userPlayer = {
      id: lead.id,
      nameAr: lead.nameAr,
      position: lead.role,
      jerseyNumber: 10,
      ovr: lead.ovr,
      power: getPlayerSpecialPower({ name: lead.nameAr, ovr: lead.ovr, position: lead.role, scale: 'career' }),
      homeX: slots[0].xRatio * bounds.halfWidth,
      homeZ: slots[0].zRatio * bounds.halfLength,
      archetype: 'chaser',
      skinHex: SKIN_PALETTE[0],
      bootHex: 0x0ea5e9,
      isUserControlled: true,
    };

    let slotPtr = 1;
    outfieldPool.forEach((p, idx) => {
      if (idx === userIdx) return;
      const coord = slots[slotPtr % slots.length];
      slotPtr++;
      const posLabel = p.role === 'DEF' ? 'CB' : p.role === 'FWD' ? 'ST' : 'CM';
      ourTeammates.push({
        id: p.id,
        nameAr: p.nameAr,
        position: p.role,
        jerseyNumber: 2 + slotPtr,
        ovr: p.ovr,
        power: getPlayerSpecialPower({ name: p.nameAr, ovr: p.ovr, position: posLabel, scale: 'career' }),
        homeX: coord.xRatio * bounds.halfWidth,
        homeZ: coord.zRatio * bounds.halfLength,
        archetype: coord.archetype,
        skinHex: SKIN_PALETTE[slotPtr % SKIN_PALETTE.length],
        bootHex: BOOT_PALETTE[slotPtr % BOOT_PALETTE.length],
      });
    });
  } else {
    // Player Career / Sky / Beach / Booking 11v11
    const userSlotCode = career.position;
    const userCoordIdx = Math.max(
      0,
      slots.findIndex((s) => s.slot === userSlotCode || (userSlotCode === 'CM' && s.slot === 'CM1')),
    );
    const userCoord = slots[userCoordIdx];
    const userOvr = ovrProfile.activeOvr;
    userPlayer = {
      id: 'user-player',
      nameAr: career.playerName,
      position: career.position,
      jerseyNumber: career.jerseyNumber,
      ovr: userOvr,
      power: ovrProfile.power,
      homeX: userCoord.xRatio * bounds.halfWidth,
      homeZ: userCoord.zRatio * bounds.halfLength,
      archetype: userCoord.archetype,
      skinHex: 0xd3956b,
      bootHex: 0x0ea5e9,
      isUserControlled: true,
    };

    const usedAllies = CAREER_ALLY_POOL.filter((a) => a.nameAr !== career.playerName);
    let allyPtr = 0;
    slots.forEach((coord, sIdx) => {
      if (sIdx === userCoordIdx) return;
      const ally = usedAllies[allyPtr % usedAllies.length];
      allyPtr++;
      const mateOvr = Math.max(62, Math.min(94, Math.round(userOvr + (allyPtr % 3 === 0 ? 4 : -1))));
      ourTeammates.push({
        id: `career-mate-${sIdx}`,
        nameAr: ally.nameAr,
        position: coord.slot,
        jerseyNumber: ally.number === career.jerseyNumber ? 27 : ally.number,
        ovr: mateOvr,
        power: getPlayerSpecialPower({
          name: ally.nameAr,
          ovr: mateOvr,
          position: coord.slot,
          scale: 'career',
        }),
        homeX: coord.xRatio * bounds.halfWidth,
        homeZ: coord.zRatio * bounds.halfLength,
        archetype: coord.archetype,
        skinHex: SKIN_PALETTE[allyPtr % SKIN_PALETTE.length],
        bootHex: BOOT_PALETTE[allyPtr % BOOT_PALETTE.length],
      });
    });
  }

  // Ensure exactly 3 AI outfield teammates (1 user + 3 mates + 1 ourGk = 5)
  while (ourTeammates.length > 3) ourTeammates.pop();

  // Opponent 5 (4 outfielders in mirrored formation + 1 oppGk)
  const oppNames =
    OPPONENT_OUTFIELD_NAMES[stage.leagueId] ?? OPPONENT_OUTFIELD_NAMES.spain;
  const oppBaseOvr =
    scale === 'fut'
      ? Math.max(106, Math.min(122, ovrProfile.teamOvr - 4))
      : Math.max(64, Math.min(91, 66 + stage.stageIndex * 3));

  const oppSlots = FORMATION_4_OUTFIELD['4-3-3'];
  const opponents: MatchRosterPlayer[] = oppSlots.map((coord, idx) => {
    const info = oppNames[idx % oppNames.length];
    const pOvr = oppBaseOvr + (idx % 3 === 0 ? 2 : -1);
    return {
      id: `opp-${idx + 1}`,
      nameAr: info.nameAr,
      position: coord.slot,
      jerseyNumber: info.number,
      ovr: pOvr,
      power: getPlayerSpecialPower({
        name: info.nameAr,
        ovr: pOvr,
        position: coord.slot,
        scale,
      }),
      // Mirror onto opponent half (-Z for defenders near -19m, forwards near -5m)
      homeX: -coord.xRatio * bounds.halfWidth,
      homeZ: -coord.zRatio * bounds.halfLength,
      archetype: coord.archetype,
      skinHex: SKIN_PALETTE[(idx + 2) % SKIN_PALETTE.length],
      bootHex: coord.archetype === 'tackler' ? 0xef4444 : 0xf97316,
    };
  });

  return {
    isElevenVsEleven: true,
    isFiveVsFive: true,
    ourTeamSize: 1 + ourTeammates.length + 1, // 1 + 3 + 1 = 5
    opponentTeamSize: opponents.length + 1,   // 4 + 1 = 5
    userPlayer,
    ourTeammates,
    ourGk,
    opponents,
    oppGk: {
      nameAr: 'حارس الخصم',
      ovr: oppBaseOvr + 1,
      jerseyNumber: 1,
    },
  };
}
