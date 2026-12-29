import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import {
  buildGeminiErrorPayload,
  buildResilienceAttempts,
  extractApiErrorStatus,
  extractRetryAfterSeconds,
  extractRetryDelayMs,
  isNonRetryableAuthError,
  isQuotaOrRateLimitError,
  needsLiveWebSearch,
} from './src/game/aiCoachUtils';
import {
  ANTHEM_SECTIONS,
  isHalawySecretCode,
  isMessageFromPartnerApp,
  PARTNER_APP_ID,
  PARTNER_APP_URL,
} from './src/game/secretCodes';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

const rawApiKey = process.env.GEMINI_API_KEY?.trim();
const sharedAi: GoogleGenAI | null = rawApiKey
  ? new GoogleGenAI({
      apiKey: rawApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

// speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
export const ttsAi: GoogleGenAI | null = rawApiKey
  ? new GoogleGenAI({
      apiKey: rawApiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    })
  : null;

function createGeminiClient(): GoogleGenAI | null {
  if (sharedAi) return sharedAi;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const AI_CACHE_TTL_MS = 10 * 60 * 1000;
const searchCache = new Map<string, CacheEntry<Record<string, unknown> | null>>();
const coachCache = new Map<
  string,
  CacheEntry<{
    replyAr: string;
    action: string;
    formation?: unknown;
    mentality?: unknown;
    playerTemplate?: Record<string, unknown>;
  }>
>();
const friendChatCache = new Map<
  string,
  CacheEntry<{ replyAr: string; suggestBooking: boolean }>
>();
let anthemAudioCache: CacheEntry<{ audioBase64: string; mimeType: string }> | null = null;
let inflightAnthemPromise: Promise<{ audioBase64: string; mimeType: string }> | null = null;
let introAudioCache: CacheEntry<{ audioBase64: string; mimeType: string }> | null = null;
let inflightIntroPromise: Promise<{ audioBase64: string; mimeType: string }> | null = null;
const pendingPartnerMessages: {
  id: string;
  source: string;
  message: string;
  code: string;
  receivedAt: number;
  acked: boolean;
}[] = [];

function readCache<T>(map: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const hit = map.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.expiresAt) {
    map.delete(key);
    return undefined;
  }
  return hit.value;
}

function writeCache<T>(map: Map<string, CacheEntry<T>>, key: string, value: T): void {
  if (map.size >= 80) {
    const oldest = map.keys().next().value;
    if (oldest !== undefined) map.delete(oldest);
  }
  map.set(key, { value, expiresAt: Date.now() + AI_CACHE_TTL_MS });
}

const inflightGenerations = new Map<string, Promise<string>>();

async function generateWithResilience(
  ai: GoogleGenAI,
  prompt: string,
  useSearch: boolean,
  dedupeKey?: string,
): Promise<string> {
  if (dedupeKey) {
    const existing = inflightGenerations.get(dedupeKey);
    if (existing) return existing;
  }

  const run = async (): Promise<string> => {
    const attempts = buildResilienceAttempts(useSearch);
    let lastError: unknown;

    for (let i = 0; i < attempts.length; i++) {
      const attempt = attempts[i];
      const level =
        attempt.thinkingLevel === 'MINIMAL'
          ? ThinkingLevel.MINIMAL
          : ThinkingLevel.LOW;
      try {
        const response = await ai.models.generateContent({
          model: attempt.model,
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: level },
            ...(attempt.search ? { tools: [{ googleSearch: {} }] } : {}),
          },
        });
        return response.text ?? '';
      } catch (err) {
        lastError = err;
        const canRetry = !isNonRetryableAuthError(err) && i < attempts.length - 1;
        if (!canRetry) {
          throw err;
        }
        const nextAttempt = attempts[i + 1];
        // Dropping search grounding or switching models recovers fast without long waits
        const delayMs =
          attempt.search && !nextAttempt.search
            ? 150
            : isQuotaOrRateLimitError(err)
              ? Math.min(800, extractRetryDelayMs(err, 350))
              : 200;
        await sleep(delayMs);
      }
    }

    throw lastError;
  };

  const promise = run();
  if (dedupeKey) {
    inflightGenerations.set(dedupeKey, promise);
    promise.finally(() => {
      if (inflightGenerations.get(dedupeKey) === promise) {
        inflightGenerations.delete(dedupeKey);
      }
    });
  }
  return promise;
}

function extractJsonObject(text: string): Record<string, unknown> | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function computeRandomPriceUsd(): number {
  const millions = 1 + Math.floor(Math.random() * 100);
  return millions * 1_000_000;
}

function buildPlayerFromParsed(
  parsed: Record<string, unknown>,
  fallbackName: string,
  idPrefix: string,
) {
  const roleRaw = String(parsed.role || 'MID').toUpperCase();
  const role =
    roleRaw === 'GK' || roleRaw === 'DEF' || roleRaw === 'MID' || roleRaw === 'FWD'
      ? roleRaw
      : 'MID';
  const ovr = clampInt(parsed.ovr, 60, 95, 78);
  return {
    id: `${idPrefix}-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`,
    nameAr: String(parsed.nameAr || fallbackName).slice(0, 48),
    nameEn: String(parsed.nameEn || fallbackName).slice(0, 48),
    role,
    age: clampInt(parsed.age, 16, 44, 24),
    ovr,
    priceUsd: computeRandomPriceUsd(), // $1M - $100M per game rule!
    nationalityAr: String(parsed.nationalityAr || 'دولي').slice(0, 30),
    clubAr: String(parsed.clubAr || 'نادي عالمي').slice(0, 40),
    isStarter: false,
    stats: {
      pace: clampInt(parsed.pace, 45, 97, ovr),
      shooting: clampInt(parsed.shooting, 35, 97, role === 'FWD' ? ovr : ovr - 6),
      passing: clampInt(parsed.passing, 45, 97, role === 'MID' ? ovr : ovr - 4),
      dribbling: clampInt(parsed.dribbling, 45, 97, ovr),
      defending: clampInt(parsed.defending, 25, 96, role === 'DEF' ? ovr : 48),
      physical: clampInt(parsed.physical, 45, 96, ovr - 3),
    },
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (err instanceof SyntaxError && 'body' in err) {
        res.status(400).json({
          errorCode: 'BAD_JSON',
          messageAr: 'صيغة البيانات المرسلة غير صالحة.',
        });
        return;
      }
      next(err);
    },
  );

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()) });
  });

  // Search for a REAL footballer using Gemini + Google Search grounding
  app.post('/api/ai/search-player', async (req, res) => {
    const queryRaw = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    if (!queryRaw || queryRaw.length < 2 || queryRaw.length > 80) {
      res.status(400).json({
        exists: false,
        messageAr: 'من فضلك اكتب اسم لاعب صحيح للبحث عنه.',
      });
      return;
    }

    const cacheKey = queryRaw.toLowerCase();
    const cached = readCache(searchCache, cacheKey);
    if (cached !== undefined) {
      if (!cached) {
        res.json({
          exists: false,
          messageAr: 'لم يتم العثور على اللاعب ده',
        });
        return;
      }
      const player = buildPlayerFromParsed(cached, queryRaw, 'ai');
      res.json({
        exists: true,
        player,
        messageAr: `تم التحقق من وجود ${player.nameAr} (${player.clubAr}) وإضافته لسوق الانتقالات!`,
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        exists: false,
        errorCode: 'AUTH_INVALID',
        messageAr: 'مفتاح الـ AI غير مفعّل في الخادم حالياً (GEMINI_API_KEY).',
      });
      return;
    }

    try {
      const prompt = `
تحقق باستخدام بحث جوجل هل يوجد في الحقيقة لاعب كرة قدم محترف (حالي أو معتزل مشهور) بهذا الاسم أو ما يطابقه: "${queryRaw}".
قواعد صارمة:
1. إذا كان الاسم لشخصية خيالية، أو اسم عشوائي لا يطابق لاعب كرة قدم حقيقي معروف، أو لم يتم العثور على لاعب كرة قدم حقيقي بهذا الاسم، ارجع "exists": false.
2. إذا كان لاعباً حقيقياً بالفعل، ارجع بياناته الحقيقية بدقة في JSON فقط بدون أي نص خارج JSON.
3. التقييم ovr بين 62 و 94، والمركز role أحد القيم فقط: "GK" | "DEF" | "MID" | "FWD".

أعد JSON بهذا الشكل الدقيق فقط:
{
  "exists": true/false,
  "nameAr": "الاسم بالعربية",
  "nameEn": "Real Name in English",
  "role": "FWD",
  "ovr": 85,
  "age": 26,
  "nationalityAr": "الجنسية بالعربية",
  "clubAr": "النادي الحالي أو الأشهر بالعربية",
  "pace": 84,
  "shooting": 86,
  "passing": 80,
  "dribbling": 87,
  "defending": 42,
  "physical": 76,
  "reasonAr": "جملة قصيرة بالعربية توضح حقيقة اللاعب"
}`;

      const text = await generateWithResilience(ai, prompt, true, `search:${cacheKey}`);
      const parsed = extractJsonObject(text);
      if (!parsed || parsed.exists !== true) {
        writeCache(searchCache, cacheKey, null);
        res.json({
          exists: false,
          messageAr: 'لم يتم العثور على اللاعب ده',
        });
        return;
      }

      writeCache(searchCache, cacheKey, parsed);
      const player = buildPlayerFromParsed(parsed, queryRaw, 'ai');

      res.json({
        exists: true,
        player,
        messageAr: `تم التحقق من وجود ${player.nameAr} (${player.clubAr}) وإضافته لسوق الانتقالات!`,
      });
    } catch (err: unknown) {
      const status = extractApiErrorStatus(err);
      const retryAfterSec = extractRetryAfterSeconds(err, 10);
      const payload = buildGeminiErrorPayload(status, 'search', retryAfterSec);
      if (status >= 500) {
        console.error('AI player search error:', err);
      } else {
        console.warn(`AI player search unavailable (${status}): ${payload.errorCode}`);
      }
      res.status(payload.status).json({
        exists: false,
        errorCode: payload.errorCode,
        retryAfterSec: payload.retryAfterSec,
        messageAr: payload.messageAr,
      });
    }
  });

  // "عايز أستنجد بالـ AI" — AI Director & Coach Assistant inside the game
  app.post('/api/ai/help-coach', async (req, res) => {
    const question =
      typeof req.body?.question === 'string' ? req.body.question.trim() : '';
    const context = req.body?.context ?? {};

    if (!question || question.length < 2 || question.length > 500) {
      res.status(400).json({
        replyAr: 'اكتب سؤالك أو اسم اللاعب الذي تبحث عنه للمدرب الذكي.',
        action: 'none',
      });
      return;
    }

    const coachCacheKey = JSON.stringify({
      q: question.toLowerCase(),
      f: context.formation ?? '',
      m: context.mentality ?? '',
      d: context.difficulty ?? '',
    });
    const cachedCoach = readCache(coachCache, coachCacheKey);
    if (cachedCoach) {
      res.json({
        replyAr: cachedCoach.replyAr,
        action: cachedCoach.action,
        formation: cachedCoach.formation,
        mentality: cachedCoach.mentality,
        player: cachedCoach.playerTemplate
          ? buildPlayerFromParsed(cachedCoach.playerTemplate, 'لاعب عالمي', 'ai-help')
          : undefined,
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        errorCode: 'AUTH_INVALID',
        replyAr: 'خدمة الـ AI غير متصلة حالياً، تأكد من ضبط مفتاح الخادم.',
        action: 'none',
      });
      return;
    }

    try {
      const prompt = `
أنت المحرك الذكي (AI Game Director) داخل لعبة كرة القدم ومهنة المدير الفني لنادي "Zlatean MN".
سؤال المستخدم: "${question}"
حالة النادي الحالية: ${JSON.stringify({
        budgetUsd: context.budgetUsd,
        formation: context.formation,
        mentality: context.mentality,
        difficulty: context.difficulty,
        teamOvr: context.teamOvr,
        squadNames: Array.isArray(context.squadNames) ? context.squadNames.slice(0, 18) : [],
      })}

مهمتك:
1. إذا كان المستخدم يسأل عن لاعب معين (مثلاً: "ليه اللاعب فلان مش موجود؟" أو "ضيف فلان" أو يذكر اسم لاعب):
   ابحث هل هذا اللاعب حقيقي في كرة القدم؟
   - إذا كان حقيقياً: ارجع "action": "add_player" ومعه بيانات اللاعب الحقيقية في "player" واشرح له بالعربية المصرية المشوقة أنك لقيته وأضفته للسوق!
   - إذا لم يكن موجوداً في الحقيقة: ارجع "action": "none" وقل له بوضوح: "لم يتم العثور على اللاعب ده في الواقع، تأكد من اسمه الصحيح".
2. إذا كان يطلب نصيحة تكتيكية أو تغيير خطة أو أسلوب اللعب أو مساعدة في الفوز:
   يمكنك إرجاع "action": "set_tactics" مع "formation" ("4-3-3" | "4-4-2" | "4-2-3-1" | "3-5-2") و/أو "mentality" ("attacking" | "balanced" | "defensive") لتنفيذ قرارك داخل اللعبة فعلياً!
3. أجب دائماً في JSON صالح فقط بهذا الشكل:
{
  "replyAr": "رد واضح ومفيد بالعربية",
  "action": "none" | "add_player" | "set_tactics",
  "formation": "4-3-3",
  "mentality": "attacking",
  "player": {
    "nameAr": "...",
    "nameEn": "...",
    "role": "FWD",
    "ovr": 84,
    "age": 25,
    "nationalityAr": "...",
    "clubAr": "..."
  }
}`;

      const useSearch = needsLiveWebSearch(question);
      const rawText = await generateWithResilience(
        ai,
        prompt,
        useSearch,
        `coach:${coachCacheKey}`,
      );
      const parsed = extractJsonObject(rawText);
      if (!parsed) {
        const replyAr = (rawText || 'تم تحليل طلبك من محرك الـ AI.').slice(0, 400);
        writeCache(coachCache, coachCacheKey, { replyAr, action: 'none' });
        res.json({
          replyAr,
          action: 'none',
        });
        return;
      }

      const action =
        parsed.action === 'add_player' || parsed.action === 'set_tactics'
          ? parsed.action
          : 'none';

      let playerPayload = undefined;
      let playerTemplate: Record<string, unknown> | undefined = undefined;
      if (action === 'add_player' && parsed.player && typeof parsed.player === 'object') {
        playerTemplate = parsed.player as Record<string, unknown>;
        playerPayload = buildPlayerFromParsed(playerTemplate, 'لاعب عالمي', 'ai-help');
      }

      const replyAr = String(parsed.replyAr || 'تم تنفيذ توجيهات الـ AI.');
      writeCache(coachCache, coachCacheKey, {
        replyAr,
        action,
        formation: parsed.formation,
        mentality: parsed.mentality,
        playerTemplate,
      });

      res.json({
        replyAr,
        action,
        formation: parsed.formation,
        mentality: parsed.mentality,
        player: playerPayload,
      });
    } catch (err: unknown) {
      const status = extractApiErrorStatus(err);
      const retryAfterSec = extractRetryAfterSeconds(err, 10);
      const payload = buildGeminiErrorPayload(status, 'coach', retryAfterSec);
      if (status >= 500) {
        console.error('AI help coach error:', err);
      } else {
        console.warn(`AI help coach unavailable (${status}): ${payload.errorCode}`);
      }
      res.status(payload.status).json({
        errorCode: payload.errorCode,
        retryAfterSec: payload.retryAfterSec,
        replyAr: payload.messageAr,
        action: 'none',
      });
    }
  });

  // Multi-turn AI Friend Chat inside the Open World ("قابل صحابك واتكلم معاهم بالذكاء الاصطناعي")
  app.post('/api/ai/friend-chat', async (req, res) => {
    const npcName =
      typeof req.body?.npcName === 'string' ? req.body.npcName.trim().slice(0, 60) : 'صديقك';
    const npcRole =
      typeof req.body?.npcRole === 'string' ? req.body.npcRole.trim().slice(0, 60) : 'صديق في العالم المفتوح';
    const districtName =
      typeof req.body?.districtName === 'string' ? req.body.districtName.trim().slice(0, 60) : 'ساحة FC 27';
    const message =
      typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 320) : '';
    const history = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    const context = req.body?.context ?? {};

    if (!message || message.length < 1) {
      res.status(400).json({
        replyAr: 'اكتب رسالتك لصديقك الأول!',
        suggestBooking: false,
      });
      return;
    }

    const historySummary = history
      .map((item: { sender?: string; text?: string }) =>
        `${item?.sender === 'user' || item?.sender === 'player' ? 'اللاعب' : npcName}: ${String(item?.text ?? '').slice(0, 140)}`,
      )
      .join('\n');

    const chatCacheKey = JSON.stringify({
      n: npcName,
      m: message.toLowerCase(),
      h: history.length,
      d: districtName,
    });
    const cachedChat = readCache(friendChatCache, chatCacheKey);
    if (cachedChat) {
      res.json(cachedChat);
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        errorCode: 'AUTH_INVALID',
        replyAr: 'خدمة الذكاء الاصطناعي للشات غير مفعّلة في الخادم حالياً (GEMINI_API_KEY).',
        suggestBooking: false,
      });
      return;
    }

    try {
      const prompt = `
أنت تجسّد شخصية "${npcName}" (${npcRole}) داخل العالم المفتوح في لعبة كرة القدم FC 27 في منطقة "${districtName}".
تتحدث مع صديقك اللاعب "${String(context.playerName || 'البطل')}" (نادي: ${String(context.clubName || 'نادي الشارع')}).
${context.lastMatchSummary ? `آخر ماتش لعبه اللاعب: ${String(context.lastMatchSummary)}` : 'اللاعب لسه في بداية مشواره في العالم المفتوح.'}

سجل المحادثة السابقة:
${historySummary || '(بداية المحادثة)'}

رسالة اللاعب الآن: "${message}"

قواعد الرد:
1. رد بالعامية المصرية الدافئة الطبيعية كأنك صاحبه الحقيقي في الملعب أو القهوة (لو قالك "عامل إيه؟" رد بـ "الحمد لله تمام يا صاحبي..." واسأله عن أخباره أو التمرين أو الحجز!).
2. اجعل الرد قصير وحيوي (جملتين أو ثلاث جمل بالكتير) ومرتبط بحالة الماتش أو المنطقة أو الجيم.
3. لو المحادثة فيها كلام عن لعب كورة أو تحدي أو حجز ملعب، خلي "suggestBooking": true عشان يظهر له زرار حجز كورة سريع معاك!
4. أعد JSON صالح فقط بهذا الشكل بدون أي نص إضافي:
{
  "replyAr": "نص الرد بالمصري",
  "suggestBooking": true/false
}`;

      const rawText = await generateWithResilience(ai, prompt, false, `chat:${chatCacheKey}`);
      const parsed = extractJsonObject(rawText);
      const replyAr = String(
        parsed?.replyAr || rawText || 'الحمد لله تمام يا صاحبي! يلا بينا نلعب أو نحجز ماتش كورة!',
      )
        .trim()
        .slice(0, 320);
      const suggestBooking = Boolean(
        parsed?.suggestBooking ?? /حجز|ملعب|نلعب|ماتش|تحدي|كورة/.test(`${message} ${replyAr}`),
      );
      const result = { replyAr, suggestBooking };
      writeCache(friendChatCache, chatCacheKey, result);
      res.json(result);
    } catch (err: unknown) {
      const status = extractApiErrorStatus(err);
      const retryAfterSec = extractRetryAfterSeconds(err, 10);
      const payload = buildGeminiErrorPayload(status, 'chat', retryAfterSec);
      if (status >= 500) {
        console.error('AI friend chat error:', err);
      } else {
        console.warn(`AI friend chat unavailable (${status}): ${payload.errorCode}`);
      }
      res.status(payload.status).json({
        errorCode: payload.errorCode,
        retryAfterSec: payload.retryAfterSec,
        replyAr: payload.messageAr,
        suggestBooking: false,
      });
    }
  });

  // Secret Code "حلاوي الشحات" — Deep Male Egyptian National Anthem Cadence Vocal TTS
  app.post('/api/ai/anthem-voice', async (req, res) => {
    const code = typeof req.body?.code === 'string' ? req.body.code : '';
    if (!isHalawySecretCode(code)) {
      res.status(400).json({
        messageAr: 'الكود غير صحيح. اكتب الكود السري الصحيح.',
      });
      return;
    }

    if (anthemAudioCache && Date.now() < anthemAudioCache.expiresAt) {
      res.json(anthemAudioCache.value);
      return;
    }

    const activeTts =
      ttsAi ??
      (process.env.GEMINI_API_KEY?.trim()
        ? new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY.trim(),
            apiVersion: 'v1beta',
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              },
            },
          })
        : null);

    if (!activeTts) {
      res.status(503).json({
        errorCode: 'AUTH_INVALID',
        messageAr: 'مفتاح الـ AI غير مفعّل في الخادم لتوليد صوت النشيد (GEMINI_API_KEY).',
      });
      return;
    }

    try {
      if (!inflightAnthemPromise) {
        inflightAnthemPromise = (async () => {
          const response = await activeTts.models.generateContent({
            model: 'gemini-3.8-flash-lite-tts',
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text: ANTHEM_SECTIONS[0].spokenTextAr,
                    speechMetadata: {
                      style:
                        'Deep, resonant, authoritative Egyptian male baritone singing with the grand solemn rhythm and cadence of the Egyptian national anthem Bilady Bilady.',
                    },
                  },
                  {
                    text: ANTHEM_SECTIONS[2].spokenTextAr,
                    speechMetadata: {
                      style:
                        'Slow, deeply emotional, melancholic Arabic male singing full of nostalgia and longing for childhood memories.',
                    },
                  },
                ],
              },
            ],
            config: {
              responseModalities: ['AUDIO'],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: 'Charon' },
                },
              },
            },
          });

          const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
          const base64Audio = inlineData?.data;
          if (!base64Audio) {
            throw new Error('Empty audio payload from Gemini TTS');
          }
          return {
            audioBase64: base64Audio,
            mimeType: inlineData?.mimeType || 'audio/wav',
          };
        })().finally(() => {
          inflightAnthemPromise = null;
        });
      }

      const audioPayload = await inflightAnthemPromise;
      anthemAudioCache = {
        value: audioPayload,
        expiresAt: Date.now() + 30 * 60 * 1000,
      };
      res.json(audioPayload);
    } catch (err: unknown) {
      const status = extractApiErrorStatus(err);
      const retryAfterSec = extractRetryAfterSeconds(err, 12);
      const payload = buildGeminiErrorPayload(status, 'tts', retryAfterSec);
      if (status >= 500) {
        console.error('AI anthem voice error:', err);
      } else {
        console.warn(`AI anthem voice unavailable (${status}): ${payload.errorCode}`);
      }
      res.status(payload.status).json({
        errorCode: payload.errorCode,
        retryAfterSec: payload.retryAfterSec,
        messageAr: payload.messageAr,
      });
    }
  });

  // Iconic FC-style launch intro announcer voice ("Simsom Sports. Go to the game!")
  app.get('/api/ai/intro-voice', async (_req, res) => {
    if (introAudioCache && Date.now() < introAudioCache.expiresAt) {
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json(introAudioCache.value);
      return;
    }

    const activeTts =
      ttsAi ??
      (process.env.GEMINI_API_KEY?.trim()
        ? new GoogleGenAI({
            apiKey: process.env.GEMINI_API_KEY.trim(),
            apiVersion: 'v1beta',
            httpOptions: {
              headers: {
                'User-Agent': 'aistudio-build',
              },
            },
          })
        : null);

    if (!activeTts) {
      res.status(503).json({
        errorCode: 'AUTH_INVALID',
        messageAr: 'خدمة الصوت غير مفعلة حالياً.',
      });
      return;
    }

    try {
      if (!inflightIntroPromise) {
        inflightIntroPromise = (async () => {
          const interaction = await activeTts.interactions.create({
            model: 'gemini-3.8-flash-lite-tts',
            input: [
              {
                type: 'text',
                text: 'Simsom Sports! خُشّ وشوف اللّي جُوّه الجيم!',
                annotations: [
                  {
                    type: 'speech_metadata',
                    style:
                      'Iconic, deep, booming, resonant male sports video game intro announcer matching the classic EA Sports FC opening voice. Punchy powerful delivery on "Simsom Sports!", brief dramatic stadium pause, then bold energetic Egyptian Arabic delivery on "خُشّ وشوف اللّي جُوّه الجيم!" with rich deep baritone warmth.',
                  },
                ],
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  language: 'ar-EG',
                  voice: 'Charon',
                },
              ],
            },
            store: false,
          });

          const audio = interaction.output_audio;
          if (!audio?.data) {
            throw new Error('Empty audio payload from Gemini intro TTS');
          }
          return {
            audioBase64: audio.data,
            mimeType: audio.mime_type || 'audio/wav',
          };
        })().finally(() => {
          inflightIntroPromise = null;
        });
      }

      const audioPayload = await inflightIntroPromise;
      introAudioCache = {
        value: audioPayload,
        expiresAt: Date.now() + 24 * 60 * 60 * 1000,
      };
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.json(audioPayload);
    } catch (err: unknown) {
      const status = extractApiErrorStatus(err);
      const retryAfterSec = extractRetryAfterSeconds(err, 12);
      const payload = buildGeminiErrorPayload(status, 'tts', retryAfterSec);
      if (status >= 500) {
        console.error('AI intro voice error:', err);
      } else {
        console.warn(`AI intro voice unavailable (${status}): ${payload.errorCode}`);
      }
      res.status(payload.status).json({
        errorCode: payload.errorCode,
        retryAfterSec: payload.retryAfterSec,
        messageAr: payload.messageAr,
      });
    }
  });

  // Incoming App Message Receiver (from https://ai.studio/apps/8da1cb85-6edb-4586-ab6e-4c5e078ff9fd)
  // Full CORS enabled so cross-origin apps on AI Studio / Cloud Run can deliver messages without browser preflight blocks.
  const applyAppMessageCors = (res: express.Response) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
  };

  app.options('/api/app-messages*', (_req, res) => {
    applyAppMessageCors(res);
    res.status(204).end();
  });

  const handleIncomingPartnerMessage = (
    payload: unknown,
    originOrReferer: string,
    res: express.Response,
  ) => {
    applyAppMessageCors(res);
    const bodyObj =
      payload && typeof payload === 'object' ? (payload as Record<string, unknown>) : {};
    const hasPartnerOrigin = originOrReferer
      .toLowerCase()
      .includes(`ai.studio/apps/${PARTNER_APP_ID}`);
    const hasExplicitCodeGift =
      typeof bodyObj.code === 'string' && bodyObj.code.trim().length > 0;

    if (
      !isMessageFromPartnerApp(payload, originOrReferer) &&
      !(hasPartnerOrigin && (hasExplicitCodeGift || typeof bodyObj.message === 'string'))
    ) {
      res.status(400).json({
        ok: false,
        rewardGranted: false,
        messageAr: 'الرسالة ليست من التطبيق المحدد.',
      });
      return;
    }

    const msgText = String(bodyObj.message ?? bodyObj.text ?? '').slice(0, 300);
    const codeText = String(bodyObj.code ?? '').slice(0, 120);
    if (pendingPartnerMessages.length >= 25) pendingPartnerMessages.shift();
    const entry = {
      id: `msg_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
      source: PARTNER_APP_URL,
      message: msgText,
      code: codeText,
      receivedAt: Date.now(),
      acked: false,
    };
    pendingPartnerMessages.push(entry);

    res.json({
      ok: true,
      rewardGranted: true,
      messageId: entry.id,
      card: {
        name: 'Roberto Carlos',
        nameAr: 'روبرتو كارلوس',
        ovr: 127,
        position: 'LB',
      },
      messageAr:
        'مبروك! تم استلام الرسالة بنجاح وإرسال كارت روبيرتو كارلوس أوفر 127 إلى Ultimate Team!',
    });
  };

  app.post('/api/app-messages', (req, res) => {
    const originOrReferer = `${req.headers.origin ?? ''} ${req.headers.referer ?? ''}`.trim();
    handleIncomingPartnerMessage(req.body, originOrReferer, res);
  });

  app.get('/api/app-messages', (req, res) => {
    const originOrReferer = `${req.headers.origin ?? ''} ${req.headers.referer ?? ''}`.trim();
    handleIncomingPartnerMessage(req.query, originOrReferer, res);
  });

  app.get('/api/app-messages/pending', (_req, res) => {
    applyAppMessageCors(res);
    const now = Date.now();
    // Prune messages older than 15 minutes or already acknowledged
    for (let i = pendingPartnerMessages.length - 1; i >= 0; i -= 1) {
      if (pendingPartnerMessages[i].acked || now - pendingPartnerMessages[i].receivedAt > 15 * 60 * 1000) {
        pendingPartnerMessages.splice(i, 1);
      }
    }
    res.json({ messages: pendingPartnerMessages });
  });

  app.post('/api/app-messages/ack', (req, res) => {
    applyAppMessageCors(res);
    const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const idSet = new Set(ids.map((x: unknown) => String(x)));
    for (const msg of pendingPartnerMessages) {
      if (idSet.size === 0 || idSet.has(msg.id)) {
        msg.acked = true;
      }
    }
    res.json({ ok: true });
  });

  const server = http.createServer(app);

  // Vite dev middleware or production static serving
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
