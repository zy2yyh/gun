// Pure-math headless collision & raycast world: Capsule vs AABBs + Wedge Ramps.

const EPS = 1e-6;

export class CollisionWorld {
  constructor(bounds) {
    this.bounds = bounds || {
      minX: -70,
      maxX: 70,
      minY: -6,
      maxY: 28,
      minZ: -55,
      maxZ: 55,
    };
    this.aabbs = [];
    this.ramps = [];
    this._byId = new Map();
  }

  clear() {
    this.aabbs.length = 0;
    this.ramps.length = 0;
    this._byId.clear();
  }

  addAABB(box) {
    const entry = {
      id: box.id || `box_${this.aabbs.length}`,
      minX: box.minX,
      maxX: box.maxX,
      minY: box.minY,
      maxY: box.maxY,
      minZ: box.minZ,
      maxZ: box.maxZ,
      tag: box.tag || 'world',
      surface: box.surface || inferSurfaceMaterial(box),
      active: box.active !== false,
      blocksMovement: box.blocksMovement !== false,
      blocksBullets: box.blocksBullets !== false,
      blocksSight: box.blocksSight !== false,
      meta: box.meta || null,
    };
    this.aabbs.push(entry);
    this._byId.set(entry.id, entry);
    return entry;
  }

  addRamp(ramp) {
    const yMin = Math.min(ramp.yStart, ramp.yEnd);
    const thickness = ramp.thickness ?? 0.6;
    const entry = {
      id: ramp.id || `ramp_${this.ramps.length}`,
      minX: ramp.minX,
      maxX: ramp.maxX,
      minZ: ramp.minZ,
      maxZ: ramp.maxZ,
      yStart: ramp.yStart,
      yEnd: ramp.yEnd,
      yBottom: ramp.yBottom ?? (yMin - thickness),
      axis: ramp.axis, // 'x' or 'z'
      dir: ramp.dir ?? 1, // 1: yStart at min -> yEnd at max; -1: yStart at max -> yEnd at min
      tag: ramp.tag || 'ramp',
      surface: ramp.surface || (ramp.id?.includes('trestle') ? 'metal' : 'concrete'),
      active: ramp.active !== false,
      blocksMovement: ramp.blocksMovement !== false,
      blocksBullets: ramp.blocksBullets !== false,
      blocksSight: ramp.blocksSight !== false,
    };
    this.ramps.push(entry);
    this._byId.set(entry.id, entry);
    return entry;
  }

  setColliderActive(id, active) {
    const c = this._byId.get(id);
    if (c) c.active = Boolean(active);
  }

  getRampTopY(ramp, x, z) {
    let t = 0;
    if (ramp.axis === 'z') {
      const span = Math.max(EPS, ramp.maxZ - ramp.minZ);
      const raw = (Math.max(ramp.minZ, Math.min(ramp.maxZ, z)) - ramp.minZ) / span;
      t = ramp.dir >= 0 ? raw : 1 - raw;
    } else {
      const span = Math.max(EPS, ramp.maxX - ramp.minX);
      const raw = (Math.max(ramp.minX, Math.min(ramp.maxX, x)) - ramp.minX) / span;
      t = ramp.dir >= 0 ? raw : 1 - raw;
    }
    return ramp.yStart + (ramp.yEnd - ramp.yStart) * t;
  }

  canStandUp(pos, radius, standHeight) {
    const checkMinY = pos.y + 0.08;
    const checkMaxY = pos.y + standHeight;
    const r = radius * 0.92;

    for (let i = 0; i < this.aabbs.length; i += 1) {
      const b = this.aabbs[i];
      if (!b.active || !b.blocksMovement) continue;
      if (b.maxY <= checkMinY || b.minY >= checkMaxY) continue;
      const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
      const dx = pos.x - cx;
      const dz = pos.z - cz;
      if (dx * dx + dz * dz < r * r) {
        return false;
      }
    }
    return true;
  }

  // Resolves capsule movement in substeps for tunneling resistance, downhill ramp adhesion & surface normal tracking.
  moveCapsule(pos, vel, radius, height, dt, stepHeight = 0.32, wasGrounded = false) {
    const result = {
      grounded: false,
      onRamp: false,
      groundNormal: { x: 0, y: 1, z: 0 },
      hitCeiling: false,
      hitWall: false,
      groundY: this.bounds.minY,
    };

    const dispX = vel.x * dt;
    const dispZ = vel.z * dt;
    const horizDist = Math.hypot(dispX, dispZ);
    const subSteps = Math.max(1, Math.ceil(horizDist / Math.max(0.15, radius * 0.5)));
    const subDt = dt / subSteps;

    for (let s = 0; s < subSteps; s += 1) {
      // 1. Horizontal step
      pos.x += vel.x * subDt;
      pos.z += vel.z * subDt;

      // Clamp world boundaries horizontally
      if (pos.x - radius < this.bounds.minX) {
        pos.x = this.bounds.minX + radius;
        vel.x = Math.max(0, vel.x);
        result.hitWall = true;
      } else if (pos.x + radius > this.bounds.maxX) {
        pos.x = this.bounds.maxX - radius;
        vel.x = Math.min(0, vel.x);
        result.hitWall = true;
      }
      if (pos.z - radius < this.bounds.minZ) {
        pos.z = this.bounds.minZ + radius;
        vel.z = Math.max(0, vel.z);
        result.hitWall = true;
      } else if (pos.z + radius > this.bounds.maxZ) {
        pos.z = this.bounds.maxZ - radius;
        vel.z = Math.min(0, vel.z);
        result.hitWall = true;
      }

      // Resolve horizontal collisions against active AABBs (multiple passes for corners)
      for (let pass = 0; pass < 3; pass += 1) {
        for (let i = 0; i < this.aabbs.length; i += 1) {
          const b = this.aabbs[i];
          if (!b.active || !b.blocksMovement) continue;
          // Ignore boxes strictly above head or below step threshold
          if (b.minY >= pos.y + height - 0.04) continue;
          if (b.maxY <= pos.y + stepHeight) continue;

          const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
          const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
          const dx = pos.x - cx;
          const dz = pos.z - cz;
          const distSq = dx * dx + dz * dz;

          if (distSq < radius * radius) {
            result.hitWall = true;
            if (distSq > 1e-10) {
              const dist = Math.sqrt(distSq);
              const push = radius - dist;
              const nx = dx / dist;
              const nz = dz / dist;
              pos.x += nx * push;
              pos.z += nz * push;
              const vn = vel.x * nx + vel.z * nz;
              if (vn < 0) {
                vel.x -= nx * vn;
                vel.z -= nz * vn;
              }
            } else {
              // Center is inside box: push out along shallowest axis
              const penLeft = Math.abs(pos.x - b.minX);
              const penRight = Math.abs(b.maxX - pos.x);
              const penNear = Math.abs(pos.z - b.minZ);
              const penFar = Math.abs(b.maxZ - pos.z);
              const minPen = Math.min(penLeft, penRight, penNear, penFar);
              if (minPen === penLeft) {
                pos.x = b.minX - radius;
                vel.x = Math.min(0, vel.x);
              } else if (minPen === penRight) {
                pos.x = b.maxX + radius;
                vel.x = Math.max(0, vel.x);
              } else if (minPen === penNear) {
                pos.z = b.minZ - radius;
                vel.z = Math.min(0, vel.z);
              } else {
                pos.z = b.maxZ + radius;
                vel.z = Math.max(0, vel.z);
              }
            }
          }
        }
      }

      // 2. Vertical step
      const prevY = pos.y;
      pos.y += vel.y * subDt;

      // Resolve vertical collisions with AABBs
      let bestFloor = -Infinity;
      for (let i = 0; i < this.aabbs.length; i += 1) {
        const b = this.aabbs[i];
        if (!b.active || !b.blocksMovement) continue;
        // Horizontal overlap check (slightly shrunk to avoid edge snagging)
        const r = radius * 0.96;
        const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        if (dx * dx + dz * dz >= r * r) continue;

        // Floor landing / step-up support
        if (b.maxY <= prevY + stepHeight + 0.05 && pos.y <= b.maxY) {
          if (b.maxY > bestFloor) {
            bestFloor = b.maxY;
          }
        } else if (b.minY >= prevY + height - 0.12 && pos.y + height > b.minY) {
          // Ceiling hit
          pos.y = b.minY - height;
          if (vel.y > 0) vel.y = 0;
          result.hitCeiling = true;
        }
      }

      // Resolve ramps (hidden stair slopes) with downhill ground adhesion when previously grounded
      const downhillStick = wasGrounded && vel.y <= 0.15 ? 0.42 : 0.22;
      let hitRampNormal = null;
      for (let i = 0; i < this.ramps.length; i += 1) {
        const ramp = this.ramps[i];
        if (!ramp.active || !ramp.blocksMovement) continue;
        const margin = radius * 0.5;
        if (
          pos.x < ramp.minX - margin ||
          pos.x > ramp.maxX + margin ||
          pos.z < ramp.minZ - margin ||
          pos.z > ramp.maxZ + margin
        ) {
          continue;
        }
        const rampY = this.getRampTopY(ramp, pos.x, pos.z);
        // Snap onto ramp surface when moving up OR smoothly descending across it without micro-bouncing
        if (prevY >= rampY - stepHeight - 0.35 && pos.y <= rampY + downhillStick && vel.y <= 0.5) {
          if (rampY > bestFloor) {
            bestFloor = rampY;
            result.onRamp = true;
            // Compute outward unit slope normal
            if (ramp.axis === 'z') {
              const span = Math.max(EPS, ramp.maxZ - ramp.minZ);
              const slope = ((ramp.dir >= 0 ? ramp.yEnd - ramp.yStart : ramp.yStart - ramp.yEnd)) / span;
              const inv = 1 / Math.hypot(slope, 1);
              hitRampNormal = { x: 0, y: inv, z: -slope * inv };
            } else {
              const span = Math.max(EPS, ramp.maxX - ramp.minX);
              const slope = ((ramp.dir >= 0 ? ramp.yEnd - ramp.yStart : ramp.yStart - ramp.yEnd)) / span;
              const inv = 1 / Math.hypot(slope, 1);
              hitRampNormal = { x: -slope * inv, y: inv, z: 0 };
            }
          }
        }
      }

      if (bestFloor > -Infinity && pos.y <= bestFloor + (result.onRamp ? downhillStick : 0.02) && vel.y <= 0.5) {
        pos.y = bestFloor;
        if (vel.y < 0) vel.y = 0;
        result.grounded = true;
        result.groundY = bestFloor;
        if (hitRampNormal) result.groundNormal = hitRampNormal;
      }

      // Hard world floor safety clamp
      if (pos.y < this.bounds.minY) {
        pos.y = this.bounds.minY;
        vel.y = 0;
        result.grounded = true;
        result.groundY = this.bounds.minY;
      }
    }

    return result;
  }

  // Exact raycast against active static AABBs and wedge ramps.
  raycast(origin, dir, maxDist = 200, filter = 'bullets') {
    let bestT = maxDist;
    let bestHit = null;

    // Normalize direction defensively
    const len = Math.hypot(dir.x, dir.y, dir.z);
    if (len < EPS) return null;
    const dx = dir.x / len;
    const dy = dir.y / len;
    const dz = dir.z / len;

    // 1. Ray vs AABBs
    for (let i = 0; i < this.aabbs.length; i += 1) {
      const b = this.aabbs[i];
      if (!b.active) continue;
      if (filter === 'bullets' && !b.blocksBullets) continue;
      if (filter === 'sight' && !b.blocksSight) continue;
      if (filter === 'movement' && !b.blocksMovement) continue;

      const hit = rayIntersectAABB(origin.x, origin.y, origin.z, dx, dy, dz, b, bestT);
      if (hit && hit.distance < bestT) {
        bestT = hit.distance;
        bestHit = {
          distance: hit.distance,
          point: {
            x: origin.x + dx * hit.distance,
            y: origin.y + dy * hit.distance,
            z: origin.z + dz * hit.distance,
          },
          normal: hit.normal,
          collider: b,
          surface: b.surface || 'concrete',
        };
      }
    }

    // 2. Ray vs Wedge Ramps (exact convex 6-plane clipping)
    for (let i = 0; i < this.ramps.length; i += 1) {
      const ramp = this.ramps[i];
      if (!ramp.active) continue;
      if (filter === 'bullets' && !ramp.blocksBullets) continue;
      if (filter === 'sight' && !ramp.blocksSight) continue;

      const hit = rayIntersectRamp(origin.x, origin.y, origin.z, dx, dy, dz, ramp, bestT);
      if (hit && hit.distance < bestT) {
        bestT = hit.distance;
        bestHit = {
          distance: hit.distance,
          point: {
            x: origin.x + dx * hit.distance,
            y: origin.y + dy * hit.distance,
            z: origin.z + dz * hit.distance,
          },
          normal: hit.normal,
          collider: ramp,
          surface: ramp.surface || 'concrete',
        };
      }
    }

    return bestHit;
  }

  hasLineOfSight(from, to, filter = 'sight', ignoreIds = null) {
    const vx = to.x - from.x;
    const vy = to.y - from.y;
    const vz = to.z - from.z;
    const dist = Math.hypot(vx, vy, vz);
    if (dist < 1e-4) return true;
    const hit = this.raycast(from, { x: vx / dist, y: vy / dist, z: vz / dist }, dist - 0.05, filter);
    if (!hit) return true;
    if (ignoreIds && ignoreIds.has(hit.collider.id)) return true;
    return false;
  }
}

export function inferSurfaceMaterial(box) {
  const id = box.id || '';
  const tag = box.tag || '';
  if (tag === 'pa_horn' || id.startsWith('destruct_pa_')) return 'pa_horn';
  if (tag === 'cctv_camera' || id.startsWith('destruct_cctv_')) return 'cctv_camera';
  if (tag === 'co2_extinguisher' || id.startsWith('destruct_co2_')) return 'co2_extinguisher';
  if (tag === 'metal_enclosure' || id.startsWith('infra_')) return 'metal_enclosure';
  if (tag === 'ceramic' || id.includes('destruct_mug_')) return 'ceramic';
  if (tag === 'bulb' || id.includes('destruct_light_')) return 'bulb';
  if (tag === 'screen' || id.includes('destruct_screen_')) return 'screen';
  if (tag === 'glass' || id.includes('window') || id.includes('glass')) return 'glass';
  if (tag === 'water' || id.includes('water') || id.includes('spillway')) return 'water';
  if (tag === 'wood' || id.includes('crate') || id.includes('wood')) return 'wood';
  if (tag === 'dirt' || id.includes('mud') || id.includes('bank')) return 'dirt';
  if (id.includes('transformer') || id.includes('breaker')) return 'electric';
  if (
    tag === 'railing' ||
    tag === 'control_door' ||
    tag === 'low_ceiling' ||
    id.includes('pump') ||
    id.includes('tower') ||
    id.includes('cabin') ||
    id.includes('trestle') ||
    id.includes('console') ||
    id.includes('desk')
  ) {
    return 'metal';
  }
  return 'concrete';
}

export function rayIntersectAABB(ox, oy, oz, dx, dy, dz, box, maxDist) {
  let tmin = 0;
  let tmax = maxDist;
  let nx = 0;
  let ny = 0;
  let nz = 0;

  // X slab
  if (Math.abs(dx) < 1e-9) {
    if (ox < box.minX || ox > box.maxX) return null;
  } else {
    const inv = 1 / dx;
    let t1 = (box.minX - ox) * inv;
    let t2 = (box.maxX - ox) * inv;
    let snx = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      snx = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = snx;
      ny = 0;
      nz = 0;
    }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }

  // Y slab
  if (Math.abs(dy) < 1e-9) {
    if (oy < box.minY || oy > box.maxY) return null;
  } else {
    const inv = 1 / dy;
    let t1 = (box.minY - oy) * inv;
    let t2 = (box.maxY - oy) * inv;
    let sny = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sny = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = 0;
      ny = sny;
      nz = 0;
    }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }

  // Z slab
  if (Math.abs(dz) < 1e-9) {
    if (oz < box.minZ || oz > box.maxZ) return null;
  } else {
    const inv = 1 / dz;
    let t1 = (box.minZ - oz) * inv;
    let t2 = (box.maxZ - oz) * inv;
    let snz = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      snz = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nx = 0;
      ny = 0;
      nz = snz;
    }
    if (t2 < tmax) tmax = t2;
    if (tmin > tmax) return null;
  }

  if (tmin < 0 || tmin > maxDist) return null;
  return { distance: tmin, normal: { x: nx, y: ny, z: nz } };
}

// Pure deterministic grazing-angle ricochet reflection vector (R = D - 2*(D·N)*N) for steel/metal surfaces.
export function computeRicochetVector(dir, normal, surface = 'concrete', maxCosIncidence = 0.48) {
  if (!dir || !normal) return null;
  const hardMetal = surface === 'metal' || surface === 'electric' || surface === 'metal_enclosure';
  if (!hardMetal) return null;

  const dLen = Math.hypot(dir.x, dir.y, dir.z);
  const nLen = Math.hypot(normal.x, normal.y, normal.z);
  if (dLen < 1e-6 || nLen < 1e-6) return null;

  const dx = dir.x / dLen, dy = dir.y / dLen, dz = dir.z / dLen;
  const nx = normal.x / nLen, ny = normal.y / nLen, nz = normal.z / nLen;
  const dot = dx * nx + dy * ny + dz * nz; // negative when approaching surface
  const cosIncidence = -dot;
  if (cosIncidence <= 0.01 || cosIncidence >= maxCosIncidence) return null;

  const rx = dx - 2 * dot * nx;
  const ry = dy - 2 * dot * ny;
  const rz = dz - 2 * dot * nz;
  const rLen = Math.hypot(rx, ry, rz) || 1;
  return {
    x: Number((rx / rLen).toFixed(4)),
    y: Number((ry / rLen).toFixed(4)),
    z: Number((rz / rLen).toFixed(4)),
    cosIncidence: Number(cosIncidence.toFixed(4)),
  };
}

function rayIntersectRamp(ox, oy, oz, dx, dy, dz, ramp, maxDist) {
  // Represent wedge as 6 outward-facing half-spaces n·p <= d
  const planes = [
    { nx: -1, ny: 0, nz: 0, d: -ramp.minX },
    { nx: 1, ny: 0, nz: 0, d: ramp.maxX },
    { nx: 0, ny: 0, nz: -1, d: -ramp.minZ },
    { nx: 0, ny: 0, nz: 1, d: ramp.maxZ },
    { nx: 0, ny: -1, nz: 0, d: -ramp.yBottom },
  ];

  // Top sloped plane: y <= y0 + slope * coord  =>  -slope * coord + y <= y0
  if (ramp.axis === 'z') {
    const span = Math.max(EPS, ramp.maxZ - ramp.minZ);
    const yAtMin = ramp.dir >= 0 ? ramp.yStart : ramp.yEnd;
    const yAtMax = ramp.dir >= 0 ? ramp.yEnd : ramp.yStart;
    const slope = (yAtMax - yAtMin) / span;
    const invLen = 1 / Math.hypot(slope, 1);
    const nz = -slope * invLen;
    const ny = 1 * invLen;
    const d = ny * yAtMin + nz * ramp.minZ;
    planes.push({ nx: 0, ny, nz, d });
  } else {
    const span = Math.max(EPS, ramp.maxX - ramp.minX);
    const yAtMin = ramp.dir >= 0 ? ramp.yStart : ramp.yEnd;
    const yAtMax = ramp.dir >= 0 ? ramp.yEnd : ramp.yStart;
    const slope = (yAtMax - yAtMin) / span;
    const invLen = 1 / Math.hypot(slope, 1);
    const nx = -slope * invLen;
    const ny = 1 * invLen;
    const d = ny * yAtMin + nx * ramp.minX;
    planes.push({ nx, ny, nz: 0, d });
  }

  let tEnter = 0;
  let tExit = maxDist;
  let enterNormal = { x: 0, y: 1, z: 0 };

  for (let i = 0; i < planes.length; i += 1) {
    const p = planes[i];
    const num = p.d - (p.nx * ox + p.ny * oy + p.nz * oz);
    const den = p.nx * dx + p.ny * dy + p.nz * dz;

    if (Math.abs(den) < 1e-9) {
      if (num < 0) return null;
    } else {
      const t = num / den;
      if (den < 0) {
        if (t > tEnter) {
          tEnter = t;
          enterNormal = { x: p.nx, y: p.ny, z: p.nz };
        }
      } else if (t < tExit) {
        tExit = t;
      }
      if (tEnter > tExit) return null;
    }
  }

  if (tEnter < 0 || tEnter > maxDist) return null;
  return { distance: tEnter, normal: enterNormal };
}
