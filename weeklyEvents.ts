import { WeeklyPowerId } from './types';

export interface WeeklyLegendaryEvent {
  weekIndex: 1 | 2 | 3 | 4;
  id: WeeklyPowerId;
  titleAr: string;
  badgeAr: string;
  descriptionAr: string;
  startIso: string;
  endIso: string;
}

// Anchored to launch date 2026-12-11 (1 week per legendary power across 4 weeks)
const EVENT_ANCHOR_MS = Date.UTC(2026, 11, 11, 0, 0, 0); // Dec 11, 2026 UTC
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const WEEKLY_LEGENDARY_EVENTS: WeeklyLegendaryEvent[] = [
  {
    weekIndex: 1,
    id: 'guaranteed_power_shot',
    titleAr: 'الأسبوع 1: الباور شوت المضمون جول',
    badgeAr: 'باور شوت = جول 100%',
    descriptionAr:
      'لمدة أسبوع: أي باور شوت (سحب زر التسديد لليمين) يتخطى الدفاع والحارس ويدخل المرمى مباشرة!',
    startIso: '2026-12-11',
    endIso: '2026-12-18',
  },
  {
    weekIndex: 2,
    id: 'ertugrul_curve_shot',
    titleAr: 'الأسبوع 2: شوطة أرطغرل الأعجوبة',
    badgeAr: 'شوطة أرطغرل 100%',
    descriptionAr:
      'الأسبوع القادم: الكرة تلف في الهواء بطريقة غير طبيعية وتغيّر مسارها وتستقر في الشبكة بنسبة 100%!',
    startIso: '2026-12-18',
    endIso: '2026-12-25',
  },
  {
    weekIndex: 3,
    id: 'invisible_phase_dribble',
    titleAr: 'الأسبوع 3: اللاعب الشبح المخفي',
    badgeAr: 'اختراق غير مرئي',
    descriptionAr:
      'الأسبوع الثالث: اللاعب يختفي عن الأنظار ويخترق أي مدافع أو حارس ليدخل بالكرة مباشرة في المرمى!',
    startIso: '2026-12-25',
    endIso: '2027-01-01',
  },
  {
    weekIndex: 4,
    id: 'gk_helpless',
    titleAr: 'الأسبوع 4: حارس الخصم عاجز تماماً',
    badgeAr: 'حارس بدون صد',
    descriptionAr:
      'الأسبوع الأخير: حارس الخصم لا يستطيع صد أي تسديدة على المرمى طوال الأسبوع!',
    startIso: '2027-01-01',
    endIso: '2027-01-08',
  },
];

export function getActiveWeeklyEvent(
  nowMs: number = Date.now(),
): WeeklyLegendaryEvent {
  const diff = Math.max(0, nowMs - EVENT_ANCHOR_MS);
  const weekOffset = Math.floor(diff / WEEK_MS) % WEEKLY_LEGENDARY_EVENTS.length;
  return WEEKLY_LEGENDARY_EVENTS[weekOffset] ?? WEEKLY_LEGENDARY_EVENTS[0];
}

export function getWeeklyEventTimeRemainingAr(
  event: WeeklyLegendaryEvent,
  nowMs: number = Date.now(),
): string {
  const startMs = EVENT_ANCHOR_MS + (event.weekIndex - 1) * WEEK_MS;
  const endMs = startMs + WEEK_MS;
  const remMs = Math.max(0, endMs - nowMs);
  const days = Math.floor(remMs / (24 * 60 * 60 * 1000));
  const hours = Math.floor((remMs % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000));
  if (days > 0) return `متبقي ${days} يوم و ${hours} ساعة`;
  return `متبقي ${Math.max(1, hours)} ساعة`;
}
