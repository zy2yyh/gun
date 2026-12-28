// Tactical Ballistic Body Armor (Defense Mitigation + Spare Ceramic Plates) & Recovery Medkits
// Pure deterministic module (zero Three.js) for full Node testability.

export const ARMOR_CONFIG = {
  initialArmor: 60,
  maxArmor: 100,
  initialPlates: 1,
  maxPlates: 2,
  plateRestore: 50,
  plateUseDuration: 1.0,
  // Wearing ballistic armor cuts total incoming ballistic impact by 35% (true defense boost!),
  // then absorbs 65% of the mitigated impact into armor durability before bleeding 35% to HP.
  damageReduction: 0.35,
  armorShare: 0.65,
};

export const MEDKIT_CONFIG = {
  initialMedkits: 2,
  maxMedkits: 3,
  healAmount: 45,
  useDuration: 0.85,
};

// Pure deterministic armored damage solver.
export function computeArmoredDamage(currentHp = 100, currentArmor = 0, incomingDamage = 0) {
  const hp0 = Math.max(0, Number(currentHp) || 0);
  const ap0 = Math.max(0, Number(currentArmor) || 0);
  const dmg = Math.max(0, Number(incomingDamage) || 0);

  if (dmg <= 0 || hp0 <= 0) {
    return {
      hpDamage: 0,
      armorDamage: 0,
      mitigatedDamage: 0,
      armorBroken: false,
      nextHp: hp0,
      nextArmor: ap0,
    };
  }

  if (ap0 <= 0) {
    const nextHp = Math.max(0, Number((hp0 - dmg).toFixed(2)));
    return {
      hpDamage: Number((hp0 - nextHp).toFixed(2)),
      armorDamage: 0,
      mitigatedDamage: 0,
      armorBroken: false,
      nextHp,
      nextArmor: 0,
    };
  }

  const mitigated = dmg * ARMOR_CONFIG.damageReduction;
  const effectiveTotal = dmg - mitigated;
  const desiredArmorAbsorb = effectiveTotal * ARMOR_CONFIG.armorShare;
  const actualArmorAbsorb = Math.min(ap0, desiredArmorAbsorb);
  const overflow = Math.max(0, desiredArmorAbsorb - actualArmorAbsorb);
  const rawHpDmg = effectiveTotal * (1 - ARMOR_CONFIG.armorShare) + overflow;

  const nextArmor = Math.max(0, Number((ap0 - actualArmorAbsorb).toFixed(2)));
  const nextHp = Math.max(0, Number((hp0 - rawHpDmg).toFixed(2)));

  return {
    hpDamage: Number((hp0 - nextHp).toFixed(2)),
    armorDamage: Number((ap0 - nextArmor).toFixed(2)),
    mitigatedDamage: Number(mitigated.toFixed(2)),
    armorBroken: ap0 > 0 && nextArmor <= 0,
    nextHp,
    nextArmor,
  };
}

// 6 Grounded Tactical Supply Pickups placed cleanly on Helios-07 walkable decks
// (3 Medkit Field Cases + 3 Ballistic Armor Plate Crates).
export const BATTLEFIELD_SUPPLY_SPAWNS = Object.freeze([
  { id: 'pickup_med_south', kind: 'medkit', x: -4.2, y: 0.0, z: 39.2 },
  { id: 'pickup_armor_south', kind: 'armor', x: 4.2, y: 0.0, z: 39.2 },
  { id: 'pickup_med_zoneA', kind: 'medkit', x: -44.2, y: 4.0, z: 6.0 },
  { id: 'pickup_armor_zoneA', kind: 'armor', x: -37.2, y: 4.0, z: -2.0 },
  { id: 'pickup_med_zoneB', kind: 'medkit', x: 43.8, y: 0.0, z: 5.8 },
  { id: 'pickup_armor_courtyard', kind: 'armor', x: 6.8, y: 4.0, z: -3.0 },
]);

export class SupplyPickupManager {
  constructor(spawns = BATTLEFIELD_SUPPLY_SPAWNS) {
    this.spawns = spawns.map((s) => ({ ...s }));
    this.reset();
  }

  reset() {
    this.items = this.spawns.map((s) => ({ ...s, collected: false }));
  }

  tryCollectNear(playerPos, player, radius = 1.85) {
    if (!playerPos || !player || player.hp <= 0) return null;
    const r2 = radius * radius;
    for (const item of this.items) {
      if (item.collected) continue;
      const dx = playerPos.x - item.x;
      const dy = playerPos.y - item.y;
      const dz = playerPos.z - item.z;
      if (dx * dx + dz * dz > r2 || Math.abs(dy) > 1.6) continue;

      if (item.kind === 'medkit') {
        if (player.medkits < player.maxMedkits) {
          player.medkits += 1;
          item.collected = true;
          return { id: item.id, kind: 'medkit', mode: 'stock', amount: 1 };
        }
        if (player.hp < player.config.maxHp) {
          const before = player.hp;
          player.hp = Math.min(player.config.maxHp, player.hp + 35);
          player.healFlash = 1.0;
          item.collected = true;
          return { id: item.id, kind: 'medkit', mode: 'instant', amount: Math.round(player.hp - before) };
        }
      } else if (item.kind === 'armor') {
        if (player.armor < player.maxArmor) {
          const before = player.armor;
          player.armor = Math.min(player.maxArmor, player.armor + 45);
          player.armorFlash = 1.0;
          item.collected = true;
          return { id: item.id, kind: 'armor', mode: 'instant', amount: Math.round(player.armor - before) };
        }
        if (player.armorPlates < player.maxArmorPlates) {
          player.armorPlates += 1;
          item.collected = true;
          return { id: item.id, kind: 'armor', mode: 'stock', amount: 1 };
        }
      }
    }
    return null;
  }
}
