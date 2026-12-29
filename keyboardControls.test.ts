import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createPitchKeyComboState,
  handlePitchKeyDown,
  handlePitchKeyUp,
} from './keyboardControls';

test('Shoot key (N) + 1/2/3/4 triggers Power, R2, Fake Shot, and Lob without double-shooting on release', () => {
  const cases: Array<[string, 'power' | 'finesse_r2' | 'fake' | 'lob']> = [
    ['Digit1', 'power'],
    ['Digit2', 'finesse_r2'],
    ['Digit3', 'fake'],
    ['Digit4', 'lob'],
  ];

  for (const [digitCode, expectedVariant] of cases) {
    const state = createPitchKeyComboState();
    const nDown = handlePitchKeyDown(state, 'KeyN', 100, false);
    assert.equal(nDown.action, null);
    assert.equal(nDown.startShotCharge, true);

    const digitDown = handlePitchKeyDown(state, digitCode, 140, false);
    assert.deepEqual(digitDown.action, { kind: 'shot', variant: expectedVariant });

    handlePitchKeyUp(state, digitCode, 180, false);
    const nUp = handlePitchKeyUp(state, 'KeyN', 200, false);
    assert.equal(nUp, null);
  }

  // Plain N tap triggers normal shot on release
  const plain = createPitchKeyComboState();
  handlePitchKeyDown(plain, 'KeyN', 100, false);
  const plainUp = handlePitchKeyUp(plain, 'KeyN', 180, false);
  assert.deepEqual(plainUp, { kind: 'shot', variant: 'normal' });
});

test('Skill key (B) + 1/2/3 triggers Rainbow Flick, Lane Change, and Elastico cleanly', () => {
  const cases: Array<[string, 'rainbow' | 'lane_change' | 'elastico']> = [
    ['Digit1', 'rainbow'],
    ['Digit2', 'lane_change'],
    ['Digit3', 'elastico'],
  ];

  for (const [digitCode, expectedSkill] of cases) {
    const state = createPitchKeyComboState();
    handlePitchKeyDown(state, 'KeyB', 100, false);
    const combo = handlePitchKeyDown(state, digitCode, 130, false);
    assert.deepEqual(combo.action, { kind: 'skill', variant: expectedSkill });

    // Releasing B shortly after combo does not double-trigger default skill
    const bUp = handlePitchKeyUp(state, 'KeyB', 170, false);
    assert.equal(bUp, null);
  }

  // Reverse order (Digit held first, then KeyB) also triggers Rainbow
  const rev = createPitchKeyComboState();
  handlePitchKeyDown(rev, 'Numpad1', 100, false);
  const bDown = handlePitchKeyDown(rev, 'KeyB', 120, false);
  assert.deepEqual(bDown.action, { kind: 'skill', variant: 'rainbow' });
});

test('Pass key (M) + 1/2 triggers Rocket Pass and Cross; Through key (V) + 1 triggers Second Defender', () => {
  const mState = createPitchKeyComboState();
  handlePitchKeyDown(mState, 'KeyM', 100, false);
  assert.deepEqual(handlePitchKeyDown(mState, 'Digit1', 120, false).action, {
    kind: 'pass',
    variant: 'driven_rocket',
  });
  assert.equal(handlePitchKeyUp(mState, 'KeyM', 160, false), null);

  const mCross = createPitchKeyComboState();
  handlePitchKeyDown(mCross, 'KeyM', 100, false);
  assert.deepEqual(handlePitchKeyDown(mCross, 'Digit2', 120, false).action, {
    kind: 'pass',
    variant: 'lofted_cross',
  });
  assert.equal(handlePitchKeyUp(mCross, 'KeyM', 160, false), null);

  // V + 1 triggers second_defender even when opponent doesn't hold the ball
  const vState = createPitchKeyComboState();
  handlePitchKeyDown(vState, 'KeyV', 100, false);
  assert.deepEqual(handlePitchKeyDown(vState, 'Digit1', 120, false).action, {
    kind: 'through',
    variant: 'second_defender',
  });
  assert.equal(handlePitchKeyUp(vState, 'KeyV', 150, false), null);

  // Plain V triggers through ball when attacking
  const vPlain = createPitchKeyComboState();
  handlePitchKeyDown(vPlain, 'KeyV', 100, false);
  assert.deepEqual(handlePitchKeyUp(vPlain, 'KeyV', 150, false), {
    kind: 'through',
    variant: 'through',
  });
});
