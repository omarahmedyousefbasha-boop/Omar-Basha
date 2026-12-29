export type AiErrorCode =
  | 'RATE_LIMITED'
  | 'AUTH_INVALID'
  | 'MODEL_UNAVAILABLE'
  | 'UPSTREAM_ERROR';

export interface ResilienceAttemptConfig {
  model: 'gemini-4-hydrogen' | 'gemini-3.5-flash-lite';
  thinkingLevel: 'LOW' | 'MINIMAL';
  search: boolean;
}

export function extractApiErrorStatus(err: unknown): number {
  if (!err || typeof err !== 'object') {
    if (typeof err === 'string' && /429|RESOURCE_EXHAUSTED/i.test(err)) return 429;
    return 500;
  }

  const record = err as {
    status?: unknown;
    code?: unknown;
    message?: unknown;
    error?: { code?: unknown; status?: unknown; message?: unknown };
  };

  const msg = String(record.message ?? record.error?.message ?? '');
  if (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('"code":429') ||
    msg.includes(' 429 ') ||
    /exceeded your current quota/i.test(msg)
  ) {
    return 429;
  }
  if (msg.includes('PERMISSION_DENIED') || msg.includes('"code":403')) {
    return 403;
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('"code":400')) {
    return 400;
  }
  if (msg.includes('NOT_FOUND') || msg.includes('"code":404')) {
    return 404;
  }
  if (msg.includes('UNAVAILABLE') || msg.includes('"code":503')) {
    return 503;
  }

  const directCandidates = [record.status, record.code, record.error?.code];
  for (const val of directCandidates) {
    if (typeof val === 'number' && val >= 400 && val < 600) {
      return val;
    }
  }

  return 500;
}

export function isNonRetryableAuthError(err: unknown): boolean {
  const status = extractApiErrorStatus(err);
  if (status === 401 || status === 403) return true;
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null
        ? JSON.stringify(err)
        : String(err ?? '');
  return /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg);
}

export function isQuotaOrRateLimitError(err: unknown): boolean {
  const status = extractApiErrorStatus(err);
  if (status === 429 || status === 503) return true;
  const msg =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null
        ? JSON.stringify(err)
        : String(err ?? '');
  return /RESOURCE_EXHAUSTED|quota|rate[- ]?limit/i.test(msg);
}

export function extractRetryDelayMs(err: unknown, fallbackMs = 450): number {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null
        ? JSON.stringify(err)
        : '';
  const match = raw.match(/retryDelay["']?\s*:\s*["'](\d+(?:\.\d+)?)s["']/i);
  if (!match) return fallbackMs;
  const parsedMs = Math.round(Number(match[1]) * 1000);
  if (!Number.isFinite(parsedMs) || parsedMs <= 0) return fallbackMs;
  return Math.min(1800, Math.max(250, parsedMs));
}

export function extractRetryAfterSeconds(err: unknown, fallbackSec = 10): number {
  const raw =
    err instanceof Error
      ? err.message
      : typeof err === 'object' && err !== null
        ? JSON.stringify(err)
        : '';
  const delayMatch =
    raw.match(/retryDelay["']?\s*:\s*["'](\d+(?:\.\d+)?)s["']/i) ??
    raw.match(/retry in\s*(\d+(?:\.\d+)?)s/i);
  if (!delayMatch) return fallbackSec;
  const sec = Math.ceil(Number(delayMatch[1]));
  if (!Number.isFinite(sec) || sec <= 0) return fallbackSec;
  return Math.max(5, Math.min(35, sec));
}

export function buildResilienceAttempts(useSearch: boolean): ResilienceAttemptConfig[] {
  if (useSearch) {
    return [
      { model: 'gemini-4-hydrogen', thinkingLevel: 'LOW', search: true },
      { model: 'gemini-4-hydrogen', thinkingLevel: 'LOW', search: false },
      { model: 'gemini-3.5-flash-lite', thinkingLevel: 'MINIMAL', search: false },
    ];
  }
  return [
    { model: 'gemini-4-hydrogen', thinkingLevel: 'LOW', search: false },
    { model: 'gemini-3.5-flash-lite', thinkingLevel: 'MINIMAL', search: false },
  ];
}

export function needsLiveWebSearch(question: string): boolean {
  const normalized = question.trim().toLowerCase();
  if (!normalized) return false;

  // Pure tactical / coaching prompts don't need live Google Search grounding quota
  const tacticalOnlyHints = [
    'خطة',
    'تشكيل',
    'تكتيك',
    'أسلوب',
    'هجوم',
    'دفاع',
    'نصيحة',
    'فوز',
    'أكسب',
    'اكسب',
    'ماتش',
    'مباراة',
    'formation',
    'tactic',
    '4-3-3',
    '4-4-2',
    '4-2-3-1',
    '3-5-2',
  ];
  const playerSearchHints = [
    'مش موجود',
    'موجود',
    'ضيف',
    'أضف',
    'اضف',
    'ابحث',
    'دور',
    'بحث',
    'لاعب',
    'سوق',
    'الانتقالات',
    'حقيقي',
    'واقع',
    'who is',
    'add ',
    'search ',
  ];

  const mentionsPlayerSearch = playerSearchHints.some((kw) => normalized.includes(kw));
  if (mentionsPlayerSearch) return true;

  const mentionsTactics = tacticalOnlyHints.some((kw) => normalized.includes(kw));
  if (mentionsTactics) return false;

  // Short ambiguous queries (like just a player's name) should use search grounding
  return normalized.split(/\s+/).length <= 4;
}

export function buildGeminiErrorPayload(
  status: number,
  mode: 'search' | 'coach' | 'chat' | 'tts',
  retryAfterSec?: number,
): {
  status: number;
  errorCode: AiErrorCode;
  messageAr: string;
  retryAfterSec?: number;
} {
  if (status === 429) {
    const modeMsg =
      mode === 'search'
        ? 'انتهت حصة طلبات Gemini API المجانية مؤقتاً (429). بدأت اللعبة عدّاد إعادة المحاولة التلقائي، ويمكنك المتابعة مع السوق المحلي أو ترقية المفتاح من Settings > Secrets.'
        : mode === 'chat'
          ? 'انتهت حصة طلبات Gemini API المجانية مؤقتاً (429). بدأ عدّاد إعادة المحاولة التلقائي للرد على شات الأصدقاء.'
          : mode === 'tts'
            ? 'انتهت حصة طلبات Gemini TTS المجانية مؤقتاً (429). بدأ عدّاد إعادة المحاولة التلقائي لتوليد صوت النشيد.'
            : 'انتهت حصة طلبات Gemini API المجانية مؤقتاً (429). بدأت اللعبة عدّاد إعادة المحاولة التلقائي الآن، ويمكنك استخدام أزرار التكتيك والسوق المحلي مباشرة أو ترقية المفتاح من Settings > Secrets.';
    return {
      status: 429,
      errorCode: 'RATE_LIMITED',
      retryAfterSec: retryAfterSec ?? 10,
      messageAr: modeMsg,
    };
  }

  if (status === 403 || status === 400) {
    return {
      status,
      errorCode: 'AUTH_INVALID',
      messageAr:
        'تعذر التحقق من صلاحية مفتاح Gemini API. يرجى مراجعة المفتاح في Settings > Secrets.',
    };
  }

  if (status === 404) {
    return {
      status: 404,
      errorCode: 'MODEL_UNAVAILABLE',
      retryAfterSec: 8,
      messageAr: 'نموذج الـ AI المطلوب غير متاح حالياً، ستتم إعادة المحاولة تلقائياً.',
    };
  }

  const upstreamMsg =
    mode === 'search'
      ? 'حدث تعثر مؤقت في الاتصال بمحرك الـ AI للبحث عن اللاعب، وتتم المحاولة التلقائية الآن.'
      : mode === 'chat'
        ? 'تعذر وصول رسالة صديقك من محرك الـ AI الآن، ستتم إعادة المحاولة تلقائياً.'
        : mode === 'tts'
          ? 'تعذر توليد الصوت الغنائي من الخادم حالياً، ستتم إعادة المحاولة تلقائياً.'
          : 'تعذر التواصل مع محرك الـ AI الآن، وستتم إعادة المحاولة تلقائياً بعد لحظات.';

  return {
    status: status >= 400 && status < 600 ? status : 500,
    errorCode: 'UPSTREAM_ERROR',
    retryAfterSec: 8,
    messageAr: upstreamMsg,
  };
}
