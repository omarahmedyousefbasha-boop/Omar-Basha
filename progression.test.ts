import test from 'node:test';
import assert from 'node:assert/strict';
import { STAGES } from './clubs';
import {
  applyGymWorkoutReward,
  applyStoryChoice,
  calculateOverallRating,
  canUpgradeSkill,
  createInitialCareerState,
  evaluateBookingMatchOutcome,
  evaluateMatchOutcome,
  formatEuro,
  getActiveOpponent,
  getActiveStage,
  getCurrentMatchNumber,
  getPhysicsModifiers,
  markIntroSeen,
  selectPlayerPosition,
  transferToWorldClub,
  updateLockerCustomization,
  upgradeSkill,
} from './progression';
import { WORLD_CLUBS } from './worldClubs';

test('career starts at Zamalek trial (1 match) followed by 10-match seasons across 5 clubs up to Barcelona', () => {
  const career = createInitialCareerState();
  assert.equal(career.currentStageIndex, 0);
  assert.equal(career.introSeen, false);
  assert.equal(career.position, 'ST');
  assert.equal(STAGES[0].clubId, 'zamalek');
  assert.equal(STAGES[0].matchesRequired, 1);
  assert.equal(STAGES[STAGES.length - 1].clubId, 'barcelona');
  for (let i = 1; i < STAGES.length; i++) {
    assert.equal(STAGES[i].matchesRequired, 10);
  }
  const clubIds = new Set(STAGES.map((s) => s.clubId));
  assert.deepEqual(
    [...clubIds],
    ['zamalek', 'celtic', 'milan', 'valencia', 'barcelona'],
  );
  for (const s of STAGES) {
    assert.equal(s.targetGoals, 1);
    if (!s.isTrial) {
      assert.equal(s.durationSec, 150);
    }
  }
});

test('world clubs include English Premier League, La Liga, Ligue 1, and Egyptian Premier League', () => {
  const leagues = new Set(WORLD_CLUBS.map((c) => c.leagueId));
  assert.deepEqual([...leagues].sort(), ['egypt', 'england', 'france', 'spain']);
  assert.ok(WORLD_CLUBS.some((c) => c.id === 'pl-liverpool'));
  assert.ok(WORLD_CLUBS.some((c) => c.id === 'es-real-madrid'));
  assert.ok(WORLD_CLUBS.some((c) => c.id === 'fr-psg'));
  assert.ok(WORLD_CLUBS.some((c) => c.id === 'eg-zamalek'));
});

test('selecting playing position updates role and starting skill bonuses', () => {
  const career = createInitialCareerState();
  const lw = selectPlayerPosition(career, 'LW');
  assert.equal(lw.position, 'LW');
  assert.equal(lw.skills.pace, 4);
  assert.equal(lw.skills.dribbling, 3);

  const cam = selectPlayerPosition(lw, 'CAM');
  assert.equal(cam.position, 'CAM');
  assert.equal(cam.skills.dribbling, 4);
});

test('upgrading skills deducts skill points and increases OVR and physics modifiers', () => {
  const career = createInitialCareerState();
  const initialOvr = calculateOverallRating(career.skills);
  const initialMods = getPhysicsModifiers(career.skills);

  assert.equal(canUpgradeSkill(career, 'pace'), true);
  const upgraded = upgradeSkill(career, 'pace');
  assert.equal(upgraded.skills.pace, career.skills.pace + 1);
  assert.equal(upgraded.skillPoints, 1);

  const upgradedTwice = upgradeSkill(upgraded, 'dribbling');
  assert.equal(upgradedTwice.skills.dribbling, career.skills.dribbling + 1);
  assert.equal(upgradedTwice.skillPoints, 0);
  assert.equal(canUpgradeSkill(upgradedTwice, 'shooting'), false);

  const nextOvr = calculateOverallRating(upgradedTwice.skills);
  const nextMods = getPhysicsModifiers(upgradedTwice.skills);
  assert.ok(nextOvr > initialOvr);
  assert.ok(nextMods.nutmegRadius > initialMods.nutmegRadius);
  assert.ok(nextMods.sprintSpeed > initialMods.sprintSpeed);
});

test('story choice applies once and awards effects without duplication', () => {
  const career = createInitialCareerState();
  const stage = STAGES[0];
  const choice = stage.story.choices[0];

  const afterOnce = applyStoryChoice(career, stage.id, choice);
  assert.equal(afterOnce.resolvedStories[stage.id], choice.id);
  assert.ok(afterOnce.skillPoints > career.skillPoints);

  const afterTwice = applyStoryChoice(afterOnce, stage.id, choice);
  assert.deepEqual(afterTwice, afterOnce);
});

test('evaluating Zamalek trial unlocks Zamalek First Team; Zamalek First Team requires 10 wins to unlock Celtic', () => {
  let career = createInitialCareerState();
  const trial = STAGES[0];
  const trialWin = evaluateMatchOutcome(career, trial, {
    goals: 1,
    skillsCompleted: 1,
    shotsTaken: 2,
    shotsOnTarget: 2,
    possessionsLost: 0,
    timeUsed: 35,
    abortedByTackles: false,
  });

  assert.equal(trialWin.summary.won, true);
  assert.equal(trialWin.summary.seasonCompleted, true);
  assert.equal(trialWin.summary.unlockedNextStage, true);
  assert.equal(trialWin.nextCareer.highestUnlockedStage, 1);

  career = { ...trialWin.nextCareer, currentStageIndex: 1 };
  const zamalekFirst = STAGES[1];

  // Conceding >= goals loses non-trial match
  const tiedRes = evaluateMatchOutcome(career, zamalekFirst, {
    goals: 1,
    theirGoals: 1,
    skillsCompleted: 1,
    shotsTaken: 2,
    shotsOnTarget: 1,
    possessionsLost: 0,
    timeUsed: 150,
    abortedByTackles: false,
  });
  assert.equal(tiedRes.summary.won, false);
  assert.equal(tiedRes.summary.draw, true);

  // Play 9 wins — should stay at highestUnlockedStage === 1 and increment match counter 1..9
  for (let m = 1; m <= 9; m++) {
    assert.equal(getCurrentMatchNumber(career, zamalekFirst), m);
    const opp = getActiveOpponent(zamalekFirst, m);
    assert.ok(opp.nameAr.length > 0);
    const res = evaluateMatchOutcome(career, zamalekFirst, {
      goals: 1,
      theirGoals: 0,
      skillsCompleted: 0,
      shotsTaken: 1,
      shotsOnTarget: 1,
      possessionsLost: 1,
      timeUsed: 150,
      abortedByTackles: false,
    });
    career = res.nextCareer;
    assert.equal(res.summary.won, true);
    assert.equal(res.summary.matchNumber, m);
    assert.equal(res.summary.seasonCompleted, false);
    assert.equal(res.summary.unlockedNextStage, false);
    assert.equal(career.highestUnlockedStage, 1);
  }

  // 10th win completes season and unlocks Celtic (stageIndex 2)
  assert.equal(getCurrentMatchNumber(career, zamalekFirst), 10);
  const tenth = evaluateMatchOutcome(career, zamalekFirst, {
    goals: 2,
    theirGoals: 1,
    skillsCompleted: 1,
    shotsTaken: 2,
    shotsOnTarget: 1,
    possessionsLost: 0,
    timeUsed: 150,
    abortedByTackles: false,
  });
  assert.equal(tenth.summary.seasonCompleted, true);
  assert.equal(tenth.summary.unlockedNextStage, true);
  assert.equal(tenth.nextCareer.highestUnlockedStage, 2);
  assert.ok(tenth.nextCareer.trophies.length >= 1);
});

test('completing Barcelona 10th match unlocks world transfer market across 4 leagues', () => {
  let career = createInitialCareerState();
  career = {
    ...career,
    currentStageIndex: 5,
    highestUnlockedStage: 5,
    stageMatchProgress: { barcelona: 9 },
  };
  const barca = STAGES[5];
  const finalWin = evaluateMatchOutcome(career, barca, {
    goals: 1,
    skillsCompleted: 3,
    shotsTaken: 2,
    shotsOnTarget: 2,
    possessionsLost: 0,
    timeUsed: 50,
    abortedByTackles: false,
  });

  assert.equal(finalWin.summary.finishedBarcelona, true);
  assert.equal(finalWin.summary.unlockedWorldTransfer, true);
  assert.equal(finalWin.nextCareer.unlockedWorldTransfer, true);

  const transferred = transferToWorldClub(finalWin.nextCareer, 'pl-liverpool');
  assert.equal(transferred.selectedWorldClubId, 'pl-liverpool');
  const activeStage = getActiveStage(transferred);
  assert.equal(activeStage.clubNameAr, 'ليفربول');
  assert.equal(activeStage.matchesRequired, 10);
});

test('locker customization and intro marking update player profile cleanly', () => {
  const career = markIntroSeen(createInitialCareerState(), 'يوسف صلاح', 'CAM');
  assert.equal(career.introSeen, true);
  assert.equal(career.playerName, 'يوسف صلاح');
  assert.equal(career.position, 'CAM');

  const customized = updateLockerCustomization(career, {
    jerseyNumber: 7,
    bootColor: '#EF4444',
  });
  assert.equal(customized.jerseyNumber, 7);
  assert.equal(customized.bootColor, '#EF4444');
});

test('evaluating defeated match grants 1 training skill point and does not advance match counter', () => {
  const career = createInitialCareerState();
  const stage = STAGES[1];
  const { nextCareer, summary } = evaluateMatchOutcome(career, stage, {
    goals: 1,
    skillsCompleted: 0,
    shotsTaken: 3,
    shotsOnTarget: 1,
    possessionsLost: 10,
    timeUsed: 95,
    abortedByTackles: true,
  });

  assert.equal(summary.won, false);
  assert.equal(summary.skillPointsEarned, 1);
  assert.equal(nextCareer.stageMatchProgress[stage.id] ?? 0, 0);
  assert.equal(nextCareer.skillPoints, career.skillPoints + 1);
});

test('gym workout grants skill point and raises player form', () => {
  const career = createInitialCareerState();
  const { nextCareer, skillPointsGained, boostedStatAr } = applyGymWorkoutReward(
    career,
    'dumbbells',
  );
  assert.equal(skillPointsGained, 1);
  assert.equal(nextCareer.skillPoints, career.skillPoints + 1);
  assert.ok(nextCareer.form > career.form);
  assert.ok(boostedStatAr.length > 0);
});

test('winning booked friends match grants skill point and transfers to next club', () => {
  const career = createInitialCareerState();
  const booking = {
    pitchId: 'street_cage' as const,
    pitchNameAr: 'ملاعب الشوارع',
    friendNpcId: 'street_omar',
    friendTeamNameAr: 'فريق أبطال الشوارع',
    opponentTeamNameAr: 'تحدي المقهى',
    durationSec: 60,
  };
  const winOutcome = evaluateBookingMatchOutcome(career, booking, {
    goals: 3,
    theirGoals: 1,
    skillsCompleted: 2,
    shotsTaken: 4,
    shotsOnTarget: 3,
    possessionsLost: 0,
    timeUsed: 55,
    abortedByTackles: false,
  });
  assert.equal(winOutcome.summary.won, true);
  assert.equal(winOutcome.summary.skillPointsEarned, 2);
  assert.equal(winOutcome.nextCareer.currentStageIndex, 1);
  assert.equal(winOutcome.nextCareer.highestUnlockedStage, 1);
  assert.equal(winOutcome.promotedToClubNameAr, STAGES[1].clubNameAr);

  const lossOutcome = evaluateBookingMatchOutcome(career, booking, {
    goals: 0,
    theirGoals: 2,
    skillsCompleted: 0,
    shotsTaken: 2,
    shotsOnTarget: 0,
    possessionsLost: 2,
    timeUsed: 60,
    abortedByTackles: false,
  });
  assert.equal(lossOutcome.summary.won, false);
  assert.equal(lossOutcome.nextCareer.currentStageIndex, 0);
  assert.equal(lossOutcome.promotedToClubNameAr, null);
});

test('formatEuro formats K and M cleanly', () => {
  assert.equal(formatEuro(75000), '€75K');
  assert.equal(formatEuro(85000000), '€85.0M');
});
