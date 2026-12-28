import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DIFFICULTY_PRESETS,
  getDifficultyPreset,
  computeBallisticDamage,
  computeStanceBallistics,
  computeEnemyEffectiveSpread,
} from '../src/config/combatBalance.js';
import { WeaponSystem } from '../src/weapon/weaponSystem.js';
import { EnemyAgent } from '../src/enemy/enemyLogic.js';
import { createLevelData, populateCollisionWorld } from '../src/level/levelData.js';
import { CollisionWorld } from '../src/physics/collision.js';
import { GAME_CONFIG } from '../src/config/gameConfig.js';

test('Difficulty presets scale monotonically across Recruit < Tactical < Veteran while preserving 1.0x Tactical baseline', () => {
  const r = getDifficultyPreset('recruit');
  const t = getDifficultyPreset('tactical');
  const v = getDifficultyPreset('veteran');

  assert.equal(t.enemyHpScale, 1.0);
  assert.equal(t.enemyDamageScale, 1.0);
  assert.equal(t.enemyReactionScale, 1.0);
  assert.equal(t.enemySpreadScale, 1.0);

  assert.ok(r.enemyHpScale < t.enemyHpScale && t.enemyHpScale < v.enemyHpScale);
  assert.ok(r.enemyDamageScale < t.enemyDamageScale && t.enemyDamageScale < v.enemyDamageScale);
  assert.ok(r.enemyReactionScale > t.enemyReactionScale && t.enemyReactionScale > v.enemyReactionScale);
  assert.ok(r.enemySpreadScale > t.enemySpreadScale && t.enemySpreadScale > v.enemySpreadScale);
  assert.equal(Object.keys(DIFFICULTY_PRESETS).length, 3);
});

test('Ballistic distance falloff preserves full close/mid lethality and tapers cleanly past 38m (headshots lethal to 55m)', () => {
  assert.equal(computeBallisticDamage('torso', 20), 34);
  assert.equal(computeBallisticDamage('torso', 38), 34);
  const longTorso = computeBallisticDamage('torso', 72);
  assert.ok(longTorso >= 24 && longTorso < 34, `Long-range torso dmg should taper smoothly, got ${longTorso}`);

  assert.equal(computeBallisticDamage('head', 50), 100, 'Headshot must stay lethal up to 55m');
  assert.ok(computeBallisticDamage('head', 85) >= 80 && computeBallisticDamage('head', 85) < 100);
});

test('Crouch & ADS stance synergy reduces recoil and spread while suppressing moving hipfire penalty', () => {
  const standStill = computeStanceBallistics(false, 0, 0);
  const crouchStill = computeStanceBallistics(true, 0, 0);
  const hipRun = computeStanceBallistics(false, 0, 6.0);
  const adsWalk = computeStanceBallistics(false, 1.0, 4.5);

  assert.ok(crouchStill.recoilScale < standStill.recoilScale);
  assert.ok(crouchStill.spreadScale < standStill.spreadScale);
  assert.ok(hipRun.spreadScale > standStill.spreadScale);
  assert.ok(adsWalk.spreadScale < hipRun.spreadScale);

  const wStand = new WeaponSystem();
  const wCrouch = new WeaponSystem();
  const s1 = wStand.update(0.1, { fireHeld: true, isCrouched: false, moveSpeed: 0 });
  const s2 = wCrouch.update(0.1, { fireHeld: true, isCrouched: true, moveSpeed: 0 });
  assert.ok(s2.recoilKickPitch < s1.recoilKickPitch, 'Crouched firing must exhibit reduced recoil kick');
});

test('Enemy suppression widens return-fire spread on hit/near-miss, decays over time, and respects difficulty HP', () => {
  const levelData = createLevelData();
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, levelData);

  const enemy = new EnemyAgent(levelData.enemies[0], GAME_CONFIG.enemy, 101);
  enemy.reset('veteran');
  assert.equal(enemy.hp, 120, 'Veteran guard must spawn with 120 HP');

  enemy.reset('recruit');
  assert.equal(enemy.hp, 85, 'Recruit guard must spawn with 85 HP');

  enemy.reset('tactical');
  assert.equal(enemy.hp, 100);
  assert.equal(enemy.suppression, 0);

  enemy.notifyNearMiss(0.4);
  assert.ok(enemy.suppression >= 0.39);
  const calmSpread = computeEnemyEffectiveSpread(0.025, 0, { targetMoving: false, targetCrouched: false });
  const supSpread = computeEnemyEffectiveSpread(0.025, enemy.suppression, { targetMoving: true, targetCrouched: true });
  assert.ok(supSpread > calmSpread * 1.4, 'Suppressed guard firing at moving/crouched player must widen spread fairly');

  // Suppression decays cleanly back to 0 over ~2.4s
  for (let i = 0; i < 30; i += 1) {
    enemy.update(0.1, {
      playerPos: { x: 0, y: 0, z: 48 },
      playerEyePos: { x: 0, y: 1.58, z: 48 },
      playerRadius: 0.38,
      playerHeight: 1.75,
      playerAlive: false,
      collisionWorld: world,
    });
  }
  assert.equal(enemy.suppression, 0);
});
