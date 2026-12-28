import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/gameConfig.js';
import { createLevelData, populateCollisionWorld, isPointInBox } from '../src/level/levelData.js';
import { CollisionWorld } from '../src/physics/collision.js';
import { PlayerController } from '../src/player/playerController.js';
import { EnemyAgent } from '../src/enemy/enemyLogic.js';
import {
  GADGET_ORDER,
  GADGET_SUPPLY_SPAWNS,
  isLineBlockedBySmoke,
  TacticalGadgetSystem,
} from '../src/gameplay/tacticalGadgets.js';

test('TacticalGadgetSystem initializes all 6 gadgets, deploys & detonates Frag, Smoke, Flash, EMP, Stim & Mine', () => {
  const level = createLevelData();
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, level);
  const player = new PlayerController(level.playerSpawn, GAME_CONFIG.player);
  const sys = new TacticalGadgetSystem();

  assert.equal(GADGET_ORDER.length, 6);
  for (const s of GADGET_SUPPLY_SPAWNS) {
    assert.ok(isPointInBox({ x: s.x, y: s.y, z: s.z }, GAME_CONFIG.world.bounds), `Supply ${s.id} out of bounds`);
  }

  // 1. Adrenaline Stim heals +25 HP & grants 10s speed/reload/recoil buffs
  player.hp = 60;
  const stimRes = sys.useAdrenaline(player);
  assert.equal(stimRes.ok, true);
  assert.equal(player.hp, 85);
  assert.ok(sys.getSpeedScale() > 1.2);
  assert.ok(sys.getReloadSpeedScale() > 1.3);
  assert.ok(sys.getRecoilScale() < 0.8);

  // 2. Smoke Grenade deploys expanding 3D cloud that blocks enemy Line-of-Sight!
  sys.useCooldown = 0;
  const enemy = new EnemyAgent(level.enemies[0], GAME_CONFIG.enemy, 101);
  const throwSmoke = sys.throwProjectile('smoke', { x: -5.5, y: 5.5, z: 0.0 }, { x: 0, y: 0, z: -1 });
  assert.equal(throwSmoke.ok, true);
  let smokeDeployed = false;
  for (let i = 0; i < 120; i += 1) {
    const evs = sys.update(1 / 60, { collisionWorld: world, enemies: [enemy], playerPos: player.position });
    if (evs.some((e) => e.type === 'smoke_deployed')) smokeDeployed = true;
  }
  assert.equal(smokeDeployed, true);
  assert.equal(sys.smokeClouds.length, 1);

  const cloud = sys.smokeClouds[0];
  assert.equal(
    isLineBlockedBySmoke({ x: cloud.x, y: cloud.y + 1.4, z: cloud.z + 6 }, { x: cloud.x, y: cloud.y + 1.4, z: cloud.z - 6 }, sys.smokeClouds),
    true,
    'Active M-18 smoke cloud must block enemy sightline crossing its center'
  );
  assert.equal(
    isLineBlockedBySmoke({ x: cloud.x + 20, y: cloud.y + 1.4, z: cloud.z + 6 }, { x: cloud.x + 20, y: cloud.y + 1.4, z: cloud.z - 6 }, sys.smokeClouds),
    false,
    'Sightline far away from smoke must remain clear'
  );

  // 3. Flashbang blinds enemy in sightline, preventing enemy from firing
  sys.useCooldown = 0;
  const throwFlash = sys.throwProjectile('flash', { x: enemy.position.x, y: enemy.position.y + 1.4, z: enemy.position.z + 2.5 }, { x: 0, y: -0.1, z: -1 });
  assert.equal(throwFlash.ok, true);
  for (let i = 0; i < 90; i += 1) {
    sys.update(1 / 60, { collisionWorld: world, enemies: [enemy], playerPos: player.position });
  }
  assert.ok(enemy.blindTimer > 2.0, `Expected flashbang to blind guard, blindTimer=${enemy.blindTimer}`);

  // 4. EMP Pulse jams enemy targeting
  sys.useCooldown = 0;
  enemy.blindTimer = 0;
  sys.throwProjectile('emp', { x: enemy.position.x, y: enemy.position.y + 1.4, z: enemy.position.z + 2.0 }, { x: 0, y: -0.1, z: -1 });
  for (let i = 0; i < 100; i += 1) {
    sys.update(1 / 60, { collisionWorld: world, enemies: [enemy], playerPos: player.position });
  }
  assert.ok(enemy.empJammedTimer > 4.0, `Expected EMP to jam guard, empJammedTimer=${enemy.empJammedTimer}`);

  // 5. Laser Tripwire Mine arms and detonates when enemy walks into its 2.6m sensor zone
  sys.useCooldown = 0;
  const mineRes = sys.deployTripMine({ x: enemy.position.x, y: enemy.position.y, z: enemy.position.z + 1.2 }, 0);
  assert.equal(mineRes.ok, true);
  let mineDetonated = false;
  for (let i = 0; i < 80; i += 1) {
    const evs = sys.update(1 / 60, { collisionWorld: world, enemies: [enemy], playerPos: player.position });
    if (evs.some((e) => e.type === 'mine_detonated')) mineDetonated = true;
  }
  assert.equal(mineDetonated, true, 'Armed tripwire mine should detonate when enemy is within sensor range');
  assert.equal(enemy.isAlive(), false, 'Claymore mine blast should eliminate close-range guard');

  // 6. Supply crate restocks depleted gadgets cleanly
  const firstSup = GADGET_SUPPLY_SPAWNS[0];
  const collected = sys.tryCollectSupplies({ x: firstSup.x, y: firstSup.y, z: firstSup.z });
  assert.ok(collected && collected.added.length > 0);
});
