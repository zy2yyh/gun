import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { InputManager } from '../src/core/input.js';
import { WeaponSystem, WEAPON_SLOT, computeKnifeDamage } from '../src/weapon/weaponSystem.js';
import { WeaponViewmodel } from '../src/render/weaponViewmodel.js';
import { PlayerController } from '../src/player/playerController.js';
import { CollisionWorld } from '../src/physics/collision.js';
import { createLevelData, populateCollisionWorld } from '../src/level/levelData.js';
import { GAME_CONFIG } from '../src/config/gameConfig.js';

const NO_INPUT = {
  fireHeld: false,
  firePressed: false,
  secondaryPressed: false,
  aimHeld: false,
  reloadPressed: false,
  weaponSwitchPressed: false,
  selectWeapon: null,
  isSprinting: false,
};

test('KeyQ and Digit1/Digit2 emit weapon switching signals cleanly without conflicting with existing keys', () => {
  const input = new InputManager(null);

  input._onKeyDown({ code: 'KeyQ', preventDefault() {} });
  const f1 = input.consumeFrameState();
  assert.equal(f1.weaponSwitchPressed, true);
  assert.equal(f1.selectWeapon, null);

  // Holding KeyQ must not repeat edge
  input._onKeyDown({ code: 'KeyQ', preventDefault() {} });
  assert.equal(input.consumeFrameState().weaponSwitchPressed, false);

  input._onKeyDown({ code: 'Digit2', preventDefault() {} });
  assert.equal(input.consumeFrameState().selectWeapon, 'knife');

  input._onKeyDown({ code: 'Digit1', preventDefault() {} });
  assert.equal(input.consumeFrameState().selectWeapon, 'rifle');
});

test('WeaponSystem switches rifle <-> knife via Q, cancels reload/ADS, and executes light/heavy melee without spending ammo', () => {
  const weapon = new WeaponSystem();
  assert.equal(weapon.activeWeapon, WEAPON_SLOT.RIFLE);
  assert.equal(weapon.isKnifeEquipped(), false);

  // Fire 2 rounds then start reload
  weapon.update(0.1, { ...NO_INPUT, fireHeld: true });
  weapon.update(0.1, { ...NO_INPUT, fireHeld: true });
  weapon.update(0.01, { ...NO_INPUT, reloadPressed: true });
  assert.equal(weapon.isReloading, true);

  // Press Q mid-reload -> cancels reload and swaps smoothly to knife
  const sw = weapon.update(0.01, { ...NO_INPUT, weaponSwitchPressed: true });
  assert.equal(sw.weaponSwitchStarted, true);
  assert.equal(sw.weaponSwappedTo, WEAPON_SLOT.KNIFE);
  assert.equal(weapon.isReloading, false);

  // Advance past switch duration
  for (let i = 0; i < 6; i += 1) weapon.update(0.06, NO_INPUT);
  assert.equal(weapon.activeWeapon, WEAPON_SLOT.KNIFE);
  assert.equal(weapon.isKnifeEquipped(), true);
  assert.equal(weapon.startReload(), false, 'Reload must be disabled while knife is equipped');

  const magBefore = weapon.mag;
  const shotsBefore = weapon.shotsFired;

  // Light slash (LMB / F)
  const light = weapon.update(0.05, { ...NO_INPUT, firePressed: true });
  assert.equal(light.fired, false);
  assert.ok(light.meleeAttack);
  assert.equal(light.meleeAttack.type, 'light');
  assert.equal(light.meleeAttack.damage, GAME_CONFIG.knife.lightDamage);
  assert.equal(weapon.mag, magBefore, 'Knife slash must never consume rifle ammo');
  assert.equal(weapon.shotsFired, shotsBefore);

  // Wait cooldown -> Heavy lunge thrust (RMB)
  for (let i = 0; i < 10; i += 1) weapon.update(0.06, NO_INPUT);
  const heavy = weapon.update(0.05, { ...NO_INPUT, secondaryPressed: true });
  assert.ok(heavy.meleeAttack);
  assert.equal(heavy.meleeAttack.type, 'heavy');
  assert.equal(heavy.meleeAttack.damage, GAME_CONFIG.knife.heavyDamage);

  // Backstab damage calculation
  assert.equal(computeKnifeDamage('light', false), 55);
  assert.equal(computeKnifeDamage('light', true), 110);
  assert.equal(computeKnifeDamage('heavy', true), 200);

  // Toggle back to rifle via Q
  weapon.update(0.01, { ...NO_INPUT, weaponSwitchPressed: true });
  for (let i = 0; i < 6; i += 1) weapon.update(0.06, NO_INPUT);
  assert.equal(weapon.activeWeapon, WEAPON_SLOT.RIFLE);

  // Reset always restores rifle
  weapon.requestWeaponSwitch(WEAPON_SLOT.KNIFE);
  for (let i = 0; i < 6; i += 1) weapon.update(0.06, NO_INPUT);
  weapon.reset();
  assert.equal(weapon.activeWeapon, WEAPON_SLOT.RIFLE);
  assert.equal(weapon.isSwitchingWeapon(), false);
});

test('Knife mobility multiplier boosts movement speed and WeaponViewmodel toggles knifeRoot cleanly with +0 rifle DC', () => {
  const levelData = createLevelData();
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, levelData);

  const pRifle = new PlayerController(levelData.playerSpawn);
  const pKnife = new PlayerController(levelData.playerSpawn);
  pRifle.position = { x: -10, y: 0, z: 43.0 };
  pKnife.position = { x: -10, y: 0, z: 43.0 };

  for (let i = 0; i < 18; i += 1) {
    pRifle.update(1 / 60, { forward: 1, right: 0, speedMultiplier: 1.0 }, world, GAME_CONFIG.defaultSettings);
    pKnife.update(1 / 60, { forward: 1, right: 0, speedMultiplier: GAME_CONFIG.knife.speedMultiplier }, world, GAME_CONFIG.defaultSettings);
  }
  const vRifle = Math.hypot(pRifle.velocity.x, pRifle.velocity.z);
  const vKnife = Math.hypot(pKnife.velocity.x, pKnife.velocity.z);
  assert.ok(vKnife > vRifle * 1.10, `Knife speed (${vKnife.toFixed(2)}) must exceed rifle speed (${vRifle.toFixed(2)})`);

  // Mock canvas for WeaponViewmodel in headless Node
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
    assert.ok(vm.knifeRoot, 'WeaponViewmodel must construct procedural knifeRoot');
    assert.equal(vm.knifeRoot.visible, false, 'Knife must start hidden while rifle is equipped');
    assert.equal(vm.weaponMesh.visible, true);

    const w = new WeaponSystem();
    w.requestWeaponSwitch(WEAPON_SLOT.KNIFE);
    for (let i = 0; i < 6; i += 1) w.update(0.06, NO_INPUT);
    vm.update(0.016, pKnife, w, 0, false, 1.0, false);
    assert.equal(vm.knifeRoot.visible, true, 'Knife viewmodel must become visible after Q switch');
    assert.equal(vm.weaponMesh.visible, false, 'Rifle viewmodel must hide while knife is equipped');
  } finally {
    globalThis.document = prevDoc;
  }
});
