import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assignPlayerToSlot,
  autoBuildBestSquad,
  autoPickRemainingDraft,
  buyFutPacks,
  buyPlayerWithPoints,
  calculateFutSquadMetrics,
  createInitialFutState,
  DRAFT_PLAYER_POOL,
  FUT_433_SLOTS,
  FUT_DRAFT_MATCHES_REQUIRED,
  FUT_MATCHES_FOR_REWARD,
  FUT_PACKS_PER_REWARD,
  FUT_PITY_TARGET,
  FUT_STARTING_POINTS,
  openFutPack,
  openUpToTenPacks,
  POINTS_SHOP_PLAYERS,
  quickSellAllDuplicates,
  quickSellCard,
  RAREMAN_SALAH_RW,
  ROBERTO_CARLOS_127_LB,
  grantRobertoCarlos127,
  recordDraftMatchResult,
  recordFutMatchCompleted,
  redeemRaremanCode,
  restartFutDraft,
  rollRegularPackCard,
  rollShapeshifterPity,
  selectDraftSlotPlayer,
  SHAPESHIFTERS_KOLLER_GK,
  SHAPESHIFTERS_MAGUIRE_ST,
  SHAPESHIFTERS_ONANA_RW,
} from './ultimateTeam';

import { FC_EVENTS, getEventMissions, getFcEventById } from './fcEvents';
import {
  advanceEventMatch,
  buyAndOpenEventPack,
  claimDailyRankUpPoints,
  claimEventMission,
  createOwnedCard,
  FUT_DAILY_RANK_UP_POINTS,
  FUT_MAX_CHEMISTRY,
  FUT_MAX_RANK_LEVEL,
  FUT_RANK_UP_COSTS,
  FUT_SQUAD_SIZE,
  getEventHubProgress,
  openFcEventPack,
  rankUpCard,
} from './ultimateTeam';

test('initial Ultimate Team state starts with 5 starter cards, 5,000 daily rank-up points, starting points, and fresh Draft', () => {
  const state = createInitialFutState();
  assert.equal(state.inventory.length, FUT_SQUAD_SIZE);
  assert.equal(state.matchesInCycle, 0);
  assert.equal(state.pityCounter, 0);
  assert.equal(state.points, FUT_STARTING_POINTS);
  assert.equal(state.rankUpPoints, FUT_DAILY_RANK_UP_POINTS);
  assert.equal(state.draft.status, 'picking');
  const metrics = calculateFutSquadMetrics(state);
  assert.equal(metrics.filledCount, FUT_SQUAD_SIZE);
  assert.ok(metrics.teamOvr >= 98 && metrics.teamOvr <= 105);
  assert.equal(metrics.chemistry, FUT_MAX_CHEMISTRY);
});

test('3-match challenge awards 10 packs on the 3rd match and awards Points', () => {
  let state = createInitialFutState();
  const initialPacks = state.packInventory;
  const initialPoints = state.points;

  const m1 = recordFutMatchCompleted(state, { won: true, draw: false });
  assert.equal(m1.summary.matchesInCycle, 1);
  assert.equal(m1.summary.rewardedTenPacks, false);
  assert.equal(m1.nextState.packInventory, initialPacks);
  assert.ok(m1.nextState.points > initialPoints);
  state = m1.nextState;

  const m2 = recordFutMatchCompleted(state, { won: false, draw: true });
  assert.equal(m2.summary.matchesInCycle, 2);
  assert.equal(m2.summary.rewardedTenPacks, false);
  assert.equal(m2.nextState.packInventory, initialPacks);
  state = m2.nextState;

  const m3 = recordFutMatchCompleted(state, { won: false, draw: false });
  assert.equal(m3.summary.matchesInCycle, 0);
  assert.equal(m3.summary.rewardedTenPacks, true);
  assert.equal(m3.nextState.matchesInCycle, 0);
  assert.equal(m3.nextState.packInventory, initialPacks + FUT_PACKS_PER_REWARD);
  assert.equal(m3.nextState.totalMatchesPlayed, FUT_MATCHES_FOR_REWARD);
  assert.equal(m3.nextState.totalTenPackRewardsEarned, 1);
});

test('Shapeshifters trio drops at equal 33.3% (1/3) each in rollShapeshifterPity', () => {
  assert.equal(rollShapeshifterPity(() => 0.0).templateId, SHAPESHIFTERS_ONANA_RW.templateId);
  assert.equal(rollShapeshifterPity(() => 0.33).templateId, SHAPESHIFTERS_ONANA_RW.templateId);
  assert.equal(rollShapeshifterPity(() => 0.34).templateId, SHAPESHIFTERS_MAGUIRE_ST.templateId);
  assert.equal(rollShapeshifterPity(() => 0.66).templateId, SHAPESHIFTERS_MAGUIRE_ST.templateId);
  assert.equal(rollShapeshifterPity(() => 0.67).templateId, SHAPESHIFTERS_KOLLER_GK.templateId);
  assert.equal(rollShapeshifterPity(() => 0.999).templateId, SHAPESHIFTERS_KOLLER_GK.templateId);

  let seed = 1337;
  const nextRng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const counts = { onana: 0, maguire: 0, koller: 0 };
  const N = 12000;
  for (let i = 0; i < N; i++) {
    const card = rollShapeshifterPity(nextRng);
    if (card.templateId === SHAPESHIFTERS_ONANA_RW.templateId) counts.onana++;
    else if (card.templateId === SHAPESHIFTERS_MAGUIRE_ST.templateId) counts.maguire++;
    else if (card.templateId === SHAPESHIFTERS_KOLLER_GK.templateId) counts.koller++;
  }

  const onanaPct = (counts.onana / N) * 100;
  const maguirePct = (counts.maguire / N) * 100;
  const kollerPct = (counts.koller / N) * 100;

  assert.ok(Math.abs(onanaPct - 33.33) < 1.5, `Onana % out of range: ${onanaPct}`);
  assert.ok(Math.abs(maguirePct - 33.33) < 1.5, `Maguire % out of range: ${maguirePct}`);
  assert.ok(Math.abs(kollerPct - 33.33) < 1.5, `Koller % out of range: ${kollerPct}`);

  for (let i = 0; i < 500; i++) {
    const reg = rollRegularPackCard(nextRng);
    assert.ok(reg.ovr <= 121);
  }
});

test('non-guaranteed packs (1-9) have 10% Golden chance and 10th pack has 100% guaranteed Golden pull', () => {
  let state = createInitialFutState();
  state = { ...state, packInventory: 10, pityCounter: 0 };

  // Pack 1 with rng < 0.10 hits Golden Shapeshifter in non-guaranteed pack!
  const earlyHit = openFutPack(state, () => 0.05);
  assert.ok(earlyHit);
  assert.equal(earlyHit.result.isGuaranteedShapeshifter, false);
  assert.equal(earlyHit.result.card.rarity, 'shapeshifters');
  assert.equal(earlyHit.result.isWalkout, true);
  state = earlyHit.nextState;

  // Packs 2-9 with rng >= 0.10 roll regular <= 121 OVR
  for (let i = 2; i <= FUT_PITY_TARGET - 1; i++) {
    const res = openFutPack(state, () => 0.5);
    assert.ok(res);
    assert.equal(res.result.isGuaranteedShapeshifter, false);
    assert.ok(res.result.card.ovr <= 121);
    state = res.nextState;
  }

  // Pack 10 guarantees 100% Shapeshifter walkout & resets pity
  assert.equal(state.pityCounter, 9);
  const tenth = openFutPack(state, () => 0.5);
  assert.ok(tenth);
  assert.equal(tenth.result.isGuaranteedShapeshifter, true);
  assert.equal(tenth.result.card.rarity, 'shapeshifters');
  assert.equal(tenth.nextState.pityCounter, 0);

  // Verify Monte Carlo rate of Golden Shapeshifters in non-guaranteed packs is ~10%
  let seed = 4242;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  let goldenInRegular = 0;
  const trials = 3000;
  const base = { ...createInitialFutState(), packInventory: 1, pityCounter: 0 };
  for (let i = 0; i < trials; i++) {
    const opened = openFutPack(base, rng);
    if (opened && opened.result.card.rarity === 'shapeshifters') goldenInRegular++;
  }
  const pct = (goldenInRegular / trials) * 100;
  assert.ok(pct >= 8.0 && pct <= 12.0, `Expected ~10% regular Golden rate, got ${pct}%`);
});

test('packs never pull the same Golden or Gold card twice', () => {
  let state = createInitialFutState();
  state = { ...state, packInventory: 60, pityCounter: 0 };

  const pulledGoldenIds = new Set<string>();
  const starterGoldIds = new Set(
    state.inventory.filter((c) => c.rarity === 'gold').map((c) => c.templateId),
  );

  let seed = 9991;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 60; i++) {
    const opened = openFutPack(state, rng);
    assert.ok(opened);
    const card = opened.result.card;
    if (card.rarity === 'shapeshifters' || card.isShapeshifter) {
      assert.equal(
        pulledGoldenIds.has(card.templateId),
        false,
        `Duplicate Golden Shapeshifter pulled: ${card.templateId}`,
      );
      pulledGoldenIds.add(card.templateId);
    }
    if (card.rarity === 'gold') {
      assert.equal(
        starterGoldIds.has(card.templateId) || pulledGoldenIds.has(card.templateId),
        false,
        `Duplicate Gold card pulled: ${card.templateId}`,
      );
      pulledGoldenIds.add(card.templateId);
    }
    state = opened.nextState;
  }

  // Verify all 3 Golden Shapeshifters were pulled without any repeat
  assert.ok(pulledGoldenIds.has(SHAPESHIFTERS_ONANA_RW.templateId));
  assert.ok(pulledGoldenIds.has(SHAPESHIFTERS_MAGUIRE_ST.templateId));
  assert.ok(pulledGoldenIds.has(SHAPESHIFTERS_KOLLER_GK.templateId));
});

test('Points Player Market has many players and buys cleanly without duplicates', () => {
  assert.ok(POINTS_SHOP_PLAYERS.length >= 25);
  let state = createInitialFutState();
  const target = POINTS_SHOP_PLAYERS[0]; // 450 pts Donnarumma
  const startPoints = state.points;

  const res = buyPlayerWithPoints(state, target.templateId);
  assert.equal(res.purchased, true);
  assert.equal(res.nextState.points, startPoints - target.pointsCost);
  assert.ok(res.nextState.inventory.some((c) => c.templateId === target.templateId));

  // Cannot buy the exact same player twice
  const dup = buyPlayerWithPoints(res.nextState, target.templateId);
  assert.equal(dup.purchased, false);
  assert.equal(dup.reason, 'already_owned');

  // Cannot buy expensive player with 0 points
  const broke = { ...res.nextState, points: 10 };
  const tooExpensive = buyPlayerWithPoints(broke, POINTS_SHOP_PLAYERS[POINTS_SHOP_PLAYERS.length - 1].templateId);
  assert.equal(tooExpensive.purchased, false);
  assert.equal(tooExpensive.reason, 'insufficient_points');
});

test('FUT Draft offers 120-127 OVR players without upgrading and awards 3x 124 OVR different positions for 4 undefeated wins', () => {
  for (const card of DRAFT_PLAYER_POOL) {
    assert.ok(card.ovr >= 120 && card.ovr <= 127, `Draft pool card out of 120-127: ${card.ovr}`);
  }

  let state = createInitialFutState();
  assert.equal(state.draft.status, 'picking');

  // Every slot has choices strictly between 120 and 127 OVR
  for (const slot of FUT_433_SLOTS) {
    const choices = state.draft.choicesBySlot[slot.slotId];
    assert.ok(choices.length >= 3);
    for (const c of choices) {
      assert.ok(c.ovr >= 120 && c.ovr <= 127);
    }
  }

  // Pick one manually then auto-pick remaining
  const gkChoice = state.draft.choicesBySlot.GK[0];
  state = selectDraftSlotPlayer(state, 'GK', gkChoice.templateId);
  assert.equal(state.draft.selectedBySlot.GK?.templateId, gkChoice.templateId);
  assert.equal(state.draft.status, 'picking');

  state = autoPickRemainingDraft(state);
  assert.equal(state.draft.status, 'in_progress');
  assert.ok(state.draft.draftedTeamOvr >= 120 && state.draft.draftedTeamOvr <= 127);

  // Draw keeps undefeated streak alive without adding a loss
  const drawn = recordDraftMatchResult(state, { won: false, draw: true });
  assert.equal(drawn.nextState.draft.wins, 0);
  assert.equal(drawn.nextState.draft.losses, 0);
  assert.equal(drawn.nextState.draft.status, 'in_progress');
  state = drawn.nextState;

  // Win matches 1..3
  for (let w = 1; w <= FUT_DRAFT_MATCHES_REQUIRED - 1; w++) {
    const res = recordDraftMatchResult(state, { won: true, draw: false });
    assert.equal(res.summary.winsTotal, w);
    assert.equal(res.summary.championUnlocked, false);
    assert.equal(res.nextState.draft.status, 'in_progress');
    state = res.nextState;
  }

  // 4th undefeated win unlocks champion and awards 3x 124 OVR players in 3 different positions
  const invCountBefore = state.inventory.length;
  const champ = recordDraftMatchResult(state, { won: true, draw: false });
  assert.equal(champ.summary.winsTotal, 4);
  assert.equal(champ.summary.lossesTotal, 0);
  assert.equal(champ.summary.championUnlocked, true);
  assert.equal(champ.nextState.draft.status, 'won_champion');
  assert.equal(champ.summary.rewardCards.length, 3);
  assert.equal(champ.nextState.inventory.length, invCountBefore + 3);

  const rewardPositions = new Set(champ.summary.rewardCards.map((c) => c.position));
  assert.equal(rewardPositions.size, 3, 'Expected 3 different positions for Draft 124 rewards');
  for (const reward of champ.summary.rewardCards) {
    assert.equal(reward.ovr, 124, `Expected 124 OVR Draft reward, got ${reward.ovr}`);
  }

  // Losing in a new draft eliminates the run without awarding champion cards
  let fresh = restartFutDraft(champ.nextState);
  fresh = autoPickRemainingDraft(fresh);
  const lost = recordDraftMatchResult(fresh, { won: false, draw: false });
  assert.equal(lost.nextState.draft.status, 'eliminated');
  assert.equal(lost.nextState.draft.losses, 1);
  assert.equal(lost.summary.championUnlocked, false);
  assert.equal(lost.summary.rewardCards.length, 0);
});

test('openUpToTenPacks, squad swapping, buying packs, and quick-selling duplicates work cleanly', () => {
  let state = createInitialFutState();
  state = { ...state, packInventory: 10, pityCounter: 0 };
  const batch = openUpToTenPacks(state, () => 0.5);
  assert.equal(batch.results.length, 10);
  assert.ok(batch.highlightResult);
  assert.equal(batch.highlightResult.isGuaranteedShapeshifter, true);
  state = batch.nextState;

  const onana = { ...SHAPESHIFTERS_ONANA_RW, instanceId: 'ss_onana_1', acquiredAt: 1 };
  const maguire = { ...SHAPESHIFTERS_MAGUIRE_ST, instanceId: 'ss_maguire_1', acquiredAt: 2 };
  const koller = { ...SHAPESHIFTERS_KOLLER_GK, instanceId: 'ss_koller_1', acquiredAt: 3 };
  state = { ...state, inventory: [onana, maguire, koller, ...state.inventory] };

  state = autoBuildBestSquad(state);
  assert.equal(state.activeSquad.RW, 'ss_onana_1');
  assert.equal(state.activeSquad.ST, 'ss_maguire_1');
  assert.equal(state.activeSquad.GK, 'ss_koller_1');

  state = assignPlayerToSlot(state, 'ST', 'ss_onana_1');
  assert.equal(state.activeSquad.ST, 'ss_onana_1');
  assert.equal(state.activeSquad.RW, 'ss_maguire_1');

  const bought = buyFutPacks(state, 1);
  assert.equal(bought.purchased, true);
  state = bought.nextState;

  const blockedSell = quickSellCard(createInitialFutState(), createInitialFutState().inventory[0].instanceId);
  assert.equal(blockedSell.coinsGained, 0);

  const soldDupes = quickSellAllDuplicates(state);
  assert.ok(soldDupes.nextState.inventory.length >= FUT_SQUAD_SIZE);
});

test('redeemRaremanCode grants 124 OVR Mohamed Salah RW once without duplicates', () => {
  const initial = createInitialFutState();
  const first = redeemRaremanCode(initial);
  assert.equal(first.alreadyRedeemed, false);
  assert.equal(first.card.ovr, 124);
  assert.equal(first.card.position, 'RW');
  assert.equal(first.card.nameAr, 'محمد صلاح');
  assert.equal(first.card.templateId, RAREMAN_SALAH_RW.templateId);
  assert.equal(first.nextState.inventory.length, initial.inventory.length + 1);

  const second = redeemRaremanCode(first.nextState);
  assert.equal(second.alreadyRedeemed, true);
  assert.equal(second.nextState.inventory.length, first.nextState.inventory.length);
});

test('grantRobertoCarlos127 grants 127 OVR Roberto Carlos LB once without duplicates', () => {
  const initial = createInitialFutState();
  const first = grantRobertoCarlos127(initial);
  assert.equal(first.alreadyOwned, false);
  assert.equal(first.card.ovr, 127);
  assert.equal(first.card.position, 'LB');
  assert.equal(first.card.nameAr, 'روبرتو كارلوس');
  assert.equal(first.card.templateId, ROBERTO_CARLOS_127_LB.templateId);
  assert.equal(first.nextState.inventory.length, initial.inventory.length + 1);

  const second = grantRobertoCarlos127(first.nextState);
  assert.equal(second.alreadyOwned, true);
  assert.equal(second.nextState.inventory.length, first.nextState.inventory.length);
});

test('all 7 FC events enforce strict Earn-to-Open 3-match qualification gate (no free packs) and reset cycle to 0/3', () => {
  assert.equal(FC_EVENTS.length, 7);
  const ids = FC_EVENTS.map((e) => e.id);
  assert.deepEqual(ids, [
    'winter_wildcards',
    'rivals',
    'ballon_dor',
    'towers',
    'anniversary_3',
    'toty',
    'tots',
  ]);

  const toty = getFcEventById('toty');
  const tots = getFcEventById('tots');
  assert.ok(toty && tots);
  assert.equal(toty.maxOvr, 126);
  assert.equal(Math.max(...toty.featuredCards.map((c) => c.ovr)), 126);
  assert.equal(tots.maxOvr, 127);
  assert.equal(Math.max(...tots.featuredCards.map((c) => c.ovr)), 127);

  let state = createInitialFutState();
  // Free/unearned event pack opening MUST be blocked
  const locked = openFcEventPack(state, 'toty', () => 0);
  assert.equal(locked.opened, false);
  assert.equal(locked.wasFree, false);
  assert.equal(locked.reason, 'locked_requires_3_matches');

  // Complete 3 varied qualification stages: Scenario -> Bonus-Point -> Skill Showdown
  const m1 = advanceEventMatch(state, 'toty', '2026-12-19');
  assert.equal(m1.stageCompleted.type, 'scenario_challenge');
  assert.equal(m1.unlockedPack, false);
  assert.equal(getEventHubProgress(m1.nextState, 'toty', '2026-12-19').matchesCompleted, 1);

  const m2 = advanceEventMatch(m1.nextState, 'toty', '2026-12-19');
  assert.equal(m2.stageCompleted.type, 'bonus_point_match');
  assert.equal(m2.unlockedPack, false);
  assert.equal(getEventHubProgress(m2.nextState, 'toty', '2026-12-19').matchesCompleted, 2);

  const m3 = advanceEventMatch(m2.nextState, 'toty', '2026-12-19');
  assert.equal(m3.stageCompleted.type, 'skill_showdown');
  assert.equal(m3.unlockedPack, true);
  // Counter resets to 0/3 for next cycle while +1 earned pack is ready
  const progressAfterUnlock = getEventHubProgress(m3.nextState, 'toty', '2026-12-19');
  assert.equal(progressAfterUnlock.matchesCompleted, 0);
  assert.equal(progressAfterUnlock.qualifiedPacksReady, 1);
  state = m3.nextState;

  // Open the earned pack using balanced odds
  const earnedOpen = openFcEventPack(state, 'toty', () => 0.99, '2026-12-19');
  assert.equal(earnedOpen.opened, true);
  assert.equal(earnedOpen.wasFree, false);
  assert.ok(earnedOpen.card && earnedOpen.card.ovr <= 126);
  assert.equal(getEventHubProgress(earnedOpen.nextState, 'toty', '2026-12-19').qualifiedPacksReady, 0);

  // Subsequent attempt without completing another 3 matches is locked again
  const lockedAgain = openFcEventPack(earnedOpen.nextState, 'toty', () => 0, '2026-12-19');
  assert.equal(lockedAgain.opened, false);
  assert.equal(lockedAgain.reason, 'locked_requires_3_matches');

  // Event mission claim is idempotent
  const dailyMission = getEventMissions('toty')[0];
  const claim1 = claimEventMission(earnedOpen.nextState, 'toty', dailyMission.id);
  assert.equal(claim1.claimed, true);
  const claim2 = claimEventMission(claim1.nextState, 'toty', dailyMission.id);
  assert.equal(claim2.claimed, false);
  assert.equal(claim2.reason, 'already_claimed');
});

test('daily rank-up grants 5,000 points/day and upgrades a 124 OVR player up to 130 OVR (6 ranks max)', () => {
  assert.equal(FUT_DAILY_RANK_UP_POINTS, 5000);
  assert.equal(FUT_MAX_RANK_LEVEL, 6);
  const totalCost = FUT_RANK_UP_COSTS.reduce((a, b) => a + b, 0);
  assert.equal(totalCost, 5000);

  const card124 = createOwnedCard(SHAPESHIFTERS_ONANA_RW);
  let state = createInitialFutState();
  state = {
    ...state,
    inventory: [card124, ...state.inventory],
    rankUpPoints: 5000,
    lastRankUpClaimDate: '2026-12-19',
  };

  // Same-day double claim refused
  const sameDay = claimDailyRankUpPoints(state, '2026-12-19');
  assert.equal(sameDay.claimed, false);
  assert.equal(sameDay.nextState.rankUpPoints, 5000);

  // Upgrade 124 -> 130 across all 6 levels using the 5,000 daily points
  for (let rank = 1; rank <= 6; rank++) {
    const res = rankUpCard(state, card124.instanceId);
    assert.equal(res.upgraded, true, `Expected rank ${rank} upgrade to succeed`);
    assert.equal(res.card?.rankLevel, rank);
    assert.equal(res.card?.ovr, 124 + rank);
    state = res.nextState;
  }

  const maxed = state.inventory.find((c) => c.instanceId === card124.instanceId);
  assert.equal(maxed?.ovr, 130);
  assert.equal(maxed?.rankLevel, 6);
  // Stage 6 grants +1 OVR and extra +2 mastery stat surge (+8 total across ranks 1..6)
  assert.equal(maxed?.stats[0].value, card124.stats[0].value + 8);
  assert.equal(state.rankUpPoints, 0);

  // Next day grants another +5,000 points
  const nextDay = claimDailyRankUpPoints(state, '2026-12-20');
  assert.equal(nextDay.claimed, true);
  assert.equal(nextDay.nextState.rankUpPoints, 5000);

  // 7th upgrade on the maxed 130 OVR card is strictly refused
  const blocked = rankUpCard(nextDay.nextState, card124.instanceId);
  assert.equal(blocked.upgraded, false);
  assert.equal(blocked.reason, 'max_rank');
  assert.equal(blocked.card?.ovr, 130);
});

test('all 7 FC event packs have 5 distinct players each with zero overlap across events or Shapeshifters', () => {
  const seenIds = new Set<string>([
    SHAPESHIFTERS_ONANA_RW.templateId,
    SHAPESHIFTERS_MAGUIRE_ST.templateId,
    SHAPESHIFTERS_KOLLER_GK.templateId,
  ]);
  const seenNames = new Set<string>([
    SHAPESHIFTERS_ONANA_RW.name.toLowerCase(),
    SHAPESHIFTERS_MAGUIRE_ST.name.toLowerCase(),
    SHAPESHIFTERS_KOLLER_GK.name.toLowerCase(),
  ]);

  let totalEventCards = 0;
  for (const ev of FC_EVENTS) {
    assert.equal(ev.featuredCards.length, 5, `${ev.id} should have 5 unique players`);
    for (const card of ev.featuredCards) {
      assert.equal(seenIds.has(card.templateId), false, `Duplicate templateId: ${card.templateId}`);
      assert.equal(seenNames.has(card.name.toLowerCase()), false, `Duplicate player name: ${card.name}`);
      seenIds.add(card.templateId);
      seenNames.add(card.name.toLowerCase());
      totalEventCards += 1;
    }
  }
  assert.equal(totalEventCards, 35);

  // Buying an event pack from the Packs store deducts exact coins and delivers a card from that pack
  const start = createInitialFutState();
  const toty = getFcEventById('toty')!;
  const bought = buyAndOpenEventPack(start, 'toty', () => 0.5);
  assert.equal(bought.opened, true);
  assert.equal(bought.nextState.coins, start.coins - toty.packCostCoins);
  assert.ok(toty.featuredCards.some((c) => c.templateId === bought.card?.templateId));

  // Refuses cleanly when coins are insufficient
  const broke = { ...bought.nextState, coins: 100 };
  const refused = buyAndOpenEventPack(broke, 'tots', () => 0.5);
  assert.equal(refused.opened, false);
  assert.equal(refused.reason, 'insufficient_coins');
});
