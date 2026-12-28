import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';

import {
  BUNDLE_MAX_BYTES,
  QUALITY_PROFILES,
  getQualityProfile,
  PlanarReflectionScheduler,
  ShadowRefreshScheduler,
  AdaptiveResController,
  freezeStaticSceneMatrices,
} from '../src/render/perfOptimizer.js';

test('QUALITY_PROFILES scale monotonically across perf < low < medium < high and stay well under 100MB budget', () => {
  const perf = getQualityProfile('perf');
  const low = getQualityProfile('low');
  const med = getQualityProfile('medium');
  const high = getQualityProfile('high');

  assert.equal(Object.keys(QUALITY_PROFILES).length, 4);
  assert.ok(perf.dprCap <= low.dprCap && low.dprCap <= med.dprCap && med.dprCap <= high.dprCap);
  assert.equal(perf.shadows, false);
  assert.equal(low.bloomScale, 0.25);
  assert.equal(med.reflectionEvery, 2);
  assert.equal(high.reflectionEvery, 1);

  const distUrl = new URL('../dist/gun.html', import.meta.url);
  if (fs.existsSync(distUrl)) {
    const bytes = fs.statSync(distUrl).size;
    assert.ok(bytes > 0 && bytes < BUNDLE_MAX_BYTES, `Bundle must stay strictly under 100 MB, got ${bytes} bytes`);
  }
});

test('PlanarReflectionScheduler skips indoor frames, throttles steady outdoor frames by 50%, & reacts to rapid motion', () => {
  const sched = new PlanarReflectionScheduler();

  // Indoors always skips expensive reflection pass
  assert.equal(sched.shouldRender({ enabled: true, interval: 1, isIndoors: true, planeY: 0 }), false);

  // First outdoor frame renders, then every 2nd frame renders on steady camera (50% GPU savings!)
  const cam = { x: 0, y: 1.6, z: 40 };
  const fwd = { x: 0, z: -1 };
  assert.equal(sched.shouldRender({ enabled: true, interval: 2, isIndoors: false, planeY: 0, camPos: cam, camForward: fwd }), true);
  assert.equal(sched.shouldRender({ enabled: true, interval: 2, isIndoors: false, planeY: 0, camPos: cam, camForward: fwd }), false);
  assert.equal(sched.shouldRender({ enabled: true, interval: 2, isIndoors: false, planeY: 0, camPos: cam, camForward: fwd }), true);

  // Rapid camera jump or deck height change immediately triggers fresh reflection
  assert.equal(
    sched.shouldRender({ enabled: true, interval: 4, isIndoors: false, planeY: 4.0, camPos: { x: 0, y: 5.6, z: 20 }, camForward: fwd }),
    true
  );
  assert.ok(sched.skippedFrames >= 2);
});

test('ShadowRefreshScheduler throttles directional shadows by 66% on medium while honoring dirty marks', () => {
  const sched = new ShadowRefreshScheduler();
  assert.equal(sched.shouldUpdate(true, 3), true); // initial dirty render
  assert.equal(sched.shouldUpdate(true, 3), false);
  assert.equal(sched.shouldUpdate(true, 3), true); // 3rd frame
  assert.equal(sched.shouldUpdate(true, 3), false);

  sched.markDirty();
  assert.equal(sched.shouldUpdate(true, 3), true); // immediate refresh after scene change
  assert.equal(sched.shouldUpdate(false, 3), false);
});

test('AdaptiveResController smoothly lowers resolution under heavy frame times and recovers cleanly with headroom', () => {
  const ctrl = new AdaptiveResController({ minScale: 0.6, maxScale: 1.0 });
  // Simulate slow 28ms frames (~35 FPS) for 1.6s -> scale drops cleanly
  for (let i = 0; i < 60; i += 1) ctrl.update(0.028, true);
  assert.ok(ctrl.scale < 0.96, `Expected resolution scale to step down under 28ms load, got ${ctrl.scale}`);
  const lowered = ctrl.scale;

  // Simulate fast 11ms frames (~90 FPS) -> scale climbs back smoothly toward 1.0
  for (let i = 0; i < 180; i += 1) ctrl.update(0.011, true);
  assert.ok(ctrl.scale > lowered, `Expected resolution scale to recover from ${lowered}, got ${ctrl.scale}`);
});

test('freezeStaticSceneMatrices freezes static meshes while preserving dynamic objects and their ancestors', () => {
  const root = new THREE.Group();
  const staticMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  const dynParent = new THREE.Group();
  const dynMesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  dynParent.add(dynMesh);
  root.add(staticMesh, dynParent);

  const frozen = freezeStaticSceneMatrices(root, [dynMesh]);
  assert.equal(frozen, 1);
  assert.equal(staticMesh.matrixAutoUpdate, false);
  assert.equal(dynMesh.matrixAutoUpdate, true);
  assert.equal(dynParent.matrixAutoUpdate, true);
});
