// Procedural 3D Remote Player View for Red vs Blue Team PvP (zero external assets).

import * as THREE from 'three';
import { TEAM } from './multiplayerManager.js';

function createNameplateTexture(name, team) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const isRed = team === TEAM.RED;
  ctx.fillStyle = 'rgba(16, 21, 27, 0.84)';
  ctx.fillRect(6, 10, 244, 44);
  ctx.strokeStyle = isRed ? '#D94B45' : '#3B82F6';
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 10, 244, 44);
  ctx.fillStyle = isRed ? '#FF8A85' : '#93C5FD';
  ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${isRed ? '[RED]' : '[BLU]'} ${String(name || 'OP').slice(0, 12)}`, 128, 32);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export class RemotePlayerView {
  constructor(peer) {
    this.peer = peer;
    this.root = new THREE.Group();
    this.root.name = `mp_peer_${peer.id}`;
    this._walkPhase = 0;
    this._prevPos = { ...peer.position };
    this._buildMesh(peer);
  }

  _buildMesh(peer) {
    const isRed = peer.team === TEAM.RED;
    const accentHex = isRed ? 0xd94b45 : 0x3b82f6;
    const suitHex = isRed ? 0x342327 : 0x1e2c3e;

    const suitMat = new THREE.MeshStandardMaterial({ color: suitHex, roughness: 0.72, metalness: 0.14 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x1a222b, roughness: 0.58, metalness: 0.32 });
    const accentMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      roughness: 0.35,
      metalness: 0.25,
      emissive: accentHex,
      emissiveIntensity: 0.85,
    });
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x1e252e, roughness: 0.36, metalness: 0.82 });

    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    // Legs
    this.leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.18), suitMat);
    this.leftLeg.position.set(-0.11, 0.40, 0);
    this.rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.18), suitMat);
    this.rightLeg.position.set(0.11, 0.40, 0);
    this.bodyPivot.add(this.leftLeg, this.rightLeg);

    // Armored torso + faction chest/back identification chevron
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.62, 0.26), armorMat);
    torso.position.set(0, 1.10, 0);
    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.10, 0.28), accentMat);
    chestBand.position.set(0, 1.24, 0);
    this.bodyPivot.add(torso, chestBand);

    // Shoulders & faction armbands
    for (const sx of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.15), suitMat);
      arm.position.set(sx * 0.30, 1.12, -0.06);
      arm.rotation.x = 0.55;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.09, 0.165), accentMat);
      band.position.set(sx * 0.30, 1.22, -0.02);
      this.bodyPivot.add(arm, band);
    }

    // Tactical helmet & luminous faction visor (facing -Z to match player yaw convention!)
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.28), armorMat);
    head.position.set(0, 1.58, 0);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.04), accentMat);
    visor.position.set(0, 1.59, -0.14);
    this.bodyPivot.add(head, visor);

    // Rifle & muzzle flash
    const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.11, 0.72), gunMat);
    rifle.position.set(0.16, 1.14, -0.34);
    this.muzzleFlash = new THREE.Mesh(
      new THREE.SphereGeometry(0.10, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffc864 })
    );
    this.muzzleFlash.position.set(0.16, 1.15, -0.74);
    this.muzzleFlash.visible = false;
    this.bodyPivot.add(rifle, this.muzzleFlash);

    // Overhead faction nameplate sprite
    const tex = createNameplateTexture(peer.name, peer.team);
    if (tex) {
      const spMat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
      this.nameplate = new THREE.Sprite(spMat);
      this.nameplate.scale.set(1.25, 0.32, 1);
      this.nameplate.position.set(0, 2.08, 0);
      this.root.add(this.nameplate);
    }
  }

  sync(dt = 0.016) {
    const p = this.peer;
    this.root.position.set(p.position.x, p.position.y, p.position.z);
    this.root.rotation.y = p.yaw;

    const moved = Math.hypot(p.position.x - this._prevPos.x, p.position.z - this._prevPos.z);
    this._prevPos.x = p.position.x;
    this._prevPos.z = p.position.z;

    if (!p.alive) {
      this.bodyPivot.rotation.x = -Math.PI / 2;
      this.bodyPivot.position.y = 0.18;
      this.muzzleFlash.visible = false;
      if (this.nameplate) this.nameplate.visible = false;
      return;
    }

    if (this.nameplate) this.nameplate.visible = true;
    this.bodyPivot.rotation.x = 0;
    this.bodyPivot.position.y = p.crouched ? -0.36 : 0;
    this.bodyPivot.scale.y = p.crouched ? 0.78 : 1.0;

    if (moved > 0.005) {
      this._walkPhase += Math.min(0.45, moved * 3.8 + dt * 4);
      const swing = Math.sin(this._walkPhase) * 0.45;
      this.leftLeg.rotation.x = swing;
      this.rightLeg.rotation.x = -swing;
    } else {
      this.leftLeg.rotation.x *= 0.82;
      this.rightLeg.rotation.x *= 0.82;
    }
    this.muzzleFlash.visible = (p.muzzleTimer || 0) > 0;
  }

  dispose() {
    this.root.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }
}
