import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { GAME_CONFIG } from '../src/config/gameConfig.js';
import { createLevelData, populateCollisionWorld } from '../src/level/levelData.js';
import {
  buildLevelScene,
  syncLevelVisuals,
  computeAntiZFightBoxBounds,
} from '../src/level/levelBuilder.js';
import {
  createElectricalTower,
  createSubstationBusbarPortal,
} from '../src/level/levelProps.js';
import {
  WARNING_TAPE_PLACEMENTS,
  isPositionIndoors,
} from '../src/level/livingWorld.js';
import {
  CollisionWorld,
  clampDecalToColliderFace,
} from '../src/physics/collision.js';
import { MissionSystem } from '../src/mission/missionSystem.js';
import {
  EnemyAgent,
  ENEMY_STATE,
  computeWallSafeDeathFall,
} from '../src/enemy/enemyLogic.js';
import { EnemyView } from '../src/enemy/enemyView.js';
import { computeClampedFlashlightPose } from '../src/render/renderer.js';

function withMockDom(fn) {
  const prevDoc = globalThis.document;
  const mockGrad = { addColorStop() {} };
  const makeMockCtx = () => ({
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    font: '',
    textAlign: '',
    textBaseline: '',
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetY: 0,
    fillRect() {},
    strokeRect() {},
    clearRect() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    ellipse() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    fill() {},
    stroke() {},
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    fillText() {},
    strokeText() {},
    setLineDash() {},
    clip() {},
    rect() {},
    drawImage() {},
    createLinearGradient: () => mockGrad,
    createRadialGradient: () => mockGrad,
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData() {},
    measureText: (s) => ({ width: String(s || '').length * 8 }),
  });
  globalThis.document = {
    createElement: () => ({ width: 256, height: 256, getContext: () => makeMockCtx(), style: {} }),
  };
  try {
    return fn();
  } finally {
    globalThis.document = prevDoc;
  }
}

function aabbOverlap(a, b, eps = 0.01) {
  const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  const oy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
  const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
  return ox > eps && oy > eps && oz > eps;
}

test('Anti-clipping 1: Open Control Room blast door swings on barrel hinges and clears roof, sign & walls', () => {
  withMockDom(() => {
    const levelData = createLevelData();
    const scene = new THREE.Scene();
    const handles = buildLevelScene(scene, levelData, null);
    const mission = new MissionSystem(GAME_CONFIG.mission);
    mission.breakers.A = true;
    mission.breakers.B = true;
    mission.doorOpen = true;
    syncLevelVisuals(handles, mission, 10.0, 0, { x: 0, y: 4, z: -6 }, 3.0);
    scene.updateMatrixWorld(true);

    assert.ok(handles.controlDoorHingePivot, 'Blast door must mount inside controlDoorHingePivot');
    assert.ok(handles.controlDoorHingePivot.rotation.y < -1.4, 'Open blast door must swing outward ~92 deg');

    const doorB = new THREE.Box3().setFromObject(handles.controlDoorMesh);
    const doorAabb = {
      minX: doorB.min.x,
      maxX: doorB.max.x,
      minY: doorB.min.y,
      maxY: doorB.max.y,
      minZ: doorB.min.z,
      maxZ: doorB.max.z,
    };

    const ctrlRoof = levelData.boxes.find((b) => b.id === 'ctrl_roof');
    const roofSign = levelData.signs.find((s) => s.id === 'sign_ctrl_roof');
    const roofSignAabb = {
      minX: roofSign.x - roofSign.width * 0.5,
      maxX: roofSign.x + roofSign.width * 0.5,
      minY: roofSign.y - roofSign.height * 0.5,
      maxY: roofSign.y + roofSign.height * 0.5,
      minZ: roofSign.z - 0.1,
      maxZ: roofSign.z + 0.1,
    };

    assert.ok(doorAabb.maxY <= ctrlRoof.minY - 1.5, `Open door maxY (${doorAabb.maxY.toFixed(2)}) must stay well below ctrl_roof (${ctrlRoof.minY})`);
    assert.equal(aabbOverlap(doorAabb, ctrlRoof, 0.01), false, 'Open blast door must not clip ctrl_roof');
    assert.equal(aabbOverlap(doorAabb, roofSignAabb, 0.01), false, 'Open blast door must not clip sign_ctrl_roof');
    for (const wallId of ['ctrl_wall_s_left', 'ctrl_wall_s_right', 'ctrl_wall_s_lintel', 'court_cover_c1']) {
      const box = levelData.boxes.find((b) => b.id === wallId);
      assert.equal(aabbOverlap(doorAabb, box, 0.02), false, `Open blast door must not clip ${wallId}`);
    }
  });
});

test('Anti-clipping 2: Zero coplanar face Z-fighting across structural level boxes', () => {
  const levelData = createLevelData();
  const boundsMap = computeAntiZFightBoxBounds(levelData.boxes);
  const vBoxes = Array.from(boundsMap.values());
  const coplanarPairs = [];
  for (let i = 0; i < vBoxes.length; i += 1) {
    for (let j = i + 1; j < vBoxes.length; j += 1) {
      const a = vBoxes[i];
      const b = vBoxes[j];
      const ox = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
      const oy = Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY);
      const oz = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
      if (ox <= 0.01 || oy <= 0.01 || oz <= 0.01) continue;
      for (const [k, area] of [
        ['minX', oy * oz],
        ['maxX', oy * oz],
        ['minY', ox * oz],
        ['maxY', ox * oz],
        ['minZ', ox * oy],
        ['maxZ', ox * oy],
      ]) {
        if (Math.abs(a[k] - b[k]) < 0.0025 && area > 0.08) {
          coplanarPairs.push(`${a.id}<->${b.id}:${k}`);
        }
      }
    }
  }
  assert.deepEqual(coplanarPairs, [], `Found coplanar Z-fighting faces: ${coplanarPairs.join(', ')}`);
});

test('Anti-clipping 3: Signs, warning tapes, floor guide lines & Phase-C busbar have zero solid overlaps', () => {
  const levelData = createLevelData();

  // 1. All signs clear all solid boxes
  for (const s of levelData.signs) {
    const hw = s.width * 0.5;
    const hh = s.height * 0.5;
    const cosR = Math.cos(s.rotY || 0);
    const sinR = Math.sin(s.rotY || 0);
    for (const fx of [-1, 0, 1]) {
      for (const fy of [-1, 0, 1]) {
        const px = s.x + cosR * hw * fx;
        const pz = s.z - sinR * hw * fx;
        const py = s.y + hh * fy;
        for (const b of levelData.boxes) {
          const inside =
            px > b.minX + 0.02 && px < b.maxX - 0.02 &&
            py > b.minY + 0.02 && py < b.maxY - 0.02 &&
            pz > b.minZ + 0.02 && pz < b.maxZ - 0.02;
          assert.equal(inside, false, `Sign ${s.id} clips inside ${b.id}`);
        }
      }
    }
  }

  // 2. All warning tapes clear all solid boxes
  for (const tp of WARNING_TAPE_PLACEMENTS) {
    const hw = tp.w * 0.5;
    const dx = Math.cos(tp.rotY) * hw;
    const dz = -Math.sin(tp.rotY) * hw;
    const y0 = tp.pos[1] - tp.h * 0.5;
    const y1 = tp.pos[1] + tp.h * 0.5;
    for (let k = 0; k <= 16; k += 1) {
      const f = k / 16;
      const px = tp.pos[0] - dx + dx * 2 * f;
      const pz = tp.pos[2] - dz + dz * 2 * f;
      for (const b of levelData.boxes) {
        if (b.tag === 'floor') continue;
        const inside = px >= b.minX && px <= b.maxX && pz >= b.minZ && pz <= b.maxZ && y1 >= b.minY && y0 <= b.maxY;
        assert.equal(inside, false, `Warning tape ${tp.id} clips ${b.id}`);
      }
    }
  }

  // 3. All floor guide lines clear all non-floor boxes
  for (let i = 0; i < levelData.guideLines.length; i += 1) {
    const g = levelData.guideLines[i];
    const gb = {
      minX: Math.min(g.x1, g.x2) - g.width * 0.5,
      maxX: Math.max(g.x1, g.x2) + g.width * 0.5,
      minY: g.y - 0.01,
      maxY: g.y + 0.02,
      minZ: Math.min(g.z1, g.z2) - g.width * 0.5,
      maxZ: Math.max(g.z1, g.z2) + g.width * 0.5,
    };
    for (const b of levelData.boxes) {
      if (b.tag === 'floor') continue;
      assert.equal(aabbOverlap(gb, b, 0.03), false, `GuideLine[${i}] clips ${b.id}`);
    }
  }

  // 4. Busbar pipe C clears Lattice Tower A struts & tower_a_base
  const dummyTex = { map: null, roughnessMap: null, bumpMap: null };
  const towerA = createElectricalTower(-46.5, 4.0, -4.5, 16.0, 0xffc633, dummyTex, dummyTex);
  const portal = createSubstationBusbarPortal();
  towerA.group.updateMatrixWorld(true);
  portal.updateMatrixWorld(true);
  const busCBox = new THREE.Box3().setFromObject(portal.getObjectByName('busbar_aluminum_pipe_C'));
  towerA.group.traverse((o) => {
    if (!o.isMesh) return;
    const sb = new THREE.Box3().setFromObject(o);
    assert.equal(sb.intersectsBox(busCBox), false, 'Phase-C busbar pipe must not pierce Tower A lattice struts');
  });
});

test('Anti-clipping 4: Weather indoor shelter coverage matches all roofed zones & excludes above-roof sky', () => {
  assert.equal(isPositionIndoors({ x: 0, y: 1.5, z: 45.05 }), true, 'Tunnel mouth at z=45.05 is under tunnel_roof');
  assert.equal(isPositionIndoors({ x: -22, y: 5.0, z: 7 }), true, 'West corridor wing under corridor_roof_w is indoors');
  assert.equal(isPositionIndoors({ x: 22, y: 1.5, z: 7 }), true, 'East corridor wing under corridor_roof_e is indoors');
  assert.equal(isPositionIndoors({ x: 0, y: 3.5, z: 7 }), false, 'Open central corridor bridge is outdoors');
  assert.equal(isPositionIndoors({ x: 0, y: 11.5, z: -47.5 }), true, 'Inside cable car cabin is indoors');
  assert.equal(isPositionIndoors({ x: 0, y: 14.5, z: -47.5 }), false, 'Above cable car roof is outdoors');
});

test('Anti-clipping 5: Camera near-plane anti-clipping blocks wall bob & low-ceiling pipe penetration', () => {
  const levelData = createLevelData();
  const cw = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(cw, levelData);

  // Under low_ceiling_pipe_duct (minY = 5.42)
  const baseEye = { x: -21.0, y: 5.05, z: 9.5 };
  const jumpedEye = { x: -21.0, y: 5.36, z: 9.5 };
  const safeLow = cw.resolveCameraPosition(baseEye, jumpedEye, 0.18);
  assert.ok(safeLow.y <= 5.42 - 0.175, `Camera Y (${safeLow.y.toFixed(3)}) must stay >= 0.18m below low_ceiling_pipe_duct (5.42)`);

  // Against Control Room south wall (maxZ = -9.7)
  const wallBase = { x: -5.0, y: 5.58, z: -9.32 };
  const pushedIntoWall = { x: -5.0, y: 5.58, z: -9.62 };
  const safeWall = cw.resolveCameraPosition(wallBase, pushedIntoWall, 0.18);
  assert.ok(safeWall.z >= -9.7 + 0.175, `Camera Z (${safeWall.z.toFixed(3)}) must keep >= 0.18m clearance from wall (-9.7)`);
});

test('Anti-clipping 6: Player & enemy flashlight cones clamp strictly against nearby walls', () => {
  // Player flashlight beam clamped at close wall (0.55m) & open space (18m)
  const closePose = computeClampedFlashlightPose(0.55, 8.4);
  const farPose = computeClampedFlashlightPose(18.0, 8.4);
  assert.ok(-closePose.spotZ <= 0.45, 'Close-wall spotlight origin must pull back before wall');
  assert.ok(-closePose.beamStartZ + closePose.beamScaleZ * 8.4 <= 0.55, 'Close-wall beam tip must never poke past wall');
  assert.equal(farPose.beamScaleZ, 1.0, 'Open-space beam uses full length');

  // Enemy weaponLightCone clamps against wall right in front of guard
  withMockDom(() => {
    const levelData = createLevelData();
    const cw = new CollisionWorld(GAME_CONFIG.world.bounds);
    populateCollisionWorld(cw, levelData);
    const agent = new EnemyAgent(levelData.enemies[0], GAME_CONFIG.enemy, 42);
    const view = new EnemyView(agent);
    const s = new THREE.Scene();
    s.add(view.root);
    agent.position = { x: -5.0, y: 4.0, z: -8.6 }; // 1.1m south of ctrl_wall_s_left (maxZ=-9.7)
    agent.yaw = Math.PI; // facing straight north (-Z) into wall!
    agent.state = ENEMY_STATE.COMBAT;
    agent.combatTargetDist = 10;
    view.sync(1.0, false, cw);
    assert.equal(view.weaponLightCone.visible, true);
    assert.ok(
      view.weaponLightCone.scale.z < 0.35,
      `Enemy flashlight cone facing wall 1.1m away must shorten cleanly (scale.z=${view.weaponLightCone.scale.z.toFixed(3)})`
    );
  });
});

test('Anti-clipping 7: Enemy alive boots & dead corpses never sink below floor or clip through walls', () => {
  withMockDom(() => {
    const levelData = createLevelData();
    const cw = new CollisionWorld(GAME_CONFIG.world.bounds);
    populateCollisionWorld(cw, levelData);
    const agent = new EnemyAgent(levelData.enemies[0], GAME_CONFIG.enemy, 42);
    const view = new EnemyView(agent);
    const s = new THREE.Scene();
    s.add(view.root);

    const opaqueMinY = () => {
      s.updateMatrixWorld(true);
      const b = new THREE.Box3();
      const t = new THREE.Box3();
      view.bodyPivot.traverse((o) => {
        if (!o.isMesh || !o.visible || o.material?.transparent || o.material?.isShaderMaterial) return;
        o.geometry.computeBoundingBox();
        t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        b.union(t);
      });
      return b.min.y;
    };

    // Alive patrol & combat brace must not sink below floor Y=4.0
    agent.position = { x: -5.5, y: 4.0, z: -5.5 };
    agent.yaw = 0;
    view.sync(1.0, false, cw);
    assert.ok(opaqueMinY() >= 3.99, `Alive patrol boots sank below floor: minY=${opaqueMinY().toFixed(3)}`);

    agent.state = ENEMY_STATE.COMBAT;
    agent.combatTargetDist = 14;
    view.sync(2.0, false, cw);
    assert.ok(opaqueMinY() >= 3.99, `Alive combat boots sank below floor: minY=${opaqueMinY().toFixed(3)}`);

    // All 4 death fall directions must stay above floor (tolerance 1.5cm)
    for (const dir of [
      { x: 0, y: 0, z: -1 },
      { x: 0, y: 0, z: 1 },
      { x: 1, y: 0, z: 0 },
      { x: -1, y: 0, z: 0 },
    ]) {
      agent.reset();
      agent.position = { x: -5.5, y: 4.0, z: -5.5 };
      agent.yaw = 0;
      agent.takeDamage(200, { x: -5.5 - dir.x * 5, y: 5.4, z: -5.5 - dir.z * 5 }, dir, 'torso', cw);
      agent.deathAnimProgress = 1.0;
      view.sync(3.0, false, cw);
      const minY = opaqueMinY();
      assert.ok(minY >= 3.985, `Dead corpse (${dir.x},${dir.z}) sank below floor: minY=${minY.toFixed(3)}`);
    }

    // Wall-aware collapse: guard standing 0.55m south of ctrl_wall_s_left (maxZ=-9.7) shot from south
    // must redirect fall away from the wall instead of clipping north into solid concrete!
    const wallFall = computeWallSafeDeathFall(
      { x: -5.5, y: 4.0, z: -9.15 },
      { x: 0, y: 0, z: -1 },
      0,
      'torso',
      cw
    );
    assert.equal(wallFall.wallAdjusted, true, 'Death fall next to wall must trigger wall-aware redirection');
    assert.ok(wallFall.fallClearance >= 1.5, `Redirected fall must have >= 1.5m clearance, got ${wallFall.fallClearance}`);
  });
});

test('Anti-clipping 8: Surface & floor decals clamp inside collider edges and reject spillway overhang', () => {
  const levelData = createLevelData();
  const cw = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(cw, levelData);

  // Wall decal near top-right corner of cover_exit_1 (X=-2.2..2.2, Y=0..1.25, Z=39.55..40.45)
  const cover = levelData.boxes.find((b) => b.id === 'cover_exit_1');
  const clamped = clampDecalToColliderFace(
    { x: 2.18, y: 1.23, z: 40.45 },
    { x: 0, y: 0, z: 1 },
    cover,
    0.16
  );
  assert.ok(clamped.point.x <= cover.maxX - 0.159, 'Decal X must clamp cleanly inside right edge');
  assert.ok(clamped.point.y <= cover.maxY - 0.159, 'Decal Y must clamp cleanly inside top edge');

  // Narrow pillar decal scales down automatically instead of floating past both edges
  const narrowRail = { minX: 0, maxX: 0.12, minY: 0, maxY: 1.2, minZ: 0, maxZ: 0.12 };
  const clampedNarrow = clampDecalToColliderFace(
    { x: 0.11, y: 0.6, z: 0.12 },
    { x: 0, y: 0, z: 1 },
    narrowRail,
    0.16
  );
  assert.ok(clampedNarrow.scaleFactor < 0.5, `Narrow post decal must shrink scaleFactor, got ${clampedNarrow.scaleFactor}`);

  // Floor blood over empty spillway drop (Y=0 at Z=32, where basin floor is Y=-2.8) must be rejected!
  const overSpillway = cw.clampFloorDecalPosition({ x: 0, y: 0.025, z: 32.0 }, 0.24);
  assert.equal(overSpillway, null, 'Floor blood decal over spillway drop-off must not float in mid-air');

  // Floor blood on solid South Plaza clears cover_exit_1
  const insideCover = cw.clampFloorDecalPosition({ x: 0, y: 0.025, z: 40.38 }, 0.24);
  assert.ok(insideCover && insideCover.z >= 40.45 + 0.23, 'Floor blood next to cover must push cleanly outside cover');
});
