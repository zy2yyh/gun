// Tactical Gadgets & Combat Items Simulation (Pure deterministic logic, zero Three.js)
// 6 distinct tactical items:
// - G: M-67 Frag Grenade (bouncing projectile, LoS blast damage)
// - Z: M-18 Smoke Grenade (expanding 5.5m smoke cloud blocking enemy Line-of-Sight for 10s)
// - X: M-84 Flashbang (blinds & stuns enemies within 13m LoS for 4.5s)
// - K: Adrenaline Stim (+25 HP instant + 10s boost: +28% speed, +35% faster reload, -25% recoil)
// - J: EMP Pulse Grenade (12m electromagnetic pulse jamming enemy targeting & lights for 6.5s)
// - L: Laser Tripwire Claymore Mine (deployable floor mine detonating when enemy enters 2.6m)

export const GADGET_DEFS = {
  frag: { id: 'frag', key: 'G', initial: 2, max: 4, fuse: 1.8, radius: 7.5, maxDamage: 125, throwSpeed: 15.5 },
  smoke: { id: 'smoke', key: 'Z', initial: 2, max: 3, fuse: 1.4, radius: 5.5, duration: 10.0, throwSpeed: 14.5 },
  flash: { id: 'flash', key: 'X', initial: 2, max: 3, fuse: 1.15, radius: 13.0, blindDuration: 4.5, throwSpeed: 16.0 },
  stim: { id: 'stim', key: 'K', initial: 2, max: 3, heal: 25, duration: 10.0, speedScale: 1.28, reloadScale: 1.35, recoilScale: 0.75 },
  emp: { id: 'emp', key: 'J', initial: 1, max: 2, fuse: 1.3, radius: 12.0, jamDuration: 6.5, throwSpeed: 15.0 },
  mine: { id: 'mine', key: 'L', initial: 2, max: 3, armDelay: 0.85, triggerRadius: 2.6, blastRadius: 5.2, damage: 130, maxActive: 3 },
};

export const GADGET_ORDER = ['frag', 'smoke', 'flash', 'stim', 'emp', 'mine'];

export const GADGET_SUPPLY_SPAWNS = Object.freeze([
  { id: 'gsup_south_w', x: -5.2, y: 0.0, z: 39.2, grants: ['frag', 'smoke'] },
  { id: 'gsup_south_e', x: 5.2, y: 0.0, z: 39.2, grants: ['flash', 'stim'] },
  { id: 'gsup_trestle', x: -44.2, y: 4.0, z: 18.2, grants: ['emp', 'frag'] },
  { id: 'gsup_zoneA', x: -41.5, y: 4.0, z: 4.5, grants: ['mine', 'smoke'] },
  { id: 'gsup_zoneB', x: 42.5, y: 0.0, z: 4.5, grants: ['stim', 'flash'] },
  { id: 'gsup_corridor', x: -4.0, y: 3.1, z: 6.5, grants: ['frag', 'mine'] },
  { id: 'gsup_courtyard', x: 7.5, y: 4.0, z: -3.2, grants: ['emp', 'stim'] },
  { id: 'gsup_dam', x: -8.5, y: 10.0, z: -42.5, grants: ['frag', 'smoke', 'mine'] },
]);

// Segment-sphere intersection test used by Enemy AI to block vision through active M-18 smoke clouds!
export function isLineBlockedBySmoke(p0, p1, smokeClouds = []) {
  if (!smokeClouds || smokeClouds.length === 0) return false;
  const vx = p1.x - p0.x;
  const vy = p1.y - p0.y;
  const vz = p1.z - p0.z;
  const lenSq = vx * vx + vy * vy + vz * vz;
  if (lenSq < 1e-6) return false;

  for (let i = 0; i < smokeClouds.length; i += 1) {
    const cloud = smokeClouds[i];
    if (!cloud || cloud.life <= 0 || cloud.currentRadius <= 0.4) continue;
    const cx = cloud.x - p0.x;
    const cy = (cloud.y + 1.4) - p0.y;
    const cz = cloud.z - p0.z;
    const t = Math.max(0, Math.min(1, (cx * vx + cy * vy + cz * vz) / lenSq));
    const dx = p0.x + vx * t - cloud.x;
    const dy = p0.y + vy * t - (cloud.y + 1.4);
    const dz = p0.z + vz * t - cloud.z;
    const r = cloud.currentRadius;
    if (dx * dx + dy * dy + dz * dz <= r * r) {
      return true;
    }
  }
  return false;
}

export class TacticalGadgetSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.inventory = {};
    for (const id of GADGET_ORDER) {
      this.inventory[id] = GADGET_DEFS[id].initial;
    }
    this.projectiles = [];
    this.smokeClouds = [];
    this.tripMines = [];
    this.burstEffects = [];
    this.adrenalineTimer = 0;
    this.empActiveTimer = 0;
    this.useCooldown = 0;
    this.supplies = GADGET_SUPPLY_SPAWNS.map((s) => ({ ...s, collected: false }));
    this._nextId = 1;
  }

  getSpeedScale() {
    return this.adrenalineTimer > 0 ? GADGET_DEFS.stim.speedScale : 1.0;
  }

  getReloadSpeedScale() {
    return this.adrenalineTimer > 0 ? GADGET_DEFS.stim.reloadScale : 1.0;
  }

  getRecoilScale() {
    return this.adrenalineTimer > 0 ? GADGET_DEFS.stim.recoilScale : 1.0;
  }

  throwProjectile(kind, origin, lookDir) {
    const def = GADGET_DEFS[kind];
    if (!def || this.useCooldown > 0 || (this.inventory[kind] || 0) <= 0) {
      return { ok: false, reason: (this.inventory[kind] || 0) <= 0 ? 'empty' : 'cooldown' };
    }
    this.inventory[kind] -= 1;
    this.useCooldown = 0.42;
    const spd = def.throwSpeed || 15.0;
    const proj = {
      id: this._nextId++,
      kind,
      x: origin.x + lookDir.x * 0.45,
      y: origin.y - 0.12 + lookDir.y * 0.35,
      z: origin.z + lookDir.z * 0.45,
      vx: lookDir.x * spd,
      vy: lookDir.y * spd + 3.4,
      vz: lookDir.z * spd,
      fuse: def.fuse,
      bounces: 0,
    };
    this.projectiles.push(proj);
    return { ok: true, kind, remaining: this.inventory[kind], projectile: proj };
  }

  useAdrenaline(player) {
    const def = GADGET_DEFS.stim;
    if (this.useCooldown > 0 || (this.inventory.stim || 0) <= 0 || !player || player.hp <= 0) {
      return { ok: false, reason: (this.inventory.stim || 0) <= 0 ? 'empty' : 'cooldown' };
    }
    this.inventory.stim -= 1;
    this.useCooldown = 0.5;
    const beforeHp = player.hp;
    player.hp = Math.min(player.config.maxHp, player.hp + def.heal);
    this.adrenalineTimer = def.duration;
    return { ok: true, healed: Math.round(player.hp - beforeHp), duration: def.duration, remaining: this.inventory.stim };
  }

  deployTripMine(playerPos, playerYaw) {
    const def = GADGET_DEFS.mine;
    if (this.useCooldown > 0 || (this.inventory.mine || 0) <= 0) {
      return { ok: false, reason: (this.inventory.mine || 0) <= 0 ? 'empty' : 'cooldown' };
    }
    this.inventory.mine -= 1;
    this.useCooldown = 0.5;
    const fwdX = -Math.sin(playerYaw);
    const fwdZ = -Math.cos(playerYaw);
    const mine = {
      id: this._nextId++,
      x: playerPos.x + fwdX * 1.05,
      y: playerPos.y,
      z: playerPos.z + fwdZ * 1.05,
      yaw: playerYaw,
      armTimer: def.armDelay,
      armed: false,
      detonated: false,
    };
    if (this.tripMines.length >= def.maxActive) {
      this.tripMines.shift();
    }
    this.tripMines.push(mine);
    return { ok: true, mine, remaining: this.inventory.mine };
  }

  tryCollectSupplies(playerPos, radius = 1.9) {
    if (!playerPos) return null;
    const r2 = radius * radius;
    for (const sup of this.supplies) {
      if (sup.collected) continue;
      const dx = playerPos.x - sup.x;
      const dy = playerPos.y - sup.y;
      const dz = playerPos.z - sup.z;
      if (dx * dx + dz * dz > r2 || Math.abs(dy) > 1.6) continue;

      const added = [];
      for (const gid of sup.grants) {
        const def = GADGET_DEFS[gid];
        if (!def) continue;
        if (this.inventory[gid] < def.max) {
          this.inventory[gid] = Math.min(def.max, this.inventory[gid] + 1);
          added.push(gid);
        }
      }
      if (added.length > 0) {
        sup.collected = true;
        return { id: sup.id, added };
      }
    }
    return null;
  }

  update(dt, { collisionWorld, enemies = [], playerPos = null } = {}) {
    const events = [];
    if (this.useCooldown > 0) this.useCooldown = Math.max(0, this.useCooldown - dt);
    if (this.adrenalineTimer > 0) this.adrenalineTimer = Math.max(0, this.adrenalineTimer - dt);
    if (this.empActiveTimer > 0) this.empActiveTimer = Math.max(0, this.empActiveTimer - dt);

    // 1. Update flying/bouncing projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i -= 1) {
      const p = this.projectiles[i];
      p.vy -= 18.5 * dt;
      const stepX = p.vx * dt;
      const stepY = p.vy * dt;
      const stepZ = p.vz * dt;
      const stepLen = Math.hypot(stepX, stepY, stepZ);

      if (collisionWorld && stepLen > 1e-4) {
        const hit = collisionWorld.raycast(
          { x: p.x, y: p.y, z: p.z },
          { x: stepX / stepLen, y: stepY / stepLen, z: stepZ / stepLen },
          stepLen + 0.12,
          'movement'
        );
        if (hit) {
          const nx = hit.normal?.x || 0;
          const ny = hit.normal?.y || 1;
          const nz = hit.normal?.z || 0;
          p.x = hit.point.x + nx * 0.14;
          p.y = hit.point.y + ny * 0.14;
          p.z = hit.point.z + nz * 0.14;
          const dot = p.vx * nx + p.vy * ny + p.vz * nz;
          const restitution = ny > 0.5 ? 0.38 : 0.48;
          p.vx = (p.vx - 2 * dot * nx) * restitution;
          p.vy = (p.vy - 2 * dot * ny) * restitution;
          p.vz = (p.vz - 2 * dot * nz) * restitution;
          if (ny > 0.6) {
            p.vx *= 0.72;
            p.vz *= 0.72;
          }
          p.bounces += 1;
        } else {
          p.x += stepX;
          p.y += stepY;
          p.z += stepZ;
        }
      } else {
        p.x += stepX;
        p.y += stepY;
        p.z += stepZ;
        if (p.y < 0.12) {
          p.y = 0.12;
          p.vy = Math.abs(p.vy) * 0.35;
          p.vx *= 0.65;
          p.vz *= 0.65;
        }
      }

      p.fuse -= dt;
      if (p.fuse <= 0) {
        this.projectiles.splice(i, 1);
        const detEvent = this._detonateProjectile(p, collisionWorld, enemies, playerPos);
        if (detEvent) events.push(detEvent);
      }
    }

    // 2. Update active M-18 smoke clouds (expand smoothly over 1.2s, fade over last 1.5s)
    for (let i = this.smokeClouds.length - 1; i >= 0; i -= 1) {
      const c = this.smokeClouds[i];
      c.age += dt;
      c.life -= dt;
      const grow = Math.min(1, c.age / 1.1);
      const fade = c.life < 1.5 ? Math.max(0, c.life / 1.5) : 1;
      c.currentRadius = c.maxRadius * (0.35 + 0.65 * grow);
      c.opacity = 0.76 * grow * fade;
      if (c.life <= 0) this.smokeClouds.splice(i, 1);
    }

    // 3. Update deployed Laser Tripwire Mines
    for (let i = this.tripMines.length - 1; i >= 0; i -= 1) {
      const m = this.tripMines[i];
      if (!m.armed) {
        m.armTimer -= dt;
        if (m.armTimer <= 0) m.armed = true;
        continue;
      }
      const def = GADGET_DEFS.mine;
      let triggered = false;
      for (const entry of enemies) {
        const agent = entry.agent || entry;
        if (!agent?.isAlive?.()) continue;
        const dist = Math.hypot(agent.position.x - m.x, agent.position.z - m.z);
        if (dist <= def.triggerRadius && Math.abs(agent.position.y - m.y) < 1.8) {
          triggered = true;
          break;
        }
      }
      if (triggered) {
        this.tripMines.splice(i, 1);
        const res = this._applyRadialBlast(
          { x: m.x, y: m.y + 0.35, z: m.z },
          def.blastRadius,
          def.damage,
          collisionWorld,
          enemies
        );
        this.burstEffects.push({ kind: 'frag', x: m.x, y: m.y + 0.3, z: m.z, life: 0.45, maxLife: 0.45, maxRadius: def.blastRadius });
        events.push({ type: 'mine_detonated', pos: { x: m.x, y: m.y, z: m.z }, ...res });
      }
    }

    // 4. Decay transient 3D burst rings
    for (let i = this.burstEffects.length - 1; i >= 0; i -= 1) {
      this.burstEffects[i].life -= dt;
      if (this.burstEffects[i].life <= 0) this.burstEffects.splice(i, 1);
    }

    return events;
  }

  _applyRadialBlast(origin, radius, maxDamage, collisionWorld, enemies) {
    let hits = 0;
    let kills = 0;
    for (const entry of enemies) {
      const agent = entry.agent || entry;
      if (!agent?.isAlive?.()) continue;
      const targetPos = { x: agent.position.x, y: agent.position.y + 1.0, z: agent.position.z };
      const dist = Math.hypot(targetPos.x - origin.x, targetPos.y - origin.y, targetPos.z - origin.z);
      if (dist > radius) continue;
      if (collisionWorld && !collisionWorld.hasLineOfSight(origin, targetPos, 'sight')) continue;
      const falloff = Math.max(0.25, 1 - (dist / radius) * 0.78);
      const dmg = Math.round(maxDamage * falloff);
      const res = agent.takeDamage(dmg, origin, null, 'torso');
      if (res.damaged) hits += 1;
      if (res.killed) kills += 1;
    }
    return { hits, kills };
  }

  _detonateProjectile(p, collisionWorld, enemies, playerPos) {
    const pos = { x: p.x, y: p.y + 0.18, z: p.z };
    if (p.kind === 'frag') {
      const def = GADGET_DEFS.frag;
      const blast = this._applyRadialBlast(pos, def.radius, def.maxDamage, collisionWorld, enemies);
      this.burstEffects.push({ kind: 'frag', ...pos, life: 0.48, maxLife: 0.48, maxRadius: def.radius });
      return { type: 'frag_detonated', pos, ...blast };
    }
    if (p.kind === 'smoke') {
      const def = GADGET_DEFS.smoke;
      this.smokeClouds.push({
        id: this._nextId++,
        x: pos.x,
        y: pos.y,
        z: pos.z,
        maxRadius: def.radius,
        currentRadius: def.radius * 0.35,
        age: 0,
        life: def.duration,
        opacity: 0.25,
      });
      return { type: 'smoke_deployed', pos };
    }
    if (p.kind === 'flash') {
      const def = GADGET_DEFS.flash;
      let blindedCount = 0;
      for (const entry of enemies) {
        const agent = entry.agent || entry;
        if (!agent?.isAlive?.()) continue;
        const eye = { x: agent.position.x, y: agent.position.y + 1.5, z: agent.position.z };
        const dist = Math.hypot(eye.x - pos.x, eye.y - pos.y, eye.z - pos.z);
        if (dist > def.radius) continue;
        if (collisionWorld && !collisionWorld.hasLineOfSight(pos, eye, 'sight')) continue;
        agent.applyFlashBlind?.(def.blindDuration);
        blindedCount += 1;
      }
      let playerFlash = 0;
      if (playerPos) {
        const pd = Math.hypot(playerPos.x - pos.x, playerPos.z - pos.z);
        if (pd < def.radius * 0.65) playerFlash = Math.max(0.18, 1 - pd / (def.radius * 0.65)) * 0.55;
      }
      this.burstEffects.push({ kind: 'flash', ...pos, life: 0.32, maxLife: 0.32, maxRadius: 5.5 });
      return { type: 'flash_detonated', pos, blindedCount, playerFlash };
    }
    if (p.kind === 'emp') {
      const def = GADGET_DEFS.emp;
      let jammedCount = 0;
      for (const entry of enemies) {
        const agent = entry.agent || entry;
        if (!agent?.isAlive?.()) continue;
        const dist = Math.hypot(agent.position.x - pos.x, agent.position.z - pos.z);
        if (dist <= def.radius) {
          agent.applyEmpJam?.(def.jamDuration);
          jammedCount += 1;
        }
      }
      this.empActiveTimer = Math.max(this.empActiveTimer, def.jamDuration);
      this.burstEffects.push({ kind: 'emp', ...pos, life: 0.55, maxLife: 0.55, maxRadius: def.radius });
      return { type: 'emp_detonated', pos, jammedCount };
    }
    return null;
  }
}
