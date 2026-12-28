// Dynamic 3D Rigid-Body Physics World for Interactive Tactical Props
// Supports mass, inertia, linear/angular velocity, off-center bullet impulse + torque,
// wall/ground restitution bounce, surface friction, body-body separation, player capsule pushing,
// raycast hit testing, and velocity sleeping (zero Three.js dependency for full Node testability!).

import { rayIntersectAABB } from './collision.js';

export const RIGID_PROP_ARCHETYPES = {
  cone: {
    kind: 'cone',
    mass: 2.2,
    halfExtents: { x: 0.22, y: 0.36, z: 0.22 },
    radius: 0.26,
    restitution: 0.42,
    friction: 0.62,
    angularDamping: 2.4,
    surface: 'plastic',
  },
  crate: {
    kind: 'crate',
    mass: 9.5,
    halfExtents: { x: 0.38, y: 0.28, z: 0.30 },
    radius: 0.42,
    restitution: 0.24,
    friction: 0.74,
    angularDamping: 3.6,
    surface: 'wood',
  },
  jerrycan: {
    kind: 'jerrycan',
    mass: 6.0,
    halfExtents: { x: 0.18, y: 0.26, z: 0.12 },
    radius: 0.24,
    restitution: 0.34,
    friction: 0.66,
    angularDamping: 2.8,
    surface: 'metal',
  },
  drum: {
    kind: 'drum',
    mass: 22.0,
    halfExtents: { x: 0.30, y: 0.46, z: 0.30 },
    radius: 0.36,
    restitution: 0.36,
    friction: 0.68,
    angularDamping: 3.1,
    surface: 'metal',
  },
};

// 14 Grounded Interactive Rigid-Body Props across South Plaza, West Trestle, Zone A, Zone B & Courtyard
export const INITIAL_RIGID_PROPS = Object.freeze([
  // South Plaza right outside Spawn Tunnel (immediately shootable & kickable!)
  { id: 'rb_cone_1', kind: 'cone', x: -3.2, y: 0.0, z: 41.4, yaw: 0.1 },
  { id: 'rb_cone_2', kind: 'cone', x: 3.2, y: 0.0, z: 41.4, yaw: -0.2 },
  { id: 'rb_crate_1', kind: 'crate', x: -2.4, y: 0.0, z: 39.2, yaw: 0.3 },
  { id: 'rb_drum_1', kind: 'drum', x: 2.8, y: 0.0, z: 38.8, yaw: 0.0 },
  { id: 'rb_can_1', kind: 'jerrycan', x: 1.9, y: 0.0, z: 39.5, yaw: 0.5 },
  { id: 'rb_crate_2', kind: 'crate', x: -13.2, y: 0.0, z: 38.5, yaw: -0.4 },
  { id: 'rb_drum_2', kind: 'drum', x: 13.4, y: 0.0, z: 38.4, yaw: 0.2 },
  // Zone A Substation
  { id: 'rb_drum_a1', kind: 'drum', x: -45.2, y: 4.0, z: 7.4, yaw: 0.0 },
  { id: 'rb_crate_a1', kind: 'crate', x: -42.6, y: 4.0, z: 5.2, yaw: 0.4 },
  { id: 'rb_can_a1', kind: 'jerrycan', x: -47.8, y: 4.0, z: 4.9, yaw: -0.3 },
  // Zone B Pump House
  { id: 'rb_drum_b1', kind: 'drum', x: 45.2, y: 0.0, z: 6.2, yaw: 0.1 },
  { id: 'rb_crate_b1', kind: 'crate', x: 42.4, y: 0.0, z: 3.8, yaw: -0.2 },
  // Central Courtyard
  { id: 'rb_cone_c1', kind: 'cone', x: -5.2, y: 4.0, z: -2.6, yaw: 0.2 },
  { id: 'rb_crate_c1', kind: 'crate', x: 5.4, y: 4.0, z: -2.8, yaw: -0.3 },
]);

export class RigidBodyWorld {
  constructor(initialDefs = INITIAL_RIGID_PROPS, gravity = 18.0) {
    this.initialDefs = initialDefs.map((d) => ({ ...d }));
    this.gravity = gravity;
    this.bodies = [];
    this.reset();
  }

  reset() {
    this.bodies = this.initialDefs.map((def) => {
      const arch = RIGID_PROP_ARCHETYPES[def.kind] || RIGID_PROP_ARCHETYPES.crate;
      const hx = arch.halfExtents.x;
      const hy = arch.halfExtents.y;
      const hz = arch.halfExtents.z;
      // Box rotational inertia approximation I = (1/12) * m * (w^2 + h^2)
      const inertia = Math.max(0.08, (arch.mass * ((hx * 2) ** 2 + (hy * 2) ** 2 + (hz * 2) ** 2)) / 12);
      return {
        id: def.id,
        kind: def.kind,
        mass: arch.mass,
        invMass: 1 / arch.mass,
        inertia,
        invInertia: 1 / inertia,
        halfExtents: { ...arch.halfExtents },
        radius: arch.radius,
        restitution: arch.restitution,
        friction: arch.friction,
        angularDamping: arch.angularDamping,
        surface: arch.surface,
        position: { x: def.x, y: def.y + hy, z: def.z },
        velocity: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: def.yaw || 0, z: 0 },
        angularVelocity: { x: 0, y: 0, z: 0 },
        grounded: true,
        sleeping: true,
        sleepTimer: 0,
      };
    });
  }

  wake(body) {
    body.sleeping = false;
    body.sleepTimer = 0;
  }

  // Applies linear momentum J AND physical off-center torque (r × J) / I!
  applyImpulseAtPoint(body, impulse, worldPoint = null) {
    if (!body || !impulse) return;
    this.wake(body);
    body.velocity.x += impulse.x * body.invMass;
    body.velocity.y += impulse.y * body.invMass;
    body.velocity.z += impulse.z * body.invMass;

    if (worldPoint) {
      const rx = worldPoint.x - body.position.x;
      const ry = worldPoint.y - body.position.y;
      const rz = worldPoint.z - body.position.z;
      // Torque impulse τ = r × J
      const tx = ry * impulse.z - rz * impulse.y;
      const ty = rz * impulse.x - rx * impulse.z;
      const tz = rx * impulse.y - ry * impulse.x;
      body.angularVelocity.x = Math.max(-18, Math.min(18, body.angularVelocity.x + tx * body.invInertia));
      body.angularVelocity.y = Math.max(-18, Math.min(18, body.angularVelocity.y + ty * body.invInertia));
      body.angularVelocity.z = Math.max(-18, Math.min(18, body.angularVelocity.z + tz * body.invInertia));
    }
  }

  // Raycast against all interactive rigid bodies using each body's conservative world AABB
  raycastBodies(origin, dir, maxDist = 140) {
    let best = null;
    for (let i = 0; i < this.bodies.length; i += 1) {
      const b = this.bodies[i];
      const pad = Math.max(b.halfExtents.x, b.halfExtents.y, b.halfExtents.z);
      const aabb = {
        minX: b.position.x - pad,
        maxX: b.position.x + pad,
        minY: b.position.y - pad,
        maxY: b.position.y + pad,
        minZ: b.position.z - pad,
        maxZ: b.position.z + pad,
      };
      const hit = rayIntersectAABB(
        origin.x,
        origin.y,
        origin.z,
        dir.x,
        dir.y,
        dir.z,
        aabb,
        best ? best.distance : maxDist
      );
      if (hit) {
        best = {
          body: b,
          distance: hit.distance,
          point: {
            x: origin.x + dir.x * hit.distance,
            y: origin.y + dir.y * hit.distance,
            z: origin.z + dir.z * hit.distance,
          },
          normal: hit.normal,
          surface: b.surface,
        };
      }
    }
    return best;
  }

  // Transfers realistic momentum when the player's capsule walks or sprints into a dynamic prop!
  pushFromPlayer(playerPos, playerVel, playerRadius = 0.38, playerHeight = 1.75) {
    if (!playerPos || !playerVel) return [];
    const impacts = [];
    const playerSpeed = Math.hypot(playerVel.x, playerVel.z);
    for (let i = 0; i < this.bodies.length; i += 1) {
      const b = this.bodies[i];
      const dy = b.position.y - (playerPos.y + playerHeight * 0.5);
      if (Math.abs(dy) > playerHeight * 0.55 + b.halfExtents.y) continue;
      const dx = b.position.x - playerPos.x;
      const dz = b.position.z - playerPos.z;
      const minDist = playerRadius + b.radius;
      const distSq = dx * dx + dz * dz;
      if (distSq >= minDist * minDist || distSq < 1e-6) continue;

      const dist = Math.sqrt(distSq);
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;

      // Separate gently & impart realistic kick impulse proportional to player mass/speed
      b.position.x += nx * overlap * 0.85;
      b.position.z += nz * overlap * 0.85;
      const pushStrength = Math.max(2.2, playerSpeed * 2.4) * Math.min(18, b.mass * 1.15);
      this.applyImpulseAtPoint(
        b,
        { x: nx * pushStrength, y: Math.min(3.5, pushStrength * 0.16), z: nz * pushStrength },
        { x: b.position.x - nx * b.radius, y: b.position.y - b.halfExtents.y * 0.35, z: b.position.z - nz * b.radius }
      );
      impacts.push({ body: b, speed: playerSpeed, surface: b.surface });
    }
    return impacts;
  }

  step(dt, collisionWorld) {
    const impactEvents = [];
    const subDt = Math.min(0.033, Math.max(0.001, dt));

    for (let i = 0; i < this.bodies.length; i += 1) {
      const b = this.bodies[i];
      if (b.sleeping) continue;

      // Gravity
      b.velocity.y -= this.gravity * subDt;

      // Linear & angular integration
      const prevX = b.position.x;
      const prevY = b.position.y;
      const prevZ = b.position.z;
      b.position.x += b.velocity.x * subDt;
      b.position.y += b.velocity.y * subDt;
      b.position.z += b.velocity.z * subDt;

      b.rotation.x += b.angularVelocity.x * subDt;
      b.rotation.y += b.angularVelocity.y * subDt;
      b.rotation.z += b.angularVelocity.z * subDt;

      // Ground & wall support resolution against CollisionWorld
      const supportY = this._sampleGroundY(b, collisionWorld);
      const halfH = this._effectiveHalfHeight(b);
      const floorY = supportY + halfH;
      b.grounded = false;

      if (b.position.y <= floorY) {
        const impactVy = -b.velocity.y;
        b.position.y = floorY;
        b.grounded = true;
        if (impactVy > 1.35) {
          b.velocity.y = impactVy * b.restitution;
          if (impactVy > 2.0) {
            impactEvents.push({ id: b.id, surface: b.surface, intensity: Math.min(1, impactVy / 9.0), pos: { ...b.position } });
          }
        } else {
          b.velocity.y = 0;
        }
        // Wet-surface sliding friction + gentle uprighting settle torque when slow
        const fric = Math.max(0, 1 - b.friction * 7.5 * subDt);
        b.velocity.x *= fric;
        b.velocity.z *= fric;
        b.angularVelocity.x *= Math.max(0, 1 - b.angularDamping * 1.6 * subDt);
        b.angularVelocity.y *= Math.max(0, 1 - b.angularDamping * 1.4 * subDt);
        b.angularVelocity.z *= Math.max(0, 1 - b.angularDamping * 1.6 * subDt);
      } else {
        const airDamp = Math.max(0, 1 - 0.35 * subDt);
        b.velocity.x *= airDamp;
        b.velocity.z *= airDamp;
        const angDamp = Math.max(0, 1 - b.angularDamping * 0.45 * subDt);
        b.angularVelocity.x *= angDamp;
        b.angularVelocity.y *= angDamp;
        b.angularVelocity.z *= angDamp;
      }

      // Horizontal wall bounce check via CollisionWorld raycast
      if (collisionWorld) {
        const dx = b.position.x - prevX;
        const dz = b.position.z - prevZ;
        const hLen = Math.hypot(dx, dz);
        if (hLen > 1e-4) {
          const hit = collisionWorld.raycast(
            { x: prevX, y: prevY, z: prevZ },
            { x: dx / hLen, y: 0, z: dz / hLen },
            hLen + b.radius,
            'movement'
          );
          if (hit && hit.normal) {
            const nx = hit.normal.x;
            const nz = hit.normal.z;
            b.position.x = hit.point.x + nx * (b.radius + 0.02);
            b.position.z = hit.point.z + nz * (b.radius + 0.02);
            const vn = b.velocity.x * nx + b.velocity.z * nz;
            if (vn < 0) {
              b.velocity.x -= (1 + b.restitution) * vn * nx;
              b.velocity.z -= (1 + b.restitution) * vn * nz;
              if (-vn > 1.8) {
                impactEvents.push({ id: b.id, surface: b.surface, intensity: Math.min(1, -vn / 8.0), pos: { ...b.position } });
              }
            }
          }
        }
      }

      // Clamp to world bounds safely
      if (collisionWorld?.bounds) {
        const wb = collisionWorld.bounds;
        b.position.x = Math.max(wb.minX + 1, Math.min(wb.maxX - 1, b.position.x));
        b.position.z = Math.max(wb.minZ + 1, Math.min(wb.maxZ - 1, b.position.z));
        if (b.position.y < wb.minY) {
          b.position.y = wb.minY + halfH;
          b.velocity.y = 0;
        }
      }

      // Velocity sleep check to keep idle CPU cost near zero
      const linSpeed = Math.hypot(b.velocity.x, b.velocity.y, b.velocity.z);
      const angSpeed = Math.hypot(b.angularVelocity.x, b.angularVelocity.y, b.angularVelocity.z);
      if (b.grounded && linSpeed < 0.08 && angSpeed < 0.12) {
        b.sleepTimer += subDt;
        if (b.sleepTimer >= 0.45) {
          b.velocity.x = 0;
          b.velocity.y = 0;
          b.velocity.z = 0;
          b.angularVelocity.x = 0;
          b.angularVelocity.y = 0;
          b.angularVelocity.z = 0;
          b.sleeping = true;
        }
      } else {
        b.sleepTimer = 0;
      }
    }

    // Body-to-body elastic collision & momentum transfer
    for (let i = 0; i < this.bodies.length; i += 1) {
      for (let j = i + 1; j < this.bodies.length; j += 1) {
        const a = this.bodies[i];
        const b = this.bodies[j];
        if (a.sleeping && b.sleeping) continue;
        const dx = b.position.x - a.position.x;
        const dy = b.position.y - a.position.y;
        const dz = b.position.z - a.position.z;
        const minDist = a.radius + b.radius;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 >= minDist * minDist || d2 < 1e-6) continue;

        const d = Math.sqrt(d2);
        const nx = dx / d;
        const ny = dy / d;
        const nz = dz / d;
        const overlap = minDist - d;
        const invSum = a.invMass + b.invMass;
        a.position.x -= nx * overlap * (a.invMass / invSum);
        a.position.y -= ny * overlap * (a.invMass / invSum);
        a.position.z -= nz * overlap * (a.invMass / invSum);
        b.position.x += nx * overlap * (b.invMass / invSum);
        b.position.y += ny * overlap * (b.invMass / invSum);
        b.position.z += nz * overlap * (b.invMass / invSum);

        const rvx = b.velocity.x - a.velocity.x;
        const rvy = b.velocity.y - a.velocity.y;
        const rvz = b.velocity.z - a.velocity.z;
        const velAlongNormal = rvx * nx + rvy * ny + rvz * nz;
        if (velAlongNormal < 0) {
          const e = Math.min(a.restitution, b.restitution);
          const jImp = (-(1 + e) * velAlongNormal) / invSum;
          this.wake(a);
          this.wake(b);
          a.velocity.x -= jImp * nx * a.invMass;
          a.velocity.y -= jImp * ny * a.invMass;
          a.velocity.z -= jImp * nz * a.invMass;
          b.velocity.x += jImp * nx * b.invMass;
          b.velocity.y += jImp * ny * b.invMass;
          b.velocity.z += jImp * nz * b.invMass;
        }
      }
    }

    return impactEvents;
  }

  _effectiveHalfHeight(b) {
    // Accounts for cylinder/box tipping sideways on X or Z!
    const tilt = Math.min(1, Math.hypot(Math.sin(b.rotation.x), Math.sin(b.rotation.z)));
    const upright = b.halfExtents.y;
    const sideways = Math.max(b.halfExtents.x, b.halfExtents.z);
    return upright * (1 - tilt) + sideways * tilt;
  }

  _sampleGroundY(b, collisionWorld) {
    if (!collisionWorld) return 0;
    const hit = collisionWorld.raycast(
      { x: b.position.x, y: b.position.y + 0.4, z: b.position.z },
      { x: 0, y: -1, z: 0 },
      12.0,
      'movement'
    );
    return hit ? hit.point.y : -4.0;
  }
}
