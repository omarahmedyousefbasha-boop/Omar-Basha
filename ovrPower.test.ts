import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialManagerState } from './manager';
import {
  buildCareerOvrProfile,
  buildFutOvrProfile,
  buildManagerOvrProfile,
  getPlayerSpecialPower,
  resolveOvrTier,
} from './ovrPower';
import {
  BallState,
  DEFAULT_PITCH_BOUNDS,
  DefenderState,
  GoalkeeperState,
  stepBallPhysics,
  stepDefender,
  stepTeammate,
  TeammateState,
} from './physics';
import { createInitialCareerState } from './progression';
import { createInitialFutState, grantRobertoCarlos127 } from './ultimateTeam';

test('resolveOvrTier distinguishes low, mid, high, and legend on Career and FUT scales', () => {
  assert.equal(resolveOvrTier(64, 'career'), 'low');
  assert.equal(resolveOvrTier(75, 'career'), 'mid');
  assert.equal(resolveOvrTier(86, 'career'), 'high');
  assert.equal(resolveOvrTier(94, 'career'), 'legend');

  assert.equal(resolveOvrTier(100, 'fut'), 'low');
  assert.equal(resolveOvrTier(108, 'fut'), 'mid');
  assert.equal(resolveOvrTier(118, 'fut'), 'high');
  assert.equal(resolveOvrTier(127, 'fut'), 'legend');
});

test('Low OVR player triggers overhead nameplate, weak attack stats, and high dispossession risk', () => {
  const lowStriker = getPlayerSpecialPower({
    name: 'لاعب ناشئ',
    ovr: 64,
    position: 'ST',
    scale: 'career',
  });
  assert.equal(lowStriker.tier, 'low');
  assert.equal(lowStriker.showOverheadNameplate, true);
  assert.ok(lowStriker.tackleVulnerabilityMul > 1.5);
  assert.ok(lowStriker.shotPowerMul < 0.75);
  assert.ok(lowStriker.shotSpreadMul > 2.2);
  assert.ok(lowStriker.gkSaveRadiusMul > 1.3);

  const lowFutDef = getPlayerSpecialPower({
    name: 'مدافع ضعيف',
    ovr: 100,
    position: 'CB',
    scale: 'fut',
  });
  assert.equal(lowFutDef.tier, 'low');
  assert.equal(lowFutDef.showOverheadNameplate, true);
  assert.ok(lowFutDef.tackleVulnerabilityMul > 1.7);
});

test('High OVR attacker scores cleanly past GK where Low OVR attacker shot gets saved', () => {
  const lowPow = getPlayerSpecialPower({
    name: 'مهاجم ضعيف',
    ovr: 100,
    position: 'ST',
    scale: 'fut',
  });
  const highPow = getPlayerSpecialPower({
    name: 'ماجواير',
    ovr: 124,
    position: 'ST',
    scale: 'fut',
  });

  const makeShotBall = (): BallState => ({
    pos: { x: 1.0, y: 1.0, z: DEFAULT_PITCH_BOUNDS.goalZAttack + 0.65 },
    vel: { x: 0, y: 0, z: -22 },
    owner: 'loose',
    ownerDefenderId: null,
    shotActive: true,
    resetTimer: 2,
    spin: 0,
  });
  const makeGk = (): GoalkeeperState => ({
    pos: { x: 0, y: 0, z: DEFAULT_PITCH_BOUNDS.goalZAttack + 0.45 },
    targetX: 0,
    diveOffset: 0,
    diveTimer: 0,
  });

  const lowRes = stepBallPhysics(
    makeShotBall(),
    makeGk(),
    0.016,
    false,
    null,
    null,
    DEFAULT_PITCH_BOUNDS,
    { gkSaveRadiusMul: lowPow.gkSaveRadiusMul },
  );
  assert.equal(lowRes.saved, true);

  const highRes = stepBallPhysics(
    makeShotBall(),
    makeGk(),
    0.016,
    false,
    null,
    null,
    DEFAULT_PITCH_BOUNDS,
    { gkSaveRadiusMul: highPow.gkSaveRadiusMul },
  );
  assert.equal(highRes.saved, false);
});

test('Low OVR ball carrier is dispossessed at much wider defender distance than High OVR player', () => {
  const lowPow = getPlayerSpecialPower({
    name: 'مبتدئ',
    ovr: 62,
    position: 'ST',
    scale: 'career',
  });
  const highPow = getPlayerSpecialPower({
    name: 'نجم خارق',
    ovr: 94,
    position: 'ST',
    scale: 'career',
  });

  const makeDef = (): DefenderState => ({
    id: 1,
    archetype: 'chaser',
    pos: { x: 0, y: 0, z: 1.15 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    stunTimer: 0,
    windupTimer: 0,
    lungeTimer: 0,
    homePos: { x: 0, y: 0, z: 1.15 },
    hitFlashTimer: 0,
  });
  const playerPos = { x: 0, y: 0, z: 0 };
  const ballPos = { x: 0, y: 0.22, z: -0.2 };

  const lowSteal = stepDefender(
    makeDef(),
    playerPos,
    ballPos,
    2.5,
    0.016,
    true,
    'player',
    null,
    DEFAULT_PITCH_BOUNDS,
    lowPow.tackleVulnerabilityMul,
  );
  assert.equal(lowSteal.tackledPlayer, true);

  const highSteal = stepDefender(
    makeDef(),
    playerPos,
    ballPos,
    2.5,
    0.016,
    true,
    'player',
    null,
    DEFAULT_PITCH_BOUNDS,
    highPow.tackleVulnerabilityMul,
  );
  assert.equal(highSteal.tackledPlayer, false);
});

test('High OVR defender (Roberto Carlos 127 OVR LB) cuts the ball cleanly via proactive interception', () => {
  const robertoPower = getPlayerSpecialPower({
    name: 'روبيرتو كارلوس',
    ovr: 127,
    position: 'LB',
    scale: 'fut',
  });
  assert.equal(robertoPower.tier, 'legend');
  assert.equal(robertoPower.roleCategory, 'defender');
  assert.ok(robertoPower.teammateAutoInterceptRadius >= 2.0);

  const mate: TeammateState = {
    pos: { x: 0, y: 0, z: 1.6 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    hasBall: false,
    holdTimer: 0,
    pressTimer: 0,
    passCooldown: 0,
  };
  const ball: BallState = {
    pos: { x: 0, y: 0.22, z: 0 },
    vel: { x: 0, y: 0, z: 0 },
    owner: 'opponent',
    ownerDefenderId: 1,
    shotActive: false,
    resetTimer: 0,
    spin: 0,
  };

  const mateEvents = stepTeammate(
    mate,
    { x: 3, y: 0, z: 4 },
    ball,
    0.016,
    { x: 0, y: 0, z: 0 },
    DEFAULT_PITCH_BOUNDS,
    {
      autoInterceptRadius: robertoPower.teammateAutoInterceptRadius,
      speedMul: robertoPower.teammatePressSpeedMul,
    },
  );
  assert.equal(mateEvents.stoleFromOpponent, true);
  assert.equal(mate.hasBall, true);
});

test('Mode profile builders produce accurate OVR profiles across Career, Manager, and FUT', () => {
  const career = createInitialCareerState('فارس', 'ST');
  const careerProf = buildCareerOvrProfile(career);
  assert.equal(careerProf.power.tier, 'low');
  assert.equal(careerProf.power.showOverheadNameplate, true);

  const manager = createInitialManagerState();
  const mgrProf = buildManagerOvrProfile(manager);
  assert.ok(mgrProf.teamOvr < 72);
  assert.equal(mgrProf.power.tier, 'low');

  const baseFut = createInitialFutState();
  const { nextState, card } = grantRobertoCarlos127(baseFut);
  assert.ok(card.instanceId);
  assert.equal(card.ovr, 127);
  const withRoberto = {
    ...nextState,
    activeSquad: { ...nextState.activeSquad, LB: card.instanceId },
  };
  const futProf = buildFutOvrProfile(withRoberto, 'squad');
  assert.equal(futProf.defenderOvr, 127);
  assert.equal(futProf.defenderPower.tier, 'legend');
});
