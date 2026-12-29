import { autoBuildBestSquad, FUT_433_SLOTS, UltimateTeamState } from './ultimateTeam';

export const PROBLEM_REPORTS_STORAGE_KEY = 'fc_problem_reports_v1';

export type RepairActionId =
  | 'reset_controls'
  | 'reset_positions'
  | 'recalibrate_camera'
  | 'finish_walkout'
  | 'repair_ultimate_team'
  | 'clear_stuck_storage'
  | 'enable_2d_fallback';

export interface RepairContext {
  inMatch: boolean;
  inOpenWorld: boolean;
  isFutMatch: boolean;
  isUltimateTeamView: boolean;
  webglUnavailable: boolean;
}

export interface RepairPlan {
  category:
    | 'analog_controls'
    | 'camera'
    | 'player_or_ball'
    | 'walkout_or_ui'
    | 'ultimate_team'
    | 'graphics_performance'
    | 'general';
  diagnosisAr: string;
  actions: RepairActionId[];
  appliedStepsAr: string[];
}

export interface SavedProblemReport {
  id: string;
  createdAt: number;
  message: string;
  category: RepairPlan['category'];
  appliedStepsAr: string[];
}

export interface AnalogVector {
  analogX: number;
  analogY: number;
  knobX: number;
  knobY: number;
}

/**
 * Normalizes virtual analog drag deltas with a deadzone and strict clamping
 * so tiny touch wobble never drifts the player in one direction.
 */
export function clampAnalogVector(
  rawDx: number,
  rawDy: number,
  maxRadius: number,
  deadzoneRatio = 0.08,
): AnalogVector {
  const safeMax = Math.max(12, Number.isFinite(maxRadius) ? maxRadius : 32);
  const dx = Number.isFinite(rawDx) ? rawDx : 0;
  const dy = Number.isFinite(rawDy) ? rawDy : 0;
  const dist = Math.hypot(dx, dy);

  if (dist <= safeMax * deadzoneRatio || dist < 0.0001) {
    return { analogX: 0, analogY: 0, knobX: 0, knobY: 0 };
  }

  let clampedX = dx;
  let clampedY = dy;
  if (dist > safeMax) {
    clampedX = (dx / dist) * safeMax;
    clampedY = (dy / dist) * safeMax;
  }

  const normalizedDist = Math.min(1, dist / safeMax);
  const rescaledMag =
    (normalizedDist - deadzoneRatio) / Math.max(0.05, 1 - deadzoneRatio);
  const scale = rescaledMag / normalizedDist;

  const analogX = Math.max(
    -1,
    Math.min(1, Number(((clampedX / safeMax) * scale).toFixed(3))),
  );
  const analogY = Math.max(
    -1,
    Math.min(1, Number(((-clampedY / safeMax) * scale).toFixed(3))),
  );

  return {
    analogX: Object.is(analogX, -0) ? 0 : analogX,
    analogY: Object.is(analogY, -0) ? 0 : analogY,
    knobX: Number(clampedX.toFixed(2)),
    knobY: Number(clampedY.toFixed(2)),
  };
}

function includesAny(haystack: string, needles: string[]): boolean {
  return needles.some((n) => haystack.includes(n));
}

export function diagnoseAndPlanRepair(
  rawProblemText: string,
  context: RepairContext,
): RepairPlan {
  const text = rawProblemText.trim().toLowerCase();

  const mentionsControls = includesAny(text, [
    'انالوج',
    'أنالوج',
    'اتجاه',
    'لوحده',
    'بيمشي',
    'بيروح',
    'تحكم',
    'زرار',
    'ازرار',
    'أزرار',
    'لمس',
    'معلق',
    'واقف',
    'مش بيتحرك',
    'لا يتحرك',
    'تعلق',
    'analog',
    'stick',
    'drift',
    'stuck',
    'move',
    'control',
  ]);

  const mentionsCamera = includesAny(text, [
    'كاميرا',
    'منظور',
    'شاشه بتلف',
    'تصوير',
    'زاويه',
    'زاوية',
    'camera',
    'view',
  ]);

  const mentionsBallOrPlayer = includesAny(text, [
    'كوره',
    'كرة',
    'الكره',
    'الكرة',
    'اللاعب',
    'بره الملعب',
    'حارس',
    'تداخل',
    'اختفت',
    'ball',
    'player',
    'goal',
  ]);

  const mentionsWalkoutOrUi = includesAny(text, [
    'ووك',
    'walkout',
    'دخول',
    'مشهد',
    'باك',
    'باكدج',
    'باكة',
    'نافذة',
    'شاشه واقفه',
    'قائمة',
  ]);

  const mentionsFut = includesAny(text, [
    'التيميت',
    'ألتميت',
    'ألتمت',
    'التيمت',
    'تشكيل',
    'تشكيلة',
    'لاعبين',
    'كارت',
    'بطاقة',
    'باكات',
    'ultimate',
    'fut',
    'squad',
    'pack',
  ]);

  const mentionsGraphicsOrCrash = includesAny(text, [
    'سوداء',
    'سوده',
    'تهنيج',
    'لاج',
    'بطي',
    'بطء',
    'تقطيع',
    'بيفصل',
    'بيخرج',
    'error',
    'crash',
    'lag',
    'black',
    'webgl',
  ]);

  const actions = new Set<RepairActionId>(['reset_controls']);
  const appliedStepsAr: string[] = [
    'تصفير الأنالوج وإلغاء أي لمس أو أزرار عالقة في جميع الاتجاهات فوراً',
  ];

  let category: RepairPlan['category'] = 'general';
  let diagnosisAr =
    'تم فحص حالة التحكم واللعب وتطبيق إصلاح شامل لإعادة الاستجابة الفورية.';

  if (mentionsControls) {
    category = 'analog_controls';
    diagnosisAr =
      'تم رصد تعليق في مؤشر الأنالوج أو ثبات اتجاه الحركة، وتم فكه وإعادة تصفيره بالكامل.';
    actions.add('finish_walkout');
    if (context.inMatch || context.inOpenWorld) {
      actions.add('recalibrate_camera');
      appliedStepsAr.push('تحرير قفل اللمس وإعادة معايرة حركة الكاميرا مع الأنالوج');
    }
  } else if (mentionsCamera) {
    category = 'camera';
    diagnosisAr = 'تم رصد انحراف أو ثبات في زاوية الكاميرا وتمت إعادة ضبطها.';
    actions.add('recalibrate_camera');
    appliedStepsAr.push('إعادة ضبط زاوية الكاميرا ومستوى الرؤية داخل الملعب');
  } else if (mentionsBallOrPlayer) {
    category = 'player_or_ball';
    diagnosisAr = 'تم رصد مشكلة في تمركز اللاعب أو الكرة داخل أرضية الملعب.';
    actions.add('reset_positions');
    actions.add('finish_walkout');
    appliedStepsAr.push('إعادة اللاعب والكرة لمركز آمن داخل حدود الملعب');
  } else if (mentionsWalkoutOrUi) {
    category = 'walkout_or_ui';
    diagnosisAr = 'تم تحرير أي مشهد دخول أو واجهة تحجب التحكم.';
    actions.add('finish_walkout');
    appliedStepsAr.push('إنهاء أي مشهد دخول عالق وإعادة تفعيل أزرار اللعب');
  } else if (mentionsFut || context.isUltimateTeamView || context.isFutMatch) {
    category = 'ultimate_team';
    diagnosisAr = 'تم فحص نظام Ultimate Team والتشكيلة والتحكم في المباراة.';
    actions.add('repair_ultimate_team');
    actions.add('recalibrate_camera');
    appliedStepsAr.push('فحص وإصلاح خانات التشكيلة 5 ضد 5 وبيانات Ultimate Team');
  }

  if (mentionsGraphicsOrCrash || context.webglUnavailable) {
    category = 'graphics_performance';
    diagnosisAr =
      'تم اكتشاف بطء أو تعارض في الرسوميات وتم تفعيل التوافق السريع وتنظيف الذاكرة المؤقتة.';
    actions.add('clear_stuck_storage');
    if (context.webglUnavailable || includesAny(text, ['سوداء', 'سوده', 'webgl', 'crash', 'بيفصل'])) {
      actions.add('enable_2d_fallback');
      appliedStepsAr.push('تجهيز التحويل التلقائي لوضع الملعب السريع 2D بدون أي تقطيع');
    } else {
      appliedStepsAr.push('تنظيف البيانات العالقة وتخفيف الضغط على المتصفح');
    }
  }

  if (context.inMatch && !actions.has('reset_positions') && (mentionsControls || category === 'general')) {
    actions.add('reset_positions');
    appliedStepsAr.push('تأكيد تمركز اللاعب والكرة داخل حدود الملعب');
  }

  if ((context.isFutMatch || context.isUltimateTeamView) && !actions.has('repair_ultimate_team')) {
    actions.add('repair_ultimate_team');
    appliedStepsAr.push('تأكيد سلامة تشكيلة Ultimate Team وإعدادات كاميرا 1');
  }

  return {
    category,
    diagnosisAr,
    actions: Array.from(actions),
    appliedStepsAr,
  };
}

export function repairUltimateTeamState(state: UltimateTeamState): UltimateTeamState {
  const validIds = new Set(state.inventory.map((c) => c.instanceId));
  let hasInvalidSlot = false;

  for (const slot of FUT_433_SLOTS) {
    const id = state.activeSquad[slot.slotId];
    if (!id || !validIds.has(id)) {
      hasInvalidSlot = true;
      break;
    }
  }

  const sanitized: UltimateTeamState = {
    ...state,
    coins: Number.isFinite(state.coins) ? Math.max(0, Math.floor(state.coins)) : 0,
    points: Number.isFinite(state.points) ? Math.max(0, Math.floor(state.points)) : 0,
    packInventory: Number.isFinite(state.packInventory)
      ? Math.max(0, Math.floor(state.packInventory))
      : 0,
    matchesInCycle: Number.isFinite(state.matchesInCycle)
      ? Math.min(2, Math.max(0, Math.floor(state.matchesInCycle)))
      : 0,
    pityCounter: Number.isFinite(state.pityCounter)
      ? Math.min(9, Math.max(0, Math.floor(state.pityCounter)))
      : 0,
    redeemedCodes: Array.isArray(state.redeemedCodes) ? state.redeemedCodes : [],
  };

  return hasInvalidSlot ? autoBuildBestSquad(sanitized) : sanitized;
}

export function loadProblemReports(): SavedProblemReport[] {
  try {
    const raw = window.localStorage.getItem(PROBLEM_REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProblemReport(
  message: string,
  plan: RepairPlan,
): SavedProblemReport[] {
  const entry: SavedProblemReport = {
    id: `rep_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
    createdAt: Date.now(),
    message: message.trim(),
    category: plan.category,
    appliedStepsAr: plan.appliedStepsAr,
  };
  const next = [entry, ...loadProblemReports()].slice(0, 15);
  try {
    window.localStorage.setItem(PROBLEM_REPORTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
  return next;
}
