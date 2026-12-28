// Battlefield Supply Pickups: Ammo Crates, First-Aid Medkits, Frag Grenades & Heavy Weapon Drops.
// Pure headless PickupManager (tested in Node) + procedural 3D PickupVisuals (zero external assets).

import * as THREE from 'three';

export class PickupManager {
  constructor(pickupDefs = []) {
    this.defs = pickupDefs.map((d) => ({
      ...d,
      position: { ...d.position },
      radius: d.radius ?? 1.35,
    }));
    this.items = [];
    this.reset();
  }

  reset() {
    this.items = this.defs.map((d) => ({
      ...d,
      position: { ...d.position },
      consumed: false,
    }));
  }

  // Checks touch-to-pickup against player position. Never consumes a pickup if the corresponding stat is already full!
  update(playerPos, { player, weapon, grenades }) {
    const collected = [];
    if (!playerPos) return collected;

    for (let i = 0; i < this.items.length; i += 1) {
      const item = this.items[i];
      if (item.consumed) continue;

      const dx = playerPos.x - item.position.x;
      const dy = Math.abs((playerPos.y ?? 0) - item.position.y);
      const dz = playerPos.z - item.position.z;
      if (dy > 1.65 || dx * dx + dz * dz > item.radius * item.radius) continue;

      if (item.type === 'ammo' && weapon) {
        const added = weapon.addReserveAmmo(item.amount);
        if (added > 0) {
          item.consumed = true;
          collected.push({ ...item, applied: added });
        }
      } else if (item.type === 'medkit' && player) {
        const healed = player.heal(item.amount);
        if (healed > 0) {
          item.consumed = true;
          collected.push({ ...item, applied: healed });
        }
      } else if (item.type === 'grenade' && grenades) {
        const added = grenades.addGrenades(item.amount);
        if (added > 0) {
          item.consumed = true;
          collected.push({ ...item, applied: added });
        }
      } else if (item.type === 'heavy_weapon' && weapon) {
        const res = weapon.pickupHeavyWeapon?.(item.amount);
        if (res && (res.unlocked || res.ammoAdded > 0)) {
          item.consumed = true;
          collected.push({ ...item, unlocked: res.unlocked, applied: res.ammoAdded });
        }
      }
    }

    return collected;
  }
}

export class PickupVisuals {
  constructor(scene, pickupManager) {
    this.scene = scene;
    this.manager = pickupManager;
    this.root = new THREE.Group();
    this.root.name = 'battlefield_pickups_root';
    this.entries = [];
    this._buildAll();
    if (this.scene) this.scene.add(this.root);
  }

  _buildAll() {
    const ammoBoxMat = new THREE.MeshStandardMaterial({ color: 0x384a32, roughness: 0.65, metalness: 0.38 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a841, roughness: 0.28, metalness: 0.85, emissive: 0x5c420c, emissiveIntensity: 0.35 });
    const medWhiteMat = new THREE.MeshStandardMaterial({ color: 0xdce4ec, roughness: 0.45, metalness: 0.14 });
    const medRedMat = new THREE.MeshStandardMaterial({ color: 0xd94b45, roughness: 0.40, metalness: 0.15, emissive: 0x991c18, emissiveIntensity: 0.65 });
    const fragOliveMat = new THREE.MeshStandardMaterial({ color: 0x425236, roughness: 0.58, metalness: 0.35 });
    const heavyDarkMat = new THREE.MeshStandardMaterial({ color: 0x1e2630, roughness: 0.36, metalness: 0.78 });
    const amberGlowMat = new THREE.MeshStandardMaterial({ color: 0xeab547, roughness: 0.30, metalness: 0.4, emissive: 0xeab547, emissiveIntensity: 0.85 });
    const cyanGlowMat = new THREE.MeshStandardMaterial({ color: 0x69b695, roughness: 0.30, metalness: 0.3, emissive: 0x69b695, emissiveIntensity: 0.75 });

    for (const item of this.manager.items) {
      const g = new THREE.Group();
      g.position.set(item.position.x, item.position.y, item.position.z);

      // Subtle grounded tactical beacon ring
      const ringMat = item.type === 'medkit' ? medRedMat : item.type === 'heavy_weapon' ? amberGlowMat : cyanGlowMat;
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.49, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.025;
      g.add(ring);

      const prop = new THREE.Group();
      if (item.type === 'ammo') {
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.28, 0.32), ammoBoxMat);
        crate.position.y = 0.16;
        prop.add(crate);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.045, 0.33), brassMat);
        stripe.position.y = 0.24;
        prop.add(stripe);
        const latch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.34), brassMat);
        latch.position.y = 0.16;
        prop.add(latch);
      } else if (item.type === 'medkit') {
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.32), medWhiteMat);
        box.position.y = 0.14;
        prop.add(box);
        const crossA = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, 0.05), medRedMat);
        crossA.position.y = 0.255;
        const crossB = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.02, 0.16), medRedMat);
        crossB.position.y = 0.255;
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), medRedMat);
        handle.position.set(0, 0.14, 0.175);
        prop.add(crossA, crossB, handle);
      } else if (item.type === 'grenade') {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.26), heavyDarkMat);
        tray.position.y = 0.08;
        prop.add(tray);
        for (const sx of [-0.10, 0.10]) {
          const body = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), fragOliveMat);
          body.position.set(sx, 0.20, 0);
          const fuze = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.055, 8), brassMat);
          fuze.position.set(sx, 0.275, 0);
          prop.add(body, fuze);
        }
      } else if (item.type === 'heavy_weapon') {
        // Armored heavy weapon case + glowing amber bezel + M-249 SAW silhouette resting atop!
        const wCase = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.24, 0.44), heavyDarkMat);
        wCase.position.y = 0.14;
        prop.add(wCase);
        const strip = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.03, 0.45), amberGlowMat);
        strip.position.y = 0.25;
        prop.add(strip);
        const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.11), heavyDarkMat);
        receiver.position.set(-0.04, 0.34, 0);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.42, 10), heavyDarkMat);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(0.38, 0.35, 0);
        const drum = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.14), ammoBoxMat);
        drum.position.set(-0.02, 0.27, 0.07);
        const belt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.09), brassMat);
        belt.position.set(-0.02, 0.34, 0.06);
        prop.add(receiver, barrel, drum, belt);
      }

      g.add(prop);
      this.root.add(g);
      this.entries.push({ id: item.id, group: g, prop, ring });
    }
  }

  sync(timeSeconds = 0, frozen = false) {
    for (let i = 0; i < this.manager.items.length; i += 1) {
      const item = this.manager.items[i];
      const entry = this.entries[i];
      if (!entry) continue;
      entry.group.visible = !item.consumed;
      if (!item.consumed && !frozen) {
        const bob = Math.sin(timeSeconds * 2.4 + i * 1.1) * 0.035;
        entry.prop.position.y = Math.max(0, bob + 0.035);
        entry.prop.rotation.y = timeSeconds * 0.55 + i * 0.7;
        const pulse = 0.94 + Math.sin(timeSeconds * 3.2 + i) * 0.06;
        entry.ring.scale.setScalar(pulse);
      }
    }
  }
}
