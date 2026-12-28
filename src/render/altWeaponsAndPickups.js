// Procedural 3D First-Person Viewmodels for K-9 SMG, M-870 Shotgun, SR-76 DMR
// + Low-DC InstancedMesh 3D Medkit & Ballistic Armor Supply Crates.

import * as THREE from 'three';

function createGlovedHandsForWeapon(leftPos, rightPos) {
  const grp = new THREE.Group();
  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.85, metalness: 0.05 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1b2128, roughness: 0.72, metalness: 0.12 });
  const knuckleMat = new THREE.MeshStandardMaterial({ color: 0x303944, roughness: 0.48, metalness: 0.35 });

  // Right grip hand + forearm
  const rHand = new THREE.Group();
  rHand.position.set(rightPos[0], rightPos[1], rightPos[2]);
  const rPalm = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.072, 0.078), gloveMat);
  const rKnuck = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.02, 0.052), knuckleMat);
  rKnuck.position.set(0, 0.025, -0.01);
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.32, 10), sleeveMat);
  rArm.rotation.x = Math.PI * 0.44;
  rArm.rotation.z = -0.18;
  rArm.position.set(0.04, -0.07, 0.16);
  rHand.add(rPalm, rKnuck, rArm);

  // Left support hand + forearm
  const lHand = new THREE.Group();
  lHand.position.set(leftPos[0], leftPos[1], leftPos[2]);
  const lPalm = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.058, 0.088), gloveMat);
  const lKnuck = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.02, 0.055), knuckleMat);
  lKnuck.position.set(-0.008, -0.018, -0.008);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.34, 10), sleeveMat);
  lArm.rotation.set(Math.PI * 0.46, 0.32, 0.26);
  lArm.position.set(-0.14, -0.11, 0.14);
  lHand.add(lPalm, lKnuck, lArm);

  grp.add(rHand, lHand);
  return grp;
}

export function createAltWeaponViewmodels() {
  const root = new THREE.Group();
  root.visible = false;

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x222b36, roughness: 0.36, metalness: 0.80 });
  const slateMetal = new THREE.MeshStandardMaterial({ color: 0x3c4a5a, roughness: 0.42, metalness: 0.72 });
  const polymer = new THREE.MeshStandardMaterial({ color: 0x1a2028, roughness: 0.72, metalness: 0.18 });
  const accentAmber = new THREE.MeshStandardMaterial({ color: 0xeab547, emissive: 0x8f6614, emissiveIntensity: 0.55, roughness: 0.4 });
  const shellRed = new THREE.MeshStandardMaterial({ color: 0xb8352f, roughness: 0.52, metalness: 0.18 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc59a46, roughness: 0.32, metalness: 0.85 });
  const scopeGlass = new THREE.MeshStandardMaterial({ color: 0x3ea6d8, emissive: 0x165272, emissiveIntensity: 0.65, roughness: 0.15, metalness: 0.2 });

  // =========================================================================
  // 1. K-9 TACTICAL SMG (Compact receiver, long straight stick mag, integral suppressor, micro red-dot)
  // =========================================================================
  const smg = new THREE.Group();
  smg.visible = false;
  const smgRec = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.072, 0.30), darkMetal);
  smgRec.position.set(0, 0.012, -0.10);
  const smgRail = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.28), slateMetal);
  smgRail.position.set(0, 0.052, -0.11);
  const smgSupp = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.22, 12), darkMetal);
  smgSupp.rotation.x = Math.PI / 2;
  smgSupp.position.set(0, 0.018, -0.35);
  const smgMag = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.18, 0.034), polymer);
  smgMag.position.set(0, -0.095, -0.17);
  smgMag.rotation.x = 0.10;
  const smgGrip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.10, 0.044), polymer);
  smgGrip.position.set(0, -0.06, -0.01);
  smgGrip.rotation.x = -0.24;
  const smgSightBody = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.032, 0.048), darkMetal);
  smgSightBody.position.set(0, 0.074, -0.08);
  const smgDot = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.004), accentAmber);
  smgDot.position.set(0, 0.076, -0.08);
  const smgStripe = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.009, 0.055), accentAmber);
  smgStripe.position.set(0, 0.022, -0.19);
  smg.add(smgRec, smgRail, smgSupp, smgMag, smgGrip, smgSightBody, smgDot, smgStripe);
  smg.add(createGlovedHandsForWeapon([-0.018, -0.028, -0.22], [0.006, -0.055, 0.01]));
  root.add(smg);

  // =========================================================================
  // 2. M-870 TACTICAL SHOTGUN (Heavy barrel + under-tube, ribbed pump forend, side shell saddle!)
  // =========================================================================
  const shotgun = new THREE.Group();
  shotgun.visible = false;
  const sgRec = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.074, 0.26), darkMetal);
  sgRec.position.set(0, 0.005, -0.06);
  const sgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.56, 12), slateMetal);
  sgBarrel.rotation.x = Math.PI / 2;
  sgBarrel.position.set(0, 0.026, -0.44);
  const sgTube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.48, 10), darkMetal);
  sgTube.rotation.x = Math.PI / 2;
  sgTube.position.set(0, -0.006, -0.40);
  const sgPump = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.052, 0.21), polymer);
  sgPump.position.set(0, -0.012, -0.34);
  const sgStock = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.065, 0.22), polymer);
  sgStock.position.set(0, -0.032, 0.14);
  sgStock.rotation.x = -0.14;
  const sgSight = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.016), accentAmber);
  sgSight.position.set(0, 0.047, -0.68);
  // 4 Side-saddle 12-gauge red shotgun shells mounted on left receiver!
  for (let i = 0; i < 4; i += 1) {
    const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.055, 8), shellRed);
    sh.position.set(-0.034, 0.01, -0.02 - i * 0.028);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0095, 0.0095, 0.014, 8), brass);
    cap.position.set(-0.034, -0.02, -0.02 - i * 0.028);
    shotgun.add(sh, cap);
  }
  shotgun.add(sgRec, sgBarrel, sgTube, sgPump, sgStock, sgSight);
  shotgun.add(createGlovedHandsForWeapon([-0.012, -0.032, -0.34], [0.005, -0.05, 0.03]));
  root.add(shotgun);

  // =========================================================================
  // 3. SR-76 MARKSMAN DMR (Long precision barrel, muzzle brake, magnified scope, straight box mag)
  // =========================================================================
  const dmr = new THREE.Group();
  dmr.visible = false;
  const dmrRec = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.076, 0.34), slateMetal);
  dmrRec.position.set(0, 0.008, -0.08);
  const dmrHandguard = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.056, 0.34), darkMetal);
  dmrHandguard.position.set(0, 0.014, -0.40);
  const dmrBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.30, 10), darkMetal);
  dmrBarrel.rotation.x = Math.PI / 2;
  dmrBarrel.position.set(0, 0.018, -0.68);
  const dmrBrake = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.026, 0.068), slateMetal);
  dmrBrake.position.set(0, 0.018, -0.84);
  const dmrMag = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.115, 0.068), polymer);
  dmrMag.position.set(0, -0.065, -0.15);
  const dmrGrip = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.10, 0.046), polymer);
  dmrGrip.position.set(0, -0.06, 0.01);
  dmrGrip.rotation.x = -0.25;
  // Precision Variable Scope Tube + Bell + Rings + Lens
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 14), darkMetal);
  scopeTube.rotation.x = Math.PI / 2;
  scopeTube.position.set(0, 0.082, -0.14);
  const scopeFront = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.018, 0.08, 14), darkMetal);
  scopeFront.rotation.x = Math.PI / 2;
  scopeFront.position.set(0, 0.082, -0.29);
  const scopeRear = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.05, 14), slateMetal);
  scopeRear.rotation.x = Math.PI / 2;
  scopeRear.position.set(0, 0.082, -0.01);
  const scopeLens = new THREE.Mesh(new THREE.CircleGeometry(0.019, 14), scopeGlass);
  scopeLens.position.set(0, 0.082, 0.016);
  const scopeRing1 = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.034, 0.018), slateMetal);
  scopeRing1.position.set(0, 0.06, -0.08);
  const scopeRing2 = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.034, 0.018), slateMetal);
  scopeRing2.position.set(0, 0.06, -0.21);
  dmr.add(dmrRec, dmrHandguard, dmrBarrel, dmrBrake, dmrMag, dmrGrip, scopeTube, scopeFront, scopeRear, scopeLens, scopeRing1, scopeRing2);
  dmr.add(createGlovedHandsForWeapon([-0.015, -0.024, -0.35], [0.005, -0.052, 0.02]));
  root.add(dmr);

  return {
    root,
    byId: { smg, shotgun, dmr },
    shotgunPump: sgPump,
  };
}

// Instanced 3D Battlefield Supply Crates (Green Medkit Field Cases & Blue Ballistic Armor Crates)
// Uses only 4 Draw Calls total for all 6 crates (zero R50 budget impact!).
export function createSupplyPickupVisuals(items = []) {
  const group = new THREE.Group();
  group.name = 'supply_pickups';

  const medItems = items.filter((i) => i.kind === 'medkit');
  const armItems = items.filter((i) => i.kind === 'armor');

  const dummy = new THREE.Object3D();

  const medBodyMat = new THREE.MeshStandardMaterial({ color: 0x1d4f3c, roughness: 0.48, metalness: 0.25 });
  const medGlowMat = new THREE.MeshStandardMaterial({ color: 0x8ef5c8, emissive: 0x3ec48f, emissiveIntensity: 1.4, roughness: 0.3 });
  const medBodies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.56, 0.26, 0.42), medBodyMat, Math.max(1, medItems.length));
  const medCrosses = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 0.03, 0.08), medGlowMat, Math.max(1, medItems.length));
  medBodies.count = medItems.length;
  medCrosses.count = medItems.length;

  const armBodyMat = new THREE.MeshStandardMaterial({ color: 0x1e3852, roughness: 0.42, metalness: 0.55 });
  const armGlowMat = new THREE.MeshStandardMaterial({ color: 0x7fd0ff, emissive: 0x3898d8, emissiveIntensity: 1.4, roughness: 0.3 });
  const armBodies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.60, 0.28, 0.46), armBodyMat, Math.max(1, armItems.length));
  const armStrips = new THREE.InstancedMesh(new THREE.BoxGeometry(0.32, 0.03, 0.14), armGlowMat, Math.max(1, armItems.length));
  armBodies.count = armItems.length;
  armStrips.count = armItems.length;

  for (const m of [medBodies, medCrosses, armBodies, armStrips]) {
    m.userData.skipReflection = true;
    m.frustumCulled = false;
    group.add(m);
  }

  function sync(currentItems, timeSeconds = 0) {
    const bob = Math.sin(timeSeconds * 2.8) * 0.035;
    let mi = 0;
    let ai = 0;
    for (const item of currentItems) {
      if (item.kind === 'medkit') {
        if (item.collected) {
          dummy.scale.set(0, 0, 0);
          dummy.position.set(0, -50, 0);
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.position.set(item.x, item.y + 0.15 + bob, item.z);
          dummy.rotation.set(0, timeSeconds * 0.45 + mi, 0);
        }
        dummy.updateMatrix();
        medBodies.setMatrixAt(mi, dummy.matrix);
        if (!item.collected) {
          dummy.position.y += 0.14;
          dummy.updateMatrix();
        }
        medCrosses.setMatrixAt(mi, dummy.matrix);
        mi += 1;
      } else {
        if (item.collected) {
          dummy.scale.set(0, 0, 0);
          dummy.position.set(0, -50, 0);
        } else {
          dummy.scale.set(1, 1, 1);
          dummy.position.set(item.x, item.y + 0.16 + bob, item.z);
          dummy.rotation.set(0, -timeSeconds * 0.4 + ai, 0);
        }
        dummy.updateMatrix();
        armBodies.setMatrixAt(ai, dummy.matrix);
        if (!item.collected) {
          dummy.position.y += 0.15;
          dummy.updateMatrix();
        }
        armStrips.setMatrixAt(ai, dummy.matrix);
        ai += 1;
      }
    }
    medBodies.instanceMatrix.needsUpdate = true;
    medCrosses.instanceMatrix.needsUpdate = true;
    armBodies.instanceMatrix.needsUpdate = true;
    armStrips.instanceMatrix.needsUpdate = true;
  }

  sync(items, 0);
  return { group, sync };
}
