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

  // Resolves capsule movement in substeps for tunneling resistance.
  moveCapsule(pos, vel, radius, height, dt, stepHeight = 0.32) {
    const result = {
      grounded: false,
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

      // Resolve ramps (hidden stair slopes)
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
        // Snap onto ramp surface when moving up/down across it
        if (prevY >= rampY - stepHeight - 0.35 && pos.y <= rampY + 0.22 && vel.y <= 0.5) {
          if (rampY > bestFloor) {
            bestFloor = rampY;
          }
        }
      }

      if (bestFloor > -Infinity && pos.y <= bestFloor + 0.02 && vel.y <= 0.5) {
        pos.y = bestFloor;
        if (vel.y < 0) vel.y = 0;
        result.grounded = true;
        result.groundY = bestFloor;
      }

      // Hard world floor safety clamp
      if (pos.y < this.bounds.minY) {
        pos.y = this.bounds.minY;
        vel.y = 0;
        result.grounded = true;
        result.groundY = this.bounds.minY;
      }

      // 3. Post-vertical horizontal separation guard: after ramp snap or step-up, ensure the capsule
      // never embeds into an overhanging wall/corner at the new elevation!
      for (let i = 0; i < this.aabbs.length; i += 1) {
        const b = this.aabbs[i];
        if (!b.active || !b.blocksMovement) continue;
        if (pos.y + height <= b.minY + 0.01 || pos.y >= b.maxY - 0.01) continue;
        const cx = Math.max(b.minX, Math.min(pos.x, b.maxX));
        const cz = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
        const dx = pos.x - cx;
        const dz = pos.z - cz;
        const distSq = dx * dx + dz * dz;
        if (distSq < radius * radius) {
          if (distSq > 1e-8) {
            const dist = Math.sqrt(distSq);
            const push = radius - dist;
            pos.x += (dx / dist) * push;
            pos.z += (dz / dist) * push;
          } else {
            const penLeft = Math.abs(pos.x - b.minX);
            const penRight = Math.abs(b.maxX - pos.x);
            const penNear = Math.abs(pos.z - b.minZ);
            const penFar = Math.abs(b.maxZ - pos.z);
            const minPen = Math.min(penLeft, penRight, penNear, penFar);
            if (minPen === penLeft) pos.x = b.minX - radius;
            else if (minPen === penRight) pos.x = b.maxX + radius;
            else if (minPen === penNear) pos.z = b.minZ - radius;
            else pos.z = b.maxZ + radius;
          }
          result.hitWall = true;
        }
      }
    }

    return result;
  }

  // Resolves a camera eye position against active movement colliders (walls, doors, low ceilings/pipes)
  // with a spherical clearance radius so near-plane frustum corners NEVER clip through solid geometry!
  resolveCameraPosition(basePos, targetPos, clearance = 0.18) {
    const out = {
      x: targetPos.x,
      y: targetPos.y,
      z: targetPos.z,
    };
    const r = Math.max(0.06, clearance);

    // 1. If horizontal offset from capsule center (camera bob) crosses a solid surface, pull back cleanly
    if (basePos) {
      const dx = out.x - basePos.x;
      const dy = out.y - basePos.y;
      const dz = out.z - basePos.z;
      const segLen = Math.hypot(dx, dy, dz);
      if (segLen > 1e-4) {
        const hit = this.raycast(
          basePos,
          { x: dx / segLen, y: dy / segLen, z: dz / segLen },
          segLen + r,
          'movement'
        );
        if (hit && hit.distance < segLen + r) {
          const safeDist = Math.max(0, hit.distance - r);
          const frac = safeDist / segLen;
          out.x = basePos.x + dx * Math.min(1, frac);
          out.y = basePos.y + dy * Math.min(1, frac);
          out.z = basePos.z + dz * Math.min(1, frac);
        }
      }
    }

    // 2. Clamp ceiling clearance strictly below overhead ceilings/pipes (e.g. low_ceiling_pipe_duct)
    const ceilOrigin = basePos ? { x: out.x, y: Math.min(basePos.y, out.y) - 0.15, z: out.z } : { x: out.x, y: out.y - 0.15, z: out.z };
    const ceilHit = this.raycast(ceilOrigin, { x: 0, y: 1, z: 0 }, 0.15 + r + 0.35, 'movement');
    if (ceilHit && out.y > ceilHit.point.y - r) {
      out.y = ceilHit.point.y - r;
    }

    // 3. Push camera sphere horizontally clear of any nearby walls/corners/door jambs
    for (let pass = 0; pass < 2; pass += 1) {
      for (let i = 0; i < this.aabbs.length; i += 1) {
        const b = this.aabbs[i];
        if (!b.active || !b.blocksMovement) continue;
        if (out.y + r <= b.minY || out.y - r >= b.maxY) continue;
        const cx = Math.max(b.minX, Math.min(out.x, b.maxX));
        const cy = Math.max(b.minY, Math.min(out.y, b.maxY));
        const cz = Math.max(b.minZ, Math.min(out.z, b.maxZ));
        const vx = out.x - cx;
        const vy = out.y - cy;
        const vz = out.z - cz;
        const dSq = vx * vx + vy * vy + vz * vz;
        if (dSq >= r * r) continue;
        if (dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          const push = r - d;
          out.x += (vx / d) * push;
          out.y += (vy / d) * push;
          out.z += (vz / d) * push;
        } else {
          // Inside box edge: push out along nearest face
          const pL = Math.abs(out.x - b.minX);
          const pR = Math.abs(b.maxX - out.x);
          const pB = Math.abs(out.y - b.minY);
          const pT = Math.abs(b.maxY - out.y);
          const pN = Math.abs(out.z - b.minZ);
          const pF = Math.abs(b.maxZ - out.z);
          const m = Math.min(pL, pR, pB, pT, pN, pF);
          if (m === pL) out.x = b.minX - r;
          else if (m === pR) out.x = b.maxX + r;
          else if (m === pB) out.y = b.minY - r;
          else if (m === pT) out.y = b.maxY + r;
          else if (m === pN) out.z = b.minZ - r;
          else out.z = b.maxZ + r;
        }
      }
    }

    return out;
  }

  // Returns exact top elevation of the highest solid floor or ramp directly below a world point.
  getFloorHeightBelow(point, maxDrop = 18.0) {
    if (!point) return 0;
    const hit = this.raycast(
      { x: point.x, y: point.y + 0.08, z: point.z },
      { x: 0, y: -1, z: 0 },
      maxDrop + 0.08,
      'movement'
    );
    return hit ? hit.point.y : this.bounds.minY;
  }

  // Validates & clamps a floor decal (e.g. blood pool/splatter) so it never hangs over a cliff/spillway
  // or embeds inside a solid wall/cover box!
  clampFloorDecalPosition(point, radius = 0.24, maxStepDrop = 0.35) {
    if (!point) return null;
    const out = { x: point.x, y: point.y, z: point.z };
    // Push out of any non-floor movement box at floor level
    for (let i = 0; i < this.aabbs.length; i += 1) {
      const b = this.aabbs[i];
      if (!b.active || !b.blocksMovement || b.tag === 'floor') continue;
      if (out.y + 0.35 <= b.minY || out.y >= b.maxY) continue;
      const cx = Math.max(b.minX, Math.min(out.x, b.maxX));
      const cz = Math.max(b.minZ, Math.min(out.z, b.maxZ));
      const dx = out.x - cx;
      const dz = out.z - cz;
      const dSq = dx * dx + dz * dz;
      if (dSq < radius * radius) {
        if (dSq > 1e-8) {
          const d = Math.sqrt(dSq);
          const push = radius - d + 0.01;
          out.x += (dx / d) * push;
          out.z += (dz / d) * push;
        } else {
          const pL = Math.abs(out.x - b.minX);
          const pR = Math.abs(b.maxX - out.x);
          const pN = Math.abs(out.z - b.minZ);
          const pF = Math.abs(b.maxZ - out.z);
          const m = Math.min(pL, pR, pN, pF);
          if (m === pL) out.x = b.minX - radius - 0.01;
          else if (m === pR) out.x = b.maxX + radius + 0.01;
          else if (m === pN) out.z = b.minZ - radius - 0.01;
          else out.z = b.maxZ + radius + 0.01;
        }
      }
    }

    // Verify solid floor exists beneath center AND all 4 cardinal perimeter edges (prevents mid-air overhang!)
    const baseFloor = this.getFloorHeightBelow({ x: out.x, y: out.y + 0.25, z: out.z }, maxStepDrop + 0.4);
    if (Math.abs(baseFloor - out.y) > maxStepDrop) return null;
    for (const [ox, oz] of [[radius, 0], [-radius, 0], [0, radius], [0, -radius]]) {
      const edgeFloor = this.getFloorHeightBelow({ x: out.x + ox, y: baseFloor + 0.25, z: out.z + oz }, maxStepDrop + 0.3);
      if (Math.abs(edgeFloor - baseFloor) > maxStepDrop) {
        // Pull inward away from drop-off edge
        out.x -= ox * 0.85;
        out.z -= oz * 0.85;
      }
    }
    const finalFloor = this.getFloorHeightBelow({ x: out.x, y: baseFloor + 0.25, z: out.z }, maxStepDrop + 0.3);
    if (Math.abs(finalFloor - baseFloor) > maxStepDrop) return null;
    out.y = finalFloor + 0.022;
    return out;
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

// Clamps a surface decal center inside its hit AABB collider's tangent face bounds and computes
// a safe scale multiplier (<= 1.0) so decals NEVER overhang floating past wall corners or cover edges!
export function clampDecalToColliderFace(point, normal, collider, halfExtent = 0.095) {
  if (!point || !normal || !collider || !Number.isFinite(collider.minX)) {
    return { point: { ...point }, scaleFactor: 1.0 };
  }
  const out = { x: point.x, y: point.y, z: point.z };
  const margin = Math.max(0.01, halfExtent);
  let scaleFactor = 1.0;

  const clampAxis = (val, minV, maxV) => {
    const span = maxV - minV;
    if (span <= 1e-4) return val;
    if (span < margin * 2) {
      scaleFactor = Math.min(scaleFactor, Math.max(0.28, (span * 0.46) / margin));
      return (minV + maxV) * 0.5;
    }
    return Math.max(minV + margin, Math.min(maxV - margin, val));
  };

  const ax = Math.abs(normal.x);
  const ay = Math.abs(normal.y);
  const az = Math.abs(normal.z);
  if (ax >= ay && ax >= az) {
    // Hit +/-X face -> clamp Y and Z
    if (Number.isFinite(collider.minY) && Number.isFinite(collider.maxY)) {
      out.y = clampAxis(out.y, collider.minY, collider.maxY);
    }
    if (Number.isFinite(collider.minZ) && Number.isFinite(collider.maxZ)) {
      out.z = clampAxis(out.z, collider.minZ, collider.maxZ);
    }
  } else if (ay >= ax && ay >= az) {
    // Hit +/-Y face -> clamp X and Z
    out.x = clampAxis(out.x, collider.minX, collider.maxX);
    if (Number.isFinite(collider.minZ) && Number.isFinite(collider.maxZ)) {
      out.z = clampAxis(out.z, collider.minZ, collider.maxZ);
    }
  } else {
    // Hit +/-Z face -> clamp X and Y
    out.x = clampAxis(out.x, collider.minX, collider.maxX);
    if (Number.isFinite(collider.minY) && Number.isFinite(collider.maxY)) {
      out.y = clampAxis(out.y, collider.minY, collider.maxY);
    }
  }
  return { point: out, scaleFactor };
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
