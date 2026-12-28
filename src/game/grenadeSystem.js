// M-67 Frag Grenade Physics, Wall-Bounce, Blast Radius Falloff & Procedural 3D Explosion VFX.

import * as THREE from 'three';
import { GAME_CONFIG } from '../config/gameConfig.js';

export function computeBlastDamage(distance, maxRadius = GAME_CONFIG.grenade.blastRadius, maxDamage = GAME_CONFIG.grenade.maxDamage) {
  const d = Number(distance);
  if (!Number.isFinite(d) || d < 0 || d >= maxRadius) return 0;
  // Lethal inner core (<= 35% radius), smooth quadratic falloff to outer edge
  const norm = Math.max(0, Math.min(1, d / maxRadius));
  if (norm <= 0.35) return maxDamage;
  const t = (norm - 0.35) / 0.65;
  return Math.round(maxDamage * (1 - t * t));
}

export class GrenadeSystem {
  constructor(config = GAME_CONFIG.grenade) {
    this.config = config || GAME_CONFIG.grenade;
    this.reset();
  }

  reset() {
    this.count = this.config.initialCount;
    this.throwCooldown = 0;
    this.activeGrenades = [];
    this.recentBlasts = []; // visual shockwaves { position, age, maxAge, radius }
    this._nextId = 1;
  }

  addGrenades(amount) {
    if (amount <= 0 || this.count >= this.config.maxCount) return 0;
    const before = this.count;
    this.count = Math.min(this.config.maxCount, this.count + amount);
    return this.count - before;
  }

  tryThrow(origin, lookDir) {
    if (this.count <= 0 || this.throwCooldown > 0) return null;
    this.count -= 1;
    this.throwCooldown = this.config.throwCooldown;

    const len = Math.hypot(lookDir.x, lookDir.y, lookDir.z) || 1;
    const dx = lookDir.x / len;
    const dy = lookDir.y / len;
    const dz = lookDir.z / len;

    const g = {
      id: this._nextId++,
      position: {
        x: origin.x + dx * 0.45,
        y: origin.y + dy * 0.25 - 0.08,
        z: origin.z + dz * 0.45,
      },
      velocity: {
        x: dx * this.config.throwSpeed,
        y: dy * this.config.throwSpeed + this.config.throwUpBoost,
        z: dz * this.config.throwSpeed,
      },
      fuse: this.config.fuseDuration,
      spinX: 6.5,
      spinZ: 4.2,
      rotX: 0,
      rotZ: 0,
      bounces: 0,
    };
    this.activeGrenades.push(g);
    return g;
  }

  // Advances thrown grenades with raycast collision bouncing; returns array of detonation events.
  update(dt, collisionWorld) {
    if (this.throwCooldown > 0) {
      this.throwCooldown = Math.max(0, this.throwCooldown - dt);
    }

    for (let i = this.recentBlasts.length - 1; i >= 0; i -= 1) {
      this.recentBlasts[i].age += dt;
      if (this.recentBlasts[i].age >= this.recentBlasts[i].maxAge) {
        this.recentBlasts.splice(i, 1);
      }
    }

    const detonations = [];
    const bounces = [];

    for (let i = this.activeGrenades.length - 1; i >= 0; i -= 1) {
      const g = this.activeGrenades[i];
      g.fuse -= dt;
      g.velocity.y -= this.config.gravity * dt;

      const stepX = g.velocity.x * dt;
      const stepY = g.velocity.y * dt;
      const stepZ = g.velocity.z * dt;
      const stepDist = Math.hypot(stepX, stepY, stepZ);

      if (collisionWorld && stepDist > 1e-4) {
        const dir = { x: stepX / stepDist, y: stepY / stepDist, z: stepZ / stepDist };
        const hit = collisionWorld.raycast(g.position, dir, stepDist + 0.12, 'movement');
        if (hit && hit.distance <= stepDist + 0.10) {
          const n = hit.normal || { x: 0, y: 1, z: 0 };
          g.position.x = hit.point.x + n.x * 0.11;
          g.position.y = hit.point.y + n.y * 0.11;
          g.position.z = hit.point.z + n.z * 0.11;

          const vn = g.velocity.x * n.x + g.velocity.y * n.y + g.velocity.z * n.z;
          if (vn < 0) {
            const rest = 0.42;
            g.velocity.x = (g.velocity.x - (1 + rest) * vn * n.x) * 0.78;
            g.velocity.y = (g.velocity.y - (1 + rest) * vn * n.y) * 0.78;
            g.velocity.z = (g.velocity.z - (1 + rest) * vn * n.z) * 0.78;
            if (Math.abs(vn) > 1.2) {
              g.bounces += 1;
              bounces.push({ position: { ...g.position }, speed: Math.abs(vn) });
            } else if (n.y > 0.65) {
              g.velocity.y = 0;
              g.velocity.x *= 0.85;
              g.velocity.z *= 0.85;
            }
          }
        } else {
          g.position.x += stepX;
          g.position.y += stepY;
          g.position.z += stepZ;
        }
      } else {
        g.position.x += stepX;
        g.position.y += stepY;
        g.position.z += stepZ;
      }

      // Spin slows down once resting on floor
      const spd = Math.hypot(g.velocity.x, g.velocity.y, g.velocity.z);
      if (spd > 0.35) {
        g.rotX += g.spinX * dt;
        g.rotZ += g.spinZ * dt;
      }

      if (g.fuse <= 0) {
        const blast = {
          position: { ...g.position },
          radius: this.config.blastRadius,
          maxDamage: this.config.maxDamage,
        };
        detonations.push(blast);
        this.recentBlasts.push({
          position: { ...g.position },
          age: 0,
          maxAge: 0.48,
          radius: this.config.blastRadius,
        });
        this.activeGrenades.splice(i, 1);
      }
    }

    return { detonations, bounces };
  }
}

export class GrenadeVisuals {
  constructor(scene, grenadeSystem) {
    this.scene = scene;
    this.system = grenadeSystem;
    this.root = new THREE.Group();
    this.root.name = 'grenade_vfx_root';
    this._grenadePool = [];
    this._blastPool = [];

    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3f4e34, roughness: 0.55, metalness: 0.38 });
    const spoonMat = new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.30, metalness: 0.82, emissive: 0xeab547, emissiveIntensity: 0.55 });

    for (let i = 0; i < 6; i += 1) {
      const grp = new THREE.Group();
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), bodyMat);
      const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.05, 8), spoonMat);
      neck.position.y = 0.085;
      grp.add(sphere, neck);
      grp.visible = false;
      this.root.add(grp);
      this._grenadePool.push(grp);
    }

    for (let i = 0; i < 4; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffa63a,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 12), mat);
      mesh.visible = false;
      this.root.add(mesh);
      this._blastPool.push({ mesh, mat });
    }

    if (this.scene) this.scene.add(this.root);
  }

  sync() {
    for (let i = 0; i < this._grenadePool.length; i += 1) {
      const mesh = this._grenadePool[i];
      const g = this.system.activeGrenades[i];
      if (!g) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      mesh.position.set(g.position.x, g.position.y, g.position.z);
      mesh.rotation.set(g.rotX, 0, g.rotZ);
    }

    for (let i = 0; i < this._blastPool.length; i += 1) {
      const slot = this._blastPool[i];
      const b = this.system.recentBlasts[i];
      if (!b) {
        slot.mesh.visible = false;
        continue;
      }
      const p = Math.max(0, Math.min(1, b.age / b.maxAge));
      slot.mesh.visible = true;
      slot.mesh.position.set(b.position.x, b.position.y + 0.35, b.position.z);
      slot.mesh.scale.setScalar(0.35 + p * (b.radius * 0.62));
      slot.mat.opacity = (1 - p) * (1 - p) * 0.82;
      slot.mat.color.setHex(p < 0.25 ? 0xfff0c2 : p < 0.6 ? 0xff8c2b : 0x4b3b30);
    }
  }
}
