import {
  DifficultyLevel,
  PassVariant,
  ShotVariant,
  SkillVariant,
  WeeklyPowerId,
} from './types';

export const PITCH_HALF_WIDTH = 13.5;
export const PITCH_HALF_LENGTH = 21.0;
export const GOAL_Z_ATTACK = -PITCH_HALF_LENGTH + 0.5; // -20.5 (Opponent goal we attack)
export const GOAL_Z_DEFEND = PITCH_HALF_LENGTH - 0.5; // +20.5 (Our goal we defend)
export const GOAL_Z = GOAL_Z_ATTACK;
export const GOAL_HALF_WIDTH = 2.85;
export const GOAL_HEIGHT = 2.45;
export const POST_RADIUS = 0.08;
export const BALL_RADIUS = 0.22;
export const PLAYER_EYE_HEIGHT = 1.65;
export const PLAYER_RADIUS = 0.45;

export interface PitchBounds {
  halfWidth: number;
  halfLength: number;
  goalZAttack: number;
  goalZDefend: number;
  goalHalfWidth: number;
  goalHeight: number;
}

export const DEFAULT_PITCH_BOUNDS: PitchBounds = {
  halfWidth: PITCH_HALF_WIDTH,
  halfLength: PITCH_HALF_LENGTH,
  goalZAttack: GOAL_Z_ATTACK,
  goalZDefend: GOAL_Z_DEFEND,
  goalHalfWidth: GOAL_HALF_WIDTH,
  goalHeight: GOAL_HEIGHT,
};

export const FULL_5V5_PITCH_BOUNDS: PitchBounds = {
  halfWidth: 16.5,
  halfLength: 27.0,
  goalZAttack: -26.5,
  goalZDefend: 26.5,
  goalHalfWidth: 3.15,
  goalHeight: 2.55,
};

export const FULL_11V11_PITCH_BOUNDS: PitchBounds = {
  halfWidth: 22.0,
  halfLength: 35.0,
  goalZAttack: -34.5,
  goalZDefend: 34.5,
  goalHalfWidth: 3.6,
  goalHeight: 2.65,
};

export const GIANT_PITCH_BOUNDS: PitchBounds = {
  halfWidth: 27.0,
  halfLength: 44.0,
  goalZAttack: -43.5,
  goalZDefend: 43.5,
  goalHalfWidth: 4.1,
  goalHeight: 2.75,
};

export function getPitchBounds(
  isGiant?: boolean,
  isFiveVsFive?: boolean,
): PitchBounds {
  if (isGiant) return GIANT_PITCH_BOUNDS;
  if (isFiveVsFive) return FULL_5V5_PITCH_BOUNDS;
  return DEFAULT_PITCH_BOUNDS;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface BallState {
  pos: Vec3;
  vel: Vec3;
  spin: number; // lateral curve acceleration for Finesse R2 shots
  owner: 'player' | 'opponent' | 'loose' | 'resetting';
  ownerDefenderId?: number | null;
  shotActive: boolean;
  shotTeam?: 'our' | 'their';
  shotVariant?: ShotVariant;
  ertugrulPhase?: number;
  resetTimer: number;
}

export type DefenderArchetype = 'chaser' | 'interceptor' | 'tackler';

export interface DefenderState {
  id: number;
  archetype: DefenderArchetype;
  pos: Vec3;
  vel: Vec3;
  yaw: number;
  stunTimer: number;
  windupTimer: number;
  lungeTimer: number;
  homePos: Vec3;
  hitFlashTimer: number;
  shootCooldown?: number;
  nameAr?: string;
  ovr?: number;
}

export interface GoalkeeperState {
  pos: Vec3;
  targetX: number;
  diveOffset: number;
  diveTimer: number;
  rushTimer?: number;
}

export interface TeammateState {
  id?: number;
  pos: Vec3;
  vel: Vec3;
  yaw: number;
  hasBall: boolean;
  holdTimer: number;
  pressTimer?: number;
  passCooldown?: number;
  homePos?: Vec3;
  roleCategory?: 'attacker' | 'defender' | 'midfielder';
  autoInterceptRadius?: number;
  pressSpeedMul?: number;
  nameAr?: string;
  ovr?: number;
}

export interface BallStepEvents {
  scored: boolean;
  opponentScored: boolean;
  saved: boolean;
  ourGkSaved: boolean;
  hitPost: boolean;
  bouncedFloor: boolean;
  wallRebound: boolean;
}

export interface DifficultyModifiers {
  defenderSpeedMul: number;
  gkReactionMul: number;
  opponentShotFrequency: number;
  opponentShotAccuracy: number;
  tackleRangeMul: number;
}

export function getDifficultyModifiers(
  difficulty: DifficultyLevel = 'medium',
): DifficultyModifiers {
  switch (difficulty) {
    case 'easy':
      return {
        defenderSpeedMul: 0.78,
        gkReactionMul: 0.72,
        opponentShotFrequency: 0.65,
        opponentShotAccuracy: 0.6,
        tackleRangeMul: 0.85,
      };
    case 'hard':
      return {
        defenderSpeedMul: 1.18,
        gkReactionMul: 1.22,
        opponentShotFrequency: 1.25,
        opponentShotAccuracy: 1.25,
        tackleRangeMul: 1.1,
      };
    case 'legendary':
      return {
        defenderSpeedMul: 1.34,
        gkReactionMul: 1.4,
        opponentShotFrequency: 1.5,
        opponentShotAccuracy: 1.45,
        tackleRangeMul: 1.2,
      };
    case 'medium':
    default:
      return {
        defenderSpeedMul: 1.0,
        gkReactionMul: 1.0,
        opponentShotFrequency: 1.0,
        opponentShotAccuracy: 1.0,
        tackleRangeMul: 1.0,
      };
  }
}

export function clampPlayerPosition(
  pos: Vec3,
  bounds: PitchBounds = DEFAULT_PITCH_BOUNDS,
): void {
  const margin = 0.75;
  pos.x = Math.max(
    -bounds.halfWidth + margin,
    Math.min(bounds.halfWidth - margin, pos.x),
  );
  pos.z = Math.max(
    bounds.goalZAttack + 1.4,
    Math.min(bounds.goalZDefend - 1.4, pos.z),
  );
}

export function computeForwardVector(yaw: number): { x: number; z: number } {
  return {
    x: -Math.sin(yaw),
    z: -Math.cos(yaw),
  };
}

export function computeGroundPassVelocity(
  fromPos: Vec3,
  targetPos: Vec3,
  passSpeed = 16.5,
  variant: PassVariant = 'ground',
): Vec3 {
  const dx = targetPos.x - fromPos.x;
  const dz = targetPos.z - fromPos.z;
  const dist = Math.max(0.5, Math.hypot(dx, dz));
  if (variant === 'lofted_cross') {
    const speed = Math.min(passSpeed * 1.15, Math.max(11.5, dist * 1.8));
    return {
      x: (dx / dist) * speed,
      y: 6.4,
      z: (dz / dist) * speed,
    };
  }
  if (variant === 'driven_rocket') {
    const speed = Math.max(22.5, passSpeed * 1.42);
    return {
      x: (dx / dist) * speed,
      y: 0.35,
      z: (dz / dist) * speed,
    };
  }
  const speed = Math.min(passSpeed, Math.max(9.5, dist * 1.9));
  return {
    x: (dx / dist) * speed,
    y: 0.4,
    z: (dz / dist) * speed,
  };
}

export function computeThroughBallVelocity(
  fromPos: Vec3,
  aimYaw: number,
  teammatePos: Vec3,
  leadForwardSign = 1,
  bounds: PitchBounds = DEFAULT_PITCH_BOUNDS,
): Vec3 {
  const isGiant = bounds.halfLength > 30;
  const fwd = computeForwardVector(aimYaw);
  const leadDist = isGiant ? 15.0 : 9.5;
  const leadX = (fromPos.x + fwd.x * leadDist) * 0.65 + teammatePos.x * 0.35;
  const leadZ = Math.max(
    bounds.goalZAttack + 3.0,
    Math.min(bounds.goalZDefend - 3.0, fromPos.z + fwd.z * leadDist * leadForwardSign),
  );
  const dx = leadX - fromPos.x;
  const dz = leadZ - fromPos.z;
  const dist = Math.max(1, Math.hypot(dx, dz));
  const speed = isGiant ? 22.0 : 15.5;
  return {
    x: (dx / dist) * speed,
    y: 3.1,
    z: (dz / dist) * speed,
  };
}

export function computeShotVelocity(
  aimYaw: number,
  aimPitch: number,
  chargeRatio: number,
  powerMin: number,
  powerMax: number,
  spreadRad: number,
  rngOffset = 0,
  variant: ShotVariant = 'normal',
): Vec3 {
  const clampedCharge = Math.max(0.25, Math.min(1, chargeRatio));
  let speed = powerMin + (powerMax - powerMin) * clampedCharge;
  let effectivePitch = Math.max(
    0.06,
    Math.min(0.48, aimPitch + 0.14 + clampedCharge * 0.08),
  );

  if (variant === 'power') {
    speed *= 1.32;
    effectivePitch = Math.max(0.05, Math.min(0.28, aimPitch + 0.09));
  } else if (variant === 'finesse_r2') {
    speed *= 0.96;
    effectivePitch = Math.max(0.14, Math.min(0.38, aimPitch + 0.2));
  } else if (variant === 'lob') {
    speed *= 0.72;
    effectivePitch = 0.56;
  }

  const yawWithSpread = aimYaw + rngOffset * spreadRad;
  const cosPitch = Math.cos(effectivePitch);
  return {
    x: -Math.sin(yawWithSpread) * cosPitch * speed,
    y: Math.sin(effectivePitch) * speed,
    z: -Math.cos(yawWithSpread) * cosPitch * speed,
  };
}

export function stepBallPhysics(
  ball: BallState,
  gk: GoalkeeperState,
  dt: number,
  isWetSurface = false,
  ourGk?: GoalkeeperState | null,
  activeWeeklyPower: WeeklyPowerId | null = null,
  bounds: PitchBounds = DEFAULT_PITCH_BOUNDS,
  shotOvrOpts?: { gkSaveRadiusMul?: number },
): BallStepEvents {
  const events: BallStepEvents = {
    scored: false,
    opponentScored: false,
    saved: false,
    ourGkSaved: false,
    hitPost: false,
    bouncedFloor: false,
    wallRebound: false,
  };

  if (ball.owner !== 'loose') {
    return events;
  }

  const gravity = -18.5;
  const groundDrag = isWetSurface ? 0.992 : 0.978;
  const airDrag = 0.996;

  const isGuaranteedPower =
    activeWeeklyPower === 'guaranteed_power_shot' &&
    ball.shotActive &&
    ball.shotTeam === 'our' &&
    ball.shotVariant === 'power';

  const isErtugrulCurve =
    activeWeeklyPower === 'ertugrul_curve_shot' &&
    ball.shotActive &&
    ball.shotTeam === 'our';

  // Apply Finesse curve spin horizontally
  if (Math.abs(ball.spin) > 0.01) {
    ball.vel.x += ball.spin * dt;
    ball.spin *= Math.pow(0.95, dt * 60);
  }

  // Week 1 Guaranteed Power Shot: smooth homing inside corner past posts
  if (isGuaranteedPower) {
    const targetX =
      gk.pos.x >= 0 ? -bounds.goalHalfWidth + 0.65 : bounds.goalHalfWidth - 0.65;
    const dzToGoal = Math.max(0.5, ball.pos.z - bounds.goalZAttack);
    const desiredVx =
      ((targetX - ball.pos.x) / dzToGoal) * Math.max(12, Math.abs(ball.vel.z));
    ball.vel.x += (desiredVx - ball.vel.x) * Math.min(1, dt * 10);
    if (ball.vel.z > -22) ball.vel.z = -25;
  }

  // Week 2 Ertugrul Shot: wild crazy whip curve that guarantees goal!
  if (isErtugrulCurve) {
    ball.ertugrulPhase = (ball.ertugrulPhase ?? 0) + dt;
    const phase = ball.ertugrulPhase;
    const dzToGoal = ball.pos.z - bounds.goalZAttack;
    if (dzToGoal > 3.2) {
      ball.vel.x += Math.cos(phase * 14) * 46 * dt;
      ball.vel.z = Math.min(ball.vel.z, -19.5);
    } else {
      const cornerX =
        gk.pos.x >= 0 ? -bounds.goalHalfWidth + 0.55 : bounds.goalHalfWidth - 0.55;
      ball.vel.x += (cornerX - ball.pos.x) * 14 * dt;
      ball.vel.z = Math.min(ball.vel.z, -21.0);
    }
    if (ball.pos.y > bounds.goalHeight - 0.55 && dzToGoal < 3.5) {
      ball.vel.y = Math.min(ball.vel.y, -2.5);
    }
  }

  ball.vel.y += gravity * dt;
  ball.pos.x += ball.vel.x * dt;
  ball.pos.y += ball.vel.y * dt;
  ball.pos.z += ball.vel.z * dt;

  // Ground bounce
  if (ball.pos.y <= BALL_RADIUS) {
    ball.pos.y = BALL_RADIUS;
    if (ball.vel.y < -1.8) {
      ball.vel.y = -ball.vel.y * 0.58;
      events.bouncedFloor = true;
    } else {
      ball.vel.y = 0;
    }
    ball.vel.x *= Math.pow(groundDrag, dt * 60);
    ball.vel.z *= Math.pow(groundDrag, dt * 60);
  } else {
    ball.vel.x *= Math.pow(airDrag, dt * 60);
    ball.vel.z *= Math.pow(airDrag, dt * 60);
  }

  // Side walls rebound
  if (ball.pos.x < -bounds.halfWidth + BALL_RADIUS) {
    ball.pos.x = -bounds.halfWidth + BALL_RADIUS;
    ball.vel.x = Math.abs(ball.vel.x) * 0.72;
    events.wallRebound = true;
  } else if (ball.pos.x > bounds.halfWidth - BALL_RADIUS) {
    ball.pos.x = bounds.halfWidth - BALL_RADIUS;
    ball.vel.x = -Math.abs(ball.vel.x) * 0.72;
    events.wallRebound = true;
  }

  // ---------- ATTACKING GOAL (-Z: bounds.goalZAttack) ----------
  if (
    ball.pos.z <= bounds.goalZAttack + BALL_RADIUS + POST_RADIUS + 0.6 &&
    ball.pos.z >= bounds.goalZAttack - 0.55
  ) {
    const nearLeftPost =
      Math.hypot(ball.pos.x - -bounds.goalHalfWidth, ball.pos.z - bounds.goalZAttack) <
      BALL_RADIUS + POST_RADIUS;
    const nearRightPost =
      Math.hypot(ball.pos.x - bounds.goalHalfWidth, ball.pos.z - bounds.goalZAttack) <
      BALL_RADIUS + POST_RADIUS;
    const inGoalX = Math.abs(ball.pos.x) <= bounds.goalHalfWidth + BALL_RADIUS;
    const nearCrossbar =
      inGoalX &&
      Math.hypot(ball.pos.y - bounds.goalHeight, ball.pos.z - bounds.goalZAttack) <
        BALL_RADIUS + POST_RADIUS;

    if ((nearLeftPost || nearRightPost) && ball.pos.y <= bounds.goalHeight + 0.1) {
      ball.vel.z = Math.abs(ball.vel.z) * 0.65;
      ball.vel.x = -ball.vel.x * 0.6;
      ball.pos.z = bounds.goalZAttack + BALL_RADIUS + POST_RADIUS + 0.02;
      events.hitPost = true;
      return events;
    }

    if (nearCrossbar) {
      ball.vel.z = Math.abs(ball.vel.z) * 0.6;
      ball.vel.y = Math.abs(ball.vel.y) * 0.45;
      ball.pos.z = bounds.goalZAttack + BALL_RADIUS + POST_RADIUS + 0.02;
      events.hitPost = true;
      return events;
    }

    const gkCanSave =
      !(
        activeWeeklyPower === 'gk_helpless' ||
        isGuaranteedPower ||
        isErtugrulCurve
      );

    // Opponent Goalkeeper save check (uses dynamic gk.pos.z in case GK rushed out!)
    const gkSaveMul = Math.max(0.55, shotOvrOpts?.gkSaveRadiusMul ?? 1.0);
    const gkZWindow = 0.72 * Math.max(0.82, Math.min(1.35, gkSaveMul));
    const gkDist = Math.hypot(
      ball.pos.x - gk.pos.x,
      ball.pos.y - (gk.pos.y + 0.95),
    );
    if (
      gkCanSave &&
      ball.shotActive &&
      ball.vel.z < 0 &&
      Math.abs(ball.pos.z - gk.pos.z) < gkZWindow &&
      gkDist < 0.86 * gkSaveMul
    ) {
      ball.vel.z = Math.abs(ball.vel.z) * 0.45 + 3.0;
      ball.vel.x += (ball.pos.x - gk.pos.x) * 4.5;
      ball.vel.y = Math.max(2.0, Math.abs(ball.vel.y) * 0.5);
      ball.shotActive = false;
      gk.diveTimer = 0.6;
      events.saved = true;
      return events;
    }
  } else if (
    ball.shotActive &&
    ball.vel.z < 0 &&
    gk.pos.z > bounds.goalZAttack + 1.1 &&
    activeWeeklyPower !== 'gk_helpless' &&
    !isGuaranteedPower &&
    !isErtugrulCurve
  ) {
    // Sweeper / Rushed-out GK interception inside box
    const gkSaveMul = Math.max(0.55, shotOvrOpts?.gkSaveRadiusMul ?? 1.0);
    const gkDist = Math.hypot(
      ball.pos.x - gk.pos.x,
      ball.pos.y - (gk.pos.y + 0.95),
    );
    if (
      Math.abs(ball.pos.z - gk.pos.z) < 0.7 * Math.max(0.82, gkSaveMul) &&
      gkDist < 0.84 * gkSaveMul
    ) {
      ball.vel.z = Math.abs(ball.vel.z) * 0.45 + 3.0;
      ball.vel.x += (ball.pos.x - gk.pos.x) * 4.5;
      ball.vel.y = Math.max(2.0, Math.abs(ball.vel.y) * 0.5);
      ball.shotActive = false;
      gk.diveTimer = 0.6;
      events.saved = true;
      return events;
    }
  }

  // Attacking Goal line crossed!
  if (
    ball.pos.z < bounds.goalZAttack - 0.15 &&
    Math.abs(ball.pos.x) < bounds.goalHalfWidth - BALL_RADIUS * 0.5 &&
    ball.pos.y < bounds.goalHeight - BALL_RADIUS * 0.3
  ) {
    if (ball.shotActive) {
      events.scored = true;
      ball.shotActive = false;
      ball.vel.x *= 0.25;
      ball.vel.z *= 0.25;
    }
    return events;
  }

  // ---------- DEFENDING GOAL (+Z: bounds.goalZDefend) ----------
  if (
    ourGk &&
    ball.pos.z >= bounds.goalZDefend - BALL_RADIUS - POST_RADIUS - 0.6 &&
    ball.pos.z <= bounds.goalZDefend + 0.55
  ) {
    const nearLeftPost =
      Math.hypot(ball.pos.x - -bounds.goalHalfWidth, ball.pos.z - bounds.goalZDefend) <
      BALL_RADIUS + POST_RADIUS;
    const nearRightPost =
      Math.hypot(ball.pos.x - bounds.goalHalfWidth, ball.pos.z - bounds.goalZDefend) <
      BALL_RADIUS + POST_RADIUS;
    const inGoalX = Math.abs(ball.pos.x) <= bounds.goalHalfWidth + BALL_RADIUS;
    const nearCrossbar =
      inGoalX &&
      Math.hypot(ball.pos.y - bounds.goalHeight, ball.pos.z - bounds.goalZDefend) <
        BALL_RADIUS + POST_RADIUS;

    if ((nearLeftPost || nearRightPost) && ball.pos.y <= bounds.goalHeight + 0.1) {
      ball.vel.z = -Math.abs(ball.vel.z) * 0.65;
      ball.vel.x = -ball.vel.x * 0.6;
      ball.pos.z = bounds.goalZDefend - BALL_RADIUS - POST_RADIUS - 0.02;
      events.hitPost = true;
      return events;
    }

    if (nearCrossbar) {
      ball.vel.z = -Math.abs(ball.vel.z) * 0.6;
      ball.vel.y = Math.abs(ball.vel.y) * 0.45;
      ball.pos.z = bounds.goalZDefend - BALL_RADIUS - POST_RADIUS - 0.02;
      events.hitPost = true;
      return events;
    }

    const ourGkDist = Math.hypot(
      ball.pos.x - ourGk.pos.x,
      ball.pos.y - (ourGk.pos.y + 0.95),
    );
    if (
      ball.shotActive &&
      ball.vel.z > 0 &&
      Math.abs(ball.pos.z - ourGk.pos.z) < 0.72 &&
      ourGkDist < 0.9
    ) {
      ball.vel.z = -Math.abs(ball.vel.z) * 0.45 - 3.2;
      ball.vel.x += (ball.pos.x - ourGk.pos.x) * 4.2;
      ball.vel.y = Math.max(2.0, Math.abs(ball.vel.y) * 0.5);
      ball.shotActive = false;
      ourGk.diveTimer = 0.6;
      events.ourGkSaved = true;
      return events;
    }
  }

  // Opponent scored in our goal!
  if (
    ball.pos.z > bounds.goalZDefend + 0.15 &&
    Math.abs(ball.pos.x) < bounds.goalHalfWidth - BALL_RADIUS * 0.5 &&
    ball.pos.y < bounds.goalHeight - BALL_RADIUS * 0.3
  ) {
    if (ball.shotActive) {
      events.opponentScored = true;
      ball.shotActive = false;
      ball.vel.x *= 0.25;
      ball.vel.z *= 0.25;
    }
    return events;
  }

  // End wall bounds outside goal frames
  if (ball.pos.z < -bounds.halfLength + BALL_RADIUS) {
    ball.pos.z = -bounds.halfLength + BALL_RADIUS;
    ball.vel.z = Math.abs(ball.vel.z) * 0.6;
    ball.shotActive = false;
    events.wallRebound = true;
  } else if (ball.pos.z > bounds.halfLength - BALL_RADIUS) {
    ball.pos.z = bounds.halfLength - BALL_RADIUS;
    ball.vel.z = -Math.abs(ball.vel.z) * 0.6;
    ball.shotActive = false;
    events.wallRebound = true;
  }

  return events;
}

export function stepGoalkeeper(
  gk: GoalkeeperState,
  ball: BallState,
  attackerPos: Vec3,
  reactionSpeed: number,
  dt: number,
  goalSide: 'attack' | 'defend' = 'attack',
  bounds: PitchBounds = DEFAULT_PITCH_BOUNDS,
): void {
  if (gk.diveTimer > 0) {
    gk.diveTimer = Math.max(0, gk.diveTimer - dt);
  }
  if (gk.rushTimer && gk.rushTimer > 0) {
    gk.rushTimer = Math.max(0, gk.rushTimer - dt);
  }

  const baseZ =
    goalSide === 'attack' ? bounds.goalZAttack + 0.45 : bounds.goalZDefend - 0.45;
  const boxDepth = bounds.halfLength > 30 ? 9.5 : 6.8;
  const boxWidth = bounds.halfWidth > 20 ? 10.5 : 7.5;
  const attackerInBox =
    goalSide === 'attack'
      ? attackerPos.z < bounds.goalZAttack + boxDepth && Math.abs(attackerPos.x) < boxWidth
      : attackerPos.z > bounds.goalZDefend - boxDepth && Math.abs(attackerPos.x) < boxWidth;

  const isRushing = Boolean(
    (gk.rushTimer && gk.rushTimer > 0) ||
      (goalSide === 'attack' && attackerInBox && ball.owner === 'player'),
  );

  let desiredX = attackerPos.x * 0.38;
  let desiredZ = baseZ;

  if (isRushing) {
    desiredX = Math.max(
      -bounds.goalHalfWidth + 0.4,
      Math.min(bounds.goalHalfWidth - 0.4, ball.pos.x * 0.85),
    );
    if (goalSide === 'attack') {
      desiredZ = Math.min(bounds.goalZAttack + 5.2, Math.max(baseZ, ball.pos.z - 1.1));
    } else {
      desiredZ = Math.max(bounds.goalZDefend - 5.2, Math.min(baseZ, ball.pos.z + 1.1));
    }
  } else if (
    ball.owner === 'loose' &&
    ((goalSide === 'attack' && ball.vel.z < -2.5) ||
      (goalSide === 'defend' && ball.vel.z > 2.5))
  ) {
    const timeToGoal = Math.max(
      0.05,
      Math.abs(baseZ - ball.pos.z) / Math.abs(ball.vel.z),
    );
    desiredX = ball.pos.x + ball.vel.x * Math.min(timeToGoal, 0.75);
  }

  const maxReach = bounds.goalHalfWidth - 0.6;
  gk.targetX = Math.max(-maxReach, Math.min(maxReach, desiredX));

  const dx = gk.targetX - gk.pos.x;
  const dz = desiredZ - gk.pos.z;
  const maxStep = reactionSpeed * (isRushing ? 1.15 : 1.0) * dt;
  if (Math.abs(dx) <= maxStep) {
    gk.pos.x = gk.targetX;
  } else {
    gk.pos.x += Math.sign(dx) * maxStep;
  }
  if (Math.abs(dz) <= maxStep) {
    gk.pos.z = desiredZ;
  } else {
    gk.pos.z += Math.sign(dz) * maxStep;
  }

  gk.diveOffset = Math.max(-1, Math.min(1, dx * 0.65));
}

export function getPressingDefenderIds(
  defenders: DefenderState[],
  targetPos: Vec3,
  maxPressers = 2,
): Set<number> {
  const candidates = defenders
    .filter((d) => d.stunTimer <= 0)
    .map((d) => ({
      id: d.id,
      dist: Math.hypot(d.pos.x - targetPos.x, d.pos.z - targetPos.z),
    }))
    .sort((a, b) => a.dist - b.dist);

  const set = new Set<number>();
  for (let i = 0; i < Math.min(maxPressers, candidates.length); i++) {
    set.add(candidates[i].id);
  }
  return set;
}

export function stepDefender(
  def: DefenderState,
  playerPos: Vec3,
  ballPos: Vec3,
  baseSpeed: number,
  dt: number,
  hasPlayerBall: boolean,
  ballOwner: BallState['owner'] = hasPlayerBall ? 'player' : 'loose',
  opponentCarrierId: number | null = null,
  bounds: PitchBounds = DEFAULT_PITCH_BOUNDS,
  tackleRangeMul = 1.0,
  allowActivePress = true,
): { tackledPlayer: boolean; windupStarted: boolean; opponentShootRequested: boolean } {
  let tackledPlayer = false;
  let windupStarted = false;
  let opponentShootRequested = false;

  if (def.hitFlashTimer > 0) {
    def.hitFlashTimer = Math.max(0, def.hitFlashTimer - dt);
  }
  if (def.shootCooldown && def.shootCooldown > 0) {
    def.shootCooldown = Math.max(0, def.shootCooldown - dt);
  }

  if (def.stunTimer > 0) {
    def.stunTimer = Math.max(0, def.stunTimer - dt);
    def.pos.x += def.vel.x * dt;
    def.pos.z += def.vel.z * dt;
    def.vel.x *= Math.pow(0.86, dt * 60);
    def.vel.z *= Math.pow(0.86, dt * 60);
    clampPlayerPosition(def.pos, bounds);
    return { tackledPlayer: false, windupStarted: false, opponentShootRequested: false };
  }

  // If THIS defender currently has possession, dribble toward user's goal (+Z) and shoot when in range!
  if (ballOwner === 'opponent' && opponentCarrierId === def.id) {
    const goalTargetX = Math.sin(def.id * 1.7) * (bounds.goalHalfWidth * 0.5);
    const dx = goalTargetX - def.pos.x;
    const dz = bounds.goalZDefend - 4.2 - def.pos.z;
    const dist = Math.max(0.1, Math.hypot(dx, dz));
    const dribbleStep = baseSpeed * 0.92 * dt;
    def.pos.x += (dx / dist) * dribbleStep;
    def.pos.z += (dz / dist) * dribbleStep;
    def.yaw = Math.atan2(-(dx / dist), -(dz / dist));
    clampPlayerPosition(def.pos, bounds);

    const shootTriggerZ = bounds.goalZDefend - 13.0;
    if (def.pos.z >= shootTriggerZ && (!def.shootCooldown || def.shootCooldown <= 0)) {
      opponentShootRequested = true;
      def.shootCooldown = 1.6;
    }
    return { tackledPlayer: false, windupStarted: false, opponentShootRequested };
  }

  // Normal defense vs player or loose ball (or zonal holding in 11v11!)
  let targetX = playerPos.x;
  let targetZ = playerPos.z;
  let speedMul = 1.0;

  if (!allowActivePress) {
    // Hold zonal formation shifted gently toward ball without swarming
    const shiftX = (ballPos.x - def.homePos.x) * 0.24;
    const shiftZ =
      ballOwner === 'opponent'
        ? Math.max(-6, (ballPos.z - def.homePos.z) * 0.28)
        : (ballPos.z - def.homePos.z) * 0.26;
    targetX = def.homePos.x + shiftX;
    targetZ = def.homePos.z + shiftZ;
    speedMul = 0.78;
  } else if (ballOwner === 'loose') {
    targetX = ballPos.x;
    targetZ = ballPos.z;
    speedMul = 0.94;
  } else if (def.archetype === 'chaser') {
    targetX = playerPos.x;
    targetZ = playerPos.z;
    speedMul = 0.96;
  } else if (def.archetype === 'interceptor') {
    targetX = playerPos.x * 0.55;
    targetZ = (playerPos.z + bounds.goalZAttack) * 0.5;
    targetZ = Math.max(bounds.goalZAttack + 3.2, Math.min(playerPos.z - 2.2, targetZ));
    speedMul = 1.02;
  } else if (def.archetype === 'tackler') {
    const distToPlayer = Math.hypot(
      playerPos.x - def.pos.x,
      playerPos.z - def.pos.z,
    );
    if (def.lungeTimer > 0) {
      def.lungeTimer = Math.max(0, def.lungeTimer - dt);
      speedMul = 1.55;
    } else if (def.windupTimer > 0) {
      def.windupTimer = Math.max(0, def.windupTimer - dt);
      speedMul = 0.15;
      if (def.windupTimer === 0) {
        def.lungeTimer = 0.55;
      }
    } else if (distToPlayer < 6.5 && hasPlayerBall) {
      def.windupTimer = 0.45;
      windupStarted = true;
      speedMul = 0.2;
    } else {
      targetX = (def.homePos.x + playerPos.x) * 0.5;
      targetZ = (def.homePos.z + playerPos.z) * 0.5;
      speedMul = 0.85;
    }
  }

  const dx = targetX - def.pos.x;
  const dz = targetZ - def.pos.z;
  const dist = Math.hypot(dx, dz);

  if (dist > 0.08) {
    const nx = dx / dist;
    const nz = dz / dist;
    const step = baseSpeed * speedMul * dt;
    def.pos.x += nx * step;
    def.pos.z += nz * step;
    def.yaw = Math.atan2(-nx, -nz);
  }

  clampPlayerPosition(def.pos, bounds);

  if (hasPlayerBall) {
    const distToBall = Math.hypot(
      ballPos.x - def.pos.x,
      ballPos.z - def.pos.z,
    );
    const distToPlayer = Math.hypot(
      playerPos.x - def.pos.x,
      playerPos.z - def.pos.z,
    );
    const effectiveRangeMul = Math.max(0.55, tackleRangeMul);
    if (
      distToBall < 0.72 * effectiveRangeMul ||
      distToPlayer < 0.82 * effectiveRangeMul
    ) {
      tackledPlayer = true;
    }
  }

  return { tackledPlayer, windupStarted, opponentShootRequested };
}

export function attemptNutmegSkill(
  playerPos: Vec3,
  playerYaw: number,
  defenders: DefenderState[],
  nutmegRadius: number,
  variant: SkillVariant = 'default',
): { stunnedCount: number; stunnedIds: number[] } {
  const fwd = computeForwardVector(playerYaw);
  const stunnedIds: number[] = [];
  const effectiveRadius =
    variant === 'rainbow' || variant === 'elastico'
      ? nutmegRadius * 1.18
      : variant === 'lane_change'
        ? nutmegRadius * 1.1
        : nutmegRadius;

  for (const def of defenders) {
    if (def.stunTimer > 0) continue;
    const dx = def.pos.x - playerPos.x;
    const dz = def.pos.z - playerPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= effectiveRadius) {
      const inv = dist > 0.01 ? 1 / dist : 1;
      const sideSign = dx * fwd.z - dz * fwd.x >= 0 ? 1 : -1;
      def.stunTimer = variant === 'elastico' ? 2.3 : 2.0;
      def.windupTimer = 0;
      def.lungeTimer = 0;
      def.hitFlashTimer = 0.25;
      def.vel.x = dx * inv * 3.5 + -fwd.z * sideSign * 4.5;
      def.vel.z = dz * inv * 3.5 + fwd.x * sideSign * 4.5;
      stunnedIds.push(def.id);
    }
  }

  return {
    stunnedCount: stunnedIds.length,
    stunnedIds,
  };
}

export function commandTeammatePassToPlayer(
  mate: TeammateState,
  playerPos: Vec3,
  playerYaw: number,
  ball: BallState,
  kind: 'pass' | 'through',
  bounds: PitchBounds = DEFAULT_PITCH_BOUNDS,
): boolean {
  if (!mate.hasBall) return false;
  mate.hasBall = false;
  mate.holdTimer = 0;
  mate.passCooldown = 0.75; // Prevent teammate from immediately re-catching own pass!

  const isGiant = bounds.halfLength > 30;
  const fwd = computeForwardVector(playerYaw);
  const throughLead = isGiant ? 8.5 : 5.5;
  const target: Vec3 =
    kind === 'through'
      ? {
          x: Math.max(
            -bounds.halfWidth + 2,
            Math.min(bounds.halfWidth - 2, playerPos.x + fwd.x * throughLead),
          ),
          y: 0,
          z: Math.max(bounds.goalZAttack + 3.2, playerPos.z + fwd.z * throughLead),
        }
      : {
          x: playerPos.x,
          y: 0,
          z: playerPos.z,
        };

  const dx = target.x - mate.pos.x;
  const dz = target.z - mate.pos.z;
  const dist = Math.max(0.5, Math.hypot(dx, dz));
  // Spawn ball 1.25m clear of teammate toward target so self-recatch never happens
  ball.pos.x = mate.pos.x + (dx / dist) * Math.min(1.25, dist * 0.4);
  ball.pos.y = BALL_RADIUS;
  ball.pos.z = mate.pos.z + (dz / dist) * Math.min(1.25, dist * 0.4);

  const vel = computeGroundPassVelocity(
    ball.pos,
    target,
    kind === 'through' ? (isGiant ? 24.0 : 18.0) : isGiant ? 22.0 : 16.5,
  );
  if (kind === 'through') vel.y = 2.6;
  ball.owner = 'loose';
  ball.shotActive = false;
  ball.vel.x = vel.x;
  ball.vel.y = vel.y;
  ball.vel.z = vel.z;
  ball.resetTimer = 3.2;
  return true;
}

export function stepTeammate(
  mate: TeammateState,
  playerPos: Vec3,
  ball: BallState,
  dt: number,
  opponentCarrierPos?: Vec3 | null,
  bounds: PitchBounds = DEFAULT_PITCH_BOUNDS,
  defenseOpts?: { autoInterceptRadius?: number; speedMul?: number },
): { returnedPassToPlayer: boolean; caughtPass: boolean; stoleFromOpponent: boolean } {
  let returnedPassToPlayer = false;
  let caughtPass = false;
  let stoleFromOpponent = false;
  const isGiant = bounds.halfLength > 30;

  if (mate.pressTimer && mate.pressTimer > 0) {
    mate.pressTimer = Math.max(0, mate.pressTimer - dt);
  }
  if (mate.passCooldown && mate.passCooldown > 0) {
    mate.passCooldown = Math.max(0, mate.passCooldown - dt);
  }

  if (mate.hasBall) {
    mate.holdTimer -= dt;
    const dxToP = playerPos.x - mate.pos.x;
    const dzToP = playerPos.z - mate.pos.z;
    const dToP = Math.max(0.1, Math.hypot(dxToP, dzToP));
    ball.pos.x = mate.pos.x + (dxToP / dToP) * 0.65;
    ball.pos.y = BALL_RADIUS;
    ball.pos.z = mate.pos.z + (dzToP / dToP) * 0.65;
    mate.yaw = Math.atan2(-(dxToP / dToP), -(dzToP / dToP));
    if (mate.holdTimer <= 0) {
      mate.hasBall = false;
      mate.passCooldown = 0.75;
      const leadTarget = {
        x: playerPos.x,
        y: 0,
        z: Math.max(bounds.goalZAttack + 3.2, playerPos.z - (isGiant ? 4.2 : 2.4)),
      };
      const ldx = leadTarget.x - mate.pos.x;
      const ldz = leadTarget.z - mate.pos.z;
      const ldist = Math.max(0.5, Math.hypot(ldx, ldz));
      ball.pos.x = mate.pos.x + (ldx / ldist) * 1.25;
      ball.pos.z = mate.pos.z + (ldz / ldist) * 1.25;
      const vel = computeGroundPassVelocity(
        ball.pos,
        leadTarget,
        isGiant ? 23.0 : 16.0,
      );
      ball.owner = 'loose';
      ball.shotActive = false;
      ball.vel.x = vel.x;
      ball.vel.y = vel.y;
      ball.vel.z = vel.z;
      ball.resetTimer = 3.0;
      returnedPassToPlayer = true;
    }
    return { returnedPassToPlayer, caughtPass, stoleFromOpponent };
  }

  // Double-team press OR high-OVR defender proactive interception on opponent carrier
  const defRadius = Math.max(1.05, defenseOpts?.autoInterceptRadius ?? 1.05);
  const defSpeedMul = Math.max(0.75, defenseOpts?.speedMul ?? 1.0);
  const isManualPress = Boolean(mate.pressTimer && mate.pressTimer > 0);
  const distToOppCarrier = opponentCarrierPos
    ? Math.hypot(opponentCarrierPos.x - mate.pos.x, opponentCarrierPos.z - mate.pos.z)
    : Infinity;
  const highOvrAutoDefend =
    !isManualPress &&
    ball.owner === 'opponent' &&
    Boolean(opponentCarrierPos) &&
    defRadius >= 1.35 &&
    distToOppCarrier <= (isGiant ? 10.5 : 6.5);

  if ((isManualPress || highOvrAutoDefend) && opponentCarrierPos) {
    const dx = opponentCarrierPos.x - mate.pos.x;
    const dz = opponentCarrierPos.z - mate.pos.z;
    const dist = Math.hypot(dx, dz);
    const speed = (isGiant ? 13.5 : 7.1) * defSpeedMul;
    if (dist > 0.15) {
      mate.vel.x = (dx / dist) * speed;
      mate.vel.z = (dz / dist) * speed;
      mate.pos.x += mate.vel.x * dt;
      mate.pos.z += mate.vel.z * dt;
      mate.yaw = Math.atan2(-mate.vel.x, -mate.vel.z);
    }
    if (dist < defRadius && ball.owner === 'opponent') {
      mate.pressTimer = 0;
      mate.hasBall = true;
      mate.holdTimer = 0.7;
      ball.owner = 'resetting';
      ball.ownerDefenderId = null;
      stoleFromOpponent = true;
    }
    clampPlayerPosition(mate.pos, bounds);
    return { returnedPassToPlayer, caughtPass, stoleFromOpponent };
  }

  // Catch loose non-shot pass if nearby (ONLY when passCooldown has elapsed!)
  if (
    ball.owner === 'loose' &&
    !ball.shotActive &&
    (!mate.passCooldown || mate.passCooldown <= 0)
  ) {
    const distBall = Math.hypot(ball.pos.x - mate.pos.x, ball.pos.z - mate.pos.z);
    if (distBall < 1.35 && ball.pos.y < 1.3) {
      mate.hasBall = true;
      mate.holdTimer = 0.85;
      ball.owner = 'resetting';
      ball.vel.x = 0;
      ball.vel.y = 0;
      ball.vel.z = 0;
      caughtPass = true;
      return { returnedPassToPlayer, caughtPass, stoleFromOpponent };
    }
  }

  // Move into formation-anchored zone (11v11) OR classic attacking triangle (2v2)
  let desiredX: number;
  let desiredZ: number;
  if (mate.homePos) {
    const role = mate.roleCategory ?? 'midfielder';
    const attackPush =
      role === 'attacker'
        ? Math.max(-14, Math.min(8, (ball.pos.z - mate.homePos.z) * 0.55 - 4))
        : role === 'midfielder'
          ? Math.max(-10, Math.min(10, (ball.pos.z - mate.homePos.z) * 0.42))
          : Math.max(-6, Math.min(10, (ball.pos.z - mate.homePos.z) * 0.3));
    desiredX = mate.homePos.x + (ball.pos.x - mate.homePos.x) * 0.22;
    desiredZ = mate.homePos.z + attackPush;
  } else {
    desiredX = playerPos.x >= 0 ? (isGiant ? -9.5 : -4.8) : isGiant ? 9.5 : 4.8;
    desiredZ = Math.max(
      bounds.goalZAttack + (isGiant ? 7.5 : 4.5),
      Math.min(bounds.halfLength - 5, playerPos.z - (isGiant ? 8.0 : 4.5)),
    );
  }

  const dx = desiredX - mate.pos.x;
  const dz = desiredZ - mate.pos.z;
  const dist = Math.hypot(dx, dz);
  const speed = (isGiant ? 11.2 : 5.6) * Math.max(0.82, defenseOpts?.speedMul ?? 1.0);

  if (dist > 0.25) {
    const nx = dx / dist;
    const nz = dz / dist;
    mate.vel.x = nx * speed;
    mate.vel.z = nz * speed;
    mate.pos.x += mate.vel.x * dt;
    mate.pos.z += mate.vel.z * dt;
    mate.yaw = Math.atan2(-nx, -nz);
  } else {
    mate.vel.x = 0;
    mate.vel.z = 0;
    mate.yaw = Math.atan2(playerPos.x - mate.pos.x, playerPos.z - mate.pos.z);
  }
  clampPlayerPosition(mate.pos, bounds);

  return { returnedPassToPlayer, caughtPass, stoleFromOpponent };
}

export function selectBestPassTarget(
  fromPos: Vec3,
  aimYaw: number,
  teammates: TeammateState[],
): TeammateState | null {
  if (teammates.length === 0) return null;
  if (teammates.length === 1) return teammates[0];

  const fwd = computeForwardVector(aimYaw);
  let best = teammates[0];
  let bestScore = -Infinity;

  for (const mate of teammates) {
    const dx = mate.pos.x - fromPos.x;
    const dz = mate.pos.z - fromPos.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.2) continue;
    const dot = (dx / dist) * fwd.x + (dz / dist) * fwd.z;
    const distScore = dist <= 26 ? 1 - Math.abs(dist - 11) / 26 : -0.5;
    const score = dot * 2.2 + distScore;
    if (score > bestScore) {
      bestScore = score;
      best = mate;
    }
  }
  return best;
}

export function selectNearestTeammate(
  targetPos: Vec3,
  teammates: TeammateState[],
): TeammateState | null {
  if (teammates.length === 0) return null;
  let best = teammates[0];
  let bestDist = Infinity;
  for (const m of teammates) {
    const d = Math.hypot(m.pos.x - targetPos.x, m.pos.z - targetPos.z);
    if (d < bestDist) {
      bestDist = d;
      best = m;
    }
  }
  return best;
}

