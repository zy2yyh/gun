import test from 'node:test';
import assert from 'node:assert/strict';
import { applyRadialDeadzone, GamepadManager, GAMEPAD_BUTTON } from '../src/core/gamepadInput.js';
import { InputManager } from '../src/core/input.js';

function makeMockPad({ axes = [0, 0, 0, 0], pressed = {}, triggers = {}, withRumble = false } = {}) {
  const buttons = Array.from({ length: 16 }, (_, idx) => {
    const val = triggers[idx] ?? (pressed[idx] ? 1 : 0);
    return { pressed: Boolean(pressed[idx]) || val >= 0.35, value: val };
  });
  const rumbleCalls = [];
  return {
    index: 0,
    id: 'Xbox Wireless Controller (STANDARD GAMEPAD)',
    connected: true,
    axes,
    buttons,
    rumbleCalls,
    vibrationActuator: withRumble
      ? {
          playEffect(type, opts) {
            rumbleCalls.push({ type, opts });
            return Promise.resolve('complete');
          },
        }
      : null,
  };
}

test('applyRadialDeadzone zeroes drift inside deadzone and rescales outer deflection smoothly', () => {
  const inside = applyRadialDeadzone(0.08, -0.09, 0.15);
  assert.equal(inside.x, 0);
  assert.equal(inside.y, 0);
  assert.equal(inside.magnitude, 0);

  const half = applyRadialDeadzone(0.6, 0, 0.15, 1.5);
  assert.ok(half.x > 0.25 && half.x < 0.7);
  assert.equal(half.y, 0);

  const full = applyRadialDeadzone(1, 0, 0.15, 1.5);
  assert.equal(full.x, 1);
  assert.equal(full.magnitude, 1);
});

test('GamepadManager maps sticks, triggers, edge buttons, L3 sprint latch, Start pause & haptic rumble', () => {
  let pad = makeMockPad({
    axes: [0.0, -0.9, 0.5, -0.25], // push forward + look right-up
    pressed: { [GAMEPAD_BUTTON.A]: true, [GAMEPAD_BUTTON.X]: true, [GAMEPAD_BUTTON.LB]: true, [GAMEPAD_BUTTON.L3]: true },
    triggers: { [GAMEPAD_BUTTON.RT]: 0.9, [GAMEPAD_BUTTON.LT]: 0.8 },
    withRumble: true,
  });

  let paused = 0;
  let confirmed = 0;
  const gm = new GamepadManager({
    getGamepads: () => [pad],
    onPause: () => { paused += 1; },
    onConfirm: () => { confirmed += 1; },
  });

  const f1 = gm.poll(1 / 60);
  assert.ok(f1.forward > 0.75, 'Left stick up must drive positive forward movement');
  assert.ok(f1.lookDeltaX > 0 && f1.lookDeltaY < 0, 'Right stick must drive camera look deltas');
  assert.equal(f1.fireHeld, true);
  assert.equal(f1.firePressed, true);
  assert.equal(f1.aimHeld, true);
  assert.equal(f1.jumpPressed, true);
  assert.equal(f1.reloadPressed, true);
  assert.equal(f1.flashlightToggled, true);
  assert.equal(f1.sprint, true);
  assert.equal(confirmed, 1);

  // Holding A/X/LB on next frame must NOT re-emit single-edge events
  const f2 = gm.poll(1 / 60);
  assert.equal(f2.jumpPressed, false);
  assert.equal(f2.reloadPressed, false);
  assert.equal(f2.flashlightToggled, false);
  assert.equal(f2.fireHeld, true);

  // Press Start -> triggers pause callback
  pad = makeMockPad({ pressed: { [GAMEPAD_BUTTON.START]: true }, withRumble: true });
  gm.poll(1 / 60);
  assert.equal(paused, 1);

  // Haptic rumble preset dispatches dual-rumble safely
  assert.equal(gm.triggerRumble('damage'), true);
  assert.equal(pad.rumbleCalls.length, 1);
  assert.equal(pad.rumbleCalls[0].type, 'dual-rumble');
});

test('InputManager merges Gamepad input cleanly alongside keyboard without requiring Pointer Lock', () => {
  const pad = makeMockPad({
    axes: [0.8, 0, 0, 0],
    pressed: { [GAMEPAD_BUTTON.Y]: true, [GAMEPAD_BUTTON.B]: true },
    triggers: { [GAMEPAD_BUTTON.RT]: 0.85 },
  });
  const input = new InputManager(null, { getGamepads: () => [pad] });
  assert.equal(input.pointerLocked, false);

  const state = input.consumeFrameState(1 / 60);
  assert.ok(state.right > 0.5);
  assert.equal(state.fireHeld, true);
  assert.equal(state.interactHeld, true);
  assert.equal(state.crouchToggled, true);
  assert.equal(state.usingGamepad, true);
});
