import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampAnalogVector,
  diagnoseAndPlanRepair,
  repairUltimateTeamState,
} from './autoRepair';
import { createInitialFutState } from './ultimateTeam';

test('clampAnalogVector enforces deadzone and resets cleanly to zero without drift', () => {
  const jitter = clampAnalogVector(1.5, -1.2, 40, 0.08);
  assert.equal(jitter.analogX, 0);
  assert.equal(jitter.analogY, 0);
  assert.equal(jitter.knobX, 0);
  assert.equal(jitter.knobY, 0);

  const zero = clampAnalogVector(0, 0, 40, 0.08);
  assert.equal(zero.analogX, 0);
  assert.equal(zero.analogY, 0);
});

test('clampAnalogVector allows full 360-degree switching and clamps diagonal length to maxRadius', () => {
  const right = clampAnalogVector(80, 0, 40, 0.08);
  assert.equal(right.analogX, 1);
  assert.equal(right.analogY, 0);
  assert.equal(right.knobX, 40);

  const left = clampAnalogVector(-80, 0, 40, 0.08);
  assert.equal(left.analogX, -1);
  assert.equal(left.analogY, 0);

  const up = clampAnalogVector(0, -80, 40, 0.08);
  assert.equal(up.analogX, 0);
  assert.equal(up.analogY, 1);

  const down = clampAnalogVector(0, 80, 40, 0.08);
  assert.equal(down.analogX, 0);
  assert.equal(down.analogY, -1);

  const diag = clampAnalogVector(60, 60, 40, 0.08);
  assert.ok(Math.hypot(diag.knobX, diag.knobY) <= 40.05);
});

test('diagnoseAndPlanRepair handles Ultimate Team analog drift report with live control, camera, and position fixes', () => {
  const plan = diagnoseAndPlanRepair(
    'في مشكلة في الألتيميت تيم إن الأنالوج بيروح لوحده لاتجاه معين ومش بيتحرك في اتجاه تاني',
    {
      inMatch: true,
      inOpenWorld: false,
      isFutMatch: true,
      isUltimateTeamView: false,
      webglUnavailable: false,
    },
  );

  assert.equal(plan.category, 'analog_controls');
  assert.ok(plan.actions.includes('reset_controls'));
  assert.ok(plan.actions.includes('recalibrate_camera'));
  assert.ok(plan.actions.includes('reset_positions'));
  assert.ok(plan.actions.includes('repair_ultimate_team'));
  assert.ok(plan.appliedStepsAr.length >= 2);
});

test('diagnoseAndPlanRepair handles black screen / WebGL lag by adding storage cleanup and 2D fallback', () => {
  const plan = diagnoseAndPlanRepair('الشاشة سوداء واللعبة بتفصل', {
    inMatch: true,
    inOpenWorld: false,
    isFutMatch: false,
    isUltimateTeamView: false,
    webglUnavailable: false,
  });

  assert.equal(plan.category, 'graphics_performance');
  assert.ok(plan.actions.includes('clear_stuck_storage'));
  assert.ok(plan.actions.includes('enable_2d_fallback'));
});

test('repairUltimateTeamState restores dangling activeSquad slots and clamps out-of-range counters', () => {
  const initial = createInitialFutState();
  const broken = {
    ...initial,
    coins: -500,
    pityCounter: 99,
    matchesInCycle: -3,
    activeSquad: {
      ...initial.activeSquad,
      ST: 'missing_instance_id',
      GK: null,
    },
  };

  const repaired = repairUltimateTeamState(broken);
  assert.equal(repaired.coins, 0);
  assert.equal(repaired.pityCounter, 9);
  assert.equal(repaired.matchesInCycle, 0);
  assert.ok(repaired.activeSquad.ST && repaired.activeSquad.ST !== 'missing_instance_id');
  assert.ok(repaired.activeSquad.GK !== null);
});
