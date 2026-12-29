import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildTwoVTwoGiantStageConfig,
  buildUltimateTeamDraftStageConfig,
  buildUltimateTeamStageConfig,
  STAGES,
} from './clubs';
import { buildMatchTeamRosters } from './elevenVsEleven';
import { createInitialManagerState, buildZlateanStageConfig } from './manager';
import {
  buildCareerOvrProfile,
  buildFutOvrProfile,
  buildManagerOvrProfile,
} from './ovrPower';
import {
  DefenderState,
  FULL_5V5_PITCH_BOUNDS,
  getPitchBounds,
  getPressingDefenderIds,
  selectBestPassTarget,
  TeammateState,
} from './physics';
import { createInitialCareerState } from './progression';
import {
  autoPickRemainingDraft,
  createInitialFutState,
  grantRobertoCarlos127,
  autoBuildBestSquad,
} from './ultimateTeam';

test('Career, Manager, Ultimate Team, and Draft all build 5v5 rosters (1 user + 3 teammates + 1 GK vs 4 + 1)', () => {
  const career = createInitialCareerState();
  const manager = createInitialManagerState();
  const futWithCarlos = autoBuildBestSquad(grantRobertoCarlos127(createInitialFutState()).nextState);
  const draftState = {
    ...futWithCarlos,
    draft: autoPickRemainingDraft(futWithCarlos).draft,
  };

  const careerRosters = buildMatchTeamRosters({
    stage: STAGES[0],
    careerMode: 'player',
    career,
    manager,
    futState: futWithCarlos,
    futMatchKind: 'none',
    ovrProfile: buildCareerOvrProfile(career),
  });
  assert.equal(careerRosters.isElevenVsEleven, true);
  assert.equal(careerRosters.isFiveVsFive, true);
  assert.equal(careerRosters.ourTeamSize, 5);
  assert.equal(careerRosters.opponentTeamSize, 5);
  assert.equal(careerRosters.ourTeammates.length, 3);
  assert.equal(careerRosters.opponents.length, 4);
  assert.ok(careerRosters.userPlayer.nameAr.length > 0);
  assert.ok(careerRosters.ourTeammates.every((m) => m.nameAr.length > 0));
  assert.ok(careerRosters.opponents.every((o) => o.nameAr.length > 0));

  const managerRosters = buildMatchTeamRosters({
    stage: buildZlateanStageConfig(manager),
    careerMode: 'manager',
    career,
    manager,
    futState: futWithCarlos,
    futMatchKind: 'none',
    ovrProfile: buildManagerOvrProfile(manager),
  });
  assert.equal(managerRosters.isElevenVsEleven, true);
  assert.equal(managerRosters.ourTeamSize, 5);
  assert.equal(managerRosters.opponentTeamSize, 5);
  assert.equal(managerRosters.ourTeammates.length, 3);
  assert.equal(managerRosters.opponents.length, 4);

  const futRosters = buildMatchTeamRosters({
    stage: buildUltimateTeamStageConfig(120),
    careerMode: 'manager',
    career,
    manager,
    futState: futWithCarlos,
    futMatchKind: 'squad',
    ovrProfile: buildFutOvrProfile(futWithCarlos, 'squad'),
  });
  assert.equal(futRosters.isElevenVsEleven, true);
  assert.equal(futRosters.ourTeamSize, 5);
  assert.equal(futRosters.opponentTeamSize, 5);
  assert.equal(futRosters.ourTeammates.length, 3);
  assert.equal(futRosters.opponents.length, 4);
  const allOurNames = [futRosters.userPlayer.nameAr, ...futRosters.ourTeammates.map((m) => m.nameAr)];
  assert.ok(allOurNames.some((n) => n.includes('روبرتو كارلوس')));

  const draftRosters = buildMatchTeamRosters({
    stage: buildUltimateTeamDraftStageConfig(123, 1),
    careerMode: 'manager',
    career,
    manager,
    futState: draftState,
    futMatchKind: 'draft',
    ovrProfile: buildFutOvrProfile(draftState, 'draft'),
  });
  assert.equal(draftRosters.isElevenVsEleven, true);
  assert.equal(draftRosters.ourTeamSize, 5);
  assert.equal(draftRosters.opponentTeamSize, 5);
  assert.equal(draftRosters.ourTeammates.length, 3);
  assert.equal(draftRosters.opponents.length, 4);
});

test('2v2 Giant stage stays 2v2 outfielders and getPitchBounds(false, true) returns FULL_5V5_PITCH_BOUNDS', () => {
  const career = createInitialCareerState();
  const manager = createInitialManagerState();
  const futState = createInitialFutState();

  const giantStage = buildTwoVTwoGiantStageConfig(false);
  const giantRosters = buildMatchTeamRosters({
    stage: giantStage,
    careerMode: 'player',
    career,
    manager,
    futState,
    futMatchKind: 'none',
    ovrProfile: buildCareerOvrProfile(career),
  });

  assert.equal(giantRosters.isElevenVsEleven, false);
  assert.equal(giantRosters.ourTeammates.length, 1);
  assert.equal(giantRosters.opponents.length, 2);

  const bounds5v5 = getPitchBounds(false, true);
  assert.deepEqual(bounds5v5, FULL_5V5_PITCH_BOUNDS);
  assert.ok(bounds5v5.halfWidth >= 16);
  assert.ok(bounds5v5.halfLength >= 26);
});

test('selectBestPassTarget picks teammate aligned with aimYaw and getPressingDefenderIds caps pressers at 2', () => {
  const fromPos = { x: 0, y: 0, z: 10 };
  const mates: TeammateState[] = [
    { id: 1, nameAr: 'خلف', pos: { x: 0, y: 0, z: 22 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, hasBall: false, holdTimer: 0 },
    { id: 2, nameAr: 'يمين', pos: { x: 12, y: 0, z: 8 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, hasBall: false, holdTimer: 0 },
    { id: 3, nameAr: 'أمام', pos: { x: 0.5, y: 0, z: -2 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, hasBall: false, holdTimer: 0 },
  ];

  // yaw = 0 points straight along -Z toward goalZAttack
  const best = selectBestPassTarget(fromPos, 0, mates);
  assert.equal(best?.nameAr, 'أمام');

  const defenders: DefenderState[] = Array.from({ length: 10 }, (_, idx) => ({
    id: idx + 1,
    archetype: 'chaser',
    pos: { x: idx * 3, y: 0, z: idx * 3 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: Math.PI,
    stunTimer: 0,
    windupTimer: 0,
    lungeTimer: 0,
    homePos: { x: idx * 3, y: 0, z: idx * 3 },
    hitFlashTimer: 0,
  }));

  const pressing = getPressingDefenderIds(defenders, { x: 0, y: 0, z: 0 }, 2);
  assert.equal(pressing.size, 2);
  assert.equal(pressing.has(1), true);
  assert.equal(pressing.has(2), true);
  assert.equal(pressing.has(10), false);
});
