// 3D Visuals for Tactical Gadgets: Grenades, Volumetric Smoke Clouds, Flash/EMP Rings,
// Deployed Laser Tripwire Mines, and Instanced Supply Crates (low DC overhead!).

import * as THREE from 'three';

export function createGadgetVisuals(initialSupplies = []) {
  const group = new THREE.Group();
  group.name = 'tactical_gadgets_fx';
  group.userData.skipReflection = true;

  // 1. Pooled flying grenade meshes (max 8)
  const projPool = [];
  const projGeo = new THREE.CylinderGeometry(0.055, 0.055, 0.16, 8);
  for (let i = 0; i < 8; i += 1) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x3b4d3b, emissive: 0xeab547, emissiveIntensity: 0.6, roughness: 0.45, metalness: 0.5 });
    const mesh = new THREE.Mesh(projGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    projPool.push(mesh);
  }

  // 2. Pooled volumetric multi-lobe smoke cloud groups (max 4)
  const smokePool = [];
  const puffGeo = new THREE.IcosahedronGeometry(1.0, 1);
  for (let i = 0; i < 4; i += 1) {
    const sg = new THREE.Group();
    sg.visible = false;
    const mat = new THREE.MeshStandardMaterial({
      color: 0xaab8c4,
      emissive: 0x384654,
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.72,
      roughness: 0.95,
      depthWrite: false,
    });
    const offsets = [
      [0, 1.3, 0, 1.0],
      [-0.55, 1.1, 0.45, 0.78],
      [0.58, 1.2, -0.42, 0.80],
      [0.35, 1.8, 0.48, 0.68],
      [-0.45, 1.7, -0.46, 0.70],
    ];
    for (const [ox, oy, oz, sc] of offsets) {
      const m = new THREE.Mesh(puffGeo, mat);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(sc);
      sg.add(m);
    }
    sg.userData.mat = mat;
    group.add(sg);
    smokePool.push(sg);
  }

  // 3. Pooled deployed Laser Tripwire Claymore Mines (max 3)
  const minePool = [];
  const mineBodyGeo = new THREE.BoxGeometry(0.28, 0.16, 0.10);
  const mineBodyMat = new THREE.MeshStandardMaterial({ color: 0x2f3b32, roughness: 0.6, metalness: 0.45 });
  const laserGeo = new THREE.CylinderGeometry(0.008, 0.008, 2.5, 6);
  laserGeo.rotateX(Math.PI / 2);
  laserGeo.translate(0, 0, -1.25);
  const laserMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 3; i += 1) {
    const mg = new THREE.Group();
    mg.visible = false;
    const body = new THREE.Mesh(mineBodyGeo, mineBodyMat);
    body.position.y = 0.11;
    const beam = new THREE.Mesh(laserGeo, laserMat);
    beam.position.y = 0.16;
    mg.add(body, beam);
    mg.userData.beam = beam;
    group.add(mg);
    minePool.push(mg);
  }

  // 4. Pooled expanding blast / flash / EMP pulse spheres (max 6)
  const burstPool = [];
  const burstGeo = new THREE.SphereGeometry(1.0, 14, 10);
  for (let i = 0; i < 6; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffaa33,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(burstGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    burstPool.push(mesh);
  }

  // 5. Instanced 3D Tactical Gadget Supply Crates (only 2 Draw Calls total!)
  const count = Math.max(1, initialSupplies.length);
  const supBodyMat = new THREE.MeshStandardMaterial({ color: 0x2b3642, roughness: 0.52, metalness: 0.58 });
  const supGlowMat = new THREE.MeshStandardMaterial({ color: 0xffd266, emissive: 0xeab547, emissiveIntensity: 1.45, roughness: 0.35 });
  const supBodies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.58, 0.26, 0.42), supBodyMat, count);
  const supStrips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.035, 0.12), supGlowMat, count);
  supBodies.count = initialSupplies.length;
  supStrips.count = initialSupplies.length;
  supBodies.frustumCulled = false;
  supStrips.frustumCulled = false;
  group.add(supBodies, supStrips);

  const dummy = new THREE.Object3D();
  const kindColors = {
    frag: { col: 0x3b4f3a, em: 0xff8833 },
    smoke: { col: 0x7a8a96, em: 0xb8ccd8 },
    flash: { col: 0xd0d8e0, em: 0xffffff },
    emp: { col: 0x1c4a66, em: 0x45d8ff },
  };

  function sync(gadgetSys, timeSeconds = 0) {
    if (!gadgetSys) return;

    // Projectiles
    for (let i = 0; i < projPool.length; i += 1) {
      const m = projPool[i];
      const p = gadgetSys.projectiles[i];
      if (!p) {
        m.visible = false;
        continue;
      }
      m.visible = true;
      m.position.set(p.x, p.y, p.z);
      m.rotation.set(timeSeconds * 8 + i, timeSeconds * 6, 0);
      const c = kindColors[p.kind] || kindColors.frag;
      m.material.color.setHex(c.col);
      m.material.emissive.setHex(c.em);
    }

    // Smoke clouds
    for (let i = 0; i < smokePool.length; i += 1) {
      const sg = smokePool[i];
      const sc = gadgetSys.smokeClouds[i];
      if (!sc) {
        sg.visible = false;
        continue;
      }
      sg.visible = true;
      sg.position.set(sc.x, sc.y, sc.z);
      sg.scale.setScalar(sc.currentRadius * 0.56);
      sg.rotation.y = timeSeconds * 0.14 + i;
      sg.userData.mat.opacity = sc.opacity;
    }

    // Tripwire mines
    for (let i = 0; i < minePool.length; i += 1) {
      const mg = minePool[i];
      const mine = gadgetSys.tripMines[i];
      if (!mine) {
        mg.visible = false;
        continue;
      }
      mg.visible = true;
      mg.position.set(mine.x, mine.y, mine.z);
      mg.rotation.y = mine.yaw;
      mg.userData.beam.visible = mine.armed;
    }

    // Expanding burst rings
    for (let i = 0; i < burstPool.length; i += 1) {
      const bm = burstPool[i];
      const b = gadgetSys.burstEffects[i];
      if (!b) {
        bm.visible = false;
        continue;
      }
      bm.visible = true;
      const frac = 1 - Math.max(0, b.life / Math.max(0.01, b.maxLife));
      bm.position.set(b.x, b.y, b.z);
      bm.scale.setScalar(0.4 + frac * b.maxRadius * 0.85);
      bm.material.color.setHex(b.kind === 'emp' ? 0x45d8ff : b.kind === 'flash' ? 0xffffff : 0xff9233);
      bm.material.opacity = (1 - frac) * 0.72;
    }

    // Instanced supply crates
    const bob = Math.sin(timeSeconds * 2.6) * 0.03;
    for (let i = 0; i < gadgetSys.supplies.length; i += 1) {
      const s = gadgetSys.supplies[i];
      if (s.collected) {
        dummy.scale.set(0, 0, 0);
        dummy.position.set(0, -50, 0);
      } else {
        dummy.scale.set(1, 1, 1);
        dummy.position.set(s.x, s.y + 0.15 + bob, s.z);
        dummy.rotation.set(0, timeSeconds * 0.4 + i, 0);
      }
      dummy.updateMatrix();
      supBodies.setMatrixAt(i, dummy.matrix);
      if (!s.collected) {
        dummy.position.y += 0.14;
        dummy.updateMatrix();
      }
      supStrips.setMatrixAt(i, dummy.matrix);
    }
    supBodies.instanceMatrix.needsUpdate = true;
    supStrips.instanceMatrix.needsUpdate = true;
  }

  return { group, sync };
}
