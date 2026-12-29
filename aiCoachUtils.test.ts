import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildGeminiErrorPayload,
  buildResilienceAttempts,
  extractApiErrorStatus,
  extractRetryAfterSeconds,
  extractRetryDelayMs,
  isNonRetryableAuthError,
  isQuotaOrRateLimitError,
  needsLiveWebSearch,
} from './aiCoachUtils';

test('extractApiErrorStatus detects 429 RESOURCE_EXHAUSTED from ApiError shapes', () => {
  assert.equal(extractApiErrorStatus({ status: 429, message: 'Too many requests' }), 429);
  assert.equal(
    extractApiErrorStatus(
      new Error(
        '{"error":{"code":429,"message":"You exceeded your current quota","status":"RESOURCE_EXHAUSTED"}}',
      ),
    ),
    429,
  );
  assert.equal(
    extractApiErrorStatus({ error: { code: 403, status: 'PERMISSION_DENIED' } }),
    403,
  );
  assert.equal(isQuotaOrRateLimitError({ status: 429 }), true);
  assert.equal(isQuotaOrRateLimitError(new Error('RESOURCE_EXHAUSTED')), true);
  assert.equal(isQuotaOrRateLimitError(new Error('Other failure')), false);
  assert.equal(isNonRetryableAuthError({ status: 403 }), true);
  assert.equal(isNonRetryableAuthError({ status: 429 }), false);
});

test('extractRetryDelayMs and extractRetryAfterSeconds parse bounded retry delays cleanly', () => {
  assert.equal(extractRetryDelayMs(new Error('{"retryDelay":"1.2s"}')), 1200);
  assert.equal(extractRetryDelayMs(new Error('{"retryDelay":"45s"}')), 1800);
  assert.equal(extractRetryDelayMs(new Error('no delay field'), 650), 650);

  assert.equal(extractRetryAfterSeconds(new Error('{"retryDelay":"12.4s"}')), 13);
  assert.equal(extractRetryAfterSeconds(new Error('{"retryDelay":"2s"}')), 5);
  assert.equal(extractRetryAfterSeconds(new Error('{"retryDelay":"90s"}')), 35);
  assert.equal(extractRetryAfterSeconds(new Error('no delay'), 10), 10);
});

test('buildResilienceAttempts drops search grounding cleanly on fallback without blocking free models', () => {
  const withSearch = buildResilienceAttempts(true);
  assert.equal(withSearch.length, 3);
  assert.deepEqual(withSearch[0], { model: 'gemini-4-hydrogen', thinkingLevel: 'LOW', search: true });
  assert.deepEqual(withSearch[1], { model: 'gemini-4-hydrogen', thinkingLevel: 'LOW', search: false });
  assert.deepEqual(withSearch[2], { model: 'gemini-3.5-flash-lite', thinkingLevel: 'MINIMAL', search: false });

  const noSearch = buildResilienceAttempts(false);
  assert.equal(noSearch.length, 2);
  assert.equal(noSearch.every((a) => !a.search), true);
});

test('needsLiveWebSearch skips search grounding for pure tactical prompts', () => {
  assert.equal(needsLiveWebSearch('اقترح خطة للفوز في المباراة القادمة'), false);
  assert.equal(needsLiveWebSearch('غير التشكيلة إلى 4-3-3 هجومي'), false);
  assert.equal(needsLiveWebSearch('ليه لامين يامال مش موجود في السوق؟'), true);
  assert.equal(needsLiveWebSearch('ضيف عمر مرموش'), true);
  assert.equal(needsLiveWebSearch('محمد صلاح'), true);
});

test('buildGeminiErrorPayload provides clear Arabic guidance and retryAfterSec for 429 and auth errors', () => {
  const rate = buildGeminiErrorPayload(429, 'coach', 14);
  assert.equal(rate.status, 429);
  assert.equal(rate.errorCode, 'RATE_LIMITED');
  assert.equal(rate.retryAfterSec, 14);
  assert.match(rate.messageAr, /Settings > Secrets/);

  const auth = buildGeminiErrorPayload(403, 'search');
  assert.equal(auth.status, 403);
  assert.equal(auth.errorCode, 'AUTH_INVALID');
});
