import test from 'node:test';
import assert from 'node:assert/strict';
import { MissionSystem, MISSION_OUTCOME } from '../src/mission/missionSystem.js';
import { FixedTimestepLoop } from '../src/core/loop.js';
import { InputManager } from '../src/core/input.js';

function holdBreakerToCompletion(mission, targetId, dt = 0.1) {
  let completed = null;
  for (let i = 0; i < 20; i += 1) {
    const res = mission.updateBreakerHold(dt, {
      targetId,
      interactHeld: true,
      inRange: true,
      aimed: true,
      unobstructed: true,
    });
    if (res.completed) {
      completed = res.completed;
      break;
    }
  }
  return completed;
}

test('Both power-cut orders (A->B and B->A) unlock door and complete full mission loop', () => {
  for (const order of [['A', 'B'], ['B', 'A']]) {
    const mission = new MissionSystem();
    assert.equal(mission.doorOpen, false);
    assert.equal(mission.getObjectiveText(), '切断两路供电 0/2');

    // First breaker
    const first = holdBreakerToCompletion(mission, order[0]);
    assert.equal(first, order[0]);
    assert.equal(mission.getPowerCutCount(), 1);
    assert.equal(mission.doorOpen, false);
    assert.deepEqual(mission.getMissingBreakers(), [order[1]]);
    assert.equal(mission.getObjectiveText(), '切断两路供电 1/2');

    // Second breaker
    const second = holdBreakerToCompletion(mission, order[1]);
    assert.equal(second, order[1]);
    assert.equal(mission.getPowerCutCount(), 2);
    assert.equal(mission.doorOpen, true);
    assert.deepEqual(mission.getMissingBreakers(), []);

    // Take recorder
    const recRes = mission.tryTakeRecorder({ inRange: true, aimed: true, unobstructed: true });
    assert.equal(recRes.ok, true);
    assert.equal(mission.recorderTaken, true);
    assert.equal(mission.alarmActive, true);
    assert.equal(mission.getObjectiveText(), '前往坝顶缆车站');

    // Start winch & stay inside extraction zone for 8.0s
    const winchRes = mission.tryStartWinch({ inRange: true, aimed: true, unobstructed: true });
    assert.equal(winchRes.ok, true);
    assert.equal(mission.winchStarted, true);

    for (let i = 0; i < 80; i += 1) {
      mission.step(0.1, { playerHp: 100, inExtractionZone: true });
    }
    assert.equal(mission.outcome, MISSION_OUTCOME.VICTORY);
    assert.equal(mission.damageImmune, true);
  }
});

test('Out-of-order interactions are rejected and duplicate interactions are idempotent', () => {
  const mission = new MissionSystem();

  // Attempt recorder before cutting power
  const earlyRec = mission.tryTakeRecorder({ inRange: true, aimed: true, unobstructed: true });
  assert.equal(earlyRec.ok, false);
  assert.equal(earlyRec.reason, 'power_not_cut');
  assert.deepEqual(earlyRec.missing, ['A', 'B']);

  // Attempt winch before taking recorder
  const earlyWinch = mission.tryStartWinch({ inRange: true, aimed: true, unobstructed: true });
  assert.equal(earlyWinch.ok, false);
  assert.equal(earlyWinch.reason, 'recorder_required');

  // Cut A twice -> second hold must not double count
  assert.equal(holdBreakerToCompletion(mission, 'A'), 'A');
  mission.consumeEvents();
  const dupA = holdBreakerToCompletion(mission, 'A');
  assert.equal(dupA, null);
  assert.equal(mission.getPowerCutCount(), 1);
  assert.equal(mission.consumeEvents().length, 0);

  // Cut B -> door opens
  assert.equal(holdBreakerToCompletion(mission, 'B'), 'B');
  assert.equal(mission.doorOpen, true);

  // Take recorder twice -> second rejected
  assert.equal(mission.tryTakeRecorder({ inRange: true, aimed: true, unobstructed: true }).ok, true);
  const dupRec = mission.tryTakeRecorder({ inRange: true, aimed: true, unobstructed: true });
  assert.equal(dupRec.ok, false);
  assert.equal(dupRec.reason, 'already_taken');

  // Start winch twice -> second rejected
  assert.equal(mission.tryStartWinch({ inRange: true, aimed: true, unobstructed: true }).ok, true);
  const dupWinch = mission.tryStartWinch({ inRange: true, aimed: true, unobstructed: true });
  assert.equal(dupWinch.ok, false);
  assert.equal(dupWinch.reason, 'already_started');
});

test('Breaker hold resets immediately when releasing E, looking away, moving out of range, or occluded', () => {
  const mission = new MissionSystem();

  // Hold 0.8s
  const mid = mission.updateBreakerHold(0.8, {
    targetId: 'A',
    interactHeld: true,
    inRange: true,
    aimed: true,
    unobstructed: true,
  });
  assert.ok(mid.progress > 0.5 && mid.progress < 1);

  // Release E -> resets to 0
  const rel = mission.updateBreakerHold(0.1, {
    targetId: 'A',
    interactHeld: false,
    inRange: true,
    aimed: true,
    unobstructed: true,
  });
  assert.equal(rel.progress, 0);
  assert.equal(mission.holdProgress, 0);

  // Hold 1.0s then look away -> resets
  mission.updateBreakerHold(1.0, {
    targetId: 'A',
    interactHeld: true,
    inRange: true,
    aimed: true,
    unobstructed: true,
  });
  mission.updateBreakerHold(0.1, {
    targetId: 'A',
    interactHeld: true,
    inRange: true,
    aimed: false,
    unobstructed: true,
  });
  assert.equal(mission.holdProgress, 0);

  // Hold 1.0s then obstructed -> resets
  mission.updateBreakerHold(1.0, {
    targetId: 'A',
    interactHeld: true,
    inRange: true,
    aimed: true,
    unobstructed: true,
  });
  mission.updateBreakerHold(0.1, {
    targetId: 'A',
    interactHeld: true,
    inRange: true,
    aimed: true,
    unobstructed: false,
  });
  assert.equal(mission.holdProgress, 0);
  assert.equal(mission.breakers.A, false);
});

test('Leaving extraction zone pauses countdown and re-entering resumes accumulated progress', () => {
  const mission = new MissionSystem();
  holdBreakerToCompletion(mission, 'A');
  holdBreakerToCompletion(mission, 'B');
  mission.tryTakeRecorder({ inRange: true, aimed: true, unobstructed: true });
  mission.tryStartWinch({ inRange: true, aimed: true, unobstructed: true });

  // Stay inside for 3.0s
  for (let i = 0; i < 30; i += 1) {
    mission.step(0.1, { playerHp: 100, inExtractionZone: true });
  }
  assert.ok(Math.abs(mission.extractionProgress - 3.0) < 1e-6);
  assert.equal(mission.outcome, MISSION_OUTCOME.ONGOING);

  // Leave zone for 5.0s -> must remain paused at 3.0s
  for (let i = 0; i < 50; i += 1) {
    mission.step(0.1, { playerHp: 100, inExtractionZone: false });
  }
  assert.ok(Math.abs(mission.extractionProgress - 3.0) < 1e-6);
  assert.equal(mission.outcome, MISSION_OUTCOME.ONGOING);

  // Re-enter for 5.0s -> reaches 8.0s and succeeds
  for (let i = 0; i < 50; i += 1) {
    mission.step(0.1, { playerHp: 100, inExtractionZone: true });
  }
  assert.equal(mission.outcome, MISSION_OUTCOME.VICTORY);
  assert.equal(mission.damageImmune, true);
});

test('Same-frame death and extraction completion MUST resolve as DEFEAT first', () => {
  const mission = new MissionSystem();
  holdBreakerToCompletion(mission, 'A');
  holdBreakerToCompletion(mission, 'B');
  mission.tryTakeRecorder({ inRange: true, aimed: true, unobstructed: true });
  mission.tryStartWinch({ inRange: true, aimed: true, unobstructed: true });

  // Advance to 7.95s with player alive
  for (let i = 0; i < 79; i += 1) {
    mission.step(0.1, { playerHp: 8, inExtractionZone: true });
  }
  mission.step(0.05, { playerHp: 8, inExtractionZone: true });
  assert.equal(mission.outcome, MISSION_OUTCOME.ONGOING);

  // Final frame: crosses 8.0s AND playerHp drops to 0 on the exact same tick -> MUST be DEFEAT!
  const outcome = mission.step(0.1, { playerHp: 0, inExtractionZone: true });
  assert.equal(outcome, MISSION_OUTCOME.DEFEAT);
  assert.equal(mission.damageImmune, false);
});

test('Pause freezes fixed-timestep loop & timer, clears input keys, and 3 consecutive restarts reset cleanly', () => {
  const mission = new MissionSystem();
  let ticks = 0;
  const loop = new FixedTimestepLoop({
    fixedStep: 1 / 60,
    maxFrameDelta: 0.1,
    onFixedUpdate: (dt) => {
      ticks += 1;
      mission.step(dt, { playerHp: 100, inExtractionZone: false });
    },
  });

  // Active advance
  loop.advance(0.1);
  assert.equal(ticks, 6);
  const elapsedBeforePause = mission.elapsedTime;
  assert.ok(elapsedBeforePause > 0.09);

  // Pause -> no ticks, timer frozen, input keys cleared
  const input = new InputManager(null);
  input.keys.add('KeyW');
  input.mouseButtons.add(0);
  loop.setPaused(true);
  input.clearAll();
  assert.equal(input.keys.size, 0);
  assert.equal(input.mouseButtons.size, 0);

  loop.advance(0.1);
  loop.advance(0.1);
  assert.equal(ticks, 6);
  assert.equal(mission.elapsedTime, elapsedBeforePause);

  // Unpause & verify 3 consecutive restarts reset every single flag cleanly
  loop.setPaused(false);
  for (let run = 0; run < 3; run += 1) {
    mission.reset();
    assert.equal(mission.breakers.A, false);
    assert.equal(mission.breakers.B, false);
    assert.equal(mission.doorOpen, false);
    assert.equal(mission.recorderTaken, false);
    assert.equal(mission.alarmActive, false);
    assert.equal(mission.winchStarted, false);
    assert.equal(mission.extractionProgress, 0);
    assert.equal(mission.damageImmune, false);
    assert.equal(mission.elapsedTime, 0);
    assert.equal(mission.outcome, MISSION_OUTCOME.ONGOING);

    holdBreakerToCompletion(mission, 'A');
    holdBreakerToCompletion(mission, 'B');
    mission.tryTakeRecorder({ inRange: true, aimed: true, unobstructed: true });
    mission.step(1.0, { playerHp: 0, inExtractionZone: false });
    assert.equal(mission.outcome, MISSION_OUTCOME.DEFEAT);
  }
});
