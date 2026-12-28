// Low-Draw-Call InstancedMesh 3D Renderer for Interactive Rigid-Body Physics Props
// Renders all 14 dynamic drums, crates, jerry cans, and traffic cones in 4 Draw Calls total!

import * as THREE from 'three';

export function createRigidBodyPropsView(bodies = []) {
  const group = new THREE.Group();
  group.name = 'rigid_body_props';

  const byKind = {
    cone: bodies.filter((b) => b.kind === 'cone'),
    crate: bodies.filter((b) => b.kind === 'crate'),
    jerrycan: bodies.filter((b) => b.kind === 'jerrycan'),
    drum: bodies.filter((b) => b.kind === 'drum'),
  };

  const meshes = {};

  const coneMat = new THREE.MeshStandardMaterial({ color: 0xe86c22, emissive: 0x3b1806, emissiveIntensity: 0.25, roughness: 0.52, metalness: 0.08 });
  meshes.cone = new THREE.InstancedMesh(new THREE.ConeGeometry(0.22, 0.72, 10), coneMat, Math.max(1, byKind.cone.length));
  meshes.cone.count = byKind.cone.length;

  const crateMat = new THREE.MeshStandardMaterial({ color: 0x5c4a38, roughness: 0.78, metalness: 0.14 });
  meshes.crate = new THREE.InstancedMesh(new THREE.BoxGeometry(0.76, 0.56, 0.60), crateMat, Math.max(1, byKind.crate.length));
  meshes.crate.count = byKind.crate.length;

  const canMat = new THREE.MeshStandardMaterial({ color: 0x8f2c26, roughness: 0.46, metalness: 0.55 });
  meshes.jerrycan = new THREE.InstancedMesh(new THREE.BoxGeometry(0.36, 0.52, 0.24), canMat, Math.max(1, byKind.jerrycan.length));
  meshes.jerrycan.count = byKind.jerrycan.length;

  const drumMat = new THREE.MeshStandardMaterial({ color: 0x2c4a62, roughness: 0.44, metalness: 0.68 });
  meshes.drum = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.30, 0.30, 0.92, 14), drumMat, Math.max(1, byKind.drum.length));
  meshes.drum.count = byKind.drum.length;

  for (const m of Object.values(meshes)) {
    m.castShadow = true;
    m.receiveShadow = true;
    m.frustumCulled = false;
    m.userData.skipReflection = true;
    group.add(m);
  }

  const dummy = new THREE.Object3D();

  function sync(currentBodies) {
    const idx = { cone: 0, crate: 0, jerrycan: 0, drum: 0 };
    for (let i = 0; i < currentBodies.length; i += 1) {
      const b = currentBodies[i];
      const mesh = meshes[b.kind];
      if (!mesh) continue;
      const k = idx[b.kind];
      dummy.position.set(b.position.x, b.position.y, b.position.z);
      dummy.rotation.set(b.rotation.x, b.rotation.y, b.rotation.z, 'YXZ');
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(k, dummy.matrix);
      idx[b.kind] = k + 1;
    }
    for (const m of Object.values(meshes)) {
      m.instanceMatrix.needsUpdate = true;
    }
  }

  sync(bodies);
  return { group, sync };
}
