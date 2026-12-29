import { PassVariant, ShotVariant, SkillVariant, ThroughVariant } from './types';

export type KeyboardComboAction =
  | { kind: 'shot'; variant: ShotVariant }
  | { kind: 'skill'; variant: SkillVariant }
  | { kind: 'pass'; variant: PassVariant }
  | { kind: 'through'; variant: ThroughVariant }
  | { kind: 'reset_ball' }
  | { kind: 'pause' }
  | { kind: 'mute' };

export interface PitchKeyComboState {
  keysDown: Set<string>;
  keyBDownAt: number;
  nConsumed: boolean;
  bConsumed: boolean;
  mConsumed: boolean;
  vConsumed: boolean;
}

export function createPitchKeyComboState(): PitchKeyComboState {
  return {
    keysDown: new Set<string>(),
    keyBDownAt: 0,
    nConsumed: false,
    bConsumed: false,
    mConsumed: false,
    vConsumed: false,
  };
}

export function resetPitchKeyComboState(state: PitchKeyComboState): void {
  state.keysDown.clear();
  state.keyBDownAt = 0;
  state.nConsumed = false;
  state.bConsumed = false;
  state.mConsumed = false;
  state.vConsumed = false;
}

export function resolveDigitFromCode(code: string): 1 | 2 | 3 | 4 | null {
  switch (code) {
    case 'Digit1':
    case 'Numpad1':
      return 1;
    case 'Digit2':
    case 'Numpad2':
      return 2;
    case 'Digit3':
    case 'Numpad3':
      return 3;
    case 'Digit4':
    case 'Numpad4':
      return 4;
    default:
      return null;
  }
}

function getHeldDigit(keysDown: Set<string>): 1 | 2 | 3 | 4 | null {
  if (keysDown.has('Digit1') || keysDown.has('Numpad1')) return 1;
  if (keysDown.has('Digit2') || keysDown.has('Numpad2')) return 2;
  if (keysDown.has('Digit3') || keysDown.has('Numpad3')) return 3;
  if (keysDown.has('Digit4') || keysDown.has('Numpad4')) return 4;
  return null;
}

function resolveShotByDigit(digit: 1 | 2 | 3 | 4): ShotVariant {
  switch (digit) {
    case 1:
      return 'power';
    case 2:
      return 'finesse_r2';
    case 3:
      return 'fake';
    case 4:
      return 'lob';
  }
}

function resolveSkillByDigit(digit: 1 | 2 | 3 | 4): SkillVariant | null {
  switch (digit) {
    case 1:
      return 'rainbow';
    case 2:
      return 'lane_change';
    case 3:
      return 'elastico';
    default:
      return null;
  }
}

function resolvePassByDigit(digit: 1 | 2 | 3 | 4): PassVariant | null {
  switch (digit) {
    case 1:
      return 'driven_rocket';
    case 2:
      return 'lofted_cross';
    default:
      return null;
  }
}

export function handlePitchKeyDown(
  state: PitchKeyComboState,
  code: string,
  nowMs: number,
  opponentHasBall: boolean,
): { action: KeyboardComboAction | null; startShotCharge: boolean } {
  if (code === 'Escape' || code === 'KeyP') {
    return { action: { kind: 'pause' }, startShotCharge: false };
  }

  const isFresh = !state.keysDown.has(code);
  state.keysDown.add(code);
  if (!isFresh) {
    return { action: null, startShotCharge: false };
  }

  if (code === 'KeyU') {
    return { action: { kind: 'mute' }, startShotCharge: false };
  }

  const digit = resolveDigitFromCode(code);
  if (digit !== null) {
    if (state.keysDown.has('KeyN')) {
      state.nConsumed = true;
      return {
        action: { kind: 'shot', variant: resolveShotByDigit(digit) },
        startShotCharge: false,
      };
    }
    if (state.keysDown.has('KeyB')) {
      const skill = resolveSkillByDigit(digit);
      if (skill) {
        state.bConsumed = true;
        return { action: { kind: 'skill', variant: skill }, startShotCharge: false };
      }
    }
    if (state.keysDown.has('KeyM')) {
      const pass = resolvePassByDigit(digit);
      if (pass) {
        state.mConsumed = true;
        return { action: { kind: 'pass', variant: pass }, startShotCharge: false };
      }
    }
    if (state.keysDown.has('KeyV') && digit === 1) {
      state.vConsumed = true;
      return {
        action: { kind: 'through', variant: 'second_defender' },
        startShotCharge: false,
      };
    }
    return { action: null, startShotCharge: false };
  }

  if (code === 'KeyN') {
    const heldDigit = getHeldDigit(state.keysDown);
    if (heldDigit) {
      state.nConsumed = true;
      return {
        action: { kind: 'shot', variant: resolveShotByDigit(heldDigit) },
        startShotCharge: false,
      };
    }
    state.nConsumed = false;
    return { action: null, startShotCharge: true };
  }

  if (code === 'KeyB') {
    const heldDigit = getHeldDigit(state.keysDown);
    const skill = heldDigit ? resolveSkillByDigit(heldDigit) : null;
    if (skill) {
      state.bConsumed = true;
      state.keyBDownAt = 0;
      return { action: { kind: 'skill', variant: skill }, startShotCharge: false };
    }
    state.bConsumed = false;
    state.keyBDownAt = nowMs;
    return { action: null, startShotCharge: false };
  }

  if (code === 'KeyM') {
    const heldDigit = getHeldDigit(state.keysDown);
    const pass = heldDigit ? resolvePassByDigit(heldDigit) : null;
    if (pass) {
      state.mConsumed = true;
      return { action: { kind: 'pass', variant: pass }, startShotCharge: false };
    }
    state.mConsumed = false;
    return { action: null, startShotCharge: false };
  }

  if (code === 'KeyV') {
    const heldDigit = getHeldDigit(state.keysDown);
    if (heldDigit === 1) {
      state.vConsumed = true;
      return {
        action: { kind: 'through', variant: 'second_defender' },
        startShotCharge: false,
      };
    }
    state.vConsumed = false;
    return { action: null, startShotCharge: false };
  }

  // Legacy / instant single-key shortcuts
  if (code === 'Space') {
    return { action: { kind: 'shot', variant: 'normal' }, startShotCharge: false };
  }
  if (code === 'KeyG') {
    return {
      action: { kind: 'through', variant: 'gk_rush' },
      startShotCharge: false,
    };
  }
  if (code === 'KeyF') {
    return {
      action: {
        kind: 'skill',
        variant: opponentHasBall ? 'auto_tackle' : 'default',
      },
      startShotCharge: false,
    };
  }
  if (code === 'KeyX') {
    return { action: { kind: 'pass', variant: 'ground' }, startShotCharge: false };
  }
  if (code === 'KeyC') {
    return {
      action: {
        kind: 'through',
        variant: opponentHasBall ? 'second_defender' : 'through',
      },
      startShotCharge: false,
    };
  }
  if (code === 'KeyR') {
    return { action: { kind: 'reset_ball' }, startShotCharge: false };
  }

  return { action: null, startShotCharge: false };
}

export function handlePitchKeyUp(
  state: PitchKeyComboState,
  code: string,
  nowMs: number,
  opponentHasBall: boolean,
): KeyboardComboAction | null {
  state.keysDown.delete(code);

  if (code === 'KeyN') {
    const wasConsumed = state.nConsumed;
    state.nConsumed = false;
    if (!wasConsumed) {
      return { kind: 'shot', variant: 'normal' };
    }
    return null;
  }

  if (code === 'KeyB') {
    const wasConsumed = state.bConsumed;
    const downAt = state.keyBDownAt;
    state.bConsumed = false;
    state.keyBDownAt = 0;
    if (!wasConsumed && downAt > 0 && nowMs - downAt < 260) {
      return {
        kind: 'skill',
        variant: opponentHasBall ? 'auto_tackle' : 'default',
      };
    }
    return null;
  }

  if (code === 'KeyM') {
    const wasConsumed = state.mConsumed;
    state.mConsumed = false;
    if (!wasConsumed) {
      return { kind: 'pass', variant: 'ground' };
    }
    return null;
  }

  if (code === 'KeyV') {
    const wasConsumed = state.vConsumed;
    state.vConsumed = false;
    if (!wasConsumed) {
      return {
        kind: 'through',
        variant: opponentHasBall ? 'second_defender' : 'through',
      };
    }
    return null;
  }

  return null;
}
