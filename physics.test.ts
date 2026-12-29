import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attemptNutmegSkill,
  BALL_RADIUS,
  BallState,
  clampPlayerPosition,
  computeGroundPassVelocity,
  computeShotVelocity,
  computeThroughBallVelocity,
  DefenderState,
  GOAL_Z,
  GoalkeeperState,
  PITCH_HALF_WIDTH,
  stepBallPhysics,
  stepDefender,
  stepGoalkeeper,
  stepTeammate,
  TeammateState,
} from './physics';

test('shot toward open goal crosses goal line and triggers scored event', () => {
  const ball: BallState = {
    pos: { x: 0, y: BALL_RADIUS, z: GOAL_Z + 4 },
    vel: computeShotVelocity(0, 0.05, 0.9, 16, 30, 0, 0),
    spin: 0,
    owner: 'loose',
    shotActive: true,
    resetTimer: 0,
  };
  // Place keeper away on the right post
  const gk: GoalkeeperState = {
    pos: { x: 2.3, y: 0, z: GOAL_Z + 0.45 },
    targetX: 2.3,
    diveOffset: 0,
    diveTimer: 0,
  };

  let scored = false;
  for (let i = 0; i < 40; i++) {
    const events = stepBallPhysics(ball, gk, 1 / 60, false);
    if (events.scored) {
      scored = true;
      break;
    }
  }
  assert.equal(scored, true);
});

test('goalkeeper positioned directly in front of shot saves the ball', () => {
  const ball: BallState = {
    pos: { x: 0, y: 0.9, z: GOAL_Z + 1.5 },
    vel: { x: 0, y: 0.5, z: -18 },
    spin: 0,
    owner: 'loose',
    shotActive: true,
    resetTimer: 0,
  };
  const gk: GoalkeeperState = {
    pos: { x: 0, y: 0, z: GOAL_Z + 0.45 },
    targetX: 0,
    diveOffset: 0,
    diveTimer: 0,
  };

  let saved = false;
  for (let i = 0; i < 20; i++) {
    const events = stepBallPhysics(ball, gk, 1 / 60, false);
    if (events.saved) {
      saved = true;
      break;
    }
  }
  assert.equal(saved, true);
  assert.ok(ball.vel.z > 0);
});

test('cage wall rebounds keep ball inside pitch bounds', () => {
  const ball: BallState = {
    pos: { x: PITCH_HALF_WIDTH - 0.1, y: 0.5, z: 0 },
    vel: { x: 10, y: 0, z: 0 },
    spin: 0,
    owner: 'loose',
    shotActive: false,
    resetTimer: 0,
  };
  const gk: GoalkeeperState = {
    pos: { x: 0, y: 0, z: GOAL_Z + 0.45 },
    targetX: 0,
    diveOffset: 0,
    diveTimer: 0,
  };

  const events = stepBallPhysics(ball, gk, 1 / 60, false);
  assert.equal(events.wallRebound, true);
  assert.ok(ball.vel.x < 0);
  assert.ok(ball.pos.x <= PITCH_HALF_WIDTH - BALL_RADIUS + 0.001);
});

test('3 defender archetypes exhibit distinct behaviors and nutmeg skill stuns nearby defenders', () => {
  const chaser: DefenderState = {
    id: 1,
    archetype: 'chaser',
    pos: { x: 2, y: 0, z: 5 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    stunTimer: 0,
    windupTimer: 0,
    lungeTimer: 0,
    homePos: { x: 2, y: 0, z: 5 },
    hitFlashTimer: 0,
  };
  const interceptor: DefenderState = {
    id: 2,
    archetype: 'interceptor',
    pos: { x: -4, y: 0, z: -8 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    stunTimer: 0,
    windupTimer: 0,
    lungeTimer: 0,
    homePos: { x: -4, y: 0, z: -8 },
    hitFlashTimer: 0,
  };
  const tackler: DefenderState = {
    id: 3,
    archetype: 'tackler',
    pos: { x: 0.5, y: 0, z: 1.5 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    stunTimer: 0,
    windupTimer: 0,
    lungeTimer: 0,
    homePos: { x: 0.5, y: 0, z: 1.5 },
    hitFlashTimer: 0,
  };

  const playerPos = { x: 0, y: 0, z: 4 };
  const ballPos = { x: 0, y: 0.22, z: 3 };

  const tacklerRes = stepDefender(tackler, playerPos, ballPos, 5, 1 / 60, true);
  assert.equal(tacklerRes.windupStarted, true);
  assert.ok(tackler.windupTimer > 0);

  stepDefender(chaser, playerPos, ballPos, 5, 1 / 60, true);
  stepDefender(interceptor, playerPos, ballPos, 5, 1 / 60, true);
  // Interceptor moves closer toward central shooting lane (x -> 0)
  assert.ok(Math.abs(interceptor.pos.x) < 4);

  // Nutmeg stuns close defenders (chaser & tackler are within 3m)
  const nutmeg = attemptNutmegSkill(playerPos, 0, [chaser, interceptor, tackler], 3.2);
  assert.equal(nutmeg.stunnedCount, 2);
  assert.ok(chaser.stunTimer > 1.5);
  assert.ok(tackler.stunTimer > 1.5);
  assert.equal(interceptor.stunTimer, 0);
});

test('goalkeeper tracks ball trajectory and clampPlayerPosition respects bounds', () => {
  const gk: GoalkeeperState = {
    pos: { x: 0, y: 0, z: GOAL_Z + 0.45 },
    targetX: 0,
    diveOffset: 0,
    diveTimer: 0,
  };
  const ball: BallState = {
    pos: { x: 1.8, y: 0.6, z: -14 },
    vel: { x: 0.5, y: 0, z: -15 },
    spin: 0,
    owner: 'loose',
    shotActive: true,
    resetTimer: 0,
  };
  stepGoalkeeper(gk, ball, { x: 0, y: 0, z: 0 }, 5, 0.2);
  assert.ok(gk.pos.x > 0.5);

  const p = { x: 50, y: 0, z: -50 };
  clampPlayerPosition(p);
  assert.ok(p.x < PITCH_HALF_WIDTH);
  assert.ok(p.z > GOAL_Z);
});

test('ground pass reaches teammate and triggers return one-two pass; through ball launches forward', () => {
  const playerPos = { x: 0, y: 0, z: 8 };
  const mate: TeammateState = {
    pos: { x: -4, y: 0, z: 3 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    hasBall: false,
    holdTimer: 0,
  };
  const passVel = computeGroundPassVelocity(playerPos, mate.pos);
  assert.ok(passVel.x < 0);
  assert.ok(passVel.z < 0);

  const ball: BallState = {
    pos: { x: -3.8, y: BALL_RADIUS, z: 3.1 },
    vel: passVel,
    spin: 0,
    owner: 'loose',
    shotActive: false,
    resetTimer: 2,
  };
  const catchStep = stepTeammate(mate, playerPos, ball, 1 / 60);
  assert.equal(catchStep.caughtPass, true);
  assert.equal(mate.hasBall, true);

  const returnStep = stepTeammate(mate, playerPos, ball, 0.9);
  assert.equal(returnStep.returnedPassToPlayer, true);
  assert.equal(ball.owner, 'loose');
  assert.ok(ball.vel.x > 0);

  const throughVel = computeThroughBallVelocity(playerPos, 0, mate.pos);
  assert.ok(throughVel.z < -8);
  assert.ok(throughVel.y > 2);
});

test('two-goal physics supports ourGk saves, opponent goals, shot variants, and teammate pass-on-demand', async () => {
  const {
    GOAL_Z_DEFEND,
    commandTeammatePassToPlayer,
    getDifficultyModifiers,
  } = await import('./physics');

  // Difficulty multipliers scale monotonically
  const easy = getDifficultyModifiers('easy');
  const leg = getDifficultyModifiers('legendary');
  assert.ok(leg.defenderSpeedMul > easy.defenderSpeedMul);
  assert.ok(leg.gkReactionMul > easy.gkReactionMul);

  // Power vs Lob shot velocity profiles
  const powerVel = computeShotVelocity(0, 0, 0.7, 16, 30, 0, 0, 'power');
  const lobVel = computeShotVelocity(0, 0, 0.7, 16, 30, 0, 0, 'lob');
  assert.ok(Math.abs(powerVel.z) > Math.abs(lobVel.z));
  assert.ok(lobVel.y > powerVel.y);

  // Opponent shot toward GOAL_Z_DEFEND can be saved by ourGk
  const gk: GoalkeeperState = {
    pos: { x: 2.5, y: 0, z: -20.05 },
    targetX: 2.5,
    diveOffset: 0,
    diveTimer: 0,
  };
  const ourGk: GoalkeeperState = {
    pos: { x: 0, y: 0, z: GOAL_Z_DEFEND - 0.45 },
    targetX: 0,
    diveOffset: 0,
    diveTimer: 0,
  };
  const shotAtUs: BallState = {
    pos: { x: 0, y: 0.9, z: GOAL_Z_DEFEND - 1.2 },
    vel: { x: 0, y: 0.2, z: 16 },
    spin: 0,
    owner: 'loose',
    shotActive: true,
    resetTimer: 0,
  };
  let ourSaved = false;
  for (let i = 0; i < 20; i++) {
    const ev = stepBallPhysics(shotAtUs, gk, 1 / 60, false, ourGk);
    if (ev.ourGkSaved) {
      ourSaved = true;
      break;
    }
  }
  assert.equal(ourSaved, true);

  // Opponent scores when ourGk is far out of position
  ourGk.pos.x = 2.4;
  const openShotAtUs: BallState = {
    pos: { x: 0, y: 0.8, z: GOAL_Z_DEFEND - 0.8 },
    vel: { x: 0, y: 0, z: 18 },
    spin: 0,
    owner: 'loose',
    shotActive: true,
    resetTimer: 0,
  };
  let conceded = false;
  for (let i = 0; i < 20; i++) {
    const ev = stepBallPhysics(openShotAtUs, gk, 1 / 60, false, ourGk);
    if (ev.opponentScored) {
      conceded = true;
      break;
    }
  }
  assert.equal(conceded, true);

  // Teammate immediate pass demand
  const mate: TeammateState = {
    pos: { x: -5, y: 0, z: 4 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    hasBall: true,
    holdTimer: 0.8,
  };
  const demandBall: BallState = {
    pos: { x: -5, y: BALL_RADIUS, z: 4.5 },
    vel: { x: 0, y: 0, z: 0 },
    spin: 0,
    owner: 'resetting',
    shotActive: false,
    resetTimer: 0,
  };
  const commanded = commandTeammatePassToPlayer(mate, { x: 0, y: 0, z: 10 }, 0, demandBall, 'through');
  assert.equal(commanded, true);
  assert.equal(mate.hasBall, false);
  assert.equal(demandBall.owner, 'loose');

  // Step 10 frames: teammate must NOT re-catch its own pass!
  for (let i = 0; i < 10; i++) {
    const res = stepTeammate(mate, { x: 0, y: 0, z: 10 }, demandBall, 1 / 60);
    assert.equal(res.caughtPass, false);
    assert.equal(mate.hasBall, false);
  }
});

test('weekly legendary powers guarantee Power Shot (W1), Ertugrul Curve (W2), and GK Helpless (W4)', () => {
  const makeGk = (): GoalkeeperState => ({
    pos: { x: 0, y: 0, z: GOAL_Z + 0.45 },
    targetX: 0,
    diveOffset: 0,
    diveTimer: 0,
  });

  // Week 1: Guaranteed Power Shot scores right past centered GK
  const w1Ball: BallState = {
    pos: { x: 0, y: 0.5, z: GOAL_Z + 5 },
    vel: { x: 0, y: 0.4, z: -26 },
    spin: 0,
    owner: 'loose',
    shotActive: true,
    shotTeam: 'our',
    shotVariant: 'power',
    resetTimer: 0,
  };
  let w1Scored = false;
  const gk1 = makeGk();
  for (let i = 0; i < 40; i++) {
    const ev = stepBallPhysics(w1Ball, gk1, 1 / 60, false, undefined, 'guaranteed_power_shot');
    if (ev.scored) {
      w1Scored = true;
      break;
    }
  }
  assert.equal(w1Scored, true);

  // Week 2: Ertugrul curve shot bends dramatically and scores 100%
  const w2Ball: BallState = {
    pos: { x: -1.0, y: 0.6, z: GOAL_Z + 8 },
    vel: { x: -4.0, y: 0.8, z: -20 },
    spin: 0,
    owner: 'loose',
    shotActive: true,
    shotTeam: 'our',
    shotVariant: 'normal',
    resetTimer: 0,
  };
  let w2Scored = false;
  const gk2 = makeGk();
  for (let i = 0; i < 60; i++) {
    const ev = stepBallPhysics(w2Ball, gk2, 1 / 60, false, undefined, 'ertugrul_curve_shot');
    if (ev.scored) {
      w2Scored = true;
      break;
    }
  }
  assert.equal(w2Scored, true);

  // Week 4: GK helpless allows even straight shot through center
  const w4Ball: BallState = {
    pos: { x: 0, y: 0.8, z: GOAL_Z + 2 },
    vel: { x: 0, y: 0.3, z: -20 },
    spin: 0,
    owner: 'loose',
    shotActive: true,
    shotTeam: 'our',
    shotVariant: 'normal',
    resetTimer: 0,
  };
  let w4Scored = false;
  const gk4 = makeGk();
  for (let i = 0; i < 30; i++) {
    const ev = stepBallPhysics(w4Ball, gk4, 1 / 60, false, undefined, 'gk_helpless');
    assert.equal(ev.saved, false);
    if (ev.scored) {
      w4Scored = true;
      break;
    }
  }
  assert.equal(w4Scored, true);
});

test('GIANT_PITCH_BOUNDS scales clamping, goal scoring, teammate stride, and 2v2 Giant stage uses 2 outfield defenders', async () => {
  const {
    GIANT_PITCH_BOUNDS,
    getPitchBounds,
    commandTeammatePassToPlayer: cmdPass,
  } = await import('./physics');
  const { buildTwoVTwoGiantStageConfig } = await import('./clubs');

  const giant = getPitchBounds(true);
  assert.equal(giant.halfWidth, GIANT_PITCH_BOUNDS.halfWidth);
  assert.equal(giant.halfLength, GIANT_PITCH_BOUNDS.halfLength);
  assert.ok(giant.halfWidth >= 27);
  assert.ok(giant.halfLength >= 44);

  // Clamping allows giant bounds without shrinking back to 13.5x21
  const pos = { x: 24, y: 0, z: -38 };
  clampPlayerPosition(pos, giant);
  assert.equal(pos.x, 24);
  assert.equal(pos.z, -38);

  const farPos = { x: 90, y: 0, z: -90 };
  clampPlayerPosition(farPos, giant);
  assert.ok(farPos.x < giant.halfWidth && farPos.x > 25);
  assert.ok(farPos.z > giant.goalZAttack && farPos.z < -40);

  // Scoring across giant attacking goal (-43.5m)
  const gk: GoalkeeperState = {
    pos: { x: 3.4, y: 0, z: giant.goalZAttack + 0.45 },
    targetX: 3.4,
    diveOffset: 0,
    diveTimer: 0,
  };
  const giantShot: BallState = {
    pos: { x: -1.5, y: 0.8, z: giant.goalZAttack + 3.0 },
    vel: { x: 0, y: 0.4, z: -34 },
    spin: 0,
    owner: 'loose',
    shotActive: true,
    resetTimer: 0,
  };
  let scoredGiant = false;
  for (let i = 0; i < 30; i++) {
    const ev = stepBallPhysics(giantShot, gk, 1 / 60, false, undefined, null, giant);
    if (ev.scored) {
      scoredGiant = true;
      break;
    }
  }
  assert.equal(scoredGiant, true);

  // Teammate spread + pass works on giant pitch
  const mate: TeammateState = {
    pos: { x: -10, y: 0, z: 12 },
    vel: { x: 0, y: 0, z: 0 },
    yaw: 0,
    hasBall: true,
    holdTimer: 0.8,
  };
  const ball: BallState = {
    pos: { x: -10, y: BALL_RADIUS, z: 12 },
    vel: { x: 0, y: 0, z: 0 },
    spin: 0,
    owner: 'resetting',
    shotActive: false,
    resetTimer: 0,
  };
  const passed = cmdPass(mate, { x: 10, y: 0, z: 20 }, 0, ball, 'pass', giant);
  assert.equal(passed, true);
  assert.ok(Math.hypot(ball.vel.x, ball.vel.z) > 19);

  // Stage config has exactly 2 outfield defenders for 2v2
  const stagePlayer = buildTwoVTwoGiantStageConfig(false);
  const stageMgr = buildTwoVTwoGiantStageConfig(true, 'Zlatean MN');
  assert.equal(stagePlayer.isGiantTwoVTwo, true);
  assert.equal(stageMgr.isGiantTwoVTwo, true);
  const outfieldCount =
    stagePlayer.defenders.chaserCount +
    stagePlayer.defenders.interceptorCount +
    stagePlayer.defenders.tacklerCount;
  assert.equal(outfieldCount, 2);
});




