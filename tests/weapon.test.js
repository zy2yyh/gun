import test from 'node:test';
import assert from 'node:assert/strict';
import { WeaponSystem } from '../src/weapon/weaponSystem.js';

const NO_INPUT = {
  fireHeld: false,
  firePressed: false,
  aimHeld: false,
  reloadPressed: false,
  isSprinting: false,
};

test('Weapon ammo conservation across firing, partial reload, empty reload, and reserve exhaustion', () => {
  const weapon = new WeaponSystem();
  const initialTotal = weapon.getTotalAmmo();
  assert.equal(weapon.mag, 30);
  assert.equal(weapon.reserve, 120);
  assert.equal(initialTotal, 150);

  // Fire 7 rounds at 600 RPM (0.1s per shot)
  let fired = 0;
  for (let i = 0; i < 7; i += 1) {
    const res = weapon.update(0.1, { ...NO_INPUT, fireHeld: true });
    if (res.fired) fired += 1;
  }
  assert.equal(fired, 7);
  assert.equal(weapon.mag, 23);
  assert.equal(weapon.reserve, 120);
  assert.equal(weapon.getTotalAmmo() + weapon.shotsFired, initialTotal);

  // Partial reload: must deduct ONLY the 7 missing rounds after 1.9s, and block firing while reloading!
  const startRes = weapon.update(0.01, { ...NO_INPUT, reloadPressed: true });
  assert.equal(startRes.reloadStarted, true);
  assert.equal(weapon.isReloading, true);

  // Try firing mid-reload -> MUST be blocked
  const midFire = weapon.update(0.5, { ...NO_INPUT, fireHeld: true });
  assert.equal(midFire.fired, false);
  assert.equal(weapon.mag, 23);

  // Finish reload (total >= 1.9s)
  let completed = false;
  for (let i = 0; i < 20; i += 1) {
    const r = weapon.update(0.1, NO_INPUT);
    if (r.reloadCompleted) completed = true;
  }
  assert.equal(completed, true);
  assert.equal(weapon.isReloading, false);
  assert.equal(weapon.mag, 30);
  assert.equal(weapon.reserve, 113); // 120 - 7 = 113!
  assert.equal(weapon.getTotalAmmo() + weapon.shotsFired, initialTotal);

  // Reserve cap check (max 180)
  weapon.addReserveAmmo(999);
  assert.equal(weapon.reserve, 180);

  // Drain entire magazine and reserve, verify empty click when mag === 0
  weapon.reserve = 4;
  weapon.mag = 0;
  const dry = weapon.update(0.1, { ...NO_INPUT, fireHeld: true });
  assert.equal(dry.fired, false);
  assert.equal(dry.emptyClicked, true);

  // Reload with only 4 reserve rounds left -> mag becomes 4, reserve 0
  weapon.update(0.01, { ...NO_INPUT, reloadPressed: true });
  for (let i = 0; i < 25; i += 1) weapon.update(0.1, NO_INPUT);
  assert.equal(weapon.mag, 4);
  assert.equal(weapon.reserve, 0);

  // Reload with 0 reserve -> refused
  assert.equal(weapon.startReload(), false);
});

test('ADS halves weapon spread and firing while sprinting cancels sprint', () => {
  const weapon = new WeaponSystem();
  const hipSpread = weapon.getCurrentSpread();

  // Transition fully into ADS
  for (let i = 0; i < 60; i += 1) {
    weapon.update(0.05, { ...NO_INPUT, aimHeld: true });
  }
  assert.ok(weapon.adsBlend > 0.99);
  const adsSpread = weapon.getCurrentSpread();
  assert.ok(Math.abs(adsSpread - hipSpread * 0.5) < 1e-4);

  // Fire while sprinting -> cancelSprint must be true
  const sprintFire = weapon.update(0.1, { ...NO_INPUT, fireHeld: true, isSprinting: true });
  assert.equal(sprintFire.cancelSprint, true);
  assert.equal(sprintFire.fired, true);
});

test('Weapon damage table matches head=100, torso=34, limb=25 and reset restores full state', () => {
  const weapon = new WeaponSystem();
  assert.equal(weapon.getDamageForPart('head'), 100);
  assert.equal(weapon.getDamageForPart('torso'), 34);
  assert.equal(weapon.getDamageForPart('limb'), 25);

  weapon.update(0.1, { ...NO_INPUT, fireHeld: true });
  weapon.recordHit(true);
  assert.equal(weapon.getAccuracyPercent(), 100);
  assert.equal(weapon.kills, 1);

  weapon.reset();
  assert.equal(weapon.mag, 30);
  assert.equal(weapon.reserve, 120);
  assert.equal(weapon.shotsFired, 0);
  assert.equal(weapon.shotsHit, 0);
  assert.equal(weapon.kills, 0);
  assert.equal(weapon.isReloading, false);
});
