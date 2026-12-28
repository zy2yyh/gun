import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createLevelData, populateCollisionWorld } from '../src/level/levelData.js';
import { CollisionWorld } from '../src/physics/collision.js';
import { PlayerController } from '../src/player/playerController.js';
import { WeaponSystem } from '../src/weapon/weaponSystem.js';
import { WeaponViewmodel } from '../src/render/weaponViewmodel.js';
import { PickupManager } from '../src/game/pickupSystem.js';
import { GrenadeSystem, computeBlastDamage } from '../src/game/grenadeSystem.js';
import { GAME_CONFIG } from '../src/config/gameConfig.js';

function createWorld() {
  const levelData = createLevelData();
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, levelData);
  return { levelData, world };
}

test('All 8 battlefield pickups sit cleanly on walkable ground and obey touch-to-pickup without wasting full stats', () => {
  const { levelData, world } = createWorld();
  assert.equal(levelData.pickups.length, 8);

  // Verify every pickup stands on solid ground
  for (const p of levelData.pickups) {
    const pos = { ...p.position };
    const vel = { x: 0, y: -1, z: 0 };
    const res = world.moveCapsule(pos, vel, 0.35, 1.5, 1 / 60, 0.3);
    assert.equal(res.grounded, true, `Pickup ${p.id} must be grounded on solid floor`);
    assert.ok(Math.abs(pos.y - p.position.y) < 0.25, `Pickup ${p.id} Y drifted from ${p.position.y} to ${pos.y}`);
  }

  const player = new PlayerController(levelData.playerSpawn);
  const weapon = new WeaponSystem();
  const grenades = new GrenadeSystem();
  const pickups = new PickupManager(levelData.pickups);

  // 1. Medkit must NOT be consumed when player HP is full (100)
  const medCorridor = levelData.pickups.find((p) => p.id === 'medkit_corridor');
  let got = pickups.update(medCorridor.position, { player, weapon, grenades });
  assert.equal(got.length, 0, 'Medkit must not be consumed at full HP');

  // Take 50 damage -> touch medkit -> restores +35 HP (50 -> 85) and consumes strictly once
  player.applyDamage(50);
  got = pickups.update(medCorridor.position, { player, weapon, grenades });
  assert.equal(got.length, 1);
  assert.equal(got[0].type, 'medkit');
  assert.equal(got[0].applied, 35);
  assert.equal(player.hp, 85);

  // Touching same medkit again yields nothing
  assert.equal(pickups.update(medCorridor.position, { player, weapon, grenades }).length, 0);

  // 2. Ammo crate must NOT be consumed when reserve is already at max (180)
  const ammoA = levelData.pickups.find((p) => p.id === 'ammo_zoneA');
  weapon.reserve = GAME_CONFIG.weapon.maxReserve;
  assert.equal(pickups.update(ammoA.position, { player, weapon, grenades }).length, 0);

  weapon.reserve = 100;
  got = pickups.update(ammoA.position, { player, weapon, grenades });
  assert.equal(got.length, 1);
  assert.equal(got[0].applied, 30);
  assert.equal(weapon.reserve, 130);

  // 3. Grenade crate tops up count up to maxCount (4)
  const fragA = levelData.pickups.find((p) => p.id === 'grenade_zoneA');
  got = pickups.update(fragA.position, { player, weapon, grenades });
  assert.equal(got.length, 1);
  assert.equal(grenades.count, 4);

  // 4. Heavy Weapon M-249 SAW pickup unlocks & equips SAW with 100-rd belt
  const sawCrate = levelData.pickups.find((p) => p.id === 'weapon_saw_terrace');
  got = pickups.update(sawCrate.position, { player, weapon, grenades });
  assert.equal(got.length, 1);
  assert.equal(got[0].unlocked, true);
  assert.equal(weapon.heavyUnlocked, true);
  assert.equal(weapon.activeWeapon, 'saw');
  assert.equal(weapon.mag, 100);
  assert.equal(weapon.config.rpm, 780);

  // Switching back to M-01A rifle preserves independent ammo pools
  assert.equal(weapon.toggleWeapon(), true);
  assert.equal(weapon.activeWeapon, 'rifle');
  assert.equal(weapon.reserve, 130);

  // Clean reset restores all pickups & reverts weapon to rifle-only
  pickups.reset();
  weapon.reset();
  grenades.reset();
  assert.equal(pickups.items.every((p) => !p.consumed), true);
  assert.equal(weapon.heavyUnlocked, false);
  assert.equal(weapon.activeWeapon, 'rifle');
  assert.equal(grenades.count, GAME_CONFIG.grenade.initialCount);
});

test('M-67 Frag Grenade bounces off floor/walls, detonates after 2.2s fuse, and computes distance-attenuated blast damage', () => {
  const { world } = createWorld();
  const gs = new GrenadeSystem();
  assert.equal(gs.count, 2);

  const g = gs.tryThrow({ x: 0, y: 1.58, z: 43.0 }, { x: 0, y: 0.15, z: -1 });
  assert.ok(g);
  assert.equal(gs.count, 1);

  let totalBounces = 0;
  let detonations = [];
  for (let i = 0; i < 160; i += 1) {
    const step = gs.update(1 / 60, world);
    totalBounces += step.bounces.length;
    detonations.push(...step.detonations);
  }
  assert.ok(totalBounces >= 1, 'Thrown grenade must bounce off ground/cover');
  assert.equal(detonations.length, 1, 'Grenade must detonate cleanly once fuse expires');
  assert.equal(gs.activeGrenades.length, 0);

  // Blast damage curve check
  assert.equal(computeBlastDamage(0.5), GAME_CONFIG.grenade.maxDamage);
  assert.ok(computeBlastDamage(4.5) > 0 && computeBlastDamage(4.5) < GAME_CONFIG.grenade.maxDamage);
  assert.equal(computeBlastDamage(8.0), 0);
});

test('WeaponViewmodel builds procedural M-249 SAW root hidden by default (+0 rifle DC)', () => {
  const prevDoc = globalThis.document;
  const mockGrad = { addColorStop() {} };
  const makeMockCtx = () => ({
    fillStyle: '', strokeStyle: '', lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', globalAlpha: 1,
    globalCompositeOperation: 'source-over', font: '', textAlign: '', textBaseline: '',
    shadowColor: '', shadowBlur: 0, shadowOffsetY: 0,
    fillRect() {}, strokeRect() {}, clearRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arc() {}, ellipse() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    fill() {}, stroke() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
    fillText() {}, strokeText() {}, setLineDash() {}, clip() {}, rect() {}, drawImage() {},
    createLinearGradient: () => mockGrad, createRadialGradient: () => mockGrad,
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData() {},
  });
  globalThis.document = { createElement: () => ({ width: 512, height: 512, getContext: () => makeMockCtx(), style: {} }) };
  try {
    const cam = new THREE.PerspectiveCamera(58, 16 / 9, 0.02, 10);
    const vm = new WeaponViewmodel(cam);
    assert.ok(vm.sawRoot);
    assert.equal(vm.sawRoot.visible, false);
    assert.equal(vm.weaponMesh.visible, true);
  } finally {
    globalThis.document = prevDoc;
  }
});
