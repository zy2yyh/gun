import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/gameConfig.js';
import { WEAPON_SLOT_IDS, WEAPON_LOADOUT, getWeaponDef } from '../src/weapon/arsenalConfig.js';
import { WeaponSystem } from '../src/weapon/weaponSystem.js';
import { PlayerController } from '../src/player/playerController.js';
import {
  ARMOR_CONFIG,
  MEDKIT_CONFIG,
  BATTLEFIELD_SUPPLY_SPAWNS,
  computeArmoredDamage,
  SupplyPickupManager,
} from '../src/player/defenseAndMeds.js';
import { createLevelData, isPointInBox } from '../src/level/levelData.js';

test('4-weapon arsenal preserves M-01A baseline, switches slots with independent ammo, & fires 8 shotgun pellets', () => {
  assert.deepEqual(WEAPON_SLOT_IDS, ['rifle', 'smg', 'shotgun', 'dmr']);
  const ws = new WeaponSystem(GAME_CONFIG.weapon);

  // Starts on Slot 1 M-01A Rifle with exact baseline stats
  assert.equal(ws.activeWeaponId, 'rifle');
  assert.equal(ws.mag, 30);
  assert.equal(ws.reserve, 120);
  assert.equal(ws.getAdsFov(), 48);

  // Fire 1 rifle round then switch to Slot 2 K-9 SMG
  const rShot = ws.update(1 / 60, { fireHeld: true, firePressed: true, aimHeld: false, reloadPressed: false, isSprinting: false });
  assert.equal(rShot.fired, true);
  assert.equal(rShot.pellets.length, 1);
  assert.equal(ws.mag, 29);

  const swSmg = ws.update(1 / 60, { weaponSlotPressed: 2, fireHeld: false, firePressed: false, aimHeld: false, reloadPressed: false, isSprinting: false });
  assert.equal(swSmg.weaponSwitched, true);
  assert.equal(ws.activeWeaponId, 'smg');
  assert.equal(ws.mag, 36);
  assert.ok(ws.getMoveSpeedScale() > 1.0, 'K-9 SMG should provide mobility bonus');

  // Switch to Slot 3 M-870 Shotgun, let swap finish, fire 1 semi-auto blast with 8 pellets
  ws.selectWeapon('shotgun');
  ws.update(0.35, { fireHeld: false, firePressed: false, aimHeld: false, reloadPressed: false, isSprinting: false });
  const sgShot = ws.update(1 / 60, { fireHeld: true, firePressed: true, aimHeld: false, reloadPressed: false, isSprinting: false });
  assert.equal(sgShot.fired, true);
  assert.equal(sgShot.pellets.length, 8, 'Shotgun must emit 8 physical spread pellets per blast');
  assert.equal(ws.mag, 7);

  // Holding fire without fresh press on semi-auto shotgun does not auto-fire
  ws.update(1.0, { fireHeld: true, firePressed: false, aimHeld: false, reloadPressed: false, isSprinting: false });
  assert.equal(ws.mag, 7);

  // Switch to Slot 4 SR-76 DMR: magnified 34 deg ADS & high headshot/torso damage
  ws.selectWeapon('dmr');
  assert.equal(ws.getAdsFov(), 34);
  assert.equal(ws.getDamageForPart('head'), 160);
  assert.equal(ws.getDamageForPart('torso'), 62);

  // Quick-swap (Q) returns to shotgun, and switching back to rifle preserves 29 rounds in mag!
  assert.equal(ws.quickSwap(), true);
  assert.equal(ws.activeWeaponId, 'shotgun');
  assert.equal(ws.mag, 7);

  ws.selectWeapon(1);
  assert.equal(ws.activeWeaponId, 'rifle');
  assert.equal(ws.mag, 29);
  assert.equal(getWeaponDef(4).id, 'dmr');
  assert.equal(WEAPON_LOADOUT.smg.rpm, 860);
});

test('Ballistic body armor mitigates 35% total damage, absorbs majority into AP, & detects armor shatter cleanly', () => {
  // Unarmored takes full damage
  const unarmored = computeArmoredDamage(100, 0, 20);
  assert.equal(unarmored.hpDamage, 20);
  assert.equal(unarmored.armorDamage, 0);
  assert.equal(unarmored.mitigatedDamage, 0);
  assert.equal(unarmored.nextHp, 80);

  // Armored takes 35% less total damage, with 65% of remaining absorbed by armor!
  const armored = computeArmoredDamage(100, 60, 20);
  assert.equal(armored.mitigatedDamage, 7);
  assert.ok(armored.hpDamage < 6, `Expected armored HP bleed < 6 on 20 incoming dmg, got ${armored.hpDamage}`);
  assert.ok(armored.armorDamage > armored.hpDamage, 'Armor should absorb majority of mitigated impact');
  assert.equal(armored.armorBroken, false);
  assert.ok(armored.nextHp > unarmored.nextHp, 'Armor must meaningfully protect player HP');

  // Thin remaining armor shatters cleanly and marks armorBroken = true
  const shatter = computeArmoredDamage(80, 3, 20);
  assert.equal(shatter.nextArmor, 0);
  assert.equal(shatter.armorBroken, true);
  assert.ok(shatter.nextHp < 80);
});

test('Player med-injectors (X) & armor plates (B) restore HP/AP cleanly and reset on new run', () => {
  const level = createLevelData();
  const player = new PlayerController(level.playerSpawn, GAME_CONFIG.player);

  assert.equal(player.armor, ARMOR_CONFIG.initialArmor);
  assert.equal(player.armorPlates, ARMOR_CONFIG.initialPlates);
  assert.equal(player.medkits, MEDKIT_CONFIG.initialMedkits);

  // Cannot waste medkit at full HP
  assert.equal(player.useMedkit().used, false);

  // Take damage (armored) then heal & re-plate
  player.applyDamage(60, { x: 0, y: 0, z: 30 }, false);
  assert.ok(player.hp < 100);
  assert.ok(player.armor < ARMOR_CONFIG.initialArmor);

  const healRes = player.useMedkit();
  assert.equal(healRes.used, true);
  assert.ok(healRes.restored > 0);
  assert.equal(player.medkits, MEDKIT_CONFIG.initialMedkits - 1);

  // Cooldown prevents double-spam on same tick; clears after 1.1s
  assert.equal(player.useArmorPlate().used, false);
  player.consumableCooldown = 0;

  const plateRes = player.useArmorPlate();
  assert.equal(plateRes.used, true);
  assert.ok(plateRes.restored > 0);
  assert.equal(player.armorPlates, ARMOR_CONFIG.initialPlates - 1);

  // Reset restores full tactical kit
  player.reset();
  assert.equal(player.hp, 100);
  assert.equal(player.armor, ARMOR_CONFIG.initialArmor);
  assert.equal(player.armorPlates, ARMOR_CONFIG.initialPlates);
  assert.equal(player.medkits, MEDKIT_CONFIG.initialMedkits);
});

test('Battlefield medkit & armor pickup crates stay within world bounds, collect on touch, & reset cleanly', () => {
  const level = createLevelData();
  const player = new PlayerController(level.playerSpawn, GAME_CONFIG.player);
  const pickups = new SupplyPickupManager();

  assert.equal(BATTLEFIELD_SUPPLY_SPAWNS.length, 6);
  for (const s of BATTLEFIELD_SUPPLY_SPAWNS) {
    assert.ok(isPointInBox({ x: s.x, y: s.y, z: s.z }, GAME_CONFIG.world.bounds), `Pickup ${s.id} out of bounds`);
  }

  // Touching green medkit adds reserve stock (2 -> 3)
  const medSpawn = BATTLEFIELD_SUPPLY_SPAWNS.find((s) => s.kind === 'medkit');
  const gotMed = pickups.tryCollectNear({ x: medSpawn.x, y: medSpawn.y, z: medSpawn.z }, player);
  assert.equal(gotMed.kind, 'medkit');
  assert.equal(gotMed.mode, 'stock');
  assert.equal(player.medkits, 3);

  // Touching blue armor crate when armor=60 (<100) reinforces armor immediately to 100!
  const armSpawn = BATTLEFIELD_SUPPLY_SPAWNS.find((s) => s.kind === 'armor');
  const gotArm = pickups.tryCollectNear({ x: armSpawn.x, y: armSpawn.y, z: armSpawn.z }, player);
  assert.equal(gotArm.kind, 'armor');
  assert.equal(gotArm.mode, 'instant');
  assert.equal(player.armor, 100);

  // Already collected crate won't double-collect
  assert.equal(pickups.tryCollectNear({ x: armSpawn.x, y: armSpawn.y, z: armSpawn.z }, player), null);

  // Reset restores all 6 crates
  pickups.reset();
  assert.equal(pickups.items.every((i) => !i.collected), true);
});
