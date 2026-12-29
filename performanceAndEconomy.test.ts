import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeDuplicateConversion,
  ECONOMY_GUARDRAILS,
  getDailyEventCycleMultiplier,
  getOddsTableTotalPct,
  rollEventPackOddsTier,
} from './economyBalance';
import {
  AdaptiveFrameGuard,
  classifyPing,
  ObjectPool,
  stepDownGraphicsPreset,
} from './performanceConfig';

test('economy odds table sums strictly to 100% and enforces pity guarantee', () => {
  assert.equal(getOddsTableTotalPct(), 100);
  assert.equal(ECONOMY_GUARDRAILS.freeUnearnedEventPacksAllowed, false);

  assert.equal(rollEventPackOddsTier(0.1, 0).tier, 'standard');
  assert.equal(rollEventPackOddsTier(0.75, 0).tier, 'event_mid');
  assert.equal(rollEventPackOddsTier(0.95, 0).tier, 'event_top');
  assert.equal(rollEventPackOddsTier(0.99, 0).tier, 'flagship_max');

  // On 5th pack (pityCounter = 4), pity guarantees event_top or flagship_max
  const pityHit = rollEventPackOddsTier(0.01, ECONOMY_GUARDRAILS.eventPackPityTarget - 1);
  assert.ok(pityHit.tier === 'event_top' || pityHit.tier === 'flagship_max');
});

test('duplicate conversion and daily soft-cap guardrails prevent inflation', () => {
  const highCardDup = computeDuplicateConversion(350000);
  assert.equal(highCardDup.coinsRefunded, ECONOMY_GUARDRAILS.duplicateCoinRefundHardCap);
  assert.equal(highCardDup.rankUpShards, ECONOMY_GUARDRAILS.duplicateRankUpShardBonus);

  const lowCardDup = computeDuplicateConversion(20000);
  assert.equal(lowCardDup.coinsRefunded, 4000);

  assert.equal(getDailyEventCycleMultiplier(0), 1.0);
  assert.equal(getDailyEventCycleMultiplier(2), 1.0);
  assert.equal(
    getDailyEventCycleMultiplier(ECONOMY_GUARDRAILS.dailyFullRewardEventCyclesCap),
    ECONOMY_GUARDRAILS.softCapRewardMultiplier,
  );
});

test('ObjectPool recycles slots with zero unbounded heap growth', () => {
  const pool = new ObjectPool(3, () => ({ active: false, value: 0 }));
  const a = pool.acquire();
  a.value = 1;
  const b = pool.acquire();
  b.value = 2;
  const c = pool.acquire();
  c.value = 3;
  assert.equal(pool.getActiveCount(), 3);

  // 4th acquire recycles oldest slot cleanly
  const recycled = pool.acquire();
  assert.equal(recycled, a);
  assert.equal(pool.getActiveCount(), 3);

  pool.release(b);
  assert.equal(pool.getActiveCount(), 2);
  pool.releaseAll();
  assert.equal(pool.getActiveCount(), 0);
});

test('AdaptiveFrameGuard triggers thermal step-down after sustained slow windows', () => {
  const guard = new AdaptiveFrameGuard({
    slowFrameThresholdMs: 26,
    minSamples: 10,
    sustainedWindows: 2,
  });

  // First slow window should not downgrade immediately
  let downgraded = false;
  for (let i = 0; i < 10; i++) {
    if (guard.recordFrame(34).shouldDowngrade) downgraded = true;
  }
  assert.equal(downgraded, false);

  // Second consecutive slow window triggers thermal fallback
  for (let i = 0; i < 10; i++) {
    if (guard.recordFrame(36).shouldDowngrade) downgraded = true;
  }
  assert.equal(downgraded, true);

  assert.equal(stepDownGraphicsPreset('high'), 'balanced');
  assert.equal(stepDownGraphicsPreset('balanced'), 'performance');
  assert.equal(stepDownGraphicsPreset('performance'), null);

  assert.equal(classifyPing(28).quality, 'excellent');
  assert.equal(classifyPing(70).quality, 'good');
  assert.equal(classifyPing(130).quality, 'fair');
  assert.equal(classifyPing(220).quality, 'poor');
  assert.equal(classifyPing(null).quality, 'offline');
});
