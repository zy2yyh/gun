// High-Realism External & Terminal Ballistics + Surface Traction & Fall-Impact Physics
// Pure deterministic equations (zero Three.js) for:
// - Real 5.56mm NATO external ballistics (880 m/s muzzle velocity, air drag, 9.81 m/s^2 gravity drop, storm wind drift)
// - Terminal wall penetration through thin metal/glass/cover with energy attenuation
// - Grazing-angle specular ricochet solver with velocity loss
// - Surface-aware footstep traction (dry concrete vs wet rain concrete vs metal vs water drag)
// - Realistic fall-impact damage & camera landing impulse energy

export const BALLISTIC_CONSTANTS = {
  muzzleVelocity: 880.0, // m/s (5.56x45mm NATO)
  gravity: 9.81, // m/s^2
  airDragCoeff: 0.00042, // quadratic deceleration factor
  bulletMassKg: 0.004, // 4g M855A1 projectile
  // Visual/tactile momentum multiplier so 5.56mm hits knock crates & drums convincingly
  propImpulseMultiplier: 5.2,
  ricochetMinIncidenceDeg: 64,
};

// Evaluates realistic ballistic drop & storm crosswind drift at distance d (meters).
export function computeBallisticTrajectoryOffset(distanceMeters = 0, windVector = { x: 0, z: 0 }, muzzleVel = BALLISTIC_CONSTANTS.muzzleVelocity) {
  const d = Math.max(0, Number(distanceMeters) || 0);
  const v0 = Math.max(120, Number(muzzleVel) || BALLISTIC_CONSTANTS.muzzleVelocity);
  // Effective velocity under quadratic drag: v(d) = v0 * exp(-k * d)
  const vEnd = v0 * Math.exp(-BALLISTIC_CONSTANTS.airDragCoeff * d);
  const avgV = (v0 + vEnd) * 0.5;
  const tof = d / Math.max(1, avgV);
  const dropY = 0.5 * BALLISTIC_CONSTANTS.gravity * tof * tof;
  const wx = Number(windVector?.x) || 0;
  const wz = Number(windVector?.z) || 0;
  // Wind drift scales with t^2 * drag coupling
  const driftFactor = 0.5 * tof * tof * 1.8;
  return {
    timeOfFlight: Number(tof.toFixed(4)),
    remainingVelocity: Number(vEnd.toFixed(1)),
    energyRatio: Number(Math.max(0.25, (vEnd * vEnd) / (v0 * v0)).toFixed(4)),
    dropY: Number(dropY.toFixed(4)),
    driftX: Number((wx * driftFactor).toFixed(4)),
    driftZ: Number((wz * driftFactor).toFixed(4)),
  };
}

// Material wall-penetration solver: checks whether a high-velocity round punches through thin cover/metal/glass
// by probing slightly past the entry surface along the bullet ray in CollisionWorld!
export const MATERIAL_PENETRATION_LIMITS = {
  glass: { maxThickness: 0.65, damageRetain: 0.92, deflectionRad: 0.004 },
  wood: { maxThickness: 0.55, damageRetain: 0.72, deflectionRad: 0.012 },
  metal: { maxThickness: 0.42, damageRetain: 0.62, deflectionRad: 0.016 },
  railing: { maxThickness: 0.50, damageRetain: 0.68, deflectionRad: 0.014 },
  cover: { maxThickness: 0.48, damageRetain: 0.58, deflectionRad: 0.018 },
  concrete: { maxThickness: 0.30, damageRetain: 0.50, deflectionRad: 0.022 },
};

export function resolveWallPenetration(collisionWorld, entryHit, dir, energyRatio = 1.0) {
  if (!collisionWorld || !entryHit?.point || !dir) {
    return { penetrated: false };
  }
  const tag = entryHit.collider?.tag || entryHit.surface || 'concrete';
  const spec = MATERIAL_PENETRATION_LIMITS[tag] || MATERIAL_PENETRATION_LIMITS.concrete;
  const maxThick = spec.maxThickness * Math.max(0.4, Number(energyRatio) || 1.0);
  if (maxThick <= 0.05) return { penetrated: false };

  // March through the collider in 8cm increments up to maxThick to find if bullet exits into open air!
  const step = 0.08;
  for (let depth = step; depth <= maxThick + 0.02; depth += step) {
    const probe = {
      x: entryHit.point.x + dir.x * depth,
      y: entryHit.point.y + dir.y * depth,
      z: entryHit.point.z + dir.z * depth,
    };
    const box = entryHit.collider;
    const stillInside =
      box &&
      probe.x >= box.minX - 0.01 &&
      probe.x <= box.maxX + 0.01 &&
      probe.y >= box.minY - 0.01 &&
      probe.y <= box.maxY + 0.01 &&
      probe.z >= box.minZ - 0.01 &&
      probe.z <= box.maxZ + 0.01;
    if (!stillInside) {
      return {
        penetrated: true,
        exitPoint: probe,
        thickness: Number(depth.toFixed(3)),
        damageScale: Number((spec.damageRetain * Math.max(0.45, 1 - (depth / maxThick) * 0.42)).toFixed(3)),
        deflectionRad: spec.deflectionRad,
      };
    }
  }
  return { penetrated: false };
}

// Grazing-angle specular ricochet solver for hard metal/concrete surfaces.
export function computeRealisticRicochet(dir, normal, surface = 'metal') {
  if (!dir || !normal) return { ricocheted: false };
  if (surface === 'water' || surface === 'glass' || surface === 'enemy' || surface === 'enemy_head') {
    return { ricocheted: false };
  }
  const dLen = Math.hypot(dir.x, dir.y, dir.z) || 1;
  const nLen = Math.hypot(normal.x, normal.y, normal.z) || 1;
  const dx = dir.x / dLen;
  const dy = dir.y / dLen;
  const dz = dir.z / dLen;
  const nx = normal.x / nLen;
  const ny = normal.y / nLen;
  const nz = normal.z / nLen;

  const cosInto = -(dx * nx + dy * ny + dz * nz);
  if (cosInto <= 0.001) return { ricocheted: false };
  const incidenceDeg = (Math.acos(Math.max(0, Math.min(1, cosInto))) * 180) / Math.PI;
  const minDeg = surface === 'metal' || surface === 'metal_enclosure' ? 62 : 70;
  if (incidenceDeg < minDeg) return { ricocheted: false, incidenceDeg: Number(incidenceDeg.toFixed(1)) };

  const dot = dx * nx + dy * ny + dz * nz;
  const rx = dx - 2 * dot * nx;
  const ry = dy - 2 * dot * ny;
  const rz = dz - 2 * dot * nz;
  const rLen = Math.hypot(rx, ry, rz) || 1;
  const retention = surface === 'metal' || surface === 'metal_enclosure' ? 0.62 : 0.45;
  return {
    ricocheted: true,
    incidenceDeg: Number(incidenceDeg.toFixed(1)),
    direction: { x: rx / rLen, y: ry / rLen, z: rz / rLen },
    energyRetention: retention,
  };
}

// Surface-aware footstep traction, braking friction & water wading drag!
export const SURFACE_PHYSICS = {
  concrete: { friction: 15.0, accelScale: 1.0, speedScale: 1.0, jumpScale: 1.0 },
  wet: { friction: 11.4, accelScale: 0.90, speedScale: 0.98, jumpScale: 1.0 },
  metal: { friction: 10.6, accelScale: 0.88, speedScale: 1.0, jumpScale: 1.0 },
  water: { friction: 13.5, accelScale: 0.72, speedScale: 0.76, jumpScale: 0.85 },
};

export function getSurfacePhysics(surface = 'wet') {
  return SURFACE_PHYSICS[surface] || SURFACE_PHYSICS.wet;
}

// Realistic kinetic fall-impact solver: normal jump (~6.9 m/s takeoff -> ~7.0 m/s landing) takes 0 damage;
// high drops (> 10.2 m/s landing speed, ~2.4m+ vertical drop) scale smoothly with kinetic energy!
export function computeRealisticFallImpact(landingSpeedDown = 0) {
  const v = Math.max(0, Number(landingSpeedDown) || 0);
  if (v <= 10.2) {
    return { damage: 0, heavy: v > 4.2, cameraImpulse: Math.min(0.95, Math.max(0, (v - 2.4) * 0.15)) };
  }
  const excess = v - 10.2;
  const damage = Math.min(85, Math.round(excess * excess * 1.45 + excess * 4.2));
  return {
    damage,
    heavy: true,
    cameraImpulse: Math.min(1.4, 0.75 + excess * 0.08),
  };
}
