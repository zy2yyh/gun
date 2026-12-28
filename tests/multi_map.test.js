import test from 'node:test';
import assert from 'node:assert/strict';

import { GAME_CONFIG } from '../src/config/gameConfig.js';
import { CollisionWorld } from '../src/physics/collision.js';
import { PlayerController } from '../src/player/playerController.js';
import { populateCollisionWorld, isPointInBox, getZoneNameAt } from '../src/level/levelData.js';
import {
  DEFAULT_MAP_ID,
  MAP_CATALOG,
  getMapMeta,
  isValidMapId,
  parseMapQueryParam,
  createLevelDataForMap,
} from '../src/level/mapCatalog.js';
import { t, translateZoneName } from '../src/i18n/i18n.js';
import * as THREE from 'three';
import { MissionSystem } from '../src/mission/missionSystem.js';
import { buildCustomMapScene, syncCustomMapVisuals, disposeLevelScene } from '../src/level/customMapBuilder.js';

const CJK_RE = /[\u3400-\u9fff]/;

test('MAP_CATALOG defines 4 distinct playable theaters with bilingual metadata & valid URL query parsing', () => {
  assert.equal(MAP_CATALOG.length, 4);
  const ids = new Set(MAP_CATALOG.map((m) => m.id));
  assert.equal(ids.size, 4);
  assert.ok(ids.has('helios_dam'));
  assert.ok(ids.has('harbor_docks'));
  assert.ok(ids.has('arctic_relay'));
  assert.ok(ids.has('foundry_core'));

  assert.equal(parseMapQueryParam('?map=harbor_docks'), 'harbor_docks');
  assert.equal(parseMapQueryParam('?map=arctic_relay&lang=en'), 'arctic_relay');
  assert.equal(parseMapQueryParam('?map=unknown_map'), null);
  assert.equal(isValidMapId('foundry_core'), true);
  assert.equal(isValidMapId('bogus'), false);
  assert.equal(getMapMeta('bogus').id, DEFAULT_MAP_ID);

  for (const meta of MAP_CATALOG) {
    for (const key of [meta.nameKey, meta.tagKey, meta.descKey, meta.weatherKey]) {
      const zh = t(key, null, 'zh');
      const en = t(key, null, 'en');
      assert.ok(zh && zh !== key, `Missing zh key ${key}`);
      assert.ok(en && en !== key, `Missing en key ${key}`);
      assert.equal(CJK_RE.test(en), false, `English value for ${key} leaked CJK: ${en}`);
    }
  }
});

test('Every map in MAP_CATALOG has valid world bounds, grounded spawn, all 4 interactables, blast door, & localized zones', () => {
  const bounds = GAME_CONFIG.world.bounds;

  for (const meta of MAP_CATALOG) {
    const data = createLevelDataForMap(meta.id);
    const world = new CollisionWorld(bounds);
    populateCollisionWorld(world, data);

    // 1. Spawn is inside bounds and settles cleanly grounded without clipping
    assert.ok(isPointInBox(data.playerSpawn.position, bounds), `${meta.id}: spawn out of bounds`);
    const player = new PlayerController(data.playerSpawn, GAME_CONFIG.player);
    for (let i = 0; i < 30; i += 1) {
      player.update(1 / 60, { forward: 0, right: 0, sprint: false, jumpPressed: false, crouchToggled: false, lookDeltaX: 0, lookDeltaY: 0 }, world, 1.0);
    }
    assert.equal(player.grounded, true, `${meta.id}: player should settle grounded at spawn`);
    assert.ok(Math.abs(player.position.y - data.playerSpawn.position.y) < 0.25, `${meta.id}: player fell through spawn floor (y=${player.position.y})`);

    // 2. Extraction zone & door trigger zone lie within bounds
    assert.ok(data.extractionZone.minX >= bounds.minX && data.extractionZone.maxX <= bounds.maxX, `${meta.id}: extraction X bounds`);
    assert.ok(data.extractionZone.minZ >= bounds.minZ && data.extractionZone.maxZ <= bounds.maxZ, `${meta.id}: extraction Z bounds`);

    // 3. All 4 mission interactables exist inside bounds
    for (const reqId of ['breaker_A', 'breaker_B', 'recorder', 'winch']) {
      const item = data.interactables[reqId];
      assert.ok(item, `${meta.id}: missing interactable ${reqId}`);
      assert.ok(isPointInBox(item.position, bounds), `${meta.id}: interactable ${reqId} out of bounds`);
    }

    // 4. Dynamic control_door collider exists & can be toggled cleanly
    assert.ok(data.boxes.some((b) => b.id === 'control_door'), `${meta.id}: missing control_door`);
    world.setColliderActive('control_door', false);
    world.setColliderActive('control_door', true);

    // 5. Enemy roster matches catalog guardCount & every spawn/waypoint lies inside bounds
    assert.equal(data.enemies.length, meta.guardCount, `${meta.id}: enemy count mismatch`);
    for (const enemy of data.enemies) {
      assert.ok(isPointInBox(enemy.spawn, bounds), `${meta.id}: enemy ${enemy.id} spawn out of bounds`);
      for (const wp of enemy.patrolWaypoints || []) {
        assert.ok(isPointInBox(wp, bounds), `${meta.id}: enemy ${enemy.id} waypoint out of bounds`);
      }
    }

    // 6. All zone names & fallback translate cleanly to English with zero CJK leak
    const fallbackEn = translateZoneName(data.fallbackZoneName, 'en');
    assert.equal(CJK_RE.test(fallbackEn), false, `${meta.id}: fallback zone leaked CJK: ${fallbackEn}`);
    const spawnZone = getZoneNameAt(data.playerSpawn.position, data.zones, data.fallbackZoneName);
    assert.equal(CJK_RE.test(translateZoneName(spawnZone, 'en')), false, `${meta.id}: spawn zone EN leaked CJK`);
    for (const z of data.zones) {
      const enZone = translateZoneName(z.name, 'en');
      assert.equal(CJK_RE.test(enZone), false, `${meta.id}: zone "${z.name}" EN leaked CJK: "${enZone}"`);
    }
  }
});

test('Custom maps isolate collision world from Helios-07 hardcoded props while keeping custom water/bulb hitboxes', () => {
  const harbor = createLevelDataForMap('harbor_docks');
  const world = new CollisionWorld(GAME_CONFIG.world.bounds);
  populateCollisionWorld(world, harbor);

  const ids = new Set(world.aabbs.map((a) => a.id));
  assert.equal(ids.has('destruct_mug_ctrl_mug'), false, 'Custom map must not inherit Helios coffee mug hitbox');
  assert.equal(ids.has('ctrl_glass_w'), false, 'Custom map must not inherit Helios control room glass');
  assert.equal(ids.has('harbor_water_n'), true, 'Harbor map should include its custom north water hitbox');
  assert.ok(world.aabbs.some((a) => a.id.startsWith('destruct_light_')), 'Custom map should include shootable lamp hitboxes');
});

test('buildCustomMapScene & syncCustomMapVisuals construct, tick & dispose all 3 custom 3D maps cleanly', () => {
  const prevDoc = globalThis.document;
  const noop = () => {};
  const mockCtx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: '', textBaseline: '', globalAlpha: 1,
    fillRect: noop, strokeRect: noop, clearRect: noop, fillText: noop, strokeText: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, fill: noop, stroke: noop,
    save: noop, restore: noop, translate: noop, rotate: noop, scale: noop, setLineDash: noop,
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    measureText: (s) => ({ width: String(s || '').length * 8 }),
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)), width: w, height: h }),
    getImageData: (_, __, w, h) => ({ data: new Uint8ClampedArray(Math.max(1, w * h * 4)) }),
    putImageData: noop,
    ellipse: noop, quadraticCurveTo: noop, bezierCurveTo: noop, rect: noop, clip: noop, strokeText: noop,
    roundRect: noop,
  };
  globalThis.document = {
    createElement: () => ({ width: 512, height: 256, getContext: () => mockCtx }),
  };
  try {
    for (const id of ['harbor_docks', 'arctic_relay', 'foundry_core']) {
      const scene = new THREE.Scene();
      const data = createLevelDataForMap(id);
      const handles = buildCustomMapScene(scene, data, null);
      assert.equal(handles.isCustomMap, true);
      assert.ok(handles.controlDoorMesh, `${id}: missing controlDoorMesh`);
      assert.ok(handles.recorderGroup, `${id}: missing recorderGroup`);
      assert.ok(handles.cableCarGroup, `${id}: missing extraction vehicle group`);

      const mission = new MissionSystem(GAME_CONFIG.mission);
      syncCustomMapVisuals(handles, mission, 1.5, 0, { x: 0, y: 0, z: 0 }, 0.016, false);
      mission.updateBreakerHold('A', 2.0, { holding: true, inRange: true, aimingAt: true, hasLineOfSight: true });
      mission.updateBreakerHold('B', 2.0, { holding: true, inRange: true, aimingAt: true, hasLineOfSight: true });
      mission.tryTakeRecorder({ inRange: true, hasLineOfSight: true });
      syncCustomMapVisuals(handles, mission, 4.2, 0.5, { x: 0, y: 4, z: -20 }, 0.016, false);
      disposeLevelScene(scene, handles);
      assert.equal(scene.children.length, 0, `${id}: scene should be clean after dispose`);
    }
  } finally {
    globalThis.document = prevDoc;
  }
});
