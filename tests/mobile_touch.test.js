import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { detectTouchDevice, computeVirtualStickVector } from '../src/ui/touchControls.js';
import { InputManager } from '../src/core/input.js';

test('detectTouchDevice honors ?touch=1/0 overrides and coarse-pointer / touch-point hardware detection', () => {
  assert.equal(detectTouchDevice({ search: '?touch=1', maxTouchPoints: 0, hasOntouchstart: false, coarsePointer: false }), true);
  assert.equal(detectTouchDevice({ search: '?touch=0', maxTouchPoints: 5, hasOntouchstart: true, coarsePointer: true }), false);
  assert.equal(detectTouchDevice({ search: '', maxTouchPoints: 5, hasOntouchstart: true, coarsePointer: true }), true);
  assert.equal(detectTouchDevice({ search: '', maxTouchPoints: 0, hasOntouchstart: false, coarsePointer: false }), false);
});

test('computeVirtualStickVector filters deadzone, clamps radius, and triggers outer-rim forward auto-sprint', () => {
  const idle = computeVirtualStickVector(3, -4, 52, 0.14);
  assert.equal(idle.forward, 0);
  assert.equal(idle.right, 0);
  assert.equal(idle.sprint, false);

  const walk = computeVirtualStickVector(0, -30, 52, 0.14);
  assert.ok(walk.forward > 0.35 && walk.forward < 0.7);
  assert.equal(walk.sprint, false);

  const sprintFwd = computeVirtualStickVector(4, -58, 52, 0.14);
  assert.ok(sprintFwd.forward > 0.9);
  assert.equal(sprintFwd.sprint, true, 'Pushing stick to outer forward rim must engage auto-sprint');
  assert.ok(Math.hypot(sprintFwd.knobX, sprintFwd.knobY) <= 52.1);

  const backRim = computeVirtualStickVector(0, 60, 52, 0.14);
  assert.ok(backRim.forward < -0.9);
  assert.equal(backRim.sprint, false, 'Pulling stick backward must never auto-sprint');
});

test('InputManager integrates mobile touch movement, look drag, ADS toggle & action edges without Pointer Lock', () => {
  const input = new InputManager(null, { touchMode: true });
  input.setTouchState({ forward: 0.85, right: -0.25, sprint: true, fireHeld: true, aimHeld: true, interactHeld: true });
  input.pushTouchLook(18, -9);
  input.pushTouchEdge('jump');
  input.pushTouchEdge('reload');
  input.pushTouchEdge('crouchToggle');
  input.pushTouchEdge('flashlightToggle');

  const frame = input.consumeFrameState();
  assert.equal(frame.forward, 0.85);
  assert.equal(frame.right, -0.25);
  assert.equal(frame.sprint, true);
  assert.equal(frame.fireHeld, true);
  assert.equal(frame.aimHeld, true);
  assert.equal(frame.interactHeld, true);
  assert.equal(frame.jumpPressed, true);
  assert.equal(frame.reloadPressed, true);
  assert.equal(frame.crouchToggled, true);
  assert.equal(frame.flashlightToggled, true);
  assert.equal(frame.lookDeltaX, 18);
  assert.equal(frame.lookDeltaY, -9);

  input.clearAll();
  const cleared = input.consumeFrameState();
  assert.equal(cleared.forward, 0);
  assert.equal(cleared.fireHeld, false);

  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(html.includes('user-scalable=no') && html.includes('viewport-fit=cover'));
});
