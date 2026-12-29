import { calculateTeamOvr } from './manager';
import { calculateOverallRating } from './progression';
import { CareerState, ManagerCareerState } from './types';
import {
  calculateFutSquadMetrics,
  FUT_433_SLOTS,
  UltimateTeamState,
} from './ultimateTeam';

export type OvrScale = 'career' | 'fut';
export type OvrTier = 'low' | 'mid' | 'high' | 'legend';
export type OvrRoleCategory = 'attacker' | 'defender' | 'midfielder' | 'goalkeeper';

export interface PlayerSpecialPower {
  name: string;
  ovr: number;
  scale: OvrScale;
  tier: OvrTier;
  roleCategory: OvrRoleCategory;
  titleAr: string;
  descAr: string;
  roleEffectAr: string;
  showOverheadNameplate: boolean;
  badgeColorHex: string;
  speedMul: number;
  tackleVulnerabilityMul: number;
  tackleGraceSec: number;
  shotPowerMul: number;
  shotSpreadMul: number;
  gkSaveRadiusMul: number;
  finesseCurveBonus: number;
  defenderInterceptRadiusMul: number;
  teammateAutoInterceptRadius: number;
  teammatePressSpeedMul: number;
}

export interface MatchOvrProfile {
  scale: OvrScale;
  teamOvr: number;
  activeOvr: number;
  attackerOvr: number;
  defenderOvr: number;
  gkOvr: number;
  activePlayerName: string;
  activePositionLabel: string;
  teammateName: string;
  teammateOvr: number;
  teammatePositionLabel: string;
  power: PlayerSpecialPower;
  attackerPower: PlayerSpecialPower;
  defenderPower: PlayerSpecialPower;
  teammatePower: PlayerSpecialPower;
}

export function resolveOvrTier(ovr: number, scale: OvrScale): OvrTier {
  if (scale === 'fut') {
    if (ovr <= 104) return 'low';
    if (ovr <= 114) return 'mid';
    if (ovr <= 121) return 'high';
    return 'legend';
  }
  if (ovr < 72) return 'low';
  if (ovr < 84) return 'mid';
  if (ovr < 92) return 'high';
  return 'legend';
}

export function getRoleCategory(position: string): OvrRoleCategory {
  const p = position.trim().toUpperCase();
  if (p === 'GK') return 'goalkeeper';
  if (
    p === 'CB' ||
    p === 'LB' ||
    p === 'RB' ||
    p === 'LWB' ||
    p === 'RWB' ||
    p === 'DEF'
  ) {
    return 'defender';
  }
  if (
    p === 'ST' ||
    p === 'CF' ||
    p === 'LW' ||
    p === 'RW' ||
    p === 'FWD' ||
    p === 'LF' ||
    p === 'RF'
  ) {
    return 'attacker';
  }
  return 'midfielder';
}

export function getPlayerSpecialPower(input: {
  name: string;
  ovr: number;
  position: string;
  scale: OvrScale;
}): PlayerSpecialPower {
  const { name, ovr, position, scale } = input;
  const tier = resolveOvrTier(ovr, scale);
  const roleCategory = getRoleCategory(position);

  if (tier === 'low') {
    if (roleCategory === 'attacker') {
      return {
        name,
        ovr,
        scale,
        tier,
        roleCategory,
        titleAr: 'إنهاء ضعيف (أوفر منخفض)',
        descAr: 'مهاجم بأوفر منخفض: التسديد غير دقيق ويُصد بسهولة وتضيع منه الكرة، مع إظهار اسمه فوقه',
        roleEffectAr: 'صعوبة تسجيل الأهداف + فقدان الكرة بسرعة',
        showOverheadNameplate: true,
        badgeColorHex: '#f43f5e',
        speedMul: 0.85,
        tackleVulnerabilityMul: 1.72,
        tackleGraceSec: 0.28,
        shotPowerMul: 0.68,
        shotSpreadMul: 2.85,
        gkSaveRadiusMul: 1.48,
        finesseCurveBonus: 0,
        defenderInterceptRadiusMul: 0.72,
        teammateAutoInterceptRadius: 0.45,
        teammatePressSpeedMul: 0.85,
      };
    }

    if (roleCategory === 'defender') {
      return {
        name,
        ovr,
        scale,
        tier,
        roleCategory,
        titleAr: 'دفاع هش (أوفر منخفض)',
        descAr: 'مدافع بأوفر منخفض: تتقطع منه الكرة طول الوقت ويعاني في الاستخلاص، مع إظهار اسمه فوقه',
        roleEffectAr: 'تتقطع منه الكرة باستمرار',
        showOverheadNameplate: true,
        badgeColorHex: '#fb7185',
        speedMul: 0.83,
        tackleVulnerabilityMul: 1.88,
        tackleGraceSec: 0.24,
        shotPowerMul: 0.72,
        shotSpreadMul: 2.4,
        gkSaveRadiusMul: 1.38,
        finesseCurveBonus: 0,
        defenderInterceptRadiusMul: 0.68,
        teammateAutoInterceptRadius: 0.4,
        teammatePressSpeedMul: 0.82,
      };
    }

    return {
      name,
      ovr,
      scale,
      tier,
      roleCategory,
      titleAr: 'أداء محدود (أوفر منخفض)',
      descAr: 'أوفر منخفض: أداء قليل وتتقطع منه الكرة بسرعة، ويظهر اسمه فوق رأسه في الملعب',
      roleEffectAr: 'أداء منخفض + اسم ظاهر فوق اللاعب',
      showOverheadNameplate: true,
      badgeColorHex: '#f59e0b',
      speedMul: 0.85,
      tackleVulnerabilityMul: 1.75,
      tackleGraceSec: 0.28,
      shotPowerMul: 0.72,
      shotSpreadMul: 2.45,
      gkSaveRadiusMul: 1.4,
      finesseCurveBonus: 0,
      defenderInterceptRadiusMul: 0.74,
      teammateAutoInterceptRadius: 0.45,
      teammatePressSpeedMul: 0.86,
    };
  }

  if (tier === 'mid') {
    return {
      name,
      ovr,
      scale,
      tier,
      roleCategory,
      titleAr: roleCategory === 'defender' ? 'انضباط دفاعي متوازن' : 'توازن تكتيكي جيد',
      descAr: 'أداء متوازن في التمرير والالتحامات مع تحكم مستقر في الكرة',
      roleEffectAr: 'ثبات متوسط في الهجوم والدفاع',
      showOverheadNameplate: false,
      badgeColorHex: '#38bdf8',
      speedMul: 1.0,
      tackleVulnerabilityMul: 1.0,
      tackleGraceSec: 0.65,
      shotPowerMul: 1.0,
      shotSpreadMul: 1.0,
      gkSaveRadiusMul: 1.0,
      finesseCurveBonus: 1.5,
      defenderInterceptRadiusMul: 1.05,
      teammateAutoInterceptRadius: 1.15,
      teammatePressSpeedMul: 1.0,
    };
  }

  const isLegend = tier === 'legend';

  if (roleCategory === 'defender') {
    return {
      name,
      ovr,
      scale,
      tier,
      roleCategory,
      titleAr: isLegend ? 'قوة الحائط الحديدي الأسطوري' : 'قوة قاطع الكرات المتفوق',
      descAr: 'مدافع بأوفر عالٍ: يقرأ اللعب ويقطع الكرة فوراً من الخصم بصلابة مذهلة',
      roleEffectAr: 'استخلاص وقطع الكرات بنسبة عالية جداً',
      showOverheadNameplate: false,
      badgeColorHex: isLegend ? '#a3e635' : '#22d3ee',
      speedMul: isLegend ? 1.16 : 1.08,
      tackleVulnerabilityMul: isLegend ? 0.68 : 0.78,
      tackleGraceSec: isLegend ? 1.1 : 0.9,
      shotPowerMul: isLegend ? 1.14 : 1.06,
      shotSpreadMul: isLegend ? 0.68 : 0.82,
      gkSaveRadiusMul: isLegend ? 0.85 : 0.92,
      finesseCurveBonus: isLegend ? 4.2 : 2.5,
      defenderInterceptRadiusMul: isLegend ? 1.85 : 1.48,
      teammateAutoInterceptRadius: isLegend ? 2.3 : 1.7,
      teammatePressSpeedMul: isLegend ? 1.32 : 1.16,
    };
  }

  if (roleCategory === 'attacker') {
    return {
      name,
      ovr,
      scale,
      tier,
      roleCategory,
      titleAr: isLegend ? 'قوة الهدّاف الفتّاك الأسطوري' : 'قوة القنّاص عالي الدقة',
      descAr: 'مهاجم بأوفر عالٍ: تسديدات صاروخية موجهة للزوايا تتفوق على الحارس وتُسجّل أهدافاً بسهولة',
      roleEffectAr: 'دقة وقوة تهديف خارقة ضد الحراس',
      showOverheadNameplate: false,
      badgeColorHex: isLegend ? '#facc15' : '#38bdf8',
      speedMul: isLegend ? 1.18 : 1.09,
      tackleVulnerabilityMul: isLegend ? 0.66 : 0.76,
      tackleGraceSec: isLegend ? 1.15 : 0.92,
      shotPowerMul: isLegend ? 1.32 : 1.2,
      shotSpreadMul: isLegend ? 0.28 : 0.46,
      gkSaveRadiusMul: isLegend ? 0.66 : 0.78,
      finesseCurveBonus: isLegend ? 6.2 : 3.8,
      defenderInterceptRadiusMul: isLegend ? 1.28 : 1.14,
      teammateAutoInterceptRadius: isLegend ? 1.55 : 1.35,
      teammatePressSpeedMul: isLegend ? 1.18 : 1.08,
    };
  }

  return {
    name,
    ovr,
    scale,
    tier,
    roleCategory,
    titleAr: isLegend ? 'قوة المايسترو الخارق' : 'قوة القائد المتكامل',
    descAr: 'أوفر عالٍ يمنح سرعة فائقة، حماية للكرة، تسديدات قاتلة، وقدرة ممتازة على قطع الكرات',
    roleEffectAr: 'تفوق شامل في التهديف واستخلاص الكرة',
    showOverheadNameplate: false,
    badgeColorHex: isLegend ? '#c084fc' : '#38bdf8',
    speedMul: isLegend ? 1.16 : 1.08,
    tackleVulnerabilityMul: isLegend ? 0.68 : 0.78,
    tackleGraceSec: isLegend ? 1.1 : 0.9,
    shotPowerMul: isLegend ? 1.25 : 1.15,
    shotSpreadMul: isLegend ? 0.36 : 0.54,
    gkSaveRadiusMul: isLegend ? 0.72 : 0.84,
    finesseCurveBonus: isLegend ? 5.2 : 3.2,
    defenderInterceptRadiusMul: isLegend ? 1.62 : 1.34,
    teammateAutoInterceptRadius: isLegend ? 1.95 : 1.5,
    teammatePressSpeedMul: isLegend ? 1.25 : 1.12,
  };
}

export function buildCareerOvrProfile(career: CareerState): MatchOvrProfile {
  const ovr = calculateOverallRating(career.skills);
  const attackerOvr = Math.min(
    99,
    Math.round(ovr + (career.skills.shooting - 5) * 1.2),
  );
  const defenderOvr = Math.min(
    99,
    Math.round(ovr + (career.skills.composure - 5) * 1.1),
  );

  const power = getPlayerSpecialPower({
    name: career.playerName,
    ovr,
    position: career.position,
    scale: 'career',
  });
  const attackerPower = getPlayerSpecialPower({
    name: career.playerName,
    ovr: attackerOvr,
    position: 'ST',
    scale: 'career',
  });
  const defenderPower = getPlayerSpecialPower({
    name: 'الزميل #27',
    ovr: defenderOvr,
    position: 'CB',
    scale: 'career',
  });
  const teammatePower = getPlayerSpecialPower({
    name: power.tier === 'low' ? career.playerName : 'الزميل #27',
    ovr: power.tier === 'low' ? ovr : defenderOvr,
    position: 'CB',
    scale: 'career',
  });

  return {
    scale: 'career',
    teamOvr: ovr,
    activeOvr: ovr,
    attackerOvr,
    defenderOvr,
    gkOvr: ovr,
    activePlayerName: career.playerName,
    activePositionLabel: career.position,
    teammateName: teammatePower.name,
    teammateOvr: teammatePower.ovr,
    teammatePositionLabel: 'DEF',
    power,
    attackerPower,
    defenderPower,
    teammatePower,
  };
}

export function buildManagerOvrProfile(
  manager: ManagerCareerState,
): MatchOvrProfile {
  const starters = manager.squad.filter((p) => p.isStarter);
  const activePool = starters.length > 0 ? starters : manager.squad;
  const teamOvr = calculateTeamOvr(manager);

  const attackers = activePool.filter((p) => p.role === 'FWD');
  const mids = activePool.filter((p) => p.role === 'MID');
  const defenders = activePool.filter((p) => p.role === 'DEF');
  const gks = activePool.filter((p) => p.role === 'GK');

  const avgOvr = (list: typeof activePool, fallback: number) =>
    list.length > 0
      ? Math.round(list.reduce((s, p) => s + p.ovr, 0) / list.length)
      : fallback;

  const leadAttacker =
    [...attackers, ...mids].sort((a, b) => b.ovr - a.ovr)[0] ?? activePool[0];
  const leadDefender =
    [...defenders].sort((a, b) => b.ovr - a.ovr)[0] ?? activePool[0];

  const attackerOvr = avgOvr(attackers.length > 0 ? attackers : mids, teamOvr);
  const defenderOvr = avgOvr(defenders, teamOvr);
  const gkOvr = avgOvr(gks, teamOvr);

  const activeName = leadAttacker?.nameAr ?? manager.clubName;
  const activePos = leadAttacker?.role ?? 'FWD';
  const defName = leadDefender?.nameAr ?? 'قلب الدفاع';

  const power = getPlayerSpecialPower({
    name: activeName,
    ovr: teamOvr,
    position: activePos,
    scale: 'career',
  });
  const attackerPower = getPlayerSpecialPower({
    name: leadAttacker?.nameAr ?? activeName,
    ovr: attackerOvr,
    position: 'ST',
    scale: 'career',
  });
  const defenderPower = getPlayerSpecialPower({
    name: defName,
    ovr: defenderOvr,
    position: 'CB',
    scale: 'career',
  });

  return {
    scale: 'career',
    teamOvr,
    activeOvr: teamOvr,
    attackerOvr,
    defenderOvr,
    gkOvr,
    activePlayerName: activeName,
    activePositionLabel: activePos,
    teammateName: defName,
    teammateOvr: defenderOvr,
    teammatePositionLabel: 'DEF',
    power,
    attackerPower,
    defenderPower,
    teammatePower: defenderPower,
  };
}

export function buildFutOvrProfile(
  futState: UltimateTeamState,
  kind: 'squad' | 'draft',
): MatchOvrProfile {
  const starters =
    kind === 'draft'
      ? FUT_433_SLOTS.map((slot) => ({
          slotId: slot.slotId,
          card: futState.draft.selectedBySlot[slot.slotId] ?? null,
        }))
      : calculateFutSquadMetrics(futState).starters;

  const filledCards = starters
    .map((s) => s.card)
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const teamOvr =
    filledCards.length > 0
      ? Math.round(
          filledCards.reduce((sum, c) => sum + c.ovr, 0) / filledCards.length,
        )
      : 100;

  const attackers = starters
    .filter((s) => s.slotId === 'ST' || s.slotId === 'RW')
    .map((s) => s.card)
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const defenders = starters
    .filter((s) => s.slotId === 'LB')
    .map((s) => s.card)
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const gkCard = starters.find((s) => s.slotId === 'GK')?.card ?? null;

  const leadAttacker =
    [...attackers].sort((a, b) => b.ovr - a.ovr)[0] ??
    [...filledCards].sort((a, b) => b.ovr - a.ovr)[0] ??
    null;

  const leadDefender =
    [...defenders].sort((a, b) => b.ovr - a.ovr)[0] ??
    [...filledCards].sort((a, b) => b.ovr - a.ovr)[0] ??
    null;

  const attackerOvr =
    attackers.length > 0
      ? Math.round(attackers.reduce((s, c) => s + c.ovr, 0) / attackers.length)
      : teamOvr;

  const defenderOvr =
    defenders.length > 0
      ? Math.round(defenders.reduce((s, c) => s + c.ovr, 0) / defenders.length)
      : teamOvr;

  const gkOvr = gkCard?.ovr ?? teamOvr;
  const activePlayerName = leadAttacker?.nameAr ?? 'فريق Ultimate Team';
  const activePos = leadAttacker?.position ?? 'ST';

  const power = getPlayerSpecialPower({
    name: activePlayerName,
    ovr: teamOvr,
    position: activePos,
    scale: 'fut',
  });
  const attackerPower = getPlayerSpecialPower({
    name: leadAttacker?.nameAr ?? activePlayerName,
    ovr: Math.max(attackerOvr, leadAttacker?.ovr ?? attackerOvr),
    position: leadAttacker?.position ?? 'ST',
    scale: 'fut',
  });
  const defenderPower = getPlayerSpecialPower({
    name: leadDefender?.nameAr ?? 'المدافع',
    ovr: leadDefender ? leadDefender.ovr : defenderOvr,
    position: leadDefender?.position ?? 'CB',
    scale: 'fut',
  });

  return {
    scale: 'fut',
    teamOvr,
    activeOvr: teamOvr,
    attackerOvr: attackerPower.ovr,
    defenderOvr: defenderPower.ovr,
    gkOvr,
    activePlayerName,
    activePositionLabel: activePos,
    teammateName: defenderPower.name,
    teammateOvr: defenderPower.ovr,
    teammatePositionLabel: leadDefender?.position ?? 'DEF',
    power,
    attackerPower,
    defenderPower,
    teammatePower: defenderPower,
  };
}
