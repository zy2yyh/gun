import test from 'node:test';
import assert from 'node:assert/strict';
import { CollisionWorld, computeRicochetVector } from '../src/physics/collision.js';
import { createLevelData, populateCollisionWorld } from '../src/level/levelData.js';
import { PlayerController, computeFallDamage } from '../src/player/playerController.js';
import { GAME_CONFIG } from '../src/config/gameConfig.js';

function createWorld() {
  const levelData = createLevelData();
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, levelData);
  return { levelData, world };
}

test('Downhill sprint on West Stairs ramp stays smoothly grounded without micro-bouncing', () => {
  const { levelData, world } = createWorld();
  const player = new PlayerController(levelData.playerSpawn);
  // Start at top of West Stairs (Y=10, Z=-37.5) facing South (+Z, yaw=PI) and sprint downhill!
  player.position = { x: -24.4, y: 10.0, z: -37.2 };
  player.yaw = Math.PI;
  player.grounded = true;

  let airborneFrames = 0;
  for (let i = 0; i < 140; i += 1) {
    player.update(1 / 60, { forward: 1, right: 0, sprint: true }, world, GAME_CONFIG.defaultSettings);
    if (!player.grounded) airborneFrames += 1;
  }
  assert.ok(player.position.y < 5.5, `Expected player to descend West Stairs, y=${player.position.y.toFixed(2)}`);
  assert.equal(airborneFrames, 0, `Downhill ramp sprint must stay adhered to slope with 0 airborne bounce frames, got ${airborneFrames}`);
});

test('Coyote time and jump input buffering work reliably without enabling double-jumps', () => {
  const { levelData, world } = createWorld();
  const player = new PlayerController(levelData.playerSpawn);

  // 1. Coyote time: leave ground for 4 frames (~0.067s < 0.11s), press jump -> succeeds!
  player.position = { x: 0, y: 2.0, z: 43.0 };
  player.grounded = true;
  player.coyoteTimer = 0.11;
  for (let i = 0; i < 4; i += 1) {
    player.update(1 / 60, {}, world, GAME_CONFIG.defaultSettings);
  }
  assert.equal(player.grounded, false);
  const coyoteJump = player.update(1 / 60, { jumpPressed: true }, world, GAME_CONFIG.defaultSettings);
  assert.equal(coyoteJump.jumped, true, 'Jump within coyote grace window must succeed');

  // Immediate second jump in mid-air -> MUST be rejected (no double jump!)
  const doubleJump = player.update(1 / 60, { jumpPressed: true }, world, GAME_CONFIG.defaultSettings);
  assert.equal(doubleJump.jumped, false, 'Double jump in mid-air must remain forbidden');

  // 2. Jump buffer: press Space 3 frames before touchdown -> fires immediately upon landing!
  player.position = { x: -10, y: 0.25, z: 43.0 };
  player.velocity = { x: 0, y: -4.0, z: 0 };
  player.grounded = false;
  player.coyoteTimer = 0;
  let bufferedJumped = false;
  for (let i = 0; i < 10; i += 1) {
    const ev = player.update(1 / 60, { jumpPressed: i === 0 }, world, GAME_CONFIG.defaultSettings);
    if (ev.jumped) bufferedJumped = true;
  }
  assert.equal(bufferedJumped, true, 'Buffered jump pressed just before touchdown must trigger on landing');
});

test('Realistic fall damage spares normal jumps while penalizing high drops, and sprint-crouch triggers tactical slide', () => {
  const { levelData, world } = createWorld();
  assert.equal(computeFallDamage(6.9), 0, 'Normal jump landing speed must deal 0 fall damage');
  assert.equal(computeFallDamage(11.0), 0, 'Short ledge hop must deal 0 fall damage');
  assert.ok(computeFallDamage(14.5) >= 20, 'High drop (>4.5m) must deal meaningful fall damage');

  // Sprint-to-crouch tactical slide preserves bounded cover-entry momentum
  const player = new PlayerController(levelData.playerSpawn);
  player.position = { x: -10, y: 0, z: 43.0 };
  player.yaw = 0;
  for (let i = 0; i < 20; i += 1) {
    player.update(1 / 60, { forward: 1, sprint: true }, world, GAME_CONFIG.defaultSettings);
  }
  const slideEv = player.update(1 / 60, { forward: 1, crouchToggled: true }, world, GAME_CONFIG.defaultSettings);
  assert.equal(slideEv.slideStarted, true);
  assert.equal(player.crouched, true);
  const slideSpeed = Math.hypot(player.velocity.x, player.velocity.z);
  assert.ok(slideSpeed > GAME_CONFIG.player.crouchSpeed * 1.5 && slideSpeed <= GAME_CONFIG.player.sprintSpeed + 0.1);
});

test('computeRicochetVector reflects grazing steel hits and suppresses steep or non-metal hits', () => {
  // Grazing shot (15 deg off metal wall normal +X)
  const dir = { x: -0.25, y: 0, z: -0.968 };
  const normal = { x: 1, y: 0, z: 0 };
  const ric = computeRicochetVector(dir, normal, 'metal');
  assert.ok(ric, 'Grazing steel impact must produce ricochet vector');
  assert.ok(ric.x > 0.2 && ric.z < -0.9, 'Reflected vector must bounce cleanly away from wall normal');

  // Direct perpendicular shot -> penetrates/flattens, no ricochet
  assert.equal(computeRicochetVector({ x: -1, y: 0, z: 0 }, normal, 'metal'), null);
  // Concrete grazing shot -> no metallic ricochet
  assert.equal(computeRicochetVector(dir, normal, 'concrete'), null);
});
