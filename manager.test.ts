import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateTeamOvr,
  createInitialManagerState,
  formatUsd,
  generateTransferPool,
  getFacilityUpgradeCost,
  MANAGER_WIN_REWARD_USD,
  MAX_PLAYER_PRICE_USD,
  MIN_PLAYER_PRICE_USD,
  randomPlayerPriceUsd,
  recordLiveManagerMatchResult,
  sellSquadPlayer,
  signMarketPlayer,
  simulateManagerMatch,
  togglePlayerStarter,
  trainSquadPlayer,
  upgradeClubFacility,
} from './manager';

test('createInitialManagerState initializes Zlatean MN with randomized $1M-$100M player prices', () => {
  const state = createInitialManagerState();
  assert.equal(state.clubName, 'Zlatean MN');
  assert.equal(state.squad.length, 15);
  assert.equal(state.squad.filter((p) => p.isStarter).length, 11);
  assert.ok(state.marketPool.length >= 10);

  for (const player of [...state.squad, ...state.marketPool]) {
    assert.ok(
      player.priceUsd >= MIN_PLAYER_PRICE_USD &&
        player.priceUsd <= MAX_PLAYER_PRICE_USD,
      `Expected player ${player.nameAr} price (${player.priceUsd}) within $1M..$100M`,
    );
    assert.equal(player.priceUsd % 1_000_000, 0);
  }
});

test('randomPlayerPriceUsd and generateTransferPool cover randomized range within $1M-$100M', () => {
  const minVal = randomPlayerPriceUsd(() => 0);
  const maxVal = randomPlayerPriceUsd(() => 0.9999);
  assert.equal(minVal, MIN_PLAYER_PRICE_USD);
  assert.equal(maxVal, MAX_PLAYER_PRICE_USD);

  const pool = generateTransferPool(2);
  const uniquePrices = new Set(pool.map((p) => p.priceUsd));
  assert.ok(uniquePrices.size > 1, 'Transfer pool should contain varied random prices');
  for (const p of pool) {
    assert.ok(p.priceUsd >= MIN_PLAYER_PRICE_USD && p.priceUsd <= MAX_PLAYER_PRICE_USD);
  }
});

test('winning a simulated match awards exactly $1,000,000,000 ($1B) and losing awards $0', () => {
  let state = createInitialManagerState();
  // Boost squad OVR & set attacking mentality to force a deterministic win with low rng rolls
  state = {
    ...state,
    mentality: 'attacking',
    squad: state.squad.map((p) => ({ ...p, ovr: 92 })),
  };

  // rng returning 0.05 means ourGoals = 6, theirGoals = 0 -> guaranteed win
  const winRun = simulateManagerMatch(state, () => 0.05);
  assert.equal(winRun.outcome.won, true);
  assert.equal(winRun.outcome.rewardUsd, MANAGER_WIN_REWARD_USD);
  assert.equal(
    winRun.nextState.budgetUsd,
    state.budgetUsd + MANAGER_WIN_REWARD_USD,
  );
  assert.equal(winRun.nextState.wins, 1);

  // rng returning 0.99 means ourGoals = 0, theirGoals = 0 -> draw, reward = 0
  const drawRun = simulateManagerMatch(state, () => 0.99);
  assert.equal(drawRun.outcome.won, false);
  assert.equal(drawRun.outcome.rewardUsd, 0);
  assert.equal(drawRun.nextState.budgetUsd, state.budgetUsd);
});

test('recordLiveManagerMatchResult awards $1B on 3D match win and $0 on loss', () => {
  const state = createInitialManagerState();
  const wonRes = recordLiveManagerMatchResult(state, true, 1);
  assert.equal(wonRes.outcome.won, true);
  assert.equal(wonRes.outcome.rewardUsd, 1_000_000_000);
  assert.equal(wonRes.nextState.budgetUsd, state.budgetUsd + 1_000_000_000);

  const lostRes = recordLiveManagerMatchResult(state, false, 0);
  assert.equal(lostRes.outcome.won, false);
  assert.equal(lostRes.outcome.rewardUsd, 0);
  assert.equal(lostRes.nextState.budgetUsd, state.budgetUsd);
});

test('signMarketPlayer, sellSquadPlayer, trainSquadPlayer, togglePlayerStarter, and upgradeClubFacility update Zlatean MN properly', () => {
  let state = createInitialManagerState();
  state = { ...state, budgetUsd: 1_050_000_000 };

  const target = state.marketPool[0];
  const signed = signMarketPlayer(state, target.id);
  assert.equal(signed.squad.length, state.squad.length + 1);
  assert.equal(signed.budgetUsd, state.budgetUsd - target.priceUsd);
  assert.ok(!signed.marketPool.some((p) => p.id === target.id));

  const sold = sellSquadPlayer(signed, target.id);
  assert.equal(sold.squad.length, state.squad.length);
  assert.equal(sold.budgetUsd, state.budgetUsd);

  const starterBefore = sold.squad.find((p) => p.isStarter)!;
  const ovrBefore = calculateTeamOvr(sold);
  const trained = trainSquadPlayer(sold, starterBefore.id);
  assert.equal(
    trained.squad.find((p) => p.id === starterBefore.id)!.ovr,
    starterBefore.ovr + 2,
  );
  assert.ok(calculateTeamOvr(trained) >= ovrBefore);

  const toggled = togglePlayerStarter(trained, starterBefore.id);
  assert.equal(toggled.squad.filter((p) => p.isStarter).length, 11);
  assert.equal(
    toggled.squad.find((p) => p.id === starterBefore.id)!.isStarter,
    false,
  );

  const facCost = getFacilityUpgradeCost('stadium', 1);
  const upgraded = upgradeClubFacility(trained, 'stadium');
  assert.equal(upgraded.facilities.stadium, 2);
  assert.equal(upgraded.budgetUsd, trained.budgetUsd - facCost);
  assert.equal(formatUsd(1_000_000_000), '$1B');
  assert.equal(formatUsd(45_000_000), '$45M');
});
