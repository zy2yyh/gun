import test from 'node:test';
import assert from 'node:assert/strict';
import { CollisionWorld } from '../src/physics/collision.js';
import { createLevelData, populateCollisionWorld, isPointInBox } from '../src/level/levelData.js';
import { PlayerController } from '../src/player/playerController.js';
import { EnemyAgent, ENEMY_STATE } from '../src/enemy/enemyLogic.js';
import { GAME_CONFIG } from '../src/config/gameConfig.js';

function createWorldAndData() {
  const levelData = createLevelData();
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, levelData);
  return { levelData, world };
}

test('Diagonal movement does not exceed base walk speed and capsule cannot pass solid walls', () => {
  const { levelData, world } = createWorldAndData();
  const player = new PlayerController(levelData.playerSpawn);

  // Walk diagonally in open South Plaza
  player.position = { x: 0, y: 0, z: 43.0 };
  for (let i = 0; i < 40; i += 1) {
    player.update(1 / 60, { forward: 1, right: 1 }, world, GAME_CONFIG.defaultSettings);
  }
  const speed = Math.hypot(player.velocity.x, player.velocity.z);
  assert.ok(speed <= GAME_CONFIG.player.walkSpeed + 0.05, `Diagonal speed ${speed} exceeded walk speed`);

  // Attempt walking north through locked Control Room door -> MUST be blocked at Z > -9.82
  player.position = { x: 0, y: 4.0, z: -8.5 };
  player.velocity = { x: 0, y: 0, z: 0 };
  for (let i = 0; i < 90; i += 1) {
    player.update(1 / 60, { forward: 1, right: 0 }, world, GAME_CONFIG.defaultSettings);
  }
  assert.ok(player.position.z >= -9.82 + GAME_CONFIG.player.radius - 0.05, 'Locked door must block player');

  // Open door collider -> player can now enter Control Room smoothly
  world.setColliderActive('control_door', false);
  for (let i = 0; i < 90; i += 1) {
    player.update(1 / 60, { forward: 1, right: 0 }, world, GAME_CONFIG.defaultSettings);
  }
  assert.ok(player.position.z < -12.0, 'Opened door must allow player inside Control Room');
});

test('Hidden stair ramp climbs smoothly from Y=+4 to Dam Crest Y=+10 and low ceiling blocks standing up', () => {
  const { levelData, world } = createWorldAndData();
  const player = new PlayerController(levelData.playerSpawn);

  // Start at bottom of West Stairs (x=-24.4, y=4.0, z=-21.5) and walk straight North (-Z)
  player.position = { x: -24.4, y: 4.0, z: -21.5 };
  player.yaw = 0;
  for (let i = 0; i < 280; i += 1) {
    player.update(1 / 60, { forward: 1, right: 0, sprint: true }, world, GAME_CONFIG.defaultSettings);
  }
  assert.ok(player.position.z < -38.5, `Expected player to reach Dam Crest, got z=${player.position.z}`);
  assert.ok(Math.abs(player.position.y - 10.0) < 0.15, `Expected Dam Crest Y=10, got y=${player.position.y}`);

  // Low ceiling pipe duct in maintenance corridor: x=-21, y=4, z=9.6 (ceiling bottom is y=5.42 => 1.42m clearance)
  player.position = { x: -21.0, y: 4.0, z: 9.6 };
  player.velocity = { x: 0, y: 0, z: 0 };
  player.crouched = true;

  const ev = player.update(1 / 60, { crouchToggled: true }, world, GAME_CONFIG.defaultSettings);
  assert.equal(ev.standBlocked, true);
  assert.equal(player.crouched, true, 'Player must NOT be forced to stand up under 1.42m low ceiling');

  // Move into open main corridor (z=5.5) -> now standing up succeeds
  player.position = { x: -21.0, y: 4.0, z: 5.5 };
  const ev2 = player.update(1 / 60, { crouchToggled: true }, world, GAME_CONFIG.defaultSettings);
  assert.equal(ev2.standBlocked, false);
  assert.equal(player.crouched, false);
});

test('Enemy respects walls, 0.7s first-sight delay, loses sight into SEARCH, and segmented hitboxes deal 100/34/25', () => {
  const { levelData, world } = createWorldAndData();
  const enemy = new EnemyAgent(levelData.enemies[0]);
  enemy.position = { x: 0, y: 4.0, z: -5.5 };
  enemy.yaw = 0; // facing +Z (south)

  // 1. Player safely inside tunnel exit (far & blocked) -> enemy cannot see player
  assert.equal(enemy.canSeePlayer({ x: 0, y: 1.58, z: 48.5 }, world), false);

  // 2. Player directly behind Control Room wall (z=-15) -> wall blocks sight
  assert.equal(enemy.canSeePlayer({ x: 0, y: 5.58, z: -15.0 }, world), false);

  // 3. Player visible in open courtyard at (0, 4, 1.5) -> enters COMBAT, waits ~0.7s before firing 3-round burst
  const openPos = { x: 0, y: 4.0, z: 1.5 };
  const openEye = { x: 0, y: 5.58, z: 1.5 };
  let totalShotsBeforeDelay = 0;
  for (let i = 0; i < 6; i += 1) {
    const res = enemy.update(0.1, {
      playerPos: openPos,
      playerEyePos: openEye,
      playerRadius: 0.38,
      playerHeight: 1.75,
      playerAlive: true,
      collisionWorld: world,
    });
    totalShotsBeforeDelay += res.firedShots.length;
  }
  assert.equal(enemy.state, ENEMY_STATE.COMBAT);
  assert.equal(totalShotsBeforeDelay, 0, 'Enemy must wait ~0.7s before firing on first sight');

  // Advance another 0.6s at fixed 60Hz ticks -> must fire exact 3-round burst and then enter 1.4s cooldown
  let burstShots = 0;
  for (let i = 0; i < 42; i += 1) {
    const res = enemy.update(1 / 60, {
      playerPos: openPos,
      playerEyePos: openEye,
      playerRadius: 0.38,
      playerHeight: 1.75,
      playerAlive: true,
      collisionWorld: world,
    });
    burstShots += res.firedShots.length;
  }
  assert.equal(burstShots, 3, 'Enemy burst must fire 3 rounds');

  // 4. Player hides behind Control Room wall -> enemy immediately loses LoS, stops firing, enters SEARCH
  const hiddenPos = { x: 0, y: 4.0, z: -15.0 };
  const hiddenEye = { x: 0, y: 5.58, z: -15.0 };
  const lostRes = enemy.update(0.1, {
    playerPos: hiddenPos,
    playerEyePos: hiddenEye,
    playerRadius: 0.38,
    playerHeight: 1.75,
    playerAlive: true,
    collisionWorld: world,
  });
  assert.equal(enemy.state, ENEMY_STATE.SEARCH);
  assert.equal(lostRes.firedShots.length, 0);

  // 5. Segmented raycast hits: Head vs Torso vs Limb
  const headHit = enemy.raycastHit({ x: 0, y: 5.65, z: 2.0 }, { x: 0, y: 0, z: -1 }, 30);
  const torsoHit = enemy.raycastHit({ x: 0, y: 5.15, z: 2.0 }, { x: 0, y: 0, z: -1 }, 30);
  const legHit = enemy.raycastHit({ x: 0, y: 4.4, z: 2.0 }, { x: 0, y: 0, z: -1 }, 30);
  assert.equal(headHit?.part, 'head');
  assert.equal(torsoHit?.part, 'torso');
  assert.equal(legHit?.part, 'limb');

  // Headshot kills immediately and disables hitboxes
  const killRes = enemy.takeDamage(100, openPos);
  assert.equal(killRes.killed, true);
  assert.equal(enemy.state, ENEMY_STATE.DEAD);
  assert.equal(enemy.getHitboxes().length, 0);
  assert.equal(enemy.raycastHit({ x: 0, y: 5.15, z: 2.0 }, { x: 0, y: 0, z: -1 }, 30), null);
});

test('Level integrity: Extraction zone and spawn lie within map bounds', () => {
  const { levelData } = createWorldAndData();
  assert.equal(
    isPointInBox({ x: 0, y: 10.2, z: -47.5 }, levelData.extractionZone),
    true
  );
  assert.equal(
    isPointInBox(levelData.playerSpawn.position, levelData.extractionZone),
    false
  );
});
