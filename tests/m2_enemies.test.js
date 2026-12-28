import test from 'node:test';
import assert from 'node:assert/strict';
import { createLevelData, populateCollisionWorld } from '../src/level/levelData.js';
import { CollisionWorld } from '../src/physics/collision.js';
import { EnemyAgent, ENEMY_STATE, findNearestFreeCover } from '../src/enemy/enemyLogic.js';
import { GAME_CONFIG } from '../src/config/gameConfig.js';

function createWorld() {
  const levelData = createLevelData();
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, levelData);
  return { levelData, world };
}

test('M2 roster populates 8 initial guards (2 per zone) + 2 dormant perimeter reinforcements on valid floors', () => {
  const { levelData, world } = createWorld();
  assert.equal(levelData.enemies.length, 8, 'Must spawn 8 initial patrol guards per gun.md §3');
  assert.equal(levelData.reinforcementEnemies.length, 2, 'Must configure 2 alarm reinforcements');

  const zoneCounts = {};
  for (const e of levelData.enemies) {
    zoneCounts[e.zone] = (zoneCounts[e.zone] || 0) + 1;
  }
  assert.equal(zoneCounts.courtyard, 2);
  assert.equal(zoneCounts.zoneA, 2);
  assert.equal(zoneCounts.zoneB, 2);
  assert.equal(zoneCounts.damCrest, 2);

  // Every spawn must stand cleanly on solid ground (zero falling into void or stuck inside walls)
  for (const def of [...levelData.enemies, ...levelData.reinforcementEnemies]) {
    const pos = { ...def.spawn };
    const vel = { x: 0, y: -1, z: 0 };
    const res = world.moveCapsule(pos, vel, GAME_CONFIG.enemy.radius, GAME_CONFIG.enemy.height, 1 / 60, 0.35);
    assert.equal(res.grounded, true, `Enemy ${def.id} spawn must stand on solid ground`);
    assert.ok(Math.abs(pos.y - def.spawn.y) < 0.25, `Enemy ${def.id} spawn Y drifted from ${def.spawn.y} to ${pos.y}`);
  }

  // Reinforcements must spawn far (>40m) from Control Room recorder so they never pop in front of the player
  const rec = levelData.interactables.recorder.position;
  for (const rDef of levelData.reinforcementEnemies) {
    const d = Math.hypot(rDef.spawn.x - rec.x, rDef.spawn.z - rec.z);
    assert.ok(d > 40, `Reinforcement ${rDef.id} must spawn far from Control Room (>40m), got ${d.toFixed(1)}m`);
  }
});

test('Alarm reinforcements start dormant, deploy strictly once on alarm, and reset cleanly across restarts', () => {
  const { levelData } = createWorld();
  const reinf = levelData.reinforcementEnemies.map((def, i) => new EnemyAgent(def, GAME_CONFIG.enemy, 500 + i * 19));

  for (const agent of reinf) {
    assert.equal(agent.active, false);
    assert.equal(agent.isAlive(), false);
    assert.equal(agent.getHitboxes().length, 0);
  }

  // First activation succeeds; duplicate activation is idempotent
  assert.equal(reinf[0].activateReinforcement(), true);
  assert.equal(reinf[0].activateReinforcement(), false);
  assert.equal(reinf[0].active, true);
  assert.equal(reinf[0].isAlive(), true);
  assert.ok(reinf[0].getHitboxes().length > 0);

  // Clean reset restores dormant state
  reinf[0].reset();
  assert.equal(reinf[0].active, false);
  assert.equal(reinf[0].isAlive(), false);
});

test('Damaged guards seek nearest unoccupied cover without stacking and respect firing orientation discipline', () => {
  const { levelData, world } = createWorld();
  const g1 = new EnemyAgent(levelData.enemies[0], GAME_CONFIG.enemy, 101);
  const g2 = new EnemyAgent(levelData.enemies[1], GAME_CONFIG.enemy, 138);
  g1.position = { x: -4.0, y: 4.0, z: -5.5 };
  g2.position = { x: -3.0, y: 4.0, z: -5.5 };

  // Both guards take non-lethal fire and request cover simultaneously -> must claim distinct cover spots!
  const playerPos = { x: 0, y: 4.0, z: 1.5 };
  const playerEye = { x: 0, y: 5.58, z: 1.5 };
  g1.takeDamage(34, playerPos);
  g2.takeDamage(34, playerPos);

  const occupied = new Set();
  g1.update(0.05, {
    playerPos,
    playerEyePos: playerEye,
    playerRadius: 0.38,
    playerHeight: 1.75,
    playerAlive: true,
    collisionWorld: world,
    coverSpots: levelData.coverSpots,
    occupiedCoverIds: occupied,
  });
  g2.update(0.05, {
    playerPos,
    playerEyePos: playerEye,
    playerRadius: 0.38,
    playerHeight: 1.75,
    playerAlive: true,
    collisionWorld: world,
    coverSpots: levelData.coverSpots,
    occupiedCoverIds: occupied,
  });

  assert.ok(g1.claimedCoverId, 'Damaged guard 1 must claim a nearby cover spot');
  assert.ok(g2.claimedCoverId, 'Damaged guard 2 must claim a nearby cover spot');
  assert.notEqual(g1.claimedCoverId, g2.claimedCoverId, 'Two guards must not stack onto the same cover anchor');

  // Facing discipline: guard turned 180° away must turn before releasing a burst shot
  const g3 = new EnemyAgent(levelData.enemies[0], GAME_CONFIG.enemy, 202);
  g3.position = { x: 0, y: 4.0, z: -5.5 };
  g3.state = ENEMY_STATE.COMBAT;
  g3.sightDelayTimer = 0;
  g3.yaw = Math.PI; // facing directly away (-Z) from player at +Z
  const backRes = g3.update(1 / 60, {
    playerPos,
    playerEyePos: playerEye,
    playerRadius: 0.38,
    playerHeight: 1.75,
    playerAlive: true,
    collisionWorld: world,
  });
  assert.equal(backRes.firedShots.length, 0, 'Guard facing away must not fire backward before turning toward player');

  // Helper sanity check
  const nearest = findNearestFreeCover({ x: 0, y: 4, z: -5.5 }, levelData.coverSpots, new Set(), playerPos);
  assert.ok(nearest && nearest.zone === 'courtyard');
});

test('Enemy obstacle-avoidance steering navigates around a blocking cover obstacle instead of stalling permanently', () => {
  const { levelData, world } = createWorld();
  const guard = new EnemyAgent(levelData.enemies[0], GAME_CONFIG.enemy, 303);
  // Place guard right behind courtyard center cover (court_cover_c1 at x=0, z=-2.2) targeting opposite side (x=0, z=1.0)
  guard.position = { x: 0, y: 4.0, z: -3.2 };
  guard.investigateTarget = { x: 0, y: 4.0, z: 1.2 };
  guard.state = ENEMY_STATE.INVESTIGATE;

  for (let i = 0; i < 240; i += 1) {
    guard.update(1 / 60, {
      playerPos: { x: 0, y: 0, z: 48 },
      playerEyePos: { x: 0, y: 1.58, z: 48 },
      playerRadius: 0.38,
      playerHeight: 1.75,
      playerAlive: false,
      collisionWorld: world,
    });
  }
  // Should have steered laterally past the cover obstacle rather than remaining pinned at x=0, z=-3.0
  const displaced = Math.hypot(guard.position.x - 0, guard.position.z - -3.2);
  assert.ok(displaced > 1.5, `Guard must steer around blocking cover obstacle, displacement was ${displaced.toFixed(2)}m`);
});
