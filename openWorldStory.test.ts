import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLastMatchReportFromOutcome,
  buildMatchAwareDialogue,
  clampOpenWorldPosition,
  getDistrictAtPosition,
  getOpenWorldGroundHeight,
  OPEN_WORLD_DISTRICTS,
  OPEN_WORLD_NPCS,
  worldToMinimap,
} from './openWorldStory';
import { buildBeachStadiumStageConfig } from './clubs';
import { createInitialCareerState } from './progression';
import { createInitialManagerState } from './manager';

test('getDistrictAtPosition resolves all reference districts cleanly including expanded gym & park', () => {
  assert.equal(getDistrictAtPosition(0, -14).id, 'central_stadium');
  assert.equal(getDistrictAtPosition(-46, -10).id, 'street_district');
  assert.equal(getDistrictAtPosition(-72, 34).id, 'beach_district');
  assert.equal(getDistrictAtPosition(46, 34).id, 'grassroots_zone');
  assert.equal(getDistrictAtPosition(52, -38).id, 'academy_mountain');
  assert.equal(getDistrictAtPosition(20, 10).id, 'club_plaza');
  assert.equal(getDistrictAtPosition(-20, 16).id, 'fan_market');
  assert.equal(getDistrictAtPosition(34, -56).id, 'gym_district');
  assert.equal(getDistrictAtPosition(16, 96).id, 'grand_park');
  assert.ok(OPEN_WORLD_DISTRICTS.length >= 9);
  assert.ok(OPEN_WORLD_NPCS.length >= 10);
  assert.ok(OPEN_WORLD_NPCS.every((npc) => (npc.patrolWaypoints?.length ?? 0) >= 3));
});

test('worldToMinimap maps center and edges accurately within canvas bounds', () => {
  const center = worldToMinimap(0, 0, 140);
  assert.equal(center.mx, 70);
  assert.equal(center.my, 70);

  const far = worldToMinimap(500, -500, 140);
  assert.equal(far.mx, 140);
  assert.equal(far.my, 0);
});

test('clampOpenWorldPosition prevents walking into deep ocean while allowing bridge crossing', () => {
  const oceanPos = { x: -94, z: 32 };
  clampOpenWorldPosition(oceanPos);
  assert.equal(oceanPos.x, -82);

  const bridgePos = { x: -64, z: -9 };
  clampOpenWorldPosition(bridgePos);
  assert.equal(bridgePos.x, -64);
  assert.equal(bridgePos.z, -9);

  const insideStadium = { x: 2, z: -24 };
  clampOpenWorldPosition(insideStadium);
  assert.ok(Math.hypot(insideStadium.x, insideStadium.z + 24) >= 12.1);
});

test('buildMatchAwareDialogue reflects exact last match stats and skills', () => {
  const career = createInitialCareerState('أحمد', 'ST');
  const manager = createInitialManagerState();
  const report = buildLastMatchReportFromOutcome({
    mode: 'player',
    stageId: 'zamalek',
    clubNameAr: 'الزمالك',
    opponentNameAr: 'بيراميدز',
    goals: 3,
    theirGoals: 2,
    won: true,
    draw: false,
    matchNumber: 1,
    matchesRequired: 2,
    skillsCompleted: 2,
    skillVariantsUsed: ['rainbow'],
    shotVariantsUsed: ['finesse_r2'],
    teammatePasses: 3,
    gkSaves: 2,
    lastGoalMinute: 90,
    shotsTaken: 5,
    shotsOnTarget: 4,
    coachTrust: 65,
  });

  const plazaTalk = buildMatchAwareDialogue({
    npcId: 'plaza_friends',
    intent: 'talk',
    districtId: 'club_plaza',
    career,
    manager,
    careerMode: 'player',
    lastMatch: report,
  });
  assert.ok(plazaTalk.playerLineAr.includes('90'));
  assert.ok(plazaTalk.npcReplyAr.includes('بيراميدز'));

  const grassrootsTalk = buildMatchAwareDialogue({
    npcId: 'grassroots_friends',
    intent: 'talk',
    districtId: 'grassroots_zone',
    career,
    manager,
    careerMode: 'player',
    lastMatch: report,
  });
  assert.ok(grassrootsTalk.playerLineAr.includes('3-2'));

  const skillShow = buildMatchAwareDialogue({
    npcId: 'street_omar',
    intent: 'skill',
    districtId: 'street_district',
    career,
    manager,
    careerMode: 'player',
    lastMatch: report,
  });
  assert.ok(skillShow.playerLineAr.includes('الرينبو فليك'));

  const coachTalk = buildMatchAwareDialogue({
    npcId: 'academy_marwan',
    intent: 'talk',
    districtId: 'academy_mountain',
    career,
    manager,
    careerMode: 'player',
    lastMatch: report,
  });
  assert.ok(coachTalk.playerLineAr.includes('أساسي'));
});

test('getOpenWorldGroundHeight computes flat hub, coastal bridge ramp/deck, and NE mountain plateau', () => {
  assert.equal(getOpenWorldGroundHeight(0, 6), 0);
  const rampH = getOpenWorldGroundHeight(-37, -9);
  assert.ok(rampH > 1.0 && rampH < 2.2);
  assert.equal(getOpenWorldGroundHeight(-80, -9), 3.2);
  assert.equal(getOpenWorldGroundHeight(100, -80), 6.2);
});

test('beach_match station and Beach Stadium config use beach_sand surface', () => {
  const beachNpc = OPEN_WORLD_NPCS.find((npc) => npc.id === 'beach_ziad');
  assert.ok(beachNpc);
  assert.equal(beachNpc?.actionZoneId, 'beach_match');

  const beachCfg = buildBeachStadiumStageConfig();
  assert.equal(beachCfg.isBeachStadium, true);
  assert.equal(beachCfg.environment.surfaceType, 'beach_sand');
});
