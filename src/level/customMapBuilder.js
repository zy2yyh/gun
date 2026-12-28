// Procedural 3D Scene Builder for Custom Tactical Maps (Harbor Docks, Arctic Relay, Ironworks Foundry).
// Preserves 100% compatibility with GameEngine's levelHandles contract while keeping Helios-07 untouched.

import * as THREE from 'three';
import {
  createWetConcreteTextures,
  createConcreteWallTextures,
  createPrecastConcreteBarrierTextures,
  createIndustrialMetalTextures,
  createHazardStripeTexture,
  drawIndustrialSignToCanvas,
} from '../render/proceduralTextures.js';
import {
  getLang,
  getDynamicBreakerSignStyle,
  getDynamicDoorSignStyle,
} from '../i18n/i18n.js';
import { createWetWaterSurface, createLightConeMesh } from '../render/weatherFx.js';
import { createHeroOrangeRecorder, createIndustrialLightFixture } from './levelProps.js';
import { batchStaticLevelMeshes } from './staticBatcher.js';
import { createBeveledBoxGeometry } from './bevelGeo.js';

function createSignMesh(signDef, lang) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const drawText = (style) => {
    drawIndustrialSignToCanvas(canvas, style);
    tex.needsUpdate = true;
  };

  const localized =
    lang === 'en' && signDef.enText
      ? { ...signDef, text: signDef.enText, subtext: signDef.enSubtext || signDef.subtext }
      : signDef;
  drawText(localized);

  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex,
    emissiveIntensity: 0.88,
    roughness: 0.45,
    metalness: 0.15,
  });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x1a232e, roughness: 0.55, metalness: 0.65 });

  const group = new THREE.Group();
  group.position.set(signDef.x, signDef.y, signDef.z);
  group.rotation.y = signDef.rotY || 0;

  const backMesh = new THREE.Mesh(new THREE.BoxGeometry(signDef.width, signDef.height, 0.1), backMat);
  const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(signDef.width - 0.06, signDef.height - 0.06), faceMat);
  faceMesh.position.z = 0.056;
  group.add(backMesh, faceMesh);

  if (typeof signDef.postBaseY === 'number') {
    const postH = Math.max(0.4, signDef.y - signDef.height * 0.5 - signDef.postBaseY + 0.25);
    const postMat = new THREE.MeshStandardMaterial({ color: 0x2d3a48, roughness: 0.52, metalness: 0.72 });
    const postGeo = new THREE.CylinderGeometry(0.08, 0.09, postH, 8);
    const span = Math.max(0.8, signDef.width * 0.34);
    for (const sx of [-span, span]) {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(sx, -(signDef.height * 0.5 + postH * 0.5) + 0.2, 0);
      group.add(p);
    }
  }

  return { group, faceMesh, faceMat, def: signDef, updateText: drawText };
}

function buildThemeHeroProps(root, levelData, handles, extraDynamicRoots, metalTex, reflectionUniforms = null) {
  const kind = levelData.themeKind;

  if (kind === 'harbor') {
    // Glowing coastal harbor water outside north pier
    const water = createWetWaterSurface(126, 22, -1.55, 0, -42.5, reflectionUniforms);
    root.add(water.mesh);
    handles.waterSurfaces.push(water);
    extraDynamicRoots.push(water.mesh);

    // Twin Giant Industrial Container Gantry Cranes spanning East & West yards
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xc24929, map: metalTex.map, roughness: 0.52, metalness: 0.65 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: 0x232f3b, roughness: 0.55, metalness: 0.75 });
    for (const cx of [-29, 29]) {
      const crane = new THREE.Group();
      for (const lz of [-8, 16]) {
        for (const lx of [-10, 10]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 15.5, 1.1), craneMat);
          leg.position.set(cx + lx, 7.75, lz);
          crane.add(leg);
        }
        const beam = new THREE.Mesh(new THREE.BoxGeometry(24, 1.2, 1.3), craneMat);
        beam.position.set(cx, 15.4, lz);
        crane.add(beam);
      }
      const boom = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 36), darkSteel);
      boom.position.set(cx, 16.3, 2);
      crane.add(boom);
      root.add(crane);
    }

    // Hero Armored Extraction Patrol Boat at North Jetty (Z=-39.5)
    const boat = new THREE.Group();
    boat.position.set(0, 0.2, -39.5);
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x2b3e4f, roughness: 0.45, metalness: 0.62 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.5, metalness: 0.35 });
    const cabinGlass = new THREE.MeshStandardMaterial({ color: 0x76e0ff, emissive: 0x1d7ea0, emissiveIntensity: 0.9, roughness: 0.2, metalness: 0.1 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.4, 8.2), hullMat);
    hull.position.set(0, -0.35, 0);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.2, 4), hullMat);
    bow.rotation.x = -Math.PI / 2;
    bow.rotation.y = Math.PI / 4;
    bow.position.set(0, -0.25, -5.5);
    const railStripe = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.26, 8.0), deckMat);
    railStripe.position.set(0, 0.38, 0);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.7, 3.0), hullMat);
    bridge.position.set(0, 1.25, -2.0);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.72, 0.25), cabinGlass);
    glass.position.set(0, 1.45, -0.45);
    boat.add(hull, bow, railStripe, bridge, glass);
    root.add(boat);
    handles.cableCarGroup = boat;
    handles.extractBasePos = boat.position.clone();
    extraDynamicRoots.push(boat);
  } else if (kind === 'arctic') {
    // Rotating Radar Dishes atop West Radar Pedestal & East Dome
    const dishMat = new THREE.MeshStandardMaterial({ color: 0xe6eff7, roughness: 0.42, metalness: 0.35 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: 0xd95f24, roughness: 0.48, metalness: 0.4 });
    const radarPivot = new THREE.Group();
    radarPivot.position.set(-38.0, 9.2, -9.0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.7, 2.2, 10), orangeMat);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 0.8, 1.1, 14), dishMat);
    dish.rotation.x = Math.PI * 0.36;
    dish.position.set(0, 1.9, 0.5);
    const feed = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.2, 8), orangeMat);
    feed.rotation.x = Math.PI * 0.36;
    feed.position.set(0, 2.4, 1.2);
    radarPivot.add(mast, dish, feed);
    root.add(radarPivot);
    handles.rotatingProps.push({ obj: radarPivot, speed: 0.65 });
    extraDynamicRoots.push(radarPivot);

    // Distant snow-covered mountain peaks ring around the Arctic Ridge
    const peakMat = new THREE.MeshStandardMaterial({ color: 0x7691ad, roughness: 0.92, metalness: 0.04 });
    const peakData = [
      [-85, -75, 42, 34], [-25, -92, 52, 42], [45, -86, 48, 38], [92, -60, 40, 32],
      [-92, 10, 38, 30], [92, 15, 38, 30], [-70, 82, 34, 28], [68, 84, 34, 28],
    ];
    for (const [px, pz, h, r] of peakData) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), peakMat);
      cone.position.set(px, h * 0.42 - 6, pz);
      root.add(cone);
    }

    // Lit Summit Helipad H Marking + Extraction Beacon / Drone Pod (Z=-39.5, Y=9)
    const padRingMat = new THREE.MeshStandardMaterial({ color: 0xeab547, emissive: 0xd99b26, emissiveIntensity: 0.95, roughness: 0.4 });
    const padRing = new THREE.Mesh(new THREE.RingGeometry(4.6, 5.1, 24), padRingMat);
    padRing.rotation.x = -Math.PI / 2;
    padRing.position.set(0, 9.04, -39.5);
    root.add(padRing);
    for (const [bx, bz, bw, bd] of [[-1.6, -39.5, 0.55, 3.8], [1.6, -39.5, 0.55, 3.8], [0, -39.5, 3.4, 0.55]]) {
      const hBar = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.05, bd), padRingMat);
      hBar.position.set(bx, 9.04, bz);
      root.add(hBar);
    }

    // Extraction Beacon / Hover Transport Frame at Helipad
    const craft = new THREE.Group();
    craft.position.set(0, 9.1, -39.5);
    const beaconBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.3, 0.9), orangeMat);
    beaconBase.position.set(2.2, 0.65, 0);
    const beaconBulbMat = new THREE.MeshStandardMaterial({ color: 0x7cc6ff, emissive: 0x4fb8ff, emissiveIntensity: 1.8 });
    const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), beaconBulbMat);
    beaconBulb.position.set(2.2, 1.5, 0);
    craft.add(beaconBase, beaconBulb);
    root.add(craft);
    handles.cableCarGroup = craft;
    handles.extractBasePos = craft.position.clone();
    handles.extractMode = 'ascend';
    extraDynamicRoots.push(craft);
  } else if (kind === 'foundry') {
    // Glowing Molten Slag Pit in the center of the Smelting Hall!
    const slagMat = new THREE.MeshStandardMaterial({
      color: 0xff5a18,
      emissive: 0xff4500,
      emissiveIntensity: 2.1,
      roughness: 0.35,
      metalness: 0.1,
    });
    const slagMesh = new THREE.Mesh(new THREE.PlaneGeometry(24.2, 20.0), slagMat);
    slagMesh.rotation.x = -Math.PI / 2;
    slagMesh.position.set(0, -1.6, 14.2);
    root.add(slagMesh);
    handles.moltenMat = slagMat;

    // Overhead Industrial Factory Roof Trusses & Furnace Smokestacks
    const trussMat = new THREE.MeshStandardMaterial({ color: 0x262930, map: metalTex.map, roughness: 0.62, metalness: 0.78 });
    const emberMat = new THREE.MeshStandardMaterial({ color: 0xff6e24, emissive: 0xff420a, emissiveIntensity: 1.7 });
    for (const tz of [-26, -10, 6, 22]) {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(84, 1.1, 1.2), trussMat);
      girder.position.set(0, 14.2, tz);
      root.add(girder);
    }
    for (const [fx, fz] of [[-28.5, 15.0], [-28.5, 1.0]]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.7, 16.5, 12), trussMat);
      stack.position.set(fx, 8.25, fz);
      const ventGlow = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.7, 12), emberMat);
      ventGlow.position.set(fx, 3.2, fz);
      root.add(stack, ventGlow);
    }

    // Armored Freight Extraction Lift Platform (Z=-35.2, Y=8.0)
    const lift = new THREE.Group();
    lift.position.set(0, 8.0, -35.2);
    const cageMat = new THREE.MeshStandardMaterial({ color: 0x4b4640, roughness: 0.55, metalness: 0.72 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xeab547, roughness: 0.45, metalness: 0.4 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.25, 4.4), cageMat);
    const header = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 4.6), stripeMat);
    header.position.set(0, 3.4, 0);
    const consoleBox = new THREE.Mesh(new THREE.BoxGeometry(0.75, 1.2, 0.6), cageMat);
    consoleBox.position.set(2.2, 0.7, 0);
    lift.add(deck, header, consoleBox);
    root.add(lift);
    handles.cableCarGroup = lift;
    handles.extractBasePos = lift.position.clone();
    handles.extractMode = 'ascend';
    extraDynamicRoots.push(lift);
  }
}

export function buildCustomMapScene(scene, levelData, reflectionUniforms = null) {
  const root = new THREE.Group();
  root.name = `level_root_${levelData.mapId}`;
  scene.add(root);

  const wetFloorTex = createWetConcreteTextures(107);
  const wallTex = createConcreteWallTextures(223);
  const precastTex = createPrecastConcreteBarrierTextures(541);
  const metalTex = createIndustrialMetalTextures(331);
  const hazardTex = createHazardStripeTexture();

  const materialCache = new Map();
  function getMat(color, tag) {
    const key = `${color}_${tag}`;
    if (materialCache.has(key)) return materialCache.get(key);
    const isFloor = tag === 'floor' || tag === 'ramp';
    const isCover = tag === 'cover' || tag === 'railing';
    const texSet = isFloor ? wetFloorTex : isCover ? precastTex : tag === 'landmark' ? metalTex : wallTex;
    const mat = new THREE.MeshStandardMaterial({
      color,
      map: texSet.map,
      roughnessMap: texSet.roughnessMap,
      bumpMap: texSet.bumpMap,
      bumpScale: isFloor ? 0.036 : 0.048,
      roughness: levelData.themeKind === 'arctic' && isFloor ? 0.62 : isFloor ? 0.44 : 0.78,
      metalness: tag === 'landmark' || tag === 'railing' ? 0.45 : isFloor ? 0.14 : 0.08,
    });
    materialCache.set(key, mat);
    return mat;
  }

  const handles = {
    root,
    isCustomMap: true,
    mapId: levelData.mapId,
    themeKind: levelData.themeKind,
    lightsByGroup: { always: [], powerA: [], powerB: [], emergency: [] },
    lightConesByGroup: { always: [], powerA: [], powerB: [], emergency: [] },
    virtualLights: [],
    hardwareLights: [],
    alarmLights: [],
    lightMap: new Map(),
    dynamicSigns: {},
    staticSigns: [],
    breakerLevers: {},
    breakerLedMats: {},
    breakerNeedles: {},
    breakerLotoPivots: {},
    breakerMicroCull: {},
    towerBeaconMats: {},
    powerZoneSignMats: { zoneA: [], zoneB: [] },
    waterSurfaces: [],
    rotatingProps: [],
    pumpGroups: [],
    pulleyWheels: [],
    rotatingBeacons: [],
    strobeMeshes: [],
    reflectionHideList: [],
    ctrlInteriorMeshes: [],
    activeCo2Vents: [],
    controlDoorMesh: null,
    controlDoorBasePos: null,
    controlDoorBeaconMat: null,
    recorderGroup: null,
    cableCarGroup: new THREE.Group(),
    extractBasePos: new THREE.Vector3(0, 0, -35),
    extractMode: 'sail',
    moonLight: null,
    hemiLight: null,
    moltenMat: null,
    doorUnlockElapsed: 0,
  };

  // Ambient + Moon directional light tuned per map theme
  const themeLightMap = {
    harbor: { sky: 0x7cb8cc, ground: 0x1e2c36, hemiInt: 1.28, moonCol: 0xaad8ea, moonInt: 1.35 },
    arctic: { sky: 0xc2e2ff, ground: 0x465c72, hemiInt: 1.62, moonCol: 0xdceeff, moonInt: 1.85 },
    foundry: { sky: 0xd88862, ground: 0x2c1610, hemiInt: 1.18, moonCol: 0xffaa70, moonInt: 1.25 },
  };
  const tl = themeLightMap[levelData.themeKind] || themeLightMap.harbor;
  const hemi = new THREE.HemisphereLight(tl.sky, tl.ground, tl.hemiInt);
  const moon = new THREE.DirectionalLight(tl.moonCol, tl.moonInt);
  moon.position.set(-36, 58, 30);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.left = -56;
  moon.shadow.camera.right = 56;
  moon.shadow.camera.top = 56;
  moon.shadow.camera.bottom = -56;
  moon.shadow.camera.near = 10;
  moon.shadow.camera.far = 160;
  root.add(hemi, moon);
  handles.hemiLight = hemi;
  handles.moonLight = moon;

  const extraDynamicRoots = [];

  // 1. Structural Boxes, Covers, Interactable Cabinets & Control Blast Door
  for (const box of levelData.boxes) {
    const w = box.maxX - box.minX;
    const h = box.maxY - box.minY;
    const d = box.maxZ - box.minZ;
    const cx = (box.minX + box.maxX) * 0.5;
    const cy = (box.minY + box.maxY) * 0.5;
    const cz = (box.minZ + box.maxZ) * 0.5;

    if (box.id === 'control_door') {
      const doorMat = new THREE.MeshStandardMaterial({
        color: box.color,
        map: metalTex.map,
        roughness: 0.45,
        metalness: 0.72,
      });
      const doorGroup = new THREE.Group();
      doorGroup.position.set(cx, cy, cz);
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), doorMat);
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(w - 0.16, 0.24, d + 0.03),
        new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.5 })
      );
      stripe.position.y = -h * 0.32;
      doorGroup.add(slab, stripe);
      root.add(doorGroup);
      handles.controlDoorMesh = doorGroup;
      handles.controlDoorBasePos = doorGroup.position.clone();
      extraDynamicRoots.push(doorGroup);

      // Door status beacon above doorway
      const beaconMat = new THREE.MeshStandardMaterial({ color: 0xff4444, emissive: 0xff2222, emissiveIntensity: 1.8 });
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), beaconMat);
      beacon.position.set(cx, box.maxY + 0.35, cz + 0.22);
      root.add(beacon);
      handles.controlDoorBeaconMat = beaconMat;
      extraDynamicRoots.push(beacon);
      continue;
    }

    if (box.tag === 'interactable_A' || box.tag === 'interactable_B') {
      const key = box.tag === 'interactable_A' ? 'A' : 'B';
      const facingSign = key === 'A' ? 1 : -1;
      const cabMat = new THREE.MeshStandardMaterial({ color: box.color, map: metalTex.map, roughness: 0.45, metalness: 0.75 });
      const cabMesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), cabMat);
      cabMesh.position.set(cx, cy, cz);
      cabMesh.castShadow = true;
      cabMesh.receiveShadow = true;
      root.add(cabMesh);

      const ledMat = new THREE.MeshStandardMaterial({
        color: key === 'A' ? 0xeab547 : 0x52d2f0,
        emissive: key === 'A' ? 0xd99b26 : 0x26aad4,
        emissiveIntensity: 1.6,
      });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.42), ledMat);
      led.position.set(cx + facingSign * (w * 0.5 + 0.05), box.maxY - 0.32, cz);
      root.add(led);
      handles.breakerLedMats[key] = ledMat;
      extraDynamicRoots.push(led);

      const pivot = new THREE.Group();
      pivot.position.set(cx + facingSign * (w * 0.5 + 0.08), box.minY + 1.15, cz);
      const handle = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.09, 0.52),
        new THREE.MeshStandardMaterial({ color: 0xd94b45, roughness: 0.4, metalness: 0.5 })
      );
      handle.position.set(facingSign * 0.14, 0, 0);
      pivot.add(handle);
      root.add(pivot);
      handles.breakerLevers[key] = { pivot, facingSign };
      extraDynamicRoots.push(pivot);
      continue;
    }

    const geo = box.tag === 'cover' ? createBeveledBoxGeometry(w, h, d, 0.05) : new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, getMat(box.color, box.tag));
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = box.tag !== 'floor';
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // 2. Walkable Ramps
  for (const r of levelData.ramps) {
    const dx = r.maxX - r.minX;
    const dz = r.maxZ - r.minZ;
    const dy = r.yEnd - r.yStart;
    const thick = r.thickness ?? 0.8;
    const mat = getMat(r.color, 'ramp');

    if (r.axis === 'z') {
      const horiz = dz;
      const slopeLen = Math.hypot(horiz, dy);
      const angle = Math.atan2(dy, horiz);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(dx, thick, slopeLen), mat);
      mesh.position.set((r.minX + r.maxX) * 0.5, (r.yStart + r.yEnd) * 0.5 - thick * 0.5, (r.minZ + r.maxZ) * 0.5);
      mesh.rotation.x = r.dir < 0 ? angle : -angle;
      mesh.receiveShadow = true;
      root.add(mesh);
    } else {
      const horiz = dx;
      const slopeLen = Math.hypot(horiz, dy);
      const angle = Math.atan2(dy, horiz);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, thick, dz), mat);
      mesh.position.set((r.minX + r.maxX) * 0.5, (r.yStart + r.yEnd) * 0.5 - thick * 0.5, (r.minZ + r.maxZ) * 0.5);
      mesh.rotation.z = r.dir > 0 ? angle : -angle;
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }

  // 3. Yellow Safety Guide Lines
  const lineMat = new THREE.MeshStandardMaterial({
    color: 0xeab547,
    emissive: 0x8f6614,
    emissiveIntensity: 0.45,
    roughness: 0.65,
  });
  for (const gl of levelData.guideLines) {
    const len = Math.hypot(gl.x2 - gl.x1, gl.z2 - gl.z1);
    if (len < 0.1) continue;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(gl.width, len), lineMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.atan2(gl.x2 - gl.x1, gl.z2 - gl.z1);
    mesh.position.set((gl.x1 + gl.x2) * 0.5, gl.y, (gl.z1 + gl.z2) * 0.5);
    root.add(mesh);
  }

  // 4. Hero Orange Data Recorder
  const recItem = levelData.interactables.recorder;
  if (recItem) {
    const rec = createHeroOrangeRecorder();
    const recNode = rec.root || rec.group || rec;
    recNode.position.set(recItem.position.x, recItem.position.y - 0.14, recItem.position.z);
    root.add(recNode);
    handles.recorderGroup = recNode;
    extraDynamicRoots.push(recNode);
  }

  // 5. Bilingual Industrial Signs
  const curLang = getLang();
  for (const sDef of levelData.signs) {
    const signObj = createSignMesh(sDef, curLang);
    root.add(signObj.group);
    if (sDef.dynamic) {
      handles.dynamicSigns[sDef.dynamic] = signObj;
      extraDynamicRoots.push(signObj.faceMesh);
    } else {
      handles.staticSigns.push(signObj);
      extraDynamicRoots.push(signObj.faceMesh);
    }
  }

  // 6. Theme-Specific Hero Landmarks & Extraction Craft
  buildThemeHeroProps(root, levelData, handles, extraDynamicRoots, metalTex, reflectionUniforms);

  // 7. Dynamic Hardware Light Pool (Top-6 nearest active virtual lights)
  for (let i = 0; i < 6; i += 1) {
    const pl = new THREE.PointLight(0xffcc77, 0, 38, 1.45);
    pl.position.set(0, -100, 0);
    root.add(pl);
    handles.hardwareLights.push(pl);
  }

  const fixtureHousingMat = new THREE.MeshStandardMaterial({ color: 0x26313d, roughness: 0.48, metalness: 0.72 });
  const poleSteelMat = new THREE.MeshStandardMaterial({ color: 0x2b3642, roughness: 0.54, metalness: 0.75 });

  for (const lDef of levelData.lights) {
    const vLight = {
      id: lDef.id,
      x: lDef.x,
      y: lDef.y,
      z: lDef.z,
      color: lDef.color,
      intensity: lDef.intensity,
      baseIntensity: lDef.intensity,
      distance: lDef.distance,
      group: lDef.group,
      broken: false,
      flickerTimer: 0,
    };
    handles.virtualLights.push(vLight);
    if (handles.lightsByGroup[lDef.group]) handles.lightsByGroup[lDef.group].push(vLight);

    const mount = lDef.mount || { type: 'none' };
    if (mount.type === 'pole' && typeof mount.baseY === 'number') {
      const poleH = Math.max(1.2, lDef.y - mount.baseY + 0.15);
      const px = mount.poleX ?? lDef.x;
      const pz = mount.poleZ ?? lDef.z;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, poleH, 8), poleSteelMat);
      pole.position.set(px, mount.baseY + poleH * 0.5, pz);
      root.add(pole);
    }

    let fixture = null;
    if (mount.type !== 'none') {
      fixture = createIndustrialLightFixture(lDef, mount, fixtureHousingMat, poleSteelMat);
      if (fixture?.group) {
        root.add(fixture.group);
        vLight.fixture = fixture;
        extraDynamicRoots.push(...(fixture.dynamicParts || [fixture.group]));
      }
    }
    let cone = null;
    if (!lDef.noCone) {
      const isOutdoorPole = mount.type === 'pole';
      cone = createLightConeMesh(
        lDef.color,
        isOutdoorPole ? 0.30 : 0.22,
        lDef.coneRadius || 3.0,
        lDef.coneHeight || 5.4,
        lDef.coneOpacity || 0.085,
        isOutdoorPole ? 0.85 : 0.35
      );
      cone.position.set(lDef.x, lDef.y + 0.02, lDef.z);
      root.add(cone);
      vLight.cone = cone;
      extraDynamicRoots.push(cone);
      handles.reflectionHideList.push(cone);
      if (handles.lightConesByGroup[lDef.group]) handles.lightConesByGroup[lDef.group].push(cone);
    }
    handles.lightMap.set(lDef.id, {
      id: lDef.id,
      vLight,
      fixture,
      cone,
      isIndoor: mount.type === 'ceiling',
    });
  }

  // Alarm red pulsing virtual lights
  const recPos = levelData.interactables.recorder?.position || { x: 0, y: 5, z: -14 };
  const extPos = levelData.interactables.winch?.position || { x: 0, y: 8, z: -36 };
  for (const [x, y, z] of [
    [recPos.x, recPos.y + 2.4, recPos.z + 4.0],
    [extPos.x, extPos.y + 3.5, extPos.z],
  ]) {
    const al = { x, y, z, color: 0xff2a2a, intensity: 0, distance: 34, group: 'alarm' };
    handles.alarmLights.push(al);
    handles.virtualLights.push(al);
  }

  // 8. Static Geometry Batching for high FPS & low Draw Calls
  handles.batchStats = batchStaticLevelMeshes(root, extraDynamicRoots);
  if (reflectionUniforms) {
    root.traverse((obj) => {
      if (obj.isMesh && obj.material?.userData?.skipReflection) {
        handles.reflectionHideList.push(obj);
      }
    });
  }

  return handles;
}

export function syncCustomMapSignLanguage(handles, mission = null, langOverride = null) {
  if (!handles?.isCustomMap) return false;
  const lang = langOverride || getLang();
  if (handles._lastSignLang !== lang) {
    handles._lastSignLang = lang;
    for (const s of handles.staticSigns || []) {
      const localized =
        lang === 'en' && s.def.enText
          ? { ...s.def, text: s.def.enText, subtext: s.def.enSubtext || s.def.subtext }
          : s.def;
      s.updateText(localized);
    }
  }
  for (const key of ['A', 'B']) {
    const signObj = handles.dynamicSigns[key === 'A' ? 'breakerA' : 'breakerB'];
    const isCut = Boolean(mission?.breakers?.[key]);
    const token = `${isCut}_${lang}`;
    if (signObj && signObj._lastCut !== token) {
      signObj._lastCut = token;
      signObj.updateText(getDynamicBreakerSignStyle(key, isCut, lang));
    }
  }
  const doorSign = handles.dynamicSigns.doorStatus;
  if (doorSign) {
    const cutA = Boolean(mission?.breakers?.A);
    const cutB = Boolean(mission?.breakers?.B);
    const doorOpen = Boolean(mission?.doorOpen);
    const missing = mission ? mission.getMissingBreakers() : ['A', 'B'];
    const token = `${cutA}_${cutB}_${lang}`;
    if (doorSign._lastKey !== token) {
      doorSign._lastKey = token;
      doorSign.updateText(getDynamicDoorSignStyle(doorOpen, missing, lang));
    }
  }
  return true;
}

export function syncCustomMapVisuals(handles, mission, timeSeconds, departureProgress = 0, focusPos = null, dt = 0.016, frozen = false) {
  syncCustomMapSignLanguage(handles, mission);

  // Breaker levers, LEDs & zone power lights
  for (const key of ['A', 'B']) {
    const isCut = Boolean(mission.breakers[key]);
    const lever = handles.breakerLevers[key];
    if (lever) lever.pivot.rotation.z = isCut ? lever.facingSign * 0.56 : -lever.facingSign * 0.48;
    const ledMat = handles.breakerLedMats[key];
    if (ledMat) {
      ledMat.color.setHex(isCut ? 0x69b695 : key === 'A' ? 0xeab547 : 0x52d2f0);
      ledMat.emissive.setHex(isCut ? 0x3b8c6a : key === 'A' ? 0xd99b26 : 0x26aad4);
    }
    const grp = key === 'A' ? 'powerA' : 'powerB';
    for (const vl of handles.lightsByGroup[grp] || []) {
      vl.intensity = vl.broken || isCut ? 0 : vl.baseIntensity;
      if (vl.fixture) vl.fixture.setPowered(!isCut && !vl.broken);
      if (vl.cone) vl.cone.visible = !isCut && !vl.broken;
    }
  }

  // Sliding control room blast door
  if (mission.doorOpen) {
    handles.doorUnlockElapsed = Math.min(2.0, (handles.doorUnlockElapsed || 0) + Math.max(0, dt));
  } else {
    handles.doorUnlockElapsed = 0;
  }
  const openRatio = Math.min(1, (handles.doorUnlockElapsed || 0) / 1.1);
  if (handles.controlDoorMesh && handles.controlDoorBasePos) {
    handles.controlDoorMesh.position.y = handles.controlDoorBasePos.y + openRatio * 3.0;
  }
  if (handles.controlDoorBeaconMat) {
    handles.controlDoorBeaconMat.color.setHex(mission.doorOpen ? 0x4dff9b : 0xff4444);
    handles.controlDoorBeaconMat.emissive.setHex(mission.doorOpen ? 0x22cc77 : 0xff2222);
  }

  // Orange recorder visibility & subtle pulse
  if (handles.recorderGroup) {
    handles.recorderGroup.visible = !mission.recorderTaken;
  }

  // Animated radar dishes, water ripples, molten slag glow & departure motion
  if (!frozen) {
    for (const rp of handles.rotatingProps || []) {
      rp.obj.rotation.y = timeSeconds * rp.speed;
    }
    for (const ws of handles.waterSurfaces || []) {
      ws.update?.(timeSeconds, mission);
    }
    if (handles.moltenMat) {
      handles.moltenMat.emissiveIntensity = 1.85 + Math.sin(timeSeconds * 2.4) * 0.35;
    }
  }

  if (handles.cableCarGroup && handles.extractBasePos) {
    const p = Math.max(0, Math.min(1, departureProgress));
    if (handles.extractMode === 'ascend') {
      handles.cableCarGroup.position.set(
        handles.extractBasePos.x,
        handles.extractBasePos.y + p * 10.5,
        handles.extractBasePos.z
      );
    } else {
      const bob = frozen ? 0 : Math.sin(timeSeconds * 1.9) * 0.08;
      handles.cableCarGroup.position.set(
        handles.extractBasePos.x,
        handles.extractBasePos.y + bob,
        handles.extractBasePos.z - p * 18.0
      );
    }
  }

  // Alarm pulsing lights
  const alarmPulse = mission.alarmActive ? 0.5 + 0.5 * Math.sin(timeSeconds * 8.0) : 0;
  for (const al of handles.alarmLights || []) {
    al.intensity = mission.alarmActive ? 35 + alarmPulse * 45 : 0;
  }

  // Bind top-6 nearest active virtual lights into hardware point light pool
  const refX = focusPos?.x ?? 0;
  const refZ = focusPos?.z ?? 0;
  const active = handles.virtualLights
    .filter((vl) => vl.intensity > 0.5)
    .map((vl) => ({ vl, d2: (vl.x - refX) ** 2 + (vl.z - refZ) ** 2 }))
    .sort((a, b) => a.d2 - b.d2);

  for (let i = 0; i < handles.hardwareLights.length; i += 1) {
    const pl = handles.hardwareLights[i];
    const item = active[i];
    if (item) {
      pl.position.set(item.vl.x, item.vl.y, item.vl.z);
      pl.color.setHex(item.vl.color);
      pl.intensity = item.vl.intensity;
      pl.distance = item.vl.distance;
    } else {
      pl.intensity = 0;
    }
  }
}

export function disposeLevelScene(scene, handles) {
  if (!handles?.root) return;
  scene.remove(handles.root);
  handles.root.traverse((obj) => {
    if (obj.geometry && typeof obj.geometry.dispose === 'function') {
      obj.geometry.dispose();
    }
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m && typeof m.dispose === 'function') m.dispose();
      }
    }
  });
}
