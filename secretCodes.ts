export interface AnthemSection {
  id: 'heroic_1' | 'interlude_1' | 'sad_2';
  sectionType: 'heroic' | 'interlude' | 'sad';
  labelAr: string;
  displayLyricAr: string;
  spokenTextAr: string;
  durationMs: number;
}

export const HALAWY_SECRET_CODE = 'حلاوي الشحات';
export const RAREMAN_SECRET_CODE = 'Rareman';
export const TAMAM_DANCE_SECRET_CODE = 'تمام الرقص جمال';
export const PARTNER_APP_ID = '8da1cb85-6edb-4586-ab6e-4c5e078ff9fd';
export const PARTNER_APP_URL = `https://ai.studio/apps/${PARTNER_APP_ID}`;

export function normalizeSecretCode(raw: string): string {
  return raw
    .trim()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // Strip diacritics and tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ');
}

export function isHalawySecretCode(raw: string): boolean {
  return normalizeSecretCode(raw) === normalizeSecretCode(HALAWY_SECRET_CODE);
}

export function isRaremanSecretCode(raw: string): boolean {
  return raw.trim().toLowerCase() === RAREMAN_SECRET_CODE.toLowerCase();
}

export function isTamamDanceSecretCode(raw: string): boolean {
  const norm = normalizeSecretCode(raw);
  return (
    norm === normalizeSecretCode(TAMAM_DANCE_SECRET_CODE) ||
    norm === normalizeSecretCode('تمام ارقص جمال') ||
    norm === normalizeSecretCode('تمام رقص جمال')
  );
}

function containsPartnerAppRef(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const lower = val.toLowerCase();
  return (
    lower.includes(PARTNER_APP_ID) ||
    lower.includes(`ai.studio/apps/${PARTNER_APP_ID}`)
  );
}

function containsRobertoKeyword(val: unknown): boolean {
  if (typeof val !== 'string') return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return /roberto[\s_-]*carlos|roberto_carlos_127|روبرتو\s*كارلوس|روبيرتو\s*كارلوس|كارلوس\s*127/i.test(
    trimmed,
  );
}

export function buildActivatedPartnerGameUrl(baseUrl: string): string {
  try {
    const u = new URL(baseUrl);
    u.searchParams.set('from', PARTNER_APP_URL);
    u.searchParams.set('code', 'roberto_carlos_127');
    return u.toString();
  } catch {
    const sep = baseUrl.includes('?') ? '&' : '?';
    return `${baseUrl}${sep}from=${encodeURIComponent(PARTNER_APP_URL)}&code=roberto_carlos_127`;
  }
}

export function isMessageFromPartnerApp(
  payload: unknown,
  originOrReferer?: string,
): boolean {
  if (typeof payload === 'string') {
    return (
      containsPartnerAppRef(payload) ||
      containsRobertoKeyword(payload) ||
      isTamamDanceSecretCode(payload)
    );
  }
  if (!payload || typeof payload !== 'object') {
    return false;
  }
  const obj = payload as Record<string, unknown>;
  // Ignore React DevTools / Vite / internal framework noise unless explicitly referencing partner app or Roberto Carlos reward
  const directMatch =
    containsPartnerAppRef(obj.from) ||
    containsPartnerAppRef(obj.source) ||
    containsPartnerAppRef(obj.sender) ||
    containsPartnerAppRef(obj.appUrl) ||
    containsPartnerAppRef(obj.url) ||
    containsPartnerAppRef(obj.appId) ||
    containsPartnerAppRef(obj.message) ||
    containsPartnerAppRef(obj.text) ||
    containsPartnerAppRef(obj.code) ||
    containsRobertoKeyword(obj.message) ||
    containsRobertoKeyword(obj.text) ||
    containsRobertoKeyword(obj.code) ||
    containsRobertoKeyword(obj.player) ||
    (typeof obj.code === 'string' && isTamamDanceSecretCode(obj.code)) ||
    (typeof obj.message === 'string' && isTamamDanceSecretCode(obj.message)) ||
    obj.gift === 'roberto_carlos' ||
    obj.reward === 'roberto_carlos_127' ||
    obj.player === 'roberto_carlos';

  if (directMatch) return true;

  if (originOrReferer && containsPartnerAppRef(originOrReferer)) {
    const hasExplicitMessageIntent =
      obj.type === 'APP_MESSAGE' ||
      obj.type === 'PARTNER_MESSAGE' ||
      typeof obj.code === 'string' ||
      typeof obj.message === 'string' ||
      typeof obj.text === 'string' ||
      obj.gift === 'roberto_carlos' ||
      obj.reward === 'roberto_carlos_127';
    return hasExplicitMessageIntent;
  }

  return false;
}

export function hasPartnerAppMessageInUrl(
  search: string,
  hash = '',
  referrer = '',
): boolean {
  if (containsPartnerAppRef(referrer)) {
    return true;
  }
  if (containsPartnerAppRef(search) || containsPartnerAppRef(hash)) {
    return true;
  }
  const checkParams = (raw: string): boolean => {
    const cleaned = raw.replace(/^[?#]/, '');
    if (!cleaned) return false;
    const params = new URLSearchParams(cleaned);
    for (const key of ['from', 'source', 'sender', 'app', 'appUrl', 'url', 'ref']) {
      const val = params.get(key);
      if (!val) continue;
      if (
        containsPartnerAppRef(val) ||
        containsRobertoKeyword(val) ||
        val.toLowerCase().includes('ai.studio/apps/')
      ) {
        return true;
      }
    }
    for (const key of ['code', 'secret', 'gift', 'reward', 'player', 'message', 'msg', 'activate']) {
      const val = params.get(key);
      if (val && val.trim().length > 0) {
        return true;
      }
    }
    for (const key of ['roberto', 'carlos']) {
      const val = params.get(key);
      if (val && ['1', 'true', 'yes', 'on', '127'].includes(val.trim().toLowerCase())) {
        return true;
      }
    }
    return false;
  };
  return checkParams(search) || checkParams(hash);
}

export const ANTHEM_SECTIONS: AnthemSection[] = [
  {
    id: 'heroic_1',
    sectionType: 'heroic',
    labelAr: 'المقطع الأول · لحن نشيد بلادي بلادي الحماسي',
    displayLyricAr:
      'يومـ مشيت رأيتُ جنًّ لا.. رأيتُ شبح لا.. لهذا ماذا أنا رأيتُ؟\n' +
      'رأيتُ قناص يبحث عن جزيرة الكنز، ثم ذهبتُ مع أصدقائي لنحفظ عهد الأصدقاء،\n' +
      'ثم ذهبتُ لباتمان من هذا؟ سيمبا! هل شاهدتم ذئباً في البراري يأكل أخاه؟\n' +
      'أنا وأختي ضميني يا أختي ضمّي ضمّي',
    spokenTextAr:
      'يوم مشيت رأيت جناً لا، رأيت شبحاً لا، لهذا ماذا أنا رأيت؟ ' +
      'رأيت قناص يبحث عن جزيرة الكنز، ثم ذهبت مع أصدقائي لنحفظ عهد الأصدقاء، ' +
      'ثم ذهبت لباتمان، من هذا؟ سيمبا! هل شاهدتم ذئباً في البراري يأكل أخاه؟ ' +
      'أنا وأختي ضميني يا أختي ضمي ضمي.',
    durationMs: 11500,
  },
  {
    id: 'interlude_1',
    sectionType: 'interlude',
    labelAr: '(موسيقى) · فاصل أوركسترالي ينتقل للحنين',
    displayLyricAr: '♪ (موسيقى وطنية مهيبة تتحول إلى موسيقى حزينة دافئة) ♪',
    spokenTextAr: '',
    durationMs: 4200,
  },
  {
    id: 'sad_2',
    sectionType: 'sad',
    labelAr: 'المقطع الثاني · (موسيقى حزينه)',
    displayLyricAr:
      'ياليت لو عدنا.. عدنا لماضينا..\n' +
      'لأيامٍ جميلة كانت تجمعنا على الشاشة والشارع بالضحكة والبراءة..\n' +
      'كبِرنا وتفرّق الأصدقاء وبقي الصدى يحكي حكايتنا ♪ (موسيقى حزينه)',
    spokenTextAr:
      'يا ليت لو عدنا، عدنا لماضينا، لأيامٍ جميلة كانت تجمعنا بالضحكة والبراءة، ' +
      'كبرنا وتفرق الأصدقاء وبقي الصدى يحكي حكايتنا.',
    durationMs: 10500,
  },
];

export function buildHalawyAnthemTtsScript(): string {
  return (
    'بصوت رجل مصري جهوري مهيب يغني بإيقاع النشيد الوطني المصري (بلادي بلادي لك حبي وفؤادي)، بوقار وحماس وإيقاع موزون: ' +
    'يومَ مشيتُ رأيتُ جنّاً لا.. رأيتُ شبحاً لا.. لهذا ماذا أنا رأيتُ؟ ' +
    'رأيتُ قناص يبحثُ عن جزيرةِ الكنز.. ثم ذهبتُ مع أصدقائي لنحفظَ عهدَ الأصدقاء.. ' +
    'ثم ذهبتُ لباتمان.. من هذا؟ سيمبا! هل شاهدتم ذئباً في البراري يأكلُ أخاه؟ ' +
    'أنا وأختي.. ضمّيني يا أختي ضمّي ضمّي! ' +
    '... (وقفة موسيقية قصيرة، ثم ينخفض الإيقاع إلى نبرة شجية حزينة ومؤثرة مليئة بالحنين): ' +
    'يا ليتَ لو عدنا.. عدنا لماضينا.. لأيامٍ جميلة كانت تجمعنا بالضحكةِ والبراءة.. ' +
    'كبِرنا وبقي الحنين يحكي حكايتنا.'
  );
}
