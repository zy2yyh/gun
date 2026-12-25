// Procedural industrial hydroelectric facility props composed from Three.js primitives & InstancedMesh.
// Purely visual details layered onto levelData structural anchors without altering collision bounds.

import * as THREE from 'three';
import {
  createLiveScadaDisplay,
  createScadaScreenTexture,
  createRainGlassMaterial,
  createLiveAnalogGauge,
  createCrushedGravelTextures,
  createOilStainMetalTextures,
  createAnnunciatorPanelTexture,
  createDiamondPlateTextures,
  WET_DIAMOND_PLATE_MATERIAL_SPEC,
  createWeatheredSafetyStripeTextures,
  createDrainageGrateTextures,
  createFireAlarmLabelTexture,
  createStaffGaugeTexture,
  createEquipmentPlacardTexture,
  createLotoTagTexture,
  createLifebuoyCabinetLabelTexture,
  createDamBayMarkerAtlasTexture,
  createRecorderLidPlateTexture,
  createGalvanizedGratingTextures,
  enhanceWaterlineConcreteShader,
  createPipeCladdingTextures,
  createMimicBusBoardDisplay,
  createStationClockDialTexture,
  createCo2ExtinguisherLabelTexture,
  createEmergencyShowerPlacardTexture,
  createOilDrumTexture,
  createCableReelTexture,
  createChainLinkTexture,
  createWeepStreakTexture,
  createFlammableCabinetTexture,
  FLAMMABLE_CABINET_STENCIL_TEXT,
  createSpillKitLabelTexture,
  SPILL_KIT_LABEL_TEXT,
  createStoplogStencilTexture,
  STOPLOG_STENCIL_TEXT,
  createFirstAidCabinetTexture,
  FIRST_AID_CABINET_LABEL_TEXT,
  createLotoStationTexture,
  LOTO_STATION_HEADER_TEXT,
  createDielectricMatTextures,
  DIELECTRIC_MAT_MATERIAL_SPEC,
  createRelayCabinetDecalTexture,
  RELAY_CABINET_DECAL_TEXT,
  createGreenBarPaperTexture,
  GREEN_BAR_PAPER_MATERIAL_SPEC,
  GLAZED_PORCELAIN_MATERIAL_SPEC,
  BLAST_VENT_LOUVER_MATERIAL_SPEC,
  FLOOD_SIREN_PLAQUE_TEXT,
  createFloodSirenPlaqueTexture,
  SIMPSON_260_SPEC,
  TASK_LAMP_BULB_MATERIAL_SPEC,
  createSimpson260MultimeterTexture,
  FIRE_HOSE_CABINET_LABEL_TEXT,
  FIRE_HOSE_GLAZING_MATERIAL_SPEC,
  STILLING_WELL_STAINLESS_MATERIAL_SPEC,
  createFireHoseCabinetLabelTexture,
  CT_CVT_HEAD_MATERIAL_SPEC,
  HAMMERED_ENAMEL_MATERIAL_SPEC,
  TIMECLOCK_KEYBOX_LABEL_SPEC,
  createShiftTimeclockKeyBoxTexture,
  DUPLEX_STRAINER_MATERIAL_SPEC,
  TACTILE_CHAINAGE_ATLAS_SPEC,
  createTactileAndChainageAtlasTexture,
  CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC,
  createControlGridScoreboardDisplay,
  DAM_SURVEY_BENCHMARK_MATERIAL_SPEC,
  createDamSurveyBenchmarkTexture,
  DELUGE_RING_MATERIAL_SPEC,
  AIR_RECEIVER_PLATE_MATERIAL_SPEC,
  createAirReceiverPlateTexture,
  ALARM_BELL_WASTEBASKET_MATERIAL_SPEC,
  DAM_DAVIT_MATERIAL_SPEC,
  WINDSOCK_STRIPE_MATERIAL_SPEC,
  createWindsockStripeTexture,
  HOT_STICK_RACK_MATERIAL_SPEC,
  WORKLIGHT_TRIPOD_MATERIAL_SPEC,
  CORNERSTONE_SAFETY_CAN_MATERIAL_SPEC,
  createCornerstoneAndSafetyCanTexture,
  GROUND_PIT_LOGBOOK_MATERIAL_SPEC,
  createGroundPitAndLogbookTexture,
  FDC_CAUTION_SIGN_MATERIAL_SPEC,
  createFdcAndCautionSignTexture,
  STAIR_SIGN_OIL_WEIR_MATERIAL_SPEC,
  createStairSignAndOilWeirTexture,
  KNOX_BOX_SPILLWAY_TAG_MATERIAL_SPEC,
  createKnoxBoxAndSpillwayTagTexture,
  SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC,
  createSubstationFinialAndPanalarmTexture,
  PUMP_STENCIL_BLUEPRINT_ROSTER_MATERIAL_SPEC,
  createPumpStencilAndBlueprintRosterTexture,
  PLAZA_MARKER_TRAM_PLATE_MATERIAL_SPEC,
  createPlazaMarkerAndTramPlateTexture,
  BULKHEAD_SEEPAGE_CABLE_MARKER_MATERIAL_SPEC,
  createBulkheadSeepageAndCableMarkerTexture,
  DIELECTRIC_RUNNER_RESCUE_STATION_MATERIAL_SPEC,
  createDielectricRunnerAndRescueStationTexture,
  CATWALK_SIGN_PENDANT_MATERIAL_SPEC,
  createCatwalkSignAndCranePendantTexture,
  FLOOD_BENCHMARK_MEGGER_MATERIAL_SPEC,
  createFloodBenchmarkAndMeggerTexture,
  EXIT_SIGN_CREST_JBOX_MATERIAL_SPEC,
  createExitSignAndCrestJBoxTexture,
  SF6_NAMEPLATE_INTERCOM_MATERIAL_SPEC,
  createSf6NameplateAndTunnelIntercomTexture,
  SPRINKLER_RISER_SUMP_FLOW_MATERIAL_SPEC,
  createSprinklerRiserAndSumpFlowTexture,
  COMMISSIONING_PLAQUE_ROLLMARK_MATERIAL_SPEC,
  createCommissioningPlaquesAndRollmarkTexture,
} from '../render/proceduralTextures.js';
import { createSeededRng, GAME_CONFIG } from '../config/gameConfig.js';
import { createBeveledBoxGeometry } from './bevelGeo.js';
import { batchStaticLevelMeshes, createContactShadowMesh } from './staticBatcher.js';
import { createAlpineMountainRanges } from './mountainTerrain.js';
import { computeTrofferBallastState, computeAnemometerPose } from './livingWorld.js';

export { computeTrofferBallastState, computeAnemometerPose };

// R20/R21 Priority #0: Compact shared local geometry/material helpers (reduces boilerplate across R11-R21!)
const _v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _PI = Math.PI;
const _ps = (o, x, y, z) => { o.position.set(x, y, z); return o; };
const _v2 = (x = 0, y = 0) => new THREE.Vector2(x, y);
const _bm = (o) => new THREE.MeshBasicMaterial(o);
const _ci = (...a) => new THREE.CircleGeometry(...a);
const _cl = (c) => new THREE.Color(c);
const _m = (g, mt) => new THREE.Mesh(g, mt);
const _g = () => new THREE.Group();
const _tor = (...a) => new THREE.TorusGeometry(...a);
const _pl = (...a) => new THREE.PlaneGeometry(...a);
const _sp = (...a) => new THREE.SphereGeometry(...a);
const _sm = (o) => new THREE.MeshStandardMaterial(o);
const _crv = (pts) => new THREE.CatmullRomCurve3(pts);
const _tub = (...a) => new THREE.TubeGeometry(...a);
const _lth = (...a) => new THREE.LatheGeometry(...a);
const _UP = _v3(0, 1, 0);
const _mkM = (color, roughness = 0.52, metalness = 0.70) => _sm({ color, roughness, metalness });
const _bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const _bb = createBeveledBoxGeometry;
const _sr = (o) => { o.userData.skipReflection = true; return o; };
const _cy = (r1, r2, h, s = 8, open = false, ax = null) => {
  const g = new THREE.CylinderGeometry(r1, r2, h, s, 1, open);
  if (ax === 'x') g.rotateX(_PI / 2);
  else if (ax === 'z') g.rotateZ(_PI / 2);
  return g;
};
const _addBar = (parent, p1, p2, w, mt) => {
  const d = _v3().subVectors(p2, p1);
  const m = _m(_bx(w, d.length(), w), mt);
  m.position.copy(p1).add(p2).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(_UP, d.normalize());
  parent.add(m);
  return m;
};

// Exported R05 non-overlap bounds for Dam Crest Pier -24 hydrological staff gauge (left of HELIOS DAM stencil!)
export const DAM_CREST_STAFF_GAUGE_BOUNDS = {
  x: -25.30,
  y: 12.3,
  z: -51.14,
  width: 0.62,
  height: 4.26,
  minX: -25.61,
  maxX: -24.99,
  minY: 10.17,
  maxY: 14.43,
};

// Exported R14b outer Dam Crest cobra-head streetlamp positions (strictly clear of gantry crane rail corridor!)
export const DAM_OUTER_LAMP_POSITIONS = [
  { id: 'dam_lamp_west', x: -33.4, y: 10.0, z: -49.2 },
  { id: 'dam_lamp_east', x: 28.0, y: 10.0, z: -49.8 },
];

// Exported Control Room floor cable-protector ramp paths (routed cleanly along north desk corridor,
// maintaining > 0.80m clear floor separation from the overturned swivel chair at (-4.1, 4.35, -16.25)!).
export const CONTROL_ROOM_FLOOR_CABLE_RAMPS = [
  { side: 'west', x1: -3.12, z1: -17.95, x2: -6.52, z2: -17.85, halfWidth: 0.15 },
  { side: 'east', x1: 3.12, z1: -17.95, x2: 6.52, z2: -17.85, halfWidth: 0.15 },
];

// Exported R08 pure mimic-bus status helper (deterministically maps Power A/B cut states -> live Control Room mosaic board!)
export function computeMimicBusStatus(powerACut = false, powerBCut = false) {
  const aCut = Boolean(powerACut);
  const bCut = Boolean(powerBCut);
  const doorOpen = aCut && bCut;
  return {
    busA: aCut ? 'TRIPPED' : 'ENERGIZED',
    busB: bCut ? 'TRIPPED' : 'ENERGIZED',
    busAEnergized: !aCut,
    busBEnergized: !bCut,
    busAColor: aCut ? '#d9382e' : '#f2b705',
    busBColor: bCut ? '#d9382e' : '#38d2f2',
    doorInterlock: doorOpen ? 'OPEN' : 'LOCKED',
    doorInterlockColor: doorOpen ? '#3dd68c' : '#e0483e',
    turbinesOnline: (aCut ? 0 : 1) + (bCut ? 0 : 1),
  };
}

// Shared R08 stucco-embossed aluminum pipe insulation cladding & canvas valve blanket materials (1 batch across facility!)
let sharedPipeCladdingMat = null;
let sharedValveBlanketMat = null;
function getSharedPipeCladdingMat() {
  if (!sharedPipeCladdingMat) {
    const tex = createPipeCladdingTextures(1811);
    sharedPipeCladdingMat = _sm({
      color: 0xd0dce6,
      map: tex.map,
      roughnessMap: tex.roughnessMap,
      bumpMap: tex.bumpMap,
      bumpScale: 0.022,
      roughness: 0.42,
      metalness: 0.80,
    });
    _sr(sharedPipeCladdingMat);
  }
  return sharedPipeCladdingMat;
}
function getSharedValveBlanketMat() {
  if (!sharedValveBlanketMat) {
    sharedValveBlanketMat = _mkM(0x9aa3a8, 0.88, 0.04);
    _sr(sharedValveBlanketMat);
  }
  return sharedValveBlanketMat;
}

// Scales cylinder UV V cleanly to ~1.8m per repeat (2 stainless wing-seal banding straps per tile = ~0.9m spacing!)
function createCladPipeGeo(radius, length, radialSegs = 12) {
  const geo = new THREE.CylinderGeometry(radius, radius, length, radialSegs, 1, true);
  const uv = geo.attributes.uv;
  const vScale = Math.max(0.5, length / 1.8);
  for (let i = 0; i < uv.count; i += 1) uv.setY(i, uv.getY(i) * vScale);
  uv.needsUpdate = true;
  return geo;
}

// Galvanized clevis pipe hanger + half-round MSS SP-58 insulation protection saddle shield + vertical threaded drop rod!
function addClevisHanger(parent, x, y, z, pipeRad, anchorY, pipeAxis, galvMat, darkMat) {
  const grp = _g();
  _ps(grp, x, y, z);
  _sr(grp);
  if (pipeAxis === 'x') grp.rotation.y = _PI / 2;
  const saddleGeo = new THREE.CylinderGeometry(pipeRad + 0.014, pipeRad + 0.014, 0.22, 8, 1, true, _PI * 0.5, _PI);
  saddleGeo.rotateX(_PI / 2);
  const yoke = _m(_tor(pipeRad + 0.022, 0.012, 4, 8), galvMat);
  const yokeTop = _m(new THREE.BoxGeometry((pipeRad + 0.028) * 1.45, 0.032, 0.034), galvMat);
  yokeTop.position.y = pipeRad + 0.048;
  const pin = _m(new THREE.CylinderGeometry(0.009, 0.009, (pipeRad + 0.035) * 1.6, 5, 1, true), darkMat);
  pin.rotation.z = _PI / 2;
  pin.position.y = pipeRad + 0.046;
  const rodH = Math.max(0.10, anchorY - (y + pipeRad + 0.055));
  const rod = _m(new THREE.CylinderGeometry(0.010, 0.010, rodH, 5, 1, true), galvMat);
  rod.position.y = pipeRad + 0.055 + rodH * 0.5;
  const plate = _m(_bx(0.11, 0.020, 0.11), darkMat);
  plate.position.y = pipeRad + 0.055 + rodH - 0.010;
  grp.add(_m(saddleGeo, galvMat), yoke, yokeTop, pin, rod, plate);
  parent.add(grp);
}

// 2-piece (3-gore) mitered sheet-metal aluminum 90-degree elbow with raised crimped miter seam rings!
function addMiteredAluminumElbow(parent, cx, cy, cz, rad, axisA, axisB, cladMat, ringMat) {
  const grp = _g();
  _ps(grp, cx, cy, cz);
  _sr(grp);
  const vA = _v3(...axisA).normalize();
  const vB = _v3(...axisB).normalize();
  const vMid = vA.clone().add(vB).normalize();
  const up = _v3(0, 1, 0);
  const zAx = _v3(0, 0, 1);
  const legLen = rad * 1.65;
  const mkSeg = (dir, off, len) => {
    const m = _m(new THREE.CylinderGeometry(rad * 1.02, rad * 1.02, len, 10, 1, true), cladMat);
    m.quaternion.setFromUnitVectors(up, dir);
    m.position.copy(off);
    return m;
  };
  const ringGeo = _tor(rad * 1.04, 0.010, 4, 8);
  const mkRing = (v) => {
    const r = _m(ringGeo, ringMat);
    r.quaternion.setFromUnitVectors(zAx, v.clone().add(vMid).normalize());
    r.position.copy(v.clone().multiplyScalar(rad * 0.55));
    return r;
  };
  grp.add(
    mkSeg(vA, vA.clone().multiplyScalar(legLen * 0.48), legLen),
    mkSeg(vB, vB.clone().multiplyScalar(legLen * 0.48), legLen),
    mkSeg(vMid, vMid.clone().multiplyScalar(rad * 0.24), rad * 1.55),
    mkRing(vA),
    mkRing(vB)
  );
  parent.add(grp);
}

// Removable quilted fiberglass-canvas insulated flange/valve blanket with cinch straps & D-ring clasps!
function addInsulatedValveBlanket(parent, x, y, z, rad, height, blanketMat, strapMat) {
  const grp = _g();
  _ps(grp, x, y, z);
  _sr(grp);
  const body = _m(_cy(rad, rad * 1.04, height, 12), blanketMat);
  const topC = _m(_cy(rad * 0.72, rad, height * 0.22, 12), blanketMat);
  topC.position.y = height * 0.60;
  const botC = _m(_cy(rad * 1.04, rad * 0.72, height * 0.22, 12), blanketMat);
  botC.position.y = -height * 0.60;
  grp.add(body, topC, botC);
  for (const sy of [-height * 0.26, height * 0.26]) {
    const strap = _m(_tor(rad + 0.012, 0.012, 4, 10), strapMat);
    strap.rotation.x = _PI / 2;
    strap.position.y = sy;
    const buckle = _m(_bx(0.052, 0.036, 0.026), strapMat);
    _ps(buckle, 0, sy, rad + 0.018);
    grp.add(strap, buckle);
  }
  parent.add(grp);
}

function tileBoxUVs(geometry, sx, sy, sz, tileMeters = 1.0) {
  const uv = geometry.attributes.uv;
  const faceDims = [
    [sz, sy],
    [sz, sy],
    [sx, sz],
    [sx, sz],
    [sx, sy],
    [sx, sy],
  ];
  for (let face = 0; face < 6; face += 1) {
    const [fw, fh] = faceDims[face];
    const su = Math.max(0.25, fw / tileMeters);
    const sv = Math.max(0.25, fh / tileMeters);
    for (let v = 0; v < 4; v += 1) {
      const idx = face * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
  return geometry;
}

// Builds a tapered 4-leg lattice steel electrical pylon with weathered reinforced-concrete footings,
// recessed chamfered grout pads, elastomeric sealant seams, galvanized stub-angle shoes, anchor bolts & pack-rust streaks.
export function createElectricalTower(x, baseY, z, height, accentHex, concreteTex = null, metalTex = null) {
  const group = _g();
  _ps(group, x, baseY, z);

  const steelMat = _mkM(0x4b5c70, 0.45, 0.72);
  const galvBaseMat = _sm({
    color: 0x5c6d7e,
    map: metalTex ? metalTex.map : null,
    roughnessMap: metalTex ? metalTex.roughnessMap : null,
    bumpMap: metalTex ? metalTex.bumpMap : null,
    bumpScale: 0.025,
    roughness: 0.46,
    metalness: 0.72,
  });
  const boltSteelMat = _mkM(0x7c8b99, 0.36, 0.84);
  const insulatorMat = _sm({
    color: 0xaad4e6,
    roughness: 0.18,
    metalness: 0.15,
    emissive: 0x102838,
    emissiveIntensity: 0.35,
  });
  // R05 Pillar 1: Weathered industrial reinforced-concrete pier material (matches facility precast concrete bucket -> 0 extra DCs!)
  const concretePierMat = _sm({
    color: 0x46525e,
    map: concreteTex ? concreteTex.map : null,
    roughnessMap: concreteTex ? concreteTex.roughnessMap : null,
    bumpMap: concreteTex ? concreteTex.bumpMap : null,
    bumpScale: 0.048,
    roughness: 0.90,
    metalness: 0.04,
    emissive: _cl(0x05090e),
    emissiveIntensity: 0.10,
  });
  const groutPadMat = _sm({
    color: 0x374049,
    map: concreteTex ? concreteTex.map : null,
    roughnessMap: concreteTex ? concreteTex.roughnessMap : null,
    bumpMap: concreteTex ? concreteTex.bumpMap : null,
    bumpScale: 0.048,
    roughness: 0.90,
    metalness: 0.04,
    emissive: _cl(0x05090e),
    emissiveIntensity: 0.10,
  });
  const rustStreakMat = _sm({
    color: 0x5d3622,
    map: concreteTex ? concreteTex.map : null,
    roughnessMap: concreteTex ? concreteTex.roughnessMap : null,
    bumpMap: concreteTex ? concreteTex.bumpMap : null,
    bumpScale: 0.048,
    roughness: 0.90,
    metalness: 0.04,
    emissive: _cl(0x05090e),
    emissiveIntensity: 0.10,
  });
  const sealantMat = _mkM(0x151a20, 0.88, 0.06);

  // 1. Stepped weathered reinforced-concrete foundation plinth + main pier + sloped water-shedding top cap!
  const footingPlinth = _m(_bb(4.12, 0.22, 4.12, 0.03, 2.2), concretePierMat);
  footingPlinth.position.y = 0.11;
  footingPlinth.castShadow = true;
  footingPlinth.receiveShadow = true;
  const footing = _m(_bb(3.78, 0.56, 3.78, 0.04, 2.2), concretePierMat);
  footing.position.y = 0.44;
  footing.castShadow = true;
  footing.receiveShadow = true;
  // Subtly sloped 4-sided pyramid-frustum water-shedding top cap
  const waterCapGeo = _cy(2.44, 2.66, 0.14, 4);
  waterCapGeo.rotateY(_PI / 4);
  const waterCap = _m(waterCapGeo, concretePierMat);
  waterCap.position.y = 0.74;
  waterCap.castShadow = true;
  waterCap.receiveShadow = true;
  group.add(footingPlinth, footing, waterCap);

  // 2. 4 smooth 16-segment tapered corner legs seated on grout pads, elastomeric seams,
  //    galvanized steel baseplates, gusseted stub-angle shoes & 4 protruding anchor bolts + hex nuts/washers per corner!
  const bOff = 1.55;
  const tOff = 0.62;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const legGeo = _cy(0.11, 0.16, 1, 10, true);
  const sealantGeo = _bx(0.68, 0.024, 0.68);
  const groutPadGeo = _bb(0.60, 0.072, 0.60, 0.016, 1.0);
  const footPlateGeo = _bb(0.50, 0.056, 0.50, 0.010, 1.0);
  const shoeCollarGeo = _bb(0.32, 0.12, 0.32, 0.012, 1.0);
  const gussetGeo = _bb(0.038, 0.24, 0.24, 0.006, 1.0);
  // R20 Priority #0: Sub-3cm baseplate washers/nuts/studs use lean 6-sided open prisms (reclaims ~1.6k tris across 2 towers!)
  const washerGeo = _cy(0.038, 0.040, 0.014, 6, true);
  const hexNutGeo = _cy(0.028, 0.028, 0.032, 6, true);
  const boltStudGeo = _cy(0.016, 0.016, 0.095, 6, true);

  for (const [sx, sz] of corners) {
    const cx = sx * bOff;
    const cz = sz * bOff;
    const start = _v3(cx, 0.85, cz);
    const end = _v3(sx * tOff, height, sz * tOff);
    const mid = start.clone().lerp(end, 0.5);
    const len = start.distanceTo(end);
    const leg = _m(legGeo, steelMat);
    leg.position.copy(mid);
    leg.scale.set(1, len, 1);
    leg.quaternion.setFromUnitVectors(_v3(0, 1, 0), end.clone().sub(start).normalize());

    // Elastomeric perimeter sealant seam + recessed chamfered cementitious grout pad
    const sealant = _m(sealantGeo, sealantMat);
    _ps(sealant, cx, 0.755, cz);
    const grout = _m(groutPadGeo, groutPadMat);
    _ps(grout, cx, 0.785, cz);

    // Heavy galvanized steel baseplate + stub-angle shoe collar + twin vertical gusset stiffeners
    const plate = _m(footPlateGeo, galvBaseMat);
    _ps(plate, cx, 0.845, cz);
    const shoe = _m(shoeCollarGeo, galvBaseMat);
    _ps(shoe, cx, 0.91, cz);
    const gussetX = _m(gussetGeo, galvBaseMat);
    _ps(gussetX, cx - sx * 0.06, 0.98, cz);
    const gussetZ = _m(gussetGeo, galvBaseMat);
    gussetZ.rotation.y = _PI / 2;
    _ps(gussetZ, cx, 0.98, cz - sz * 0.06);
    group.add(leg, sealant, grout, plate, shoe, gussetX, gussetZ);

    // 4 protruding threaded anchor bolts + washers + hex nuts at baseplate corners
    for (const bx of [-0.175, 0.175]) {
      for (const bz of [-0.175, 0.175]) {
        const ax = cx + bx;
        const az = cz + bz;
        const washer = _m(washerGeo, boltSteelMat);
        _ps(washer, ax, 0.878, az);
        const nut = _m(hexNutGeo, boltSteelMat);
        _ps(nut, ax, 0.898, az);
        const stud = _m(boltStudGeo, boltSteelMat);
        _ps(stud, ax, 0.916, az);
        group.add(washer, nut, stud);
      }
    }

    // Subtle vertical pack-rust runoff streaks staining damp concrete pier edges below each steel shoe!
    const rustSideX = _m(_bx(0.018, 0.44, 0.34), rustStreakMat);
    _ps(rustSideX, sx * 1.894, 0.48, cz * 0.96);
    const rustSideZ = _m(_bx(0.34, 0.44, 0.018), rustStreakMat);
    _ps(rustSideZ, cx * 0.96, 0.48, sz * 1.894);
    const rustRunCap = _m(_bx(0.18, 0.016, 0.42), rustStreakMat);
    _ps(rustRunCap, cx * 1.07, 0.725, cz * 1.02);
    group.add(rustSideX, rustSideZ, rustRunCap);
  }

  // Horizontal rings & authentic diagonal steel X-bracing across all structural bays (R16: lean open distant struts > 10m up!)
  const tiers = 5;
  const braceGeo = new THREE.CylinderGeometry(0.036, 0.036, 1, 5, 1, true);
  const upAxis = _v3(0, 1, 0);
  const addStrut = (pA, pB) => {
    const d = pB.clone().sub(pA);
    const len = d.length();
    if (len < 0.05) return;
    const m = _m(braceGeo, steelMat);
    m.position.copy(pA).lerp(pB, 0.5);
    m.scale.set(1, len, 1);
    m.quaternion.setFromUnitVectors(upAxis, d.normalize());
    group.add(m);
  };
  for (let i = 1; i <= tiers; i += 1) {
    const frac = i / tiers;
    const prevFrac = (i - 1) / tiers;
    const y = 0.65 + frac * (height - 0.85);
    const prevY = 0.65 + prevFrac * (height - 0.85);
    const half = bOff + (tOff - bOff) * frac;
    const prevHalf = bOff + (tOff - bOff) * prevFrac;
    const span = half * 2;

    const beamX1 = _m(_bx(span, 0.12, 0.12), steelMat);
    _ps(beamX1, 0, y, half);
    const beamX2 = beamX1.clone();
    _ps(beamX2, 0, y, -half);
    const beamZ1 = _m(_bx(0.12, 0.12, span), steelMat);
    _ps(beamZ1, half, y, 0);
    const beamZ2 = beamZ1.clone();
    _ps(beamZ2, -half, y, 0);
    group.add(beamX1, beamX2, beamZ1, beamZ2);

    // Diagonal X-bracing on all 4 lattice faces for lower 3 bays (visible silhouette from afar!)
    if (i <= 3) {
      for (const s of [-1, 1]) {
        addStrut(_v3(-prevHalf, prevY, s * prevHalf), _v3(half, y, s * half));
        addStrut(_v3(prevHalf, prevY, s * prevHalf), _v3(-half, y, s * half));
        addStrut(_v3(s * prevHalf, prevY, -prevHalf), _v3(s * half, y, half));
        addStrut(_v3(s * prevHalf, prevY, prevHalf), _v3(s * half, y, -half));
      }
    }
  }

  // Maintenance climbing ladder ascending south leg flank
  const ladderBotZ = bOff + 0.12;
  const ladderTopZ = tOff + 0.12;
  for (const lx of [-0.20, 0.20]) {
    addStrut(_v3(lx, 0.72, ladderBotZ), _v3(lx, height * 0.68, ladderTopZ));
  }
  const rungCount = 14;
  const rungGeo = _cy(0.016, 0.016, 0.42, 5, true, 'z');
  for (let r = 1; r < rungCount; r += 1) {
    const f = r / rungCount;
    const ry = 0.72 + f * (height * 0.68 - 0.72);
    const rz = ladderBotZ + (ladderTopZ - ladderBotZ) * f;
    const rung = _m(rungGeo, steelMat);
    _ps(rung, 0, ry, rz);
    group.add(rung);
  }

  // Twin cross-arms with glazed ceramic disc insulators (R20: lean radial count 12-16m overhead, >50m from spawn!)
  const armHeights = [height * 0.68, height * 0.88];
  const discGeo = _cy(0.20, 0.22, 0.075, 6);
  const rodGeo = _cy(0.04, 0.04, 0.92, 5, true);
  for (const ay of armHeights) {
    const arm = _m(_bb(6.8, 0.22, 0.26, 0.02, 1.2), steelMat);
    _ps(arm, 0, ay, 0);
    group.add(arm);

    for (const ix of [-3.0, -1.9, 1.9, 3.0]) {
      const rod = _m(rodGeo, steelMat);
      _ps(rod, ix, ay - 0.5, 0);
      group.add(rod);
      for (let d = 0; d < 4; d += 1) {
        const disc = _m(discGeo, insulatorMat);
        _ps(disc, ix, ay - 0.25 - d * 0.18, 0);
        group.add(disc);
      }
    }
  }

  // Top lightning mast & caged status beacon (18m overhead)
  const mast = _m(new THREE.CylinderGeometry(0.045, 0.09, 2.2, 8, 1, true), steelMat);
  mast.position.y = height + 1.1;
  const beaconMat = _sm({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 2.0,
  });
  const beacon = _m(_sp(0.24, 10, 8), beaconMat);
  beacon.position.y = height + 2.2;
  const beaconCage = _m(_tor(0.29, 0.02, 5, 12), steelMat);
  beaconCage.position.y = height + 2.2;
  group.add(mast, beacon, beaconCage);

  return { group, beaconMat };
}

let sharedWindCableMat = null;

// Builds a draped catenary power cable connecting two world coordinates (all cables share 1 wind-sway material & batch into 1 DC!).
export function createCatenaryCable(p1, p2, sag = 1.8, radius = 0.045, windShared = null) {
  const pts = [];
  const segs = 20;
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs;
    const x = p1.x + (p2.x - p1.x) * t;
    const z = p1.z + (p2.z - p1.z) * t;
    const y = p1.y + (p2.y - p1.y) * t - Math.sin(t * _PI) * sag;
    pts.push(_v3(x, y, z));
  }
  const curve = _crv(pts);
  const geo = _tub(curve, segs, radius, 6, false);
  let mat;
  if (windShared) {
    if (!sharedWindCableMat || sharedWindCableMat.userData._windRef !== windShared) {
      sharedWindCableMat = _mkM(0x1b2430, 0.65, 0.45);
      sharedWindCableMat.userData.dynamicMat = true;
      sharedWindCableMat.userData._windRef = windShared;
      sharedWindCableMat.onBeforeCompile = (shader) => {
        shader.uniforms.uTime = windShared.timeUniform;
        shader.uniforms.uWind = windShared.windUniform;
        shader.vertexShader = shader.vertexShader
          .replace(
            '#include <common>',
            `#include <common>
            uniform float uTime;
            uniform vec2 uWind;`
          )
          .replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float cableMid = sin(uv.x * 3.14159);
            float windMag = length(uWind);
            vec2 windDir = uWind / max(0.001, windMag);
            float gustWave = sin(uTime * 1.75 + position.x * 0.11 + position.z * 0.11) * 0.65 + 0.35;
            float sway = gustWave * cableMid * (0.09 + windMag * 0.095);
            transformed.x += sway * windDir.x;
            transformed.z += sway * (0.65 + abs(windDir.y) * 0.5);
            transformed.y -= abs(sway) * 0.16;`
          );
      };
      sharedWindCableMat.customProgramCacheKey = () => 'catenary_wind_sway_v1';
    }
    mat = sharedWindCableMat;
  } else {
    mat = _mkM(0x1b2430, 0.65, 0.45);
  }
  return _m(geo, mat);
}

// Smooth LatheGeometry helper for corrugated porcelain HV insulator bushings (zero degenerate inner-neck bands!)
function createPorcelainBushingGeometry(height = 1.12, radialSegs = 10) {
  const pts = [_v2(0.145, 0), _v2(0.13, 0.08)];
  const sheds = 5, span = height - 0.22;
  for (let i = 0; i < sheds; i += 1) {
    const t0 = 0.1 + (i / sheds) * span, tMid = t0 + span / (sheds * 2), t1 = t0 + span / sheds;
    const baseR = 0.115 - (i / sheds) * 0.032;
    if (i === 0) pts.push(_v2(baseR * 0.72, t0));
    pts.push(_v2(baseR * 1.48, tMid - 0.02), _v2(baseR * 1.42, tMid + 0.02), _v2(baseR * 0.71, t1));
  }
  pts.push(_v2(0.062, height - 0.08), _v2(0.035, height), _v2(0.0, height));
  return _lth(pts, radialSegs);
}

// Smooth ergonomic knurled T-handle grip LatheGeometry for switchgear throw levers (lean 14-seg smooth profile!)
function createSmoothLeverGripGeometry(halfLen = 0.17, radius = 0.056, radialSegs = 14) {
  const pts = [
    _v2(0.0, -halfLen),
    _v2(radius * 0.76, -halfLen),
    _v2(radius * 1.02, -halfLen + 0.026),
  ];
  const steps = 6;
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const y = -halfLen + 0.045 + f * (halfLen * 2 - 0.09);
    const swell = 1.0 + Math.sin(f * _PI) * 0.08 + (i % 2 === 0 ? 0.035 : -0.02);
    pts.push(_v2(radius * swell, y));
  }
  pts.push(_v2(radius * 1.02, halfLen - 0.026), _v2(radius * 0.76, halfLen), _v2(0.0, halfLen));
  const geo = _lth(pts, radialSegs);
  geo.rotateX(_PI / 2); // Align horizontal grip bar along Z axis
  return geo;
}

// Smooth LatheGeometry helper for stout 13.8kV low-voltage porcelain bushings (wider skirt, 3 sheds)
function createLowVoltageBushingGeometry(height = 0.56, radialSegs = 8) {
  const pts = [_v2(0.125, 0), _v2(0.118, 0.06)];
  const sheds = 3, span = height - 0.16;
  for (let i = 0; i < sheds; i += 1) {
    const t0 = 0.07 + (i / sheds) * span, tMid = t0 + span / (sheds * 2), t1 = t0 + span / sheds;
    const baseR = 0.105 - (i / sheds) * 0.018;
    if (i === 0) pts.push(_v2(baseR * 0.78, t0));
    pts.push(_v2(baseR * 1.38, tMid - 0.015), _v2(baseR * 1.32, tMid + 0.015), _v2(baseR * 0.77, t1));
  }
  pts.push(_v2(0.068, height - 0.06), _v2(0.048, height), _v2(0.0, height));
  return _lth(pts, radialSegs);
}

// Cached static gauge faces & weathered aluminum equipment placards (shared across all transformers/pumps -> minimal DCs!)
let sharedTransformerOilGaugeTex = null;
let sharedTransformerOtiGaugeTex = null;
let sharedPumpBarGaugeTex = null;
let sharedTransformerPlacardMat = null;
let sharedPumpPlacardMat = null;

function getSharedTransformerOtiGaugeTexture() {
  if (sharedTransformerOtiGaugeTex) return sharedTransformerOtiGaugeTex;
  sharedTransformerOtiGaugeTex = createR14SignTex(256, 256, [212, 218, 224], (c, w, h) => {
    const x = w / 2, y = h / 2, a0 = 2.3562, sw = 4.7124;
    const ln = (a, b, d, e, col, lw) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); };
    const ar = (r, s, e, col, lw, f) => { c.beginPath(); c.arc(x, y, r, s, e); if (f) { c.fillStyle = col; c.fill(); } else { c.strokeStyle = col; c.lineWidth = lw; c.stroke(); } };
    ar(122, 0, 6.283, '#d4dae0', 0, 1); ar(118, 0, 6.283, '#25303c', 6); ar(94, a0 + sw * (95 / 120), a0 + sw, '#c42c24', 10);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let d = 0; d <= 120; d += 10) {
      const a = a0 + sw * (d / 120), cs = Math.cos(a), sn = Math.sin(a), mj = d % 20 === 0, col = d >= 100 ? '#a8221c' : '#1b242e';
      ln(x + cs * (mj ? 82 : 90), y + sn * (mj ? 82 : 90), x + cs * 104, y + sn * 104, col, mj ? 4 : 2);
      if (mj) { c.fillStyle = col; c.font = '800 18px monospace'; c.fillText(d, x + cs * 65, y + sn * 65); }
    }
    c.fillStyle = '#1b242e'; c.font = '800 15px monospace'; c.fillText('OIL TEMP', x, y + 44);
    c.fillStyle = '#485664'; c.font = '700 13px monospace'; c.fillText('OTI · °C', x, y + 64);
    c.lineCap = 'round';
    const aM = a0 + sw * (86 / 120), aC = a0 + sw * (68 / 120);
    ln(x, y, x + Math.cos(aM) * 86, y + Math.sin(aM) * 86, '#cf2a22', 4);
    ln(x - Math.cos(aC) * 18, y - Math.sin(aC) * 18, x + Math.cos(aC) * 90, y + Math.sin(aC) * 90, '#12171d', 5.5);
    ar(10, 0, 6.283, '#1d2630', 0, 1);
  });
  return sharedTransformerOtiGaugeTex;
}

function createSurgeArresterGeometry(h = 0.88, s = 7) {
  const p = [[0.088, 0], [0.088, 0.05], [0.056, 0.08]];
  for (let i = 0; i < 6; i += 1) {
    const t0 = 0.08 + (i / 6) * (h - 0.16), t1 = 0.08 + ((i + 1) / 6) * (h - 0.16);
    p.push([0.098, (t0 + t1) * 0.5], [0.056, t1]);
  }
  p.push([0.068, h - 0.04], [0.068, h], [0, h]);
  return _lth(p.map(([r, y]) => _v2(r, y)), s);
}

// High-voltage 115kV hydroelectric transformer dressing:
// - Hollow concrete oil containment curb filled flush with washed coarse crushed-stone fire-quenching gravel
// - Smooth 32-seg conservator drum with domed caps, oil sight gauge & hanging transparent Silica Gel Breather
//   (clear glass cylinder + deep cobalt-blue active silica gel core + bottom transparent oil-seal cup)
// - Front-right weatherproof Marshalling Box (EPDM door gasket, T-handle latch, twin armored temperature capillaries)
// - 3 tall 115kV HV porcelain bushings with upward-arching flexible braided copper jumper clamps
// Shared R09 bare woven copper grounding braid strap & bolted concrete floor grounding lug helper (0 extra DCs!)
function addCopperGroundBraid(parent, pts, copperMat, brassMat, steelMat) {
  const curve = _crv(pts);
  const braid = _m(_tub(curve, 4, 0.017, 4, false), copperMat);
  const topPt = pts[0];
  const botPt = pts[pts.length - 1];
  const topLug = _m(_bx(0.068, 0.068, 0.044), copperMat);
  topLug.position.copy(topPt);
  const floorBus = _m(_bx(0.14, 0.020, 0.09), copperMat);
  _ps(floorBus, botPt.x, botPt.y + 0.010, botPt.z);
  const rodClamp = _m(_bx(0.032, 0.036, 0.032), brassMat);
  _ps(rodClamp, botPt.x, botPt.y + 0.028, botPt.z);
  parent.add(braid, topLug, floorBus, rodClamp);
  for (const sx of [-0.046, 0.046]) {
    const anc = _m(_bx(0.016, 0.024, 0.016), steelMat);
    _ps(anc, botPt.x + sx, botPt.y + 0.020, botPt.z);
    parent.add(anc);
  }
}

//   + 3 opposing stout 13.8kV LV porcelain bushings with brass spade terminals!
export function createTransformerProp(box, metalTex, hazardTex) {
  const group = _g();
  const cx = (box.minX + box.maxX) * 0.5;
  const cz = (box.minZ + box.maxZ) * 0.5;
  const w = box.maxX - box.minX;
  const h = box.maxY - box.minY;
  const d = box.maxZ - box.minZ;
  _ps(group, cx, box.minY, cz);

  const tankMat = _sm({
    color: 0x4f6478,
    map: metalTex.map,
    roughnessMap: metalTex.roughnessMap,
    bumpMap: metalTex.bumpMap,
    bumpScale: 0.035,
    roughness: 0.50,
    metalness: 0.66,
  });
  const finMat = _mkM(0x394b5e, 0.48, 0.72);
  const darkTrimMat = _mkM(0x1e2732, 0.48, 0.72);
  const rubberMat = _mkM(0x11151b, 0.88, 0.05);
  const ceramicMat = _mkM(0x8fb5c8, 0.18, 0.14);
  const lvCeramicMat = _mkM(0x6f5140, 0.18, 0.14);
  const brassMat = _mkM(0xc99c4a, 0.30, 0.88);
  const copperMat = _mkM(0xb86d3c, 0.32, 0.88);
  const plateSteel = _mkM(0x8698aa, 0.30, 0.85);
  const hazardMat = _sm({ map: hazardTex, roughness: 0.60, metalness: 0.10 });

  // 1. Concrete oil-containment pit curb (4 perimeter walls + washed crushed-stone fire-quenching gravel bed!)
  const curbW = w + 0.24;
  const curbD = d + 0.24;
  const curbH = 0.28;
  const wallT = 0.16;
  const curbN = _m(_bb(curbW, curbH, wallT, 0.02, 1.0), hazardMat);
  _ps(curbN, 0, curbH * 0.5, -curbD * 0.5 + wallT * 0.5);
  const curbS = curbN.clone();
  curbS.position.z = curbD * 0.5 - wallT * 0.5;
  const curbWWall = _m(_bb(wallT, curbH, curbD - wallT * 2, 0.02, 1.0), hazardMat);
  _ps(curbWWall, -curbW * 0.5 + wallT * 0.5, curbH * 0.5, 0);
  const curbEWall = curbWWall.clone();
  curbEWall.position.x = curbW * 0.5 - wallT * 0.5;
  group.add(curbN, curbS, curbWWall, curbEWall);

  // Fire-quenching coarse washed crushed gravel layer fitted flush inside the concrete containment curb
  const gravelTex = createCrushedGravelTextures();
  const gravelMat = _sm({
    color: 0x8a8278,
    map: gravelTex.map,
    roughnessMap: gravelTex.roughnessMap,
    bumpMap: gravelTex.bumpMap,
    bumpScale: 0.075,
    roughness: 0.94,
    metalness: 0.02,
  });
  const gravelBed = _m(
    tileBoxUVs(_bx(curbW - wallT * 1.8, 0.21, curbD - wallT * 1.8), curbW - wallT * 1.8, 0.21, curbD - wallT * 1.8, 1.15),
    gravelMat
  );
  gravelBed.position.y = 0.105;
  gravelBed.receiveShadow = true;
  _sr(gravelBed);
  group.add(gravelBed);

  // Steel I-beam rail sleepers seating the transformer oil tank slightly above the crushed gravel pit
  for (const rz of [-d * 0.28, d * 0.28]) {
    const sleeper = _m(_bx(w * 0.88, 0.08, 0.16), darkTrimMat);
    _ps(sleeper, 0, 0.22, rz);
    group.add(sleeper);
  }

  // 2. Armored oil tank + bolted lid flange
  const tankH = h * 0.72;
  const tank = _m(_bb(w * 0.84, tankH, d * 0.82, 0.06, 2.2), tankMat);
  tank.position.y = 0.24 + tankH * 0.5;
  tank.castShadow = true;
  tank.receiveShadow = true;
  const lidFlange = _m(_bb(w * 0.90, 0.12, d * 0.88, 0.025, 2.2), finMat);
  lidFlange.position.y = 0.24 + tankH;
  group.add(tank, lidFlange);

  // Cooling radiator fins + upper/lower manifold collector pipes + R16 Pillar 2A butterfly isolation valves along both X flanks
  const v3 = (x, y, z) => _v3(x, y, z);
  const bx = (a, b, c) => _bx(a, b, c);
  const cy = (r1, r2, h, s, o = false) => new THREE.CylinderGeometry(r1, r2, h, s, 1, o);
  const valveRedMat = _mkM(0xc82a22, 0.48, 0.72);
  const bfCollarGeo = cy(0.112, 0.112, 0.085, 6, true); bfCollarGeo.rotateZ(_PI / 2);
  const bfDetentGeo = bx(0.022, 0.095, 0.12), bfLeverGeo = bx(0.028, 0.24, 0.028);
  const bfGroup = _g(); bfGroup.name = 'tx_radiator_butterfly_valves';
  for (const side of [-1, 1]) {
    for (const my of [0.24 + tankH * 0.24, 0.24 + tankH * 0.78]) {
      addPart(group, cy(0.08, 0.08, d * 0.72, 8, true), finMat, side * w * 0.45, my, 0, _PI / 2);
      for (const vz of [-d * 0.22, d * 0.22]) {
        addPart(bfGroup, bfCollarGeo, darkTrimMat, side * w * 0.435, my, vz);
        addPart(bfGroup, bfDetentGeo, plateSteel, side * (w * 0.485), my + 0.04, vz);
        addPart(bfGroup, bfLeverGeo, valveRedMat, side * (w * 0.505), my + 0.11, vz + 0.02, 0.34, 0, -side * 0.14);
      }
    }
  }
  group.add(bfGroup);
  for (let i = -3; i <= 3; i += 1) {
    const fz = i * (d * 0.105);
    const finL = _m(_bx(0.32, tankH * 0.76, 0.075), finMat);
    _ps(finL, -w * 0.46, 0.24 + tankH * 0.51, fz);
    const finR = finL.clone();
    finR.position.x = w * 0.46;
    group.add(finL, finR);
  }

  // 3. Smooth cylindrical oil conservator drum + Buchholz relay + Oil sight gauge
  const drumR = 0.42;
  const drumLen = w * 0.66;
  const drumY = 0.24 + tankH + 0.76;
  const drumZ = -d * 0.08;
  const drum = _m(_cy(drumR, drumR, drumLen, 14, true), tankMat);
  drum.rotation.z = _PI / 2;
  _ps(drum, 0, drumY, drumZ);
  group.add(drum);

  const capGeo = _sp(drumR, 12, 6, 0, _PI * 2, 0, _PI * 0.5);
  for (const sx of [-1, 1]) {
    const cap = _m(capGeo, tankMat);
    cap.rotation.z = -sx * (_PI / 2);
    cap.scale.set(1, 0.42, 1);
    _ps(cap, sx * drumLen * 0.5, drumY, drumZ);
    const band = _m(_tor(drumR + 0.012, 0.024, 4, 12), finMat);
    band.rotation.y = _PI / 2;
    _ps(band, sx * drumLen * 0.32, drumY, drumZ);
    const leg = _m(_bx(0.12, 0.70, 0.14), finMat);
    _ps(leg, sx * drumLen * 0.32, 0.24 + tankH + 0.36, drumZ);
    group.add(cap, band, leg);
  }
  const relayPipe = _m(cy(0.065, 0.065, 0.64, 8, true), finMat);
  relayPipe.position.set(0, 0.24 + tankH + 0.36, drumZ + 0.12); relayPipe.rotation.x = 0.26;
  // R16 Pillar 2A: Inline cast-iron Buchholz Gas-Actuated Protection Relay bolted on inclined conservator pipe
  const bg = _g(); bg.name = 'tx_buchholz_relay';
  bg.position.set(0, 0.24 + tankH + 0.37, drumZ + 0.125); bg.rotation.x = 0.26;
  addPart(bg, cy(0.115, 0.115, 0.24, 10), finMat, 0, 0, 0);
  const bfFlG = cy(0.145, 0.145, 0.032, 10);
  for (const fy of [-0.125, 0.125]) addPart(bg, bfFlG, darkTrimMat, 0, fy, 0);
  addPart(bg, _bb(0.16, 0.14, 0.14, 0.014, 1), darkTrimMat, 0, 0.01, 0.08);
  addPart(bg, cy(0.044, 0.044, 0.02, 10), plateSteel, 0, 0.01, 0.148, _PI / 2);
  addPart(bg, cy(0.032, 0.032, 0.024, 10), brassMat, 0, 0.01, 0.152, _PI / 2);
  addPart(bg, cy(0.018, 0.022, 0.085, 8), brassMat, 0.04, 0.1, 0.08);
  addPart(bg, bx(0.056, 0.016, 0.016), brassMat, 0.04, 0.145, 0.08);
  bg.add(_m(_tub(_crv([v3(-0.085, 0.01, 0.075), v3(-0.19, -0.06, 0.09), v3(-0.22, -0.28, 0.06)]), 6, 0.014, 5, false), plateSteel));
  group.add(bg);
  if (!sharedTransformerOilGaugeTex) {
    const oilGauge = createLiveAnalogGauge({ label: 'OIL LVL', unit: '°C', maxVal: 100, accent: '#e5a938', dangerStart: 0.78 });
    oilGauge.update(0.66, true);
    sharedTransformerOilGaugeTex = oilGauge.texture;
  }
  // R09 Pillar 2: Brass-bezel oil-level sight-glass gauge dial mounted cleanly on conservator tank end-cap!
  const sgX = drumLen * 0.5 + drumR * 0.42;
  const sgBody = _m(new THREE.CylinderGeometry(0.186, 0.194, 0.055, 10, 1, true), brassMat);
  sgBody.rotation.z = _PI / 2;
  _ps(sgBody, sgX - 0.012, drumY, drumZ);
  const sgBezel = _m(_tor(0.174, 0.019, 4, 10), brassMat);
  sgBezel.rotation.y = _PI / 2;
  _ps(sgBezel, sgX + 0.018, drumY, drumZ);
  for (let sb = 0; sb < 4; sb += 1) {
    const a = (sb / 4) * _PI * 2 + _PI * 0.25;
    const screw = _m(_bx(0.018, 0.016, 0.016), plateSteel);
    _ps(screw, sgX + 0.024, drumY + Math.sin(a) * 0.174, drumZ + Math.cos(a) * 0.174);
    group.add(screw);
  }
  const sightFaceMat = _bm({ map: sharedTransformerOilGaugeTex });
  _sr(sightFaceMat);
  const sightFace = _m(_ci(0.160, 14), sightFaceMat);
  _ps(sightFace, sgX + 0.022, drumY, drumZ);
  sightFace.rotation.y = _PI / 2;
  group.add(relayPipe, sgBody, sgBezel, sightFace);

  // 4. Hanging Transparent Silica Gel Breather (硅胶吸湿呼吸器) plumbed down from conservator end!
  const breatherX = w * 0.46;
  const breatherZ = -d * 0.34;
  const breatherTopY = 0.24 + tankH * 0.72;
  const breatherPipeCurve = _crv([
    _v3(drumLen * 0.42, drumY - drumR * 0.85, drumZ),
    _v3(drumLen * 0.54, drumY - 0.55, drumZ - 0.18),
    _v3(breatherX, 0.24 + tankH + 0.12, breatherZ),
    _v3(breatherX, breatherTopY + 0.06, breatherZ),
  ]);
  const breatherPipe = _m(_tub(breatherPipeCurve, 8, 0.022, 5, false), plateSteel);
  const breatherTopCap = _m(_cy(0.095, 0.098, 0.055, 8), finMat);
  _ps(breatherTopCap, breatherX, breatherTopY, breatherZ);
  const breatherBotCollar = _m(_cy(0.092, 0.088, 0.042, 8), finMat);
  _ps(breatherBotCollar, breatherX, breatherTopY - 0.38, breatherZ);
  // Active deep cobalt-blue silica gel desiccant beads core + damp violet bottom band
  const silicaBlueMat = _mkM(0x1646b8, 0.48, 0.08);
  const silicaDampMat = _mkM(0x5c3688, 0.52, 0.06);
  const silicaCore = _m(_cy(0.066, 0.066, 0.27, 8), silicaBlueMat);
  _ps(silicaCore, breatherX, breatherTopY - 0.175, breatherZ);
  const silicaDampBand = _m(_cy(0.067, 0.065, 0.068, 8), silicaDampMat);
  _ps(silicaDampBand, breatherX, breatherTopY - 0.33, breatherZ);
  // Transparent borosilicate glass housing cylinder + bottom transparent oil-seal cup & amber oil pool!
  const breatherGlassMat = _sm({
    color: 0xd8eef8,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  _sr(breatherGlassMat);
  const breatherGlass = _m(_cy(0.086, 0.086, 0.36, 12), breatherGlassMat);
  _ps(breatherGlass, breatherX, breatherTopY - 0.19, breatherZ);
  const oilCupGlass = _m(_cy(0.072, 0.060, 0.11, 8), breatherGlassMat);
  _ps(oilCupGlass, breatherX, breatherTopY - 0.45, breatherZ);
  const sealOilMat = _mkM(0x9c681c, 0.14, 0.10);
  const sealOil = _m(_cy(0.058, 0.052, 0.055, 8), sealOilMat);
  _ps(sealOil, breatherX, breatherTopY - 0.47, breatherZ);
  group.add(breatherPipe, breatherTopCap, breatherBotCollar, silicaCore, silicaDampBand, breatherGlass, oilCupGlass, sealOil);
  // 3 stainless breather tie-rods around glass housing
  for (let tr = 0; tr < 3; tr += 1) {
    const a = (tr / 3) * _PI * 2;
    const rod = _m(_cy(0.006, 0.006, 0.40, 6), plateSteel);
    _ps(rod, breatherX + Math.cos(a) * 0.090, breatherTopY - 0.19, breatherZ + Math.sin(a) * 0.090);
    group.add(rod);
  }

  // 5. Three 115kV HV porcelain bushings + upward-curved flexible braided copper jumper clamps!
  const bushingGeo = createPorcelainBushingGeometry(1.18, 10);
  for (const bx of [-w * 0.24, 0, w * 0.24]) {
    const bGrp = _g();
    _ps(bGrp, bx, 0.24 + tankH + 0.04, d * 0.25);
    bGrp.rotation.x = 0.14;
    const ceramic = _m(bushingGeo, ceramicMat);
    const termStem = _m(_cy(0.022, 0.026, 0.18, 6, true), brassMat);
    termStem.position.y = 1.24;
    const termCap = _m(_sp(0.048, 7, 5), brassMat);
    termCap.position.y = 1.33;
    // Bolted bronze terminal clamp & upward-arching flexible braided copper lead jumper!
    const clampBlock = _m(_bx(0.095, 0.056, 0.085), copperMat);
    _ps(clampBlock, 0, 1.37, 0.015);
    const jumperCurve = _crv([
      _v3(0, 1.38, 0.02),
      _v3(bx * 0.05, 1.62, 0.14),
      _v3(bx * 0.10, 1.78, 0.34),
      _v3(bx * 0.12, 1.74, 0.56),
    ]);
    const braidedJumper = _m(_tub(jumperCurve, 6, 0.020, 4, false), copperMat);
    const endLug = _m(_bx(0.065, 0.045, 0.09), brassMat);
    _ps(endLug, bx * 0.12, 1.74, 0.58);
    bGrp.add(ceramic, termStem, termCap, clampBlock, braidedJumper, endLug);
    group.add(bGrp);
  }

  // 6. Three opposing stout 13.8kV Low-Voltage porcelain bushings (opposite side of tank lid!)
  const lvBushingGeo = createLowVoltageBushingGeometry(0.56, 8);
  for (const bx of [-w * 0.22, 0, w * 0.22]) {
    const lvGrp = _g();
    _ps(lvGrp, bx, 0.24 + tankH + 0.04, -d * 0.33);
    lvGrp.rotation.x = -0.22;
    const lvCeramic = _m(lvBushingGeo, lvCeramicMat);
    const lvFlange = _m(_cy(0.145, 0.155, 0.055, 8, true), finMat);
    lvFlange.position.y = 0.028;
    const lvPalm = _m(_bx(0.085, 0.14, 0.026), brassMat);
    _ps(lvPalm, 0, 0.61, 0);
    lvGrp.add(lvCeramic, lvFlange, lvPalm);
    group.add(lvGrp);
  }

  // 7. Front-right weatherproof Marshalling Box (端子控制箱) w/ EPDM gasket, door latch & capillary tubes!
  const mbX = w * 0.22;
  const mbY = 0.24 + tankH * 0.44;
  const mbZ = d * 0.455;
  // Standoff mounting brackets anchoring Marshalling Box to oil tank front wall
  for (const by of [-0.30, 0.30]) {
    const brk = _m(_bx(0.56, 0.06, 0.10), finMat);
    _ps(brk, mbX, mbY + by, d * 0.42);
    group.add(brk);
  }
  const mbBody = _m(_bb(0.66, 0.84, 0.26, 0.018, 1.2), finMat);
  _ps(mbBody, mbX, mbY, mbZ + 0.10);
  const mbRainHood = _m(_bb(0.70, 0.05, 0.32, 0.008, 1), darkTrimMat);
  _ps(mbRainHood, mbX, mbY + 0.435, mbZ + 0.11);
  mbRainHood.rotation.x = 0.14;
  // Recessed black EPDM weatherproof perimeter gasket around hinged door
  const mbGasket = _m(_bx(0.60, 0.78, 0.022), rubberMat);
  _ps(mbGasket, mbX, mbY, mbZ + 0.232);
  const mbDoor = _m(_bb(0.56, 0.74, 0.028, 0.008, 1), tankMat);
  _ps(mbDoor, mbX, mbY, mbZ + 0.246);
  // Stainless T-handle compression door latch + two door hinges + inspection viewport
  const mbLatchBase = _m(_bb(0.055, 0.11, 0.025, 0.005, 1), darkTrimMat);
  _ps(mbLatchBase, mbX + 0.21, mbY, mbZ + 0.265);
  const mbLatchBar = _m(_bb(0.085, 0.022, 0.022, 0.004, 1), plateSteel);
  _ps(mbLatchBar, mbX + 0.21, mbY, mbZ + 0.282);
  for (const hy of [-0.24, 0.24]) {
    const mbHinge = _m(_cy(0.014, 0.014, 0.09, 10), plateSteel);
    _ps(mbHinge, mbX - 0.285, mbY + hy, mbZ + 0.248);
    group.add(mbHinge);
  }
  const mbWindowFrame = _m(_bb(0.26, 0.16, 0.018, 0.004, 1), rubberMat);
  _ps(mbWindowFrame, mbX - 0.04, mbY + 0.16, mbZ + 0.260);
  const mbWindowPane = _m(_pl(0.22, 0.12), breatherGlassMat);
  _ps(mbWindowPane, mbX - 0.04, mbY + 0.16, mbZ + 0.271);
  // R05/R07: Bolted weathered aluminum voltage/spec placard on Zone A Marshalling Box door (+5mm proud)!
  if (!sharedTransformerPlacardMat) {
    const txPlacardTex = createEquipmentPlacardTexture({
      header: 'HELIOS-07 // HV SUBSTATION',
      line1: '110kV BUS-A // OIL-COOLED',
      line2: 'TX-A · 45 MVA · 50Hz · ONAN',
      accentHex: '#eab547',
      seedOffset: 971,
    });
    sharedTransformerPlacardMat = _sm({
      map: txPlacardTex,
      emissive: 0xffffff,
      emissiveMap: txPlacardTex,
      emissiveIntensity: 0.14,
      roughness: 0.56,
      metalness: 0.18,
    });
    _sr(sharedTransformerPlacardMat);
  }
  const mbPlacardBack = _m(_bb(0.40, 0.20, 0.012, 0.003, 1), darkTrimMat);
  _ps(mbPlacardBack, mbX - 0.04, mbY - 0.14, mbZ + 0.262);
  const mbPlacardFace = _m(_pl(0.38, 0.18), sharedTransformerPlacardMat);
  _ps(mbPlacardFace, mbX - 0.04, mbY - 0.14, mbZ + 0.273);
  _sr(mbPlacardFace);
  group.add(mbPlacardBack, mbPlacardFace);
  // Bottom brass cable gland fittings exiting marshalling box
  for (const gx of [-0.14, 0.0, 0.14]) {
    const gland = _m(_cy(0.022, 0.026, 0.07, 10), brassMat);
    _ps(gland, mbX + gx, mbY - 0.44, mbZ + 0.09);
    group.add(gland);
  }
  // Twin flexible armored oil-temp & winding-temp capillary lines snaking from Marshalling Box into tank pockets!
  for (let ci = 0; ci < 2; ci += 1) {
    const capCurve = _crv([
      _v3(mbX - 0.16 + ci * 0.16, mbY + 0.41, mbZ + 0.08),
      _v3(mbX - 0.20 + ci * 0.22, mbY + 0.62, mbZ + 0.04),
      _v3(mbX - 0.28 + ci * 0.28, 0.24 + tankH * 0.86, d * 0.425),
      _v3(mbX - 0.30 + ci * 0.30, 0.24 + tankH * 0.84, d * 0.39),
    ]);
    const capTube = _m(_tub(capCurve, 7, 0.012, 5, false), plateSteel);
    const pocketNut = _m(_cy(0.026, 0.026, 0.04, 6), brassMat);
    pocketNut.rotation.x = _PI / 2;
    _ps(pocketNut, mbX - 0.30 + ci * 0.30, 0.24 + tankH * 0.84, d * 0.415);
    group.add(capTube, pocketNut);
  }
  group.add(mbBody, mbRainHood, mbGasket, mbDoor, mbLatchBase, mbLatchBar, mbWindowFrame, mbWindowPane);

  // 8. Circular bolted tank inspection manway hatch, braided copper earth strap, side cooling fan cages & nameplate!
  const hatch = _m(_cy(0.32, 0.34, 0.07, 18), finMat);
  hatch.rotation.x = _PI / 2;
  _ps(hatch, -w * 0.18, 0.24 + tankH * 0.48, d * 0.42);
  group.add(hatch);
  const hexBoltGeo = _cy(0.022, 0.022, 0.032, 6);
  hexBoltGeo.rotateX(_PI / 2);
  for (let b = 0; b < 8; b += 1) {
    const a = (b / 8) * _PI * 2;
    const hb = _m(hexBoltGeo, plateSteel);
    _ps(hb, -w * 0.18 + Math.cos(a) * 0.26, 0.24 + tankH * 0.48 + Math.sin(a) * 0.26, d * 0.455);
    group.add(hb);
  }
  const specPlate = _m(_bb(0.48, 0.26, 0.024, 0.006, 1), plateSteel);
  _ps(specPlate, -w * 0.18, 0.24 + tankH * 0.80, d * 0.42);
  group.add(specPlate);
  // R09 Pillar 2: Bare woven copper grounding strap descending from transformer chassis over curb to bolted floor lug!
  addCopperGroundBraid(
    group,
    [
      _v3(w * 0.36, 0.50, d * 0.42),
      _v3(w * 0.36, 0.35, curbD * 0.5 + 0.02),
      _v3(w * 0.36, 0.14, curbD * 0.5 + 0.12),
      _v3(w * 0.36, 0.010, curbD * 0.5 + 0.20),
    ],
    copperMat,
    brassMat,
    plateSteel
  );

  // Twin lower radiator forced-air cooling fan cowls + wire cages on both X flanks
  for (const side of [-1, 1]) {
    for (const fz of [-d * 0.18, d * 0.18]) {
      const cowl = _m(_tor(0.24, 0.028, 5, 12), finMat);
      cowl.rotation.y = _PI / 2;
      _ps(cowl, side * (w * 0.54), 0.64, fz);
      const fanHub = _m(_cy(0.06, 0.06, 0.08, 12), plateSteel);
      fanHub.rotation.z = _PI / 2;
      _ps(fanHub, side * (w * 0.53), 0.64, fz);
      group.add(cowl, fanHub);
    }
  }

  // 9 & 10. R16 Pillar 2A: Front OTI Oil-Temp Dial Gauge (0-120°C) + 3 Porcelain Surge Arresters & copper ground leads!
  const otiG = _g();
  otiG.name = 'tx_oti_dial_gauge';
  const ox = w * 0.015, oy = 0.24 + tankH * 0.66, oz = d * 0.438;
  addPart(otiG, cy(0.145, 0.15, 0.068, 12), darkTrimMat, ox, oy, oz, _PI / 2);
  addPart(otiG, _tor(0.138, 0.016, 6, 14), plateSteel, ox, oy, oz + 0.034);
  const otiFaceM = _sm({ color: 0xffffff, map: getSharedTransformerOtiGaugeTexture(), roughness: 0.32, metalness: 0.1 });
  _sr(otiFaceM);
  addPart(otiG, _ci(0.128, 14), otiFaceM, ox, oy, oz + 0.038);
  otiG.add(_m(_tub(_crv([v3(ox, oy - 0.145, oz), v3(ox + 0.04, oy - 0.34, oz + 0.02), v3(ox - 0.02, oy - 0.52, d * 0.415)]), 6, 0.011, 5, false), plateSteel));
  addPart(otiG, cy(0.026, 0.026, 0.044, 6), brassMat, ox - 0.02, oy - 0.52, d * 0.415, _PI / 2);

  const arrG = _g();
  arrG.name = 'tx_surge_arresters';
  const ay = 0.24 + tankH * 0.9, az = d * 0.468;
  addPart(arrG, bx(w * 0.62, 0.075, 0.16), plateSteel, 0, ay, az);
  for (const sx of [-w * 0.24, w * 0.24]) addPart(arrG, bx(0.065, 0.34, 0.065), finMat, sx, ay - 0.14, az - 0.09, -0.52);
  const arrGeo = createSurgeArresterGeometry(0.86, 8);
  const arrCapGeo = cy(0.076, 0.082, 0.055, 8);
  const cntGeo = bx(0.09, 0.1, 0.08);
  const leadGeo = _tub(_crv([v3(0, 0.9, 0), v3(0, 1.04, -0.34), v3(0, 1.08, -0.68)]), 5, 0.015, 5, false);
  const gndGeo = cy(0.012, 0.012, ay - 0.34, 5, true);
  for (const ax of [-w * 0.24, 0, w * 0.24]) {
    const u = _g();
    u.name = 'tx_surge_arrester_unit'; u.position.set(ax, ay + 0.04, az); u.rotation.x = 0.14;
    u.add(_m(arrGeo, lvCeramicMat), _m(leadGeo, copperMat));
    addPart(u, arrCapGeo, plateSteel, 0, 0.88, 0);
    addPart(u, cntGeo, finMat, 0, -0.05, 0.02);
    arrG.add(u);
    addPart(arrG, gndGeo, copperMat, ax - (ax > 0 ? 0.42 : 0), (ay + 0.3) * 0.5, d * 0.426);
  }
  addPart(arrG, bx(w * 0.68, 0.026, 0.018), copperMat, 0.06, 0.46, d * 0.426);
  group.add(otiG, arrG);
  group.userData.txAuxHardware = { hasBuchholzRelay: true, butterflyValveCount: 8, hasOtiDialGauge: true, otiRangeC: [0, 120], surgeArresterCount: 3 };
  return group;
}

// Centrifugal drainage pump assembly for Zone B:
// - Rolled-lip dark steel oil catch drip pan (textured oily metallic bottom + raised walls + brass drain plug)
//   + twin C-channel skid rails with anchor bolts on chamfered concrete plinth
// - Smooth 32-seg motor, domed fan shroud, flanged bolted discharge riser + 90° cast-iron flanged suction elbow entering floor sump
// - NEMA 4X bolted explosion-proof marshalling/junction box on motor + TubeGeometry armored flexible metal conduit (LFMC) to floor
// - Analog discharge pressure gauge & smooth 28-seg spoked red gate valve handwheel!
export function createPumpProp(box, metalTex, hazardTex) {
  const group = _g();
  const cx = (box.minX + box.maxX) * 0.5;
  const cz = (box.minZ + box.maxZ) * 0.5;
  const w = box.maxX - box.minX;
  const d = box.maxZ - box.minZ;
  _ps(group, cx, box.minY, cz);

  const oilTex = createOilStainMetalTextures();

  const motorMat = _sm({
    color: 0x3b6978,
    map: metalTex.map,
    roughnessMap: metalTex.roughnessMap,
    bumpMap: metalTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.50,
    metalness: 0.66,
  });
  const pipeMat = _sm({
    color: 0x4c5d6d,
    map: metalTex.map,
    roughnessMap: metalTex.roughnessMap,
    bumpMap: metalTex.bumpMap,
    bumpScale: 0.032,
    roughness: 0.50,
    metalness: 0.66,
  });
  const castIronMat = _sm({
    color: 0x2a343f,
    map: metalTex.map,
    roughnessMap: metalTex.roughnessMap,
    bumpMap: metalTex.bumpMap,
    bumpScale: 0.04,
    roughness: 0.50,
    metalness: 0.66,
  });
  const oilPanInnerMat = _sm({
    color: 0xffffff,
    map: oilTex.map,
    roughnessMap: oilTex.roughnessMap,
    bumpMap: oilTex.bumpMap,
    bumpScale: 0.032,
    roughness: 0.85,
    metalness: 0.52,
  });
  const conduitMat = _mkM(0x1d242c, 0.52, 0.70);
  const valveMat = _mkM(0xc93b32, 0.38, 0.32);
  const brassMat = _mkM(0xc99c4a, 0.30, 0.86);
  const plinthMat = _sm({ map: hazardTex, roughness: 0.60, metalness: 0.10 });

  // 1. Chamfered concrete plinth + bolted C-channel steel skid rails + rolled-lip folded steel oil catch pan!
  const plinth = _m(_bb(w, 0.42, d, 0.035, 1.0), plinthMat);
  plinth.position.y = 0.21;
  group.add(plinth);

  const panW = w * 0.86;
  const panD = d * 0.78;
  const panY = 0.42;
  const panWallH = 0.095;
  const panWallT = 0.042;
  // Dark textured oil-stained inner catch pan bottom (eliminates bright untextured grey slab!)
  const panFloor = _m(
    _bx(panW - panWallT * 1.4, 0.022, panD - panWallT * 1.4),
    oilPanInnerMat
  );
  _ps(panFloor, 0, panY + 0.012, 0);
  panFloor.receiveShadow = true;
  _sr(panFloor);
  group.add(panFloor);

  // 4 folded vertical drip-pan side walls + outward rolled top rim lips
  const wallF = _m(_bx(panW, panWallH, panWallT), castIronMat);
  _ps(wallF, 0, panY + panWallH * 0.5, panD * 0.5 - panWallT * 0.5);
  const wallB = wallF.clone();
  wallB.position.z = -panD * 0.5 + panWallT * 0.5;
  const wallL = _m(_bx(panWallT, panWallH, panD - panWallT * 2), castIronMat);
  _ps(wallL, -panW * 0.5 + panWallT * 0.5, panY + panWallH * 0.5, 0);
  const wallR = wallL.clone();
  wallR.position.x = panW * 0.5 - panWallT * 0.5;
  // Rolled top flange lips catching subtle rim highlight
  const lipF = _m(_bx(panW + 0.04, 0.020, 0.064), castIronMat);
  _ps(lipF, 0, panY + panWallH + 0.004, panD * 0.5 - 0.006);
  const lipB = lipF.clone();
  lipB.position.z = -panD * 0.5 + 0.006;
  const lipL = _m(_bx(0.064, 0.020, panD + 0.04), castIronMat);
  _ps(lipL, -panW * 0.5 + 0.006, panY + panWallH + 0.004, 0);
  const lipR = lipL.clone();
  lipR.position.x = panW * 0.5 - 0.006;
  group.add(wallF, wallB, wallL, wallR, lipF, lipB, lipL, lipR);

  // Low-point threaded brass hex drain plug & boss on front-right drip-pan skirt
  const drainBoss = _m(_cy(0.044, 0.048, 0.045, 14), castIronMat);
  drainBoss.rotation.x = _PI / 2;
  _ps(drainBoss, panW * 0.36, panY + 0.046, panD * 0.5 + 0.015);
  const drainPlug = _m(_cy(0.032, 0.032, 0.055, 6), brassMat);
  drainPlug.rotation.x = _PI / 2;
  _ps(drainPlug, panW * 0.36, panY + 0.046, panD * 0.5 + 0.038);
  group.add(drainBoss, drainPlug);

  // Twin longitudinal C-channel steel base skid rails + bolted plinth anchor pads & hex anchor bolts!
  const anchorBoltGeo = _cy(0.022, 0.022, 0.065, 6);
  for (const rz of [-0.56, 0.56]) {
    const railWeb = _m(_bx(w * 0.88, 0.11, 0.18), castIronMat);
    _ps(railWeb, 0, panY + 0.072, rz);
    const railTopFlange = _m(_bx(w * 0.88, 0.026, 0.24), pipeMat);
    _ps(railTopFlange, 0, panY + 0.128, rz);
    group.add(railWeb, railTopFlange);
    for (const ax of [-w * 0.38, -w * 0.10, w * 0.22, w * 0.40]) {
      const tab = _m(_bx(0.15, 0.032, 0.28), castIronMat);
      _ps(tab, ax, panY + 0.028, rz);
      const aBolt = _m(anchorBoltGeo, brassMat);
      _ps(aBolt, ax, panY + 0.055, rz + (rz > 0 ? 0.095 : -0.095));
      group.add(tab, aBolt);
    }
  }

  // Floor sump collector well & bolted cast-iron flange receiving the 90° suction elbow (x = w*0.32 + 0.82, z = 0.22)
  const sumpX = w * 0.32 + 0.82;
  const sumpZ = 0.22;
  const sumpFrame = _m(_bb(0.92, 0.06, 0.92, 0.014, 1.2), castIronMat);
  _ps(sumpFrame, sumpX, 0.03, sumpZ);
  const sumpWellDark = _m(
    _bx(0.76, 0.065, 0.76),
    _mkM(0x090d12, 0.85, 0.2)
  );
  _ps(sumpWellDark, sumpX, 0.031, sumpZ);
  const floorSuctionFlange = _m(_cy(0.37, 0.39, 0.09, 24), castIronMat);
  _ps(floorSuctionFlange, sumpX, 0.085, sumpZ);
  group.add(sumpFrame, sumpWellDark, floorSuctionFlange);
  const sBoltGeo = _cy(0.022, 0.022, 0.13, 6);
  for (let b = 0; b < 8; b += 1) {
    const a = (b / 8) * _PI * 2;
    const sb = _m(sBoltGeo, brassMat);
    _ps(sb, sumpX + Math.cos(a) * 0.31, 0.10, sumpZ + Math.sin(a) * 0.31);
    group.add(sb);
  }

  // Floor conduit junction hub receiving the armored LFMC flexible power conduit
  const condFloorX = -w * 0.18;
  const condFloorZ = d * 0.5 + 0.24;
  const condFloorPlate = _m(_bb(0.24, 0.045, 0.24, 0.008, 1), castIronMat);
  _ps(condFloorPlate, condFloorX, 0.022, condFloorZ);
  const condFloorCollar = _m(_cy(0.062, 0.072, 0.12, 16), brassMat);
  _ps(condFloorCollar, condFloorX, 0.085, condFloorZ);
  group.add(condFloorPlate, condFloorCollar);

  // 2. Vibrating motor & volute assembly (vibrates while Power B active, stops smoothly on power cut!)
  const motorGrp = _g();
  motorGrp.userData.baseX = 0;
  motorGrp.userData.baseY = 0;

  // Smooth 24-segment cylindrical pump motor + domed rear cooling cowl + mounting feet
  const motorLen = w * 0.62;
  const motor = _m(_cy(0.76, 0.76, motorLen, 24), motorMat);
  motor.rotation.z = _PI / 2;
  _ps(motor, -w * 0.08, 1.25, 0);
  const rearCowl = _m(_sp(0.75, 20, 10, 0, _PI * 2, 0, _PI * 0.5), pipeMat);
  rearCowl.rotation.z = _PI / 2;
  rearCowl.scale.set(1, 0.48, 1);
  _ps(rearCowl, -w * 0.08 - motorLen * 0.5, 1.25, 0);
  const footL = _m(_bb(motorLen * 0.72, 0.16, 0.26, 0.02, 1.0), castIronMat);
  _ps(footL, -w * 0.08, 0.61, 0.56);
  const footR = footL.clone();
  footR.position.z = -0.56;
  motorGrp.add(motor, rearCowl, footL, footR);

  // Smooth 20-segment radial cooling ribs around motor
  for (let i = -3; i <= 3; i += 1) {
    const rib = _m(_cy(0.83, 0.83, 0.06, 20), pipeMat);
    rib.rotation.z = _PI / 2;
    _ps(rib, -w * 0.08 + i * 0.26, 1.25, 0);
    motorGrp.add(rib);
  }

  // 3. NEMA 4X Bolted Explosion-Proof Junction / Marshalling Box on motor + Armored LFMC Flexible Conduit!
  const jbx = -w * 0.18;
  const jby = 1.72;
  const jbz = 0.66;
  const jbNeck = _m(_cy(0.11, 0.14, 0.24, 16), castIronMat);
  jbNeck.rotation.x = _PI / 3;
  _ps(jbNeck, jbx, 1.62, 0.50);
  const jbBody = _m(_bb(0.42, 0.38, 0.24, 0.022, 1.0), castIronMat);
  _ps(jbBody, jbx, jby, jbz);
  const jbLid = _m(_bb(0.45, 0.41, 0.055, 0.014, 1.0), pipeMat);
  _ps(jbLid, jbx, jby, jbz + 0.13);
  // R05/R07: Bolted weathered aluminum spec placard mounted +5mm proud onto Zone B pump housing junction lid!
  if (!sharedPumpPlacardMat) {
    const pumpPlacardTex = createEquipmentPlacardTexture({
      header: 'HELIOS-07 // DRAINAGE BAY B',
      line1: 'SUMP PUMP H2O-04 // 380V 3-PH',
      line2: '185 kW · 1480 RPM · 12 BAR · IP66',
      accentHex: '#52d2f0',
      seedOffset: 983,
    });
    sharedPumpPlacardMat = _sm({
      map: pumpPlacardTex,
      emissive: 0xffffff,
      emissiveMap: pumpPlacardTex,
      emissiveIntensity: 0.16,
      roughness: 0.56,
      metalness: 0.18,
    });
    _sr(sharedPumpPlacardMat);
  }
  const pumpPlacardBack = _m(_bb(0.31, 0.16, 0.010, 0.002, 1), castIronMat);
  _ps(pumpPlacardBack, jbx, jby, jbz + 0.160);
  const pumpPlacardFace = _m(_pl(0.295, 0.145), sharedPumpPlacardMat);
  _ps(pumpPlacardFace, jbx, jby, jbz + 0.170);
  _sr(pumpPlacardFace);
  motorGrp.add(pumpPlacardBack, pumpPlacardFace);
  const jbBoltGeo = _cy(0.014, 0.014, 0.032, 6);
  jbBoltGeo.rotateX(_PI / 2);
  for (const [bxOff, byOff] of [
    [-0.17, 0.15], [0.0, 0.15], [0.17, 0.15],
    [-0.17, -0.15], [0.0, -0.15], [0.17, -0.15],
  ]) {
    const jBolt = _m(jbBoltGeo, brassMat);
    _ps(jBolt, jbx + bxOff, jby + byOff, jbz + 0.16);
    motorGrp.add(jBolt);
  }
  const jbGland = _m(_cy(0.052, 0.058, 0.095, 14), brassMat);
  _ps(jbGland, jbx, jby - 0.225, jbz + 0.02);
  // Smooth TubeGeometry Liquid-Tight Flexible Metal Conduit (LFMC) curving cleanly from gland to pump-room floor!
  const lfmcCurve = _crv([
    _v3(jbx, jby - 0.25, jbz + 0.02),
    _v3(jbx, 1.15, jbz + 0.18),
    _v3(jbx, 0.72, d * 0.5 + 0.20),
    _v3(jbx, 0.32, condFloorZ),
    _v3(jbx, 0.06, condFloorZ),
  ]);
  const lfmcTube = _m(_tub(lfmcCurve, 18, 0.038, 8, false), conduitMat);
  // Metal compression clamp collar & corrugated coupling sleeves along conduit run
  const lfmcClamp = _m(_cy(0.050, 0.050, 0.055, 14), brassMat);
  _ps(lfmcClamp, jbx, 0.72, d * 0.5 + 0.20);
  lfmcClamp.rotation.x = 0.35;
  motorGrp.add(jbNeck, jbBody, jbLid, jbGland, lfmcTube, lfmcClamp);

  // 4. Smooth 28-segment volute discharge casing, vertical flanged outlet pipe & 90° Cast-Iron Flanged Suction Elbow!
  const volute = _m(_cy(0.66, 0.66, 0.62, 28), pipeMat);
  _ps(volute, w * 0.32, 1.22, 0);
  const voluteFoot = _m(_bb(0.62, 0.36, 0.76, 0.02, 1), castIronMat);
  _ps(voluteFoot, w * 0.32, 0.72, 0);
  const riser = _m(_cy(0.27, 0.27, 1.9, 24), pipeMat);
  _ps(riser, w * 0.32, 2.05, 0);
  const flange = _m(_cy(0.41, 0.41, 0.11, 24), castIronMat);
  _ps(flange, w * 0.32, 2.25, 0);
  motorGrp.add(volute, voluteFoot, riser, flange);

  // Cast-iron flanged 90° curved Suction Elbow exiting volute intake face and plunging smoothly into floor sump!
  const suctionStartX = w * 0.32 + 0.34;
  const suctionStartY = 1.18;
  const suctionCurve = _crv([
    _v3(suctionStartX - 0.14, suctionStartY, sumpZ),
    _v3(suctionStartX + 0.16, suctionStartY, sumpZ),
    _v3(sumpX - 0.06, suctionStartY - 0.12, sumpZ),
    _v3(sumpX, suctionStartY - 0.42, sumpZ),
    _v3(sumpX, 0.08, sumpZ),
  ]);
  const suctionElbow = _m(_tub(suctionCurve, 16, 0.22, 14, false), castIronMat);
  // Bolted vertical cast-iron intake flange coupling onto volute eye (8 hex bolts!)
  const suctionFlange = _m(_cy(0.34, 0.34, 0.10, 16), castIronMat);
  suctionFlange.rotation.z = _PI / 2;
  _ps(suctionFlange, suctionStartX + 0.04, suctionStartY, sumpZ);
  motorGrp.add(suctionElbow, suctionFlange);
  const hBoltGeo = _cy(0.020, 0.020, 0.15, 6);
  hBoltGeo.rotateZ(_PI / 2);
  for (let b = 0; b < 8; b += 1) {
    const a = (b / 8) * _PI * 2;
    const hb = _m(hBoltGeo, brassMat);
    _ps(hb, suctionStartX + 0.04, suctionStartY + Math.cos(a) * 0.28, sumpZ + Math.sin(a) * 0.28);
    motorGrp.add(hb);
  }

  // Yellow safety shaft coupling guard + 8 discharge flange hex bolts + live BAR gauge!
  const couplingGuard = _m(_bb(0.38, 0.46, 0.46, 0.03, 1.0), plinthMat);
  _ps(couplingGuard, w * 0.14, 1.24, 0);
  motorGrp.add(couplingGuard);
  const fBoltGeo = _cy(0.024, 0.024, 0.17, 6);
  for (let b = 0; b < 8; b += 1) {
    const a = (b / 8) * _PI * 2;
    const fb = _m(fBoltGeo, brassMat);
    _ps(fb, w * 0.32 + Math.cos(a) * 0.34, 2.25, Math.sin(a) * 0.34);
    motorGrp.add(fb);
  }
  // Analog discharge BAR pressure gauge mounted off discharge riser (shared cached CanvasTexture!)
  if (!sharedPumpBarGaugeTex) {
    const barGauge = createLiveAnalogGauge({ label: 'HEAD', unit: 'BAR', maxVal: 16, accent: '#52d2f0', dangerStart: 0.80 });
    barGauge.update(0.68, true);
    sharedPumpBarGaugeTex = barGauge.texture;
  }
  const gStem = _m(_cy(0.024, 0.024, 0.26, 12), brassMat);
  gStem.rotation.x = _PI / 2;
  _ps(gStem, w * 0.32, 2.62, 0.34);
  const gCase = _m(_cy(0.14, 0.14, 0.07, 24), pipeMat);
  gCase.rotation.x = _PI / 2;
  _ps(gCase, w * 0.32, 2.62, 0.48);
  const gFace = _m(
    _ci(0.12, 24),
    _bm({ map: sharedPumpBarGaugeTex })
  );
  _ps(gFace, w * 0.32, 2.62, 0.518);
  motorGrp.add(gStem, gCase, gFace);

  // Smooth 28-segment spoked red handwheel gate valve + brass stem nut!
  const wheel = _m(_tor(0.32, 0.046, 14, 28), valveMat);
  _ps(wheel, w * 0.32, 1.75, 0.65);
  const spokeH = _m(_cy(0.024, 0.024, 0.6, 12), valveMat);
  spokeH.rotation.z = _PI / 2;
  _ps(spokeH, w * 0.32, 1.75, 0.65);
  const spokeV = _m(_cy(0.024, 0.024, 0.6, 12), valveMat);
  _ps(spokeV, w * 0.32, 1.75, 0.65);
  const wheelHub = _m(_cy(0.075, 0.075, 0.09, 16), brassMat);
  wheelHub.rotation.x = _PI / 2;
  _ps(wheelHub, w * 0.32, 1.75, 0.66);
  const stem = _m(_cy(0.048, 0.048, 0.55, 16), pipeMat);
  stem.rotation.x = _PI / 2;
  _ps(stem, w * 0.32, 1.75, 0.38);
  motorGrp.add(wheel, spokeH, spokeV, wheelHub, stem);

  // Batch all static motor/valve/junction-box/suction-elbow sub-meshes FIRST, then mark motorGrp dynamic!
  batchStaticLevelMeshes(motorGrp, []);
  motorGrp.userData.dynamic = true;
  _sr(motorGrp);
  group.add(motorGrp);

  // R08 Pillar 2: Removable canvas-textured insulated flange/valve tie-in blanket seated cleanly atop discharge riser!
  addInsulatedValveBlanket(group, w * 0.32, 2.94, 0, 0.39, 0.36, getSharedValveBlanketMat(), castIronMat);

  return { group, motorGrp };
}

// Triple bundled flanged water pipes for the 1.42m low-ceiling crouch gallery.
export function createLowCeilingPipeBundle(box, hazardTex) {
  const group = _g();
  const len = box.maxX - box.minX;
  const cx = (box.minX + box.maxX) * 0.5;
  const cz = (box.minZ + box.maxZ) * 0.5;
  _ps(group, cx, box.minY, cz);

  const pipeMat = _mkM(0x6f7f8f, 0.42, 0.72);
  const rustPipeMat = _mkM(0x8a6445, 0.58, 0.55);
  const hazardMat = _sm({ map: hazardTex, roughness: 0.55 });

  // Bottom low-clearance hazard bumper beam right at Y = box.minY (exact 1.42m clearance cue!)
  const bumper = _m(tileBoxUVs(_bx(len, 0.24, 0.26), len, 0.24, 0.26, 0.9), hazardMat);
  _ps(bumper, 0, 0.12, -(box.maxZ - box.minZ) * 0.5 + 0.14);
  group.add(bumper);

  // 3 parallel large flanged pipes spanning the alcove
  const pipeSpecs = [
    { z: -0.9, y: 0.62, r: 0.34, mat: pipeMat },
    { z: 0.0, y: 0.72, r: 0.42, mat: rustPipeMat },
    { z: 0.9, y: 0.58, r: 0.32, mat: pipeMat },
  ];
  for (const ps of pipeSpecs) {
    const cyl = _m(_cy(ps.r, ps.r, len, 24), ps.mat);
    cyl.rotation.z = _PI / 2;
    _ps(cyl, 0, ps.y, ps.z);
    group.add(cyl);

    for (let x = -len * 0.42; x <= len * 0.43; x += 3.2) {
      const ring = _m(_cy(ps.r + 0.08, ps.r + 0.08, 0.14, 24), pipeMat);
      ring.rotation.z = _PI / 2;
      _ps(ring, x, ps.y, ps.z);
      group.add(ring);
    }
  }

  // Ceiling hanger steel straps + Iter 28: Spoked red inline gate-valve on central main pipe!
  const strapMat = _mkM(0x2f3b48, 0.6, 0.65);
  for (let x = -len * 0.42; x <= len * 0.43; x += 3.2) {
    const strap = _m(_bx(0.16, 1.55, 2.7), strapMat);
    _ps(strap, x, 1.0, 0);
    group.add(strap);
  }
  const valveRed = _mkM(0xc93b32, 0.38, 0.32);
  const valveBrass = _mkM(0xc99c4a, 0.32, 0.84);
  const valveBonnet = _m(_cy(0.16, 0.22, 0.36, 20), strapMat);
  valveBonnet.rotation.x = _PI / 2;
  _ps(valveBonnet, -1.2, 0.72, 0.48);
  const valveStem = _m(_cy(0.036, 0.036, 0.36, 14), valveBrass);
  valveStem.rotation.x = _PI / 2;
  _ps(valveStem, -1.2, 0.72, 0.72);
  const valveWheel = _m(_tor(0.26, 0.036, 12, 24), valveRed);
  _ps(valveWheel, -1.2, 0.72, 0.88);
  const vSpoke1 = _m(_cy(0.018, 0.018, 0.50, 10), valveRed);
  _ps(vSpoke1, -1.2, 0.72, 0.88);
  const vSpoke2 = vSpoke1.clone();
  vSpoke2.rotation.z = _PI / 2;
  group.add(valveBonnet, valveStem, valveWheel, vSpoke1, vSpoke2);

  return group;
}

// Reusable R04 Industrial Infrastructure Helpers (Slotted Drainage Trench + RMC Conduit / NEMA 4X / Fire-Alarm Pull Station)
let sharedDrainGrateMat = null;
let sharedFireAlarmMat = null;
let sharedStaffGaugeMat = null;

function getSharedDrainGrateMat() {
  if (!sharedDrainGrateMat) {
    const tex = createDrainageGrateTextures();
    sharedDrainGrateMat = _sm({
      color: 0xffffff,
      map: tex.map,
      roughnessMap: tex.roughnessMap,
      bumpMap: tex.bumpMap,
      bumpScale: 0.045,
      roughness: 0.82,
      metalness: 0.62,
    });
    _sr(sharedDrainGrateMat);
  }
  return sharedDrainGrateMat;
}

function addSlottedDrainageTrench(parent, x1, z1, x2, z2, floorY, width = 0.36, curbMat, sumpMat) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.hypot(dx, dz);
  if (len < 0.2) return;
  const trenchGrp = _g();
  _ps(trenchGrp, (x1 + x2) * 0.5, floorY, (z1 + z2) * 0.5);
  trenchGrp.rotation.y = Math.atan2(dx, dz);
  _sr(trenchGrp);

  // Flush recessed outer steel/concrete trench lip + dark wet sump recess + ductile-iron slotted grate surface!
  const lip = _m(_bx(width + 0.08, 0.008, len + 0.04), curbMat);
  lip.position.y = 0.004;
  lip.receiveShadow = true;
  const sump = _m(_bx(width + 0.01, 0.010, len), sumpMat);
  sump.position.y = 0.005;
  const grateGeo = tileBoxUVs(_bx(width - 0.02, 0.012, len), width - 0.02, 0.012, len, width);
  const grate = _m(grateGeo, getSharedDrainGrateMat());
  grate.position.y = 0.008;
  grate.receiveShadow = true;
  trenchGrp.add(lip, sump, grate);
  parent.add(trenchGrp);
}

// Wall-mounted galvanized RMC conduit trunk + Unistrut clamps + Cast-Aluminum NEMA 4X bolted junction box
// (with brass breather-drain) + Weatherproof Red Manual Fire-Alarm Pull Station!
function addWallUtilityRun(parent, opts) {
  const {
    wallPos, // { x, y, z } origin along wall at floorY
    rotY = 0, // local +Z faces OUT of wall into room/corridor; local +X runs along wall
    runSpan = 5.4,
    conduitY = 1.66,
    nemaX = 0.55,
    fireX = -0.55,
    includeFireAlarm = true,
    conduitMat,
    clampMat,
    nemaMat,
    brassMat,
    redMat,
    whiteMat,
  } = opts;

  const grp = _g();
  _ps(grp, wallPos.x, wallPos.y, wallPos.z);
  grp.rotation.y = rotY;
  _sr(grp);

  // 1. Twin parallel horizontal galvanized Rigid Metal Conduit (RMC) pipes + Unistrut wall clamps
  const halfSpan = runSpan * 0.5;
  for (const [cy, rad] of [[conduitY, 0.024], [conduitY + 0.11, 0.018]]) {
    const pipe = _m(_cy(rad, rad, runSpan, 8, true), conduitMat);
    pipe.rotation.z = _PI / 2;
    _ps(pipe, 0, cy, 0.036);
    grp.add(pipe);
  }
  const clampCount = Math.max(3, Math.floor(runSpan / 1.15) + 1);
  for (let i = 0; i < clampCount; i += 1) {
    const cx = -halfSpan + 0.25 + (i / Math.max(1, clampCount - 1)) * (runSpan - 0.5);
    // Unistrut C-channel backing bar bolted to concrete wall + twin saddle clamps
    const strut = _m(_bx(0.042, 0.22, 0.022), clampMat);
    _ps(strut, cx, conduitY + 0.055, 0.012);
    const clampBot = _m(_cy(0.031, 0.031, 0.028, 8, true), clampMat);
    clampBot.rotation.z = _PI / 2;
    _ps(clampBot, cx, conduitY, 0.036);
    const clampTop = _m(_cy(0.025, 0.025, 0.024, 8, true), clampMat);
    clampTop.rotation.z = _PI / 2;
    _ps(clampTop, cx, conduitY + 0.11, 0.036);
    grp.add(strut, clampBot, clampTop);
  }

  // 2. Cast-Aluminum NEMA 4X Bolted Weatherproof Junction Box + threaded hubs + brass bottom breather-drain!
  const nbGrp = _g();
  _ps(nbGrp, nemaX, conduitY, 0.072);
  const nbBody = _m(_bb(0.26, 0.32, 0.13, 0.014, 1), nemaMat);
  const nbLid = _m(_bb(0.28, 0.34, 0.024, 0.008, 1), conduitMat);
  nbLid.position.z = 0.068;
  // 4 stainless corner lid cover screws + side conduit gland hubs + brass bottom breather-drain fitting
  for (const sx of [-0.112, 0.112]) {
    for (const sy of [-0.142, 0.142]) {
      const scr = _m(_cy(0.008, 0.008, 0.014, 6), clampMat);
      scr.rotation.x = _PI / 2;
      _ps(scr, sx, sy, 0.082);
      nbGrp.add(scr);
    }
    const hub = _m(_cy(0.034, 0.034, 0.045, 8), clampMat);
    hub.rotation.z = _PI / 2;
    _ps(hub, sx * 1.24, 0, -0.028);
    nbGrp.add(hub);
  }
  const breatherNut = _m(_cy(0.018, 0.018, 0.036, 6), brassMat);
  _ps(breatherNut, 0.055, -0.175, -0.01);
  const breatherTip = _m(_cy(0.010, 0.012, 0.018, 8), brassMat);
  _ps(breatherTip, 0.055, -0.198, -0.01);
  nbGrp.add(nbBody, nbLid, breatherNut, breatherTip);
  grp.add(nbGrp);

  // 3. Weatherproof Red Powder-Coated Manual Fire-Alarm Pull Station (~1.25m operator height!)
  if (includeFireAlarm) {
    const faY = 1.25;
    // Vertical RMC drop conduit descending from horizontal trunk into top of fire alarm box
    const dropLen = Math.max(0.15, conduitY - (faY + 0.085));
    const dropPipe = _m(_cy(0.016, 0.016, dropLen, 8), conduitMat);
    _ps(dropPipe, fireX, faY + 0.085 + dropLen * 0.5, 0.036);
    const teeBox = _m(_bb(0.072, 0.068, 0.058, 0.008, 1), nemaMat);
    _ps(teeBox, fireX, conduitY, 0.036);
    grp.add(dropPipe, teeBox);

    if (!sharedFireAlarmMat) {
      sharedFireAlarmMat = _sm({
        map: createFireAlarmLabelTexture(),
        roughness: 0.42,
        metalness: 0.18,
      });
      _sr(sharedFireAlarmMat);
    }

    const faGrp = _g();
    _ps(faGrp, fireX, faY, 0.042);
    const faBackBox = _m(_bb(0.136, 0.174, 0.068, 0.010, 1), redMat);
    const faBezel = _m(_bb(0.144, 0.182, 0.018, 0.005, 1), redMat);
    faBezel.position.z = 0.032;
    const faFace = _m(_pl(0.124, 0.160), sharedFireAlarmMat);
    faFace.position.z = 0.043;
    // Physical protruding white T-bar pull handle for crisp close-up depth silhouette!
    const tBarTop = _m(_bx(0.072, 0.018, 0.022), whiteMat);
    _ps(tBarTop, 0, 0.008, 0.048);
    const tBarStem = _m(_bx(0.024, 0.032, 0.016), whiteMat);
    _ps(tBarStem, 0, -0.010, 0.046);
    const faHub = _m(_cy(0.022, 0.024, 0.024, 8), clampMat);
    _ps(faHub, 0, 0.094, -0.006);
    faGrp.add(faBackBox, faBezel, faFace, tBarTop, tBarStem, faHub);
    grp.add(faGrp);
  }

  parent.add(grp);
}

// Iter 27 & R04: Spawn tunnel steel ribs, pipes, cable tray, cast-iron floor drainage trenches,
// wall RMC conduit runs, cast-aluminum NEMA 4X junction boxes & red Fire-Alarm Pull Station!
export function createTunnelArchitecture(hazardTex) {
  const group = _g();
  group.name = 'spawn_tunnel_arch';
  _sr(group);

  const steelMat = _mkM(0x3b4a5b, 0.52, 0.70);
  const darkIron = _mkM(0x222c38, 0.40, 0.80);
  const hazardMat = _sm({ map: hazardTex, roughness: 0.60, metalness: 0.10 });
  const sumpMat = _mkM(0x0a0f15, 0.90, 0.08);
  const rmcMat = _mkM(0x748596, 0.40, 0.80);
  const nemaMat = _mkM(0x566472, 0.52, 0.70);
  const brassMat = _mkM(0xc99c4a, 0.30, 0.86);
  const fireRedMat = _mkM(0xa6201c, 0.38, 0.32);
  const whiteTrimMat = _mkM(0xd6dde4, 0.48, 0.08);

  for (const z of [45.4, 47.6, 49.8, 52.0]) {
    const colL = _m(_bb(0.36, 4.5, 0.38, 0.025, 1.4), steelMat);
    _ps(colL, -6.05, 2.25, z);
    const colR = colL.clone();
    colR.position.x = 6.05;
    const beam = _m(_bb(12.5, 0.42, 0.42, 0.025, 1.4), steelMat);
    _ps(beam, 0, 4.35, z);
    // Corner gusset knees + column anchor plinths
    const kneeL = _m(_bb(1.1, 0.34, 0.34, 0.02, 1.0), steelMat);
    _ps(kneeL, -5.5, 3.9, z);
    kneeL.rotation.z = _PI * 0.25;
    const kneeR = kneeL.clone();
    kneeR.position.x = 5.5;
    kneeR.rotation.z = -_PI * 0.25;
    const footL = _m(_bb(0.56, 0.14, 0.56, 0.015, 1), darkIron);
    _ps(footL, -6.05, 0.07, z);
    const footR = footL.clone();
    footR.position.x = 6.05;
    group.add(colL, colR, beam, kneeL, kneeR, footL, footR);
  }

  // Hazard threshold strip at tunnel mouth
  const portalStrip = _m(tileBoxUVs(_bx(12.4, 0.3, 0.16), 12.4, 0.3, 0.16, 0.9), hazardMat);
  _ps(portalStrip, 0, 4.35, 45.05);
  group.add(portalStrip);

  // R08 Pillar 2: Stucco-embossed aluminum insulated utility pipes + MSS SP-58 clevis hangers & mitered elbows!
  const cladMat = getSharedPipeCladdingMat();
  const cladPipeGeo = createCladPipeGeo(0.095, 7.9, 14);
  cladPipeGeo.rotateX(_PI / 2);
  for (const side of [-1, 1]) {
    for (const py of [2.4, 2.85]) {
      const p = _m(cladPipeGeo, cladMat);
      _ps(p, side * 6.05, py, 49.3);
      group.add(p);
      // 2-piece mitered aluminum elbow turning service pipe cleanly into tunnel portal bulkhead
      addMiteredAluminumElbow(group, side * 6.05, py, 45.36, 0.095, [0, 0, 1], [side, 0, 0], cladMat, rmcMat);
      // Galvanized clevis pipe hangers + half-round MSS SP-58 saddle shields anchored at steel rib bays (clear of Bay 2 bulkhead light!)
      for (const cz of [46.05, 47.25, 50.25, 51.45]) {
        const anchorY = py < 2.6 ? 2.75 : 4.18;
        addClevisHanger(group, side * 6.05, py, cz, 0.095, anchorY, 'z', rmcMat, darkIron);
      }
    }
  }

  // Overhead steel cable tray carrying 3 bundled insulated armored conduits along right ceiling
  const traySideL = _m(_bx(0.06, 0.14, 8.2), darkIron);
  _ps(traySideL, 4.15, 4.02, 49.2);
  const traySideR = traySideL.clone();
  traySideR.position.x = 4.95;
  group.add(traySideL, traySideR);
  for (let tz = 45.6; tz <= 52.6; tz += 0.7) {
    const rung = _m(_bx(0.84, 0.03, 0.06), darkIron);
    _ps(rung, 4.55, 3.96, tz);
    group.add(rung);
  }
  const conduitMat = _mkM(0x1a2028, 0.62, 0.35);
  for (const cx of [4.32, 4.55, 4.78]) {
    const cond = _m(_cy(0.048, 0.048, 8.2, 10), conduitMat);
    cond.rotation.x = _PI / 2;
    _ps(cond, cx, 4.04, 49.2);
    group.add(cond);
  }

  // R04 Pillar 1: Twin Flush Cast-Iron Slotted Floor Drainage Trenches along Spawn Tunnel edges (x = ±2.85)!
  addSlottedDrainageTrench(group, -2.85, 45.25, -2.85, 52.6, 0.0, 0.38, darkIron, sumpMat);
  addSlottedDrainageTrench(group, 2.85, 45.25, 2.85, 52.6, 0.0, 0.38, darkIron, sumpMat);

  // R04 Pillar 1: Wall-Mounted Armored RMC Conduit, NEMA 4X Bolted Junction Boxes & Red Fire-Alarm Pull Station!
  // West Tunnel Wall (x = -6.18, facing +X): Fire-Alarm Pull Station at z = 48.2 & NEMA 4X Box at z = 49.1
  addWallUtilityRun(group, {
    wallPos: { x: -6.18, y: 0.0, z: 48.65 },
    rotY: _PI / 2,
    runSpan: 6.2,
    conduitY: 1.66,
    nemaX: -0.45, // world z = 48.65 - (-0.45) = 49.10
    fireX: 0.45, // world z = 48.65 - 0.45 = 48.20
    includeFireAlarm: true,
    conduitMat: rmcMat,
    clampMat: darkIron,
    nemaMat,
    brassMat,
    redMat: fireRedMat,
    whiteMat: whiteTrimMat,
  });
  // East Tunnel Wall (x = +6.18, facing -X): matching RMC conduit trunk & NEMA 4X junction box
  addWallUtilityRun(group, {
    wallPos: { x: 6.18, y: 0.0, z: 48.65 },
    rotY: -_PI / 2,
    runSpan: 6.2,
    conduitY: 1.66,
    nemaX: 0.25,
    includeFireAlarm: false,
    conduitMat: rmcMat,
    clampMat: darkIron,
    nemaMat,
    brassMat,
    redMat: fireRedMat,
    whiteMat: whiteTrimMat,
  });

  return group;
}

// Pure deterministic R06 Switchgear analog voltmeter/ammeter 3D indicator needle solver:
// - Under live power (isPowered === true): holds steady industrial load (~0.74-0.84 scale) with subtle micro-vibration (±0.012).
// - When power is cut (isPowered === false): drops smoothly along a 270 deg (1.5*PI) arc toward 0.0 with a damped
//   mechanical zero-pin rebound settle as dropProgress advances 0 -> 1!
export function computeSwitchgearNeedleAngle(isPowered, timeSeconds = 0, dropProgress = 0, baseLoad = 0.79) {
  const SWEEP_RAD = _PI * 1.5;
  const load = Math.max(0.74, Math.min(0.84, Number(baseLoad) || 0.79));
  const t = Number(timeSeconds) || 0;

  if (isPowered) {
    const vib = (Math.sin(t * 23.0) * 0.65 + Math.cos(t * 37.0) * 0.35) * 0.012;
    const norm = Math.max(0, Math.min(1, load + vib));
    return norm * SWEEP_RAD;
  }

  const p = Math.max(0, Math.min(1, Number(dropProgress) || 0));
  if (p <= 0) return load * SWEEP_RAD;
  if (p >= 1) return 0.0;

  if (p < 0.60) {
    // Accelerating mechanical spring return toward zero stop pin
    const fall = 1.0 - Math.pow(p / 0.60, 2.1);
    return Math.max(0, load * fall * SWEEP_RAD);
  }
  // Damped mechanical bounce off zero-stop pin settling smoothly to exact 0.0
  const bp = (p - 0.60) / 0.40;
  const bounce = Math.abs(Math.sin(bp * _PI * 2.0)) * Math.exp(-bp * 3.6) * (1.0 - bp) * 0.095;
  return Math.max(0, load * bounce * SWEEP_RAD);
}

let sharedLotoTagMat = null;
let sharedLifebuoyLabelMat = null;
let sharedDamBayAtlasMat = null;
let sharedClearCoverGlassMat = null;

function getSharedClearCoverGlassMat() {
  if (!sharedClearCoverGlassMat) {
    sharedClearCoverGlassMat = _sm({
      color: 0xd8eefc,
      transparent: true,
      opacity: 0.20,
      roughness: 0.08,
      metalness: 0.18,
      depthWrite: false,
    });
    _sr(sharedClearCoverGlassMat);
  }
  return sharedClearCoverGlassMat;
}

// R07: Exported switchgear aluminum placard seating specification & normal/clearance verifier!
export const SWITCHGEAR_PLACARD_SPEC = {
  backThickness: 0.020,
  backOffsetFromFrontX: 0.028,
  faceProudClearance: 0.005, // strictly +0.005m proud of backing plate outer face!
  faceOffsetFromFrontX: 0.028 + 0.010 + 0.005, // = 0.043m
  yLocal: 1.745,
};

export function getSwitchgearPlacardDiagnostics(cab, facingSign) {
  cab.group.updateMatrixWorld(true);
  const outwardDir = _v3(Math.sign(facingSign || 1), 0, 0);
  const faceQuat = new THREE.Quaternion();
  cab.placardFace.getWorldQuaternion(faceQuat);
  const worldNormal = _v3(0, 0, 1).applyQuaternion(faceQuat).normalize();
  const faceWorldPos = _v3();
  cab.placardFace.getWorldPosition(faceWorldPos);
  const backBox = new THREE.Box3().setFromObject(cab.placardBack);
  const backFrontX = outwardDir.x > 0 ? backBox.max.x : backBox.min.x;
  const proudClearance = (faceWorldPos.x - backFrontX) * outwardDir.x;
  return {
    outwardDot: Number(worldNormal.dot(outwardDir).toFixed(6)),
    proudClearance: Number(proudClearance.toFixed(6)),
    worldNormal: { x: worldNormal.x, y: worldNormal.y, z: worldNormal.z },
    faceWorldX: faceWorldPos.x,
    backFrontX,
    visible: Boolean(cab.placardFace.visible),
  };
}

// Hero Close-Up Industrial Breaker Cabinet Enclosure (R06/R07 HV Switchgear & OSHA/ISO LOTO Realism):
// - Physical 3D metallic analog voltmeter & ammeter indicator needles (live vibration + damped drop bounce on cut!)
// - Lockout/Tagout (LOTO) scissor hasp, weathered matte-red industrial safety padlock & wind-swaying DANGER tag
// - Recessed stainless T-handle latch, heavy barrel hinges, bottom armored feeder-cable compression glands & aluminum placard
// - 32-segment sculpted knurled T-handle throw lever, slotted gate track, caged status lamp bar & top steel conduits!
export function createDetailedBreakerCabinet(box, key, facingSign, metalTex, hazardTex) {
  const group = _g();
  const cx = (box.minX + box.maxX) * 0.5;
  const cz = (box.minZ + box.maxZ) * 0.5;
  const w = box.maxX - box.minX;
  const h = box.maxY - box.minY;
  const d = box.maxZ - box.minZ;
  _ps(group, cx, box.minY, cz);

  const cabMat = _sm({
    color: key === 'A' ? 0x384b60 : 0x2d4b5a,
    map: metalTex.map,
    roughnessMap: metalTex.roughnessMap,
    bumpMap: metalTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.46,
    metalness: 0.66,
  });
  const darkMat = _mkM(0x1a222c, 0.44, 0.78);
  const brushedSteel = _mkM(0x6b7c8e, 0.30, 0.86);
  const brassGlandMat = _mkM(0xb88e44, 0.30, 0.86);
  const cableJacketMat = _mkM(0x151a20, 0.85, 0.08);
  const lotoRedMat = _mkM(0xb82420, 0.42, 0.08);
  // Unified PBR bucket (r=0.34, m=0.66) so each 3D needlePivot batches into 1 single vertex-colored mesh!
  const needleRedMat = _mkM(0xe64538, 0.34, 0.66);
  const needleTailMat = _mkM(0x1a222c, 0.34, 0.66);
  const needleCapMat = _mkM(0x8a9aa8, 0.34, 0.66);
  const hazardMat = _sm({ map: hazardTex, roughness: 0.6 });

  // Hazard base plinth & chamfered steel enclosure
  const base = _m(_bb(w + 0.16, 0.22, d + 0.16, 0.025, 0.9), hazardMat);
  base.position.y = 0.11;
  group.add(base);

  const body = _m(_bb(w, h - 0.22, d, 0.045, 2.0), cabMat);
  body.position.y = 0.22 + (h - 0.22) * 0.5;
  group.add(body);

  // Slanted rain hood overhanging front face
  const hood = _m(_bb(w + 0.36, 0.12, d + 0.2, 0.02, 1.5), darkMat);
  _ps(hood, facingSign * 0.14, h + 0.04, 0);
  hood.rotation.z = -facingSign * 0.12;
  group.add(hood);

  // Front recessed brushed control bezel plate + corner hex bolts + heavy side hinges + vent louvers
  const frontX = facingSign * (w * 0.5 + 0.025);
  const plate = _m(_bb(0.055, 1.24, d * 0.80, 0.014, 1.2), darkMat);
  _ps(plate, frontX, 1.26, 0);
  group.add(plate);

  // 6 machined hex panel mounting bolts on control bezel corners
  const boltGeo = _cy(0.018, 0.018, 0.028, 6);
  boltGeo.rotateZ(_PI / 2);
  for (const by of [0.70, 1.26, 1.82]) {
    for (const bz of [-d * 0.36, d * 0.36]) {
      const bolt = _m(boltGeo, brushedSteel);
      _ps(bolt, frontX + facingSign * 0.026, by, bz);
      group.add(bolt);
    }
  }
  // Bottom ventilation louver slats
  for (let s = 0; s < 4; s += 1) {
    const louver = _m(_bx(0.028, 0.032, d * 0.62), brushedSteel);
    _ps(louver, frontX + facingSign * 0.012, 0.38 + s * 0.068, 0);
    louver.rotation.z = -facingSign * 0.35;
    group.add(louver);
  }

  // R06: Heavy side door barrel hinges along screen-left hinge edge (+facingSign * d * 0.465),
  // opposite the screen-right recessed T-handle & LOTO padlock latch edge!
  const hingeZ = facingSign * d * 0.465;
  const hingeGeo = _cy(0.028, 0.028, 0.18, 8, true);
  for (const hy of [0.56, 1.24, 1.92]) {
    const hinge = _m(hingeGeo, brushedSteel);
    _ps(hinge, frontX + facingSign * 0.016, hy, hingeZ);
    const leaf = _m(_bx(0.022, 0.15, 0.085), darkMat);
    _ps(leaf, frontX + facingSign * 0.008, hy, hingeZ - facingSign * 0.04);
    const pinCap = _m(_cy(0.032, 0.032, 0.018, 8), darkMat);
    _ps(pinCap, frontX + facingSign * 0.016, hy + 0.095, hingeZ);
    group.add(hinge, leaf, pinCap);
  }

  // R06: Bottom armored feeder-cable compression glands entering the concrete hazard plinth cleanly!
  for (const gz of [-0.52, -0.18, 0.18, 0.52]) {
    const gx = frontX - facingSign * 0.18;
    const glandHex = _m(_cy(0.044, 0.044, 0.042, 6), brassGlandMat);
    _ps(glandHex, gx, 0.245, gz);
    const glandSleeve = _m(_cy(0.034, 0.038, 0.068, 8, true), brushedSteel);
    _ps(glandSleeve, gx, 0.195, gz);
    const armoredCable = _m(_cy(0.028, 0.028, 0.16, 8, true), cableJacketMat);
    _ps(armoredCable, gx, 0.12, gz);
    const entryBoot = _m(_cy(0.042, 0.048, 0.032, 8, true), darkMat);
    _ps(entryBoot, gx, 0.22, gz);
    group.add(glandHex, glandSleeve, armoredCable, entryBoot);
  }
  // R09 Pillar 2: Bare woven copper chassis grounding braid descending to bolted concrete floor ground busbar lug!
  const cabCopperMat = _mkM(0xc2703d, 0.30, 0.86);
  const grdZ = facingSign * (d * 0.36);
  addCopperGroundBraid(
    group,
    [
      _v3(frontX + facingSign * 0.010, 0.46, grdZ),
      _v3(frontX + facingSign * 0.095, 0.28, grdZ + facingSign * 0.04),
      _v3(frontX + facingSign * 0.185, 0.12, grdZ + facingSign * 0.08),
      _v3(frontX + facingSign * 0.255, 0.010, grdZ + facingSign * 0.11),
    ],
    cabCopperMat,
    brassGlandMat,
    brushedSteel
  );

  // R06 Rework: Recessed stainless T-handle door latch & LOTO assembly mounted cleanly on screen-right latch edge
  // (100% unobstructed and >1.15m clear of the screen-left yellow maintenance sticky note!)
  const latchZ = -facingSign * d * 0.41;
  const tDish = _m(_bb(0.034, 0.19, 0.135, 0.006, 1), darkMat);
  _ps(tDish, frontX + facingSign * 0.018, 1.25, latchZ);
  const tFrame = _m(_bb(0.022, 0.21, 0.155, 0.005, 1), brushedSteel);
  _ps(tFrame, frontX + facingSign * 0.012, 1.25, latchZ);
  const tStem = _m(_cy(0.014, 0.016, 0.052, 8, true), brushedSteel);
  tStem.rotation.z = _PI / 2;
  _ps(tStem, frontX + facingSign * 0.042, 1.26, latchZ);
  const tCrossBar = _m(_cy(0.011, 0.011, 0.125, 8), brushedSteel);
  tCrossBar.rotation.x = _PI / 2;
  _ps(tCrossBar, frontX + facingSign * 0.062, 1.26, latchZ);
  const stapleLoop = _m(_tor(0.022, 0.006, 5, 10), brushedSteel);
  _ps(stapleLoop, frontX + facingSign * 0.044, 1.155, latchZ);
  group.add(tDish, tFrame, tStem, tCrossBar, stapleLoop);

  // R06: Lockout/Tagout (LOTO) steel scissor hasp + weathered matte-red safety padlock + hanging laminated DANGER tag!
  const lotoX = frontX + facingSign * 0.062;
  const haspJaw = _m(_tor(0.025, 0.0055, 5, 10), brushedSteel);
  haspJaw.rotation.y = _PI / 2;
  _ps(haspJaw, lotoX, 1.132, latchZ);
  const haspTab = _m(_bx(0.014, 0.092, 0.056), lotoRedMat);
  _ps(haspTab, lotoX + facingSign * 0.008, 1.072, latchZ);
  // Subtle padlock mounting holes stamped on scissor hasp tab
  for (const [hyOff, hzOff] of [[-0.022, -0.015], [-0.022, 0.015], [0.008, -0.015], [0.008, 0.015]]) {
    const hHole = _m(_cy(0.005, 0.005, 0.018, 6, true), darkMat);
    hHole.rotation.z = _PI / 2;
    _ps(hHole, lotoX + facingSign * 0.008, 1.072 + hyOff, latchZ + hzOff);
    group.add(hHole);
  }
  // Brushed steel padlock U-shackle hooked cleanly through LOTO hasp hole
  const shackleArch = _m(_tor(0.021, 0.0055, 5, 10, _PI), brushedSteel);
  shackleArch.rotation.y = _PI / 2;
  _ps(shackleArch, lotoX + facingSign * 0.014, 1.032, latchZ);
  const shackleLeg1 = _m(_cy(0.0052, 0.0052, 0.036, 6, true), brushedSteel);
  _ps(shackleLeg1, lotoX + facingSign * 0.014, 1.014, latchZ - 0.021);
  const shackleLeg2 = shackleLeg1.clone();
  shackleLeg2.position.z = latchZ + 0.021;
  // Weathered matte-red industrial safety padlock body + side traction ribs + bottom brass keyway cylinder
  const padlockBody = _m(_bb(0.034, 0.072, 0.060, 0.006, 1), lotoRedMat);
  _ps(padlockBody, lotoX + facingSign * 0.016, 0.964, latchZ);
  const lockKeyway = _m(_cy(0.009, 0.009, 0.012, 10), brassGlandMat);
  _ps(lockKeyway, lotoX + facingSign * 0.016, 0.926, latchZ);
  const lockBand = _m(_bx(0.036, 0.012, 0.062), darkMat);
  _ps(lockBand, lotoX + facingSign * 0.016, 0.966, latchZ);
  group.add(haspJaw, haspTab, shackleArch, shackleLeg1, shackleLeg2, padlockBody, lockKeyway, lockBand);

  // Hanging high-contrast laminated "DANGER / DO NOT OPERATE · LOCKED OUT" warning tag (sways gently in wind gusts!)
  if (!sharedLotoTagMat) {
    sharedLotoTagMat = _sm({
      map: createLotoTagTexture(),
      roughness: 0.42,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });
    _sr(sharedLotoTagMat);
  }
  const tagAnchorZ = latchZ - facingSign * 0.018;
  const tieLoop = _m(_tor(0.014, 0.0024, 4, 8), darkMat);
  _ps(tieLoop, lotoX + facingSign * 0.026, 0.982, tagAnchorZ);
  group.add(tieLoop);
  const lotoTagPivot = _g();
  _ps(lotoTagPivot, lotoX + facingSign * 0.026, 0.992, tagAnchorZ);
  const lotoTagMesh = _m(_pl(0.122, 0.188), sharedLotoTagMat);
  _ps(lotoTagMesh, facingSign * 0.006, -0.108, 0);
  lotoTagMesh.rotation.y = facingSign > 0 ? _PI / 2 : -_PI / 2;
  lotoTagPivot.add(lotoTagMesh);
  group.add(lotoTagPivot);

  // R07 Fix: High-DPI high-contrast etched aluminum equipment placard seated strictly +0.005m proud of backing plate
  // with outward front normal dot(N, outwardDir) === 1.0 (and deduplicated from PlanarReflectionPass hide list!).
  const placardTex = createEquipmentPlacardTexture({
    header: key === 'A' ? 'HV ISOLATION SWITCHGEAR' : 'DRAINAGE PUMP SWITCHGEAR',
    line1: key === 'A' ? 'HELIOS-07 // 110kV BUS-A' : 'HELIOS-07 // 480V BUS-B',
    line2: 'LOTO REQUIRED · 50Hz · IP65',
    accentHex: key === 'A' ? '#eab547' : '#52d2f0',
    seedOffset: key === 'A' ? 1611 : 1619,
    width: 512,
    height: 160,
  });
  const placardMat = _sm({
    map: placardTex,
    emissive: 0xffffff,
    emissiveMap: placardTex,
    emissiveIntensity: 0.22,
    roughness: 0.58,
    metalness: 0.14,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const placardBack = _m(
    _bb(SWITCHGEAR_PLACARD_SPEC.backThickness, 0.132, 0.54, 0.004, 1),
    darkMat
  );
  _ps(placardBack, frontX + facingSign * SWITCHGEAR_PLACARD_SPEC.backOffsetFromFrontX, SWITCHGEAR_PLACARD_SPEC.yLocal, 0);
  const placardFace = _m(_pl(0.51, 0.122), placardMat);
  _ps(placardFace, frontX + facingSign * SWITCHGEAR_PLACARD_SPEC.faceOffsetFromFrontX, SWITCHGEAR_PLACARD_SPEC.yLocal, 0);
  placardFace.rotation.y = facingSign > 0 ? _PI / 2 : -_PI / 2;
  group.add(placardBack, placardFace);

  // Dual High-DPI Live Analog Voltmeter & Ammeter Gauges with 32-segment beveled steel bezels & physical 3D needles!
  const accentHex = key === 'A' ? '#eab547' : '#52d2f0';
  const gaugeLeft = createLiveAnalogGauge({
    label: key === 'A' ? 'BUS-A' : 'PUMP-B',
    unit: key === 'A' ? 'kV' : 'BAR',
    maxVal: key === 'A' ? 120 : 12,
    accent: accentHex,
    dangerStart: 0.78,
    draw2DNeedle: false,
  });
  const gaugeRight = createLiveAnalogGauge({
    label: 'LOAD',
    unit: 'AMP',
    maxVal: 400,
    accent: accentHex,
    dangerStart: 0.82,
    draw2DNeedle: false,
  });
  const gaugeList = [gaugeLeft, gaugeRight];
  const gaugeBaseLoads = key === 'A' ? [0.81, 0.76] : [0.79, 0.75];

  const bezelGeo = _tor(0.142, 0.018, 6, 18);
  bezelGeo.rotateY(_PI / 2);
  const housingGeo = _cy(0.146, 0.152, 0.055, 18, true);
  housingGeo.rotateZ(_PI / 2);
  const dialFaceGeo = _ci(0.132, 18);
  const glassCoverGeo = _ci(0.134, 16);
  const glassCoverMat = getSharedClearCoverGlassMat();

  const dynamicFaces = [];
  const needlePivots = [];
  for (let gi = 0; gi < 2; gi += 1) {
    const mz = gi === 0 ? -0.34 : 0.34;
    const gObj = gaugeList[gi];

    const housing = _m(housingGeo, darkMat);
    _ps(housing, frontX + facingSign * 0.022, 1.51, mz);
    const bezel = _m(bezelGeo, brushedSteel);
    _ps(bezel, frontX + facingSign * 0.048, 1.51, mz);

    const dialMat = _sm({
      map: gObj.texture,
      emissive: 0xffffff,
      emissiveMap: gObj.texture,
      emissiveIntensity: 0.42,
      roughness: 0.18,
      metalness: 0.12,
    });
    dialMat.userData.dynamicMat = true;
    const dialFace = _m(dialFaceGeo, dialMat);
    _ps(dialFace, frontX + facingSign * 0.050, 1.51, mz);
    dialFace.rotation.y = facingSign > 0 ? _PI / 2 : -_PI / 2;

    // R06: Actual physical 3D metallic indicator needle sweeping cleanly over the illuminated dial face (1 single DC!)
    const needlePivot = _g();
    _ps(needlePivot, frontX + facingSign * 0.057, 1.51, mz);
    needlePivot.rotation.y = facingSign > 0 ? _PI / 2 : -_PI / 2;
    const pointerShaft = _m(_bx(0.098, 0.0085, 0.0045), needleRedMat);
    _ps(pointerShaft, 0.044, 0, 0.002);
    const pointerTip = _m(new THREE.ConeGeometry(0.0052, 0.022, 4), needleRedMat);
    pointerTip.rotation.z = -_PI / 2;
    _ps(pointerTip, 0.102, 0, 0.002);
    const tailWeight = _m(_bx(0.028, 0.013, 0.005), needleTailMat);
    _ps(tailWeight, -0.014, 0, 0.0015);
    const pivotBoss = _m(_cy(0.014, 0.016, 0.011, 14), needleCapMat);
    pivotBoss.rotation.x = _PI / 2;
    _ps(pivotBoss, 0, 0, 0.003);
    needlePivot.add(pointerShaft, pointerTip, tailWeight, pivotBoss);
    batchStaticLevelMeshes(needlePivot, []);
    const baseLoad = gaugeBaseLoads[gi];
    needlePivot.rotation.z = -_PI * 0.75 - computeSwitchgearNeedleAngle(true, 0, 0, baseLoad);

    const glassCover = _m(glassCoverGeo, glassCoverMat);
    _ps(glassCover, frontX + facingSign * 0.065, 1.51, mz);
    glassCover.rotation.y = facingSign > 0 ? _PI / 2 : -_PI / 2;

    group.add(housing, bezel, dialFace, needlePivot, glassCover);
    dynamicFaces.push(dialFace, needlePivot, glassCover);
    needlePivots.push({ pivot: needlePivot, baseLoad, phaseOffset: gi * 1.7 + (key === 'B' ? 0.9 : 0) });
  }

  // Smooth top armored conduit pipes with threaded gland collars
  for (const czOff of [-0.45, 0, 0.45]) {
    const cond = _m(_cy(0.06, 0.06, 1.6, 8, true), darkMat);
    _ps(cond, -facingSign * 0.15, h + 0.78, czOff);
    const nut = _m(_cy(0.088, 0.088, 0.09, 6, true), brushedSteel);
    _ps(nut, -facingSign * 0.15, h + 0.11, czOff);
    group.add(cond, nut);
  }

  // Recessed caged industrial status indicator lamp bar (beveled housing + 7 protective cage bars!)
  const ledFrame = _m(_bb(0.10, 0.21, 1.14, 0.015, 0.8), darkMat);
  _ps(ledFrame, frontX + facingSign * 0.032, 1.92, 0);
  const ledMat = _sm({
    color: key === 'A' ? 0xeab547 : 0x52d2f0,
    emissive: key === 'A' ? 0xd99b26 : 0x26aad4,
    emissiveIntensity: 1.55,
    roughness: 0.25,
  });
  const led = _m(_bb(0.075, 0.135, 1.02, 0.015, 0.8), ledMat);
  _ps(led, frontX + facingSign * 0.048, 1.92, 0);
  group.add(ledFrame, led);
  for (let rib = -3; rib <= 3; rib += 1) {
    const bar = _m(_bx(0.02, 0.17, 0.018), brushedSteel);
    _ps(bar, frontX + facingSign * 0.09, 1.92, rib * 0.145);
    group.add(bar);
  }

  // Slotted throw-lever gate housing bolted to center of control plate
  const gateHousing = _m(_bb(0.075, 0.44, 0.24, 0.012, 0.8), brushedSteel);
  _ps(gateHousing, frontX + facingSign * 0.032, 1.06, 0);
  const gateSlot = _m(_bx(0.082, 0.34, 0.075), darkMat);
  _ps(gateSlot, frontX + facingSign * 0.036, 1.06, 0);
  group.add(gateHousing, gateSlot);

  // Heavy articulated throw lever with machined clevis yoke + smooth sculpted knurled T-handle grip!
  const leverPivot = _g();
  _ps(leverPivot, frontX + facingSign * 0.04, 1.06, 0);
  const pivotAxle = _m(_cy(0.036, 0.036, 0.18, 10), brushedSteel);
  pivotAxle.rotation.x = _PI / 2;
  const armShaft = _m(_bb(0.055, 0.38, 0.055, 0.008, 0.5), darkMat);
  _ps(armShaft, facingSign * 0.095, 0.19, 0);
  armShaft.rotation.z = -facingSign * 0.24;
  const clevisCollar = _m(_cy(0.044, 0.044, 0.08, 10), brushedSteel);
  clevisCollar.rotation.x = _PI / 2;
  _ps(clevisCollar, facingSign * 0.145, 0.37, 0);
  const gripMat = _sm({
    color: 0xc9352b,
    roughness: 0.42,
    metalness: 0.14,
    emissive: 0x3b0906,
    emissiveIntensity: 0.32,
  });
  const grip = _m(createSmoothLeverGripGeometry(0.175, 0.054, 14), gripMat);
  _ps(grip, facingSign * 0.155, 0.38, 0);
  leverPivot.add(pivotAxle, armShaft, clevisCollar, grip);
  batchStaticLevelMeshes(leverPivot, []);
  leverPivot.rotation.z = -facingSign * 0.46;
  group.add(leverPivot);

  return {
    group,
    leverPivot,
    ledMat,
    gauges: gaugeList,
    needlePivots,
    dynamicFaces,
    lotoTagPivot,
    placardBack,
    placardFace,
    center: { x: cx, y: box.minY + 1.2, z: cz },
    reflectionHideMeshes: [...dynamicFaces, lotoTagPivot, placardFace, led],
  };
}

// Builds an asymmetric, razor-sharp, multi-faceted residual broken glass splinter BufferGeometry hugging the aluminum frame & mullion!
// Uses irregular broken-glass polygons (slender needles, stepped corner daggers, varied lengths & gaps — zero uniform triangles!)
function createResidualWindowShardsGeometry(paneW = 3.44, paneH = 0.96, mirrorX = false) {
  const hw = paneW * 0.5;
  const hh = paneH * 0.5;
  const sx = mirrorX ? -1 : 1;
  const tris = [];

  const pushTri = (ax, ay, az, bx, by, bz, cx, cy, cz) => {
    if (sx < 0) {
      tris.push(-ax, ay, az, -cx, cy, cz, -bx, by, bz);
    } else {
      tris.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    }
  };

  // Multi-point fan helper for jagged 4- or 5-vertex broken glass shard profiles anchored tightly to EPDM gasket edges
  const pushPoly = (pts) => {
    const [x0, y0, z0] = pts[0];
    for (let i = 1; i < pts.length - 1; i += 1) {
      const [x1, y1, z1] = pts[i];
      const [x2, y2, z2] = pts[i + 1];
      pushTri(x0, y0, z0, x1, y1, z1, x2, y2, z2);
    }
  };

  // 1. Top-left dramatic stepped corner dagger + narrow flanking needle sliver
  pushPoly([
    [-hw, hh, 0],
    [-hw + 0.31, hh, 0],
    [-hw + 0.16, hh - 0.09, 0.005],
    [-hw + 0.11, hh - 0.25, 0.007],
    [-hw + 0.03, hh - 0.17, 0.003],
    [-hw, hh - 0.29, 0],
  ]);
  pushTri(-hw + 0.34, hh, 0, -hw + 0.43, hh, 0, -hw + 0.36, hh - 0.09, -0.004);

  // 2. Sparse sharp micro-splinters along top-left rail (large blown-out gap in center-left!)
  pushPoly([
    [-0.94, hh, 0],
    [-0.78, hh, 0],
    [-0.87, hh - 0.07, 0.004],
    [-0.92, hh - 0.11, 0.005],
  ]);
  pushTri(-0.24, hh, 0, -0.056, hh, 0, -0.075, hh - 0.16, 0.006);
  pushTri(-0.056, hh, 0, -0.056, hh - 0.23, 0, -0.13, hh - 0.09, -0.004);

  // 3. Top-right asymmetric jagged cluster + long slender ceiling fang near outer corner
  pushPoly([
    [0.056, hh, 0],
    [0.19, hh, 0],
    [0.08, hh - 0.11, -0.004],
    [0.056, hh - 0.14, 0],
  ]);
  pushTri(0.66, hh, 0, 0.77, hh, 0, 0.74, hh - 0.08, 0.004);
  pushPoly([
    [hw - 0.44, hh, 0],
    [hw, hh, 0],
    [hw, hh - 0.22, 0],
    [hw - 0.09, hh - 0.16, -0.006],
    [hw - 0.19, hh - 0.24, 0.006],
    [hw - 0.28, hh - 0.08, -0.003],
  ]);

  // 4. Bottom-left heavy stepped glass heel + tiny jagged glass teeth hugging EPDM seal
  pushPoly([
    [-hw, -hh, 0],
    [-hw, -hh + 0.24, 0],
    [-hw + 0.07, -hh + 0.18, 0.005],
    [-hw + 0.19, -hh + 0.21, -0.006],
    [-hw + 0.28, -hh + 0.08, 0.004],
    [-hw + 0.41, -hh, 0],
  ]);
  pushTri(-hw + 0.56, -hh, 0, -hw + 0.68, -hh, 0, -hw + 0.60, -hh + 0.09, -0.004);
  pushTri(-hw + 0.71, -hh, 0, -hw + 0.80, -hh, 0, -hw + 0.76, -hh + 0.055, 0.003);
  pushPoly([
    [-0.32, -hh, 0],
    [-0.056, -hh, 0],
    [-0.056, -hh + 0.21, 0],
    [-0.14, -hh + 0.14, 0.005],
    [-0.22, -hh + 0.06, -0.004],
  ]);

  // 5. Bottom-right varied slender splinters & corner wedge
  pushTri(0.056, -hh, 0, 0.23, -hh, 0, 0.10, -hh + 0.15, -0.005);
  pushTri(0.28, -hh, 0, 0.36, -hh, 0, 0.31, -hh + 0.065, 0.004);
  pushPoly([
    [0.88, -hh, 0],
    [1.14, -hh, 0],
    [1.04, -hh + 0.11, 0.005],
    [0.95, -hh + 0.06, -0.003],
  ]);
  pushPoly([
    [hw - 0.26, -hh, 0],
    [hw, -hh, 0],
    [hw, -hh + 0.27, 0],
    [hw - 0.06, -hh + 0.17, -0.005],
    [hw - 0.15, -hh + 0.11, 0.005],
  ]);

  // 6. Slender vertical side-jamb & central-mullion glass slivers
  pushTri(-hw, 0.12, 0, -hw, -0.06, 0, -hw + 0.095, 0.05, 0.005);
  pushTri(hw, 0.08, 0, hw, -0.14, 0, hw - 0.11, -0.02, -0.005);
  pushTri(-0.056, 0.14, 0, -0.056, -0.05, 0, -0.145, 0.07, 0.004);
  pushTri(0.056, -0.02, 0, 0.056, -0.19, 0, 0.14, -0.11, -0.004);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3));
  geo.computeVertexNormals();
  return geo;
}

// Cached dark recessed interior depth texture for Control Room observation windows (subtle nocturnal bunker depth, zero flat bright cyan!)
let sharedWindowInteriorTex = null;
function getWindowInteriorBackdropTexture() {
  if (sharedWindowInteriorTex) return sharedWindowInteriorTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Deep stormy-night unlit bunker interior depth gradient
  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, '#020407');
  bg.addColorStop(0.42, '#060b11');
  bg.addColorStop(0.78, '#081018');
  bg.addColorStop(1, '#04070b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);

  // Subtle recessed dark equipment rack & console desk silhouettes in deep shadow
  ctx.fillStyle = '#04070c';
  ctx.fillRect(0, 82, 256, 46);
  ctx.fillRect(14, 24, 34, 68);
  ctx.fillRect(208, 22, 36, 70);
  ctx.fillStyle = '#091119';
  ctx.fillRect(58, 66, 54, 28);
  ctx.fillRect(142, 68, 56, 26);

  // Very soft, deeply muted ambient console bounce glow (NOT sharp bright cyan blocks!)
  for (const [gx, gy, gr, rgba] of [
    [84, 78, 36, 'rgba(30, 62, 76, 0.24)'],
    [170, 80, 34, 'rgba(26, 56, 70, 0.20)'],
    [128, 38, 44, 'rgba(46, 52, 58, 0.12)'],
  ]) {
    const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    rg.addColorStop(0, rgba);
    rg.addColorStop(1, 'rgba(4, 8, 12, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(gx - gr, gy - gr, gr * 2, gr * 2);
  }

  // Tiny distant muted instrument standby indicator pinpricks
  const dots = [
    [24, 42, 'rgba(90, 155, 130, 0.42)'],
    [28, 42, 'rgba(175, 135, 60, 0.36)'],
    [220, 48, 'rgba(90, 155, 130, 0.38)'],
    [224, 54, 'rgba(160, 64, 58, 0.36)'],
  ];
  for (const [dx, dy, col] of dots) {
    ctx.fillStyle = col;
    ctx.fillRect(dx, dy, 2, 2);
  }

  // Soft interior frame & center-mullion ambient occlusion shadow vignette
  const vig = ctx.createRadialGradient(128, 64, 32, 128, 64, 146);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.72)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(122, 0, 12, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedWindowInteriorTex = tex;
  return tex;
}

// Control Room architectural upgrades:
// - Physically layered rainy-night observation windows (anodized dark aluminum frame, recessed EPDM rubber gaskets,
//   sloped drip-flashing metallic sill, corner rivets, deep dark recessed interior cavity, independent destructible
//   rain-glass panes & asymmetric razor-sharp residual broken glass splinters!)
// - Parabolic antenna mast, 6 live ballistically shatterable SCADA monitors, doorway blast frame.
export function createControlRoomDetails(hazardTex) {
  const group = _g();
  const darkSteel = _mkM(0x263342, 0.48, 0.72);
  const anodAlumMat = _mkM(0x1e2833, 0.36, 0.82);
  const epdmRubberMat = _mkM(0x0d1015, 0.90, 0.04);
  const rivetSteelMat = _mkM(0x8fa0b2, 0.28, 0.88);
  const cavityDepthTex = getWindowInteriorBackdropTexture();
  const cavityDepthMat = _sm({
    map: cavityDepthTex,
    emissive: _cl(0x9b6b36),
    emissiveMap: cavityDepthTex,
    emissiveIntensity: 0.44,
    roughness: 0.92,
    metalness: 0.04,
  });
  cavityDepthMat.userData.dynamicMat = true;
  // Semi-transparent glossy dark-teal glass splinters catching cool moonlight & PMREM specular sheen!
  const shardMat = _sm({
    color: 0x2a4858,
    emissive: 0x0a1c26,
    emissiveIntensity: 0.22,
    roughness: 0.06,
    metalness: 0.46,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  shardMat.userData.dynamicMat = true;
  const hazardMat = _sm({ map: hazardTex, roughness: 0.58 });

  const windowEntries = [];
  const windowDynamicMeshes = [];
  const rainGlassMats = [];
  const shardGeoW = createResidualWindowShardsGeometry(3.44, 0.96, false);
  const shardGeoE = createResidualWindowShardsGeometry(3.44, 0.96, true);
  const rivetGeo = _cy(0.022, 0.022, 0.026, 8);
  rivetGeo.rotateX(_PI / 2);

  // Two Control Room South Facade Observation Windows (x = ±6.9, y = 7.38, z = -9.6)
  for (const [windowId, wx, shardGeo] of [
    ['ctrl_win_w', -6.9, shardGeoW],
    ['ctrl_win_e', 6.9, shardGeoE],
  ]) {
    const wy = 7.38;
    const wz = -9.6;

    // 1. Deep dark recessed interior shadow-box cavity with subtle dark bunker console silhouette gradient (zero bright cyan blocks!)
    const cavity = _m(_pl(3.48, 0.98), cavityDepthMat);
    _ps(cavity, wx, wy, -9.676);
    _sr(cavity);
    group.add(cavity);

    // 2. Protruding anodized dark aluminum structural frame rails (top, bottom, left, right, central mullion)
    const fTop = _m(_bb(3.84, 0.16, 0.24, 0.018, 1.2), anodAlumMat);
    _ps(fTop, wx, wy + 0.56, wz - 0.02);
    const fBot = _m(_bb(3.84, 0.13, 0.24, 0.015, 1.2), anodAlumMat);
    _ps(fBot, wx, wy - 0.55, wz - 0.02);
    const fLeft = _m(_bb(0.16, 1.24, 0.24, 0.018, 1.2), anodAlumMat);
    _ps(fLeft, wx - 1.84, wy, wz - 0.02);
    const fRight = fLeft.clone();
    fRight.position.x = wx + 1.84;
    const mullion = _m(_bb(0.11, 1.04, 0.18, 0.014, 1.0), anodAlumMat);
    _ps(mullion, wx, wy, wz + 0.01);
    // Overhead extruded aluminum rain-drip brow cap
    const dripBrow = _m(_bb(3.96, 0.055, 0.30, 0.01, 1), anodAlumMat);
    _ps(dripBrow, wx, wy + 0.655, wz + 0.02);
    dripBrow.rotation.x = 0.12;
    group.add(fTop, fBot, fLeft, fRight, mullion, dripBrow);

    // 3. Inner recessed black EPDM rubber glazing gaskets hugging glass perimeter & central mullion!
    const gTop = _m(_bx(3.52, 0.048, 0.10), epdmRubberMat);
    _ps(gTop, wx, wy + 0.485, wz + 0.015);
    const gBot = gTop.clone();
    gBot.position.y = wy - 0.485;
    const gLeft = _m(_bx(0.048, 0.99, 0.10), epdmRubberMat);
    _ps(gLeft, wx - 1.74, wy, wz + 0.015);
    const gRight = gLeft.clone();
    gRight.position.x = wx + 1.74;
    const gMidL = _m(_bx(0.028, 0.98, 0.095), epdmRubberMat);
    _ps(gMidL, wx - 0.064, wy, wz + 0.015);
    const gMidR = gMidL.clone();
    gMidR.position.x = wx + 0.064;
    group.add(gTop, gBot, gLeft, gRight, gMidL, gMidR);

    // 4. Sloped metallic drip-flashing sill (angled downward to shed rain + front drip nose lip + end dams!)
    const sillSlope = _m(_bb(4.02, 0.065, 0.36, 0.010, 1.2), darkSteel);
    _ps(sillSlope, wx, wy - 0.645, wz + 0.04);
    sillSlope.rotation.x = 0.21;
    const dripLip = _m(_bx(4.02, 0.058, 0.026), anodAlumMat);
    _ps(dripLip, wx, wy - 0.70, wz + 0.215);
    for (const ex of [-1.99, 1.99]) {
      const endDam = _m(_bx(0.036, 0.12, 0.30), anodAlumMat);
      _ps(endDam, wx + ex, wy - 0.62, wz + 0.05);
      group.add(endDam);
    }
    group.add(sillSlope, dripLip);

    // 5. Corner & mullion anodized aluminum fastening rivets (10 machined rivets per window)
    const rivetPositions = [
      [-1.84, 0.56], [-1.74, 0.56], [1.84, 0.56], [1.74, 0.56],
      [-1.84, -0.55], [1.84, -0.55], [0, 0.56], [0, -0.55],
      [-1.84, 0], [1.84, 0],
    ];
    for (const [rx, ry] of rivetPositions) {
      const rv = _m(rivetGeo, rivetSteelMat);
      _ps(rv, wx + rx, wy + ry, wz + 0.102);
      group.add(rv);
    }

    // 6. Independent ballistic rain-glass pane (supports uDamage: 0 intact -> 1 spiderweb crack -> 2 shattered!)
    const glassMat = createRainGlassMaterial({ interiorGlow: true, opacity: 0.64 });
    rainGlassMats.push(glassMat);
    const pane = _m(_pl(3.44, 0.96), glassMat);
    _ps(pane, wx, wy, wz + 0.028);
    pane.userData.dynamic = true;
    pane.renderOrder = 3;

    // 7. Residual asymmetric jagged broken glass splinters remaining stuck in EPDM gasket after Shot 2 shatters pane!
    const shardMesh = _m(shardGeo, shardMat);
    _ps(shardMesh, wx, wy, wz + 0.022);
    shardMesh.visible = false;
    shardMesh.userData.dynamic = true;
    shardMesh.renderOrder = 3;

    group.add(pane, shardMesh);
    windowDynamicMeshes.push(pane, shardMesh);
    windowEntries.push({
      id: windowId,
      paneMesh: pane,
      shardGroup: shardMesh,
      mat: glassMat,
      damageStage: 0,
    });
  }

  // Doorway hydraulic frame & hazard surround (protruding cleanly 4cm inside opening so ZERO faces are coplanar with concrete walls!)
  const frameL = _m(_bx(0.32, 2.94, 0.92), darkSteel);
  _ps(frameL, -1.72, 5.47, -10.05);
  const frameR = frameL.clone();
  frameR.position.x = 1.72;
  const topHazard = _m(tileBoxUVs(_bx(3.88, 0.28, 0.94), 3.88, 0.28, 0.94, 0.85), hazardMat);
  _ps(topHazard, 0, 7.0, -10.05);
  group.add(frameL, frameR, topHazard);

  // Iter 6: Roof communications mast with true concave parabolic LatheGeometry satellite dish + tripod feedhorn + caged beacon!
  const mast = _m(_cy(0.08, 0.14, 5.2, 20), darkSteel);
  _ps(mast, 6.8, 11.8, -15.5);
  const mastBase = _m(_cy(0.32, 0.36, 0.24, 16), darkSteel);
  _ps(mastBase, 6.8, 9.32, -15.5);
  // Concave parabolic reflector dish (32 smooth radial segs) + tripod LNB feedhorn
  const dishGrp = _g();
  _ps(dishGrp, 6.8, 13.0, -15.05);
  dishGrp.rotation.x = _PI * 0.38;
  const dishPts = [];
  for (let i = 0; i <= 10; i += 1) {
    const r = (i / 10) * 0.78;
    dishPts.push(_v2(Math.max(0.005, r), r * r * 0.36));
  }
  const dishReflector = _m(
    _lth(dishPts, 32),
    _sm({ color: 0x8fa0b0, roughness: 0.42, metalness: 0.65, side: THREE.DoubleSide })
  );
  const lnbHead = _m(_cy(0.055, 0.042, 0.14, 16), darkSteel);
  lnbHead.position.y = 0.56;
  dishGrp.add(dishReflector, lnbHead);
  for (let s = 0; s < 3; s += 1) {
    const a = (s / 3) * _PI * 2;
    const strut = _m(_cy(0.012, 0.012, 0.62, 8), darkSteel);
    _ps(strut, Math.cos(a) * 0.36, 0.38, Math.sin(a) * 0.36);
    strut.lookAt(0, 0.56, 0);
    strut.rotateX(_PI / 2);
    dishGrp.add(strut);
  }
  const strobeMat = _bm({ color: 0xff3b3b });
  const strobe = _m(_sp(0.18, 16, 12), strobeMat);
  _ps(strobe, 6.8, 14.48, -15.5);
  const strobeCage = _m(_tor(0.22, 0.014, 8, 20), darkSteel);
  _ps(strobeCage, 6.8, 14.48, -15.5);
  group.add(mast, mastBase, dishGrp, strobe, strobeCage);

  // 6 Individual live animated & ballistically shatterable SCADA telemetry monitors inside Control Room!
  const scadaDisplays = [];
  const screenEntries = [];
  const screenMeshes = [];

  function buildScadaMonitor(screenId, variant, sizeW, sizeH) {
    const disp = createLiveScadaDisplay(variant);
    const mat = _sm({
      map: disp.texture,
      emissive: 0xffffff,
      emissiveMap: disp.texture,
      emissiveIntensity: 0.95,
      roughness: 0.16,
      metalness: 0.12,
    });
    mat.userData.dynamicMat = true;
    scadaDisplays.push(disp);
    const face = _m(_pl(sizeW, sizeH), mat);
    screenMeshes.push(face);
    screenEntries.push({ id: screenId, display: disp, mat, broken: false });
    return face;
  }

  // Back monitors on desk flanks (wrapped in THREE.Group + grounded VESA desk stand from y=5.00 to 5.45!)
  for (const [screenId, mx, rotY, variant] of [
    ['scada_desk_0', -2.0, 0.22, 0],
    ['scada_desk_1', 2.0, -0.22, 1],
  ]) {
    const monGrp = _g();
    _ps(monGrp, mx, 5.48, -18.2);
    monGrp.rotation.y = rotY;
    _sr(monGrp);
    monGrp.userData.batchBucket = 'ctrl_indoor';
    const housing = _m(_bb(1.22, 0.74, 0.11, 0.015, 1), darkSteel);
    const standNeck = _m(_bx(0.14, 0.44, 0.07), darkSteel);
    _ps(standNeck, 0, -0.26, -0.04);
    const standFoot = _m(_bb(0.46, 0.036, 0.26, 0.008, 1), darkSteel);
    _ps(standFoot, 0, -0.465, -0.01);
    const face = buildScadaMonitor(screenId, variant, 1.10, 0.62);
    _ps(face, 0, 0, 0.060);
    face.userData.ctrlInteriorDynamic = true;
    monGrp.add(housing, standNeck, standFoot, face);
    group.add(monGrp);
  }

  // Side console monitor banks (4 individually destructible monitors wrapped cleanly in THREE.Group!)
  let sideIdx = 0;
  for (const mz of [-14.2, -16.8]) {
    const monWGrp = _g();
    _ps(monWGrp, -7.2, 6.08, mz);
    _sr(monWGrp);
    monWGrp.userData.batchBucket = 'ctrl_indoor';
    const monW = _m(_bb(0.13, 0.86, 1.46, 0.015, 1), darkSteel);
    const standW = _m(_bx(0.16, 0.48, 0.22), darkSteel);
    _ps(standW, -0.04, -0.34, 0);
    const faceW = buildScadaMonitor(`scada_w_${sideIdx}`, 0, 1.35, 0.74);
    faceW.rotation.y = _PI / 2;
    faceW.position.x = 0.072;
    faceW.userData.ctrlInteriorDynamic = true;
    monWGrp.add(monW, standW, faceW);
    group.add(monWGrp);

    const monEGrp = _g();
    _ps(monEGrp, 7.2, 6.08, mz);
    _sr(monEGrp);
    monEGrp.userData.batchBucket = 'ctrl_indoor';
    const monE = _m(_bb(0.13, 0.86, 1.46, 0.015, 1), darkSteel);
    const standE = _m(_bx(0.16, 0.48, 0.22), darkSteel);
    _ps(standE, 0.04, -0.34, 0);
    const faceE = buildScadaMonitor(`scada_e_${sideIdx}`, 1, 1.35, 0.74);
    faceE.rotation.y = -_PI / 2;
    faceE.position.x = -0.072;
    faceE.userData.ctrlInteriorDynamic = true;
    monEGrp.add(monE, standE, faceE);
    group.add(monEGrp);
    sideIdx += 1;
  }

  // =========================================================================
  // R03 & R04: 1986 HYDROELECTRIC CONTROL CONSOLES (ctrl_console_w & ctrl_console_e)
  // - Indoor-only Control Room micro-detail group marked skipReflection + ctrl_indoor bucket!
  // - Sloped steel operator control aprons elevated cleanly ABOVE console top cap (Y = 5.620)
  //   with rear steel riser plinth so E-STOP guard collar, switches & annunciators have ZERO clipping!
  // - Rear-routed floor cable ramps maintaining > 0.80m clear floor separation from overturned chair!
  // =========================================================================
  const consoleDetailGroup = _g();
  consoleDetailGroup.name = 'ctrl_1986_console_details';
  _sr(consoleDetailGroup);
  consoleDetailGroup.userData.batchBucket = 'ctrl_indoor';
  // Harmonized PBR buckets so staticBatcher merges all metal trims, plastics & indicator buttons cleanly!
  const panelDeckMat = _mkM(0x2a3542, 0.48, 0.70);
  const cabinetDoorMat = _mkM(0x222c37, 0.48, 0.70);
  const phenolicBlackMat = _mkM(0x161b22, 0.38, 0.12);
  const estopYellowMat = _mkM(0xd49c1a, 0.38, 0.12);
  const estopRedMat = _mkM(0xd82820, 0.36, 0.12);
  const btnAmberMat = _bm({ color: 0xf0b238 });
  const btnGreenMat = _bm({ color: 0x58cf90 });
  const btnRedIndMat = _bm({ color: 0xe44a3c });
  const btnIvoryMat = _bm({ color: 0xd8e0e6 });
  const rubberCableMat = _mkM(0x12161b, 0.90, 0.04);
  const brassLockMat = _mkM(0xc99c4a, 0.30, 0.86);

  const annunciatorTex = createAnnunciatorPanelTexture();
  const annunciatorMat = _sm({
    map: annunciatorTex,
    emissive: 0xffffff,
    emissiveMap: annunciatorTex,
    emissiveIntensity: 0.72,
    roughness: 0.24,
    metalness: 0.12,
  });
  _sr(annunciatorMat);

  // Shared lean low-poly geometries for 1986 switches, buttons & fasteners
  const swEscGeo = _cy(0.036, 0.040, 0.012, 12);
  const swBezelGeo = _tor(0.033, 0.004, 6, 12);
  swBezelGeo.rotateX(_PI / 2);
  const swStemGeo = _cy(0.011, 0.013, 0.026, 8);
  const swBarGeo = _bx(0.022, 0.024, 0.088);
  const swTipGeo = _bx(0.024, 0.030, 0.028);
  const swDotGeo = _cy(0.004, 0.004, 0.004, 6);
  const btnCollarGeo = _cy(0.022, 0.024, 0.018, 10);
  const btnCapGeo = _cy(0.016, 0.016, 0.014, 10);

  // Helper: 3D pistol-grip rotary circuit-breaker switch (escutcheon plate + chrome collar + angled phenolic pistol lever)
  const addPistolGripSwitch = (parent, x, y, z, angleRad) => {
    const swGrp = _g();
    _ps(swGrp, x, y, z);
    swGrp.rotation.y = angleRad;
    const esc = _m(swEscGeo, anodAlumMat);
    const bezel = _m(swBezelGeo, rivetSteelMat);
    bezel.position.y = 0.006;
    const stem = _m(swStemGeo, rivetSteelMat);
    stem.position.y = 0.018;
    const handleBar = _m(swBarGeo, phenolicBlackMat);
    _ps(handleBar, 0, 0.036, 0.008);
    const gripTip = _m(swTipGeo, phenolicBlackMat);
    _ps(gripTip, 0, 0.032, 0.044);
    const indexDot = _m(swDotGeo, rivetSteelMat);
    _ps(indexDot, 0, 0.049, -0.026);
    swGrp.add(esc, bezel, stem, handleBar, gripTip, indexDot);
    parent.add(swGrp);
  };

  // Helper: Shrouded industrial indicator pushbutton (protective collar + glowing recessed button cap)
  const addShroudedButton = (parent, x, y, z, capMat) => {
    const collar = _m(btnCollarGeo, rivetSteelMat);
    _ps(collar, x, y + 0.009, z);
    const cap = _m(btnCapGeo, capMat);
    _ps(cap, x, y + 0.013, z);
    parent.add(collar, cap);
  };

  // Helper: Prominent Yellow-Guarded Big Red Mushroom-Head Emergency Stop Button (E-STOP)!
  const addEmergencyStop = (parent, x, y, z) => {
    const esGrp = _g();
    _ps(esGrp, x, y, z);
    const plate = _m(_bb(0.145, 0.016, 0.145, 0.004, 1), estopYellowMat);
    plate.position.y = 0.008;
    const guardRing = _m(
      new THREE.CylinderGeometry(0.058, 0.062, 0.038, 16, 1, true),
      estopYellowMat
    );
    guardRing.position.y = 0.034;
    const guardLip = _m(_tor(0.058, 0.007, 8, 16), estopYellowMat);
    guardLip.rotation.x = _PI / 2;
    guardLip.position.y = 0.052;
    const well = _m(_cy(0.048, 0.048, 0.014, 12), phenolicBlackMat);
    well.position.y = 0.018;
    const shaft = _m(_cy(0.016, 0.018, 0.042, 10), rivetSteelMat);
    shaft.position.y = 0.038;
    const mushroomCap = _m(_sp(0.046, 16, 10), estopRedMat);
    mushroomCap.scale.set(1.0, 0.56, 1.0);
    mushroomCap.position.y = 0.064;
    const mushroomSkirt = _m(_cy(0.045, 0.036, 0.016, 16), estopRedMat);
    mushroomSkirt.position.y = 0.054;
    esGrp.add(plate, guardRing, guardLip, well, shaft, mushroomCap, mushroomSkirt);
    parent.add(esGrp);
  };

  const annunciatorFaceGeo = _pl(0.62, 0.21);
  annunciatorFaceGeo.rotateX(-_PI / 2);
  annunciatorFaceGeo.rotateY(_PI / 2);

  // Build mirrored 1986 control console assemblies on BOTH West (x = -6.8) and East (x = +6.8) side consoles!
  for (const side of [-1, 1]) {
    const facingX = -side; // West (-1) faces +X (+1); East (+1) faces -X (-1)
    const consoleFrontX = side * 6.80;

    // 1. Lower front cabinet doors, vent louvers, stainless T-handles & kickplate along vertical front face
    const kickPlate = _m(_bx(0.06, 0.14, 5.42), anodAlumMat);
    _ps(kickPlate, consoleFrontX - facingX * 0.01, 4.08, -15.75);
    consoleDetailGroup.add(kickPlate);
    for (let bay = 0; bay < 3; bay += 1) {
      const bz = -17.50 + bay * 1.75;
      const doorFrame = _m(_bx(0.042, 1.18, 1.58), anodAlumMat);
      _ps(doorFrame, consoleFrontX + facingX * 0.012, 4.78, bz);
      const doorLeaf = _m(_bx(0.034, 1.06, 1.46), cabinetDoorMat);
      _ps(doorLeaf, consoleFrontX + facingX * 0.026, 4.78, bz);
      const handleBar = _m(_cy(0.010, 0.010, 0.22, 8), rivetSteelMat);
      _ps(handleBar, consoleFrontX + facingX * 0.058, 4.86, bz + 0.56);
      const lockCyl = _m(_cy(0.014, 0.014, 0.018, 8), brassLockMat);
      lockCyl.rotation.z = _PI / 2;
      _ps(lockCyl, consoleFrontX + facingX * 0.046, 5.05, bz + 0.56);
      consoleDetailGroup.add(doorFrame, doorLeaf, handleBar, lockCyl);
      for (let lv = 0; lv < 4; lv += 1) {
        const louver = _m(_bx(0.016, 0.024, 0.86), anodAlumMat);
        _ps(louver, consoleFrontX + facingX * 0.046, 4.38 + lv * 0.056, bz - 0.10);
        louver.rotation.z = facingX * 0.34;
        consoleDetailGroup.add(louver);
      }
    }

    // 2. Sloped 1986 Operator Control Apron Deck seated cleanly ABOVE console top cap (Y = 5.620 -> zero clip!)
    // Solid steel rear support riser grounds the tilted chassis cleanly onto the laminate top deck.
    const rearRiser = _m(_bx(0.18, 0.092, 5.30), anodAlumMat);
    _ps(rearRiser, side * 7.01, 5.662, -15.75);
    const frontRiser = _m(_bx(0.15, 0.056, 5.30), anodAlumMat);
    _ps(frontRiser, side * 6.86, 5.636, -15.75);
    consoleDetailGroup.add(rearRiser, frontRiser);

    const deckGrp = _g();
    _ps(deckGrp, side * 6.82, 5.71, -15.75);
    // Exact mirrored slope: both West (rotY=0) & East (rotY=PI) tilt front wristRail downward toward room center!
    deckGrp.rotation.set(0, side === -1 ? 0 : _PI, -0.28);

    const apronChassis = _m(_bb(0.56, 0.060, 5.34, 0.010, 1.2), panelDeckMat);
    const wristRail = _m(_bx(0.068, 0.054, 5.36), phenolicBlackMat);
    _ps(wristRail, 0.285, 0.008, 0);
    deckGrp.add(apronChassis, wristRail);

    // 2 High-DPI Backlit Annunciator Alarm Light-Box Panels (光字牌) recessed into rear upper slope
    for (const az of [-1.22, 1.22]) {
      const annBezel = _m(_bx(0.24, 0.028, 0.66), anodAlumMat);
      _ps(annBezel, -0.125, 0.036, az);
      const annFace = _m(annunciatorFaceGeo, annunciatorMat);
      _ps(annFace, -0.125, 0.052, az);
      deckGrp.add(annBezel, annFace);
    }

    // Central raised brushed-steel emergency & breaker master control bay right at z = 0 (-15.75 world!)
    const centerSubPanel = _m(_bx(0.46, 0.016, 1.48), anodAlumMat);
    _ps(centerSubPanel, -0.01, 0.036, 0);
    deckGrp.add(centerSubPanel);

    // Prominent Yellow-Guarded Big Red Mushroom E-STOP sitting cleanly ABOVE console deck with ZERO clipping!
    addEmergencyStop(deckGrp, 0.08, 0.044, 0.24);

    // Row of 6 Black & Chrome Pistol-Grip Circuit-Breaker Rotary Switches across center & flanking bays!
    const switchSpecs = [
      { x: 0.08, z: -0.38, a: 0.48 },
      { x: 0.08, z: -0.14, a: -0.52 },
      { x: 0.11, z: -1.62, a: 0.62 },
      { x: 0.11, z: -0.96, a: -0.35 },
      { x: 0.11, z: 1.02, a: 0.55 },
      { x: 0.11, z: 1.56, a: -0.60 },
    ];
    for (const sw of switchSpecs) {
      addPistolGripSwitch(deckGrp, sw.x, 0.044, sw.z, sw.a);
    }

    // Banks of Shrouded Industrial Indicator Pushbuttons (amber, green, red, ivory)
    const btnMats = [btnAmberMat, btnGreenMat, btnRedIndMat, btnIvoryMat];
    for (let bi = 0; bi < 6; bi += 1) {
      addShroudedButton(deckGrp, -0.11, 0.044, -0.54 + bi * 0.135, btnMats[bi % btnMats.length]);
    }
    for (let bi = 0; bi < 4; bi += 1) {
      addShroudedButton(deckGrp, 0.13, 0.036, -2.28 + bi * 0.125, btnMats[(bi + 1) % btnMats.length]);
      addShroudedButton(deckGrp, 0.13, 0.036, 1.94 + bi * 0.125, btnMats[(bi + 2) % btnMats.length]);
    }

    consoleDetailGroup.add(deckGrp);
  }

  // =========================================================================
  // R03: MAIN CONTROL DESK (ctrl_desk) UNDER-COUNTER DRAWER CABINETS, LOUVERS & FLOOR CABLE RAMPS
  // ctrl_desk spans X = -3.2..3.2, Y = 4.0..5.0, Z = -18.8..-17.2 (front operator face Z = -17.2)
  // =========================================================================
  const deskFrontZ = -17.185;
  const kneePanel = _m(_bx(2.44, 0.86, 0.035), anodAlumMat);
  _ps(kneePanel, 0, 4.46, deskFrontZ - 0.008);
  consoleDetailGroup.add(kneePanel);
  for (let lv = 0; lv < 6; lv += 1) {
    const dLouver = _m(_bx(1.72, 0.022, 0.018), darkSteel);
    _ps(dLouver, 0, 4.24 + lv * 0.052, deskFrontZ + 0.014);
    dLouver.rotation.x = 0.36;
    consoleDetailGroup.add(dLouver);
  }
  for (const pedX of [-2.22, 2.22]) {
    const pedFrame = _m(_bx(1.76, 0.90, 0.036), anodAlumMat);
    _ps(pedFrame, pedX, 4.48, deskFrontZ);
    consoleDetailGroup.add(pedFrame);
    for (let dr = 0; dr < 3; dr += 1) {
      const dy = 4.19 + dr * 0.285;
      const drawerFace = _m(_bx(1.62, 0.245, 0.032), cabinetDoorMat);
      _ps(drawerFace, pedX, dy, deskFrontZ + 0.018);
      const pullBar = _m(_cy(0.009, 0.009, 0.24, 8), rivetSteelMat);
      pullBar.rotation.z = _PI / 2;
      _ps(pullBar, pedX, dy + 0.028, deskFrontZ + 0.056);
      for (const sx of [-0.105, 0.105]) {
        const leg = _m(_cy(0.007, 0.007, 0.026, 6), rivetSteelMat);
        leg.rotation.x = _PI / 2;
        _ps(leg, pedX + sx, dy + 0.028, deskFrontZ + 0.043);
        consoleDetailGroup.add(leg);
      }
      consoleDetailGroup.add(drawerFace, pullBar);
      if (dr === 2) {
        const dLock = _m(_cy(0.013, 0.013, 0.016, 8), brassLockMat);
        dLock.rotation.x = _PI / 2;
        _ps(dLock, pedX + 0.66, dy + 0.04, deskFrontZ + 0.036);
        consoleDetailGroup.add(dLock);
      }
    }
  }

  // Twin Black Rubber Floor Cable-Protector Ramps snaking from Main Control Desk to West & East Side Consoles!
  const addFloorCableRamp = (x1, z1, x2, z2) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const rampGrp = _g();
    _ps(rampGrp, (x1 + x2) * 0.5, 4.042, (z1 + z2) * 0.5);
    rampGrp.rotation.y = Math.atan2(dx, dz);

    const body = _m(_bb(0.30, 0.042, len, 0.014, 1.0), rubberCableMat);
    const lid = _m(_bx(0.11, 0.046, len - 0.08), estopYellowMat);
    rampGrp.add(body, lid);
    const ribCount = Math.max(4, Math.floor(len * 2.5));
    for (let r = 0; r < ribCount; r += 1) {
      const rz = -len * 0.46 + (r / Math.max(1, ribCount - 1)) * (len * 0.92);
      const rib = _m(_bx(0.28, 0.008, 0.028), rubberCableMat);
      _ps(rib, 0, 0.024, rz);
      rampGrp.add(rib);
    }
    consoleDetailGroup.add(rampGrp);

    const tailCurve = _crv([
      _v3(x2, 4.045, z2),
      _v3(x2 + Math.sign(x2) * 0.24, 4.06, z2 - 0.08),
      _v3(x2 + Math.sign(x2) * 0.44, 4.18, z2 - 0.14),
    ]);
    const cableTail = _m(_tub(tailCurve, 8, 0.026, 6, false), rubberCableMat);
    consoleDetailGroup.add(cableTail);
  };
  for (const rSpec of CONTROL_ROOM_FLOOR_CABLE_RAMPS) {
    addFloorCableRamp(rSpec.x1, rSpec.z1, rSpec.x2, rSpec.z2);
  }

  // =========================================================================
  // R08 PILLAR 1: 1986 CONTROL ROOM ILLUMINATED MOSAIC-TILE MIMIC BUS SCHEMATIC BOARD,
  // 24-HOUR ANALOG STATION CLOCK & WEATHERED GRAY WALL HANDSET INTERCOM!
  // Mounted on Control Room north wall (z = -21.52, prominently framed behind ?cam=recorderClose & ?cam=control!).
  // =========================================================================
  const mimicDisplay = createMimicBusBoardDisplay();
  const mimicFaceMat = _sm({
    map: mimicDisplay.texture,
    emissive: 0xffffff,
    emissiveMap: mimicDisplay.texture,
    emissiveIntensity: 0.88,
    roughness: 0.24,
    metalness: 0.10,
  });
  mimicFaceMat.userData.dynamicMat = true;
  _sr(mimicFaceMat);

  // 1. Chamfered brushed-aluminum wall chassis + top/bottom cooling vent louvers + live mosaic mimic face
  const mimicChassis = _m(_bb(4.42, 1.74, 0.14, 0.022, 1.4), rivetSteelMat);
  _ps(mimicChassis, 0, 6.18, -21.53);
  const mimicBezel = _m(_bb(4.24, 1.60, 0.16, 0.014, 1.2), anodAlumMat);
  _ps(mimicBezel, 0, 6.18, -21.52);
  consoleDetailGroup.add(mimicChassis, mimicBezel);
  for (const ly of [7.01, 5.35]) {
    for (let lx = -1.75; lx <= 1.75; lx += 0.35) {
      const vent = _m(_bx(0.24, 0.018, 0.032), phenolicBlackMat);
      _ps(vent, lx, ly, -21.455);
      consoleDetailGroup.add(vent);
    }
  }
  const mimicFace = _m(_pl(4.14, 1.52), mimicFaceMat);
  mimicFace.name = 'ctrl_mimic_board';
  _ps(mimicFace, 0, 6.18, -21.436);
  _sr(mimicFace);
  mimicFace.userData.ctrlInteriorDynamic = true;
  group.add(mimicFace);

  // 2. 1986 Round Industrial 24-Hour Analog Wall Station Clock (x = +2.86, y = 6.34, z = -21.54 — 100% framed & clear of roster!)
  const clockX = 2.86;
  const clockY = 6.34;
  const clockZ = -21.54;
  const clockBezel = _m(_cy(0.285, 0.295, 0.085, 24), phenolicBlackMat);
  clockBezel.rotation.x = _PI / 2;
  _ps(clockBezel, clockX, clockY, clockZ + 0.02);
  const clockRing = _m(_tor(0.268, 0.018, 8, 24), anodAlumMat);
  _ps(clockRing, clockX, clockY, clockZ + 0.062);
  const clockDialMat = _sm({
    map: createStationClockDialTexture(),
    emissive: 0x2a2418,
    emissiveIntensity: 0.22,
    roughness: 0.42,
    metalness: 0.04,
  });
  _sr(clockDialMat);
  const clockDial = _m(_ci(0.256, 24), clockDialMat);
  _ps(clockDial, clockX, clockY, clockZ + 0.064);
  const clockPin = _m(_cy(0.012, 0.012, 0.018, 10), brassLockMat);
  clockPin.rotation.x = _PI / 2;
  _ps(clockPin, clockX, clockY, clockZ + 0.074);
  consoleDetailGroup.add(clockBezel, clockRing, clockDial, clockPin);

  const makeClockHand = (len, width, zOff, mat) => {
    const piv = _g();
    _ps(piv, clockX, clockY, clockZ + zOff);
    _sr(piv);
    piv.userData.ctrlInteriorDynamic = true;
    const bar = _m(_bx(width, len, 0.004), mat);
    bar.position.y = len * 0.42;
    piv.add(bar);
    group.add(piv);
    return piv;
  };
  const clockHourPivot = makeClockHand(0.135, 0.014, 0.068, phenolicBlackMat);
  const clockMinPivot = makeClockHand(0.195, 0.010, 0.071, phenolicBlackMat);
  const clockSecPivot = makeClockHand(0.215, 0.005, 0.074, estopRedMat);

  // 3. Weathered Gray Industrial Wall Handset Intercom flanking left of mimic board (x = -2.84, y = 5.88, z = -21.54)
  const icGrp = _g();
  _ps(icGrp, -2.84, 5.88, -21.53);
  const icBox = _m(_bb(0.26, 0.36, 0.11, 0.012, 1), panelDeckMat);
  const icSpeaker = _m(_bx(0.18, 0.12, 0.018), anodAlumMat);
  _ps(icSpeaker, 0.02, 0.09, 0.056);
  const icBtn = _m(_cy(0.016, 0.016, 0.022, 10), estopRedMat);
  icBtn.rotation.x = _PI / 2;
  _ps(icBtn, 0.04, -0.04, 0.060);
  const icHandset = _m(_cy(0.016, 0.016, 0.24, 10), phenolicBlackMat);
  _ps(icHandset, -0.145, 0.01, 0.045);
  for (const hy of [-0.105, 0.105]) {
    const cup = _m(_cy(0.028, 0.024, 0.036, 10), phenolicBlackMat);
    cup.rotation.z = _PI / 2;
    _ps(cup, -0.126, hy, 0.045);
    icGrp.add(cup);
  }
  const icCordCurve = _crv([
    _v3(-0.145, -0.11, 0.045),
    _v3(-0.14, -0.27, 0.055),
    _v3(-0.04, -0.25, 0.042),
    _v3(-0.02, -0.17, 0.035),
  ]);
  const icCord = _m(_tub(icCordCurve, 12, 0.008, 6, false), rubberCableMat);
  icGrp.add(icBox, icSpeaker, icBtn, icHandset, icCord);
  consoleDetailGroup.add(icGrp);

  // =========================================================================
  // R09 PILLAR 1: 1986 CONTROL ROOM INDUSTRIAL CEILING GRID, 4 PARABOLIC-LOUVERED TROFFERS,
  // EXPOSED GALVANIZED HVAC SUPPLY DUCTWORK & RED WET-PIPE FIRE SPRINKLER MAIN!
  // All static meshes reside inside consoleDetailGroup (ctrl_indoor + skipReflection = true -> +0 spawn DC & +0 spawn TRIS!).
  // =========================================================================
  const ceilY = 7.92;
  // 1. Acoustic mineral-fiber recessed ceiling tile texture (128x128 stippled mineral fiber + beveled shadow border)
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 128;
  tileCanvas.height = 128;
  const tCtx = tileCanvas.getContext('2d');
  tCtx.fillStyle = '#5e6873';
  tCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i += 1) {
    const px = (i * 53 + (i % 7) * 11) % 120 + 4;
    const py = (i * 37 + (i % 5) * 13) % 120 + 4;
    tCtx.fillStyle = i % 3 === 0 ? 'rgba(20, 26, 34, 0.34)' : 'rgba(182, 194, 206, 0.14)';
    tCtx.fillRect(px, py, i % 4 === 0 ? 3 : 2, 2);
  }
  tCtx.strokeStyle = 'rgba(14, 18, 24, 0.65)';
  tCtx.lineWidth = 4;
  tCtx.strokeRect(2, 2, 124, 124);
  const acousticTileTex = new THREE.CanvasTexture(tileCanvas);
  acousticTileTex.colorSpace = THREE.SRGBColorSpace;
  acousticTileTex.wrapS = THREE.RepeatWrapping;
  acousticTileTex.wrapT = THREE.RepeatWrapping;
  const acousticTileMat = _sm({
    color: 0x8e99a4,
    map: acousticTileTex,
    roughness: 0.92,
    metalness: 0.02,
  });
  _sr(acousticTileMat);

  // 4 ceiling slab planes framing central open mechanical coffer (x=-1.3..1.3, z=-16.5..-14.5) around light_ctrl_inside!
  const addAcousticSlab = (x1, x2, z1, z2) => {
    const sw = x2 - x1;
    const sd = z2 - z1;
    const geo = _pl(sw, sd);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(i, uv.getX(i) * (sw / 1.2), uv.getY(i) * (sd / 1.2));
    }
    uv.needsUpdate = true;
    const slab = _m(geo, acousticTileMat);
    slab.rotation.x = _PI / 2;
    _ps(slab, (x1 + x2) * 0.5, ceilY + 0.032, (z1 + z2) * 0.5);
    consoleDetailGroup.add(slab);
  };
  addAcousticSlab(-9.65, -1.30, -21.55, -10.45);
  addAcousticSlab(1.30, 9.65, -21.55, -10.45);
  addAcousticSlab(-1.30, 1.30, -21.55, -16.50);
  addAcousticSlab(-1.30, 1.30, -14.50, -10.45);

  // Recessed steel coffer walls rising from T-bar grid (y=7.92) to concrete deck (y=8.60) around central pendant lamp
  for (const [cx, cz, cw, cd] of [
    [-1.30, -15.50, 0.06, 2.06],
    [1.30, -15.50, 0.06, 2.06],
    [0.0, -16.50, 2.66, 0.06],
    [0.0, -14.50, 2.66, 0.06],
  ]) {
    const skirt = _m(_bx(cw, 0.68, cd), anodAlumMat);
    _ps(skirt, cx, ceilY + 0.34, cz);
    consoleDetailGroup.add(skirt);
  }

  // 2. Exposed dark brushed-steel structural T-bar main runners & cross-tees (y = 7.915)
  for (const gx of [-9.60, -7.8, -6.0, -4.4, -2.0, -1.30, 1.30, 2.0, 4.4, 6.0, 7.8, 9.60]) {
    const runner = _m(_bx(0.052, 0.038, 11.10), anodAlumMat);
    _ps(runner, gx, ceilY, -16.0);
    consoleDetailGroup.add(runner);
  }
  for (const gz of [-21.50, -20.2, -18.8, -17.6, -16.50, -14.50, -13.0, -11.6, -10.48]) {
    const spans = gz > -16.45 && gz < -14.55 ? [[-9.65, -1.30], [1.30, 9.65]] : [[-9.65, 9.65]];
    for (const [sx1, sx2] of spans) {
      const tee = _m(_bx(sx2 - sx1, 0.032, 0.044), anodAlumMat);
      _ps(tee, (sx1 + sx2) * 0.5, ceilY, gz);
      consoleDetailGroup.add(tee);
    }
  }

  // 3. Four Recessed Parabolic-Louvered Fluorescent Troffers (deep-cell specular-silver aluminum louvers + T8 tubes!)
  // Rear-West (-3.2, -19.6) couples to deterministic aged magnetic-ballast flicker via computeTrofferBallastState()!
  const trofferSteadyMat = _sm({
    color: 0xdceeff,
    emissive: 0xcbe6ff,
    emissiveIntensity: 0.92,
    roughness: 0.24,
    metalness: 0.08,
  });
  trofferSteadyMat.userData.dynamicMat = true;
  _sr(trofferSteadyMat);

  const trofferFlickerMat = _sm({
    color: 0xdceeff,
    emissive: 0xcbe6ff,
    emissiveIntensity: 0.92,
    roughness: 0.24,
    metalness: 0.08,
  });
  trofferFlickerMat.userData.dynamicMat = true;
  _sr(trofferFlickerMat);

  const steadyTubesGroup = _g();
  _sr(steadyTubesGroup);
  steadyTubesGroup.userData.ctrlInteriorDynamic = true;
  const flickerTubesGroup = _g();
  _sr(flickerTubesGroup);
  flickerTubesGroup.userData.ctrlInteriorDynamic = true;

  const tTubeGeo = _cy(0.017, 0.017, 1.44, 8);
  tTubeGeo.rotateZ(_PI / 2);

  const trofferSpecs = [
    { x: -3.2, z: -16.8, flicker: false },
    { x: 3.2, z: -16.8, flicker: false },
    { x: 3.2, z: -19.6, flicker: false },
    { x: -3.2, z: -19.6, flicker: true },
  ];
  for (const ts of trofferSpecs) {
    const tw = 1.56;
    const td = 0.70;
    const ty = ceilY - 0.004;
    // Recessed dark ceiling housing pan & outer aluminum flange trim
    const pan = _m(_bx(tw, 0.014, td), phenolicBlackMat);
    _ps(pan, ts.x, ty + 0.032, ts.z);
    consoleDetailGroup.add(pan);
    for (const sz of [-td * 0.5, td * 0.5]) {
      const fLong = _m(_bx(tw + 0.06, 0.042, 0.036), anodAlumMat);
      _ps(fLong, ts.x, ty, ts.z + sz);
      consoleDetailGroup.add(fLong);
    }
    for (const sx of [-tw * 0.5, tw * 0.5]) {
      const fEnd = _m(_bx(0.036, 0.042, td + 0.04), anodAlumMat);
      _ps(fEnd, ts.x + sx, ty, ts.z);
      consoleDetailGroup.add(fEnd);
    }
    // Deep-cell specular-silver aluminum parabolic louver blades (2 longitudinal + 5 transverse baffles!)
    for (const lz of [-0.12, 0.12]) {
      const lBlade = _m(_bx(tw - 0.06, 0.044, 0.010), rivetSteelMat);
      _ps(lBlade, ts.x, ty - 0.004, ts.z + lz);
      consoleDetailGroup.add(lBlade);
    }
    for (let bi = -2; bi <= 2; bi += 1) {
      const cBlade = _m(_bx(0.010, 0.044, td - 0.06), rivetSteelMat);
      _ps(cBlade, ts.x + bi * 0.25, ty - 0.004, ts.z);
      consoleDetailGroup.add(cBlade);
    }
    // Twin T8 cool-white fluorescent tubes seated behind the parabolic louver cells
    const targetGrp = ts.flicker ? flickerTubesGroup : steadyTubesGroup;
    const targetMat = ts.flicker ? trofferFlickerMat : trofferSteadyMat;
    for (const tzOff of [-0.18, 0.18]) {
      const tube = _m(tTubeGeo, targetMat);
      _ps(tube, ts.x, ty + 0.014, ts.z + tzOff);
      targetGrp.add(tube);
    }
  }
  batchStaticLevelMeshes(steadyTubesGroup, []);
  batchStaticLevelMeshes(flickerTubesGroup, []);
  steadyTubesGroup.userData.dynamic = true;
  flickerTubesGroup.userData.dynamic = true;
  group.add(steadyTubesGroup, flickerTubesGroup);

  // 4. Exposed Galvanized Sheet-Metal HVAC Supply Ductwork with Flanged S-Cleat Joints & Register Grilles!
  const galvDuctMat = _mkM(0x7b8b9a, 0.46, 0.74);
  const addDuctRun = (x, y, z, w, h, d, axis, jointStep, registerOffsets) => {
    const duct = _m(_bx(w, h, d), galvDuctMat);
    _ps(duct, x, y, z);
    consoleDetailGroup.add(duct);
    const len = axis === 'x' ? w : d;
    const count = Math.max(2, Math.floor(len / jointStep));
    for (let i = 0; i <= count; i += 1) {
      const off = -len * 0.46 + (i / count) * (len * 0.92);
      const jx = axis === 'x' ? x + off : x;
      const jz = axis === 'x' ? z : z + off;
      // Flanged S-cleat bolted duct collar + twin suspension hanger rods up to ceiling grid
      const flange = _m(
        _bx(axis === 'x' ? 0.038 : w + 0.052, h + 0.052, axis === 'x' ? d + 0.052 : 0.038),
        rivetSteelMat
      );
      _ps(flange, jx, y, jz);
      consoleDetailGroup.add(flange);
      for (const s of [-1, 1]) {
        const rod = _m(_bx(0.014, 0.24, 0.014), anodAlumMat);
        rod.position.set(
          axis === 'x' ? jx : jx + s * (w * 0.5 + 0.02),
          y + h * 0.5 + 0.10,
          axis === 'x' ? jz + s * (d * 0.5 + 0.02) : jz
        );
        consoleDetailGroup.add(rod);
      }
    }
    // Recessed ceiling supply register grilles with angled aluminum diffuser vanes
    for (const ro of registerOffsets) {
      const rx = axis === 'x' ? x + ro : x;
      const rz = axis === 'x' ? z : z + ro;
      const regFrame = _m(
        _bx(axis === 'x' ? 0.62 : w * 0.78, 0.022, axis === 'x' ? d * 0.76 : 0.62),
        phenolicBlackMat
      );
      _ps(regFrame, rx, y - h * 0.5 - 0.006, rz);
      consoleDetailGroup.add(regFrame);
      for (let v = -1.5; v <= 1.5; v += 1) {
        const vane = _m(
          _bx(axis === 'x' ? 0.56 : w * 0.70, 0.014, axis === 'x' ? 0.014 : 0.56),
          rivetSteelMat
        );
        vane.position.set(
          axis === 'x' ? rx : rx + v * 0.065,
          y - h * 0.5 - 0.014,
          axis === 'x' ? rz + v * 0.065 : rz
        );
        consoleDetailGroup.add(vane);
      }
    }
  };
  // Main north overhead galvanized HVAC supply trunk + twin side supply branches
  addDuctRun(0, 7.73, -20.75, 17.6, 0.26, 0.48, 'x', 2.4, [-4.4, 0.0, 4.4]);
  addDuctRun(-6.4, 7.73, -16.6, 0.40, 0.24, 7.8, 'z', 2.4, [-1.4, 1.8]);
  addDuctRun(6.4, 7.73, -16.6, 0.40, 0.24, 7.8, 'z', 2.4, [-1.4, 1.8]);

  // 5. Red Schedule-40 Wet-Pipe Fire Sprinkler Main + Victaulic Couplings & 4 Chrome-Escutcheon Pendant Heads!
  const sprinklerRedMat = _mkM(0xa4241e, 0.46, 0.68);
  const spMain = _m(_cy(0.036, 0.036, 18.6, 10), sprinklerRedMat);
  spMain.rotation.z = _PI / 2;
  _ps(spMain, 0, 7.66, -18.15);
  const spRiser = _m(_cy(0.042, 0.042, 1.85, 10), sprinklerRedMat);
  _ps(spRiser, -9.22, 6.76, -18.15);
  const spElbow = _m(_bx(0.11, 0.11, 0.11), anodAlumMat);
  _ps(spElbow, -9.22, 7.66, -18.15);
  consoleDetailGroup.add(spMain, spRiser, spElbow);

  for (let cx = -7.2; cx <= 7.2; cx += 3.6) {
    const coupling = _m(_cy(0.048, 0.048, 0.075, 10), anodAlumMat);
    coupling.rotation.z = _PI / 2;
    _ps(coupling, cx, 7.66, -18.15);
    const hanger = _m(_bx(0.016, 0.26, 0.016), anodAlumMat);
    _ps(hanger, cx, 7.80, -18.15);
    consoleDetailGroup.add(coupling, hanger);
  }
  // 4 Chrome-escutcheon pendant fire-sprinkler heads with brass yoke arms, thermal glass bulb & deflector plate
  for (const sx of [-5.6, -1.9, 1.9, 5.6]) {
    const tee = _m(_cy(0.046, 0.046, 0.10, 8), sprinklerRedMat);
    tee.rotation.z = _PI / 2;
    _ps(tee, sx, 7.66, -18.15);
    const drop = _m(_cy(0.018, 0.018, 0.10, 8), rivetSteelMat);
    _ps(drop, sx, 7.59, -18.15);
    const escutcheon = _m(_cy(0.056, 0.044, 0.022, 12), rivetSteelMat);
    _ps(escutcheon, sx, 7.55, -18.15);
    const yoke = _m(_tor(0.024, 0.005, 5, 10), brassLockMat);
    _ps(yoke, sx, 7.51, -18.15);
    const bulb = _m(_cy(0.0045, 0.0045, 0.026, 6), estopRedMat);
    _ps(bulb, sx, 7.51, -18.15);
    const deflector = _m(_cy(0.028, 0.028, 0.005, 10), brassLockMat);
    _ps(deflector, sx, 7.482, -18.15);
    consoleDetailGroup.add(tee, drop, escutcheon, yoke, bulb, deflector);
  }

  // Attach console details directly to group so levelBuilder's global staticBatcher merges all metal/plastic
  // sub-parts into existing facility batches with near-zero added Draw Calls!
  group.add(consoleDetailGroup);

  return {
    group,
    scadaDisplays,
    screenEntries,
    screenMeshes,
    strobes: [strobe],
    rainGlassMat: rainGlassMats[0] || null,
    rainGlassMats,
    windowCavityMat: cavityDepthMat,
    windowEntries,
    windowDynamicMeshes,
    mimicBoard: { display: mimicDisplay, faceMesh: mimicFace, mat: mimicFaceMat },
    stationClock: {
      hourPivot: clockHourPivot,
      minutePivot: clockMinPivot,
      secondPivot: clockSecPivot,
      dynamicMeshes: [mimicFace, clockHourPivot, clockMinPivot, clockSecPivot],
    },
    trofferRig: {
      steadyMat: trofferSteadyMat,
      flickerMat: trofferFlickerMat,
      dynamicMeshes: [steadyTubesGroup, flickerTubesGroup],
    },
  };
}

// Pure deterministic R07 Hero Recorder & Detachable Umbilical Cable state solver:
// When recorder is still seated on Control Room desk -> recorder & attached cable visible; slumped cable hidden.
// When grabbed -> recorder & attached cable hide, leaving detached armored umbilical cable slumped on desk!
export function computeRecorderUmbilicalState(recorderTaken) {
  const taken = Boolean(recorderTaken);
  return {
    recorderVisible: !taken,
    attachedCableVisible: !taken,
    slumpedCableVisible: taken,
  };
}

// R07 Pillar 1: Hero Ruggedized Aviation Flight Data Recorder (Pelican Protector / FDR Ref) inside Control Room:
// - Molded copolymer safety-orange shell (#d95816) with chamfered structural ribs & recessed corner bumper pads
// - Twin heavy-duty black C-clamp double-throw latches with stainless hinge pins & finger-pull tabs
// - Automatic pressure equalization purge valve (knurled collar + silver hydrophobic membrane) & twin padlock eyelets
// - Over-molded rubber comfort-grip folding carry handle on stainless clevis brackets + twin SOLAS reflective corner stripes
// - High-DPI top-lid identification stencil plate, twin recessed status LEDs (amber write + green lock),
//   and detachable armored braided data umbilical cable plugged into MIL-spec bayonet connector!
export function createHeroOrangeRecorder() {
  const group = _g();
  const orangeMat = _sm({
    color: 0xd95816,
    emissive: 0x381304,
    emissiveIntensity: 0.16,
    roughness: 0.44,
    metalness: 0.10,
  });
  const orangeRibMat = _sm({
    color: 0xc24c14,
    emissive: 0x381304,
    emissiveIntensity: 0.16,
    roughness: 0.44,
    metalness: 0.10,
  });
  const rubberMat = _mkM(0x161c24, 0.82, 0.08);
  const steelMat = _mkM(0xb4c4d4, 0.26, 0.88);
  const darkMetal = _mkM(0x222b35, 0.40, 0.78);
  const solasMat = _sm({
    color: 0xeef5fc,
    emissive: 0x5c748c,
    emissiveIntensity: 0.28,
    roughness: 0.20,
    metalness: 0.34,
  });

  // Main copolymer lower tub + hinged top lid + recessed neoprene O-ring seal seam
  const lowerTub = _m(_bb(0.68, 0.22, 0.44, 0.024, 0.8), orangeMat);
  lowerTub.position.y = -0.052;
  const upperLid = _m(_bb(0.68, 0.105, 0.44, 0.022, 0.8), orangeMat);
  upperLid.position.y = 0.112;
  const lidSeam = _m(_bx(0.690, 0.014, 0.450), rubberMat);
  lidSeam.position.y = 0.058;
  group.add(lowerTub, upperLid, lidSeam);

  // Molded chamfered structural reinforcement ribs across top lid outer flanks & front/side walls
  for (const rx of [-0.295, -0.252, 0.252, 0.295]) {
    const topRib = _m(_bb(0.026, 0.018, 0.36, 0.005, 1), orangeRibMat);
    _ps(topRib, rx, 0.168, 0);
    group.add(topRib);
  }
  for (const fx of [-0.285, 0.285]) {
    const frontRib = _m(_bb(0.024, 0.19, 0.018, 0.004, 1), orangeRibMat);
    _ps(frontRib, fx, -0.055, 0.222);
    group.add(frontRib);
  }
  for (const sx of [-0.342, 0.342]) {
    for (const sz of [-0.11, 0.11]) {
      const sideRib = _m(_bb(0.016, 0.19, 0.028, 0.004, 1), orangeRibMat);
      _ps(sideRib, sx, -0.055, sz);
      group.add(sideRib);
    }
  }

  // Recessed black copolymer corner bumper pads & 4 low rubber feet grounding case onto desk
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerBump = _m(_bb(0.064, 0.338, 0.064, 0.012, 1), rubberMat);
      _ps(cornerBump, sx * 0.322, 0.002, sz * 0.204);
      const foot = _m(_cy(0.022, 0.026, 0.014, 10), rubberMat);
      _ps(foot, sx * 0.27, -0.168, sz * 0.165);
      group.add(cornerBump, foot);
    }
  }

  // Twin high-contrast retro-reflective silver/white SOLAS recovery corner stripes (top & front shoulders!)
  for (const sx of [-1, 1]) {
    const solasTop = _m(_bb(0.072, 0.008, 0.036, 0.002, 1), solasMat);
    _ps(solasTop, sx * 0.272, 0.166, 0.172);
    solasTop.rotation.y = sx * 0.42;
    const solasFront = _m(_bb(0.064, 0.032, 0.008, 0.002, 1), solasMat);
    _ps(solasFront, sx * 0.275, 0.122, 0.222);
    group.add(solasTop, solasFront);
  }

  // Twin heavy-duty black C-clamp double-throw latches on front face (+Z) with stainless hinge pins & finger-pull tabs
  for (const lx of [-0.215, 0.215]) {
    const cUpperCatch = _m(_bb(0.066, 0.042, 0.036, 0.006, 1), darkMetal);
    _ps(cUpperCatch, lx, 0.095, 0.228);
    const cThrowBody = _m(_bb(0.058, 0.105, 0.032, 0.006, 1), rubberMat);
    _ps(cThrowBody, lx, 0.018, 0.236);
    const cPullTab = _m(_bb(0.048, 0.020, 0.028, 0.004, 1), darkMetal);
    _ps(cPullTab, lx, -0.040, 0.244);
    cPullTab.rotation.x = 0.28;
    const hingePinTop = _m(_cy(0.0055, 0.0055, 0.072, 10), steelMat);
    hingePinTop.rotation.z = _PI / 2;
    _ps(hingePinTop, lx, 0.072, 0.238);
    const hingePinMid = hingePinTop.clone();
    hingePinMid.position.y = 0.026;
    group.add(cUpperCatch, cThrowBody, cPullTab, hingePinTop, hingePinMid);
  }

  // Twin stainless-steel padlock protector eyelets flanking front center lip
  for (const px of [-0.135, 0.135]) {
    const bossUpper = _m(_bb(0.030, 0.022, 0.032, 0.004, 1), orangeRibMat);
    _ps(bossUpper, px, 0.076, 0.226);
    const bossLower = _m(_bb(0.030, 0.022, 0.032, 0.004, 1), orangeRibMat);
    _ps(bossLower, px, 0.040, 0.226);
    const eyelet = _m(_tor(0.011, 0.0035, 6, 14), steelMat);
    eyelet.rotation.x = _PI / 2;
    _ps(eyelet, px, 0.058, 0.238);
    group.add(bossUpper, bossLower, eyelet);
  }

  // Molded circular automatic pressure equalization purge valve (dark knurled collar + silver hydrophobic PTFE disc)
  const purgeCollar = _m(_cy(0.028, 0.030, 0.022, 16), darkMetal);
  purgeCollar.rotation.x = _PI / 2;
  _ps(purgeCollar, -0.140, -0.092, 0.224);
  const purgeRim = _m(_tor(0.026, 0.0045, 6, 16), rubberMat);
  _ps(purgeRim, -0.140, -0.092, 0.234);
  const purgeMembrane = _m(_cy(0.017, 0.017, 0.006, 16), steelMat);
  purgeMembrane.rotation.x = _PI / 2;
  _ps(purgeMembrane, -0.140, -0.092, 0.235);
  group.add(purgeCollar, purgeRim, purgeMembrane);

  // Compact recessed front diagnostic serial badge opposite purge valve
  const frontTag = _m(_bb(0.072, 0.036, 0.010, 0.002, 1), darkMetal);
  _ps(frontTag, 0.140, -0.092, 0.222);
  group.add(frontTag);

  // Over-molded rubber comfort-grip folding carry handle on stainless clevis brackets (front center)
  for (const hx of [-0.096, 0.096]) {
    const clevis = _m(_bb(0.026, 0.038, 0.034, 0.004, 1), steelMat);
    _ps(clevis, hx, -0.008, 0.228);
    const pivotBolt = _m(_cy(0.005, 0.005, 0.034, 8), darkMetal);
    pivotBolt.rotation.z = _PI / 2;
    _ps(pivotBolt, hx, -0.008, 0.238);
    group.add(clevis, pivotBolt);
  }
  const handleCurve = _crv([
    _v3(-0.096, -0.008, 0.238),
    _v3(-0.090, -0.032, 0.284),
    _v3(0.0, -0.038, 0.292),
    _v3(0.090, -0.032, 0.284),
    _v3(0.096, -0.008, 0.238),
  ]);
  const handleBail = _m(_tub(handleCurve, 18, 0.012, 8, false), darkMetal);
  const comfortGrip = _m(_cy(0.0175, 0.0175, 0.132, 12), rubberMat);
  comfortGrip.rotation.z = _PI / 2;
  _ps(comfortGrip, 0, -0.037, 0.290);
  group.add(handleBail, comfortGrip);

  // High-DPI crisp top-lid identification stencil plate ("HELIOS-07 DATA RECORDER // DO NOT OPEN · 切勿拆封 // S/N: H07-1986-04B")
  const plateTex = createRecorderLidPlateTexture();
  const plateBezel = _m(_bb(0.435, 0.012, 0.225, 0.003, 1), darkMetal);
  _ps(plateBezel, 0, 0.165, -0.015);
  const plateFaceMat = _sm({
    map: plateTex,
    emissive: 0xffffff,
    emissiveMap: plateTex,
    emissiveIntensity: 0.26,
    roughness: 0.44,
    metalness: 0.24,
  });
  const plateFace = _m(_pl(0.415, 0.205), plateFaceMat);
  plateFace.rotation.x = -_PI / 2;
  _ps(plateFace, 0, 0.172, -0.015);
  group.add(plateBezel, plateFace);

  // Twin recessed status LEDs (amber write + green lock) seated in machined bezels on front top-lid lip
  const amberLedMat = _sm({
    color: 0xffb830,
    emissive: 0xff9a14,
    emissiveIntensity: 2.2,
    roughness: 0.22,
  });
  amberLedMat.userData.dynamicMat = true;
  const greenLedMat = _sm({
    color: 0x52e896,
    emissive: 0x26c470,
    emissiveIntensity: 1.85,
    roughness: 0.22,
  });
  greenLedMat.userData.dynamicMat = true;
  for (const [lx, ledMat] of [[-0.044, amberLedMat], [0.044, greenLedMat]]) {
    const ledBezel = _m(_cy(0.014, 0.016, 0.012, 12), darkMetal);
    _ps(ledBezel, lx, 0.167, 0.150);
    const ledBulb = _m(_sp(0.0085, 10, 8), ledMat);
    _ps(ledBulb, lx, 0.171, 0.150);
    group.add(ledBezel, ledBulb);
  }

  // MIL-spec bayonet circular umbilical bulkhead socket on right-rear flank (+X, visible in ?cam=recorderClose!)
  const bayoBase = _m(_cy(0.032, 0.035, 0.024, 14), darkMetal);
  bayoBase.rotation.z = _PI / 2;
  _ps(bayoBase, 0.344, 0.016, -0.065);
  const bayoRing = _m(_tor(0.028, 0.005, 6, 14), steelMat);
  bayoRing.rotation.y = _PI / 2;
  _ps(bayoRing, 0.356, 0.016, -0.065);
  group.add(bayoBase, bayoRing);

  // Batch static case components cleanly (keeps dynamic LEDs & crisp top-lid stencil intact!)
  batchStaticLevelMeshes(group, [plateFace]);

  // Detachable armored braided data umbilical cable (attached when seated, slumped on desk after grab!)
  const braidMat = _mkM(0x2a333e, 0.56, 0.58);
  const deskGrommet = _g();
  const gromFlange = _m(_cy(0.046, 0.052, 0.018, 12), darkMetal);
  _ps(gromFlange, 0.58, -0.160, -0.68);
  const gromNut = _m(_cy(0.028, 0.032, 0.034, 6), steelMat);
  _ps(gromNut, 0.58, -0.144, -0.68);
  deskGrommet.add(gromFlange, gromNut);
  batchStaticLevelMeshes(deskGrommet, []);

  // State A: Attached armored braided umbilical curving from rear desk grommet into MIL-spec bayonet connector!
  const attachedCable = _g();
  const attCurve = _crv([
    _v3(0.58, -0.138, -0.68),
    _v3(0.59, -0.125, -0.40),
    _v3(0.55, -0.082, -0.15),
    _v3(0.45, -0.008, -0.072),
    _v3(0.382, 0.016, -0.065),
  ]);
  const attTube = _m(_tub(attCurve, 18, 0.0135, 7, false), braidMat);
  const attBoot = _m(_cy(0.017, 0.022, 0.042, 10), rubberMat);
  attBoot.rotation.z = _PI / 2;
  _ps(attBoot, 0.398, 0.016, -0.065);
  const attPlug = _m(_cy(0.026, 0.026, 0.036, 12), steelMat);
  attPlug.rotation.z = _PI / 2;
  _ps(attPlug, 0.368, 0.016, -0.065);
  attachedCable.add(attTube, attBoot, attPlug);
  batchStaticLevelMeshes(attachedCable, []);

  // State B: Detached armored braided umbilical slumped naturally onto the Control Room desk laminate!
  const slumpedCable = _g();
  const slpCurve = _crv([
    _v3(0.58, -0.138, -0.68),
    _v3(0.56, -0.154, -0.40),
    _v3(0.46, -0.154, -0.16),
    _v3(0.30, -0.152, -0.06),
    _v3(0.20, -0.148, -0.03),
  ]);
  const slpTube = _m(_tub(slpCurve, 18, 0.0135, 7, false), braidMat);
  const slpBoot = _m(_cy(0.017, 0.022, 0.040, 10), rubberMat);
  slpBoot.rotation.set(0, -0.25, _PI / 2);
  _ps(slpBoot, 0.215, -0.146, -0.034);
  const slpPlug = _m(_cy(0.025, 0.025, 0.036, 12), steelMat);
  slpPlug.rotation.set(0, -0.25, _PI / 2);
  _ps(slpPlug, 0.184, -0.144, -0.026);
  slumpedCable.add(slpTube, slpBoot, slpPlug);
  batchStaticLevelMeshes(slumpedCable, []);
  slumpedCable.visible = false;

  const root = _g();
  root.add(group, deskGrommet, attachedCable, slumpedCable);
  root.traverse((o) => {
    _sr(o);
    o.userData.ctrlInteriorDynamic = true;
  });

  return {
    root,
    group,
    deskGrommet,
    attachedCable,
    slumpedCable,
    amberLedMat,
    greenLedMat,
  };
}

// Architectural White Concrete Dam buttresses, monumental floodgate piers, high cross-canyon cables,
// viaduct under-structures sealing all spillway gaps, and handrails.
export function createFacilityArchitecturalDetails(wallTex = null, windShared = null) {
  const group = _g();
  const damMat = _sm({
    color: 0x94a6b8,
    map: wallTex ? wallTex.map : null,
    roughnessMap: wallTex ? wallTex.roughnessMap : null,
    bumpMap: wallTex ? wallTex.bumpMap : null,
    bumpScale: 0.05,
    roughness: 0.76,
    metalness: 0.06,
    emissive: 0x132234,
    emissiveIntensity: 0.18, // Monumental aged wet concrete dam silhouette without overexposed plaster glow!
  });
  const concreteSubMat = _sm({
    color: 0x394757,
    map: wallTex ? wallTex.map : null,
    roughnessMap: wallTex ? wallTex.roughnessMap : null,
    roughness: 0.85,
    metalness: 0.08,
  });
  // R08 Pillar 5: Wet concrete capillary waterline transition (y = -2.1..-1.1) on all spillway walls & piers!
  enhanceWaterlineConcreteShader(concreteSubMat, -2.1);
  const darkGateMat = _mkM(0x243342, 0.55, 0.6);
  const steelMat = _mkM(0x455668, 0.48, 0.72);
  const strobeRedMat = _bm({ color: 0xff3b3b });

  // 1. Monumental Pale-White Concrete Dam Backdrop Flanks, Buttress Ribs & Spillway Intake Towers
  // Strictly decorative north of Z=-51.5 so play space & colliders stay 100% untouched,
  // while elevating the white hydroelectric dam heroically into the Spawn & Main Menu skyline!
  const damUpperLeft = _m(tileBoxUVs(_bx(36, 10.5, 4.2), 36, 10.5, 4.2, 5.2), damMat);
  _ps(damUpperLeft, -54, 16.5, -53.2);
  const damUpperRight = _m(tileBoxUVs(_bx(36, 10.5, 4.2), 36, 10.5, 4.2, 5.2), damMat);
  _ps(damUpperRight, 54, 16.5, -53.2);
  // Central pale-white dam crest apron band behind the cable car dock
  const damCrestBand = _m(tileBoxUVs(_bx(74, 4.8, 2.2), 74, 4.8, 2.2, 5.2), damMat);
  _ps(damCrestBand, 0, 12.6, -53.6);
  group.add(damUpperLeft, damUpperRight, damCrestBand);

  // Brutalist pale-white spillway intake towers framing the cable car station on the horizon
  for (const tx of [-35, -24, 24, 35]) {
    const isOuter = Math.abs(tx) > 30;
    const h = isOuter ? 24.5 : 19.8;
    const tw = isOuter ? 5.2 : 3.8;
    const tower = _m(tileBoxUVs(_bx(tw, h, 4.8), tw, h, 4.8, 5.2), damMat);
    _ps(tower, tx, h * 0.5 - 2.0, -53.6);
    const crown = _m(_bx(isOuter ? 5.8 : 4.3, 0.9, 5.4), darkGateMat);
    _ps(crown, tx, h - 1.8, -53.6);
    group.add(tower, crown);
    if (isOuter) {
      const mast = _m(_cy(0.09, 0.14, 3.8, 8, true), steelMat);
      _ps(mast, tx, h + 0.1, -53.6);
      const redLight = _m(_sp(0.24, 8, 6), strobeRedMat);
      _ps(redLight, tx, h + 2.1, -53.6);
      group.add(mast, redLight);
    }
  }

  // White Dam Face Buttress Ribs & Iter 36: Horizontally Ribbed Sluice Gates, Mooring Bollards & Safety Lifebuoy!
  for (const bx of [-64, -56, -46, 46, 56, 64]) {
    const rib = _m(_bx(2.6, 25.0, 2.8), damMat);
    _ps(rib, bx, 9.5, -50.2);
    rib.rotation.x = 0.06;
    group.add(rib);
  }
  for (const gx of [-60, -51, 51, 60]) {
    const gate = _m(_bx(6.4, 11.0, 0.8), darkGateMat);
    _ps(gate, gx, 5.2, -50.6);
    group.add(gate);
    for (let gy = 1.6; gy <= 9.2; gy += 1.9) {
      const gRib = _m(_bx(6.55, 0.24, 1.05), steelMat);
      _ps(gRib, gx, gy, -50.5);
      group.add(gRib);
    }
  }
  // Heavy cast-iron T-head mooring bollards along Dam Crest north apron
  // R13 Pillar 2: Upgraded with bolted square steel anchor baseplates + 4 corner hex anchor bolts
  // & weathered coiled braided synthetic hawser mooring line looped cleanly around bollard neck!
  const bollardMat = _mkM(0x26313c, 0.56, 0.72);
  const hawserMat = _mkM(0x92876d, 0.85, 0.08);
  const hawserCoilGeo = _tor(0.185, 0.025, 4, 9);
  const hawserHitchGeo = _tor(0.105, 0.022, 4, 8);
  const bPlateGeo = _bb(0.60, 0.032, 0.60, 0.008, 1);
  const bBoltGeo = _cy(0.022, 0.022, 0.036, 6, true);
  for (const mx of [-20, -11, 11, 20]) {
    const bPlate = _m(bPlateGeo, steelMat);
    _ps(bPlate, mx, 10.016, -49.2);
    for (const bx of [-0.22, 0.22]) {
      for (const bz of [-0.22, 0.22]) {
        const bolt = _m(bBoltGeo, bollardMat);
        _ps(bolt, mx + bx, 10.034, -49.2 + bz);
        group.add(bolt);
      }
    }
    const bBase = _m(_cy(0.22, 0.26, 0.12, 16), bollardMat);
    _ps(bBase, mx, 10.08, -49.2);
    const bPost = _m(_cy(0.14, 0.16, 0.44, 16), bollardMat);
    _ps(bPost, mx, 10.32, -49.2);
    const bCap = _m(_cy(0.20, 0.16, 0.10, 16), bollardMat);
    _ps(bCap, mx, 10.54, -49.2);
    const bHorns = _m(_cy(0.055, 0.055, 0.54, 12), bollardMat);
    bHorns.rotation.z = _PI / 2;
    _ps(bHorns, mx, 10.44, -49.2);
    // Coiled braided synthetic hawser mooring line: 3 tight neck turns + horn cross-hitch + resting deck tail
    for (let ci = 0; ci < 3; ci += 1) {
      const coil = _m(hawserCoilGeo, hawserMat);
      coil.rotation.set(_PI / 2 + (ci - 1) * 0.05, 0, ci * 0.4);
      _ps(coil, mx, 10.175 + ci * 0.052, -49.2);
      group.add(coil);
    }
    const hitch = _m(hawserHitchGeo, hawserMat);
    hitch.rotation.set(0.55, 0.35, 0.45);
    _ps(hitch, mx + (mx < 0 ? 0.12 : -0.12), 10.41, -49.16);
    const sideDir = mx < 0 ? 1 : -1;
    const tailCurve = _crv([
      _v3(mx + sideDir * 0.17, 10.18, -49.08),
      _v3(mx + sideDir * 0.32, 10.05, -48.92),
      _v3(mx + sideDir * 0.48, 10.028, -49.02),
      _v3(mx + sideDir * 0.36, 10.028, -49.28),
      _v3(mx + sideDir * 0.54, 10.028, -49.42),
    ]);
    const hawserTail = _m(_tub(tailCurve, 12, 0.022, 5, false), hawserMat);
    group.add(bPlate, bBase, bPost, bCap, bHorns, hitch, hawserTail);
  }
  // =========================================================================
  // R06 PILLAR 2: DAM CREST CIVIL WORKS — TRANSVERSE STEEL EXPANSION JOINTS,
  // 2 WEATHERPROOF SOLAS EMERGENCY LIFEBUOY CABINETS & WEATHERED BAY MARKERS!
  // =========================================================================
  const jointArmorMat = darkGateMat;
  const jointSealMat = _mkM(0x0f141a, 0.90, 0.08);
  const jointBoltMat = steelMat;

  // 1. Transverse flush dark weathered steel expansion-joint armor strips & bolt rows across Dam Crest monolith joints
  for (const jx of [-24.0, -16.0, -8.0, 8.0, 16.0, 24.0]) {
    // Central recessed black elastomeric expansion joint seal strip running continuously across roadway (z=-51.2..-38.1)
    const sealStrip = _m(_bx(0.065, 0.010, 13.1), jointSealMat);
    _ps(sealStrip, jx, 10.005, -44.65);
    _sr(sealStrip);
    group.add(sealStrip);

    // Twin flanking flush weathered steel edge-armor angle strips
    for (const side of [-1, 1]) {
      const armorPlate = _m(_bx(0.11, 0.014, 13.1), jointArmorMat);
      _ps(armorPlate, jx + side * 0.09, 10.007, -44.65);
      _sr(armorPlate);
      group.add(armorPlate);
    }

    // Staggered countersunk steel anchor bolt rows along the expansion armor strips (especially crisp near z=-48..-51!)
    for (let bz = -50.6; bz <= -38.8; bz += 1.68) {
      for (const side of [-1, 1]) {
        const bolt = _m(_bx(0.036, 0.018, 0.036), jointBoltMat);
        _ps(bolt, jx + side * 0.095, 10.010, bz);
        _sr(bolt);
        group.add(bolt);
      }
    }

    // Matching vertical monolith expansion joint seal rising up the north concrete parapet inner face
    const parapetSeam = _m(_bx(0.055, 1.52, 0.032), jointSealMat);
    _ps(parapetSeam, jx, 10.76, -51.185);
    _sr(parapetSeam);
    group.add(parapetSeam);
  }

  // 2. Two Weatherproof SOLAS Emergency Lifebuoy Cabinets anchored onto the Dam Crest north parapet wall!
  // Align roughness/metalness cleanly to existing facility staticBatcher buckets -> 0 extra opaque batches!
  const cabShellMat = _mkM(0xc2351c, 0.42, 0.08);
  const cabCavityMat = _mkM(0x131a22, 0.85, 0.08);
  const cabStainlessMat = _mkM(0x8a9aa8, 0.30, 0.86);
  const buoyOrange = _mkM(0xee5a18, 0.42, 0.08);
  const buoyWhite = _mkM(0xedf2f7, 0.42, 0.08);
  const throwRopeMat = _mkM(0xe4b630, 0.85, 0.08);
  const cabWindowMat = getSharedClearCoverGlassMat();
  if (!sharedLifebuoyLabelMat) {
    sharedLifebuoyLabelMat = _sm({
      map: createLifebuoyCabinetLabelTexture(),
      roughness: 0.44,
      metalness: 0.10,
    });
    _sr(sharedLifebuoyLabelMat);
  }

  for (const lbx of [-13.5, 13.5]) {
    const cab = _g();
    _ps(cab, lbx, 10.82, -51.04);

    // Molded weatherproof red/orange fiberglass rear housing, rain-shedding hood & open-window door surround
    const backWall = _m(_bb(0.92, 0.98, 0.06, 0.015, 1), cabShellMat);
    _ps(backWall, 0, 0, -0.12);
    const cavityBack = _m(_bx(0.78, 0.78, 0.03), cabCavityMat);
    _ps(cavityBack, 0, -0.04, -0.085);
    const sideL = _m(_bb(0.08, 0.96, 0.26, 0.014, 1), cabShellMat);
    _ps(sideL, -0.42, 0, -0.01);
    const sideR = sideL.clone();
    sideR.position.x = 0.42;
    const topHood = _m(_bb(0.96, 0.14, 0.30, 0.018, 1), cabShellMat);
    _ps(topHood, 0, 0.43, 0.00);
    const botSill = _m(_bb(0.92, 0.09, 0.26, 0.014, 1), cabShellMat);
    _ps(botSill, 0, -0.445, -0.01);
    // Front door perimeter bezel framing the clear inspection window
    const topRail = _m(_bx(0.84, 0.14, 0.035), cabShellMat);
    _ps(topRail, 0, 0.34, 0.115);
    const botRail = _m(_bx(0.84, 0.075, 0.035), cabShellMat);
    _ps(botRail, 0, -0.39, 0.115);
    const leftStile = _m(_bx(0.075, 0.68, 0.035), cabShellMat);
    _ps(leftStile, -0.385, -0.03, 0.115);
    const rightStile = leftStile.clone();
    rightStile.position.x = 0.385;
    cab.add(backWall, cavityBack, sideL, sideR, topHood, botSill, topRail, botRail, leftStile, rightStile);

    // Bright orange-and-white reflective SOLAS ring buoy mounted inside cavity on central stainless peg!
    const buoyY = 0.00;
    const retainPeg = _m(_cy(0.024, 0.028, 0.15, 10), cabStainlessMat);
    retainPeg.rotation.x = _PI / 2;
    _ps(retainPeg, 0, buoyY + 0.18, -0.02);
    const buoy = _m(_tor(0.265, 0.064, 6, 14), buoyOrange);
    _ps(buoy, 0, buoyY, 0.005);
    cab.add(retainPeg, buoy);
    for (let bi = 0; bi < 4; bi += 1) {
      const a = (bi / 4) * _PI * 2 + _PI * 0.25;
      const band = _m(_tor(0.068, 0.016, 4, 8), buoyWhite);
      _ps(band, Math.cos(a) * 0.265, buoyY + Math.sin(a) * 0.265, 0.005);
      band.rotation.y = _PI / 2;
      band.rotation.x = a;
      cab.add(band);
    }

    // Coiled buoyant throw-rope nestled neatly at bottom interior of cabinet
    for (let ci = 0; ci < 3; ci += 1) {
      const coil = _m(_tor(0.095 - ci * 0.014, 0.014, 4, 10), throwRopeMat);
      _ps(coil, 0.18, -0.255, -0.035 + ci * 0.026);
      cab.add(coil);
    }

    // Clear polycarbonate inspection window revealing ring buoy & coiled throw-rope cleanly!
    const windowPane = _m(_pl(0.71, 0.64), cabWindowMat);
    _ps(windowPane, 0, -0.03, 0.118);
    _sr(windowPane);
    cab.add(windowPane);

    // Crisp "LIFEBUOY · 救生圈" stencil header across upper door fascia
    const labelFace = _m(_pl(0.72, 0.145), sharedLifebuoyLabelMat);
    _ps(labelFace, 0, 0.365, 0.138);
    _sr(labelFace);
    cab.add(labelFace);

    // Stainless steel mounting straps anchored into concrete parapet + hinges + right latch clasp
    for (const sy of [-0.28, 0.28]) {
      const strap = _m(_bx(1.06, 0.045, 0.022), cabStainlessMat);
      _ps(strap, 0, sy, -0.145);
      const hinge = _m(_cy(0.012, 0.012, 0.075, 8), cabStainlessMat);
      _ps(hinge, -0.455, sy, 0.115);
      cab.add(strap, hinge);
    }
    const claspBase = _m(_bb(0.042, 0.11, 0.044, 0.006, 1), cabStainlessMat);
    _ps(claspBase, 0.452, -0.02, 0.112);
    const claspHandle = _m(_bx(0.026, 0.068, 0.022), cabStainlessMat);
    _ps(claspHandle, 0.468, -0.02, 0.132);
    cab.add(claspBase, claspHandle);

    group.add(cab);
  }

  // 3. Weathered Monolith Bay Markers (BAY 01 / BAY 02 / BAY 03) on Dam Crest concrete parapet bays
  // Strictly clear of HELIOS DAM stencil (Pier -24), staff gauges (±25.30/±35), bollards (±11/±20) & Lifebuoy Cabinets (±13.5)!
  if (!sharedDamBayAtlasMat) {
    sharedDamBayAtlasMat = _sm({
      map: createDamBayMarkerAtlasTexture(),
      transparent: true,
      roughness: 0.88,
      metalness: 0.04,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    _sr(sharedDamBayAtlasMat);
  }
  const baySpecs = [
    { x: -17.2, row: 0 }, // BAY 01
    { x: -7.6, row: 1 },  // BAY 02
    { x: 7.6, row: 2 },   // BAY 03
  ];
  for (const bs of baySpecs) {
    const geo = _pl(1.36, 0.48);
    // Map UV Y cleanly to the target row (canvas row 0 = top -> Three.js UV v in [2/3, 1], row 1 -> [1/3, 2/3], row 2 -> [0, 1/3])
    const vTop = 1 - bs.row / 3;
    const vBot = 1 - (bs.row + 1) / 3;
    const uvAttr = geo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i += 1) {
      uvAttr.setY(i, uvAttr.getY(i) > 0.5 ? vTop : vBot);
    }
    uvAttr.needsUpdate = true;
    const marker = _m(geo, sharedDamBayAtlasMat);
    _ps(marker, bs.x, 10.92, -51.175);
    _sr(marker);
    group.add(marker);
  }

  // High-Altitude Cross-Canyon Transmission & Suspension Cables spanning West-to-East ridges!
  // Instantly readable on Spawn & Main Menu ("高处横跨峡谷的缆索" per gun.md §6)
  for (const px of [-66, 66]) {
    const ridgePylon = _m(_bx(2.4, 13.0, 2.4), steelMat);
    _ps(ridgePylon, px, 26.0, -52.0);
    const cross = _m(_bx(7.2, 0.45, 0.45), steelMat);
    _ps(cross, px, 31.2, -52.0);
    group.add(ridgePylon, cross);
  }
  const highCableSpecs = [
    [{ x: -66, y: 31.2, z: -51.5 }, { x: 66, y: 31.2, z: -51.5 }, 5.6, 0.085],
    [{ x: -66, y: 28.4, z: -52.5 }, { x: 66, y: 28.4, z: -52.5 }, 4.8, 0.075],
    [{ x: -66, y: 25.8, z: -44.0 }, { x: 66, y: 25.8, z: -44.0 }, 6.2, 0.068],
  ];
  for (const [p1, p2, sag, rad] of highCableSpecs) {
    group.add(createCatenaryCable(p1, p2, sag, rad, windShared));
  }

  // 2. Solid Structural Foundation Skirts & Viaduct Piers (SEALS ALL GAPS ABOVE SPILLWAY WATER!)
  // Continuous concrete abutment skirt along West Trestle east face descending below spillway water (-3.8..0.4)
  const trestleFoundationE = _m(_bx(1.1, 4.4, 18.8), concreteSubMat);
  _ps(trestleFoundationE, -38.35, -1.7, 25.0);
  const trestleFoundationW = _m(_bx(1.4, 4.4, 22.0), concreteSubMat);
  _ps(trestleFoundationW, -50.5, -1.7, 25.0);
  const trestleUnderDeck = _m(_bx(11.6, 3.6, 18.2), concreteSubMat);
  _ps(trestleUnderDeck, -44.4, -2.0, 25.0);
  // Concrete abutment wall beneath South Plaza north parapet descending below spillway water
  const southApronWall = _m(_bx(77.5, 4.0, 1.0), concreteSubMat);
  _ps(southApronWall, 0, -2.0, 33.95);
  // Massive concrete bridge piers supporting West Trestle & Maintenance Corridor over spillway
  for (const [pz, topY] of [[18, 3.88], [25, 2.45], [32, 0.45]]) {
    const h = topY + 4.2;
    const pier = _m(_bx(2.1, h, 2.0), concreteSubMat);
    _ps(pier, -39.2, topY - h * 0.5, pz);
    group.add(pier);
  }
  for (const cx of [-26, -13, 0, 13, 26]) {
    const cPier = _m(_bx(1.9, 6.2, 1.6), concreteSubMat);
    _ps(cPier, cx, -0.8, 11.6);
    group.add(cPier);
  }
  group.add(trestleFoundationE, trestleFoundationW, trestleUnderDeck, southApronWall);

  // 3. East Drainage large industrial wall-mounted water pipes (smooth 24-seg) with bolted end flanges & wall brackets
  const pipeMat = _mkM(0x566a7c, 0.45, 0.68);
  for (const px of [38.95, 49.65]) {
    const wallSide = px < 44 ? -1 : 1;
    const p = _m(_cy(0.28, 0.28, 12.6, 16, true), pipeMat);
    p.rotation.x = _PI / 2;
    _ps(p, px, 0.25, 23.4);
    group.add(p);
    for (const fz of [17.1, 20.2, 23.4, 26.6, 29.7]) {
      const collar = _m(_cy(0.37, 0.37, 0.16, 16), steelMat);
      collar.rotation.x = _PI / 2;
      _ps(collar, px, 0.25, fz);
      const bracket = _m(_bx(0.45, 0.4, 0.22), steelMat);
      _ps(bracket, px + wallSide * 0.22, 0.25, fz);
      group.add(collar, bracket);
    }
    // End flange caps turning cleanly into concrete channel wall
    for (const ez of [17.1, 29.7]) {
      const cap = _m(_bx(0.75, 0.75, 0.22), steelMat);
      _ps(cap, px + wallSide * 0.15, 0.25, ez);
      group.add(cap);
    }
  }

  // 4. Tubular steel handrail stanchions along South Plaza parapet & Dam Crest (InstancedMesh)
  // R07 Pillar 3: Bolted square steel stanchion baseplates + 4 ASTM A325 hex anchor bolts under every handrail post!
  const postGeo = _bx(0.1, 1.15, 0.1);
  const postCoords = [];
  for (let x = -36; x <= 36; x += 4.0) {
    postCoords.push([x, 1.35, 34.0]);
  }
  for (let x = -18; x <= 18; x += 4.0) {
    postCoords.push([x, 11.45, -38.0]);
  }
  const posts = new THREE.InstancedMesh(postGeo, steelMat, postCoords.length);
  const dummy = new THREE.Object3D();
  const basePlateGeo = _bx(0.19, 0.018, 0.19);
  const a325BoltGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.022, 6, 1, true);
  postCoords.forEach(([x, y, z], idx) => {
    _ps(dummy, x, y, z);
    dummy.updateMatrix();
    posts.setMatrixAt(idx, dummy.matrix);
    // Bolted square steel stanchion baseplate + 4 ASTM A325 hex anchor bolts seated on parapet coping
    const bY = y < 5 ? 1.205 : 11.305;
    const bp = _m(basePlateGeo, steelMat);
    _ps(bp, x, bY, z);
    group.add(bp);
    for (const bx of [-0.064, 0.064]) {
      for (const bz of [-0.064, 0.064]) {
        const bolt = _m(a325BoltGeo, darkGateMat);
        _ps(bolt, x + bx, bY + 0.016, z + bz);
        group.add(bolt);
      }
    }
  });
  posts.instanceMatrix.needsUpdate = true;
  group.add(posts);

  // Top horizontal handrail bar on South Plaza & Dam Crest south rim
  const railS = _m(_bx(74, 0.08, 0.08), steelMat);
  _ps(railS, 0, 1.9, 34.0);
  const railDam = _m(_bx(39, 0.08, 0.08), steelMat);
  _ps(railDam, 0, 12.0, -38.0);
  group.add(railS, railDam);

  // 5. R11 Pillar 2: Outer Dam Crest cobra-head streetlamp poles with bolted anchor flanges, hand-holes & dusk photocells!
  const lampHeadMat = _bm({ color: 0xffe4a3 });
  const sentinelCurve = _crv([
    _v3(0, 5.85, 0),
    _v3(0, 6.26, 0.34),
    _v3(0, 6.30, 0.78),
    _v3(0, 6.22, 1.06),
  ]);
  const sentinelArmGeo = _tub(sentinelCurve, 14, 0.048, 8, false);
  for (const lamp of DAM_OUTER_LAMP_POSITIONS) {
    const poleGrp = _g();
    _ps(poleGrp, lamp.x, lamp.y, lamp.z);
    addStreetLampPoleBase(poleGrp, 0, 0, 0, 0, 5.9, darkGateMat, steelMat, damMat);
    const arm = _m(sentinelArmGeo, steelMat);
    poleGrp.add(arm);
    const cobraGrp = _g();
    _ps(cobraGrp, 0, 6.14, 1.24);
    populateCobraHeadLuminaire(cobraGrp, steelMat, darkGateMat, lampHeadMat, lampHeadMat);
    poleGrp.add(cobraGrp);
    group.add(poleGrp);
  }

  // =========================================================================
  // 6. R04 PILLAR 1: COURTYARD DRAINAGE GUTTERS, PUMP HOUSE & CONTROL CORRIDOR RMC/NEMA/FIRE-ALARM,
  //    AND DAM HYDROLOGICAL METRIC ELEVATION STAFF GAUGES!
  // =========================================================================
  const darkIronInfra = _mkM(0x222c38, 0.40, 0.80);
  const sumpDarkMat = _mkM(0x0a0f15, 0.90, 0.08);
  const rmcSteelMat = _mkM(0x748596, 0.40, 0.80);
  const nemaCastMat = _mkM(0x566472, 0.52, 0.70);
  const infraBrassMat = _mkM(0xc99c4a, 0.30, 0.86);
  const fireRedMat = _mkM(0xa6201c, 0.38, 0.32);
  const whitePullMat = _mkM(0xd6dde4, 0.48, 0.08);

  // Courtyard low-side flush slotted cast-iron drainage gutter runs (zero collision interference!)
  addSlottedDrainageTrench(group, -19.0, -8.75, -4.0, -8.75, 4.0, 0.34, darkIronInfra, sumpDarkMat);
  addSlottedDrainageTrench(group, 4.0, -8.75, 19.0, -8.75, 4.0, 0.34, darkIronInfra, sumpDarkMat);

  // Control Room south exterior corridor wall: RMC conduit trunk + NEMA 4X box + Red Fire-Alarm Pull Station!
  addWallUtilityRun(group, {
    wallPos: { x: -5.4, y: 4.0, z: -9.66 },
    rotY: 0,
    runSpan: 6.2,
    conduitY: 1.66,
    nemaX: 0.95,
    fireX: 2.15,
    includeFireAlarm: true,
    conduitMat: rmcSteelMat,
    clampMat: darkIronInfra,
    nemaMat: nemaCastMat,
    brassMat: infraBrassMat,
    redMat: fireRedMat,
    whiteMat: whitePullMat,
  });

  // Zone B Pump House south entrance wall: RMC conduit + NEMA 4X box + Red Fire-Alarm Pull Station!
  addWallUtilityRun(group, {
    wallPos: { x: 53.8, y: 0.0, z: 12.56 },
    rotY: _PI,
    runSpan: 5.4,
    conduitY: 1.64,
    nemaX: 0.55,
    fireX: 1.65,
    includeFireAlarm: true,
    conduitMat: rmcSteelMat,
    clampMat: darkIronInfra,
    nemaMat: nemaCastMat,
    brassMat: infraBrassMat,
    redMat: fireRedMat,
    whiteMat: whitePullMat,
  });

  // R08 Pillar 2: Zone B Pump House overhead stucco-embossed aluminum-clad main steam/discharge header pipe,
  // 2-piece mitered aluminum elbows & galvanized clevis hangers with MSS SP-58 insulation saddle shields (?cam=pumpClose!)
  const facCladMat = getSharedPipeCladdingMat();
  const pumpHeaderGeo = createCladPipeGeo(0.18, 12.2, 14);
  pumpHeaderGeo.rotateX(_PI / 2);
  const pumpHeader = _m(pumpHeaderGeo, facCladMat);
  _ps(pumpHeader, 43.78, 3.68, 6.2);
  const pumpDropGeo = createCladPipeGeo(0.18, 0.72, 14);
  const pumpDrop = _m(pumpDropGeo, facCladMat);
  _ps(pumpDrop, 43.78, 3.34, 8.0);
  group.add(pumpHeader, pumpDrop);
  addMiteredAluminumElbow(group, 43.78, 3.68, 8.0, 0.18, [0, 0, -1], [0, -1, 0], facCladMat, rmcSteelMat);
  addMiteredAluminumElbow(group, 43.78, 3.68, 12.3, 0.18, [0, 0, -1], [0, 1, 0], facCladMat, rmcSteelMat);
  for (const hz of [1.4, 4.6, 9.6, 11.4]) {
    addClevisHanger(group, 43.78, 3.68, hz, 0.18, 6.80, 'z', rmcSteelMat, darkIronInfra);
  }

  // R08 Pillar 2: Control Room south exterior eaves insulated aluminum-clad utility pipe runs (cleanly above windows y=8.26!)
  const ctrlExtPipeGeo = createCladPipeGeo(0.11, 5.1, 14);
  ctrlExtPipeGeo.rotateZ(_PI / 2);
  for (const [cxMid, dirIn] of [[-7.0, 1], [7.0, -1]]) {
    const extPipe = _m(ctrlExtPipeGeo, facCladMat);
    _ps(extPipe, cxMid, 8.26, -9.56);
    group.add(extPipe);
    const innerX = cxMid + dirIn * 2.55;
    addMiteredAluminumElbow(group, innerX, 8.26, -9.56, 0.11, [-dirIn, 0, 0], [0, 0, -1], facCladMat, rmcSteelMat);
    for (const hx of [cxMid - 1.6, cxMid, cxMid + 1.6]) {
      addClevisHanger(group, hx, 8.26, -9.56, 0.11, 8.60, 'x', rmcSteelMat, darkIronInfra);
    }
  }

  // Dam Concrete Elevation Staff Gauges (EL. 1472M / 1470M / 1468M metric E-pattern plates!)
  if (!sharedStaffGaugeMat) {
    sharedStaffGaugeMat = _sm({
      map: createStaffGaugeTexture(),
      roughness: 0.52,
      metalness: 0.16,
    });
    _sr(sharedStaffGaugeMat);
  }
  const addStaffGauge = (x, y, z, rotY, h = 4.2) => {
    const sgGrp = _g();
    _ps(sgGrp, x, y, z);
    sgGrp.rotation.y = rotY;
    _sr(sgGrp);
    const back = _m(_bx(0.62, h + 0.06, 0.028), darkIronInfra);
    const face = _m(_pl(0.56, h), sharedStaffGaugeMat);
    face.position.z = 0.018;
    sgGrp.add(back, face);
    group.add(sgGrp);
  };
  // Mounted prominently on Dam Crest spillway intake piers & spillway basin intake abutments!
  // R05 Fix: Relocate Pier ±24 gauges cleanly onto pier left/right outer edges (x=±25.30) for zero overlap with HELIOS DAM stencil!
  addStaffGauge(DAM_CREST_STAFF_GAUGE_BOUNDS.x, DAM_CREST_STAFF_GAUGE_BOUNDS.y, DAM_CREST_STAFF_GAUGE_BOUNDS.z, 0, 4.2);
  addStaffGauge(-DAM_CREST_STAFF_GAUGE_BOUNDS.x, DAM_CREST_STAFF_GAUGE_BOUNDS.y, DAM_CREST_STAFF_GAUGE_BOUNDS.z, 0, 4.2);
  addStaffGauge(-35.0, 12.6, -51.14, 0, 4.2);
  addStaffGauge(35.0, 12.6, -51.14, 0, 4.2);
  addStaffGauge(-18.0, 0.15, 11.16, 0, 3.8);
  addStaffGauge(18.0, 0.15, 11.16, 0, 3.8);

  // =========================================================================
  // 7. R04 PILLAR 2: DAM SPILLWAY RADIAL GATE WIRE-ROPE HOIST GANTRIES & INTAKE TRASH RACKS
  // Heavy modular dark-steel overhead cross-bridges, central geared hoist motor, twin ribbed winding drums,
  // dual tensioned steel lift cables & inclined heavy-bar intake trash-rack screens (100% batched!)
  // =========================================================================
  const hoistSteel = darkGateMat;
  const hoistBeamMat = steelMat;
  const ropeMat = _mkM(0x627282, 0.44, 0.78);
  for (const bayX of [-29.5, 29.5]) {
    const hGrp = _g();
    _ps(hGrp, bayX, 0, -52.25);

    // Paired vertical steel H-column portal legs + bolted pier baseplates rising from north parapet/pier ledges
    for (const lx of [-3.35, 3.35]) {
      const col = _m(_bb(0.42, 4.3, 0.46, 0.02, 1), hoistSteel);
      _ps(col, lx, 13.55, 0);
      const foot = _m(_bx(0.68, 0.16, 0.74), hoistSteel);
      _ps(foot, lx, 11.48, 0);
      const gusset = _m(_bx(0.95, 0.24, 0.28), hoistSteel);
      _ps(gusset, lx * 0.86, 15.05, 0);
      gusset.rotation.z = lx < 0 ? 0.65 : -0.65;
      hGrp.add(col, foot, gusset);
    }

    // Twin overhead steel I-beam cross-bridges (web + top/bottom flanges) spanning the 6.7m spillway bay!
    for (const bz of [-0.42, 0.42]) {
      const web = _m(_bx(7.2, 0.48, 0.08), hoistSteel);
      _ps(web, 0, 15.48, bz);
      const topFlange = _m(_bx(7.25, 0.07, 0.28), hoistBeamMat);
      _ps(topFlange, 0, 15.74, bz);
      const botFlange = _m(_bx(7.25, 0.07, 0.28), hoistBeamMat);
      _ps(botFlange, 0, 15.22, bz);
      hGrp.add(web, topFlange, botFlange);
    }
    // Service walkway deck grating + top safety rail across hoist gantry bridge
    const walkDeck = _m(_bx(6.8, 0.07, 0.82), hoistSteel);
    _ps(walkDeck, 0, 15.80, 0);
    const railTop = _m(_bx(6.9, 0.05, 0.05), hoistBeamMat);
    _ps(railTop, 0, 16.75, 0.42);
    hGrp.add(walkDeck, railTop);
    for (const rx of [-3.2, -1.6, 0, 1.6, 3.2]) {
      const post = _m(_bx(0.05, 0.96, 0.05), hoistBeamMat);
      _ps(post, rx, 16.28, 0.42);
      hGrp.add(post);
    }

    // Central Geared Electric Hoist Drive Motor + Reduction Gearbox + Horizontal Torque Shafts!
    const gearbox = _m(_bb(0.74, 0.62, 0.64, 0.025, 1), hoistSteel);
    _ps(gearbox, 0, 16.12, 0);
    const driveMotor = _m(_cy(0.32, 0.32, 0.88, 14), hoistBeamMat);
    driveMotor.rotation.x = _PI / 2;
    _ps(driveMotor, 0, 16.14, -0.68);
    const torqueShaft = _m(_cy(0.068, 0.068, 4.8, 8, true), ropeMat);
    torqueShaft.rotation.z = _PI / 2;
    _ps(torqueShaft, 0, 16.10, 0);
    hGrp.add(gearbox, driveMotor, torqueShaft);

    // Twin Ribbed Wire-Rope Winding Drums + End Flanges + Dual Tensioned Lift Cables!
    for (const dx of [-2.15, 2.15]) {
      const drum = _m(_cy(0.40, 0.40, 0.86, 14, true), hoistSteel);
      drum.rotation.z = _PI / 2;
      _ps(drum, dx, 16.10, 0);
      hGrp.add(drum);
      for (const fx of [-0.44, 0.44]) {
        const flange = _m(_cy(0.54, 0.54, 0.075, 14), hoistBeamMat);
        flange.rotation.z = _PI / 2;
        _ps(flange, dx + fx, 16.10, 0);
        const pillow = _m(_bx(0.14, 0.42, 0.34), hoistSteel);
        _ps(pillow, dx + fx * 1.24, 15.96, 0);
        hGrp.add(flange, pillow);
      }
      // 4 machined wire-rope wrap ribs around each winding drum
      for (let wr = -1.5; wr <= 1.5; wr += 1) {
        const wrap = _m(_cy(0.43, 0.43, 0.055, 10), ropeMat);
        wrap.rotation.z = _PI / 2;
        _ps(wrap, dx + wr * 0.19, 16.10, 0);
        hGrp.add(wrap);
      }
      // Dual tensioned braided steel lift cables descending straight into the spillway radial gate arms!
      for (const cxOff of [-0.18, 0.18]) {
        const cable = _m(_cy(0.028, 0.028, 10.6, 5, true), ropeMat);
        _ps(cable, dx + cxOff, 10.8, 0.30);
        hGrp.add(cable);
      }
    }

    // R05 Fix: Recessed dark concrete/steel spillway intake bay (dark wet intake cavity behind bars,
    // heavy side vertical steel guide channels, top lintel beam & bolted floor intake sill curb!)
    const intakeWellBack = _m(_bx(5.96, 1.56, 0.16), sumpDarkMat);
    _ps(intakeWellBack, 0, 10.76, 1.07);
    _sr(intakeWellBack);
    const intakeLintel = _m(_bb(6.58, 0.34, 0.46, 0.025, 1), hoistSteel);
    _ps(intakeLintel, 0, 11.56, 1.12);
    const intakeLintelCap = _m(_bx(6.62, 0.07, 0.50), hoistBeamMat);
    _ps(intakeLintelCap, 0, 11.74, 1.12);
    const intakeSillCurb = _m(_bb(6.48, 0.14, 0.52, 0.018, 1), hoistSteel);
    _ps(intakeSillCurb, 0, 10.07, 1.24);
    const intakeSillTrough = _m(_bx(5.94, 0.06, 0.24), sumpDarkMat);
    _ps(intakeSillTrough, 0, 10.12, 1.22);
    hGrp.add(intakeWellBack, intakeLintel, intakeLintelCap, intakeSillCurb, intakeSillTrough);

    // Side vertical steel C-channel guide tracks & bolted sill anchor bolts
    for (const gx of [-3.06, 3.06]) {
      const guideWeb = _m(_bb(0.24, 1.66, 0.44, 0.015, 1), hoistSteel);
      _ps(guideWeb, gx, 10.82, 1.14);
      const guideLip = _m(_bx(0.10, 1.64, 0.12), hoistBeamMat);
      _ps(guideLip, gx + (gx < 0 ? 0.10 : -0.10), 10.82, 1.33);
      hGrp.add(guideWeb, guideLip);
    }
    for (let ab = 0; ab < 6; ab += 1) {
      const abx = -2.6 + (ab / 5) * 5.2;
      const sillBolt = _m(_cy(0.024, 0.024, 0.05, 6), hoistBeamMat);
      _ps(sillBolt, abx, 10.15, 1.44);
      hGrp.add(sillBolt);
    }

    // Inclined Heavy-Bar Steel Intake Trash-Rack Bar Screen seated cleanly inside recessed intake sill & channels!
    const rackGrp = _g();
    _ps(rackGrp, 0, 10.68, 1.18);
    rackGrp.rotation.x = 0.19;
    _sr(rackGrp);
    const rackFrameL = _m(_bx(0.14, 1.85, 0.18), hoistSteel);
    rackFrameL.position.x = -2.92;
    const rackFrameR = rackFrameL.clone();
    rackFrameR.position.x = 2.92;
    rackGrp.add(rackFrameL, rackFrameR);
    for (const ty of [-0.62, 0.04, 0.68]) {
      const tieBar = _m(_bx(5.96, 0.11, 0.16), hoistBeamMat);
      tieBar.position.y = ty;
      rackGrp.add(tieBar);
    }
    const barCount = 13;
    for (let b = 0; b < barCount; b += 1) {
      const bx = -2.64 + (b / (barCount - 1)) * 5.28;
      const bar = _m(_bx(0.052, 1.82, 0.13), hoistSteel);
      bar.position.x = bx;
      rackGrp.add(bar);
    }
    hGrp.add(rackGrp);

    group.add(hGrp);
  }

  return group;
}

// Multi-layer 3D sculpted alpine canyon mountain ranges with triplanar rock strata, conifer forest,
// luminous multi-layer valley mist, drifting peak clouds, and directional storm-lightning relief!
export function createCanyonMountainRanges() {
  return createAlpineMountainRanges();
}

// Hero Cable Car Cabin + Gantry Pulley Wheels (rain-streaked glass, chamfered shields & internal static batching!).
export function createHeroCableCar(origin, metalTex, hazardTex) {
  const cableCarGroup = _g();
  cableCarGroup.position.copy(origin);

  const frameMat = _sm({
    color: 0x526b82,
    map: metalTex.map,
    roughnessMap: metalTex.roughnessMap,
    roughness: 0.44,
    metalness: 0.62,
  });
  const darkMat = _mkM(0x263442, 0.5, 0.72);
  // Animated rain-streaked panoramic cabin glass!
  const glassMat = createRainGlassMaterial({ interiorGlow: false, opacity: 0.38 });
  const hazardMat = _sm({ map: hazardTex, roughness: 0.52 });

  // R03: Industrial 256x256 diamond-plate anti-slip steel cabin deck + worn caution doorway threshold!
  const diamondTex = createDiamondPlateTextures();
  const diamondFloorMat = _sm({
    color: 0x8694a2,
    map: diamondTex.map,
    roughnessMap: diamondTex.roughnessMap,
    bumpMap: diamondTex.bumpMap,
    bumpScale: 0.036,
    roughness: 0.78,
    metalness: 0.76,
  });
  _sr(diamondFloorMat);
  const thresholdTex = createWeatheredSafetyStripeTextures({ seedOffset: 887, stairWear: true });
  const thresholdMat = _sm({
    color: 0xffffff,
    map: thresholdTex.map,
    roughnessMap: thresholdTex.roughnessMap,
    bumpMap: thresholdTex.bumpMap,
    bumpScale: 0.028,
    emissive: 0x241a04,
    emissiveIntensity: 0.04,
    roughness: 0.86,
    metalness: 0.14,
  });
  _sr(thresholdMat);

  // Heavy diamond-plate steel deck floor, roof & bolted weathered caution doorway threshold
  const floor = _m(
    tileBoxUVs(_bx(5.2, 0.24, 4.8), 5.2, 0.24, 4.8, 0.76),
    diamondFloorMat
  );
  _ps(floor, 0, 0.1, 0);
  const doorThreshold = _m(_bx(2.36, 0.026, 0.34), thresholdMat);
  _ps(doorThreshold, 0, 0.228, 2.22);
  const thresholdTrim = _m(_bb(2.42, 0.022, 0.045, 0.005, 1), darkMat);
  _ps(thresholdTrim, 0, 0.226, 2.04);
  const roof = _m(_bx(5.5, 0.3, 5.1), frameMat);
  _ps(roof, 0, 3.28, 0);
  const roofTrim = _m(tileBoxUVs(_bx(5.6, 0.16, 5.2), 5.6, 0.16, 5.2, 0.8), hazardMat);
  _ps(roofTrim, 0, 3.12, 0);
  cableCarGroup.add(floor, doorThreshold, thresholdTrim, roof, roofTrim);

  // Side & rear walls: armored lower half + MERGED panoramic rain-glass panes (1 DC instead of 3 -> saves 4 DCs across main+refl!)
  for (const sx of [-2.55, 2.55]) {
    const lower = _m(_bx(0.26, 1.35, 4.7), frameMat);
    _ps(lower, sx, 0.72, 0);
    const mullion = _m(_bx(0.2, 1.8, 0.18), darkMat);
    _ps(mullion, sx, 2.25, 0);
    cableCarGroup.add(lower, mullion);
  }
  const backLower = _m(_bx(5.3, 1.35, 0.26), frameMat);
  _ps(backLower, 0, 0.72, -2.35);
  cableCarGroup.add(backLower);

  const glassBoxes = [
    _bx(0.08, 1.72, 4.3).toNonIndexed().translate(-2.55, 2.25, 0),
    _bx(0.08, 1.72, 4.3).toNonIndexed().translate(2.55, 2.25, 0),
    _bx(4.8, 1.72, 0.08).toNonIndexed().translate(0, 2.25, -2.35),
  ];
  let gVerts = 0;
  for (const gb of glassBoxes) gVerts += gb.attributes.position.count;
  const gPos = new Float32Array(gVerts * 3);
  const gNrm = new Float32Array(gVerts * 3);
  const gUv = new Float32Array(gVerts * 2);
  let gOff = 0;
  for (const gb of glassBoxes) {
    const c = gb.attributes.position.count;
    gPos.set(gb.attributes.position.array, gOff * 3);
    gNrm.set(gb.attributes.normal.array, gOff * 3);
    gUv.set(gb.attributes.uv.array, gOff * 2);
    gOff += c;
    gb.dispose();
  }
  const mergedCabinGlassGeo = new THREE.BufferGeometry();
  mergedCabinGlassGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  mergedCabinGlassGeo.setAttribute('normal', new THREE.BufferAttribute(gNrm, 3));
  mergedCabinGlassGeo.setAttribute('uv', new THREE.BufferAttribute(gUv, 2));
  mergedCabinGlassGeo.computeBoundingBox();
  mergedCabinGlassGeo.computeBoundingSphere();
  const mergedCabinGlass = _m(mergedCabinGlassGeo, glassMat);
  cableCarGroup.add(mergedCabinGlass);

  // 4 corner structural columns
  for (const [cx, cz] of [
    [-2.52, -2.32],
    [2.52, -2.32],
    [-2.52, 2.28],
    [2.52, 2.28],
  ]) {
    const col = _m(_bx(0.32, 3.25, 0.32), darkMat);
    _ps(col, cx, 1.65, cz);
    cableCarGroup.add(col);
  }

  // Half-height chamfered tactical blast shields + vulcanized rubber dock bumpers flanking cabin doorway
  const rubberMat = _mkM(0x151a22, 0.86, 0.08);
  const chromeMat = _mkM(0xbfd0e0, 0.18, 0.94);
  for (const sx of [-1.75, 1.75]) {
    const shield = _m(_bb(1.3, 1.18, 0.42, 0.035, 0.85), hazardMat);
    _ps(shield, sx, 0.59, 2.05);
    const cap = _m(_bb(1.36, 0.1, 0.48, 0.02, 0.85), darkMat);
    _ps(cap, sx, 1.2, 2.05);
    const dockBumper = _m(_bb(0.42, 0.22, 0.14, 0.03, 1), rubberMat);
    _ps(dockBumper, sx, 0.36, 2.32);
    cableCarGroup.add(shield, cap, dockBumper);
  }

  // Iter 34: Interior passenger bench, stainless vertical grab-poles, overhead grab-rail & hanging hand-straps!
  const benchSeat = _m(_bb(0.52, 0.07, 3.3, 0.015, 1), frameMat);
  _ps(benchSeat, -2.14, 0.64, -0.1);
  cableCarGroup.add(benchSeat);
  for (const bz of [-1.4, 0.0, 1.2]) {
    const bLeg = _m(_bx(0.08, 0.50, 0.08), darkMat);
    _ps(bLeg, -2.0, 0.38, bz);
    cableCarGroup.add(bLeg);
  }
  for (const [gx, gz] of [
    [-1.12, -1.35],
    [1.12, -1.35],
  ]) {
    const grabPole = _m(_cy(0.026, 0.026, 2.95, 10, true), chromeMat);
    _ps(grabPole, gx, 1.66, gz);
    cableCarGroup.add(grabPole);
  }
  const topGrabBar = _m(_cy(0.022, 0.022, 3.5, 8, true), chromeMat);
  topGrabBar.rotation.x = _PI / 2;
  _ps(topGrabBar, -1.12, 2.68, -0.1);
  cableCarGroup.add(topGrabBar);
  for (const sz of [-1.0, -0.2, 0.6]) {
    const strap = _m(_bx(0.014, 0.24, 0.028), rubberMat);
    _ps(strap, -1.12, 2.54, sz);
    const loop = _m(_tor(0.068, 0.014, 5, 10), rubberMat);
    loop.rotation.y = _PI / 2;
    _ps(loop, -1.12, 2.38, sz);
    cableCarGroup.add(strap, loop);
  }

  // Iter 34: Forged arched suspension yoke, twin hydraulic shock dampers & 4-wheel grooved cable trolley bogie!
  const yokeArchCurve = _crv([
    _v3(-1.35, 3.35, 0),
    _v3(-1.05, 4.45, 0),
    _v3(-0.55, 5.35, 0),
    _v3(0.55, 5.35, 0),
    _v3(1.05, 4.45, 0),
    _v3(1.35, 3.35, 0),
  ]);
  const yokeArch = _m(_tub(yokeArchCurve, 16, 0.13, 8, false), darkMat);
  const yokeCross = _m(_bb(1.55, 0.24, 0.42, 0.03, 1), frameMat);
  _ps(yokeCross, 0, 5.35, 0);
  // Central vertical kingpin mast rising into 4-wheel bogie chassis
  const kingpin = _m(_cy(0.14, 0.16, 0.92, 12, true), darkMat);
  _ps(kingpin, 0, 5.82, 0);
  cableCarGroup.add(yokeArch, yokeCross, kingpin);
  // Twin diagonal hydraulic oscillation dampers (dark barrel + gleaming chrome piston rod)
  for (const sx of [-1, 1]) {
    const dampBody = _m(_cy(0.065, 0.065, 0.95, 8), darkMat);
    _ps(dampBody, sx * 0.56, 3.85, 0);
    dampBody.rotation.z = sx * 0.42;
    const dampRod = _m(_cy(0.032, 0.032, 0.85, 8, true), chromeMat);
    _ps(dampRod, sx * 0.30, 4.42, 0);
    dampRod.rotation.z = sx * 0.42;
    cableCarGroup.add(dampBody, dampRod);
  }
  // Articulated 4-wheel roller trolley bogie clamping directly onto twin overhead steel cables (x = ±0.55!)
  const bogieBeam = _m(_bb(1.66, 0.24, 3.1, 0.03, 1), frameMat);
  _ps(bogieBeam, 0, 6.26, 0);
  cableCarGroup.add(bogieBeam);
  // Machined grooved roller LatheGeometry for 4 trolley wheels
  const rollerGeo = _lth(
    [
      _v2(0.06, -0.09),
      _v2(0.28, -0.09),
      _v2(0.28, -0.05),
      _v2(0.19, 0.0),
      _v2(0.28, 0.05),
      _v2(0.28, 0.09),
      _v2(0.06, 0.09),
    ],
    12
  );
  rollerGeo.rotateZ(_PI / 2);
  for (const rx of [-0.55, 0.55]) {
    const sidePlate = _m(_bb(0.10, 0.44, 3.25, 0.015, 1), darkMat);
    _ps(sidePlate, rx + (rx < 0 ? -0.15 : 0.15), 6.44, 0);
    cableCarGroup.add(sidePlate);
    for (const rz of [-1.18, -0.40, 0.40, 1.18]) {
      const wheel = _m(rollerGeo, chromeMat);
      _ps(wheel, rx, 6.46, rz);
      const axle = _m(_cy(0.048, 0.048, 0.34, 8), darkMat);
      axle.rotation.z = _PI / 2;
      _ps(axle, rx, 6.46, rz);
      cableCarGroup.add(wheel, axle);
    }
  }

  // R03: Exterior rear-corner steel maintenance access ladder ascending straight to roof suspension bogie!
  const ladX = -2.78;
  const ladZ0 = -2.06;
  const ladZ1 = -1.56;
  const ladBotY = 0.28;
  const ladTopY = 3.55;
  for (const lz of [ladZ0, ladZ1]) {
    // Vertical tubular steel side rail
    const stile = _m(_cy(0.024, 0.024, ladTopY - ladBotY, 10), darkMat);
    _ps(stile, ladX, (ladBotY + ladTopY) * 0.5, lz);
    // Curved safety return handrail hooking cleanly onto roof deck
    const hookCurve = _crv([
      _v3(ladX, ladTopY, lz),
      _v3(ladX, ladTopY + 0.58, lz),
      _v3(ladX + 0.24, ladTopY + 0.64, lz),
      _v3(ladX + 0.44, ladTopY + 0.32, lz),
      _v3(ladX + 0.44, ladTopY - 0.12, lz),
    ]);
    const hookRail = _m(_tub(hookCurve, 12, 0.022, 8, false), darkMat);
    cableCarGroup.add(stile, hookRail);
    // Standoff mounting brackets bolting ladder rails rigidly onto exterior cabin wall
    for (const by of [0.58, 1.52, 2.52, 3.26]) {
      const brk = _m(_bx(0.24, 0.055, 0.055), darkMat);
      _ps(brk, ladX + 0.11, by, lz);
      cableCarGroup.add(brk);
    }
  }
  const rungCount = 10;
  for (let r = 0; r < rungCount; r += 1) {
    const ry = ladBotY + 0.24 + r * 0.32;
    const rung = _m(_cy(0.015, 0.015, ladZ1 - ladZ0 + 0.02, 8), chromeMat);
    rung.rotation.x = _PI / 2;
    _ps(rung, ladX, ry, (ladZ0 + ladZ1) * 0.5);
    cableCarGroup.add(rung);
  }

  // R03: Twin Exterior Front Roof-Mounted Industrial Floodlight Housings (finned cast shells, yokes, visors & warm lenses!)
  // Uses MeshBasicMaterial so lenses merge directly into cabinLamp's batch inside cableCarGroup (zero extra Draw Call!)
  const floodLensMat = _bm({ color: 0xffe4a8 });
  for (const fx of [-1.48, 1.48]) {
    const flGrp = _g();
    _ps(flGrp, fx, 3.54, 2.48);
    // Bolted U-yoke mounting bracket anchored solidly onto front cabin roof fascia
    const yokeBase = _m(_bb(0.24, 0.04, 0.14, 0.006, 1), darkMat);
    _ps(yokeBase, 0, -0.11, -0.04);
    for (const sx of [-0.24, 0.24]) {
      const yokeArm = _m(_bx(0.036, 0.18, 0.075), darkMat);
      _ps(yokeArm, sx, -0.03, -0.02);
      flGrp.add(yokeArm);
    }
    // Tilted cast-aluminum rectangular floodlight housing with cooling fins, protective glare visor & wire grill
    const headGrp = _g();
    headGrp.rotation.x = 0.24;
    const housing = _m(_bb(0.44, 0.26, 0.20, 0.018, 1), darkMat);
    for (let fin = -2; fin <= 2; fin += 1) {
      const cFin = _m(_bx(0.38, 0.016, 0.045), darkMat);
      _ps(cFin, 0, fin * 0.044, -0.115);
      headGrp.add(cFin);
    }
    const visor = _m(_bb(0.46, 0.022, 0.16, 0.005, 1), frameMat);
    _ps(visor, 0, 0.135, 0.12);
    const lens = _m(_pl(0.36, 0.19), floodLensMat);
    _ps(lens, 0, 0, 0.104);
    // Protective wire guard bars across floodlight lens
    for (const gy of [-0.055, 0.0, 0.055]) {
      const gBar = _m(_bx(0.38, 0.010, 0.012), chromeMat);
      _ps(gBar, 0, gy, 0.114);
      headGrp.add(gBar);
    }
    headGrp.add(housing, visor, lens);
    flGrp.add(yokeBase, headGrp);
    cableCarGroup.add(flGrp);
  }

  // Interior glowing ceiling light panel
  const cabinLamp = _m(
    _bx(2.2, 0.1, 0.65),
    _bm({ color: 0xc2ecff })
  );
  _ps(cabinLamp, 0, 3.08, 0);
  cableCarGroup.add(cabinLamp);

  // Detailed Winch Control Console inside cabin with live shatterable display
  const winchConsole = _m(_bb(0.68, 1.22, 0.72, 0.02, 1), darkMat);
  _ps(winchConsole, 1.75, 0.62, 0);
  const winchDisplay = createLiveScadaDisplay(0);
  const winchScreenMat = _sm({
    map: winchDisplay.texture,
    emissive: 0xffffff,
    emissiveMap: winchDisplay.texture,
    emissiveIntensity: 0.9,
    roughness: 0.16,
  });
  winchScreenMat.userData.dynamicMat = true;
  _sr(winchScreenMat);
  const winchScreen = _m(_pl(0.54, 0.38), winchScreenMat);
  _ps(winchScreen, 1.75, 1.28, 0.14);
  winchScreen.rotation.x = -0.65;

  const winchLedMat = _sm({
    color: 0xffb703,
    emissive: 0xffaa00,
    emissiveIntensity: 1.6,
  });
  _sr(winchLedMat);
  const winchBeacon = _m(_cy(0.14, 0.16, 0.24, 24), winchLedMat);
  _ps(winchBeacon, 1.75, 1.36, -0.2);
  cableCarGroup.add(winchConsole, winchScreen, winchBeacon);

  // Batch static sub-meshes inside cableCarGroup directly in its local space to save ~40 draw calls!
  winchLedMat.userData.dynamicMat = true;
  batchStaticLevelMeshes(cableCarGroup, [winchBeacon, winchScreen]);

  return {
    cableCarGroup,
    winchLedMat,
    rainGlassMat: glassMat,
    winchScreenEntry: { id: 'scada_winch', display: winchDisplay, mat: winchScreenMat, broken: false },
  };
}

// Shared high-detail industrial luminaire geometry cache (zero duplicate geometry allocations!)
let sharedLampGeos = null;
function getSharedLampGeos() {
  if (sharedLampGeos) return sharedLampGeos;

  // 1. Sculpted parabolic porcelain-enamel industrial reflector outer bell (16 smooth radial segs)
  const bellPts = [
    _v2(0.085, 0.18),
    _v2(0.115, 0.16),
    _v2(0.135, 0.10),
    _v2(0.185, 0.06),
    _v2(0.285, 0.015),
    _v2(0.395, -0.038),
    _v2(0.415, -0.056),
  ];
  const outerBell = _lth(bellPts, 16);
  outerBell.computeVertexNormals();

  // 2. Inner reflective white porcelain parabolic liner (reversed point order -> downward/inward normals!)
  const innerPts = [
    _v2(0.402, -0.052),
    _v2(0.382, -0.036),
    _v2(0.275, 0.012),
    _v2(0.175, 0.055),
    _v2(0.118, 0.095),
    _v2(0.060, 0.102),
  ];
  const innerLiner = _lth(innerPts, 16);
  innerLiner.computeVertexNormals();

  // 3. Sculpted industrial pear-shaped HID glass bulb envelope (12 smooth radial segs!)
  const bulbPts = [
    _v2(0.044, 0.042),
    _v2(0.046, 0.008),
    _v2(0.072, -0.036),
    _v2(0.094, -0.092),
    _v2(0.088, -0.145),
    _v2(0.056, -0.182),
    _v2(0.004, -0.196),
  ];
  const glassBulb = _lth(bulbPts, 12);
  glassBulb.computeVertexNormals();

  // 4. Curved steel protective wire blast guard cage ribs (6 lean ribs around bulb — saves ~42k tris across 20 lamps!)
  const cageRibGeos = [];
  for (let i = 0; i < 6; i += 1) {
    const ang = (i / 6) * _PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const curve = new THREE.QuadraticBezierCurve3(
      _v3(ca * 0.39, -0.056, sa * 0.39),
      _v3(ca * 0.23, -0.225, sa * 0.23),
      _v3(ca * 0.105, -0.242, sa * 0.105)
    );
    cageRibGeos.push(_tub(curve, 6, 0.0065, 5, false));
  }

  // 3b. Merge inner HID filament tube + arc ring into 1 single draw-call geometry per luminaire (saves 17 DCs!)
  const fTube = _cy(0.015, 0.019, 0.115, 10).toNonIndexed();
  fTube.translate(0, -0.062, 0);
  const fRing = _tor(0.026, 0.006, 6, 12).toNonIndexed();
  fRing.rotateX(_PI / 2);
  fRing.translate(0, -0.095, 0);
  const n1 = fTube.attributes.position.count;
  const n2 = fRing.attributes.position.count;
  const fPos = new Float32Array((n1 + n2) * 3);
  const fNrm = new Float32Array((n1 + n2) * 3);
  fPos.set(fTube.attributes.position.array, 0);
  fPos.set(fRing.attributes.position.array, n1 * 3);
  fNrm.set(fTube.attributes.normal.array, 0);
  fNrm.set(fRing.attributes.normal.array, n1 * 3);
  const filamentCombined = new THREE.BufferGeometry();
  filamentCombined.setAttribute('position', new THREE.BufferAttribute(fPos, 3));
  filamentCombined.setAttribute('normal', new THREE.BufferAttribute(fNrm, 3));
  fTube.dispose();
  fRing.dispose();

  // 5. R07 Pillar 2: Explosion-Proof Vapor-Tight Bulkhead Fixture Shared Geometries (lean & crisp!)
  // Canonical space: wall mounting flange at z = 0, prismatic globe & protective wire cage project along +Z!
  const bhHousingPts = [
    _v2(0.132, 0.0),
    _v2(0.132, 0.022),
    _v2(0.114, 0.066),
    _v2(0.095, 0.072),
  ];
  const bulkheadHousing = _lth(bhHousingPts, 8);
  bulkheadHousing.rotateX(_PI / 2);
  bulkheadHousing.computeVertexNormals();

  // Heavy prismatic ribbed tempered glass diffuser dome (sculpted horizontal prismatic rings!)
  const bhDomePts = [
    _v2(0.096, 0.066),
    _v2(0.104, 0.092),
    _v2(0.090, 0.118),
    _v2(0.098, 0.148),
    _v2(0.074, 0.184),
    _v2(0.004, 0.212),
  ];
  const bulkheadPrismaticDome = _lth(bhDomePts, 10);
  bulkheadPrismaticDome.rotateX(_PI / 2);
  bulkheadPrismaticDome.computeVertexNormals();

  const bulkheadCageRibGeos = [];
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * _PI * 2 + _PI * 0.25;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const ribCurve = new THREE.QuadraticBezierCurve3(
      _v3(ca * 0.118, sa * 0.118, 0.064),
      _v3(ca * 0.128, sa * 0.128, 0.215),
      _v3(ca * 0.020, sa * 0.020, 0.232)
    );
    bulkheadCageRibGeos.push(_tub(ribCurve, 3, 0.0055, 3, false));
  }

  // 6. R11 Pillar 2: Aerodynamic Die-Cast Aluminum Cobra-Head Streetlamp & Bolted Anchor Pole Geos (lean!)
  const cobraShell = _sp(0.25, 10, 6, 0, _PI * 2, 0, _PI * 0.52);
  cobraShell.scale(0.84, 0.50, 1.64);
  const cobraSkirt = _cy(0.21, 0.22, 0.042, 10, true);
  cobraSkirt.scale(0.86, 1.0, 1.56);
  const cobraLens = _sp(0.185, 10, 5, 0, _PI * 2, _PI * 0.5, _PI * 0.5);
  cobraLens.scale(0.82, 0.42, 1.48);
  const cobraCore = _cy(0.055, 0.068, 0.036, 8, true);
  cobraCore.scale(0.85, 1.0, 1.45);
  const cobraNeck = _cy(0.052, 0.066, 0.28, 8, true);
  cobraNeck.rotateX(_PI / 2);

  sharedLampGeos = {
    outerBell,
    innerLiner,
    glassBulb,
    rolledLip: _tor(0.408, 0.013, 5, 16),
    ballastCap: _cy(0.085, 0.112, 0.11, 12),
    finGeo: _bx(0.016, 0.115, 0.058),
    socketGeo: _cy(0.050, 0.046, 0.058, 10),
    filamentCombined,
    cageRingTop: _tor(0.388, 0.0075, 5, 16),
    cageRingMid: _tor(0.225, 0.0065, 5, 12),
    cageRingBot: _tor(0.105, 0.007, 5, 10),
    cageRibGeos,
    canopyPlate: _cy(0.155, 0.168, 0.036, 12),
    glandNut: _cy(0.068, 0.068, 0.042, 6),
    bulkheadHousing,
    bulkheadPrismaticDome,
    bulkheadCore: _cy(0.024, 0.028, 0.105, 6),
    bulkheadGasket: _tor(0.106, 0.012, 4, 8),
    bulkheadCageRing: _tor(0.118, 0.0065, 3, 8),
    bulkheadCageMidRing: _tor(0.102, 0.0055, 3, 8),
    bulkheadCageRibGeos,
    bulkheadEar: _bx(0.046, 0.040, 0.018),
    bulkheadEarBolt: new THREE.CylinderGeometry(0.008, 0.008, 0.024, 6, 1, true),
    bulkheadNptCollar: new THREE.CylinderGeometry(0.028, 0.030, 0.046, 6, 1, true),
    bulkheadConduitStub: new THREE.CylinderGeometry(0.017, 0.017, 0.11, 6, 1, true),
    cobraShell,
    cobraSkirt,
    cobraLens,
    cobraCore,
    cobraNeck,
    cobraRib: _bx(0.016, 0.022, 0.28),
    cobraPhotocellBase: _cy(0.036, 0.040, 0.028, 8, true),
    cobraPhotocellCap: _cy(0.033, 0.035, 0.046, 8),
    polePedestal: _bx(0.56, 0.14, 0.56),
    poleFlange: _bx(0.42, 0.042, 0.42),
    poleCollar: _cy(0.142, 0.168, 0.075, 10, true),
    poleAnchorBolt: _cy(0.013, 0.013, 0.088, 6, true),
    poleAnchorNut: _cy(0.023, 0.023, 0.022, 6),
    handHoleBezel: _bx(0.128, 0.30, 0.026),
    handHolePlate: _bx(0.102, 0.26, 0.018),
    handHoleScrew: _cy(0.010, 0.010, 0.014, 5, true),
  };
  sharedLampGeos.handHoleScrew.rotateX(_PI / 2);
  sharedLampGeos.bulkheadCore.rotateX(_PI / 2);
  sharedLampGeos.bulkheadEarBolt.rotateX(_PI / 2);
  sharedLampGeos.rolledLip.rotateX(_PI / 2);
  sharedLampGeos.cageRingTop.rotateX(_PI / 2);
  sharedLampGeos.cageRingMid.rotateX(_PI / 2);
  sharedLampGeos.cageRingBot.rotateX(_PI / 2);
  return sharedLampGeos;
}

// Shared static materials for industrial light fixtures so staticBatcher merges all lamps' cages, sockets & pole liners cleanly!
let sharedLampBrassMat = null;
let sharedLampWireMat = null;
let sharedLampNeopreneMat = null;
let sharedStaticPoleLinerMat = null;
let sharedBulkheadCastMat = null;

function ensureLampSharedMats() {
  if (!sharedLampBrassMat) {
    sharedLampBrassMat = _mkM(0xb89048, 0.34, 0.85);
  }
  if (!sharedLampWireMat) {
    sharedLampWireMat = _mkM(0x5c6b7a, 0.38, 0.84);
  }
  if (!sharedLampNeopreneMat) {
    sharedLampNeopreneMat = _mkM(0x14181e, 0.88, 0.06);
  }
  if (!sharedBulkheadCastMat) {
    sharedBulkheadCastMat = _mkM(0x3b4854, 0.48, 0.72);
  }
  if (!sharedStaticPoleLinerMat) {
    sharedStaticPoleLinerMat = _sm({
      color: 0xdce4ec,
      roughness: 0.24,
      metalness: 0.12,
      emissive: 0x7c5e34,
      emissiveIntensity: 0.38,
    });
  }
}

// R11 Pillar 2: Bolted cast-iron anchor flange, 4 galvanized L-anchor bolts & leveling nuts on concrete pedestal,
// tapered steel pole shaft, and recessed rectangular hand-hole cover plate with flush fastener screw!
export function addStreetLampPoleBase(parent, x, baseY, z, faceYaw, poleH, housingMat, poleMat, pedestalMat = null) {
  ensureLampSharedMats();
  const g = getSharedLampGeos();
  const baseGrp = _g();
  _ps(baseGrp, x, baseY, z);

  // Concrete pedestal footing + bolted square cast-iron anchor flange + gusset weld collar
  addPart(baseGrp, g.polePedestal, pedestalMat || housingMat, 0, 0.07, 0);
  addPart(baseGrp, g.poleFlange, housingMat, 0, 0.161, 0);
  addPart(baseGrp, g.poleCollar, poleMat, 0, 0.215, 0);

  // 4 protruding galvanized L-anchor bolts with lower leveling nuts & upper hex clamp nuts
  for (const bx of [-0.145, 0.145]) {
    for (const bz of [-0.145, 0.145]) {
      addPart(baseGrp, g.poleAnchorBolt, sharedLampWireMat, bx, 0.184, bz);
      addPart(baseGrp, g.poleAnchorNut, sharedLampWireMat, bx, 0.194, bz);
    }
  }

  // Tapered galvanized steel pole shaft rising cleanly from anchor flange collar
  const shaftH = Math.max(1.0, poleH - 0.16);
  addPart(baseGrp, _cy(0.070, 0.124, shaftH, 10, true), poleMat, 0, 0.16 + shaftH * 0.5, 0);

  // Recessed rectangular lower-shaft access hand-hole cover plate + flush stainless fastener screw
  const hh = _g();
  _ps(hh, 0, 0.78, 0);
  hh.rotation.y = faceYaw;
  addPart(hh, g.handHoleBezel, housingMat, 0, 0, 0.106);
  addPart(hh, g.handHolePlate, poleMat, 0, 0, 0.120);
  addPart(hh, g.handHoleScrew, sharedLampWireMat, 0, 0, 0.132);
  baseGrp.add(hh);

  parent.add(baseGrp);
  return baseGrp;
}

// R11 Pillar 2: Aerodynamic die-cast aluminum cobra-head streetlamp hood + dorsal cooling ribs +
// twist-lock ANSI C136.10 dusk-to-dawn photocell nub + downward prismatic diffused glass refractor lens!
function populateCobraHeadLuminaire(target, hoodMat, trimMat, lensMat, coreMat) {
  ensureLampSharedMats();
  const g = getSharedLampGeos();
  // Slip-fitter neck collar gripping curved gooseneck mast arm
  addPart(target, g.cobraNeck, trimMat, 0, 0.065, -0.34);
  // Aerodynamic clam-shell aluminum upper hood + perimeter gasket lip skirt
  addPart(target, g.cobraShell, hoodMat, 0, 0.055, 0.02);
  addPart(target, g.cobraSkirt, trimMat, 0, 0.036, 0.02);
  // 3 subtle longitudinal dorsal cooling ribs along rear ballast crown
  for (const rx of [-0.062, 0, 0.062]) {
    addPart(target, g.cobraRib, trimMat, rx, 0.155, -0.11);
  }
  // Top twist-lock dusk-to-dawn photocell nub (dark locking collar + translucent sensor cap)
  addPart(target, g.cobraPhotocellBase, sharedLampNeopreneMat, 0, 0.184, -0.08);
  addPart(target, g.cobraPhotocellCap, sharedBulkheadCastMat, 0, 0.218, -0.08);
  // Downward curved prismatic diffused glass refractor lens + glowing HID arc core
  const lens = addPart(target, g.cobraLens, lensMat, 0, 0.028, 0.04);
  lens.renderOrder = 4;
  const core = addPart(target, g.cobraCore, coreMat, 0, 0.016, 0.04);
  return { lens, core };
}

// Builds a copper-free cast-aluminum explosion-proof vapor-tight cage bulkhead luminaire projecting along local +Z!
function populateVaporTightBulkhead(target, g, housingMat, neopreneMat, wireMat, glassMat, coreMat) {
  const housing = _m(g.bulkheadHousing, housingMat);
  // Twin flanged wall mounting ears + hex lag bolts
  for (const sx of [-1, 1]) {
    const ear = _m(g.bulkheadEar, housingMat);
    _ps(ear, sx * 0.145, 0, 0.010);
    const bolt = _m(g.bulkheadEarBolt, wireMat);
    _ps(bolt, sx * 0.152, 0, 0.018);
    target.add(ear, bolt);
  }
  // Top threaded NPT conduit entry hex collar + stub
  const nptHub = _m(g.bulkheadNptCollar, housingMat);
  _ps(nptHub, 0, 0.132, 0.032);
  const condStub = _m(g.bulkheadConduitStub, wireMat);
  _ps(condStub, 0, 0.205, 0.032);
  // Dark neoprene vapor-tight sealing gasket collar
  const gasket = _m(g.bulkheadGasket, neopreneMat);
  _ps(gasket, 0, 0, 0.066);
  // Heavy prismatic ribbed tempered glass diffuser dome + warm inner filament core
  const dome = _m(g.bulkheadPrismaticDome, glassMat);
  dome.renderOrder = 4;
  const core = _m(g.bulkheadCore, coreMat);
  _ps(core, 0, 0, 0.125);
  // Welded matte-steel protective wire guard cage (outer retention ring, mid ring & 4 curved axial ribs!)
  const outerRing = _m(g.bulkheadCageRing, wireMat);
  _ps(outerRing, 0, 0, 0.072);
  const midRing = _m(g.bulkheadCageMidRing, wireMat);
  _ps(midRing, 0, 0, 0.156);
  target.add(housing, nptHub, condStub, gasket, outerRing, midRing, core, dome);
  for (const ribGeo of g.bulkheadCageRibGeos) {
    target.add(_m(ribGeo, wireMat));
  }
  return { dome, core };
}

// Exported R08 bulkhead luminaire local extents & world placements (zero overlap with signs, ribs & pipes!)
export const BULKHEAD_LOCAL_EXTENTS = {
  halfTangent: 0.17,
  belowY: 0.135,
  aboveY: 0.265,
  depth: 0.24,
};

export const STATIC_BULKHEAD_PLACEMENTS = [
  // Spawn Tunnel flanking walls — centered cleanly inside Bay 2 (z=48.70, between ribs z=47.6 & 49.8, well above twin pipes y<=2.98!)
  { id: 'tunnel_west', x: -6.18, y: 3.34, z: 48.70, rotY: _PI / 2 },
  { id: 'tunnel_east', x: 6.18, y: 3.34, z: 48.70, rotY: -_PI / 2 },
  // West Stairwell landings
  { id: 'stairs_low', x: -27.96, y: 6.95, z: -26.2, rotY: _PI / 2 },
  { id: 'stairs_high', x: -27.96, y: 9.95, z: -34.2, rotY: _PI / 2 },
  // Control Room exterior facade — symmetrically above blast-door lintel flanking hazard header, cleanly ABOVE red emergency sign!
  { id: 'ctrl_door_left', x: -2.38, y: 7.04, z: -9.66, rotY: 0 },
  { id: 'ctrl_door_right', x: 2.38, y: 7.04, z: -9.66, rotY: 0 },
  // Zone B Pump House entry piers
  { id: 'pump_entry_e', x: 50.85, y: 3.45, z: 12.56, rotY: _PI },
  { id: 'pump_entry_w', x: 37.85, y: 3.45, z: 12.56, rotY: _PI },
  // West Trestle catwalk approach & Zone A south pier (framed cleanly in ?cam=catwalkClose!)
  { id: 'catwalk_approach', x: -38.10, y: 5.55, z: 16.84, rotY: 0 },
  { id: 'zoneA_south_pier', x: -49.96, y: 5.45, z: 20.6, rotY: _PI / 2 },
];

// Computes exact world-space AABB for a vapor-tight bulkhead luminaire placement (for permanent non-overlap unit guards!)
export function getBulkheadWorldBounds(p) {
  const { halfTangent, belowY, aboveY, depth } = BULKHEAD_LOCAL_EXTENTS;
  const c = Math.cos(p.rotY || 0);
  const s = Math.sin(p.rotY || 0);
  // Local +X -> (c, 0, -s); Local +Z -> (s, 0, c)
  const dx = Math.abs(c) * halfTangent;
  const dz = Math.abs(s) * halfTangent;
  const x0 = p.x - dx;
  const x1 = p.x + dx;
  const z0 = p.z - dz;
  const z1 = p.z + dz;
  const tipX = p.x + s * depth;
  const tipZ = p.z + c * depth;
  return {
    minX: Math.min(x0, x1, tipX - dx),
    maxX: Math.max(x0, x1, tipX + dx),
    minY: p.y - belowY,
    maxY: p.y + aboveY,
    minZ: Math.min(z0, z1, tipZ - dz),
    maxZ: Math.max(z0, z1, tipZ + dz),
  };
}

// R07/R08 Pillar 2: Architectural wall-mounted explosion-proof vapor-tight bulkhead cage lights across
// Spawn Tunnel, Stairwell landings, Control Room exterior wall, Zone B Pump House entry & West Trestle catwalk!
export function createStaticBulkheadLuminaires() {
  ensureLampSharedMats();
  const g = getSharedLampGeos();
  const group = _g();
  _sr(group);
  const warmGlassMat = _sm({
    color: 0xf4e8d2,
    emissive: 0xffb85c,
    emissiveIntensity: 0.44,
    roughness: 0.14,
    metalness: 0.14,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  _sr(warmGlassMat);
  // Shares existing MeshBasicMaterial bucket with facility warm lamp cores -> 0 extra DCs!
  const warmCoreMat = _bm({ color: 0xffd28a });
  _sr(warmCoreMat);
  for (const p of STATIC_BULKHEAD_PLACEMENTS) {
    const fg = _g();
    _ps(fg, p.x, p.y, p.z);
    fg.rotation.y = p.rotY;
    populateVaporTightBulkhead(
      fg,
      g,
      sharedBulkheadCastMat,
      sharedLampNeopreneMat,
      sharedLampWireMat,
      warmGlassMat,
      warmCoreMat
    );
    group.add(fg);
  }
  return group;
}

// Exported R07 ?cam=catwalkClose target inspection coordinates (West Trestle galvanized grating, kickplate, stanchion baseplate & bulkhead cage light!)
export const CATWALK_CLOSE_TARGETS = {
  grating: { x: -39.9, y: 4.02, z: 18.2 },
  kickplate: { x: -38.72, y: 4.08, z: 17.8 },
  stanchionBaseplate: { x: -38.76, y: 4.03, z: 17.6 },
  bulkheadLight: { x: -38.10, y: 5.55, z: 16.95 },
};

// R07 Pillar 3: Hot-Dip Galvanized Steel Catwalk Grating, 100mm Kickplates (12mm drainage gap) & 4-Bolt ASTM A325 Stanchion Baseplates!
export function createWestTrestleCatwalkDetails() {
  const group = _g();
  _sr(group);
  const gratingTex = createGalvanizedGratingTextures(1709);
  const gratingMat = _sm({
    color: 0xaab8c4,
    map: gratingTex.map,
    roughnessMap: gratingTex.roughnessMap,
    bumpMap: gratingTex.bumpMap,
    bumpScale: 0.032,
    roughness: 0.48,
    metalness: 0.78,
  });
  _sr(gratingMat);
  // Share exact facility metal PBR bucket (r=0.48, m=0.72) so staticBatcher merges all kickplates/stanchions/bolts at 0 extra DCs!
  const galvSteelMat = _mkM(0x6f7f8e, 0.48, 0.72);
  const boltSteelMat = _mkM(0x2c3742, 0.48, 0.72);

  // Helper: map crisp world-scale bar-grating UVs (~1.25m per tile) onto a horizontal or sloped deck box
  const makeGratingPlate = (w, h, len) => {
    const geo = _bx(w, h, len);
    const uv = geo.attributes.uv;
    const tileM = 1.25;
    for (const face of [2, 3]) {
      for (let vi = 0; vi < 4; vi += 1) {
        const idx = face * 4 + vi;
        uv.setXY(idx, uv.getX(idx) * (w / tileM), uv.getY(idx) * (len / tileM));
      }
    }
    uv.needsUpdate = true;
    const mesh = _m(geo, gratingMat);
    mesh.receiveShadow = true;
    return mesh;
  };

  // 1. Level West Trestle Galvanized Bar-Grating Deck (z = 15.6..20.05, y = 4.016)
  const deckPlate = makeGratingPlate(11.34, 0.028, 4.45);
  _ps(deckPlate, -44.29, 4.014, 17.825);
  group.add(deckPlate);

  // 2. Sloped West Trestle Ramp Galvanized Bar-Grating Deck (z = 20.0..33.95, y = 4.016 -> 0.016)
  const rampRun = 13.95;
  const rampRise = 4.0;
  const rampLen = Math.hypot(rampRun, rampRise);
  const rampPitch = Math.atan2(rampRise, rampRun);
  const rampPlate = makeGratingPlate(11.34, 0.028, rampLen);
  _ps(rampPlate, -44.29, 2.014, 26.975);
  rampPlate.rotation.x = rampPitch;
  group.add(rampPlate);

  // Side galvanized C-channel edge stringers flanking grating deck
  for (const sx of [-49.94, -38.64]) {
    const deckStr = _m(_bx(0.06, 0.09, 4.45), galvSteelMat);
    _ps(deckStr, sx, 3.99, 17.825);
    const rampStr = _m(_bx(0.06, 0.09, rampLen), galvSteelMat);
    _ps(rampStr, sx, 1.99, 26.975);
    rampStr.rotation.x = rampPitch;
    group.add(deckStr, rampStr);
  }

  // 3. Continuous 100mm Galvanized Steel Kickplates / Toe-Boards with authentic 12mm drainage clearance gap above deck!
  // Level deck east & west edges (deck top = 4.028 -> 12mm gap -> kickplate bottom 4.040, center 4.090, top 4.140)
  for (const kx of [-38.72, -49.90]) {
    const deckKick = _m(_bx(0.014, 0.10, 4.30), galvSteelMat);
    _ps(deckKick, kx, 4.090, 17.85);
    const rampKick = _m(_bx(0.014, 0.10, rampLen - 0.15), galvSteelMat);
    _ps(rampKick, kx, 2.090, 26.975);
    rampKick.rotation.x = rampPitch;
    group.add(deckKick, rampKick);
  }
  // Additional elevated open-edge 100mm kickplates on Dam Crest south rim & NE Terrace edge (12mm gap!)
  const damKick = _m(_bx(40.2, 0.10, 0.014), galvSteelMat);
  _ps(damKick, 0, 10.062, -38.32);
  const neKick = _m(_bx(13.2, 0.10, 0.014), galvSteelMat);
  _ps(neKick, 25.2, 4.062, -8.94);
  group.add(damKick, neKick);

  // 4. Bolted Square Steel Stanchion Baseplates (4 ASTM A325 hex anchor bolts) + Galvanized Tubular Guardrails along West Trestle east edge!
  const basePlateGeo = _bx(0.18, 0.018, 0.18);
  const boltGeo = _cy(0.011, 0.011, 0.022, 6, true);
  const collarGeo = _cy(0.040, 0.044, 0.026, 8, true);
  const postGeo = _cy(0.024, 0.024, 1.06, 8, true);
  const trestleYAtZ = (z) => (z <= 20.0 ? 4.028 : Math.max(0.028, 4.028 - ((z - 20.0) / 14.0) * 4.0));
  const stanchionZs = [16.2, 17.6, 19.0, 20.4, 22.8, 25.2, 27.6, 30.0, 32.4];
  for (const sz of stanchionZs) {
    const sy = trestleYAtZ(sz);
    const sx = -38.76;
    const bp = _m(basePlateGeo, galvSteelMat);
    _ps(bp, sx, sy + 0.009, sz);
    const collar = _m(collarGeo, galvSteelMat);
    _ps(collar, sx, sy + 0.030, sz);
    const post = _m(postGeo, galvSteelMat);
    _ps(post, sx, sy + 0.54, sz);
    group.add(bp, collar, post);
    for (const bx of [-0.060, 0.060]) {
      for (const bz of [-0.060, 0.060]) {
        const bolt = _m(boltGeo, boltSteelMat);
        _ps(bolt, sx + bx, sy + 0.024, sz + bz);
        group.add(bolt);
      }
    }
  }
  // Galvanized top handrail (+1.06m) & mid knee-rail (+0.54m) connecting West Trestle stanchions cleanly!
  for (const [ryOff, rRad] of [[1.06, 0.024], [0.54, 0.018]]) {
    const lvlRail = _m(_cy(rRad, rRad, 4.2, 10), galvSteelMat);
    lvlRail.rotation.x = _PI / 2;
    _ps(lvlRail, -38.76, 4.028 + ryOff, 18.0);
    const slpRail = _m(_cy(rRad, rRad, rampLen - 0.8, 10), galvSteelMat);
    slpRail.rotation.x = _PI / 2 + rampPitch;
    _ps(slpRail, -38.76, 2.028 + ryOff, 26.8);
    group.add(lvlRail, slpRail);
  }
  // R09 Pillar 2: Equipotential bare copper grounding braid bonding West Trestle stanchion baseplate to floor ground lug (?cam=catwalkClose!)
  const cwCopperMat = _mkM(0xc2703d, 0.48, 0.72);
  const cwBrassMat = _mkM(0xc99c4a, 0.48, 0.72);
  addCopperGroundBraid(
    group,
    [
      _v3(-38.80, 4.10, 17.60),
      _v3(-38.90, 4.07, 17.62),
      _v3(-39.00, 4.045, 17.64),
      _v3(-39.08, 4.032, 17.64),
    ],
    cwCopperMat,
    cwBrassMat,
    boltSteelMat
  );

  return group;
}

// Commercial-grade sculpted industrial high-bay pendant / pole / bulkhead luminaire with porcelain enamel shade,
// heatsink fins, brass socket, translucent pear glass bulb, glowing inner filament core, wire blast guard cage,
// and full ballistic shatter state (extinguishes glow, removes shattered glass envelope, leaves dark dead cage)!
export function createIndustrialLightFixture(lDef, mount, housingMat, steelMat) {
  const g = getSharedLampGeos();
  const group = _g();
  _ps(group, lDef.x, lDef.y + 0.12, lDef.z);

  ensureLampSharedMats();
  const brassMat = sharedLampBrassMat;
  const wireMat = sharedLampWireMat;

  // Dynamic materials strictly isolated per fixture so shooting 1 lamp ONLY shatters & dims THAT lamp!
  const litColor = _cl(lDef.color);
  // Outdoor always-on pole lamps share static porcelain liner (saves 11 Draw Calls!) while filament + glass stay 100% dynamic!
  const useDynamicLiner = mount.type !== 'pole' || lDef.group !== 'always';
  const innerLinerMat = useDynamicLiner
    ? _sm({
        color: 0xdce4ec,
        roughness: 0.24,
        metalness: 0.12,
        emissive: litColor.clone(),
        emissiveIntensity: 0.44,
      })
    : sharedStaticPoleLinerMat;
  if (useDynamicLiner) {
    innerLinerMat.userData.dynamicMat = true;
  }

  const filamentMat = _sm({
    color: litColor.clone(),
    emissive: litColor.clone(),
    emissiveIntensity: 3.4,
    roughness: 0.15,
  });
  filamentMat.userData.dynamicMat = true;

  const glassBulbMat = _sm({
    color: 0xf4f8ff,
    emissive: litColor.clone(),
    emissiveIntensity: 0.68,
    roughness: 0.08,
    metalness: 0.18,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  glassBulbMat.userData.dynamicMat = true;
  _sr(glassBulbMat);

  const dynamicParts = [];
  let glassBulbMesh = null;

  if (mount.type === 'wall') {
    // R07 Pillar 2: Copper-free die-cast aluminum explosion-proof vapor-tight cage bulkhead luminaire!
    // Orient strictly outward from wall mounting surface; preserve full bullet destructibility!
    const outX = lDef.x - (mount.wallX ?? lDef.x);
    const outZ = lDef.z - (mount.wallZ ?? lDef.z);
    const wallPivot = _g();
    _ps(wallPivot, 0, -0.02, 0);
    wallPivot.rotation.y = Math.atan2(outX, outZ);
    // Warm diffused prismatic glow without harsh flat-bulb bloom
    filamentMat.emissiveIntensity = 2.15;
    glassBulbMat.emissiveIntensity = 0.48;
    glassBulbMat.opacity = 0.56;
    const { dome, core } = populateVaporTightBulkhead(
      wallPivot,
      g,
      sharedBulkheadCastMat,
      sharedLampNeopreneMat,
      wireMat,
      glassBulbMat,
      filamentMat
    );
    group.add(wallPivot);
    glassBulbMesh = dome;
    dynamicParts.push(core, dome);
  } else if (mount.type === 'pole') {
    // R11 Pillar 2: Aerodynamic die-cast aluminum cobra-head luminaire oriented cleanly along gooseneck mast arm!
    const dx = lDef.x - (mount.poleX ?? lDef.x);
    const dz = lDef.z - (mount.poleZ ?? lDef.z);
    const cobraPivot = _g();
    _ps(cobraPivot, 0, -0.02, 0);
    cobraPivot.rotation.y = Math.hypot(dx, dz) > 0.01 ? Math.atan2(dx, dz) : 0;
    glassBulbMat.opacity = 0.54;
    const { lens, core } = populateCobraHeadLuminaire(
      cobraPivot,
      steelMat,
      housingMat,
      glassBulbMat,
      filamentMat
    );
    group.add(cobraPivot);
    glassBulbMesh = lens;
    dynamicParts.push(core, lens);
  } else {
    // Ceiling canopy flange + hex bolts + compression gland nut + smooth 16-seg conduit drop pipe
    if (mount.type === 'ceiling') {
      const topLocalY = Math.max(0.18, mount.ceilingY - (lDef.y + 0.12));
      const canopy = _m(g.canopyPlate, housingMat);
      canopy.position.y = topLocalY - 0.018;
      const gland = _m(g.glandNut, steelMat);
      gland.position.y = topLocalY - 0.048;
      const stemLen = Math.max(0.06, topLocalY - 0.18);
      const stem = _m(_cy(0.036, 0.036, stemLen, 16), steelMat);
      stem.position.y = 0.18 + stemLen * 0.5;
      group.add(canopy, gland, stem);
    }

    // Cast ballast housing + 8 radial aluminum heatsink cooling fins
    const ballast = _m(g.ballastCap, housingMat);
    ballast.position.y = 0.155;
    group.add(ballast);
    for (let f = 0; f < 8; f += 1) {
      const fin = _m(g.finGeo, steelMat);
      const a = (f / 8) * _PI * 2;
      _ps(fin, Math.cos(a) * 0.095, 0.155, Math.sin(a) * 0.095);
      fin.rotation.y = -a + _PI / 2;
      group.add(fin);
    }

    // Curved porcelain-enamel reflector outer bell + rolled lip + illuminated inner white porcelain liner
    const bell = _m(g.outerBell, housingMat);
    const lip = _m(g.rolledLip, steelMat);
    lip.position.y = -0.056;
    const liner = _m(g.innerLiner, innerLinerMat);
    const socket = _m(g.socketGeo, brassMat);
    socket.position.y = 0.065;

    // Glowing inner HID arc filament core + sculpted translucent pear-shaped glass bulb envelope!
    const filMesh = _m(g.filamentCombined, filamentMat);

    glassBulbMesh = _m(g.glassBulb, glassBulbMat);
    glassBulbMesh.renderOrder = 4;

    // Industrial steel protective wire blast guard cage (3 horizontal rings + 6 curved meridian ribs!)
    const ringTop = _m(g.cageRingTop, wireMat);
    ringTop.position.y = -0.056;
    const ringMid = _m(g.cageRingMid, wireMat);
    ringMid.position.y = -0.168;
    const ringBot = _m(g.cageRingBot, wireMat);
    ringBot.position.y = -0.242;
    group.add(bell, lip, liner, socket, filMesh, glassBulbMesh, ringTop, ringMid, ringBot);
    for (const ribGeo of g.cageRibGeos) {
      group.add(_m(ribGeo, wireMat));
    }

    if (useDynamicLiner) {
      dynamicParts.push(liner, filMesh, glassBulbMesh);
    } else {
      dynamicParts.push(filMesh, glassBulbMesh);
    }
  }

  let isPowered = true;
  let isBroken = false;

  function applyVisualState(flickerBoost = 0) {
    const active = isPowered && !isBroken;
    if (glassBulbMesh) {
      glassBulbMesh.visible = !isBroken;
      glassBulbMat.emissiveIntensity = active ? 0.68 : 0.0;
    }
    if (isBroken) {
      filamentMat.color.setHex(flickerBoost > 0.05 ? lDef.color : 0x161a1f);
      filamentMat.emissiveIntensity = flickerBoost * 3.8;
      if (useDynamicLiner) {
        innerLinerMat.emissiveIntensity = flickerBoost * 0.45;
        innerLinerMat.color.setHex(0x6e7882);
      }
    } else if (!isPowered) {
      filamentMat.color.setHex(0x3b444e);
      filamentMat.emissiveIntensity = 0.0;
      if (useDynamicLiner) {
        innerLinerMat.emissiveIntensity = 0.0;
        innerLinerMat.color.setHex(0x9aa6b2);
      }
    } else {
      filamentMat.color.copy(litColor);
      filamentMat.emissiveIntensity = 3.4;
      if (useDynamicLiner) {
        innerLinerMat.emissiveIntensity = 0.44;
        innerLinerMat.color.setHex(0xdce4ec);
      }
    }
  }

  return {
    group,
    dynamicParts,
    setPowered(val) {
      if (isPowered === Boolean(val)) return;
      isPowered = Boolean(val);
      applyVisualState(0);
    },
    setBroken(val, flickerBoost = 0) {
      isBroken = Boolean(val);
      applyVisualState(flickerBoost);
    },
    setFlicker(flickerBoost) {
      if (isBroken) applyVisualState(flickerBoost);
    },
  };
}

// R09 & R10 Fix: Galvanized steel Z-channel bracing rails, paired stainless U-bolt pole/gantry clamping brackets,
// compact NEMA 3R weatherproof disconnect box & curved conduit tail on the backs of elevated single-sided facility signs!
// Uses harmonized PBR bucket (r=0.52, m=0.70) matching sharedSignMountMat so staticBatcher merges into +0 extra DCs!
let sharedSignRearMats = null;
function getSignRearMats() {
  if (!sharedSignRearMats) {
    sharedSignRearMats = {
      galv: _mkM(0x768694, 0.52, 0.70),
      clamp: _mkM(0x9aaab8, 0.52, 0.70),
      nema: _mkM(0x4c5c6c, 0.52, 0.70),
      handle: _mkM(0xb03228, 0.52, 0.70),
    };
  }
  return sharedSignRearMats;
}

const WALL_FLUSH_SIGN_IDS = new Set(['sign_ctrl_door_status', 'sign_low_pipe']);

// Exported R10 diagnostic manifest confirming rear galvanized Z-channel bracing, U-bolt clamps,
// NEMA 3R disconnect boxes & conduit tails on BOTH south-facing courtyard directional signs & ramp gantries!
const REAR_HW_SPEC = { hasGalvanizedSheet: true, zChannelRailCount: 2, uBoltClampCount: 4, hasNema3RDisconnect: true, hasConduitTail: true };
export const COURTYARD_SIGN_REAR_HARDWARE = {
  sign_dir_west: { id: 'sign_dir_west', zone: 'zoneA', label: '← A 变压器场', x: -13.5, y: 2.35, z: 34.35, width: 6.2, height: 2.1, hasRearPostExtensions: true, nemaWorldPos: { x: -12.26, y: 2.308, z: 34.162 }, ...REAR_HW_SPEC },
  sign_dir_east: { id: 'sign_dir_east', zone: 'zoneB', label: 'B 排水泵房 →', x: 13.5, y: 2.35, z: 34.35, width: 6.2, height: 2.1, hasRearPostExtensions: true, nemaWorldPos: { x: 14.74, y: 2.308, z: 34.162 }, ...REAR_HW_SPEC },
  sign_west_stairs: { id: 'sign_west_stairs', zone: 'westStairs', label: '↑ 西侧楼梯', x: -24.4, y: 7.6, z: -22.0, width: 4.8, height: 1.5, ...REAR_HW_SPEC },
  sign_east_ramp: { id: 'sign_east_ramp', zone: 'eastRamp', label: '↑ 东侧坡道', x: 24.4, y: 7.6, z: -22.0, width: 4.8, height: 1.5, ...REAR_HW_SPEC },
  pumpHouseExhaustFan: { wallId: 'zone_b_wall_n', x: 39.2, y: 4.8, z: -8.88, wallMounted: true },
};

export function addElevatedSignRearHardware(group, signDef) {
  if (!signDef || signDef.mount === 'towerBox' || WALL_FLUSH_SIGN_IDS.has(signDef.id)) return null;
  const w = signDef.width;
  const h = signDef.height;
  const { galv, clamp, nema, handle } = getSignRearMats();

  // 1. Weathered galvanized sheet-steel rear enclosure skin + central vertical lap-seam batten rib
  const rearSheet = _m(_pl(w - 0.06, h - 0.06), galv);
  rearSheet.rotation.y = _PI;
  _ps(rearSheet, 0, 0, -0.112);
  const seamRib = _m(_bx(0.055, h - 0.12, 0.018), clamp);
  _ps(seamRib, 0, 0, -0.118);
  group.add(rearSheet, seamRib);

  // 2. Twin horizontal galvanized steel Z-channel bracing rails across rear cabinet
  const railLen = w * 0.92;
  const railYOff = h * 0.27;
  for (const ry of [-railYOff, railYOff]) {
    const zWeb = _m(_bx(railLen, 0.092, 0.052), galv);
    _ps(zWeb, 0, ry, -0.142);
    const zFlange = _m(_bx(railLen, 0.040, 0.024), clamp);
    _ps(zFlange, 0, ry + (ry > 0 ? 0.046 : -0.046), -0.172);
    group.add(zWeb, zFlange);
  }

  // 2b. Rear vertical steel stanchion post extensions behind post-mounted directional signs so U-bolts clamp solid posts!
  const clampSpan = w * 0.34;
  if (typeof signDef.postBaseY === 'number') {
    const extH = h * 0.86;
    for (const cx of [-clampSpan, clampSpan]) {
      const postExt = _m(_bx(0.15, extH, 0.14), nema);
      _ps(postExt, cx, -h * 0.05, -0.195);
      group.add(postExt);
    }
  }

  // 3. Paired stainless U-bolt clamping brackets anchoring Z-channels to support posts / gantry beam
  for (const cx of [-clampSpan, clampSpan]) {
    for (const ry of [-railYOff, railYOff]) {
      const saddle = _m(_bx(0.24, 0.15, 0.040), clamp);
      _ps(saddle, cx, ry, -0.172);
      group.add(saddle);
      if (w >= 4.5) {
        const uLoop = _m(_bx(0.20, 0.036, 0.095), clamp);
        _ps(uLoop, cx, ry, -0.205);
        group.add(uLoop);
      }
    }
  }

  // 4. Compact NEMA 3R weatherproof disconnect box + sloped rain hood + side throw handle
  const boxScale = w >= 8.0 ? 1.35 : 1.0;
  const bx = w * 0.20;
  const by = -h * 0.02;
  const bw = 0.28 * boxScale;
  const bh = 0.36 * boxScale;
  const bd = 0.14 * boxScale;
  const nemaBody = _m(_bx(bw, bh, bd), nema);
  _ps(nemaBody, bx, by, -0.118 - bd * 0.5);
  const nemaHood = _m(_bx(bw + 0.04, 0.032 * boxScale, bd + 0.04), galv);
  _ps(nemaHood, bx, by + bh * 0.5 + 0.012 * boxScale, -0.12 - bd * 0.5);
  nemaHood.rotation.x = -0.14;
  const discLever = _m(_bx(0.035 * boxScale, 0.12 * boxScale, 0.045 * boxScale), handle);
  _ps(discLever, bx + bw * 0.5 + 0.018 * boxScale, by + 0.02 * boxScale, -0.12 - bd * 0.45);
  group.add(nemaBody, nemaHood, discLever);

  // 5. Short curved galvanized conduit tail exiting bottom of NEMA 3R box into rear sign cabinet knock-out!
  const cCurve = _crv([
    _v3(bx - bw * 0.18, by - bh * 0.5, -0.12 - bd * 0.52),
    _v3(bx - bw * 0.22, by - bh * 0.72, -0.12 - bd * 0.58),
    _v3(bx - bw * 0.52, by - bh * 0.68, -0.145),
    _v3(bx - bw * 0.66, by - bh * 0.50, -0.114),
  ]);
  const conduitTail = _m(_tub(cCurve, 3, 0.020 * boxScale, 4, false), clamp);
  const glandCollar = _m(_bx(0.06 * boxScale, 0.06 * boxScale, 0.04 * boxScale), clamp);
  _ps(glandCollar, bx - bw * 0.66, by - bh * 0.50, -0.124);
  group.add(conduitTail, glandCollar);

  group.userData.hasRearHardware = true;
  return {
    id: signDef.id,
    zChannelRailCount: 2,
    uBoltClampCount: 4,
    hasNema3RDisconnect: true,
    hasConduitTail: true,
  };
}

// Shared concise primitive builder & grounded H-column helper for R10 industrial safety assemblies
function addPart(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
  const m = _m(geo, mat);
  _ps(m, x, y, z);
  if (rx || ry || rz) m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}
function addRoofHColumn(parent, cp, colMat, baseMat) {
  const h = cp.topY - cp.baseY;
  const cy = cp.baseY + h * 0.5;
  addPart(parent, _bx(0.26, h, 0.08), colMat, cp.x, cy, cp.z);
  addPart(parent, _bx(0.28, h, 0.045), colMat, cp.x, cy, cp.z - 0.11);
  addPart(parent, _bx(0.28, h, 0.045), colMat, cp.x, cy, cp.z + 0.11);
  addPart(parent, _bx(0.46, 0.036, 0.46), baseMat, cp.x, cp.baseY + 0.018, cp.z);
}

// R10 Pillar 1: 3 Shootable Gauge-Less Industrial CO2 Fire Extinguishers (3.2s pressurized cold-CO2 vent!)
export const CO2_VENT_DURATION = 3.2;
export const CO2_EXTINGUISHER_PLACEMENTS = [
  { id: 'co2_tunnel', zone: 'tunnel', wallPos: { x: -6.18, y: 1.15, z: 46.85 }, rotY: _PI / 2, isCtrlIndoor: false },
  { id: 'co2_control', zone: 'control', wallPos: { x: -5.15, y: 5.18, z: -21.58 }, rotY: 0, isCtrlIndoor: true },
  { id: 'co2_pump', zone: 'zoneB', wallPos: { x: 46.32, y: 1.15, z: 6.24 }, rotY: -0.35, isCtrlIndoor: false, columnPos: { x: 46.40, baseY: 0, topY: 6.8, z: 6.40 } },
];

export function updateCo2ExtinguisherState(entry, dt = 0) {
  if (!entry || !entry.ruptured) return { active: false, intensity: 0, progress: 0, remaining: 0 };
  entry.ventTimer = Math.max(0, (Number(entry.ventTimer) || 0) - Math.max(0, Number(dt) || 0));
  const rem = entry.ventTimer;
  entry.ventProgress = Number(Math.max(0, Math.min(1, 1 - rem / CO2_VENT_DURATION)).toFixed(4));
  return {
    active: rem > 0,
    intensity: Number((rem > 0 ? Math.pow(rem / CO2_VENT_DURATION, 0.65) : 0).toFixed(4)),
    progress: entry.ventProgress,
    remaining: Number(rem.toFixed(4)),
  };
}

export function createCo2ExtinguisherSystem() {
  const staticGroup = _g();
  staticGroup.name = 'co2_extinguishers_static';
  const dynamicGroup = _g();
  dynamicGroup.name = 'co2_extinguishers_dynamic';
  const entries = [];
  const dynamicRoots = [];

  const bracketSteel = _mkM(0x242e38, 0.40, 0.80);
  const colSteel = _mkM(0x3b4a5b, 0.52, 0.70);
  // Harmonize non-textured cylinder assembly colors into ONE vertex-color PBR bucket (r=0.40, m=0.45)
  // so batchStaticLevelMeshes collapses every CO2 cylinder into just 2 DCs (1 body+valve+horn + 1 label band)!
  const mkCylMat = (color) => _sm({ color, roughness: 0.40, metalness: 0.45 });
  const redTank = mkCylMat(0xb61c1c);
  const brass = mkCylMat(0xc99c4a);
  const chrome = mkCylMat(0x9aa9b8);
  const blackHorn = mkCylMat(0x161a20);
  const card = mkCylMat(0xd8cfa8);
  const seal = mkCylMat(0xd9a826);
  const bandMat = _sm({ map: createCo2ExtinguisherLabelTexture(), roughness: 0.46, metalness: 0.18 });
  const dentMat = _mkM(0x181c22, 0.82, 0.35);
  const stemCurve = _crv([
    _v3(0.018, 0.582, 0.014), _v3(0.072, 0.574, 0.036),
    _v3(0.104, 0.515, 0.044), _v3(0.106, 0.435, 0.044),
  ]);
  const stemGeo = _tub(stemCurve, 6, 0.0085, 6, false);

  for (const spec of CO2_EXTINGUISHER_PLACEMENTS) {
    if (spec.columnPos) addRoofHColumn(staticGroup, spec.columnPos, colSteel, bracketSteel);

    // 1. Static heavy steel J-cradle wall bracket + retention strap (merges cleanly into staticBatcher!)
    const brk = _g();
    _ps(brk, spec.wallPos.x, spec.wallPos.y, spec.wallPos.z);
    brk.rotation.y = spec.rotY;
    _sr(brk);
    if (spec.isCtrlIndoor) brk.userData.batchBucket = 'ctrl_indoor';
    addPart(brk, _bx(0.085, 0.52, 0.024), bracketSteel, 0, -0.02, 0.012);
    addPart(brk, _bx(0.11, 0.022, 0.19), bracketSteel, 0, -0.295, 0.095);
    addPart(brk, _bx(0.11, 0.055, 0.018), bracketSteel, 0, -0.275, 0.185);
    addPart(brk, _tor(0.084, 0.010, 6, 14, _PI * 1.45), bracketSteel, 0, 0.06, 0.125, _PI / 2, 0, -_PI * 0.225);
    addPart(brk, _bx(0.024, 0.042, 0.028), colSteel, 0.075, 0.06, 0.165);
    staticGroup.add(brk);

    // 2. Dynamic gauge-less CO2 cylinder assembly (batched BEFORE marking anchor dynamic -> 2 DCs per cylinder!)
    const anchor = _g();
    _ps(anchor, spec.wallPos.x, spec.wallPos.y, spec.wallPos.z);
    anchor.rotation.y = spec.rotY;
    const cylPivot = _g();
    _ps(cylPivot, 0, -0.26, 0.125);
    anchor.add(cylPivot);

    addPart(cylPivot, _cy(0.078, 0.078, 0.44, 14), redTank, 0, 0.23, 0);
    addPart(cylPivot, _sp(0.078, 14, 7, 0, _PI * 2, 0, _PI * 0.5), redTank, 0, 0.45, 0);
    addPart(cylPivot, _cy(0.079, 0.081, 0.028, 14), blackHorn, 0, 0.016, 0);
    addPart(cylPivot, new THREE.CylinderGeometry(0.0795, 0.0795, 0.145, 14, 1, true), bandMat, 0, 0.34, 0);
    // Gauge-less forged brass squeeze-lever valve + burst-disc plug + pull-pin + tamper seal
    addPart(cylPivot, _cy(0.026, 0.032, 0.042, 10), brass, 0, 0.535, 0);
    addPart(cylPivot, _cy(0.020, 0.022, 0.068, 10), brass, 0, 0.585, 0);
    addPart(cylPivot, _cy(0.009, 0.009, 0.024, 6), brass, -0.022, 0.585, 0, 0, 0, _PI / 2);
    addPart(cylPivot, _bx(0.018, 0.014, 0.115), chrome, 0, 0.590, -0.055);
    addPart(cylPivot, _bx(0.018, 0.013, 0.125), chrome, 0, 0.625, -0.056, -0.28);
    addPart(cylPivot, _tor(0.016, 0.003, 6, 12), chrome, 0.024, 0.606, -0.022);
    addPart(cylPivot, _bx(0.005, 0.026, 0.008), seal, 0.012, 0.602, -0.036);
    // Rigid flared black frost-resistant plastic discharge horn on curved metal stem + punched inspection card
    addPart(cylPivot, stemGeo, chrome, 0, 0, 0);
    addPart(cylPivot, _cy(0.014, 0.014, 0.020, 6), brass, 0.106, 0.432, 0.044);
    addPart(cylPivot, new THREE.CylinderGeometry(0.016, 0.044, 0.195, 12, 1, true), blackHorn, 0.106, 0.330, 0.044);
    addPart(cylPivot, _tor(0.043, 0.004, 6, 12), blackHorn, 0.106, 0.233, 0.044, _PI / 2);
    addPart(cylPivot, _bx(0.034, 0.022, 0.018), blackHorn, 0.088, 0.345, 0.032);
    addPart(cylPivot, _bx(0.044, 0.078, 0.003), card, -0.056, 0.475, 0.064, 0.08, -0.35, 0.12);
    addPart(cylPivot, _cy(0.0018, 0.0018, 0.046, 4), chrome, -0.036, 0.525, 0.042, 0, 0, 0.58);
    const dentMesh = addPart(cylPivot, _cy(0.022, 0.024, 0.012, 8), dentMat, 0.012, 0.37, 0.078, _PI / 2);
    dentMesh.visible = false;

    batchStaticLevelMeshes(cylPivot, [dentMesh]);
    anchor.userData.dynamic = true;
    _sr(anchor);
    if (spec.isCtrlIndoor) anchor.userData.ctrlInteriorDynamic = true;
    dynamicGroup.add(anchor);
    dynamicRoots.push(anchor);

    const sinY = Math.sin(spec.rotY);
    const cosY = Math.cos(spec.rotY);
    entries.push({
      id: spec.id, zone: spec.zone, ruptured: false, ventTimer: 0, ventProgress: 0, tiltAngle: 0, hitCount: 0,
      cylPivot, dentMesh, anchor, isCtrlIndoor: spec.isCtrlIndoor,
      ventOrigin: { x: spec.wallPos.x + sinY * 0.21, y: spec.wallPos.y + 0.16, z: spec.wallPos.z + cosY * 0.21 },
      ventDir: { x: sinY, y: 0.22, z: cosY },
    });
  }

  return { staticGroup, dynamicGroup, entries, dynamicRoots };
}

// R10/R11 Framing Polish: ANSI Z358.1 Combination Emergency Safety Shower & Eyewash Station (Zone B Pump House, ?cam=pumpClose!)
// Seated cleanly in the unobstructed bay left/northwest of blue pump_b1 (~2.1m clear of pump_b1 collision box & valve wheel!)
export const SAFETY_SHOWER_STATION_PLACEMENT = {
  x: 37.82, y: 0.0, z: 5.72, rotY: 0.22,
  columnPos: { x: 38.22, baseY: 0.0, topY: 6.80, z: 5.38 },
};

export function createEmergencySafetyShowerStation() {
  const group = _g();
  group.name = 'zone_b_safety_shower_station';
  _sr(group);

  const sp = SAFETY_SHOWER_STATION_PLACEMENT;
  const colSteel = _mkM(0x3b4a5b, 0.52, 0.70);
  const darkIron = _mkM(0x222c38, 0.40, 0.80);
  const safetyYellow = _mkM(0xd4a61e, 0.40, 0.76);
  const stainless = _mkM(0xaab8c4, 0.30, 0.86);
  const brass = _mkM(0xc99c4a, 0.30, 0.86);

  addRoofHColumn(group, sp.columnPos, colSteel, darkIron);
  const placardMat = _sm({ map: createEmergencyShowerPlacardTexture(), roughness: 0.48, metalness: 0.12 });
  _sr(placardMat);
  addPart(group, _bx(0.46, 0.35, 0.018), darkIron, sp.columnPos.x, 1.84, sp.columnPos.z + 0.145);
  addPart(group, _pl(0.43, 0.32), placardMat, sp.columnPos.x, 1.84, sp.columnPos.z + 0.156).name = 'zone_b_safety_shower_placard';

  // Horizontal steel support strut bridging standpipe solidly to roof H-column
  const bDx = sp.columnPos.x - sp.x;
  const bDz = sp.columnPos.z - sp.z;
  const bLen = Math.hypot(bDx, bDz);
  addPart(group, _bx(0.055, 0.045, bLen), darkIron, (sp.x + sp.columnPos.x) * 0.5, 1.52, (sp.z + sp.columnPos.z) * 0.5, 0, Math.atan2(bDx, bDz), 0);

  const st = _g();
  _ps(st, sp.x, sp.y, sp.z);
  st.rotation.y = sp.rotY;
  // Bolted floor flange + 4 anchor bolts + safety-yellow standpipe & tees
  addPart(st, _cy(0.115, 0.125, 0.028, 12), darkIron, 0, 0.014, 0);
  for (let b = 0; b < 4; b += 1) {
    const a = (b / 4) * _PI * 2 + _PI * 0.25;
    addPart(st, _cy(0.010, 0.010, 0.024, 6), stainless, Math.cos(a) * 0.088, 0.030, Math.sin(a) * 0.088);
  }
  addPart(st, _cy(0.026, 0.026, 2.34, 10), safetyYellow, 0, 1.19, 0);
  addPart(st, _cy(0.036, 0.036, 0.095, 10), safetyYellow, 0, 0.96, 0);
  addPart(st, _sp(0.036, 8, 6), safetyYellow, 0, 2.36, 0);
  // Overhead gooseneck arm, brass ball valve, flared yellow drench head & hanging stainless triangular pull-rod
  addPart(st, _cy(0.022, 0.022, 0.56, 8), safetyYellow, 0, 2.36, 0.28, _PI / 2);
  addPart(st, _cy(0.032, 0.032, 0.095, 8), brass, 0, 2.36, 0.24, _PI / 2);
  addPart(st, _bx(0.014, 0.020, 0.14), stainless, 0.048, 2.34, 0.28);
  addPart(st, _cy(0.022, 0.022, 0.15, 8), safetyYellow, 0, 2.285, 0.56);
  const headGeo = _lth([
    _v2(0.024, 0.11), _v2(0.042, 0.08),
    _v2(0.118, 0.01), _v2(0.125, 0), _v2(0.112, 0),
  ], 14);
  addPart(st, headGeo, safetyYellow, 0, 2.10, 0.56);
  addPart(st, _cy(0.105, 0.105, 0.010, 12), darkIron, 0, 2.105, 0.56);
  addPart(st, _cy(0.006, 0.006, 0.58, 6), stainless, 0.055, 2.04, 0.34);
  addPart(st, _cy(0.007, 0.007, 0.15, 6), stainless, 0.055, 1.66, 0.34, 0, 0, _PI / 2);
  addPart(st, _cy(0.006, 0.006, 0.13, 6), stainless, 0.018, 1.712, 0.34, 0, 0, -0.54);
  addPart(st, _cy(0.006, 0.006, 0.13, 6), stainless, 0.092, 1.712, 0.34, 0, 0, 0.54);
  // Mid-height yellow eyewash bowl, twin brass aerator heads & stainless push-paddle
  addPart(st, _cy(0.018, 0.018, 0.32, 8), safetyYellow, 0, 0.96, 0.16, _PI / 2);
  const bowlGeo = _lth([
    _v2(0.025, 0), _v2(0.085, 0.015), _v2(0.145, 0.065),
    _v2(0.158, 0.098), _v2(0.146, 0.098), _v2(0.132, 0.062), _v2(0.022, 0.012),
  ], 14);
  addPart(st, bowlGeo, safetyYellow, 0, 0.96, 0.32);
  addPart(st, _cy(0.020, 0.020, 0.18, 8), darkIron, 0, 0.87, 0.32);
  addPart(st, _cy(0.009, 0.009, 0.16, 6), brass, 0, 1.035, 0.32, 0, 0, _PI / 2);
  for (const sx of [-0.072, 0.072]) {
    addPart(st, _cy(0.016, 0.014, 0.044, 8), brass, sx, 1.060, 0.32);
    addPart(st, _cy(0.017, 0.017, 0.008, 8), safetyYellow, sx, 1.086, 0.32);
  }
  addPart(st, _cy(0.008, 0.008, 0.095, 6), brass, 0.165, 1.01, 0.30, 0, 0, _PI / 2);
  addPart(st, _bx(0.012, 0.115, 0.095), stainless, 0.215, 1.055, 0.30, 0, -0.22);

  group.add(st);
  return group;
}

// =========================================================================
// R11 PILLAR 1: INTERACTIVE SHOOTABLE OUTDOOR IP66 CCTV BOX SECURITY CAMERAS
// Coupled dynamically to Control Room right-hand SCADA monitor (CAM-03)!
// =========================================================================
export const CCTV_PAN_AMPLITUDE = 0.42;
export const CCTV_DROOP_PITCH = -0.68;

// R12 Mandatory R11 Micro-Polish: Weathered matte cool-industrial grey IP66 CCTV enclosure & sunshield finish (zero white specular bloom!)
export const CCTV_HOUSING_MATERIAL_SPEC = {
  color: 0x9aa2aa,
  roughness: 0.62,
  metalness: 0.16,
};

export const CCTV_CAMERA_PLACEMENTS = [
  { id: 'cctv_ctrl', camCode: 'CAM-03', zone: 'courtyard', wallPos: { x: -4.18, y: 7.42, z: -9.70 }, rotY: 0, baseYaw: -0.14, basePitch: -0.20, panSpeed: 0.48, panPhase: 0.35 },
  { id: 'cctv_zone_a', camCode: 'CAM-01', zone: 'zoneA', wallPos: { x: -37.25, y: 6.42, z: 16.80 }, rotY: 0, baseYaw: -0.34, basePitch: -0.24, panSpeed: 0.42, panPhase: 2.15 },
  { id: 'cctv_dam', camCode: 'CAM-02', zone: 'damCrest', wallPos: { x: -23.60, y: 14.18, z: -51.20 }, rotY: 0, baseYaw: -0.28, basePitch: -0.18, panSpeed: 0.45, panPhase: 4.05 },
];

export function computeCctvCameraState(entry, timeSeconds = 0) {
  const t = Number.isFinite(Number(timeSeconds)) ? Number(timeSeconds) : 0;
  const baseYaw = Number(entry?.baseYaw) || 0;
  const basePitch = Number(entry?.basePitch) || -0.2;
  const speed = Number(entry?.panSpeed) || 0.45;
  const phase = Number(entry?.panPhase) || 0;
  if (entry?.destroyed) {
    const pan = Number.isFinite(entry.frozenPanRad) ? entry.frozenPanRad : baseYaw;
    return { destroyed: true, panRad: Number(pan.toFixed(4)), pitchRad: Number((basePitch + CCTV_DROOP_PITCH).toFixed(4)), pitchDroop: CCTV_DROOP_PITCH, irLedIntensity: 0, statusLedIntensity: 0 };
  }
  const sweep = Math.sin(t * speed + phase) * CCTV_PAN_AMPLITUDE;
  const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3.4 + phase));
  return { destroyed: false, panRad: Number((baseYaw + sweep).toFixed(4)), pitchRad: Number(basePitch.toFixed(4)), pitchDroop: 0, irLedIntensity: 1.05, statusLedIntensity: Number((0.85 + pulse * 0.85).toFixed(4)) };
}

export function getCctvFeedStatus(cctvEntries) {
  const list = !cctvEntries ? [] : Array.isArray(cctvEntries) ? cctvEntries : typeof cctvEntries.values === 'function' ? Array.from(cctvEntries.values()) : Object.values(cctvEntries);
  const destroyedIds = [];
  let ctrlDestroyed = false;
  for (let i = 0; i < list.length; i += 1) {
    if (list[i]?.destroyed) {
      destroyedIds.push(list[i].id || `cctv_${i}`);
      if (list[i].id === 'cctv_ctrl') ctrlDestroyed = true;
    }
  }
  const totalCount = list.length;
  const destroyedCount = destroyedIds.length;
  const signalLost = destroyedCount > 0;
  return {
    totalCount,
    onlineCount: Math.max(0, totalCount - destroyedCount),
    destroyedCount,
    destroyedIds,
    ctrlDestroyed,
    signalLost,
    bannerText: signalLost ? 'HELIOS-07 // CAM-03: SIGNAL LOST // NO CARRIER' : 'HELIOS-07 // CAM-03: ONLINE [LIVE]',
    statusLabel: signalLost ? 'SIGNAL LOST' : 'ONLINE',
  };
}

export function createCctvCameraSystem() {
  const staticGroup = _g();
  staticGroup.name = 'outdoor_ip66_cctv_static';
  const dynamicGroup = _g();
  dynamicGroup.name = 'outdoor_ip66_cctv_dynamic';
  const entries = [];
  const dynamicRoots = [];

  // Harmonized with facility poleSteelMat (r=0.52, m=0.70) -> +0 extra static batches!
  const wallMountSteel = _mkM(0x455668, 0.52, 0.70);
  const darkBracket = _mkM(0x222c38, 0.52, 0.70);
  const conduitArmMat = _mkM(0x3b4a5b, 0.52, 0.70);
  // R12 Micro-Polish: Weathered matte cool-industrial grey IP66 housing & sunshield (eliminates white specular bloom!)
  const mkHeadMat = (color) =>
    _sm({
      color,
      roughness: CCTV_HOUSING_MATERIAL_SPEC.roughness,
      metalness: CCTV_HOUSING_MATERIAL_SPEC.metalness,
    });
  const bodyAlum = mkHeadMat(CCTV_HOUSING_MATERIAL_SPEC.color);
  const visorAlum = mkHeadMat(CCTV_HOUSING_MATERIAL_SPEC.color);
  const bezelDark = mkHeadMat(0x181d24);
  const lensSteel = mkHeadMat(0x2a333e);
  const glandMetal = mkHeadMat(0x707e8c);
  const conduitGeo = _tub(_crv([
    _v3(0, -0.055, 0.048), _v3(0.035, -0.105, 0.135),
    _v3(0.025, -0.070, 0.245), _v3(0, -0.010, 0.300),
  ]), 6, 0.011, 5, false);

  for (const spec of CCTV_CAMERA_PLACEMENTS) {
    const mountGrp = _g();
    _ps(mountGrp, spec.wallPos.x, spec.wallPos.y, spec.wallPos.z);
    mountGrp.rotation.y = spec.rotY;
    _sr(mountGrp);
    addPart(mountGrp, _bx(0.16, 0.16, 0.020), wallMountSteel, 0, 0, 0.010);
    for (const sx of [-0.058, 0.058]) {
      for (const sy of [-0.058, 0.058]) {
        addPart(mountGrp, _cy(0.008, 0.008, 0.016, 6), darkBracket, sx, sy, 0.022, _PI / 2);
      }
    }
    addPart(mountGrp, _bx(0.088, 0.072, 0.048), darkBracket, 0, -0.095, 0.024);
    addPart(mountGrp, conduitGeo, conduitArmMat, 0, 0, 0);
    addPart(mountGrp, _cy(0.024, 0.030, 0.34, 8), wallMountSteel, 0, 0.015, 0.185, _PI / 2 - 0.10);
    addPart(mountGrp, _cy(0.034, 0.034, 0.058, 10), darkBracket, 0, 0.040, 0.355);
    staticGroup.add(mountGrp);

    const anchor = _g();
    _ps(anchor, spec.wallPos.x, spec.wallPos.y, spec.wallPos.z);
    anchor.rotation.y = spec.rotY;
    const panPivot = _g();
    _ps(panPivot, 0, 0.040, 0.355);
    const tiltPivot = _g();
    panPivot.add(tiltPivot);
    anchor.add(panPivot);

    addPart(tiltPivot, _bx(0.054, 0.046, 0.058), bezelDark, 0, 0.028, 0);
    addPart(tiltPivot, _bb(0.165, 0.132, 0.33, 0.014, 1), bodyAlum, 0, 0.108, 0.055);
    addPart(tiltPivot, _bx(0.186, 0.014, 0.42), visorAlum, 0, 0.186, 0.092);
    addPart(tiltPivot, _bx(0.012, 0.036, 0.41), visorAlum, -0.088, 0.172, 0.092);
    addPart(tiltPivot, _bx(0.012, 0.036, 0.41), visorAlum, 0.088, 0.172, 0.092);
    addPart(tiltPivot, _bx(0.156, 0.122, 0.022), bezelDark, 0, 0.108, 0.214);
    addPart(tiltPivot, _cy(0.034, 0.038, 0.048, 12), lensSteel, 0, 0.106, 0.198, _PI / 2);
    addPart(tiltPivot, _cy(0.022, 0.022, 0.014, 10), bezelDark, 0, 0.106, 0.220, _PI / 2);
    addPart(tiltPivot, _cy(0.018, 0.022, 0.036, 8), glandMetal, 0, 0.084, -0.122, _PI / 2);
    addPart(tiltPivot, _cy(0.012, 0.015, 0.038, 6), bezelDark, 0, 0.084, -0.152, _PI / 2);

    const faceplateMat = _sm({ color: 0x0e1822, roughness: 0.08, metalness: 0.65, transparent: true, opacity: 0.72 });
    faceplateMat.userData.dynamicMat = true;
    _sr(faceplateMat);
    const faceplateMesh = addPart(tiltPivot, _pl(0.134, 0.102), faceplateMat, 0, 0.108, 0.227);

    const irLedMat = _sm({ color: 0x641014, emissive: 0xb81820, emissiveIntensity: 1.05, roughness: 0.24, metalness: 0.20 });
    irLedMat.userData.dynamicMat = true;
    _sr(irLedMat);
    const irLedGroup = _g();
    addPart(irLedGroup, _tor(0.038, 0.0055, 6, 12), irLedMat, 0, 0.106, 0.226);
    addPart(irLedGroup, _sp(0.007, 6, 6), irLedMat, 0.048, 0.146, 0.226);
    batchStaticLevelMeshes(irLedGroup, []);
    tiltPivot.add(irLedGroup);

    batchStaticLevelMeshes(tiltPivot, [faceplateMesh, irLedGroup]);
    anchor.userData.dynamic = true;
    anchor.traverse((o) => { _sr(o); });
    dynamicGroup.add(anchor);
    dynamicRoots.push(anchor);

    const sinY = Math.sin(spec.rotY);
    const cosY = Math.cos(spec.rotY);
    const entry = {
      id: spec.id, camCode: spec.camCode, zone: spec.zone,
      baseYaw: spec.baseYaw, basePitch: spec.basePitch, panSpeed: spec.panSpeed, panPhase: spec.panPhase,
      destroyed: false, frozenPanRad: spec.baseYaw,
      panPivot, tiltPivot, faceplateMesh, irLedMat, irLedGroup,
      worldHeadPos: { x: spec.wallPos.x + sinY * 0.42, y: spec.wallPos.y + 0.14, z: spec.wallPos.z + cosY * 0.42 },
    };
    const initSt = computeCctvCameraState(entry, 0);
    panPivot.rotation.y = initSt.panRad;
    tiltPivot.rotation.x = -initSt.pitchRad;
    entries.push(entry);
  }
  return { staticGroup, dynamicGroup, entries, dynamicRoots };
}

// =========================================================================
// R12 PILLAR 1: DAM CREST INDUSTRIAL METEOROLOGICAL WEATHER STATION MAST
// Anchored via bolted square tilt-base flange onto Dam Crest north parapet (clear of all walkways & signs!):
// - 5.5m galvanized tubular mast, copper lightning air-terminal rod & heavy copper grounding strap
// - Sensor cross-arm with live spinning 3-cup anemometer & dynamic wind-direction vane
// - Mid-mast heated tipping-bucket rain gauge (bird-guard spikes) & IP66 stainless RTU cabinet w/ blinking amber LED!
// =========================================================================
export const WEATHER_STATION_PLACEMENTS = [
  { id: 'met_station_tram', label: 'MET-01', x: -5.60, y: 11.50, z: -51.80, rotY: 0.16 },
  { id: 'met_station_hoist', label: 'MET-02', x: -21.20, y: 11.50, z: -51.80, rotY: -0.14 },
];

export function createWeatherStationSystem() {
  const staticGroup = _g();
  staticGroup.name = 'dam_weather_station_static';
  const dynamicGroup = _g();
  dynamicGroup.name = 'dam_weather_station_dynamic';
  const entries = [];
  const dynamicRoots = [];

  // Harmonized PBR buckets matching facility galvanized steel (r=0.52, m=0.70) & stainless/copper (r=0.30, m=0.86) -> +0 static DCs!
  const galvMat = _mkM(0x7b8894, 0.52, 0.70);
  const galvDarkMat = _mkM(0x45515c, 0.52, 0.70);
  const stainlessMat = _mkM(0xaab6c2, 0.30, 0.86);
  const copperMat = _mkM(0xb86d3b, 0.30, 0.86);
  const darkAnodMat = _mkM(0x1d232a, 0.42, 0.62);
  const vaneAccentMat = _mkM(0xc86422, 0.42, 0.62);
  const cupGeo = _sp(0.056, 8, 5, 0, _PI * 2, 0, _PI * 0.54);

  for (const spec of WEATHER_STATION_PLACEMENTS) {
    const base = _g();
    _ps(base, spec.x, spec.y, spec.z);
    base.rotation.y = spec.rotY;
    _sr(base);

    // 1. Bolted square tilt-base flange + 4 corner galvanized anchor bolts & twin tilt-hinge gusset ears
    addPart(base, _bx(0.54, 0.044, 0.54), galvDarkMat, 0, 0.022, 0);
    for (const bx of [-0.20, 0.20]) {
      for (const bz of [-0.20, 0.20]) {
        addPart(base, _cy(0.018, 0.018, 0.065, 6), stainlessMat, bx, 0.048, bz);
      }
    }
    for (const gx of [-0.095, 0.095]) {
      addPart(base, _bx(0.028, 0.34, 0.22), galvDarkMat, gx, 0.20, 0);
    }
    addPart(base, _cy(0.018, 0.018, 0.26, 8), stainlessMat, 0, 0.14, 0.06, 0, 0, _PI / 2);
    addPart(base, _cy(0.016, 0.016, 0.26, 8), stainlessMat, 0, 0.30, -0.06, 0, 0, _PI / 2);

    // 2. 5.5m Stepped Galvanized Tubular Mast + slip-coupling collar + top weather cap
    addPart(base, _cy(0.056, 0.066, 2.86, 10), galvMat, 0, 1.47, 0);
    addPart(base, _cy(0.072, 0.072, 0.14, 10), galvDarkMat, 0, 2.88, 0);
    addPart(base, _cy(0.042, 0.052, 2.60, 10), galvMat, 0, 4.18, 0);
    addPart(base, _cy(0.054, 0.050, 0.08, 10), galvDarkMat, 0, 5.48, 0);

    // 3. Pointed Copper Lightning Air-Terminal Rod + Heavy Copper Grounding Strap running down to concrete parapet!
    addPart(base, _cy(0.010, 0.016, 0.56, 8), copperMat, 0, 5.80, 0);
    addPart(base, new THREE.ConeGeometry(0.011, 0.18, 8), copperMat, 0, 6.17, 0);
    addPart(base, _bx(0.014, 5.56, 0.032), copperMat, 0.066, 2.74, -0.01);
    for (let ci = 0; ci < 6; ci += 1) {
      addPart(base, _cy(0.068 - ci * 0.003, 0.068 - ci * 0.003, 0.022, 8), copperMat, 0, 0.65 + ci * 0.90, 0);
    }
    // Copper grounding lug clamped down over parapet edge
    addPart(base, _bx(0.042, 0.36, 0.024), copperMat, 0.18, -0.14, 0.58);
    addPart(base, _bx(0.24, 0.022, 0.58), copperMat, 0.12, 0.014, 0.29);

    // 4. Horizontal Sensor Cross-Arm (y = 4.95m) with U-bolt saddle, diagonal struts & sensor housings
    addPart(base, _cy(0.024, 0.024, 1.66, 8), galvMat, 0, 4.95, 0, 0, 0, _PI / 2);
    addPart(base, _bx(0.14, 0.12, 0.12), galvDarkMat, 0, 4.95, 0);
    for (const sx of [-1, 1]) {
      addPart(base, _cy(0.012, 0.012, 0.68, 6), galvDarkMat, sx * 0.26, 4.68, 0, 0, 0, -sx * 0.66);
      addPart(base, _cy(0.030, 0.036, 0.16, 8), galvDarkMat, sx * 0.78, 5.05, 0);
      addPart(base, _cy(0.010, 0.010, 0.16, 6), stainlessMat, sx * 0.78, 5.19, 0);
    }

    // 5. Mid-Mast Cylindrical Heated Tipping-Bucket Rain Gauge (stainless funnel rim + 8 fine bird-guard spikes!)
    addPart(base, _bx(0.46, 0.045, 0.045), galvDarkMat, 0.24, 2.58, 0);
    addPart(base, _cy(0.125, 0.125, 0.44, 12), stainlessMat, 0.48, 2.66, 0);
    addPart(base, _tor(0.124, 0.012, 5, 12), stainlessMat, 0.48, 2.88, 0, _PI / 2);
    addPart(base, _cy(0.04, 0.116, 0.08, 10), galvDarkMat, 0.48, 2.84, 0);
    for (let bi = 0; bi < 8; bi += 1) {
      const a = (bi / 8) * _PI * 2;
      addPart(
        base,
        _cy(0.0022, 0.0038, 0.095, 4),
        stainlessMat,
        0.48 + Math.cos(a) * 0.128,
        2.925,
        Math.sin(a) * 0.128,
        Math.sin(a) * 0.18,
        0,
        -Math.cos(a) * 0.18
      );
    }

    // 6. IP66 Stainless RTU Data-Logger Cabinet strapped to front mast face + PG glands & armored cable loop
    addPart(base, _bb(0.42, 0.54, 0.24, 0.016, 1), stainlessMat, 0, 1.82, 0.18);
    addPart(base, _bx(0.45, 0.028, 0.29), galvDarkMat, 0, 2.10, 0.19, 0.10);
    addPart(base, _bx(0.28, 0.14, 0.012), galvDarkMat, 0, 1.92, 0.302);
    for (const sy of [1.66, 1.98]) {
      addPart(base, _bx(0.48, 0.032, 0.024), galvDarkMat, 0, sy, 0.055);
      addPart(base, _bx(0.024, 0.055, 0.032), galvDarkMat, 0.215, sy, 0.26);
    }
    for (const gx of [-0.08, 0.0, 0.08]) {
      addPart(base, _cy(0.014, 0.016, 0.042, 6), galvDarkMat, gx, 1.53, 0.18);
    }
    addPart(base, _cy(0.012, 0.012, 0.34, 6), galvDarkMat, 0, 1.42, 0.11, 0.55);
    staticGroup.add(base);

    // 7. Dynamic Assembly: Spinning 3-Cup Anemometer, Pivoting Wind-Direction Vane & Blinking Amber Telemetry LED!
    const dynAnchor = _g();
    _ps(dynAnchor, spec.x, spec.y, spec.z);
    dynAnchor.rotation.y = spec.rotY;

    const anemometerPivot = _g();
    _ps(anemometerPivot, -0.78, 5.26, 0);
    addPart(anemometerPivot, _cy(0.024, 0.026, 0.044, 8), darkAnodMat, 0, 0, 0);
    for (let c = 0; c < 3; c += 1) {
      const a = (c / 3) * _PI * 2;
      const armGrp = _g();
      armGrp.rotation.y = a;
      addPart(armGrp, _cy(0.0055, 0.0055, 0.21, 5), stainlessMat, 0.105, 0, 0, 0, 0, _PI / 2);
      // Hemispherical wind cup opening tangentially to catch storm gusts
      addPart(armGrp, cupGeo, darkAnodMat, 0.215, 0, 0, _PI / 2, 0, 0);
      anemometerPivot.add(armGrp);
    }
    batchStaticLevelMeshes(anemometerPivot, []);

    const vanePivot = _g();
    _ps(vanePivot, 0.78, 5.26, 0);
    addPart(vanePivot, _cy(0.022, 0.024, 0.042, 8), darkAnodMat, 0, 0, 0);
    addPart(vanePivot, _cy(0.007, 0.007, 0.58, 6), stainlessMat, 0, 0.006, 0.02, _PI / 2);
    // Counterweighted nose arrow pointing along -Z (into wind) + vertical aerodynamic tail fin at +Z (downwind)
    addPart(vanePivot, new THREE.ConeGeometry(0.032, 0.14, 8), darkAnodMat, 0, 0.006, -0.31, -_PI / 2);
    addPart(vanePivot, _bx(0.010, 0.19, 0.22), darkAnodMat, 0, 0.042, 0.24);
    addPart(vanePivot, _bx(0.012, 0.16, 0.045), vaneAccentMat, 0, 0.042, 0.33);
    batchStaticLevelMeshes(vanePivot, []);

    const ledMat = _sm({
      color: 0xffb636,
      emissive: 0xff9414,
      emissiveIntensity: 1.65,
      roughness: 0.20,
      metalness: 0.15,
    });
    ledMat.userData.dynamicMat = true;
    _sr(ledMat);
    const ledMesh = addPart(dynAnchor, _sp(0.016, 6, 6), ledMat, 0.085, 1.94, 0.314);

    dynAnchor.add(anemometerPivot, vanePivot);
    dynAnchor.userData.dynamic = true;
    dynAnchor.traverse((o) => { _sr(o); });
    dynamicGroup.add(dynAnchor);
    dynamicRoots.push(dynAnchor);

    entries.push({
      id: spec.id,
      label: spec.label,
      pos: { x: spec.x, y: spec.y, z: spec.z },
      baseRotY: spec.rotY,
      dynAnchor,
      anemometerPivot,
      vanePivot,
      ledMesh,
      ledMat,
    });
  }

  return { staticGroup, dynamicGroup, entries, dynamicRoots };
}

// =========================================================================
// R12 PILLAR 2: WEATHERED 55-GALLON HYDRAULIC OIL DRUMS ON YELLOW GRATED SPILL CONTAINMENT PALLETS
// 2 maintenance corners: Zone B Pump House (?cam=pumpClose) & Dam Crest Hoist Dock (?cam=cableCarClose)
// Cleanly batched via staticBatcher.js (+1 textured drum batch total, 0 spawn DCs!)
// =========================================================================
export const OIL_DRUM_STATION_PLACEMENTS = [
  { id: 'oil_drums_pump', zone: 'zoneB', x: 45.85, y: 0.0, z: 7.65, rotY: -0.20 },
  { id: 'oil_drums_dam', zone: 'damCrest', x: -5.75, y: 10.0, z: -50.45, rotY: 0.08 },
];

export function createOilDrumPalletStations(rectShadowMat = null) {
  const group = _g();
  group.name = 'hydraulic_oil_drum_pallets';
  _sr(group);

  const drumTex = createOilDrumTexture(1951);
  const drumShellMat = _sm({
    color: 0xffffff,
    map: drumTex.map,
    roughnessMap: drumTex.roughnessMap,
    bumpMap: drumTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.78,
    metalness: 0.42,
  });
  // Harmonized PBR buckets matching existing facility metal/polymer batches -> +0 extra non-textured batches!
  const palletYellowMat = _mkM(0xd4a216, 0.52, 0.14);
  const grateSteelMat = _mkM(0x222930, 0.52, 0.70);
  const sumpDarkMat = _mkM(0x101418, 0.85, 0.08);
  const rustChimeMat = _mkM(0x5c3c28, 0.52, 0.70);
  const bungSteelMat = _mkM(0x8a96a2, 0.30, 0.86);
  const oilRingMat = _mkM(0x101418, 0.52, 0.70);

  const makeDrumShellGeo = (isOlive) => {
    const geo = new THREE.CylinderGeometry(0.285, 0.285, 0.88, 14, 1, true);
    const uv = geo.attributes.uv;
    const uMin = isOlive ? 0.51 : 0.01;
    const uSpan = 0.48;
    for (let i = 0; i < uv.count; i += 1) {
      uv.setX(i, uMin + uv.getX(i) * uSpan);
    }
    uv.needsUpdate = true;
    return geo;
  };
  const blueDrumGeo = makeDrumShellGeo(false);
  const oliveDrumGeo = makeDrumShellGeo(true);
  const hoopGeo = _tor(0.287, 0.014, 4, 11);
  const chimeGeo = _tor(0.286, 0.012, 4, 11);

  for (const spec of OIL_DRUM_STATION_PLACEMENTS) {
    const st = _g();
    _ps(st, spec.x, spec.y, spec.z);
    st.rotation.y = spec.rotY;

    // 1. EPA Safety-Yellow Molded Polyethylene 2-Drum Spill Containment Pallet (1.34m x 0.165m x 0.72m)
    const pW = 1.34;
    const pH = 0.165;
    const pD = 0.72;
    addPart(st, _bb(pW, pH, pD, 0.018, 1), palletYellowMat, 0, pH * 0.5, 0);
    // Molded vertical sidewall structural ribs along front/back & ends
    for (const rx of [-0.52, -0.18, 0.18, 0.52]) {
      addPart(st, _bx(0.036, pH - 0.024, pD + 0.018), palletYellowMat, rx, pH * 0.5, 0);
    }
    // Twin dark recessed forklift pockets penetrating front & rear yellow skirt
    for (const fx of [-0.34, 0.34]) {
      addPart(st, _bx(0.19, 0.082, pD + 0.014), sumpDarkMat, fx, 0.054, 0);
    }
    // Dark recessed spill sump floor + steel-grating floor deck bars cleanly seated inside yellow perimeter lip!
    addPart(st, _bx(pW - 0.10, 0.014, pD - 0.10), sumpDarkMat, 0, pH - 0.008, 0);
    for (let gx = -0.56; gx <= 0.561; gx += 0.112) {
      addPart(st, _bx(0.018, 0.018, pD - 0.10), grateSteelMat, gx, pH + 0.002, 0);
    }
    for (let gz = -0.26; gz <= 0.261; gz += 0.104) {
      addPart(st, _bx(pW - 0.10, 0.014, 0.016), grateSteelMat, 0, pH + 0.002, gz);
    }

    // 2. Paired 55-Gallon Ribbed Steel Hydraulic Oil Drums (Left: Matte Slate-Blue, Right: Industrial Olive-Green!)
    const drumDefs = [
      { dx: -0.33, dz: 0.0, isOlive: false, yaw: 0.25, headCol: 0x26425c },
      { dx: 0.33, dz: -0.01, isOlive: true, yaw: -0.35, headCol: 0x344633 },
    ];
    for (const dd of drumDefs) {
      const dg = _g();
      _ps(dg, dd.dx, pH + 0.010, dd.dz);
      dg.rotation.y = dd.yaw;
      const headMat = _mkM(dd.headCol, 0.52, 0.70);

      addPart(dg, dd.isOlive ? oliveDrumGeo : blueDrumGeo, drumShellMat, 0, 0.44, 0);
      // Recessed top drum lid & bottom base plate
      addPart(dg, _cy(0.280, 0.280, 0.016, 12), headMat, 0, 0.858, 0);
      addPart(dg, _cy(0.280, 0.280, 0.016, 8), grateSteelMat, 0, 0.008, 0);
      // Twin raised rolling hoops (chimes) + top & bottom rolled edge rims with subtle rust-chipped tint
      for (const hy of [0.295, 0.585]) {
        addPart(dg, hoopGeo, rustChimeMat, 0, hy, 0, _PI / 2);
      }
      addPart(dg, chimeGeo, headMat, 0, 0.880, 0, _PI / 2);
      addPart(dg, chimeGeo, rustChimeMat, 0, 0.012, 0, _PI / 2);

      // Realistic 2-inch large & 3/4-inch small recessed steel bung plugs + dark glossy hydraulic oil spill halo!
      addPart(dg, _cy(0.056, 0.062, 0.004, 10), oilRingMat, 0.135, 0.867, 0.04);
      addPart(dg, _cy(0.032, 0.035, 0.018, 8), bungSteelMat, 0.135, 0.874, 0.04);
      addPart(dg, _bx(0.042, 0.008, 0.010), grateSteelMat, 0.135, 0.884, 0.04);
      addPart(dg, _cy(0.034, 0.038, 0.004, 8), oilRingMat, -0.140, 0.867, -0.05);
      addPart(dg, _cy(0.016, 0.018, 0.016, 6), bungSteelMat, -0.140, 0.873, -0.05);

      st.add(dg);
    }

    group.add(st);
    if (rectShadowMat) {
      group.add(createContactShadowMesh(pW + 0.42, pD + 0.42, spec.y, spec.x, spec.z, rectShadowMat));
    }
  }

  return group;
}

// =========================================================================
// R13 PILLAR 1: INTERACTIVE SHOOTABLE OUTDOOR IP66 PA PAGING HORN LOUDSPEAKERS
// Spun-aluminum double re-entrant bell + phase-plug cone + waterproof gland drip loop + stainless U-bracket yoke!
// =========================================================================
export const PA_HORN_DROOP_PITCH = -0.75;

export const PA_HORN_PLACEMENTS = [
  { id: 'pa_ctrl', zone: 'courtyard', wallPos: { x: -3.25, y: 8.08, z: -9.70 }, rotY: 0, baseYaw: -0.18, basePitch: -0.22 },
  { id: 'pa_zone_a', zone: 'zoneA', wallPos: { x: -35.40, y: 6.85, z: 16.80 }, rotY: 0, baseYaw: -0.26, basePitch: -0.20 },
  { id: 'pa_dam', zone: 'damCrest', wallPos: { x: -24.65, y: 15.15, z: -51.20 }, rotY: 0, baseYaw: 0.22, basePitch: -0.22 },
];

export function computePaHornState(entry) {
  const destroyed = Boolean(entry?.destroyed);
  const basePitch = Number.isFinite(entry?.basePitch) ? entry.basePitch : -0.22;
  const droopRad = destroyed ? PA_HORN_DROOP_PITCH : 0;
  return {
    destroyed,
    active: !destroyed,
    basePitch,
    droopRad,
    pitchRad: Number((basePitch + droopRad).toFixed(4)),
    tiltRad: Number((basePitch + droopRad).toFixed(4)),
  };
}

export function computePaAlarmGain(paEntries) {
  if (!paEntries) return 1.0;
  const list =
    paEntries instanceof Map
      ? Array.from(paEntries.values())
      : Array.isArray(paEntries)
        ? paEntries
        : Object.values(paEntries);
  if (list.length === 0) return 1.0;
  let intact = 0;
  for (let i = 0; i < list.length; i += 1) {
    if (!list[i]?.destroyed) intact += 1;
  }
  return Number((intact / list.length).toFixed(4));
}

export function createPaHornSystem() {
  const staticGroup = _g();
  staticGroup.name = 'pa_horn_mounts_static';
  _sr(staticGroup);
  const dynamicGroup = _g();
  dynamicGroup.name = 'pa_horn_bells_dynamic';
  const entries = [];
  const dynamicRoots = [];

  // Harmonized PBR buckets for zero extra static DCs on wall hardware + 1 single vertex-color batch per dynamic horn!
  const jboxMat = _mkM(0x566472, 0.52, 0.70);
  const yokeMat = _mkM(0x9aa6b2, 0.30, 0.86);
  const cableMat = _mkM(0x12161c, 0.85, 0.08);
  const hornBellMat = _mkM(0x9aa4ae, 0.52, 0.36);
  const hornInnerMat = _mkM(0x626c76, 0.52, 0.36);
  const hornDriverMat = _mkM(0x46505a, 0.52, 0.36);
  const hornGlandMat = _mkM(0x1c222a, 0.52, 0.36);

  // Double re-entrant spun-aluminum horn bell LatheGeometry (local +Z = acoustic projection mouth!)
  const bellPts = [
    _v2(0.044, -0.055),
    _v2(0.056, -0.015),
    _v2(0.068, 0.045),
    _v2(0.095, 0.115),
    _v2(0.145, 0.185),
    _v2(0.182, 0.225),
    _v2(0.186, 0.232),
    _v2(0.172, 0.232),
    _v2(0.132, 0.180),
    _v2(0.080, 0.100),
    _v2(0.036, 0.025),
  ];
  const bellGeo = _lth(bellPts, 16);
  bellGeo.rotateX(_PI / 2);
  const phasePlugGeo = new THREE.ConeGeometry(0.052, 0.125, 12);
  phasePlugGeo.rotateX(_PI / 2);
  const driverGeo = _cy(0.062, 0.054, 0.125, 12);
  driverGeo.rotateX(_PI / 2);

  for (const spec of PA_HORN_PLACEMENTS) {
    const wp = spec.wallPos;
    const mount = _g();
    _ps(mount, wp.x, wp.y, wp.z);
    mount.rotation.y = spec.rotY;

    // 1. Wall IP66 junction box, hex lag bolts, downward cable gland & waterproof rubber drip loop!
    addPart(mount, _bb(0.14, 0.16, 0.068, 0.010, 1), jboxMat, -0.15, -0.04, 0.034);
    addPart(mount, _cy(0.012, 0.014, 0.032, 6), cableMat, -0.15, -0.132, 0.036);
    const dripCurve = _crv([
      _v3(-0.15, -0.14, 0.036),
      _v3(-0.14, -0.24, 0.08),
      _v3(-0.04, -0.25, 0.16),
      _v3(0.0, -0.14, 0.21),
    ]);
    addPart(mount, _tub(dripCurve, 10, 0.0085, 5, false), cableMat, 0, 0, 0);

    // 2. Bolted stainless U-bracket yoke & side locking tooth-bolts
    addPart(mount, _bb(0.16, 0.14, 0.022, 0.005, 1), yokeMat, 0, 0, 0.012);
    for (const bx of [-0.055, 0.055]) {
      for (const by of [-0.045, 0.045]) {
        addPart(mount, _cy(0.009, 0.009, 0.018, 6), jboxMat, bx, by, 0.024, _PI / 2);
      }
    }
    const yokeGrp = _g();
    yokeGrp.rotation.y = spec.baseYaw;
    addPart(yokeGrp, _bx(0.195, 0.034, 0.018), yokeMat, 0, 0, 0.032);
    for (const sx of [-0.092, 0.092]) {
      addPart(yokeGrp, _bx(0.018, 0.034, 0.22), yokeMat, sx, 0, 0.140);
      addPart(yokeGrp, _cy(0.016, 0.016, 0.036, 8), yokeMat, sx * 1.12, 0, 0.232, 0, 0, _PI / 2);
    }
    mount.add(yokeGrp);
    staticGroup.add(mount);

    // 3. Dynamic Spun-Aluminum Horn Pivot (tilts limply downward -0.75 rad on bullet hit!)
    const dynAnchor = _g();
    _ps(dynAnchor, wp.x, wp.y, wp.z);
    dynAnchor.rotation.y = spec.rotY + spec.baseYaw;
    const hornPivot = _g();
    _ps(hornPivot, 0, 0, 0.232);
    hornPivot.rotation.x = -spec.basePitch;

    addPart(hornPivot, bellGeo, hornBellMat, 0, 0, 0.035);
    addPart(hornPivot, phasePlugGeo, hornInnerMat, 0, 0, 0.145);
    addPart(hornPivot, driverGeo, hornDriverMat, 0, 0, -0.055);
    addPart(hornPivot, _sp(0.056, 10, 8), hornDriverMat, 0, 0, -0.116);
    addPart(hornPivot, _cy(0.011, 0.013, 0.034, 6), hornGlandMat, 0, -0.068, -0.072);
    batchStaticLevelMeshes(hornPivot, []);
    hornPivot.userData.dynamic = true;
    hornPivot.traverse((o) => { _sr(o); });
    dynAnchor.add(hornPivot);
    dynAnchor.userData.dynamic = true;
    dynamicGroup.add(dynAnchor);
    dynamicRoots.push(dynAnchor);

    entries.push({
      id: spec.id,
      zone: spec.zone,
      wallPos: { ...wp },
      worldHeadPos: { x: wp.x, y: wp.y, z: wp.z + 0.34 },
      baseYaw: spec.baseYaw,
      basePitch: spec.basePitch,
      destroyed: false,
      dynAnchor,
      hornPivot,
    });
  }

  return { staticGroup, dynamicGroup, entries, dynamicRoots };
}

// =========================================================================
// R13 PILLAR 2: INDUSTRIAL WOODEN HV ARMORED CABLE REELS & REFLECTIVE SAFETY CONES
// Zone A Substation (?cam=catwalkClose), Dam Crest right deck (?cam=cableCarClose) & Zone B wet pump floor (?cam=pumpClose)
// =========================================================================
export const CABLE_REEL_PLACEMENTS = [
  { id: 'reel_zone_a', zone: 'zoneA', x: -37.85, y: 4.0, z: 12.15, rotY: 0.42, scale: 1.0 },
  // R15 Priority #0: Exposed cleanly on open right Dam Crest concrete apron 100% clear of rifle/EOTech in ?cam=cableCarClose!
  { id: 'reel_dam', zone: 'damCrest', x: 9.8, y: 10.0, z: -43.8, rotY: -0.65, scale: 0.78 },
];

export const SAFETY_CONE_PLACEMENTS = [
  { id: 'cone_zone_a_1', zone: 'zoneA', x: -39.00, y: 4.0, z: 13.05, rotY: 0.35 },
  { id: 'cone_zone_a_2', zone: 'zoneA', x: -36.85, y: 4.0, z: 12.90, rotY: -0.45 },
  { id: 'cone_zone_b_1', zone: 'zoneB', x: 40.05, y: 0.0, z: 9.55, rotY: 0.28 },
  { id: 'cone_zone_b_2', zone: 'zoneB', x: 44.65, y: 0.0, z: 9.65, rotY: -0.62 },
];

export function createUtilityMaintenanceProps(rectShadowMat = null) {
  const group = _g();
  group.name = 'utility_maintenance_props';
  _sr(group);

  // 1. Weathered Pine/Timber HV Armored Cable Reels (+1 shared textured batch!)
  const reelTex = createCableReelTexture(1973);
  const flangeMat = _sm({
    color: 0xffffff,
    map: reelTex.map,
    roughnessMap: reelTex.roughnessMap,
    bumpMap: reelTex.bumpMap,
    bumpScale: 0.028,
    roughness: 0.88,
    metalness: 0.04,
  });
  // Harmonized PBR buckets matching existing facility metal/polymer/buoy batches -> +0 extra non-textured batches!
  const steelPlateMat = _mkM(0x3a4652, 0.52, 0.70);
  const boltMat = _mkM(0x8a96a2, 0.30, 0.86);
  const xlpeCableMat = _mkM(0x14181e, 0.85, 0.08);
  const chockWoodMat = _mkM(0x735c40, 0.85, 0.08);
  const coneOrangeMat = _mkM(0xe65918, 0.42, 0.08);
  const coneWhiteMat = _mkM(0xf0f6fc, 0.42, 0.08);

  // Ribbed wound black armored cable drum core LatheGeometry (authentic spiral wind rows!)
  const corePts = [];
  for (let i = 0; i <= 18; i += 1) {
    const t = i / 18;
    const y = -0.34 + t * 0.68;
    const rib = Math.sin(t * _PI * 16) * 0.018;
    corePts.push(_v2(0.495 + rib, y));
  }
  const coreGeo = _lth(corePts, 16);
  coreGeo.rotateZ(_PI / 2);
  const flangeGeo = _cy(0.68, 0.68, 0.068, 18);
  flangeGeo.rotateZ(_PI / 2);
  const arborPlateGeo = _cy(0.135, 0.135, 0.016, 12);
  arborPlateGeo.rotateZ(_PI / 2);
  const arborBoreGeo = _cy(0.056, 0.056, 0.022, 10);
  arborBoreGeo.rotateZ(_PI / 2);
  const tieBoltGeo = _cy(0.018, 0.018, 0.028, 6);
  tieBoltGeo.rotateZ(_PI / 2);
  const cableTailCurve = _crv([
    _v3(0.20, 0.22, 0.34),
    _v3(0.28, 0.04, 0.62),
    _v3(0.02, 0.032, 0.92),
    _v3(-0.32, 0.032, 0.86),
    _v3(-0.42, 0.032, 0.56),
    _v3(-0.18, 0.032, 0.42),
  ]);
  const cableTailGeo = _tub(cableTailCurve, 16, 0.030, 6, false);

  for (const spec of CABLE_REEL_PLACEMENTS) {
    const sc = spec.scale || 1.0;
    const rg = _g();
    _ps(rg, spec.x, spec.y, spec.z);
    rg.rotation.y = spec.rotY;
    rg.scale.setScalar(sc);

    const cy = 0.68;
    // Left & right stenciled wooden slatted flanges + wound ribbed XLPE cable drum core
    for (const sx of [-0.375, 0.375]) {
      addPart(rg, flangeGeo, flangeMat, sx, cy, 0);
      const outX = sx + Math.sign(sx) * 0.038;
      addPart(rg, arborPlateGeo, steelPlateMat, outX, cy, 0);
      addPart(rg, arborBoreGeo, xlpeCableMat, outX + Math.sign(sx) * 0.004, cy, 0);
      for (let bi = 0; bi < 4; bi += 1) {
        const a = (bi / 4) * _PI * 2 + _PI * 0.25;
        addPart(rg, tieBoltGeo, boltMat, outX + Math.sign(sx) * 0.008, cy + Math.sin(a) * 0.36, Math.cos(a) * 0.36);
      }
    }
    addPart(rg, coreGeo, xlpeCableMat, 0, cy, 0);
    // Short coiled black armored XLPE cable tail resting on concrete floor + wooden wheel chocks!
    addPart(rg, cableTailGeo, xlpeCableMat, 0, 0, 0);
    for (const cz of [-0.46, 0.46]) {
      addPart(rg, _bx(0.86, 0.085, 0.11), chockWoodMat, 0, 0.042, cz);
    }
    group.add(rg);
    if (rectShadowMat) {
      group.add(createContactShadowMesh(1.35 * sc, 1.55 * sc, spec.y, spec.x, spec.z, rectShadowMat));
    }
  }

  // 2. High-Vis Weathered Matte-Orange Molded PVC Reflective-Collar Safety Cones!
  const coneBaseGeo = _bb(0.36, 0.044, 0.36, 0.008, 1);
  const coneBodyGeo = _cy(0.035, 0.132, 0.68, 12);
  const collarTopGeo = new THREE.CylinderGeometry(0.062, 0.078, 0.115, 12, 1, true);
  const collarBotGeo = new THREE.CylinderGeometry(0.088, 0.102, 0.088, 12, 1, true);

  for (const spec of SAFETY_CONE_PLACEMENTS) {
    const cg = _g();
    _ps(cg, spec.x, spec.y, spec.z);
    cg.rotation.y = spec.rotY;
    addPart(cg, coneBaseGeo, xlpeCableMat, 0, 0.022, 0);
    addPart(cg, coneBodyGeo, coneOrangeMat, 0, 0.38, 0);
    addPart(cg, collarTopGeo, coneWhiteMat, 0, 0.515, 0);
    addPart(cg, collarBotGeo, coneWhiteMat, 0, 0.335, 0);
    group.add(cg);
    if (rectShadowMat) {
      group.add(createContactShadowMesh(0.46, 0.46, spec.y, spec.x, spec.z, rectShadowMat));
    }
  }

  return group;
}

// =========================================================================
// R14 PILLAR 2A: DAM CREST SPILLWAY PORTAL GANTRY CRANE, EMBEDDED RAILS & HEAVY HOOK BLOCK
// Framed heroically in ?cam=damHoist & silhouette-anchoring the Dam skyline in ?cam=cableCarClose / ?cam=spawn
// =========================================================================
export const DAM_GANTRY_CRANE_SPEC = {
  railMinX: -31.2,
  railMaxX: -19.5,
  railY: 10.02,
  northRailZ: -50.82,
  southRailZ: -48.28,
  westLegX: -31.0,
  eastLegX: -26.8,
  bridgeY: 17.95,
  trolleyX: -28.9,
  trolleyZ: -49.35,
  hookBlockPos: { x: -28.9, y: 12.85, z: -49.35 },
  hookMinY: 12.40,
  hookMaxY: 13.40,
  stencilText: 'HELIOS 40T',
};

function createR14SignTex(w, h, bgRgb, drawFn) {
  if (typeof document !== 'undefined' && document.createElement) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    drawFn(c.getContext('2d'), w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }
  const data = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i += 1) {
    data[i * 4] = bgRgb[0];
    data[i * 4 + 1] = bgRgb[1];
    data[i * 4 + 2] = bgRgb[2];
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createDamGantryCrane(rectShadowMat = null, hazardTex = null) {
  const group = _g();
  group.name = 'dam_spillway_gantry_crane';
  const S = DAM_GANTRY_CRANE_SPEC;
  const railLen = S.railMaxX - S.railMinX;
  const railMidX = (S.railMinX + S.railMaxX) * 0.5;
  const zMid = (S.northRailZ + S.southRailZ) * 0.5;
  const zSpan = S.southRailZ - S.northRailZ;
  const legMidX = (S.westLegX + S.eastLegX) * 0.5;
  const legSpan = S.eastLegX - S.westLegX;
  const mkM = _mkM, box = _bx, cyl = (r1, r2, h, s, ax) => _cy(r1, r2, h, s, false, ax);

  // Harmonized PBR buckets -> untextured ochre/gunmetal/steel/rubber merge into existing facility batches (+0 DC)!
  const ochreMat = mkM(0xb88b2e, 0.56, 0.65);
  const gunmetalMat = mkM(0x26313d, 0.52, 0.70);
  const railSteelMat = mkM(0x52606e, 0.42, 0.78);
  const wireRopeMat = mkM(0x1e252d, 0.46, 0.74);
  const rubberMat = mkM(0x15191f, 0.86, 0.08);
  const brassLatchMat = mkM(0xb89038, 0.40, 0.80);
  const cheekMat = hazardTex
    ? _sm({ map: hazardTex, roughness: 0.60, metalness: 0.10 })
    : ochreMat;
  const stencilTex = createR14SignTex(256, 64, [158, 117, 38], (ctx, w, h) => {
    ctx.fillStyle = '#9e7526';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#202830';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = 'rgba(22,26,30,0.88)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 30px ui-monospace,monospace';
    ctx.fillText(S.stencilText, w * 0.5, h * 0.53);
  });
  const stencilMat = _sm({ color: 0xffffff, map: stencilTex, roughness: 0.72, metalness: 0.14 });
  _sr(stencilMat);

  // 1. Twin embedded steel deck crane rails + rail clip pads + 4 bolted angled rail end-stop bumpers with rubber shock pads!
  const railBaseGeo = box(railLen, 0.032, 0.17);
  const railWebGeo = box(railLen, 0.068, 0.055);
  const railHeadGeo = box(railLen, 0.036, 0.10);
  const clipGeo = box(0.16, 0.044, 0.24);
  const stopBaseGeo = box(0.56, 0.04, 0.30);
  const stopHeadGeo = box(0.14, 0.46, 0.26);
  const stopBraceGeo = box(0.46, 0.10, 0.20);
  const rubberPadGeo = box(0.08, 0.24, 0.22);

  for (const rz of [S.northRailZ, S.southRailZ]) {
    addPart(group, railBaseGeo, gunmetalMat, railMidX, S.railY + 0.016, rz);
    addPart(group, railWebGeo, gunmetalMat, railMidX, S.railY + 0.066, rz);
    addPart(group, railHeadGeo, railSteelMat, railMidX, S.railY + 0.118, rz);
    for (let i = 0; i <= 6; i += 1) {
      addPart(group, clipGeo, gunmetalMat, S.railMinX + 0.45 + (i / 6) * (railLen - 0.9), S.railY + 0.022, rz);
    }
    for (const d of [-1, 1]) {
      const bg = _g();
      bg.name = 'crane_rail_end_stop';
      _ps(bg, d < 0 ? S.railMinX + 0.22 : S.railMaxX - 0.22, S.railY + 0.02, rz);
      addPart(bg, stopBaseGeo, gunmetalMat, 0, 0.02, 0);
      addPart(bg, stopHeadGeo, ochreMat, -d * 0.12, 0.25, 0);
      addPart(bg, stopBraceGeo, gunmetalMat, d * 0.06, 0.20, 0, 0, 0, -d * 0.62);
      addPart(bg, rubberPadGeo, rubberMat, -d * 0.22, 0.30, 0);
      group.add(bg);
    }
  }

  // 2. Portal Gantry Frame: 4 bolted wheel bogie trucks, gusseted ochre/gunmetal box-section legs & tie beams!
  const bogieGeo = box(1.18, 0.28, 0.36);
  const wheelGeo = cyl(0.18, 0.18, 0.14, 12, 'x');
  const axleGeo = cyl(0.06, 0.06, 0.40, 8, 'x');
  const legGeo = box(0.36, 6.90, 0.36);
  const gussetGeo = box(0.86, 0.18, 0.28);
  const spliceGeo = box(0.42, 0.40, 0.42);
  const endTieGeo = box(0.28, 0.28, zSpan + 0.36);

  for (const lx of [S.westLegX, S.eastLegX]) {
    const inDir = lx < legMidX ? 1 : -1;
    for (const rz of [S.northRailZ, S.southRailZ]) {
      addPart(group, bogieGeo, gunmetalMat, lx, S.railY + 0.44, rz);
      for (const wx of [-0.38, 0.38]) {
        addPart(group, wheelGeo, railSteelMat, lx + wx, S.railY + 0.26, rz);
        addPart(group, axleGeo, gunmetalMat, lx + wx, S.railY + 0.26, rz);
      }
      addPart(group, legGeo, ochreMat, lx, S.railY + 4.03, rz);
      addPart(group, spliceGeo, gunmetalMat, lx, S.railY + 3.85, rz);
      addPart(group, gussetGeo, gunmetalMat, lx + inDir * 0.36, S.railY + 1.02, rz, 0, 0, inDir * 0.78);
      addPart(group, gussetGeo, gunmetalMat, lx + inDir * 0.42, S.bridgeY - 0.72, rz, 0, 0, -inDir * 0.78);
      if (rectShadowMat) group.add(createContactShadowMesh(1.35, 0.56, S.railY - 0.01, lx, rz, rectShadowMat));
    }
    addPart(group, endTieGeo, gunmetalMat, lx, S.railY + 1.42, zMid);
    addPart(group, endTieGeo, ochreMat, lx, S.bridgeY - 0.48, zMid);
  }
  const stileGeo = box(0.04, 6.2, 0.04);
  const rungGeo = box(0.03, 0.03, 0.36);
  for (const dz of [-0.17, 0.17]) addPart(group, stileGeo, gunmetalMat, S.westLegX - 0.25, S.railY + 3.85, S.southRailZ + dz);
  for (let r = 0; r < 14; r += 1) addPart(group, rungGeo, railSteelMat, S.westLegX - 0.25, S.railY + 1.05 + r * 0.44, S.southRailZ);

  // 3. Upper Traveling Machinery Bridge Girder + "HELIOS 40T" Stencil Plate!
  const bridgeLen = legSpan + 1.80;
  const girderGeo = box(bridgeLen, 0.86, 0.42);
  const flangeGeo = box(bridgeLen + 0.08, 0.08, 0.50);
  for (const gz of [S.northRailZ + 0.16, S.southRailZ - 0.16]) {
    addPart(group, girderGeo, ochreMat, legMidX, S.bridgeY, gz);
    addPart(group, flangeGeo, gunmetalMat, legMidX, S.bridgeY + 0.46, gz);
    addPart(group, flangeGeo, gunmetalMat, legMidX, S.bridgeY - 0.46, gz);
  }
  const diagGeo = box(0.24, 0.58, zSpan - 0.54);
  for (const dx of [-1.8, 0, 1.8]) addPart(group, diagGeo, gunmetalMat, legMidX + dx, S.bridgeY, zMid);
  addPart(group, box(bridgeLen - 0.2, 0.06, 0.62), gunmetalMat, legMidX, S.bridgeY + 0.52, S.southRailZ - 0.48);
  addPart(group, box(bridgeLen - 0.2, 0.05, 0.05), ochreMat, legMidX, S.bridgeY + 1.48, S.southRailZ - 0.10);
  const railPostGeo = box(0.05, 0.98, 0.05);
  for (let pi = 0; pi < 5; pi += 1) {
    addPart(group, railPostGeo, ochreMat, legMidX - bridgeLen * 0.46 + (pi / 4) * bridgeLen * 0.92, S.bridgeY + 1.00, S.southRailZ - 0.10);
  }
  const stencilMesh = _m(_pl(2.10, 0.52), stencilMat);
  stencilMesh.name = 'crane_helios_40t_stencil';
  _ps(stencilMesh, legMidX, S.bridgeY, S.southRailZ + 0.065);
  _sr(stencilMesh);
  group.add(stencilMesh);

  // 4. Exposed Hoist Machinery Trolley, Grooved Wire-Rope Drum, Multi-Fall Ropes & Multi-Ton Forged Hook Block!
  const trolleyGrp = _g();
  trolleyGrp.name = 'crane_hoist_trolley';
  _ps(trolleyGrp, S.trolleyX, S.bridgeY + 0.50, S.trolleyZ);
  addPart(trolleyGrp, box(1.56, 0.22, 1.84), gunmetalMat, 0, 0.11, 0);
  const drumPts = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    drumPts.push(_v2(0.32 + Math.sin(t * _PI * 12) * 0.014, -0.44 + t * 0.88));
  }
  const drumGeo = _lth(drumPts, 14);
  drumGeo.rotateZ(_PI / 2);
  addPart(trolleyGrp, drumGeo, wireRopeMat, 0.08, 0.56, 0);
  const drumFlangeGeo = cyl(0.40, 0.40, 0.06, 12, 'z');
  addPart(trolleyGrp, drumFlangeGeo, ochreMat, -0.37, 0.56, 0);
  addPart(trolleyGrp, drumFlangeGeo, ochreMat, 0.53, 0.56, 0);
  addPart(trolleyGrp, cyl(0.24, 0.24, 0.58, 12, 'z'), gunmetalMat, -0.58, 0.52, -0.46);
  addPart(trolleyGrp, box(0.44, 0.54, 0.52), ochreMat, -0.48, 0.48, 0.42);
  group.add(trolleyGrp);

  const ropeTopY = S.bridgeY + 1.02;
  const ropeBotY = S.hookBlockPos.y + 0.32;
  const ropeGeo = cyl(0.016, 0.016, ropeTopY - ropeBotY, 6);
  for (const rx of [-0.14, 0.14]) {
    for (const rz of [-0.09, 0.09]) {
      addPart(group, ropeGeo, wireRopeMat, S.trolleyX + rx, (ropeTopY + ropeBotY) * 0.5, S.trolleyZ + rz);
    }
  }

  const hookGrp = _g();
  hookGrp.name = 'crane_forged_hook_block';
  _ps(hookGrp, S.hookBlockPos.x, S.hookBlockPos.y, S.hookBlockPos.z);
  addPart(hookGrp, _bb(0.48, 0.52, 0.28, 0.034, 1), cheekMat, 0, 0.14, 0);
  addPart(hookGrp, box(0.52, 0.12, 0.32), gunmetalMat, 0, 0.40, 0);
  addPart(hookGrp, cyl(0.16, 0.16, 0.08, 12, 'x'), railSteelMat, 0, 0.18, 0);
  addPart(hookGrp, cyl(0.055, 0.055, 0.36, 10, 'x'), railSteelMat, 0, 0.18, 0);
  addPart(hookGrp, cyl(0.09, 0.075, 0.16, 10), gunmetalMat, 0, -0.16, 0);
  const hookCurve = _crv([
    _v3(0, -0.22, 0), _v3(0, -0.34, 0), _v3(-0.11, -0.44, 0),
    _v3(-0.04, -0.57, 0), _v3(0.11, -0.56, 0), _v3(0.17, -0.44, 0),
    _v3(0.12, -0.38, 0),
  ]);
  addPart(hookGrp, _tub(hookCurve, 14, 0.042, 6, false), wireRopeMat, 0, 0, 0);
  addPart(hookGrp, box(0.16, 0.024, 0.032), brassLatchMat, 0.055, -0.34, 0, 0, 0, -0.68);
  group.add(hookGrp);
  return group;
}

// =========================================================================
// R14 PILLAR 2B: ZONE A SUBSTATION GALVANIZED CHAIN-LINK SECURITY FENCE + 45° 3-STRAND BARBED-WIRE OUTRIGGERS
// =========================================================================
export const SUBSTATION_SECURITY_FENCE_RUNS = [
  { id: 'fence_zone_a_west', zone: 'zoneA', x1: -56.4, z1: -8.2, x2: -56.4, z2: 14.8, baseY: 4.0, height: 2.35, bays: 8, outriggerDir: [-1, 0], signFracs: [0.42, 0.62], signFacingDir: [1, 0] },
  { id: 'fence_zone_a_north', zone: 'zoneA', x1: -56.4, z1: -8.2, x2: -33.2, z2: -8.2, baseY: 4.0, height: 2.35, bays: 8, outriggerDir: [0, -1], signFracs: [0.28, 0.72], signFacingDir: [0, 1] },
  { id: 'fence_trestle_west_parapet', zone: 'trestle', x1: -50.60, z1: 17.10, x2: -50.60, z2: 25.10, baseY: 6.20, height: 1.50, bays: 3, outriggerDir: [-1, 0], signFracs: [], signFacingDir: [1, 0] },
];

export function createSubstationSecurityFence() {
  const group = _g();
  group.name = 'zone_a_substation_security_fence';
  const chainTex = createChainLinkTexture(1979);
  const galvMat = _mkM(0x8e9ba6, 0.48, 0.72);
  const wireMat = _mkM(0x768490, 0.46, 0.76);
  const collarMat = _mkM(0x5c6670, 0.72, 0.08);
  const chainLinkMat = _sm({
    color: 0xd0dce6, map: chainTex.map, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.52, metalness: 0.64,
  });
  _sr(chainLinkMat);
  const hvSignTex = createR14SignTex(256, 128, [212, 163, 30], (ctx, w, h) => {
    ctx.fillStyle = '#d4a31e';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#14191f';
    ctx.fillRect(6, 6, w - 12, 34);
    ctx.strokeStyle = '#14191f';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f2c130';
    ctx.font = '900 20px ui-monospace,monospace';
    ctx.fillText('DANGER', w * 0.5, 24);
    ctx.fillStyle = '#12161c';
    ctx.font = '900 24px ui-monospace,monospace';
    ctx.fillText('110kV', w * 0.5, 68);
    ctx.font = '800 18px ui-monospace,monospace';
    ctx.fillText('HIGH VOLTAGE', w * 0.5, 102);
  });
  const hvSignMat = _sm({ color: 0xffffff, map: hvSignTex, roughness: 0.62, metalness: 0.14 });
  _sr(hvSignMat);

  const collarGeo = _bx(0.24, 0.14, 0.24);
  const armLen = 0.46;
  const armTilt = _PI * 0.25;
  const armDx = Math.sin(armTilt) * armLen;
  const armDy = Math.cos(armTilt) * armLen;
  const armGeo = _bx(0.042, armLen, 0.042);
  const barbGeo = _bx(0.048, 0.022, 0.016);
  const plateGeo = _pl(0.56, 0.28);
  const plateBackGeo = _bx(0.58, 0.30, 0.014);

  for (const run of SUBSTATION_SECURITY_FENCE_RUNS) {
    const runGrp = _g();
    runGrp.name = run.id;
    const dx = run.x2 - run.x1;
    const dz = run.z2 - run.z1;
    const len = Math.hypot(dx, dz);
    const midX = (run.x1 + run.x2) * 0.5;
    const midZ = (run.z1 + run.z2) * 0.5;
    const runYaw = Math.atan2(dx / len, dz / len);
    const [ox, oz] = run.outriggerDir;
    const postGeo = _cy(0.036, 0.036, run.height, 6, true);

    for (let i = 0; i <= run.bays; i += 1) {
      const f = i / run.bays;
      const px = run.x1 + dx * f;
      const pz = run.z1 + dz * f;
      addPart(runGrp, collarGeo, collarMat, px, run.baseY + 0.07, pz);
      addPart(runGrp, postGeo, galvMat, px, run.baseY + run.height * 0.5, pz);
      addPart(runGrp, armGeo, galvMat, px + ox * armDx * 0.5, run.baseY + run.height + armDy * 0.5 - 0.02, pz + oz * armDx * 0.5, oz * armTilt, 0, -ox * armTilt);
    }

    addPart(runGrp, _bx(0.046, 0.046, len), galvMat, midX, run.baseY + run.height - 0.03, midZ, 0, runYaw, 0);
    addPart(runGrp, _bx(0.018, 0.018, len), wireMat, midX, run.baseY + 0.14, midZ, 0, runYaw, 0);

    const meshH = run.height - 0.16;
    const panelGeo = _pl(len, meshH);
    const uv = panelGeo.attributes.uv;
    for (let vi = 0; vi < uv.count; vi += 1) uv.setXY(vi, uv.getX(vi) * (len / 0.62), uv.getY(vi) * (meshH / 0.62));
    uv.needsUpdate = true;
    const panelMesh = _m(panelGeo, chainLinkMat);
    panelMesh.name = `${run.id}_chain_mesh`;
    _ps(panelMesh, midX, run.baseY + 0.14 + meshH * 0.5, midZ);
    panelMesh.rotation.y = runYaw + _PI * 0.5;
    _sr(panelMesh);
    runGrp.add(panelMesh);

    const strandGeo = _bx(0.014, 0.014, len);
    const barbCount = Math.max(3, Math.floor(len / 3.8));
    for (const sf of [0.34, 0.66, 0.96]) {
      const sy = run.baseY + run.height + armDy * sf - 0.02;
      const strand = addPart(runGrp, strandGeo, wireMat, midX + ox * armDx * sf, sy, midZ + oz * armDx * sf, 0, runYaw, 0);
      strand.name = `${run.id}_barbed_strand`;
      for (let bi = 1; bi < barbCount; bi += 1) {
        const bf = bi / barbCount;
        addPart(runGrp, barbGeo, wireMat, run.x1 + dx * bf + ox * armDx * sf, sy, run.z1 + dz * bf + oz * armDx * sf, 0.4, runYaw + 0.6, 0.4);
      }
    }

    const [fx, fz] = run.signFacingDir;
    const signYaw = Math.atan2(fx, fz);
    for (const sf of run.signFracs || []) {
      const px = run.x1 + dx * sf;
      const pz = run.z1 + dz * sf;
      const py = run.baseY + Math.min(run.height * 0.66, 1.52);
      addPart(runGrp, plateBackGeo, galvMat, px + fx * 0.032, py, pz + fz * 0.032, 0, signYaw, 0);
      const pm = _m(plateGeo, hvSignMat);
      pm.name = `${run.id}_hv_plate`;
      _ps(pm, px + fx * 0.044, py, pz + fz * 0.044);
      pm.rotation.y = signYaw;
      _sr(pm);
      runGrp.add(pm);
    }
    group.add(runGrp);
  }
  return group;
}

// R15 PILLAR 2B: OSHA 1910.23 HOT-DIP GALVANIZED STEEL FIXED CAGED ACCESS LADDERS
export const OSHA_CAGED_LADDER_PLACEMENTS = [
  { id: 'ladder_zone_b_north', zone: 'zoneB', wallPos: { x: 34.2, y: 0, z: -9 }, rotY: 0, baseY: 0, height: 6.2, railExtend: 0, standOff: 0.18, railSpacing: 0.42, rungPitch: 0.32, cageStartHeight: 2.2, hoopPitch: 1.15, verticalStraps: 5 },
  { id: 'ladder_dam_west_pier', zone: 'damCrest', wallPos: { x: -35.8, y: 10, z: -47.2 }, rotY: _PI / 2, baseY: 10, height: 4.5, railExtend: 0.9, standOff: 0.18, railSpacing: 0.42, rungPitch: 0.32, cageStartHeight: 2.2, hoopPitch: 1.15, verticalStraps: 5 },
];

export function createOshaCagedLadders() {
  const grp = _g();
  grp.name = 'osha_caged_access_ladders';
  const gM = _mkM(0x7b8894, 0.52, 0.7), bM = _mkM(0x3b4856, 0.52, 0.7);
  const rungG = _cy(0.013, 0.013, 0.42, 6, true, 'z');
  const plG = _bx(0.085, 0.13, 0.014), arG = _bx(0.024, 0.056, 0.18), boG = _bx(0.022, 0.022, 0.022);
  const bx = _bx, up = _UP;
  const hoopPts = (r, z) => [[-0.21, z], [-r * 0.95, z + r * 0.65], [-r * 0.58, z + r * 1.32], [0, z + r * 1.58], [r * 0.58, z + r * 1.32], [r * 0.95, z + r * 0.65], [0.21, z]];

  for (const s of OSHA_CAGED_LADDER_PLACEMENTS) {
    const lg = _g();
    lg.name = s.id; lg.position.set(s.wallPos.x, s.wallPos.y, s.wallPos.z); lg.rotation.y = s.rotY;
    const tH = s.height + (s.railExtend || 0); const hw = s.railSpacing * 0.5; const zR = s.standOff;
    const rG = bx(0.024, tH, 0.064);
    for (const sx of [-hw, hw]) addPart(lg, rG, gM, sx, tH * 0.5, zR);
    for (let ry = s.rungPitch; ry <= s.height - 0.05; ry += s.rungPitch) addPart(lg, rungG, gM, 0, ry, zR);
    const bN = Math.max(3, Math.round(s.height / 1.65));
    for (let i = 0; i < bN; i += 1) {
      const by = 0.45 + (i / (bN - 1)) * (s.height - 0.85);
      for (const sx of [-hw, hw]) {
        addPart(lg, plG, bM, sx, by, 0.007);
        addPart(lg, arG, gM, sx, by, zR * 0.5);
        addPart(lg, boG, bM, sx, by + 0.036, 0.018);
      }
    }
    const topY = tH - 0.08; const hYs = [];
    for (let hy = s.cageStartHeight; hy < topY - 0.35; hy += s.hoopPitch) hYs.push(hy);
    hYs.push(topY);
    const flP = hoopPts(0.43, zR); const stP = hoopPts(0.36, zR);
    hYs.forEach((hy, hi) => {
      const pts = hi ? stP : flP;
      const hg = _g();
      hg.name = `${s.id}_${hi ? 'cage' : 'flared'}_hoop`; hg.position.y = hy;
      for (let i = 0; i < pts.length - 1; i += 1) {
        const [x1, z1] = pts[i]; const [x2, z2] = pts[i + 1];
        addPart(hg, bx(Math.hypot(x2 - x1, z2 - z1) + 0.014, 0.05, 0.014), gM, (x1 + x2) * 0.5, 0, (z1 + z2) * 0.5, 0, -Math.atan2(z2 - z1, x2 - x1), 0);
      }
      lg.add(hg);
    });
    const y0 = hYs[0]; const y1 = hYs[1] ?? topY;
    for (let si = 1; si <= 5; si += 1) {
      const [fx, fz] = flP[si]; const [sx, sz] = stP[si];
      const pA = _v3(fx, y0, fz); const pB = _v3(sx, y1, sz);
      const d = _v3().subVectors(pB, pA);
      const fm = _m(bx(0.036, d.length() + 0.02, 0.012), gM);
      fm.name = `${s.id}_cage_strap`; fm.position.copy(pA).add(pB).multiplyScalar(0.5);
      fm.quaternion.setFromUnitVectors(up, d.normalize());
      lg.add(fm);
      if (topY > y1 + 0.05) addPart(lg, bx(0.036, topY - y1 + 0.04, 0.012), gM, sx, (y1 + topY) * 0.5, sz, 0, Math.atan2(sx, sz - zR), 0).name = `${s.id}_cage_strap_upper`;
    }
    grp.add(lg);
  }
  return grp;
}

// R16 PILLAR 2B: WEATHERPROOF YELLOW SOS EMERGENCY CALL-BOX STANCHIONS (Dam Crest & Courtyard)
export const SOS_CALLBOX_PLACEMENTS = [
  { id: 'sos_dam_crest', zone: 'damCrest', x: -5.55, y: 10.0, z: -48.0, rotY: -0.45, height: 1.95, footprintRadius: 0.24 },
  { id: 'sos_courtyard', zone: 'courtyard', x: -18.80, y: 4.0, z: -21.55, rotY: 0.0, height: 1.95, footprintRadius: 0.24 },
];

export function createEmergencyCallBoxStanchions(rectShadowMat = null) {
  const group = _g();
  group.name = 'sos_emergency_callbox_stanchions';
  _sr(group);
  const bx = _bx, cy = _cy;
  const yM = _mkM(0xd8a61c, 0.52, 0.14), dM = _mkM(0x222930, 0.52, 0.7), sM = _mkM(0x9aa6b2, 0.3, 0.86), rM = _mkM(0xd42c24, 0.42, 0.08), hM = _mkM(0x14181e, 0.85, 0.08);
  const beaconMat = _sm({ color: 0xe8a024, emissive: 0xd47c14, emissiveIntensity: 0.62, roughness: 0.22, metalness: 0.12 });
  beaconMat.userData.dynamicMat = true; _sr(beaconMat);

  const fpTex = createR14SignTex(256, 512, [34, 42, 50], (c, w, h) => {
    c.fillStyle = '#262e36'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6c7985'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#d8a61c'; c.fillRect(16, 18, w - 32, 92);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#14191f'; c.font = '900 54px monospace'; c.fillText('SOS', w * 0.5, 64);
    c.fillStyle = '#e6edf4'; c.font = '800 32px sans-serif'; c.fillText('应急电话', w * 0.5, 148);
    c.fillStyle = '#a8b6c4'; c.font = '700 16px monospace'; c.fillText('EMERGENCY PHONE', w * 0.5, 182);
    c.fillStyle = '#12171d';
    for (let r = 0; r < 4; r += 1) for (let k = 0; k < 7; k += 1) { c.beginPath(); c.arc(52 + k * 25, 220 + r * 18, 4.5, 0, 6.28); c.fill(); }
    c.fillStyle = '#d42c24'; c.fillRect(28, 314, w - 56, 36);
    c.fillStyle = '#f2f6fa'; c.font = '800 18px sans-serif'; c.fillText('按下呼叫 · PUSH CALL', w * 0.5, 333);
    c.fillStyle = '#8b99a8'; c.font = '700 14px monospace'; c.fillText('HELIOS-07 // SEC LINE', w * 0.5, 476);
  });
  const fpM = _sm({ color: 0xffffff, map: fpTex, roughness: 0.44, metalness: 0.56 });
  _sr(fpM);

  const cPts = [];
  for (let i = 0; i <= 18; i += 1) {
    const t = i / 18, e = Math.sin(t * _PI), a = t * _PI * 10;
    cPts.push(_v3(-0.068 + t * 0.048 + Math.cos(a) * 0.009 * e, 1.07 - e * 0.22 - t * 0.06, 0.144 + e * 0.032 + Math.sin(a) * 0.009 * e));
  }
  const cordG = _tub(_crv(cPts), 18, 0.0055, 5, false);
  const baseG = bx(0.42, 0.036, 0.42), boltG = cy(0.015, 0.015, 0.048, 6), colG = _bb(0.28, 1.87, 0.24, 0.016, 1);
  const capG = _bb(0.32, 0.065, 0.28, 0.014, 1), bandG = bx(0.288, 0.075, 0.248), fpBgG = _bb(0.23, 0.62, 0.022, 0.005, 1);
  const fpG = _pl(0.21, 0.56), btnRG = cy(0.028, 0.03, 0.016, 10), btnG = cy(0.022, 0.024, 0.024, 10);
  const crG = bx(0.056, 0.18, 0.036), hsG = cy(0.016, 0.016, 0.16, 8), cupG = cy(0.025, 0.023, 0.032, 8);
  const bColG = cy(0.072, 0.08, 0.055, 10), dmG = cy(0.054, 0.064, 0.125, 10), dmTopG = _sp(0.054, 10, 6, 0, _PI * 2, 0, _PI * 0.5), grdG = _tor(0.07, 0.007, 5, 10);

  const entries = [];
  for (const s of SOS_CALLBOX_PLACEMENTS) {
    const st = _g(); st.name = s.id; st.position.set(s.x, s.y, s.z); st.rotation.y = s.rotY;
    const h = s.height || 1.95, pi2 = _PI / 2;
    for (const [g, mt, x, y, z, rx] of [
      [baseG, dM, 0, 0.018, 0], [colG, yM, 0, 0.036 + (h - 0.08) * 0.5, 0], [capG, dM, 0, h - 0.015, 0],
      [bandG, dM, 0, 0.48, 0], [fpBgG, dM, 0, 1.34, 0.118], [btnRG, sM, 0.048, 1.21, 0.136, pi2],
      [btnG, rM, 0.048, 1.21, 0.146, pi2], [crG, dM, -0.064, 1.18, 0.134], [hsG, hM, -0.064, 1.18, 0.162],
      [cupG, hM, -0.064, 1.255, 0.156, pi2], [cupG, hM, -0.064, 1.105, 0.156, pi2], [bColG, dM, 0, h + 0.035, 0],
      [dmTopG, beaconMat, 0, h + 0.182, 0], [grdG, dM, 0, h + 0.135, 0, pi2],
    ]) addPart(st, g, mt, x, y, z, rx || 0);
    for (const x of [-0.155, 0.155]) for (const z of [-0.155, 0.155]) addPart(st, boltG, sM, x, 0.032, z);
    const fp = addPart(st, fpG, fpM, 0, 1.34, 0.132); fp.name = `${s.id}_faceplate`; _sr(fp);
    const cd = _m(cordG, sM); cd.name = `${s.id}_armored_cord`; st.add(cd);
    const dome = addPart(st, dmG, beaconMat, 0, h + 0.12, 0); dome.name = `${s.id}_amber_beacon`;
    group.add(st);
    if (rectShadowMat) group.add(createContactShadowMesh(0.74, 0.74, s.y, s.x, s.z, rectShadowMat));
    entries.push({ id: s.id, zone: s.zone, pos: { x: s.x, y: s.y, z: s.z }, beaconMesh: dome });
  }
  return { group, beaconMat, entries };
}

// R17 PILLAR 1: CONCRETE DAM PARAPET DRAINAGE WEAP-HOLE SCUPPERS & VERTICAL IRON-OXIDE RUST STREAKS
export const CONCRETE_WEEP_SCUPPER_PLACEMENTS = [
  { id: 'weep_dam_w1', zone: 'damCrest', wallPos: { x: -35.80, y: 11.65, z: -43.20 }, rotY: _PI / 2, dropH: 1.55 },
  { id: 'weep_dam_w2', zone: 'damCrest', wallPos: { x: -35.80, y: 11.65, z: -49.60 }, rotY: _PI / 2, dropH: 1.55 },
  { id: 'weep_dam_n1', zone: 'damCrest', wallPos: { x: -12.40, y: 11.12, z: -51.20 }, rotY: 0, dropH: 1.06 },
  { id: 'weep_dam_n2', zone: 'damCrest', wallPos: { x: 10.60, y: 11.12, z: -51.20 }, rotY: 0, dropH: 1.06 },
  { id: 'weep_court_w', zone: 'courtyard', wallPos: { x: -14.20, y: 8.65, z: -22.60 }, rotY: 0, dropH: 3.40 },
  { id: 'weep_court_e', zone: 'courtyard', wallPos: { x: 14.20, y: 8.65, z: -22.60 }, rotY: 0, dropH: 3.40 },
  { id: 'weep_spill_w', zone: 'corridor', wallPos: { x: -6.50, y: 3.25, z: 12.00 }, rotY: 0, dropH: 2.80 },
  { id: 'weep_spill_e', zone: 'corridor', wallPos: { x: 6.50, y: 3.25, z: 12.00 }, rotY: 0, dropH: 2.80 },
];

export function createConcreteWeepScuppers() {
  const grp = _g();
  grp.name = 'concrete_weep_hole_scuppers';
  _sr(grp);
  const pipeM = _mkM(0x5c6874, 0.52, 0.70);
  const ringM = _mkM(0x262e36, 0.40, 0.80);
  const boreM = _mkM(0x0a0d12, 0.90, 0.08);
  const streakM = _sm({
    map: createWeepStreakTexture(2017).map, transparent: true, opacity: 0.62,
    roughness: 0.94, metalness: 0.02, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  _sr(streakM);
  const stubG = new THREE.CylinderGeometry(0.042, 0.045, 0.13, 5, 1, true); stubG.rotateX(_PI / 2);
  const colG = new THREE.CylinderGeometry(0.068, 0.072, 0.024, 6, 1, true); colG.rotateX(_PI / 2);
  const boreG = _ci(0.036, 6);
  for (const s of CONCRETE_WEEP_SCUPPER_PLACEMENTS) {
    const sg = _g();
    sg.name = s.id; sg.position.set(s.wallPos.x, s.wallPos.y, s.wallPos.z); sg.rotation.y = s.rotY;
    const stub = addPart(sg, stubG, pipeM, 0, 0, 0.062); stub.name = `${s.id}_pipe_stub`;
    addPart(sg, colG, ringM, 0, 0, 0.012);
    addPart(sg, boreG, boreM, 0, 0, 0.124);
    const decal = addPart(sg, _pl(0.46, s.dropH), streakM, 0, -s.dropH * 0.5 + 0.05, 0.018);
    decal.name = `${s.id}_rust_streak`; _sr(decal);
    grp.add(sg);
  }
  return grp;
}

// R17 PILLAR 2A: GALVANIZED STEEL HYDROELECTRIC DAM FLOODLIGHT LATTICE MAST TOWERS
export const FLOODLIGHT_MAST_PLACEMENTS = [
  { id: 'flood_mast_dam_east', zone: 'damCrest', x: 15.6, y: 10.0, z: -50.45, rotY: -0.35, height: 8.5, pedestalRadius: 0.45 },
  { id: 'flood_mast_west_overlook', zone: 'courtyard', x: -30.9, y: 4.0, z: -13.8, rotY: 0.55, height: 8.5, pedestalRadius: 0.45 },
];

export function createDamFloodlightMasts(rectShadowMat = null) {
  const grp = _g();
  grp.name = 'hydroelectric_floodlight_masts';
  const bx = _bx, addBar = _addBar;
  const galvM = _mkM(0x7c8a96, 0.52, 0.70), darkM = _mkM(0x232d38, 0.40, 0.80), concM = _mkM(0x525f6d, 0.88, 0.08), stM = _mkM(0x9ca8b4, 0.30, 0.86);
  const lensM = _sm({ color: 0xe6f3ff, emissive: 0xcbe8ff, emissiveIntensity: 0.72, roughness: 0.24, metalness: 0.14 });
  _sr(lensM);
  const pedG = bx(0.88, 0.42, 0.88), plateG = bx(0.68, 0.04, 0.68), boltG = _cy(0.018, 0.018, 0.055, 4, true);
  const rungG = _cy(0.013, 0.013, 0.34, 4, true, 'z');
  const finRodG = _cy(0.012, 0.018, 1.15, 5, true), finTipG = new THREE.ConeGeometry(0.018, 0.24, 5, 1, true);

  for (const s of FLOODLIGHT_MAST_PLACEMENTS) {
    const tg = _g(); tg.name = s.id; tg.position.set(s.x, s.y, s.z); tg.rotation.y = s.rotY;
    const h = s.height || 8.5, y0 = 0.44, yTop = y0 + h, wB = 0.26, wT = 0.12;
    addPart(tg, pedG, concM, 0, 0.21, 0); addPart(tg, plateG, darkM, 0, 0.44, 0);
    for (const bxX of [-0.25, 0.25]) for (const bzZ of [-0.25, 0.25]) addPart(tg, boltG, stM, bxX, 0.47, bzZ);
    const crn = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const pt = (sx, sz, f) => _v3(sx * (wB + (wT - wB) * f), y0 + h * f, sz * (wB + (wT - wB) * f));
    for (const [sx, sz] of crn) addBar(tg, pt(sx, sz, 0), pt(sx, sz, 1), 0.056, galvM);
    for (let ti = 0; ti <= 3; ti += 1) {
      const f = ti / 3;
      for (let ci = 0; ci < 4; ci += 1) {
        const [a0, b0] = crn[ci], [a1, b1] = crn[(ci + 1) % 4];
        addBar(tg, pt(a0, b0, f), pt(a1, b1, f), 0.036, galvM);
        if (ti < 3 && ci % 2 === 0) addBar(tg, pt(a0, b0, f), pt(a1, b1, (ti + 1) / 3), 0.026, darkM);
      }
    }
    for (let ri = 0; ri < 10; ri += 1) {
      const f = 0.08 + (ri / 10) * 0.84, rZ = -(wB + (wT - wB) * f) - 0.04;
      addPart(tg, rungG, galvM, 0, y0 + h * f, rZ);
    }
    // Top cross-arm service platform, knee braces, safety rail & 3 hooded metal-halide stadium floodlights!
    addPart(tg, bx(2.38, 0.07, 0.56), galvM, 0, yTop, 0.08);
    addPart(tg, bx(2.38, 0.045, 0.045), galvM, 0, yTop + 0.92, -0.18);
    for (const px of [-1.14, 0, 1.14]) addPart(tg, bx(0.04, 0.92, 0.04), galvM, px, yTop + 0.46, -0.18);
    for (const sx of [-1, 1]) addBar(tg, _v3(sx * 0.16, yTop - 0.85, 0.06), _v3(sx * 1.05, yTop - 0.03, 0.08), 0.042, galvM);
    [-0.82, 0, 0.82].forEach((lx, li) => {
      const lg = _g(); lg.name = `${s.id}_luminaire_${li}`; lg.position.set(lx, yTop + 0.06, 0.24);
      addPart(lg, bx(0.46, 0.04, 0.06), darkM, 0, 0.02, 0);
      for (const yx of [-0.22, 0.22]) addPart(lg, bx(0.04, 0.24, 0.06), darkM, yx, 0.14, 0);
      const head = _g(); head.position.set(0, 0.22, 0.02); head.rotation.x = 0.34;
      addPart(head, bx(0.42, 0.30, 0.20), darkM, 0, 0, 0);
      addPart(head, bx(0.32, 0.18, 0.16), galvM, 0, 0.02, -0.16);
      addPart(head, bx(0.45, 0.035, 0.18), galvM, 0, 0.165, 0.12);
      const lens = addPart(head, _pl(0.36, 0.24), lensM, 0, 0, 0.105); lens.name = `${s.id}_lens_${li}`;
      lg.add(head); tg.add(lg);
    });
    const rod = addPart(tg, finRodG, stM, 0, yTop + 0.58, -0.16); rod.name = `${s.id}_lightning_finial`;
    addPart(tg, finTipG, stM, 0, yTop + 1.26, -0.16);
    grp.add(tg);
    if (rectShadowMat) grp.add(createContactShadowMesh(1.32, 1.32, s.y, s.x, s.z, rectShadowMat));
  }
  return grp;
}

// R17/R18 Priority #0: OSHA JUSTRITE SAFETY-YELLOW FLAMMABLE-LIQUID STEEL STORAGE CABINETS
// Zone B cabinet relocated to unobstructed left bay beside ANSI safety shower (100% visible in ?cam=pumpClose!)
export const FLAMMABLE_CABINET_PLACEMENTS = [
  { id: 'flam_cab_pump', alias: 'cab_zone_b', zone: 'zoneB', x: 35.45, y: 0.0, z: 5.35, rotY: 0, width: 1.04, height: 1.60, depth: 0.44, stencilText: FLAMMABLE_CABINET_STENCIL_TEXT, columnPos: { x: 35.45, baseY: 0.0, topY: 6.80, z: 4.97 } },
  { id: 'flam_cab_tunnel', zone: 'tunnel', x: -4.75, y: 0.0, z: 52.56, rotY: _PI, width: 1.04, height: 1.60, depth: 0.44, stencilText: FLAMMABLE_CABINET_STENCIL_TEXT },
];

export function createFlammableSafetyCabinets(rectShadowMat = null) {
  const grp = _g();
  grp.name = 'osha_flammable_safety_cabinets';
  _sr(grp);
  const bx = _bx;
  const yM = _mkM(0xd8a61c, 0.52, 0.14), dM = _mkM(0x222930, 0.40, 0.80), colM = _mkM(0x3b4a5b, 0.52, 0.70), stM = _mkM(0xa4b0bc, 0.30, 0.86), brM = _mkM(0xc99c4a, 0.30, 0.86);
  const cabTex = createFlammableCabinetTexture(2029);
  const frontM = _sm({ color: 0xffffff, map: cabTex.map, roughness: 0.56, metalness: 0.22 });
  _sr(frontM);
  const bodyG = _bb(1.04, 1.54, 0.44, 0.016, 1), topG = bx(1.06, 0.028, 0.46), kickG = bx(1.00, 0.06, 0.40);
  const doorG = bx(0.49, 1.44, 0.016), seamG = bx(0.018, 1.44, 0.022), faceG = _pl(0.98, 1.44);
  const latchBgG = bx(0.072, 0.13, 0.022), latchLeverG = bx(0.026, 0.095, 0.026);
  const bungG = _cy(0.036, 0.038, 0.034, 8); bungG.rotateZ(_PI / 2);

  for (const s of FLAMMABLE_CABINET_PLACEMENTS) {
    if (s.columnPos) {
      const cp = s.columnPos, cH = cp.topY - cp.baseY;
      addPart(grp, bx(0.24, cH, 0.05), colM, cp.x, cp.baseY + cH * 0.5, cp.z);
      for (const fz of [-0.11, 0.11]) addPart(grp, bx(0.28, cH, 0.04), colM, cp.x, cp.baseY + cH * 0.5, cp.z + fz);
      addPart(grp, bx(0.42, 0.04, 0.38), dM, cp.x, cp.baseY + 0.02, cp.z);
    }
    const cg = _g(); cg.name = s.id; cg.position.set(s.x, s.y, s.z); cg.rotation.y = s.rotY;
    addPart(cg, kickG, dM, 0, 0.03, 0); addPart(cg, bodyG, yM, 0, 0.83, 0); addPart(cg, topG, yM, 0, 1.586, 0);
    addPart(cg, doorG, yM, -0.255, 0.84, 0.22); addPart(cg, doorG, yM, 0.255, 0.84, 0.22); addPart(cg, seamG, dM, 0, 0.84, 0.224);
    const face = addPart(cg, faceG, frontM, 0, 0.84, 0.236); face.name = `${s.id}_doors_stencil`; _sr(face);
    addPart(cg, latchBgG, dM, 0.055, 0.84, 0.238);
    const latch = addPart(cg, latchLeverG, stM, 0.055, 0.84, 0.246); latch.name = `${s.id}_paddle_latch`;
    // Twin 2" flame-arrester brass bung vent caps (upper-left & lower-right sides per NFPA-30!)
    const v1 = addPart(cg, bungG, brM, -0.532, 1.32, 0.02); v1.name = `${s.id}_bung_vent_l`;
    const v2 = addPart(cg, bungG, brM, 0.532, 0.34, 0.02); v2.name = `${s.id}_bung_vent_r`;
    grp.add(cg);
    if (rectShadowMat) grp.add(createContactShadowMesh(1.32, 0.72, s.y, s.x, s.z, rectShadowMat));
  }
  return grp;
}

// =========================================================================
// R18 PILLAR 1 & 2A: ZONE A SUBSTATION RECESSED CONCRETE CABLE TRENCHES &
// WET CHECKERED-STEEL DIAMOND-PLATE INSPECTION COVERS (?cam=breakerClose, ?cam=transformer, ?cam=catwalkClose)
// =========================================================================
export const SUBSTATION_TRENCH_RUNS = [
  { id: 'trench_substation_main', zone: 'zoneA', x1: -55.0, z1: 5.60, x2: -45.2, z2: 5.60, y: 4.00, coverWidth: 0.78, curbWidth: 0.11, proudHeight: 0.015, plateCount: 9 },
  { id: 'trench_substation_feeder', zone: 'zoneA', x1: -41.5, z1: 8.25, x2: -32.6, z2: 8.25, y: 4.00, coverWidth: 0.78, curbWidth: 0.11, proudHeight: 0.015, plateCount: 8 },
];

export function createSubstationCableTrenches(diamondPlateTex = null) {
  const grp = _g();
  grp.name = 'substation_cable_trenches';
  _sr(grp);
  const dp = diamondPlateTex || createDiamondPlateTextures();
  const coverMat = _sm({
    color: 0x909eaa,
    map: dp.map,
    roughnessMap: dp.roughnessMap,
    bumpMap: dp.bumpMap,
    bumpScale: WET_DIAMOND_PLATE_MATERIAL_SPEC.bumpScale,
    roughness: WET_DIAMOND_PLATE_MATERIAL_SPEC.roughness,
    metalness: WET_DIAMOND_PLATE_MATERIAL_SPEC.metalness,
  });
  _sr(coverMat);
  const curbMat = _mkM(0x525f6d, 0.85, 0.08);
  const seamMat = _sm({ color: 0x121820, roughness: 0.40, metalness: 0.80, polygonOffset: true, polygonOffsetFactor: -2 });
  const slotGeo = _pl(0.068, 0.022);
  slotGeo.rotateX(-_PI / 2);

  for (const r of SUBSTATION_TRENCH_RUNS) {
    const rg = _g();
    rg.name = r.id;
    const dx = r.x2 - r.x1, dz = r.z2 - r.z1, len = Math.hypot(dx, dz);
    const midX = (r.x1 + r.x2) * 0.5, midZ = (r.z1 + r.z2) * 0.5;
    _ps(rg, midX, r.y, midZ);
    rg.rotation.y = -Math.atan2(dz, dx);

    const cw = r.coverWidth || 0.78, cbw = r.curbWidth || 0.11, ph = r.proudHeight || 0.015;
    // Recessed dark expansion-seam bed & flanking weathered concrete curb lips (<= 1.5cm proud!)
    addPart(rg, _bx(len, ph * 0.65, cw + 0.02), seamMat, 0, ph * 0.325, 0);
    for (const sz of [-1, 1]) {
      const curb = addPart(rg, _bx(len + 0.06, ph * 0.92, cbw), curbMat, 0, ph * 0.46, sz * (cw * 0.5 + cbw * 0.5 + 0.01));
      curb.name = `${r.id}_curb_${sz < 0 ? 'n' : 's'}`;
    }

    // Sequential ~1.1m galvanized checkered diamond-plate steel covers + twin recessed T-bar lifting slots!
    const n = r.plateCount || Math.max(2, Math.round(len / 1.1));
    const pitch = len / n;
    const plateLen = pitch - 0.024;
    const plateGeo = _bx(plateLen, ph, cw);
    const uv = plateGeo.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * (plateLen / 0.56), uv.getY(i) * (cw / 0.56));
    uv.needsUpdate = true;

    for (let pi = 0; pi < n; pi += 1) {
      const px = -len * 0.5 + (pi + 0.5) * pitch;
      const plate = addPart(rg, plateGeo, coverMat, px, ph * 0.5, 0);
      plate.name = `${r.id}_cover_${pi}`;
      for (const sx of [-plateLen * 0.38, plateLen * 0.38]) {
        const slot = addPart(rg, slotGeo, seamMat, px + sx, ph + 0.0008, 0);
        slot.name = `${r.id}_slot_${pi}`;
      }
    }
    grp.add(rg);
  }
  return grp;
}

// =========================================================================
// R18 PILLAR 2B: HYDROELECTRIC SPILLWAY HYDRAULIC POWER UNIT (HPU) SKID (?cam=damHoist)
// =========================================================================
export const SPILLWAY_HPU_SPEC = {
  id: 'spillway_hpu_west',
  zone: 'damCrest',
  x: -21.45,
  y: 10.0,
  z: -49.85,
  rotY: 0,
  width: 1.18,
  height: 1.34,
  depth: 0.70,
  tankDims: { w: 1.12, h: 0.72, d: 0.64 },
  pressureRangeBar: [0, 250],
  wallBulkheadZ: -51.18,
};

export function createSpillwayHpuUnit(rectShadowMat = null) {
  const s = SPILLWAY_HPU_SPEC;
  const grp = _g();
  grp.name = s.id;
  _ps(grp, s.x, s.y, s.z);
  grp.rotation.y = s.rotY;
  _sr(grp);

  const bx = _bx, cy = _cy;
  const skidM = _mkM(0x222c38, 0.40, 0.80), tankM = _mkM(0x345246, 0.52, 0.70), motorM = _mkM(0x3a4d5c, 0.52, 0.70);
  const alumM = _mkM(0xa8b4c0, 0.30, 0.86), braidM = _mkM(0x7c8a96, 0.40, 0.80), brassM = _mkM(0xc99c4a, 0.30, 0.86);
  const filtW = _mkM(0xdce2e8, 0.42, 0.08), filtO = _mkM(0xe0641e, 0.42, 0.08), oilM = _mkM(0xc88b22, 0.16, 0.12);
  const gaugeTex = createR14SignTex(128, 128, [226, 232, 236], (c, w, h) => {
    c.fillStyle = '#e6ecf0'; c.beginPath(); c.arc(64, 64, 60, 0, 6.28); c.fill();
    c.strokeStyle = '#182028'; c.lineWidth = 4; c.stroke();
    c.strokeStyle = '#c83428'; c.lineWidth = 8; c.beginPath(); c.arc(64, 64, 48, -0.35, 0.65); c.stroke();
    for (let i = 0; i <= 10; i += 1) {
      const a = 2.35 + (i / 10) * 4.7;
      c.strokeStyle = i >= 8 ? '#c83428' : '#182028'; c.lineWidth = i % 2 ? 2 : 3.5;
      c.beginPath(); c.moveTo(64 + Math.cos(a) * 38, 64 + Math.sin(a) * 38); c.lineTo(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52); c.stroke();
    }
    c.fillStyle = '#182028'; c.textAlign = 'center'; c.font = '800 13px monospace'; c.fillText('0-250 BAR', 64, 96);
    c.strokeStyle = '#14181e'; c.lineWidth = 4; c.beginPath(); c.moveTo(64, 64); c.lineTo(94, 40); c.stroke();
    c.fillStyle = '#182028'; c.beginPath(); c.arc(64, 64, 6, 0, 6.28); c.fill();
  });
  const gaugeM = _sm({ color: 0xffffff, map: gaugeTex, roughness: 0.32, metalness: 0.12 });
  _sr(gaugeM);

  // 1. Welded dark-steel drip-containment skid base & anchor bolts
  const skid = _g(); skid.name = 'hpu_skid_base';
  addPart(skid, bx(1.18, 0.04, 0.70), skidM, 0, 0.02, 0);
  for (const sz of [-0.33, 0.33]) addPart(skid, bx(1.18, 0.09, 0.04), skidM, 0, 0.045, sz);
  for (const sx of [-0.57, 0.57]) addPart(skid, bx(0.04, 0.09, 0.62), skidM, sx, 0.045, 0);
  for (const sx of [-0.52, 0.52]) for (const sz of [-0.28, 0.28]) addPart(skid, bx(0.026, 0.036, 0.026), alumM, sx, 0.055, sz);
  grp.add(skid);

  // 2. Industrial slate-green hydraulic reservoir tank (1.12 x 0.72 x 0.64m) + cleanout lid & breather cap
  const tank = addPart(grp, _bb(1.12, 0.72, 0.64, 0.02, 1), tankM, 0, 0.45, 0);
  tank.name = 'hpu_reservoir_tank';
  addPart(grp, bx(0.32, 0.022, 0.26), skidM, -0.34, 0.818, 0.12);
  addPart(grp, cy(0.044, 0.046, 0.075, 6, true), alumM, -0.44, 0.85, -0.18);
  addPart(grp, cy(0.052, 0.052, 0.024, 6), skidM, -0.44, 0.895, -0.18);

  // 3. Recessed glass vertical oil-level sight gauge on front (+Z) tank face!
  const sight = _g(); sight.name = 'hpu_oil_sight_gauge'; sight.position.set(-0.34, 0.46, 0.328);
  addPart(sight, bx(0.078, 0.40, 0.026), skidM, 0, 0, 0);
  addPart(sight, cy(0.015, 0.015, 0.33, 6, true), alumM, 0, 0, 0.014);
  addPart(sight, cy(0.011, 0.011, 0.23, 6, true), oilM, 0, -0.042, 0.022);
  for (const sy of [-0.16, 0.16]) addPart(sight, bx(0.034, 0.034, 0.036), brassM, 0, sy, 0.012);
  grp.add(sight);

  // 4. Top-mounted TEFC finned electric drive motor + cast-iron gear-pump coupling!
  const motor = _g(); motor.name = 'hpu_tefc_motor'; motor.position.set(-0.20, 0.99, -0.02);
  addPart(motor, cy(0.145, 0.145, 0.38, 8), motorM, 0, 0, 0, 0, 0, _PI / 2);
  for (let fi = -2; fi <= 2; fi += 1) addPart(motor, cy(0.164, 0.164, 0.018, 8), skidM, fi * 0.064, 0, 0, 0, 0, _PI / 2);
  addPart(motor, cy(0.142, 0.132, 0.08, 8), skidM, -0.22, 0, 0, 0, 0, _PI / 2);
  addPart(motor, bx(0.14, 0.11, 0.13), skidM, 0.02, 0.16, 0.04);
  for (const fx of [-0.12, 0.12]) addPart(motor, bx(0.055, 0.075, 0.24), skidM, fx, -0.145, 0);
  grp.add(motor);

  const pump = _g(); pump.name = 'hpu_gear_pump'; pump.position.set(0.09, 0.96, -0.02);
  addPart(pump, cy(0.095, 0.115, 0.16, 8, true), skidM, 0, 0.02, 0, 0, 0, _PI / 2);
  addPart(pump, bx(0.14, 0.16, 0.15), motorM, 0.11, -0.01, 0);
  addPart(pump, cy(0.028, 0.028, 0.14, 6, true), skidM, 0.11, -0.11, 0);
  grp.add(pump);

  // 5. Crisp white/orange spin-on hydraulic return filter canister!
  const filt = _g(); filt.name = 'hpu_return_filter'; filt.position.set(0.41, 0.99, -0.11);
  addPart(filt, cy(0.068, 0.072, 0.065, 8, true), alumM, 0, -0.14, 0);
  addPart(filt, cy(0.062, 0.062, 0.22, 8), filtW, 0, 0.0, 0);
  addPart(filt, cy(0.0645, 0.0645, 0.062, 8, true), filtO, 0, 0.045, 0);
  addPart(filt, cy(0.052, 0.062, 0.024, 8), filtO, 0, 0.122, 0);
  grp.add(filt);

  // 6. Machined aluminum hydraulic valve manifold block + 0-250 BAR analog pressure dial gauge!
  const man = _g(); man.name = 'hpu_valve_manifold'; man.position.set(0.24, 0.90, 0.16);
  addPart(man, bx(0.28, 0.15, 0.21), alumM, 0, 0, 0);
  for (const sx of [-0.075, 0.075]) {
    addPart(man, bx(0.075, 0.095, 0.11), skidM, sx, 0.12, -0.02);
    addPart(man, bx(0.028, 0.028, 0.04), brassM, sx, 0.0, 0.115);
  }
  grp.add(man);

  const gauge = _g(); gauge.name = 'hpu_pressure_gauge'; gauge.position.set(0.24, 1.15, 0.22);
  addPart(gauge, cy(0.014, 0.014, 0.14, 5, true), brassM, 0, -0.10, 0);
  addPart(gauge, cy(0.074, 0.074, 0.042, 10), alumM, 0, 0, 0, _PI / 2);
  const dialFace = addPart(gauge, _ci(0.065, 10), gaugeM, 0, 0, 0.023);
  dialFace.name = 'hpu_pressure_dial_face';
  grp.add(gauge);

  // 7. Twin curved braided steel high-pressure hydraulic hoses arching cleanly into concrete spillway hoist pier wall!
  const localWallZ = s.wallBulkheadZ - s.z; // -1.33m cleanly onto north parapet/pier wall face
  const bh = addPart(grp, bx(0.42, 0.26, 0.04), skidM, 0.24, 0.96, localWallZ + 0.02);
  bh.name = 'hpu_wall_bulkhead';
  [[-0.075, 'hpu_hose_supply'], [0.075, 'hpu_hose_return']].forEach(([ox, name], hi) => {
    const xPos = 0.24 + ox;
    const hCurve = _crv([
      _v3(xPos, 0.95, 0.06),
      _v3(xPos, 1.18 + hi * 0.04, -0.18),
      _v3(xPos, 1.24 + hi * 0.04, -0.78),
      _v3(xPos, 1.04, localWallZ + 0.18),
      _v3(xPos, 0.96, localWallZ + 0.03),
    ]);
    const hose = _m(_tub(hCurve, 8, 0.018, 5, false), braidM);
    hose.name = name;
    grp.add(hose);
    addPart(grp, bx(0.038, 0.038, 0.055), brassM, xPos, 0.96, localWallZ + 0.06);
    addPart(grp, bx(0.034, 0.034, 0.05), brassM, xPos, 0.95, 0.06);
  });

  if (rectShadowMat) {
    const sh = createContactShadowMesh(1.42, 0.92, 0, 0, 0, rectShadowMat);
    grp.add(sh);
  }
  return grp;
}

// R19 PILLAR 2A: 115kV SUBSTATION OVERHEAD GALVANIZED BUSBAR PORTAL GANTRY (+0 DC, <= 760 tris!)
export const SUBSTATION_BUSBAR_PORTAL_SPEC = {
  id: 'substation_115kv_busbar_portal', zone: 'zoneA',
  westCol: { x: -55.10, y: 4.0, z: -0.35 }, eastCol: { x: -45.60, y: 4.0, z: -0.35 },
  centerX: -50.35, z: -0.35, baseY: 4.0, crossBeamY: 9.20, colHalfFootprint: 0.32,
  phaseXs: [-52.95, -50.35, -47.75], busbarY: 10.14, busbarMinZ: -3.75, busbarMaxZ: 7.45,
};

export function createSubstationBusbarPortal() {
  const S = SUBSTATION_BUSBAR_PORTAL_SPEC, g = _g(); g.name = S.id;
  const bx = _bx, cy = (r1, r2, h, s = 5) => _cy(r1, r2, h, s, true);
  const galvM = _mkM(0x7c8a96, 0.52, 0.7), darkM = _mkM(0x283340, 0.4, 0.8), alumM = _mkM(0xb4c0cc, 0.3, 0.86), copM = _mkM(0xb86d3b, 0.3, 0.86), porcM = _mkM(0x6f5140, 0.18, 0.14);
  const colH = S.crossBeamY - S.baseY + 0.32, span = S.eastCol.x - S.westCol.x;
  const bpG = bx(0.6, 0.05, 0.6), btG = cy(0.018, 0.018, 0.06, 4), wG = bx(0.06, colH, 0.24), fG = bx(0.28, colH, 0.045), brG = bx(0.07, 1.38, 0.07);
  [['busbar_portal_col_w', S.westCol, 1], ['busbar_portal_col_e', S.eastCol, -1]].forEach(([nm, c, d]) => {
    const cg = _g(); cg.name = nm; cg.position.set(c.x, c.y, c.z);
    addPart(cg, bpG, darkM, 0, 0.025, 0); addPart(cg, wG, galvM, 0, colH * 0.5, 0);
    for (const x of [-0.21, 0.21]) for (const z of [-0.21, 0.21]) addPart(cg, btG, alumM, x, 0.06, z);
    for (const z of [-0.12, 0.12]) addPart(cg, fG, galvM, 0, colH * 0.5, z);
    addPart(cg, brG, darkM, d * 0.52, S.crossBeamY - S.baseY - 0.56, 0, 0, 0, -d * 0.78);
    g.add(cg);
  });
  const bg = _g(); bg.name = 'busbar_portal_cross_girder'; bg.position.set(S.centerX, S.crossBeamY, S.z);
  const chG = bx(span + 0.64, 0.08, 0.34), dgG = bx(0.055, 0.44, 0.26);
  addPart(bg, chG, galvM, 0, 0.18, 0); addPart(bg, chG, galvM, 0, -0.18, 0);
  for (let i = 0; i < 4; i += 1) addPart(bg, dgG, darkM, -span * 0.38 + (i / 3) * span * 0.76, 0, 0, 0, 0, i % 2 ? 0.62 : -0.62);
  g.add(bg);
  const cG = cy(0.052, 0.06, 0.76, 5), sG = cy(0.095, 0.118, 0.065, 5), jcG = cy(0.042, 0.048, 0.56, 5), jsG = cy(0.075, 0.092, 0.055, 5);
  const busG = cy(0.052, 0.052, S.busbarMaxZ - S.busbarMinZ, 5); busG.rotateX(_PI / 2);
  const bMidZ = (S.busbarMinZ + S.busbarMaxZ) * 0.5, insY = S.crossBeamY + 0.22;
  const clG = bx(0.14, 0.11, 0.18), blG = bx(0.036, 0.048, 0.76), jclG = bx(0.09, 0.12, 0.08), swB = bx(0.16, 0.05, 0.74);
  S.phaseXs.forEach((px, pi) => {
    const t = ['A', 'B', 'C'][pi], jz = S.z + 0.68;
    const ig = _g(); ig.name = `busbar_porcelain_insulator_${t}`; ig.position.set(px, insY, S.z);
    addPart(ig, cG, porcM, 0, 0.4, 0); for (const y of [0.18, 0.38, 0.58]) addPart(ig, sG, porcM, 0, y, 0); addPart(ig, clG, alumM, 0, 0.74, 0);
    g.add(ig);
    addPart(g, busG, alumM, px, S.busbarY, bMidZ).name = `busbar_aluminum_pipe_${t}`;
    for (const ez of [S.busbarMinZ, S.busbarMaxZ]) addPart(g, clG, darkM, px, S.busbarY, ez);
    const sw = _g(); sw.name = `busbar_disconnect_switch_${t}`; sw.position.set(px, insY, jz);
    addPart(sw, swB, galvM, 0, -0.02, -0.34); addPart(sw, jcG, porcM, 0, 0.29, 0);
    for (const y of [0.18, 0.38]) addPart(sw, jsG, porcM, 0, y, 0);
    addPart(sw, jclG, copM, 0, 0.62, 0); addPart(sw, blG, copM, 0, 0.66, -0.34, 0.14).name = `busbar_knife_blade_${t}`;
    g.add(sw);
    const jp = _m(_tub(_crv([
      _v3(px, insY + 0.62, jz), _v3(px + 0.12, insY + 0.46, jz + 0.36),
      _v3(px + 0.07, S.busbarY - 0.18, jz + 0.62), _v3(px, S.busbarY, jz + 0.76),
    ]), 4, 0.018, 3, false), copM);
    jp.name = `busbar_copper_jumper_${t}`; g.add(jp);
  });
  const rSpan = S.phaseXs[2] - S.westCol.x + 0.24, opLen = S.crossBeamY + 0.24 - (S.baseY + 1.35);
  addPart(g, cy(0.022, 0.022, rSpan, 4), galvM, (S.westCol.x + S.phaseXs[2]) * 0.5, S.crossBeamY + 0.24, S.z + 0.36, 0, 0, _PI / 2).name = 'busbar_disconnect_torque_shaft';
  addPart(g, cy(0.024, 0.024, opLen, 4), galvM, S.westCol.x + 0.22, S.baseY + 1.35 + opLen * 0.5, S.z + 0.18).name = 'busbar_disconnect_operating_pipe';
  addPart(g, bx(0.18, 0.26, 0.16), darkM, S.westCol.x + 0.22, S.baseY + 1.35, S.z + 0.18).name = 'busbar_operating_gearbox';
  addPart(g, bx(0.035, 0.34, 0.035), alumM, S.westCol.x + 0.33, S.baseY + 1.24, S.z + 0.24, 0, 0, 0.38);
  return g;
}

// R19 PILLAR 2B: ZONE B 20-GALLON YELLOW POLYETHYLENE OIL SPILL-KIT SALVAGE OVERPACK DRUM (<= 210 tris!)
export const SPILL_KIT_DRUM_SPEC = {
  id: 'spill_kit_drum_zone_b', zone: 'zoneB', x: 33.90, y: 0.0, z: 4.95, rotY: 0.34,
  radius: 0.25, height: 0.78, labelText: SPILL_KIT_LABEL_TEXT,
};

export function createSpillKitSalvageDrum(rectShadowMat = null) {
  const s = SPILL_KIT_DRUM_SPEC, g = _g();
  g.name = s.id; g.position.set(s.x, s.y, s.z); g.rotation.y = s.rotY; _sr(g);
  const pM = _mkM(0xd8a81a, 0.52, 0.14), lM = _mkM(0xe2b422, 0.52, 0.14), dM = _mkM(0x1a2028, 0.4, 0.8), sM = _mkM(0x9aa6b2, 0.3, 0.86);
  const lblM = _sm({ color: 0xffffff, map: createSpillKitLabelTexture(2053).map, roughness: 0.56, metalness: 0.08 });
  _sr(lblM);
  const pts = [[0.215, 0], [0.228, 0.22], [0.244, 0.24], [0.236, 0.27], [0.244, 0.52], [0.256, 0.54], [0.248, 0.57], [0.252, 0.72]].map(([r, y]) => _v2(r, y));
  addPart(g, _lth(pts, 8), pM, 0, 0, 0).name = 'spill_kit_poly_body';
  addPart(g, _cy(0.246, 0.252, 0.055, 8), lM, 0, 0.752, 0).name = 'spill_kit_lid';
  addPart(g, new THREE.CylinderGeometry(0.26, 0.26, 0.044, 8, 1, true), dM, 0, 0.722, 0).name = 'spill_kit_snap_ring';
  addPart(g, _bx(0.044, 0.032, 0.042), sM, 0.262, 0.722, 0.04);
  const hG = _bx(0.032, 0.052, 0.12);
  for (const sx of [-1, 1]) addPart(g, hG, dM, sx * 0.246, 0.635, 0).name = `spill_kit_handle_${sx < 0 ? 'l' : 'r'}`;
  addPart(g, new THREE.CylinderGeometry(0.249, 0.241, 0.24, 8, 1, true, -1.7, 3.4), lblM, 0, 0.39, 0).name = 'spill_kit_wrap_label';
  if (rectShadowMat) g.add(createContactShadowMesh(0.76, 0.76, 0, 0, 0, rectShadowMat));
  return g;
}

// =========================================================================
// R20 PILLAR 2A: HOT-DIP GALVANIZED WALL-MOUNTED LADDER CABLE TRAYS + ARMORED SWA CABLES (+0 DC, <= 650 tris!)
// =========================================================================
export const WALL_CABLE_TRAY_RUNS = [
  {
    id: 'tray_ctrl_south',
    zone: 'courtyard',
    start: { x: -9.50, y: 6.26, z: -9.70 },
    end: { x: -3.50, y: 6.26, z: -9.70 },
    normal: { x: 0, y: 0, z: 1 },
    width: 0.24,
    railHeight: 0.088,
    rungCount: 8,
    bracketCount: 3,
    cableCount: 2,
  },
  {
    id: 'tray_west_stairs',
    zone: 'westStairs',
    start: { x: -20.80, y: 7.50, z: -23.00 },
    end: { x: -20.80, y: 10.65, z: -37.20 },
    normal: { x: -1, y: 0, z: 0 },
    width: 0.24,
    railHeight: 0.088,
    rungCount: 10,
    bracketCount: 4,
    cableCount: 2,
  },
];

export function createWallCableTrays() {
  const grp = _g();
  grp.name = 'galvanized_wall_cable_trays';
  _sr(grp);
  // Harmonized facility PBR buckets -> +0 extra DCs after static batching!
  const galvM = _mkM(0x8896a4, 0.52, 0.70);
  const brkM = _mkM(0x3a4654, 0.40, 0.80);
  const cableM = _mkM(0x14181e, 0.85, 0.08);
  const cleatM = _mkM(0xa4b0bc, 0.30, 0.86);

  for (const r of WALL_CABLE_TRAY_RUNS) {
    const p0 = _v3(r.start.x, r.start.y, r.start.z);
    const p1 = _v3(r.end.x, r.end.y, r.end.z);
    const nrm = _v3(r.normal.x, r.normal.y, r.normal.z).normalize();
    const dir = _v3().subVectors(p1, p0);
    const len = dir.length();
    const uRun = dir.clone().divideScalar(len);
    const uUp = _v3().crossVectors(nrm, uRun).normalize();
    if (uUp.y < 0) {
      uUp.negate();
      uRun.negate();
    }

    const tg = _g();
    tg.name = r.id;
    tg.position.copy(p0).add(p1).multiplyScalar(0.5);
    const basis = new THREE.Matrix4().makeBasis(uRun, uUp, nrm);
    tg.quaternion.setFromRotationMatrix(basis);

    const w = r.width, rh = r.railHeight;
    // Twin NEMA Class 20C galvanized C-channel side rails (web + top flange lip!)
    const railWebG = _bx(len, rh, 0.018);
    const railLipG = _bx(len, 0.014, 0.032);
    for (const rz of [0.022, w - 0.012]) {
      const sgn = rz < w * 0.5 ? 1 : -1;
      addPart(tg, railWebG, galvM, 0, 0, rz).name = `${r.id}_rail`;
      addPart(tg, railLipG, galvM, 0, rh * 0.5 - 0.007, rz + sgn * 0.012);
    }
    // Transverse galvanized ladder rungs
    const rungG = _bx(0.028, 0.018, w - 0.03);
    for (let i = 0; i < r.rungCount; i += 1) {
      const fx = -len * 0.47 + (i / Math.max(1, r.rungCount - 1)) * len * 0.94;
      addPart(tg, rungG, galvM, fx, -rh * 0.34, w * 0.5 + 0.005).name = `${r.id}_rung`;
    }
    // Welded concrete-wall cantilever brackets + diagonal strut braces
    const armG = _bx(0.038, 0.026, w + 0.02), gusG = _bx(0.030, 0.024, 0.24);
    for (let bi = 0; bi < r.bracketCount; bi += 1) {
      const bxX = -len * 0.42 + (bi / Math.max(1, r.bracketCount - 1)) * len * 0.84;
      addPart(tg, armG, brkM, bxX, -rh * 0.5 - 0.014, (w + 0.02) * 0.5).name = `${r.id}_bracket`;
      addPart(tg, gusG, brkM, bxX, -0.105, 0.105, -0.62);
    }
    // Twin heavy black armored SWA power cables + stainless dual-cable cleats seated along rungs!
    const cableG = _cy(0.024, 0.024, len + 0.14, 5, true, 'z');
    const cleatG = _bx(0.024, 0.052, w * 0.52);
    for (const cz of [w * 0.34, w * 0.68]) addPart(tg, cableG, cableM, 0, 0.004, cz).name = `${r.id}_swa_cable`;
    for (let ci = 0; ci < r.bracketCount; ci += 1) {
      const cx = -len * 0.38 + (ci / Math.max(1, r.bracketCount - 1)) * len * 0.76;
      addPart(tg, cleatG, cleatM, cx, 0.004, w * 0.51);
    }
    grp.add(tg);
  }
  return grp;
}

// =========================================================================
// R20 PILLAR 2B: DAM CREST STACKED WEATHERED STEEL STOPLOG BULKHEAD BEAMS ON TIMBER SKIDS (<= +1 DC, <= 500 tris!)
// =========================================================================
export const STOPLOG_BEAM_STACK_SPEC = {
  id: 'dam_crest_stoplog_stack',
  zone: 'damCrest',
  x: 7.45,
  y: 10.0,
  z: -46.60,
  rotY: -0.35,
  length: 2.90,
  depth: 0.82,
  height: 1.16,
  beamCount: 2,
  skidCount: 3,
  stencilText: STOPLOG_STENCIL_TEXT,
};

export function createDamStoplogStack(rectShadowMat = null) {
  const S = STOPLOG_BEAM_STACK_SPEC;
  const g = _g();
  g.name = S.id;
  _ps(g, S.x, S.y, S.z);
  g.rotation.y = S.rotY;
  _sr(g);

  // Harmonized PBR buckets + 1 shared weathered "BAY-01 STOPLOG" stencil (+1 DC total!)
  const oakM = _mkM(0x6e553b, 0.85, 0.08);
  const steelM = _mkM(0x313e4b, 0.52, 0.70);
  const ribM = _mkM(0x26313d, 0.40, 0.80);
  const sealM = _mkM(0x14181e, 0.85, 0.08);
  const lugM = _mkM(0x7c8a96, 0.40, 0.80);
  const stencilTex = createStoplogStencilTexture();
  const stencilM = _sm({ color: 0xffffff, map: stencilTex.map, roughness: 0.68, metalness: 0.22 });
  _sr(stencilM);

  // 1. 3 transverse weathered oak timber dunnage skids grounded cleanly at y = 0 (world y = 10.0)!
  const skidH = 0.16;
  const skidG = _bx(0.18, skidH, S.depth);
  for (const sx of [-1.14, 0, 1.14]) {
    addPart(g, skidG, oakM, sx, skidH * 0.5, 0).name = 'stoplog_timber_skid';
  }

  // 2. 2 stacked heavy gunmetal I-section spillway stoplog bulkhead beams!
  const beamL = S.length, beamH = 0.46, beamD = 0.54;
  const flG = _bx(beamL, 0.056, beamD), webG = _bx(beamL - 0.04, beamH - 0.112, 0.075);
  const stiffG = _bx(0.032, beamH - 0.112, beamD * 0.42), endPlG = _bx(0.042, beamH, beamD);
  const sealV = _bx(0.036, beamH + 0.012, 0.082), sealH = _bx(beamL - 0.06, 0.026, beamD * 0.78);
  const lugPlG = _bx(0.18, 0.14, 0.044), lugRingG = _cy(0.044, 0.044, 0.056, 6, true, 'x');

  for (let bi = 0; bi < S.beamCount; bi += 1) {
    const by = skidH + bi * (beamH + 0.022);
    const bg = _g();
    bg.name = `stoplog_beam_${bi + 1}`;
    bg.position.y = by;
    addPart(bg, flG, steelM, 0, 0.028, 0);
    addPart(bg, flG, steelM, 0, beamH - 0.028, 0);
    addPart(bg, webG, ribM, 0, beamH * 0.5, 0);
    // Welded vertical web stiffener ribs on both front & rear channels
    for (const rx of [-0.96, -0.32, 0.32, 0.96]) {
      for (const rz of [-beamD * 0.25, beamD * 0.25]) addPart(bg, stiffG, steelM, rx, beamH * 0.5, rz);
    }
    // End plates + vertical black EPDM rubber side-seal gaskets
    for (const ex of [-1, 1]) {
      addPart(bg, endPlG, ribM, ex * (beamL * 0.5 - 0.021), beamH * 0.5, 0);
      addPart(bg, sealV, sealM, ex * (beamL * 0.5 + 0.016), beamH * 0.5, 0).name = 'stoplog_rubber_seal';
    }
    // Bottom inter-beam rubber seal strip
    if (bi > 0) addPart(bg, sealH, sealM, 0, -0.011, 0);
    // Forged steel top lifting pad-eyes on upper beam + weathered "BAY-01 STOPLOG" stencil on front web!
    if (bi === S.beamCount - 1) {
      for (const lx of [-0.94, 0.94]) {
        addPart(bg, lugPlG, lugM, lx, beamH + 0.068, 0).name = 'stoplog_lifting_padeye';
        addPart(bg, lugRingG, ribM, lx, beamH + 0.088, 0);
      }
      const stMesh = addPart(bg, _pl(1.12, 0.28), stencilM, 0, beamH * 0.5, 0.044);
      stMesh.name = 'stoplog_bay01_stencil';
      _sr(stMesh);
    }
    g.add(bg);
  }

  if (rectShadowMat) g.add(createContactShadowMesh(S.length + 0.45, S.depth + 0.45, 0, 0, 0, rectShadowMat));
  return g;
}

// =========================================================================
// R20 PILLAR 2C: ANSI Z308.1 WHITE ENAMELED STEEL WALL-MOUNTED FIRST-AID KIT CABINETS (<= +1 DC, <= 220 tris!)
// =========================================================================
export const FIRST_AID_CABINET_SPECS = [
  {
    id: 'first_aid_ctrl',
    zone: 'controlRoom',
    x: -6.15,
    y: 5.65,
    z: -21.53,
    wallFaceZ: -21.60,
    rotY: 0,
    width: 0.36,
    height: 0.48,
    depth: 0.14,
    batchBucket: 'ctrl_indoor',
    labelText: FIRST_AID_CABINET_LABEL_TEXT,
  },
  {
    id: 'first_aid_tunnel',
    zone: 'tunnel',
    x: -6.13,
    y: 1.24,
    z: 50.90,
    wallFaceX: -6.20,
    rotY: _PI / 2,
    width: 0.36,
    height: 0.48,
    depth: 0.14,
    batchBucket: null,
    labelText: FIRST_AID_CABINET_LABEL_TEXT,
  },
];

export function createWallFirstAidCabinets() {
  const grp = _g();
  grp.name = 'ansi_wall_first_aid_cabinets';
  _sr(grp);

  // Weathered matte-white enameled steel (harmonized PBR bucket, zero bloom!) + 1 shared green-cross fascia texture (+1 DC!)
  const bodyM = _mkM(0xb8c2ca, 0.52, 0.14);
  const chromeM = _mkM(0xb8c4d0, 0.30, 0.86);
  const gasketM = _mkM(0x1c222a, 0.85, 0.08);
  const faceTex = createFirstAidCabinetTexture(2069);
  const faceM = _sm({ color: 0xffffff, map: faceTex.map, emissive: 0x000000, emissiveIntensity: 0, roughness: 0.58, metalness: 0.08 });
  _sr(faceM);

  const bodyG = _bx(0.36, 0.48, 0.12), lidG = _bx(0.372, 0.492, 0.024), trimG = _bx(0.352, 0.472, 0.012);
  const faceG = _pl(0.34, 0.45);
  const latchG = _bx(0.018, 0.056, 0.032), hingeG = _cy(0.008, 0.008, 0.052, 5, true);

  for (const s of FIRST_AID_CABINET_SPECS) {
    const cg = _g();
    cg.name = s.id;
    _ps(cg, s.x, s.y, s.z);
    cg.rotation.y = s.rotY;
    _sr(cg);
    if (s.batchBucket) cg.userData.batchBucket = s.batchBucket;
    addPart(cg, trimG, gasketM, 0, 0, -0.064);
    addPart(cg, bodyG, bodyM, 0, 0, -0.008).name = `${s.id}_steel_body`;
    addPart(cg, lidG, bodyM, 0, 0, 0.056).name = `${s.id}_beveled_lid`;
    const face = addPart(cg, faceG, faceM, 0, 0, 0.070);
    face.name = `${s.id}_green_cross_face`;
    _sr(face);
    // Twin chrome side toggle latches (right edge) & pin hinges (left edge)
    for (const ly of [-0.14, 0.14]) {
      addPart(cg, latchG, chromeM, 0.192, ly, 0.042).name = `${s.id}_toggle_latch`;
      addPart(cg, hingeG, chromeM, -0.184, ly, 0.048);
    }
    if (s.batchBucket) cg.traverse((o) => { o.userData.batchBucket = s.batchBucket; _sr(o); });
    grp.add(cg);
  }
  return grp;
}

// =========================================================================
// R21 PILLAR 2A: OSHA 29 CFR 1910.147 WALL LOTO SHADOW-BOARD PADLOCK STATIONS (<= +1 DC, <= 480 tris!)
// =========================================================================
export const LOTO_STATION_SPECS = [
  {
    id: 'loto_ctrl', zone: 'controlRoom', x: 6.95, y: 5.65, z: -21.56, wallFaceZ: -21.60, rotY: 0,
    width: 0.54, height: 0.46, depth: 0.08, padlockCount: 4, haspCount: 2, batchBucket: 'ctrl_indoor',
    headerText: LOTO_STATION_HEADER_TEXT,
  },
  {
    id: 'loto_pump', zone: 'zoneB', x: 52.00, y: 1.78, z: -8.96, wallFaceZ: -9.00, rotY: 0,
    width: 0.54, height: 0.46, depth: 0.08, padlockCount: 4, haspCount: 2, batchBucket: null,
    headerText: LOTO_STATION_HEADER_TEXT,
  },
];

export function createWallLotoStations() {
  const grp = _g();
  grp.name = 'osha_wall_loto_stations';
  _sr(grp);

  const yM = _mkM(0xd8a61c, 0.52, 0.14), rM = _mkM(0xc6241e, 0.52, 0.14), wM = _mkM(0xd6dde4, 0.52, 0.14);
  const dM = _mkM(0x1c222a, 0.42, 0.78), sM = _mkM(0xa4b0bc, 0.42, 0.78);
  const faceM = _sm({ color: 0xffffff, map: createLotoStationTexture(2081).map, roughness: 0.54, metalness: 0.10 });
  _sr(faceM);

  const backG = _bx(0.54, 0.46, 0.022), faceG = _pl(0.51, 0.43), rackG = _bx(0.46, 0.022, 0.026);
  const lockG = _bx(0.036, 0.044, 0.018), shackG = _tor(0.011, 0.0028, 3, 3, _PI);
  const haspG = _bx(0.024, 0.052, 0.012), jawG = _tor(0.011, 0.0026, 3, 3, _PI * 1.35);
  const pockG = _bx(0.22, 0.11, 0.042), cardG = _bx(0.16, 0.095, 0.012), hdrG = _pl(0.156, 0.032);

  for (const s of LOTO_STATION_SPECS) {
    const sg = _g();
    sg.name = s.id; sg.position.set(s.x, s.y, s.z); sg.rotation.y = s.rotY;
    _sr(sg);
    if (s.batchBucket) sg.userData.batchBucket = s.batchBucket;
    addPart(sg, backG, yM, 0, 0, -0.029).name = `${s.id}_shadow_board`;
    const face = addPart(sg, faceG, faceM, 0, 0, -0.017);
    face.name = `${s.id}_board_face`; _sr(face);
    addPart(sg, rackG, dM, 0, 0.078, -0.004).name = `${s.id}_peg_rack`;
    // 4 sculpted red safety padlocks with metallic U-shackles
    for (let i = 0; i < 4; i += 1) {
      const px = -0.175 + i * 0.088;
      addPart(sg, lockG, rM, px, 0.026, 0.012).name = `${s.id}_padlock_${i}`;
      addPart(sg, shackG, sM, px, 0.050, 0.012).name = `${s.id}_shackle_${i}`;
    }
    // 2 steel scissor lockout hasps
    for (let j = 0; j < 2; j += 1) {
      const hx = 0.166 + j * 0.048;
      addPart(sg, haspG, rM, hx, 0.022, 0.012).name = `${s.id}_hasp_${j}`;
      addPart(sg, jawG, sM, hx, 0.052, 0.012, 0, 0, -0.5).name = `${s.id}_hasp_jaw_${j}`;
    }
    // Lower dark pocket holding red-and-white DANGER tagout cards
    addPart(sg, pockG, dM, 0, -0.132, 0.004).name = `${s.id}_tag_pocket`;
    addPart(sg, cardG, wM, 0, -0.112, 0.014).name = `${s.id}_danger_tags`;
    addPart(sg, hdrG, rM, 0, -0.080, 0.022).name = `${s.id}_danger_header`;
    if (s.batchBucket) sg.traverse((o) => { o.userData.batchBucket = s.batchBucket; _sr(o); });
    grp.add(sg);
  }
  return grp;
}

// =========================================================================
// R21 PILLAR 1 & 2B: DAM SPILLWAY PIER-NOSE WET-GALVANIZED STEEL ARMOR PLATES,
// EMBEDDED STOPLOG C-CHANNEL GUIDE SLOTS & RADIAL-GATE LIFTING CLEVIS LUGS (+0 DC, <= 460 tris!)
// =========================================================================
export const SPILLWAY_PIER_ARMOR_SPEC = {
  id: 'dam_spillway_pier_armor',
  zone: 'damCrest',
  bayCenterX: -29.5,
  materialSpec: { roughness: 0.42, metalness: 0.78, colorHex: 0x3a4754 },
  piers: [
    { id: 'pier_west', cornerX: -32.40, innerDir: 1, faceZ: -51.20, minY: 10.0, maxY: 16.4, slotZ: -51.66, slotMinY: 10.0, slotMaxY: 15.1 },
    { id: 'pier_east', cornerX: -25.90, innerDir: -1, faceZ: -51.20, minY: 10.0, maxY: 16.4, slotZ: -51.66, slotMinY: 10.0, slotMaxY: 15.1 },
  ],
  liftingLugs: [
    { id: 'gate_lug_west', x: -31.65, y: 11.775, z: -51.34 },
    { id: 'gate_lug_east', x: -27.35, y: 11.775, z: -51.34 },
  ],
};

export function createSpillwayPierArmor() {
  const S = SPILLWAY_PIER_ARMOR_SPEC;
  const grp = _g();
  grp.name = S.id;
  _sr(grp);

  // Pillar 1 calibrated wet-galvanized dark-steel PBR bucket (r=0.42, m=0.78 -> +0 extra DCs after static batching!)
  const { roughness: r, metalness: m, colorHex } = S.materialSpec;
  const armorM = _mkM(colorHex, r, m);
  const recessM = _mkM(0x1f2832, r, m);
  const rivetM = _mkM(0x7c8b99, r, m);

  for (const p of S.piers) {
    const pg = _g(); pg.name = p.id;
    const aH = p.maxY - p.minY, aY = (p.minY + p.maxY) * 0.5;
    const sH = p.slotMaxY - p.slotMinY, sY = (p.slotMinY + p.slotMaxY) * 0.5;
    // 1. Vertical riveted steel pier-nose corner armor plates (compact 6cm south flange clears staff gauge by >= 0.23m!)
    addPart(pg, _bx(0.06, aH, 0.022), armorM, p.cornerX - p.innerDir * 0.03, aY, p.faceZ + 0.011).name = `${p.id}_armor_south`;
    addPart(pg, _bx(0.024, aH, 0.24), armorM, p.cornerX + p.innerDir * 0.012, aY, p.faceZ - 0.12).name = `${p.id}_armor_cheek`;
    const rivG = _bx(0.026, 0.06, 0.032);
    for (let ri = 0; ri < 5; ri += 1) {
      addPart(pg, rivG, rivetM, p.cornerX + p.innerDir * 0.016, p.minY + 0.6 + ri * 1.3, p.faceZ - 0.04).name = `${p.id}_rivet_${ri}`;
    }
    // 2. Vertical embedded steel C-channel stoplog guide slot running down inner pier cheek
    addPart(pg, _bx(0.026, sH, 0.28), recessM, p.cornerX + p.innerDir * 0.013, sY, p.slotZ).name = `${p.id}_stoplog_slot_web`;
    const lipG = _bx(0.095, sH, 0.036);
    addPart(pg, lipG, armorM, p.cornerX + p.innerDir * 0.048, sY, p.slotZ - 0.14).name = `${p.id}_stoplog_lip_n`;
    addPart(pg, lipG, armorM, p.cornerX + p.innerDir * 0.048, sY, p.slotZ + 0.14).name = `${p.id}_stoplog_lip_s`;
    const capG = _bx(0.11, 0.12, 0.34);
    addPart(pg, capG, armorM, p.cornerX + p.innerDir * 0.055, p.slotMaxY, p.slotZ).name = `${p.id}_stoplog_flare`;
    addPart(pg, capG, recessM, p.cornerX + p.innerDir * 0.055, p.slotMinY + 0.06, p.slotZ).name = `${p.id}_stoplog_sill`;
    grp.add(pg);
  }

  // 3. Twin welded steel radial-gate lifting clevis lugs bolted along upper spillway gate girder beneath hoist drums!
  const baseG = _bx(0.32, 0.045, 0.26), earG = _bx(0.042, 0.24, 0.20), gusG = _bx(0.036, 0.14, 0.18), pinG = _cy(0.034, 0.034, 0.24, 6, true, 'z');
  for (const l of S.liftingLugs) {
    const lg = _g(); lg.name = l.id; lg.position.set(l.x, l.y, l.z);
    addPart(lg, baseG, armorM, 0, 0.022, 0).name = `${l.id}_base`;
    for (const sx of [-1, 1]) {
      addPart(lg, earG, recessM, sx * 0.075, 0.15, 0).name = `${l.id}_ear_${sx < 0 ? 'w' : 'e'}`;
      addPart(lg, gusG, armorM, sx * 0.125, 0.09, 0, 0, 0, sx * 0.42).name = `${l.id}_gusset_${sx < 0 ? 'w' : 'e'}`;
    }
    addPart(lg, pinG, rivetM, 0, 0.21, 0).name = `${l.id}_clevis_pin`;
    grp.add(lg);
  }
  return grp;
}

// =========================================================================
// R22 PILLAR 2A: ASTM D178 CORRUGATED DIELECTRIC SWITCHBOARD RUBBER FLOOR MATS
// & SAFETY-YELLOW FIBERGLASS HV RESCUE HOOKS (SHEPHERD'S CROOK) (<= +1 DC, <= 420 tris!)
// =========================================================================
export const DIELECTRIC_MAT_SPECS = [
  { id: 'dielectric_mat_A', zone: 'zoneA', cabinetId: 'breaker_cabinet_A', x: -48.56, floorY: 4.0, y: 4.007, z: 3.50, width: 1.05, thickness: 0.014, length: 2.60 },
  { id: 'dielectric_mat_B', zone: 'zoneB', cabinetId: 'breaker_cabinet_B', x: 48.56, floorY: 0.0, y: 0.007, z: 3.50, width: 1.05, thickness: 0.014, length: 2.60 },
];

export const HV_RESCUE_HOOK_SPECS = [
  { id: 'hv_hook_ctrl', zone: 'controlRoom', x: -7.15, y: 5.62, z: -21.54, wallFaceZ: -21.60, rotY: 0, length: 1.95, batchBucket: 'ctrl_indoor' },
  // R23 Pillar 0: Relocated along Zone B north wall beside loto_pump (x=52.00) for 100% unobstructed LOS in ?cam=pumpClose!
  { id: 'hv_hook_pump', zone: 'zoneB', x: 53.10, y: 1.62, z: -8.94, wallFaceZ: -9.00, rotY: 0, length: 1.95, batchBucket: null },
];

export function createElectricalSafetyGear() {
  const grp = _g();
  grp.name = 'electrical_safety_gear_r22';
  _sr(grp);

  // 1. 2 ASTM D178 Corrugated Switchboard Dielectric Rubber Mats (1 shared texture bucket -> <= +1 DC!)
  const matTex = createDielectricMatTextures(2099);
  const matPbr = _sm({
    color: 0xffffff,
    map: matTex.map,
    bumpMap: matTex.bumpMap,
    bumpScale: 0.014,
    roughness: DIELECTRIC_MAT_MATERIAL_SPEC.roughness,
    metalness: DIELECTRIC_MAT_MATERIAL_SPEC.metalness,
  });
  _sr(matPbr);

  const matGeo = _bb(1.05, 0.014, 2.60, 0.004, 1.0);
  const posAttr = matGeo.attributes.position, uvAttr = matGeo.attributes.uv;
  for (let i = 0; i < posAttr.count; i += 1) {
    uvAttr.setXY(i, (posAttr.getX(i) + 0.525) / 1.05, (posAttr.getZ(i) + 1.30) / 2.60);
  }
  uvAttr.needsUpdate = true;
  for (const s of DIELECTRIC_MAT_SPECS) {
    const m = addPart(grp, matGeo, matPbr, s.x, s.y, s.z);
    m.name = s.id;
    m.receiveShadow = true;
    _sr(m);
  }

  // 2. 2 Safety-Yellow Fiberglass High-Voltage Rescue Hooks (Shepherd's Crook) on twin spring-steel wall clips (+0 DC!)
  const yM = _mkM(0xd8a61c, 0.52, 0.14);
  const gM = _mkM(0x161b22, 0.85, 0.08);
  const sM = _mkM(0x9aa6b2, 0.30, 0.86);
  const gripG = _cy(0.019, 0.019, 0.42, 6);
  const guardG = _cy(0.030, 0.030, 0.016, 6, true);
  const poleG = _cy(0.015, 0.015, 1.18, 6, true);
  const ferrG = _cy(0.018, 0.016, 0.055, 6, true);
  const crookG = _tub(_crv([
    _v3(0, 0.68, 0), _v3(0, 0.80, 0), _v3(0.06, 0.94, 0),
    _v3(0.16, 0.965, 0), _v3(0.22, 0.87, 0), _v3(0.18, 0.77, 0),
  ]), 6, 0.0095, 4, false);
  const clipBackG = _bx(0.052, 0.068, 0.010);
  const clipJawG = _bx(0.044, 0.024, 0.048);

  for (const s of HV_RESCUE_HOOK_SPECS) {
    const hg = _g();
    hg.name = s.id;
    _ps(hg, s.x, s.y, s.z);
    hg.rotation.y = s.rotY;
    _sr(hg);
    if (s.batchBucket) hg.userData.batchBucket = s.batchBucket;
    addPart(hg, gripG, gM, 0, -0.765, 0).name = `${s.id}_rubber_grip`;
    addPart(hg, guardG, gM, 0, -0.545, 0).name = `${s.id}_hand_guard`;
    addPart(hg, poleG, yM, 0, 0.050, 0).name = `${s.id}_fiberglass_pole`;
    addPart(hg, ferrG, sM, 0, 0.665, 0).name = `${s.id}_ferrule`;
    addPart(hg, crookG, sM, 0, 0, 0).name = `${s.id}_shepherds_crook`;
    for (const [cy, tag] of [[-0.45, 'lower'], [0.32, 'upper']]) {
      addPart(hg, clipBackG, sM, 0, cy, -0.055).name = `${s.id}_clip_${tag}`;
      addPart(hg, clipJawG, sM, 0, cy, -0.028);
    }
    if (s.batchBucket) hg.traverse((o) => { o.userData.batchBucket = s.batchBucket; _sr(o); });
    grp.add(hg);
  }
  return grp;
}

// =========================================================================
// R22 PILLAR 2B: OUTDOOR NEMA 3R PAD-MOUNTED SUBSTATION RELAY / BATTERY CABINET
// & 4 BOLTED CAST-IRON STORM CURB CATCH-BASIN DRAINAGE GRATES (<= +1 DC, <= 480 tris!)
// =========================================================================
export const NEMA_RELAY_CABINET_SPEC = {
  id: 'nema_relay_cabinet_zone_a',
  zone: 'zoneA',
  x: -40.80,
  y: 4.0,
  z: 14.65,
  rotY: 0,
  padDims: { w: 0.98, h: 0.14, d: 0.70 },
  cabDims: { w: 0.84, h: 1.38, d: 0.56 },
  decalText: RELAY_CABINET_DECAL_TEXT,
};

export const CURB_CATCH_BASIN_SPECS = [
  { id: 'catch_basin_plaza_w', zone: 'south', x: -7.40, y: 0.0, z: 34.72, rotY: 0, width: 0.68, height: 0.03, depth: 0.44 },
  { id: 'catch_basin_plaza_e', zone: 'south', x: 7.40, y: 0.0, z: 34.72, rotY: 0, width: 0.68, height: 0.03, depth: 0.44 },
  { id: 'catch_basin_zone_a', zone: 'zoneA', x: -39.15, y: 4.0, z: 15.22, rotY: 0, width: 0.68, height: 0.03, depth: 0.44 },
  { id: 'catch_basin_dam', zone: 'damCrest', x: -3.95, y: 10.0, z: -50.82, rotY: 0, width: 0.68, height: 0.03, depth: 0.44 },
];

export function createSubstationRelayAndDrainage(rectShadowMat = null) {
  const grp = _g();
  grp.name = 'substation_relay_and_curb_drainage_r22';
  _sr(grp);

  // Harmonized facility PBR buckets (+0 extra DCs for steel/concrete/cast-iron/sump!) + 1 compact NEMA decal plate (<= +1 DC!)
  const concM = _mkM(0x525f6d, 0.85, 0.08);
  const galvM = _mkM(0x7c8a96, 0.52, 0.70);
  const castM = _mkM(0x242c34, 0.42, 0.78);
  const sumpM = _mkM(0x080b0f, 0.90, 0.08);
  const stM = _mkM(0xa4b0bc, 0.30, 0.86);
  const decalM = _sm({ color: 0xffffff, map: createRelayCabinetDecalTexture(2111).map, roughness: 0.54, metalness: 0.10 });
  _sr(decalM);

  // 1. Pad-Mounted Outdoor NEMA 3R Substation Relay / Battery Cabinet (?cam=catwalkClose!)
  const S = NEMA_RELAY_CABINET_SPEC;
  const cg = _g();
  cg.name = S.id;
  _ps(cg, S.x, S.y, S.z);
  cg.rotation.y = S.rotY;
  const pH = S.padDims.h, cH = S.cabDims.h;
  addPart(cg, _bx(S.padDims.w, pH, S.padDims.d), concM, 0, pH * 0.5, 0).name = 'nema_concrete_pad';
  addPart(cg, _bx(S.padDims.w - 0.04, 0.018, S.padDims.d - 0.04), concM, 0, pH + 0.009, 0);
  addPart(cg, _bx(S.cabDims.w, cH, S.cabDims.d), galvM, 0, pH + cH * 0.5, 0).name = 'nema_enclosure_body';
  // Overhanging sloped NEMA 3R rain-drip roof hood
  addPart(cg, _bx(0.92, 0.055, 0.68), galvM, 0, pH + cH + 0.025, 0.035, 0.09).name = 'nema_rain_drip_hood';
  // Recessed door seam backing + hinged steel door + twin left barrel hinges
  addPart(cg, _pl(0.78, 1.28), castM, 0, pH + cH * 0.5, 0.282).name = 'nema_door_seam';
  addPart(cg, _bx(0.74, 1.24, 0.018), galvM, 0, pH + cH * 0.5, 0.289).name = 'nema_door_panel';
  const hngG = _cy(0.016, 0.016, 0.09, 4, true);
  for (const hy of [pH + 0.34, pH + 1.04]) addPart(cg, hngG, castM, -0.382, hy, 0.292).name = 'nema_door_hinge';
  // Stainless 3-point padlockable vault handle (escutcheon + swing handle + padlock ear)
  addPart(cg, _bx(0.068, 0.22, 0.020), castM, 0.295, pH + 0.72, 0.302).name = 'nema_vault_handle_plate';
  addPart(cg, _bx(0.024, 0.16, 0.036), stM, 0.295, pH + 0.72, 0.318).name = 'nema_vault_handle';
  addPart(cg, _bx(0.030, 0.040, 0.028), stM, 0.260, pH + 0.66, 0.312).name = 'nema_padlock_hasp';
  // Upper & lower louvered ventilation grilles
  const lvBgG = _pl(0.46, 0.15), lvSlatG = _bx(0.44, 0.020, 0.026);
  for (const [by, tag] of [[pH + 1.14, 'upper'], [pH + 0.24, 'lower']]) {
    addPart(cg, lvBgG, sumpM, -0.04, by, 0.300).name = `nema_louver_${tag}`;
    for (const dy of [-0.034, 0.034]) addPart(cg, lvSlatG, galvM, -0.04, by + dy, 0.306, 0.42);
  }
  // Compact "BAT / RELAY 125V DC" hazard decal plate
  const dec = addPart(cg, _pl(0.32, 0.12), decalM, -0.04, pH + 0.84, 0.302);
  dec.name = 'nema_relay_decal_plate';
  _sr(dec);
  // Twin galvanized RMC conduit stubs descending cleanly into concrete pad!
  const rmcG = _cy(0.022, 0.022, 0.26, 4, true), hubG = _cy(0.034, 0.034, 0.028, 4, true);
  for (const [cx, tag] of [[-0.26, 'w'], [-0.14, 'e']]) {
    addPart(cg, rmcG, stM, cx, pH + 0.06, -0.22).name = `nema_rmc_stub_${tag}`;
    addPart(cg, hubG, castM, cx, pH + 0.014, -0.22);
  }
  grp.add(cg);
  if (rectShadowMat) grp.add(createContactShadowMesh(1.22, 0.94, S.y, S.x, S.z, rectShadowMat));

  // 2. 4 Bolted Cast-Iron Storm Curb Catch-Basin Drainage Grates (flush dark sump slot contrast + 4 corner hex bolts!)
  const frameG = _bx(0.68, 0.024, 0.44);
  const sumpG = _pl(0.56, 0.34); sumpG.rotateX(-_PI / 2);
  const barG = _bx(0.56, 0.008, 0.044);
  const boltG = new THREE.ConeGeometry(0.015, 0.008, 4, 1, true);
  for (const b of CURB_CATCH_BASIN_SPECS) {
    const bg = _g();
    bg.name = b.id;
    _ps(bg, b.x, b.y, b.z);
    bg.rotation.y = b.rotY;
    addPart(bg, frameG, castM, 0, 0.012, 0).name = `${b.id}_frame`;
    addPart(bg, sumpG, sumpM, 0, 0.0246, 0).name = `${b.id}_sump_throat`;
    for (const [bz, bi] of [[-0.105, 0], [0, 1], [0.105, 2]]) {
      addPart(bg, barG, castM, 0, 0.026, bz).name = `${b.id}_bar_${bi}`;
    }
    for (const bx of [-0.295, 0.295]) {
      for (const bz of [-0.175, 0.175]) {
        addPart(bg, boltG, stM, bx, 0.028, bz).name = `${b.id}_bolt`;
      }
    }
    grp.add(bg);
  }
  return grp;
}

// =========================================================================
// R23 PILLAR 2A: ZONE B OVERHEAD SAFETY-YELLOW I-BEAM MONORAIL, GEARED MANUAL
// CHAIN-HOIST TROLLEY & BOLTED CAST-STEEL SUMP MANWAY HATCH (+0 DC, <= 520 tris!)
// =========================================================================
export const PUMP_MONORAIL_HOIST_SPEC = {
  id: 'zone_b_monorail_hoist',
  zone: 'zoneB',
  minX: 38.90,
  maxX: 45.70,
  centerX: 42.30,
  span: 6.80,
  z: 6.45,
  beamY: 4.95,
  beamHeight: 0.26,
  ceilingY: 6.80,
  hangerXs: [39.65, 44.95],
  hoistX: 41.95,
  trolleyY: 4.78,
  hoistBlockY: 4.44,
  chainBottomY: 3.34,
  hookBottomY: 3.24,
  enamelSpec: { flangeHex: 0xe0ae1c, webHex: 0xbc8e16, roughness: 0.46, metalness: 0.14 },
};

export const SUMP_MANWAY_HATCH_SPEC = {
  id: 'zone_b_sump_manway',
  zone: 'zoneB',
  x: 38.40,
  y: 0.0,
  z: 8.20,
  radius: 0.56,
  height: 0.036,
  boltCount: 12,
  handleCount: 2,
};

export function createPumpBayHoistAndManway() {
  const grp = _g();
  grp.name = 'zone_b_hoist_and_manway_r23';
  _sr(grp);

  // Harmonized existing PBR buckets -> +0 extra DCs after static batching!
  const S = PUMP_MONORAIL_HOIST_SPEC;
  const flYelM = _mkM(S.enamelSpec.flangeHex, S.enamelSpec.roughness, S.enamelSpec.metalness);
  const webYelM = _mkM(S.enamelSpec.webHex, S.enamelSpec.roughness, S.enamelSpec.metalness);
  const darkStM = _mkM(0x242c34, 0.42, 0.78);
  const galvM = _mkM(0x7c8a96, 0.52, 0.70);
  const chainM = _mkM(0x9aa6b2, 0.30, 0.86);

  // 1. Overhead Safety-Yellow Wide-Flange I-Beam Monorail anchored flush to zone_b_roof (ceilingY = 6.80)!
  const mg = _g();
  mg.name = S.id;
  addPart(mg, _bx(S.span, 0.20, 0.044), webYelM, S.centerX, S.beamY, S.z).name = 'monorail_ibeam_web';
  addPart(mg, _bx(S.span, 0.030, 0.22), flYelM, S.centerX, S.beamY + 0.115, S.z).name = 'monorail_ibeam_flange_top';
  addPart(mg, _bx(S.span, 0.030, 0.22), flYelM, S.centerX, S.beamY - 0.115, S.z).name = 'monorail_ibeam_flange_bot';
  for (const [ex, tag] of [[S.minX + 0.08, 'west'], [S.maxX - 0.08, 'east']]) {
    addPart(mg, _bx(0.08, 0.14, 0.25), darkStM, ex, S.beamY - 0.05, S.z).name = `monorail_endstop_${tag}`;
  }
  const hangBotY = S.beamY + 0.130;
  const hangH = S.ceilingY - hangBotY - 0.024;
  const strutG = _bx(0.09, hangH, 0.09), plateG = _bx(0.32, 0.028, 0.32), braceG = _bx(0.06, 0.72, 0.06);
  S.hangerXs.forEach((hx, hi) => {
    const sgn = hi === 0 ? 1 : -1;
    addPart(mg, plateG, darkStM, hx, S.ceilingY - 0.014, S.z).name = `monorail_ceiling_plate_${hi}`;
    addPart(mg, strutG, darkStM, hx, hangBotY + hangH * 0.5, S.z).name = `monorail_hanger_strut_${hi}`;
    addPart(mg, braceG, galvM, hx + sgn * 0.24, hangBotY + 0.28, S.z, 0, 0, -sgn * 0.72).name = `monorail_hanger_brace_${hi}`;
  });

  // 2. 4-Wheel Geared Trolley Carriage, Cylindrical Hand-Chain Hoist Block, Chain Loops & Forged Load Hook!
  const hg = _g();
  hg.name = 'monorail_geared_trolley_hoist';
  _ps(hg, S.hoistX, S.beamY, S.z);
  const cheekG = _bx(0.42, 0.24, 0.026);
  const wheelG = _cy(0.056, 0.056, 0.034, 5, true, 'x');
  for (const sz of [-0.128, 0.128]) addPart(hg, cheekG, darkStM, 0, -0.15, sz).name = `hoist_trolley_cheek_${sz < 0 ? 'n' : 's'}`;
  for (const wx of [-0.135, 0.135]) {
    for (const wz of [-0.088, 0.088]) addPart(hg, wheelG, galvM, wx, -0.044, wz).name = 'hoist_trolley_wheel';
  }
  addPart(hg, _cy(0.022, 0.022, 0.30, 4, true, 'x'), chainM, 0, -0.24, 0).name = 'hoist_load_pin';
  // Cylindrical geared hand-chain block housing + hand-chain guard collar
  addPart(hg, _cy(0.142, 0.142, 0.20, 8, false, 'x'), darkStM, 0, -0.51, 0).name = 'hoist_gear_block';
  addPart(hg, _cy(0.156, 0.156, 0.068, 8, true, 'x'), flYelM, 0, -0.51, -0.05).name = 'hoist_chain_cover';
  // Neat draped endless hand-pull chain loop (lowest point y = 3.34m >= 3.15m!)
  const loopYBot = S.chainBottomY - S.beamY;
  const handLoopCurve = _crv([
    _v3(-0.11, -0.51, -0.05), _v3(-0.18, -1.06, -0.05), _v3(-0.08, loopYBot, -0.05),
    _v3(0.07, loopYBot + 0.02, -0.05), _v3(0.14, -1.02, -0.05), _v3(0.11, -0.51, -0.05),
  ]);
  addPart(hg, _tub(handLoopCurve, 6, 0.011, 3, true), chainM, 0, 0, 0).name = 'hoist_hand_chain_loop';
  // Vertical load chain + forged steel load hook + angled galvanized safety latch (bottom y = 3.24m >= 3.15m!)
  const loadChainLen = 0.84;
  addPart(hg, _cy(0.012, 0.012, loadChainLen, 4, true), chainM, 0, -0.64 - loadChainLen * 0.5, 0.04).name = 'hoist_load_chain';
  const hookTopY = -1.48;
  const hookCurve = _crv([
    _v3(0, hookTopY, 0.04), _v3(-0.04, hookTopY - 0.11, 0.04), _v3(0.00, hookTopY - 0.215, 0.04),
    _v3(0.082, hookTopY - 0.185, 0.04), _v3(0.095, hookTopY - 0.105, 0.04),
  ]);
  addPart(hg, _tub(hookCurve, 4, 0.016, 3, false), darkStM, 0, 0, 0).name = 'hoist_forged_load_hook';
  addPart(hg, _cy(0.007, 0.007, 0.095, 4, true), chainM, 0.048, hookTopY - 0.078, 0.04, 0, 0, 0.85).name = 'hoist_hook_safety_latch';
  mg.add(hg);
  grp.add(mg);

  // 3. Flush Bolted Cast-Steel Sump / Draft-Tube Inspection Manway Hatch (y = 0.0, r = 0.56m, 12 bolts, 2 U-bar handles!)
  const M = SUMP_MANWAY_HATCH_SPEC;
  const mw = _g();
  mw.name = M.id;
  _ps(mw, M.x, M.y, M.z);
  const manwayGeo = _lth([
    _v2(M.radius, 0.0), _v2(M.radius - 0.02, 0.024),
    _v2(M.radius - 0.09, M.height), _v2(0.001, M.height),
  ], 10);
  const mwBody = addPart(mw, manwayGeo, darkStM, 0, 0, 0);
  mwBody.name = 'sump_manway_cover';
  mwBody.receiveShadow = true;
  // 12 perimeter hex stud bolts around outer flange ring
  const studG = new THREE.ConeGeometry(0.020, 0.012, 4, 1, true);
  for (let bi = 0; bi < M.boltCount; bi += 1) {
    const a = (bi / M.boltCount) * _PI * 2;
    addPart(mw, studG, chainM, Math.cos(a) * 0.505, 0.028, Math.sin(a) * 0.505).name = `sump_manway_bolt_${bi}`;
  }
  // Subtle crossed radial reinforcement ribs across hatch face
  const ribG = _cy(0.012, 0.012, 0.84, 3, true, 'z');
  addPart(mw, ribG, galvM, 0, M.height - 0.001, 0).name = 'sump_manway_rib_x';
  addPart(mw, ribG, galvM, 0, M.height - 0.001, 0, 0, _PI * 0.5, 0).name = 'sump_manway_rib_z';
  // Twin welded U-bar steel lifting bail handles seated cleanly atop cover
  const bailGeo = _tub(_crv([
    _v3(-0.085, 0.0, 0), _v3(-0.075, 0.034, 0), _v3(0.075, 0.034, 0), _v3(0.085, 0.0, 0),
  ]), 3, 0.011, 3, false);
  for (const [hz, tag] of [[-0.24, 'n'], [0.24, 's']]) {
    addPart(mw, bailGeo, galvM, 0, M.height - 0.002, hz).name = `sump_manway_handle_${tag}`;
  }
  grp.add(mw);
  return grp;
}

// =========================================================================
// R23 PILLAR 2B + R24 PILLAR 0: CONTROL ROOM 1986 DOT-MATRIX ALARM LINE PRINTER (+0.06m east for crisp umbilical clearance!)
export const ALARM_PRINTER_SPEC = {
  id: 'ctrl_alarm_line_printer',
  zone: 'controlRoom',
  x: 0.84,
  y: 5.0,
  z: -18.30,
  rotY: 0,
  width: 0.46,
  height: 0.17,
  depth: 0.34,
  stackOffsetZ: -0.255,
  batchBucket: 'ctrl_indoor',
  paperMaterialSpec: GREEN_BAR_PAPER_MATERIAL_SPEC,
};

export function createControlRoomAlarmPrinter() {
  const S = ALARM_PRINTER_SPEC;
  const g = _g();
  g.name = S.id;
  _ps(g, S.x, S.y, S.z);
  g.rotation.y = S.rotY;
  _sr(g);
  g.userData.batchBucket = S.batchBucket;

  // Harmonized ctrl_indoor PBR buckets (+0 DC for chassis/lid/rollers/LEDs!) + 1 green-bar paper texture (<= +1 DC!)
  const beigeM = _mkM(0xb8b2a2, 0.52, 0.14);
  const trimM = _mkM(0x8e897c, 0.52, 0.14);
  const lidM = _mkM(0x1b242e, 0.24, 0.14);
  const darkM = _mkM(0x181e26, 0.85, 0.08);
  const steelM = _mkM(0x7c8a96, 0.42, 0.78);
  const ledOnM = _mkM(0x3ba66a, 0.52, 0.14);
  const ledPapM = _mkM(0xc99428, 0.52, 0.14);
  const ledAlmM = _mkM(0xa82e28, 0.52, 0.14);

  const paperTex = createGreenBarPaperTexture(2129);
  const paperM = _sm({
    color: 0xffffff,
    map: paperTex.map,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: GREEN_BAR_PAPER_MATERIAL_SPEC.roughness,
    metalness: GREEN_BAR_PAPER_MATERIAL_SPEC.metalness,
    side: THREE.DoubleSide,
  });
  _sr(paperM);

  // 1. Twin anti-vibration rubber base rails seated flush at bottomY = 0 (world deskTopY = 5.00, clearing 5.020 laminate cap!)
  for (const fx of [-0.19, 0.19]) addPart(g, _bx(0.05, 0.026, 0.30), darkM, fx, 0.013, 0).name = 'printer_rubber_foot';

  // 2. Chamfered 1986 beige-grey steel/ABS chassis, front/rear cowls, recessed printhead bay & manual platen knob
  addPart(g, _bx(S.width, 0.084, S.depth), beigeM, 0, 0.064, 0).name = 'printer_chassis_base';
  addPart(g, _bx(0.45, 0.064, 0.125), beigeM, 0, 0.136, 0.105).name = 'printer_front_cowl';
  addPart(g, _bx(0.45, 0.056, 0.095), trimM, 0, 0.132, -0.120).name = 'printer_rear_cowl';
  addPart(g, _bx(0.40, 0.028, 0.115), darkM, 0, 0.112, -0.010).name = 'printer_feed_slot';
  addPart(g, _cy(0.008, 0.008, 0.38, 4, true, 'z'), steelM, 0, 0.136, -0.010).name = 'printer_carriage_rod';
  addPart(g, _cy(0.020, 0.020, 0.024, 6, true, 'z'), darkM, 0.242, 0.122, -0.02).name = 'printer_platen_knob';

  // 3. Angled dark smoked acoustic cover lid propped slightly over printhead bay
  addPart(g, _bx(0.41, 0.010, 0.135), lidM, 0, 0.172, 0.005, -0.26).name = 'printer_acoustic_lid';

  // 4. Front-right status indicator strip (ONLINE / PAPER / ALARM — non-blooming matte LEDs!)
  addPart(g, _bx(0.15, 0.024, 0.008), darkM, 0.125, 0.136, 0.170).name = 'printer_status_strip';
  const ledG = _pl(0.014, 0.010);
  addPart(g, ledG, ledOnM, 0.085, 0.136, 0.175).name = 'printer_led_online';
  addPart(g, ledG, ledPapM, 0.125, 0.136, 0.175).name = 'printer_led_paper';
  addPart(g, ledG, ledAlmM, 0.165, 0.136, 0.175).name = 'printer_led_alarm';

  // 5. Twin black tractor-feed sprocket rollers flanking continuous paper path
  const rolG = _cy(0.015, 0.015, 0.032, 6, true, 'z');
  for (const rx of [-0.155, 0.155]) addPart(g, rolG, darkM, rx, 0.144, -0.045).name = 'printer_tractor_roller';

  // 6. Continuous Green-Bar Fanfold Paper Ribbon emerging from top slot & neat accordion-folded rear paper stack!
  const ribUp = addPart(g, _pl(0.34, 0.13), paperM, 0, 0.195, -0.068, -0.24);
  ribUp.name = 'printer_greenbar_ribbon_up';
  const ribDrape = addPart(g, _pl(0.34, 0.20), paperM, 0, 0.176, -0.172, -1.04);
  ribDrape.name = 'printer_greenbar_ribbon_drape';
  const stack = addPart(g, _bx(0.36, 0.064, 0.145), paperM, 0, 0.032, S.stackOffsetZ);
  stack.name = 'printer_greenbar_fanfold_stack';

  g.traverse((o) => {
    _sr(o);
    o.userData.batchBucket = S.batchBucket;
  });
  return g;
}

// Shared compact 6-sided closed frustum helper omitting hidden top cap (18 tris vs 24 tris!) for porcelain sheds & acoustic horn rings
function _createSkirtFrustumGeo(rTop, rBot, h, segs = 6) {
  const pos = [];
  const uvs = [];
  const yTop = h * 0.5, yBot = -h * 0.5;
  for (let i = 0; i < segs; i += 1) {
    const a0 = (i / segs) * _PI * 2, a1 = ((i + 1) / segs) * _PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
    const x0t = c0 * rTop, z0t = s0 * rTop, x1t = c1 * rTop, z1t = s1 * rTop;
    const x0b = c0 * rBot, z0b = s0 * rBot, x1b = c1 * rBot, z1b = s1 * rBot;
    // Outward sloped skirt quad (CCW viewed from outside)
    pos.push(x0t, yTop, z0t, x0b, yBot, z0b, x1b, yBot, z1b);
    pos.push(x0t, yTop, z0t, x1b, yBot, z1b, x1t, yTop, z1t);
    uvs.push(i / segs, 1, i / segs, 0, (i + 1) / segs, 0, i / segs, 1, (i + 1) / segs, 0, (i + 1) / segs, 1);
    // Flat underside cap (visible when looking up from player eye height)
    pos.push(0, yBot, 0, x1b, yBot, z1b, x0b, yBot, z0b);
    uvs.push(0.5, 0.5, 0.5 + c1 * 0.5, 0.5 + s1 * 0.5, 0.5 + c0 * 0.5, 0.5 + s0 * 0.5);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

// =========================================================================
// R24 PILLAR 2A: 115kV OUTDOOR SUBSTATION SF6 LIVE-TANK CIRCUIT BREAKER &
// LOCAL SPRING-CHARGE OPERATING MECHANISM CABINET (+0 DCs, <= 540 tris!)
// =========================================================================
export const SF6_CIRCUIT_BREAKER_SPEC = {
  id: 'substation_sf6_breaker_zone_a',
  zone: 'zoneA',
  x: -49.40,
  y: 4.0,
  z: 0.65,
  rotY: 0,
  padWidth: 1.90,
  padHeight: 0.14,
  padDepth: 0.86,
  phaseXs: [-0.62, 0.0, 0.62],
  totalHeight: 3.12,
  porcelainMaterialSpec: GLAZED_PORCELAIN_MATERIAL_SPEC,
};

export function createSubstationSf6Breaker(rectShadowMat = null) {
  const S = SF6_CIRCUIT_BREAKER_SPEC;
  const g = _g();
  g.name = S.id;
  _ps(g, S.x, S.y, S.z);
  g.rotation.y = S.rotY;
  _sr(g);

  // Harmonized existing facility PBR buckets -> literally +0 extra DCs after batchStaticLevelMeshes!
  const concM = _mkM(0x6e767e, 0.88, 0.06);
  const galvM = _mkM(0x7c8894, 0.44, 0.78);
  const alumM = _mkM(0xa6b2be, 0.34, 0.86);
  const darkM = _mkM(0x1b222a, 0.85, 0.08);
  const cabM = _mkM(0x66737e, 0.48, 0.74);
  const dialM = _mkM(0xdce2e6, 0.50, 0.12);
  const okGrnM = _mkM(0x2f8f54, 0.50, 0.12);
  const warnAmbM = _mkM(0xc99428, 0.50, 0.12);
  const tripRedM = _mkM(0xa82e28, 0.50, 0.12);
  const porcelainM = _mkM(GLAZED_PORCELAIN_MATERIAL_SPEC.color, GLAZED_PORCELAIN_MATERIAL_SPEC.roughness, GLAZED_PORCELAIN_MATERIAL_SPEC.metalness);

  // 1. Raised beveled 2-tier concrete equipment pad (1.90 x 0.14 x 0.86m, grounded flush at y = 0!)
  addPart(g, _bx(S.padWidth, 0.10, S.padDepth), concM, 0, 0.05, 0).name = 'sf6_concrete_pad';
  addPart(g, _bx(S.padWidth - 0.06, 0.04, S.padDepth - 0.06), concM, 0, 0.12, 0).name = 'sf6_concrete_pad_bevel';
  if (rectShadowMat) g.add(createContactShadowMesh(S.padWidth + 0.30, S.padDepth + 0.30, 0.015, 0, 0, rectShadowMat));

  // 2. Hot-dip galvanized steel H-frame pedestal (baseplates, twin legs, main girder beam & lower cross-brace)
  const legG = _bx(0.11, 1.32, 0.14), bpG = _bx(0.24, 0.024, 0.28);
  for (const [lx, tag] of [[-0.68, 'w'], [0.68, 'e']]) {
    addPart(g, bpG, galvM, lx, 0.152, 0).name = `sf6_baseplate_${tag}`;
    addPart(g, legG, galvM, lx, 0.82, 0).name = `sf6_pedestal_leg_${tag}`;
  }
  addPart(g, _bx(1.66, 0.14, 0.20), galvM, 0, 1.48, 0).name = 'sf6_support_beam';
  addPart(g, _bx(1.28, 0.06, 0.08), galvM, 0, 0.42, 0).name = 'sf6_cross_brace';

  // 3. 3-Phase Vertical Ribbed Glazed Brown Porcelain Support Insulator Columns (3 sheds/ribs each) + T-Shaped SF6 Live Interrupter Chambers!
  const coreG = _cy(0.068, 0.076, 1.14, 6, true);
  const shedG = _createSkirtFrustumGeo(0.072, 0.132, 0.048, 6);
  const headG = _bx(0.18, 0.18, 0.22);
  const intG = _cy(0.066, 0.066, 0.74, 6, true, 'x');
  const termG = _bx(0.13, 0.15, 0.046);
  for (let i = 0; i < S.phaseXs.length; i += 1) {
    const px = S.phaseXs[i];
    addPart(g, coreG, porcelainM, px, 2.12, 0).name = `sf6_insulator_col_${i}`;
    for (let s = 0; s < 3; s += 1) {
      addPart(g, shedG, porcelainM, px, 1.80 + s * 0.32, 0).name = `sf6_insulator_shed_${i}_${s}`;
    }
    addPart(g, headG, alumM, px, 2.78, 0).name = `sf6_t_head_${i}`;
    addPart(g, intG, porcelainM, px, 2.78, 0).name = `sf6_interrupter_${i}`;
    addPart(g, termG, alumM, px, 2.78, -0.39).name = `sf6_terminal_n_${i}`;
    addPart(g, termG, alumM, px, 2.78, 0.39).name = `sf6_terminal_s_${i}`;
  }

  // 4. Central Galvanized Spring-Charge Local Operating Mechanism Cabinet (recessed door, latch, drip hood & linkage conduit!)
  addPart(g, _bx(0.54, 0.76, 0.34), cabM, 0, 0.80, 0.10).name = 'sf6_mech_cabinet';
  addPart(g, _bx(0.58, 0.036, 0.38), galvM, 0, 1.195, 0.105).name = 'sf6_mech_hood';
  addPart(g, _bx(0.46, 0.66, 0.018), galvM, 0, 0.80, 0.275).name = 'sf6_mech_door';
  addPart(g, _bx(0.028, 0.13, 0.036), darkM, -0.17, 0.80, 0.292).name = 'sf6_mech_latch';
  addPart(g, _cy(0.022, 0.022, 0.28, 4, true), galvM, 0, 1.32, 0.05).name = 'sf6_mech_linkage';

  // 5. Compact SF6 Gas Density Gauge Dial mounted flush on cabinet front face (green/amber/red sectors + black needle, +0 DC!)
  const gx = 0.13, gy = 0.96, gz = 0.292;
  addPart(g, _cy(0.058, 0.058, 0.022, 6, true, 'x'), alumM, gx, gy, gz).name = 'sf6_density_gauge';
  addPart(g, _ci(0.052, 6), dialM, gx, gy, gz + 0.012).name = 'sf6_density_dial';
  addPart(g, _pl(0.026, 0.010), okGrnM, gx - 0.018, gy + 0.022, gz + 0.014, 0, 0, 0.35).name = 'sf6_density_ok';
  addPart(g, _pl(0.020, 0.010), warnAmbM, gx + 0.008, gy + 0.028, gz + 0.014).name = 'sf6_density_warn';
  addPart(g, _pl(0.020, 0.010), tripRedM, gx + 0.028, gy + 0.014, gz + 0.014, 0, 0, -0.65).name = 'sf6_density_lockout';
  addPart(g, _pl(0.036, 0.005), darkM, gx - 0.006, gy + 0.008, gz + 0.016, 0, 0, 0.92).name = 'sf6_density_needle';

  g.traverse((o) => { _sr(o); });
  return g;
}

// =========================================================================
// R24 PILLAR 2B: DAM CREST FLOOD-STAGE OMNI-DIRECTIONAL SIREN & STROBE BEACON
// POLE + 2 SPAWN TUNNEL OVERHEAD BLAST-VENT LOUVER DAMPER GRILLES (<= +1 DC, <= 440 tris!)
// =========================================================================
export const DAM_FLOOD_SIREN_MAST_SPEC = {
  id: 'dam_flood_siren_mast',
  zone: 'damCrest',
  x: -29.35,
  y: 10.0,
  z: -45.60,
  rotY: 0.85,
  height: 4.40,
  basePlateSize: 0.46,
  plaqueText: FLOOD_SIREN_PLAQUE_TEXT,
};

export const TUNNEL_BLAST_VENT_SPECS = [
  {
    id: 'tunnel_blast_vent_w',
    zone: 'tunnel',
    x: -4.45,
    y: 3.12,
    z: 52.76,
    wallFaceZ: 52.80,
    rotY: _PI,
    width: 1.10,
    height: 0.56,
    depth: 0.08,
    bladeCount: 5,
  },
  {
    id: 'tunnel_blast_vent_e',
    zone: 'tunnel',
    x: -2.75,
    y: 3.12,
    z: 52.76,
    wallFaceZ: 52.80,
    rotY: _PI,
    width: 1.10,
    height: 0.56,
    depth: 0.08,
    bladeCount: 5,
  },
];

export function createDamSirenAndTunnelVents(rectShadowMat = null, sharedAmberBeaconMat = null) {
  const grp = _g();
  grp.name = 'dam_siren_and_tunnel_blast_vents';
  _sr(grp);

  const galvM = _mkM(0x7c8894, 0.44, 0.78);
  const frameM = _mkM(0x6c7782, BLAST_VENT_LOUVER_MATERIAL_SPEC.frameRoughness, BLAST_VENT_LOUVER_MATERIAL_SPEC.frameMetalness);
  const bladeM = _mkM(0x55606b, BLAST_VENT_LOUVER_MATERIAL_SPEC.bladeRoughness, BLAST_VENT_LOUVER_MATERIAL_SPEC.bladeMetalness);
  const plenumM = _mkM(0x101419, BLAST_VENT_LOUVER_MATERIAL_SPEC.plenumRoughness, BLAST_VENT_LOUVER_MATERIAL_SPEC.plenumMetalness);
  const darkM = _mkM(0x202730, 0.50, 0.72);
  const nemaM = _mkM(0x5e6b76, 0.48, 0.72);
  const beaconMat = sharedAmberBeaconMat || _sm({
    color: 0xe8a024,
    emissive: 0xd47c14,
    emissiveIntensity: 0.62,
    roughness: 0.22,
    metalness: 0.12,
  });
  beaconMat.userData.dynamicMat = true;
  _sr(beaconMat);

  const plaqueTex = createFloodSirenPlaqueTexture(2153);
  const plaqueM = _sm({ color: 0xffffff, map: plaqueTex.map, roughness: 0.46, metalness: 0.56 });
  _sr(plaqueM);

  // 1. Dam Crest Flood-Stage Warning Siren & Strobe Beacon Pole (height = 4.40m!)
  const S = DAM_FLOOD_SIREN_MAST_SPEC;
  const mast = _g();
  mast.name = S.id;
  _ps(mast, S.x, S.y, S.z);
  mast.rotation.y = S.rotY;

  addPart(mast, _bx(S.basePlateSize, 0.032, S.basePlateSize), galvM, 0, 0.016, 0).name = 'dam_siren_baseplate';
  const anchorBoltG = new THREE.ConeGeometry(0.018, 0.028, 4);
  const bOff = 0.17;
  let bi = 0;
  for (const bx of [-bOff, bOff]) {
    for (const bz of [-bOff, bOff]) {
      addPart(mast, anchorBoltG, darkM, bx, 0.044, bz).name = `dam_siren_bolt_${bi++}`;
    }
  }
  if (rectShadowMat) mast.add(createContactShadowMesh(0.76, 0.76, 0.015, 0, 0, rectShadowMat));

  // Galvanized tubular pole rising from baseplate to omni-directional siren head & strobe collar
  addPart(mast, _cy(0.060, 0.082, 4.18, 6, true), galvM, 0, 2.12, 0).name = 'dam_siren_pole';

  // Mid-height weathered NEMA 4X amplifier/battery enclosure + "FLOOD WARNING · 泄洪警报" plaque
  addPart(mast, _bx(0.38, 0.56, 0.24), nemaM, 0, 1.56, 0.155).name = 'dam_siren_amp_box';
  addPart(mast, _bx(0.40, 0.028, 0.27), galvM, 0, 1.852, 0.160).name = 'dam_siren_amp_hood';
  addPart(mast, _bx(0.028, 0.09, 0.026), darkM, -0.14, 1.56, 0.282).name = 'dam_siren_amp_latch';
  const plaque = addPart(mast, _pl(0.32, 0.16), plaqueM, 0, 1.66, 0.280);
  plaque.name = 'dam_siren_plaque';

  // Top 360-degree stacked omni-directional acoustic horn projector rings (3 stacked flared rings)
  const hornRingG = _createSkirtFrustumGeo(0.24, 0.14, 0.10, 6);
  for (let r = 0; r < 3; r += 1) {
    addPart(mast, hornRingG, galvM, 0, 3.74 + r * 0.17, 0).name = `dam_siren_horn_ring_${r}`;
  }
  addPart(mast, _cy(0.092, 0.092, 0.46, 6, true), darkM, 0, 3.92, 0).name = 'dam_siren_horn_core';

  // Caged amber flood-warning strobe beacon capping pole cleanly at y = 4.40m (non-blooming smooth pulse!)
  const domeG = _createSkirtFrustumGeo(0.048, 0.058, 0.12, 6);
  domeG.rotateX(_PI);
  addPart(mast, domeG, beaconMat, 0, 4.30, 0).name = 'dam_siren_strobe_dome';
  addPart(mast, _cy(0.072, 0.072, 0.014, 6, true), darkM, 0, 4.38, 0).name = 'dam_siren_strobe_cage_ring';
  addPart(mast, _bx(0.148, 0.012, 0.014), darkM, 0, 4.394, 0).name = 'dam_siren_strobe_cage_bar';
  grp.add(mast);

  // 2. 2 Spawn Tunnel Overhead Galvanized Blast-Vent Louver Damper Grilles (1.10 x 0.56 x 0.08m, flush <= 0.14m!)
  const hBarG = _bx(1.10, 0.055, 0.08);
  const vBarG = _bx(0.055, 0.45, 0.08);
  const plenG = _pl(1.00, 0.46);
  const bladeG = _cy(0.038, 0.038, 0.98, 3, true, 'z');
  bladeG.scale(1.0, 0.28, 1.0);
  const boltG = new THREE.ConeGeometry(0.015, 0.016, 4);
  boltG.rotateX(_PI * 0.5);

  for (const V of TUNNEL_BLAST_VENT_SPECS) {
    const vent = _g();
    vent.name = V.id;
    _ps(vent, V.x, V.y, V.z);
    vent.rotation.y = V.rotY;
    // Heavy galvanized steel outer perimeter damper frame (back face at local z = -0.04 -> world z = 52.80 flush!)
    addPart(vent, hBarG, frameM, 0, 0.2525, 0).name = `${V.id}_frame_top`;
    addPart(vent, hBarG, frameM, 0, -0.2525, 0).name = `${V.id}_frame_bot`;
    addPart(vent, vBarG, frameM, -0.5225, 0, 0).name = `${V.id}_frame_l`;
    addPart(vent, vBarG, frameM, 0.5225, 0, 0).name = `${V.id}_frame_r`;
    // Dark recessed intake plenum cavity for strong galvanized louver shadow contrast
    addPart(vent, plenG, plenumM, 0, 0, -0.022).name = `${V.id}_plenum`;
    // 5 angled matte galvanized louver damper blades
    for (let li = 0; li < V.bladeCount; li += 1) {
      const ly = -0.16 + li * 0.08;
      addPart(vent, bladeG, bladeM, 0, ly, 0.008, 0.54).name = `${V.id}_louver_${li}`;
    }
    // 4 corner mounting bolts proud by 0.014m (total Box3 wall-normal thickness ~0.096m <= 0.14m!)
    let ci = 0;
    for (const cx of [-0.51, 0.51]) {
      for (const cy of [-0.24, 0.24]) {
        addPart(vent, boltG, darkM, cx, cy, 0.046).name = `${V.id}_bolt_${ci++}`;
      }
    }
    grp.add(vent);
  }

  grp.traverse((o) => { _sr(o); });
  grp.userData.beaconMat = beaconMat;
  return grp;
}

// R25 PILLAR 2A: SOUTH PLAZA SECURITY DROP-ARM BARRIER GATE, BOLLARDS & WHEEL-STOPS (+0 DC, <= 480 tris!)
export const PLAZA_SECURITY_GATE_SPEC = {
  id: 'plaza_security_gate', zone: 'southPlaza', x: -7.55, y: 0.0, z: 36.60, rotY: 0,
  pivotHeight: 1.02, armLength: 3.15, armPitchRad: 1.08, tailLength: 0.76,
  bollards: [{ id: 'plaza_gate_bollard_w', x: -8.05, y: 0, z: 37.02 }, { id: 'plaza_gate_bollard_e', x: -7.05, y: 0, z: 37.02 }],
};

export const PLAZA_WHEEL_STOP_SPECS = [
  { id: 'plaza_wheel_stop_w', zone: 'southPlaza', x: -5.75, y: 0, z: 35.65, rotY: 0, length: 1.80, height: 0.14, width: 0.16 },
  {
    id: 'plaza_wheel_stop_e', zone: 'southPlaza', x: 5.75, y: 0, z: 35.65, rotY: 0, length: 1.80, height: 0.14, width: 0.16,
    flankBollards: [{ id: 'plaza_bay_bollard_e1', x: 4.85, y: 0, z: 36.25 }, { id: 'plaza_bay_bollard_e2', x: 6.85, y: 0, z: 36.25 }],
  },
];

function _createTrapezoidWheelStopGeo(len, h, wBot, wTop) {
  const lx = len * 0.5, zb = wBot * 0.5, zt = wTop * 0.5, g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
    -lx,0,zb, lx,0,zb, lx,h,zt, -lx,h,zt, lx,0,-zb, -lx,0,-zb, -lx,h,-zt, lx,h,-zt,
    -lx,h,zt, lx,h,zt, lx,h,-zt, -lx,h,-zt, -lx,0,-zb, -lx,0,zb, -lx,h,zt, -lx,h,-zt,
     lx,0,zb, lx,0,-zb, lx,h,-zt, lx,h,zt,
  ]), 3));
  g.setIndex([0,1,2,0,2,3,4,5,6,4,6,7,8,9,10,8,10,11,12,13,14,12,14,15,16,17,18,16,18,19]);
  g.computeVertexNormals();
  return g;
}

export function createPlazaSecurityBarrierAndStops(rectShadowMat = null, roundShadowMat = null) {
  const grp = _g(), ap = addPart;
  grp.name = 'plaza_security_barrier_and_stops';
  const galvM = _mkM(0x7c8894, 0.44, 0.78), ironM = _mkM(0x202730, 0.50, 0.72), rebarM = _mkM(0x464e56, 0.52, 0.72);
  const yellowM = _mkM(0xdca91e, 0.48, 0.12), blackM = _mkM(0x181d23, 0.48, 0.12), reflRedM = _mkM(0xc62d27, 0.18, 0.14), concM = _mkM(0x7d848b, 0.88, 0.06);
  const bolFlangeG = _bx(0.22, 0.024, 0.22), bolPipeG = _cy(0.068, 0.068, 0.86, 6, true), bolDomeG = _createSkirtFrustumGeo(0.070, 0.042, 0.06, 6);
  bolDomeG.rotateX(_PI);
  const addBol = (b) => {
    const bg = _ps(_g(), b.x, b.y, b.z); bg.name = b.id;
    ap(bg, bolFlangeG, galvM, 0, 0.012, 0).name = `${b.id}_baseplate`;
    ap(bg, bolPipeG, galvM, 0, 0.454, 0).name = `${b.id}_pipe`;
    ap(bg, bolDomeG, yellowM, 0, 0.914, 0).name = `${b.id}_dome_cap`;
    if (roundShadowMat) bg.add(createContactShadowMesh(0.38, 0.38, 0.015, 0, 0, roundShadowMat));
    grp.add(bg);
  };
  const G = PLAZA_SECURITY_GATE_SPEC, gate = _ps(_g(), G.x, G.y, G.z);
  gate.name = G.id; gate.rotation.y = G.rotY;
  for (const [w, h, d, mt, x, y, z, nm] of [
    [0.42, 0.03, 0.42, galvM, 0, 0.015, 0, 'baseplate'], [0.16, 0.96, 0.16, galvM, 0, 0.51, 0, 'pedestal'],
    [0.24, 0.18, 0.028, ironM, 0, G.pivotHeight, 0.068, 'yoke_f'], [0.24, 0.18, 0.028, ironM, 0, G.pivotHeight, -0.068, 'yoke_b'],
  ]) ap(gate, _bx(w, h, d), mt, x, y, z).name = `plaza_gate_${nm}`;
  const boltG = new THREE.ConeGeometry(0.016, 0.026, 4);
  [[-0.15, -0.15], [-0.15, 0.15], [0.15, -0.15], [0.15, 0.15]].forEach(([bx, bz], i) => { ap(gate, boltG, ironM, bx, 0.042, bz).name = `plaza_gate_bolt_${i}`; });
  ap(gate, _cy(0.024, 0.024, 0.21, 6, true, 'x'), galvM, 0, G.pivotHeight, 0).name = 'plaza_gate_pivot_axle';
  if (rectShadowMat) gate.add(createContactShadowMesh(0.72, 0.72, 0.015, 0, 0, rectShadowMat));

  const arm = _ps(_g(), 0, G.pivotHeight, 0); arm.name = 'plaza_gate_arm_pivot'; arm.rotation.z = G.armPitchRad;
  for (const [w, h, d, mt, x, nm] of [
    [G.armLength, 0.078, 0.056, yellowM, G.armLength * 0.5, 'boom'], [0.46, 0.028, 0.064, reflRedM, 2.55, 'reflector'],
    [0.04, 0.084, 0.062, ironM, G.armLength + 0.015, 'tip_cap'], [G.tailLength, 0.074, 0.052, ironM, -G.tailLength * 0.5, 'tail_bar'],
    [0.22, 0.20, 0.16, ironM, -0.50, 'counterweight_0'], [0.18, 0.18, 0.16, ironM, -0.71, 'counterweight_1'],
  ]) ap(arm, _bx(w, h, d), mt, x, 0, 0).name = `plaza_gate_${nm}`;
  const stripeG = _bx(0.24, 0.082, 0.060);
  for (let i = 0; i < 5; i += 1) ap(arm, stripeG, blackM, 0.42 + i * 0.54, 0, 0).name = `plaza_gate_stripe_${i}`;
  gate.add(arm); grp.add(gate);
  for (const b of G.bollards) addBol(b);

  const stopG = _createTrapezoidWheelStopGeo(1.80, 0.14, 0.16, 0.10), pinG = new THREE.ConeGeometry(0.014, 0.022, 4);
  for (const W of PLAZA_WHEEL_STOP_SPECS) {
    const wg = _ps(_g(), W.x, W.y, W.z); wg.name = W.id; wg.rotation.y = W.rotY;
    ap(wg, stopG, concM, 0, 0, 0).name = `${W.id}_body`;
    ap(wg, pinG, rebarM, -0.58, 0.148, 0).name = `${W.id}_rebar_pin_0`;
    ap(wg, pinG, rebarM, 0.58, 0.148, 0).name = `${W.id}_rebar_pin_1`;
    if (rectShadowMat) wg.add(createContactShadowMesh(1.94, 0.30, 0.014, 0, 0, rectShadowMat));
    grp.add(wg);
    if (W.flankBollards) for (const fb of W.flankBollards) addBol(fb);
  }
  grp.traverse((o) => { _sr(o); });
  return grp;
}


// R25 PILLAR 2B: CONTROL ROOM ARTICULATED TASK LAMP, SIMPSON 260 MULTIMETER & ACOUSTIC WALL BAFFLES (<= +1 ctrl_indoor DC, <= 420 tris!)
export const CTRL_TASK_LAMP_SPEC = { id: 'ctrl_draftsman_task_lamp', zone: 'controlRoom', x: -1.14, y: 5.0, z: -18.72, rotY: 0, batchBucket: 'ctrl_indoor', bulbMaterialSpec: TASK_LAMP_BULB_MATERIAL_SPEC };
export const CTRL_MULTIMETER_SPEC = { id: 'ctrl_analog_multimeter', zone: 'controlRoom', x: -1.17, y: 5.0, z: -17.93, rotY: 0.04, width: 0.15, height: 0.065, depth: 0.20, batchBucket: 'ctrl_indoor', modelLabel: SIMPSON_260_SPEC.label };
export const CTRL_ACOUSTIC_PANEL_SPECS = [-8.45, 8.45].map((x, i) => ({
  id: i ? 'ctrl_acoustic_panel_e' : 'ctrl_acoustic_panel_w', zone: 'controlRoom', x, y: 5.95, z: -21.572, wallFaceZ: -21.60, width: 1.40, height: 1.60, thickness: 0.056, batchBucket: 'ctrl_indoor',
}));

function _remapUvV(geo, vMin, vMax) {
  const uv = geo.attributes?.uv;
  if (uv) { for (let i = 0; i < uv.count; i += 1) uv.setY(i, vMin + uv.getY(i) * (vMax - vMin)); uv.needsUpdate = true; }
  return geo;
}

export function createControlRoomVintageWorkspace() {
  const grp = _g(), ap = addPart;
  grp.name = 'ctrl_vintage_workspace_r25'; grp.userData.batchBucket = 'ctrl_indoor';
  const steelM = _mkM(0x7c8a96, 0.42, 0.78), enamelM = _mkM(0x36404a, 0.44, 0.14);
  const bakeliteM = _mkM(0x15181d, SIMPSON_260_SPEC.bakeliteRoughness, SIMPSON_260_SPEC.bakeliteMetalness);
  const matteDarkM = _mkM(0x181e26, 0.85, 0.08), redLeadM = _mkM(0xb82e28, 0.46, 0.10);
  const baffleFrameM = _mkM(0x4b5560, 0.44, 0.78), baffleFaceM = _mkM(0x303942, 0.86, 0.06);
  const sTex = createSimpson260MultimeterTexture(2179);
  const sharedMat = _sm({
    color: 0xffffff, map: sTex.map, emissive: TASK_LAMP_BULB_MATERIAL_SPEC.emissive, emissiveMap: sTex.emissiveMap,
    emissiveIntensity: TASK_LAMP_BULB_MATERIAL_SPEC.emissiveIntensity, roughness: TASK_LAMP_BULB_MATERIAL_SPEC.roughness, metalness: TASK_LAMP_BULB_MATERIAL_SPEC.metalness,
  });

  // 1. Articulated Draftsman Swing-Arm Task Lamp (bottomY = 5.0)
  const L = CTRL_TASK_LAMP_SPEC, lamp = _ps(_g(), L.x, L.y, L.z); lamp.name = L.id; lamp.rotation.y = L.rotY;
  ap(lamp, _bx(0.082, 0.066, 0.098), enamelM, 0, 0.033, 0).name = 'ctrl_lamp_clamp';
  ap(lamp, _bx(0.044, 0.032, 0.044), steelM, 0, 0.082, 0).name = 'ctrl_lamp_base_pivot';
  for (const [p1, p2, w, mt, nm] of [
    [_v3(-0.018, 0.09, 0), _v3(-0.018, 0.365, -0.042), 0.011, steelM, 'lower_arm_l'],
    [_v3(0.018, 0.09, 0), _v3(0.018, 0.365, -0.042), 0.011, steelM, 'lower_arm_r'],
    [_v3(-0.016, 0.372, -0.04), _v3(-0.016, 0.542, 0.165), 0.010, steelM, 'upper_arm_l'],
    [_v3(0.016, 0.372, -0.04), _v3(0.016, 0.542, 0.165), 0.010, steelM, 'upper_arm_r'],
    [_v3(0, 0.24, -0.022), _v3(0, 0.44, 0.035), 0.008, matteDarkM, 'tension_spring'],
  ]) _addBar(lamp, p1, p2, w, mt).name = `ctrl_lamp_${nm}`;
  ap(lamp, _bx(0.052, 0.026, 0.026), enamelM, 0, 0.368, -0.042).name = 'ctrl_lamp_elbow';
  const shade = _ps(_g(), 0, 0.505, 0.188); shade.name = 'ctrl_lamp_shade_assembly'; shade.rotation.x = 0.42;
  const domeG = _createSkirtFrustumGeo(0.080, 0.034, 0.105, 8); domeG.rotateX(_PI);
  ap(shade, domeG, enamelM, 0, 0, 0).name = 'ctrl_lamp_dome_shade';
  ap(shade, _remapUvV(_createSkirtFrustumGeo(0.018, 0.026, 0.046, 6), 0.02, 0.10), sharedMat, 0, -0.024, 0).name = 'ctrl_lamp_bulb_tip';
  const innerG = _remapUvV(new THREE.CircleGeometry(0.072, 8), 0.02, 0.10); innerG.rotateX(_PI * 0.5);
  ap(shade, innerG, sharedMat, 0, -0.046, 0).name = 'ctrl_lamp_inner_glow';
  lamp.add(shade); grp.add(lamp);

  // 2. Vintage Bakelite Analog Multimeter (Simpson 260, 0.15 x 0.065 x 0.20m, bottomY = 5.0)
  const M = CTRL_MULTIMETER_SPEC, mm = _ps(_g(), M.x, M.y, M.z); mm.name = M.id; mm.rotation.y = M.rotY;
  ap(mm, _bx(M.width, M.height, M.depth), bakeliteM, 0, M.height * 0.5, 0).name = 'ctrl_multimeter_case';
  const faceG = _remapUvV(_pl(0.138, 0.186), 0.15, 0.99); faceG.rotateX(-_PI * 0.5);
  ap(mm, faceG, sharedMat, 0, M.height + 0.0015, 0).name = 'ctrl_multimeter_faceplate';
  ap(mm, _cy(0.024, 0.027, 0.016, 6), bakeliteM, 0, M.height + 0.008, 0.024).name = 'ctrl_multimeter_rotary_knob';
  ap(mm, _bx(0.008, 0.009, 0.042), matteDarkM, 0, M.height + 0.016, 0.024, 0, -0.35).name = 'ctrl_multimeter_knob_pointer';
  for (const [sx, mt, tag] of [[-1, redLeadM, 'red'], [1, matteDarkM, 'black']]) {
    ap(mm, _bx(0.014, 0.014, 0.024), mt, sx * 0.044, M.height + 0.007, 0.084).name = `ctrl_multimeter_probe_${tag}`;
    ap(mm, _bx(0.010, 0.010, 0.046), mt, sx * 0.056, 0.018, 0.094, 0, -sx * 0.36).name = `ctrl_multimeter_lead_${tag}`;
  }
  grp.add(mm);

  // 3. 2 Perforated Dark-Grey Steel Acoustic Baffle Wall Panels (flush <= 0.08m, 62 tris each -> <= 370 total workspace tris!)
  const panG = _bx(1.40, 1.60, 0.036), coreG = _pl(1.29, 1.49), slatG = _bx(1.28, 0.040, 0.020);
  for (const P of CTRL_ACOUSTIC_PANEL_SPECS) {
    const pg = _ps(_g(), P.x, P.y, P.z); pg.name = P.id;
    ap(pg, panG, baffleFrameM, 0, 0, -0.010).name = `${P.id}_frame`;
    ap(pg, coreG, baffleFaceM, 0, 0, 0.009).name = `${P.id}_baffle_core`;
    for (let s = 0; s < 4; s += 1) ap(pg, slatG, baffleFrameM, 0, -0.48 + s * 0.32, 0.018).name = `${P.id}_baffle_rib_${s}`;
    grp.add(pg);
  }
  grp.traverse((o) => { _sr(o); });
  return grp;
}


// =========================================================================
// R26 PILLAR 1 & 2A: 2 AWWA C503 / NFPA 1963 INDUSTRIAL RED CAST-IRON YARD
// FIRE HYDRANTS (South Plaza ?cam=spawn & Zone A Apron ?cam=catwalkClose, +0 DC, <= 460 tris!)
// =========================================================================
export const YARD_HYDRANT_MATERIAL_SPEC = {
  enamelColor: 0xb8241e,
  enamelRoughness: 0.44,
  enamelMetalness: 0.32,
  bronzeColor: 0x7c6036,
  steelColor: 0x262f38,
  concreteColor: 0x788088,
};

export const YARD_HYDRANT_SPECS = [
  { id: 'hydrant_south_plaza', zone: 'southPlaza', x: 8.05, y: 0.0, z: 35.85, rotY: 0.0, collarRadius: 0.24, height: 0.86 },
  { id: 'hydrant_zone_a', zone: 'zoneA', x: -42.25, y: 4.0, z: 14.65, rotY: 0.28, collarRadius: 0.24, height: 0.86 },
];

// Lean closed-top open-bottom frustum using (segs - 2) polygon-fan cap tris (saves buried underside faces!)
function _createLeanCapFrustumGeo(rTop, rBot, h, segs = 6) {
  const pos = [], yt = h * 0.5, yb = -h * 0.5, tx = [], tz = [];
  for (let i = 0; i < segs; i += 1) {
    const a = (i / segs) * _PI * 2, c = Math.cos(a), s = Math.sin(a);
    tx.push(c * rTop); tz.push(s * rTop);
    const a1 = ((i + 1) / segs) * _PI * 2, c1 = Math.cos(a1), s1 = Math.sin(a1);
    const x0t = c * rTop, z0t = s * rTop, x1t = c1 * rTop, z1t = s1 * rTop;
    const x0b = c * rBot, z0b = s * rBot, x1b = c1 * rBot, z1b = s1 * rBot;
    pos.push(x0t, yt, z0t, x1b, yb, z1b, x0b, yb, z0b, x0t, yt, z0t, x1t, yt, z1t, x1b, yb, z1b);
  }
  for (let i = 1; i < segs - 1; i += 1) {
    pos.push(tx[0], yt, tz[0], tx[i + 1], yt, tz[i + 1], tx[i], yt, tz[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function createYardFireHydrants(roundShadowMat = null) {
  const grp = _g(), ap = addPart, MS = YARD_HYDRANT_MATERIAL_SPEC;
  grp.name = 'yard_fire_hydrants_r26';
  // Harmonized existing facility PBR buckets -> +0 extra DCs after static batching!
  const enamelM = _mkM(MS.enamelColor, MS.enamelRoughness, MS.enamelMetalness);
  const bronzeM = _mkM(MS.bronzeColor, 0.36, 0.84);
  const steelM = _mkM(MS.steelColor, 0.44, 0.78);
  const concM = _mkM(MS.concreteColor, 0.88, 0.06);

  const collarG = _createLeanCapFrustumGeo(0.215, 0.240, 0.054, 7);
  const bodyG = _lth([
    _v2(0.176, 0.054), _v2(0.124, 0.098), _v2(0.126, 0.692), _v2(0.166, 0.722), _v2(0.044, 0.816),
  ], 7);
  const ribG = _cy(0.140, 0.140, 0.50, 4, true);
  ribG.scale(1.0, 1.0, 0.14);
  const boltG = new THREE.ConeGeometry(0.014, 0.020, 3, 1, true);
  const nutG = _createLeanCapFrustumGeo(0.030, 0.036, 0.044, 5);
  const sideNozG = _cy(0.046, 0.046, 0.31, 6, true, 'z');
  const pumpNozG = _cy(0.068, 0.068, 0.070, 6, true, 'x');
  const sideCapG = _createLeanCapFrustumGeo(0.046, 0.054, 0.030, 6);
  const pumpCapG = _createLeanCapFrustumGeo(0.068, 0.080, 0.034, 6);
  pumpCapG.rotateX(_PI * 0.5);
  const chainLG = _tub(_crv([_v3(-0.172, 0.56, 0.015), _v3(-0.162, 0.42, 0.042), _v3(-0.118, 0.46, 0.048)]), 2, 0.007, 3, false);
  const chainRG = _tub(_crv([_v3(0.172, 0.56, 0.015), _v3(0.162, 0.42, 0.042), _v3(0.118, 0.46, 0.048)]), 2, 0.007, 3, false);
  const chainFG = _tub(_crv([_v3(0.0, 0.50, 0.196), _v3(0.032, 0.34, 0.168), _v3(0.058, 0.39, 0.118)]), 2, 0.007, 3, false);

  for (const H of YARD_HYDRANT_SPECS) {
    const hg = _ps(_g(), H.x, H.y, H.z);
    hg.name = H.id;
    hg.rotation.y = H.rotY;
    // 1. Chamfered concrete ground thrust collar seated dead-flush at y = 0 (world floorY)
    ap(hg, collarG, concM, 0, 0.027, 0).name = `${H.id}_collar`;
    // 2. Bolted cast-iron barrel, lower/upper flanges, vertical ribs & domed bonnet
    ap(hg, bodyG, enamelM, 0, 0, 0).name = `${H.id}_barrel`;
    ap(hg, ribG, enamelM, 0, 0.38, 0, 0, _PI * 0.25).name = `${H.id}_rib_0`;
    ap(hg, ribG, enamelM, 0, 0.38, 0, 0, -_PI * 0.25).name = `${H.id}_rib_1`;
    for (let bi = 0; bi < 4; bi += 1) {
      const a = _PI * 0.25 + bi * _PI * 0.5;
      ap(hg, boltG, steelM, Math.cos(a) * 0.152, 0.088, Math.sin(a) * 0.152).name = `${H.id}_flange_bolt_${bi}`;
    }
    // 3. Bronze pentagon operating nut topping domed bonnet cleanly at height = 0.86m
    ap(hg, nutG, bronzeM, 0, 0.838, 0).name = `${H.id}_pentagon_nut`;
    // 4. Dual side 2.5" hose outlets + front 4.5" pumper steamer nozzle with bronze hex caps & dark-steel jack chains
    ap(hg, sideNozG, enamelM, 0, 0.56, 0).name = `${H.id}_nozzle_sides`;
    ap(hg, pumpNozG, enamelM, 0, 0.52, 0.145).name = `${H.id}_nozzle_pumper`;
    ap(hg, sideCapG, bronzeM, -0.170, 0.56, 0, 0, 0, _PI * 0.5).name = `${H.id}_cap_l`;
    ap(hg, sideCapG, bronzeM, 0.170, 0.56, 0, 0, 0, -_PI * 0.5).name = `${H.id}_cap_r`;
    ap(hg, pumpCapG, bronzeM, 0, 0.52, 0.194).name = `${H.id}_cap_front`;
    ap(hg, chainLG, steelM, 0, 0, 0).name = `${H.id}_chain_l`;
    ap(hg, chainRG, steelM, 0, 0, 0).name = `${H.id}_chain_r`;
    ap(hg, chainFG, steelM, 0, 0, 0).name = `${H.id}_chain_front`;
    if (roundShadowMat) hg.add(createContactShadowMesh(0.68, 0.68, 0.015, 0, 0, roundShadowMat));
    grp.add(hg);
  }
  grp.traverse((o) => { _sr(o); });
  return grp;
}


// =========================================================================
// R27 PILLAR 1 & 2A: 2 NFPA 14 / EN 671-1 SAFETY-GLAZED RED STEEL FIRE
// HOSE-REEL WALL CABINETS (Zone B ?cam=pumpClose & Control Room ?cam=windowClose!)
// =========================================================================
export const FIRE_HOSE_CABINET_SPECS = [
  {
    id: 'fire_hose_pump', zone: 'zoneB', x: 54.55, y: 2.52, z: -8.89, wallFaceZ: -9.00, rotY: 0,
    width: 0.66, height: 0.70, depth: 0.22, labelText: FIRE_HOSE_CABINET_LABEL_TEXT,
    glazingSpec: FIRE_HOSE_GLAZING_MATERIAL_SPEC,
  },
  {
    id: 'fire_hose_ctrl', zone: 'courtyard', x: -9.38, y: 5.34, z: -9.59, wallFaceZ: -9.70, rotY: 0,
    width: 0.66, height: 0.70, depth: 0.22, labelText: FIRE_HOSE_CABINET_LABEL_TEXT,
    glazingSpec: FIRE_HOSE_GLAZING_MATERIAL_SPEC,
  },
];

export function createFireHoseReelCabinets() {
  const grp = _g(), ap = addPart, GS = FIRE_HOSE_GLAZING_MATERIAL_SPEC;
  grp.name = 'nfpa14_fire_hose_cabinets_r27';
  // Harmonized red-enamel, brass, chrome, cream-hose & glazing PBR buckets + 1 shared header label texture (<= +1 DC, 0 spawn DCs!)
  const redM = _mkM(0xb8241e, 0.44, 0.32);
  const cavM = _mkM(0x131a22, 0.85, 0.08);
  const hoseM = _mkM(0xdcd6c4, 0.82, 0.06);
  const brassM = _mkM(0xc99c4a, 0.30, 0.86);
  const chromeM = _mkM(0xb8c4d0, 0.30, 0.86);
  const glassM = _sm({
    color: GS.color, roughness: GS.roughness, metalness: GS.metalness,
    transparent: true, opacity: GS.opacity, depthWrite: false, emissive: 0x000000, emissiveIntensity: 0,
  });
  const labelM = _sm({
    color: 0xffffff, map: createFireHoseCabinetLabelTexture(2197).map,
    roughness: 0.48, metalness: 0.12, emissive: 0x000000, emissiveIntensity: 0,
  });
  _sr(glassM);
  _sr(labelM);

  // Shared lean geometries (~185 tris/cabinet -> <= 460 total tris for 2 cabinets!)
  const sideG = _bx(0.036, 0.70, 0.21), topBotG = _bx(0.588, 0.036, 0.21), cavG = _pl(0.59, 0.63);
  const hdrBarG = _pl(0.62, 0.125), trimBotG = _pl(0.62, 0.044), trimSideG = _pl(0.044, 0.56);
  const reelDiscG = _ci(0.165, 6), reelHubG = _cy(0.030, 0.030, 0.064, 5, true, 'x');
  const hoseCoilG = _tor(0.132, 0.026, 4, 6);
  const nozzleG = _createLeanCapFrustumGeo(0.022, 0.013, 0.115, 5), coupG = _cy(0.017, 0.017, 0.034, 5, true);
  const valveWheelG = _createLeanCapFrustumGeo(0.042, 0.042, 0.012, 6);
  valveWheelG.rotateX(_PI * 0.5);
  const valveStemG = _cy(0.011, 0.011, 0.042, 4, true, 'x');
  const latchPlateG = _pl(0.024, 0.068), latchBarG = _bx(0.044, 0.014, 0.014);
  const glassG = _pl(0.54, 0.49), labelG = _pl(0.58, 0.108);

  for (const C of FIRE_HOSE_CABINET_SPECS) {
    const cg = _ps(_g(), C.x, C.y, C.z);
    cg.name = C.id;
    cg.rotation.y = C.rotY;
    // 1. Flush wall-mounted red steel shell & recessed dark cavity (back face z = -0.11 -> flush on wallFaceZ!)
    ap(cg, sideG, redM, -0.312, 0, -0.005).name = `${C.id}_wall_l`;
    ap(cg, sideG, redM, 0.312, 0, -0.005).name = `${C.id}_wall_r`;
    ap(cg, topBotG, redM, 0, 0.332, -0.005).name = `${C.id}_wall_top`;
    ap(cg, topBotG, redM, 0, -0.332, -0.005).name = `${C.id}_wall_bot`;
    ap(cg, cavG, cavM, 0, -0.01, -0.106).name = `${C.id}_cavity_back`;
    // 2. Front door perimeter bezel & NFPA header fascia bar
    ap(cg, hdrBarG, redM, 0, 0.268, 0.098).name = `${C.id}_door_header`;
    ap(cg, trimBotG, redM, 0, -0.305, 0.104).name = `${C.id}_door_bot_trim`;
    ap(cg, trimSideG, redM, -0.286, -0.04, 0.104).name = `${C.id}_door_l_trim`;
    ap(cg, trimSideG, redM, 0.286, -0.04, 0.104).name = `${C.id}_door_r_trim`;
    // 3. Internal circular red steel hose reel, coiled pale-cream fire hose loop, machined brass fog nozzle & red shutoff valve wheel!
    ap(cg, reelDiscG, redM, -0.055, -0.045, -0.036).name = `${C.id}_hose_reel`;
    ap(cg, reelHubG, chromeM, -0.055, -0.045, -0.010).name = `${C.id}_reel_hub`;
    ap(cg, hoseCoilG, hoseM, -0.055, -0.045, -0.004).name = `${C.id}_coiled_hose`;
    ap(cg, nozzleG, brassM, 0.185, -0.115, -0.012, 0, 0, -0.18).name = `${C.id}_brass_nozzle`;
    ap(cg, coupG, brassM, 0.196, -0.182, -0.012, 0, 0, -0.18).name = `${C.id}_nozzle_coupling`;
    ap(cg, valveStemG, brassM, 0.180, 0.112, -0.032).name = `${C.id}_valve_stem`;
    ap(cg, valveWheelG, redM, 0.180, 0.112, -0.006).name = `${C.id}_shutoff_valve_wheel`;
    // 4. Chrome T-latch handle (maxZ = +0.114 -> total Box3 thickness 0.224m <= 0.24m!)
    ap(cg, latchPlateG, chromeM, 0.285, -0.045, 0.104).name = `${C.id}_latch_plate`;
    ap(cg, latchBarG, chromeM, 0.285, -0.045, 0.112).name = `${C.id}_chrome_t_latch`;
    // 5. Clear ANSI Z97.1 safety-glazed front pane (roughness 0.18, opacity 0.34) & "FIRE HOSE · 消防水带" header label!
    const pane = ap(cg, glassG, glassM, 0, -0.048, 0.098);
    pane.name = `${C.id}_glass`;
    const lbl = ap(cg, labelG, labelM, 0, 0.268, 0.110);
    lbl.name = `${C.id}_header_label`;
    grp.add(cg);
  }
  grp.traverse((o) => { _sr(o); });
  return grp;
}


// =========================================================================
// R27 PILLAR 1 & 2B: DAM CREST SPILLWAY PIER CANTILEVERED FMCW RADAR
// WATER-LEVEL SENSOR BOOM & VERTICAL 316 STAINLESS STILLING-WELL PIPE (+0 DC, <= 380 tris!)
// =========================================================================
export const SPILLWAY_RADAR_BOOM_SPEC = {
  id: 'dam_spillway_radar_stilling_well',
  zone: 'damCrest',
  pierX: -33.60,
  wallFaceZ: -51.20,
  boomX: -33.34,
  boomY: 13.78,
  boomLength: 0.82,
  stillingWellX: -33.86,
  stillingWellMinY: 10.12,
  stillingWellMaxY: 14.08,
  stillingWellZ: -51.08,
  clampYs: [10.85, 12.15, 13.45],
  stainlessMaterialSpec: STILLING_WELL_STAINLESS_MATERIAL_SPEC,
};

export function createSpillwayRadarAndStillingWell() {
  const S = SPILLWAY_RADAR_BOOM_SPEC, SS = STILLING_WELL_STAINLESS_MATERIAL_SPEC;
  const grp = _g(), ap = addPart;
  grp.name = S.id;
  // Harmonized galvanized, 316 stainless (r=0.30, m=0.88) & dark-steel PBR buckets -> +0 extra DCs after static batching!
  const galvM = _mkM(0x7c8894, 0.44, 0.78);
  const ss316M = _mkM(SS.color, SS.roughness, SS.metalness);
  const darkM = _mkM(0x202730, 0.50, 0.72);
  const coreM = _mkM(0x14181e, 0.85, 0.08);

  const wZ = S.wallFaceZ;
  // 1. Cantilevered Galvanized Sensor Arm, 4-Bolt Anchor Flange Plate & Diagonal Knee Brace
  const boom = _ps(_g(), S.boomX, S.boomY, wZ);
  boom.name = 'spillway_radar_boom';
  ap(boom, _bx(0.26, 0.30, 0.022), galvM, 0, 0, 0.011).name = 'radar_boom_flange_plate';
  const boltG = new THREE.ConeGeometry(0.015, 0.024, 4, 1, true);
  boltG.rotateX(_PI * 0.5);
  let bi = 0;
  for (const bx of [-0.092, 0.092]) for (const by of [-0.110, 0.110]) {
    ap(boom, boltG, darkM, bx, by, 0.028).name = `radar_boom_flange_bolt_${bi++}`;
  }
  ap(boom, _bx(0.068, 0.068, S.boomLength), galvM, 0, 0.03, S.boomLength * 0.5 + 0.01).name = 'radar_boom_arm';
  ap(boom, _bx(0.14, 0.14, 0.020), galvM, 0, -0.56, 0.010).name = 'radar_boom_brace_pad';
  _addBar(boom, _v3(0, -0.56, 0.020), _v3(0, 0.00, 0.56), 0.044, galvM).name = 'radar_boom_knee_brace';
  // Downward-aimed FMCW radar water-level transducer housing + flared stainless horn antenna
  const tipZ = S.boomLength - 0.04;
  ap(boom, _bx(0.12, 0.048, 0.12), galvM, 0, -0.024, tipZ).name = 'radar_transducer_collar';
  ap(boom, _bx(0.16, 0.18, 0.16), darkM, 0, -0.135, tipZ).name = 'radar_transducer_housing';
  ap(boom, _createSkirtFrustumGeo(0.038, 0.092, 0.22, 6), ss316M, 0, -0.335, tipZ).name = 'radar_horn_antenna';
  // Curved weatherproof telemetry conduit routing back into pier junction box
  const condGeo = _tub(_crv([
    _v3(0, -0.11, tipZ - 0.07), _v3(-0.08, -0.06, tipZ * 0.55), _v3(-0.14, -0.10, 0.18), _v3(-0.16, -0.22, 0.045),
  ]), 4, 0.015, 3, false);
  ap(boom, condGeo, darkM, 0, 0, 0).name = 'radar_telemetry_conduit';
  ap(boom, _bx(0.14, 0.18, 0.085), darkM, -0.16, -0.28, 0.042).name = 'radar_telemetry_jbox';
  grp.add(boom);

  // 2. Vertical Brushed 316 Stainless-Steel Hydrological Stilling-Well Pipe (3 clamps, bolted cap & slotted intake screen!)
  const sw = _ps(_g(), S.stillingWellX, 0, wZ);
  sw.name = 'spillway_stilling_well';
  const pipeZ = S.stillingWellZ - wZ;
  const screenTopY = S.stillingWellMinY + 0.52;
  const pipeH = S.stillingWellMaxY - 0.05 - screenTopY;
  ap(sw, _cy(0.088, 0.088, pipeH, 6, true), ss316M, 0, screenTopY + pipeH * 0.5, pipeZ).name = 'stilling_well_pipe';
  // Bolted 316 stainless inspection cap topping pipe at stillingWellMaxY
  ap(sw, _createLeanCapFrustumGeo(0.106, 0.112, 0.050, 6), ss316M, 0, S.stillingWellMaxY - 0.025, pipeZ).name = 'stilling_well_inspection_cap';
  const capBoltG = new THREE.ConeGeometry(0.011, 0.016, 3, 1, true);
  for (let ci = 0; ci < 4; ci += 1) {
    const a = _PI * 0.25 + ci * _PI * 0.5;
    ap(sw, capBoltG, darkM, Math.cos(a) * 0.082, S.stillingWellMaxY + 0.004, pipeZ + Math.sin(a) * 0.082).name = `stilling_well_cap_bolt_${ci}`;
  }
  // 3 brushed 316 stainless wall mounting pipe clamps anchored flush onto concrete pier face (z = -51.20!)
  const clampBarG = _bx(0.26, 0.044, 0.022), clampRingG = _cy(0.098, 0.098, 0.044, 6, true);
  S.clampYs.forEach((cy, idx) => {
    ap(sw, clampBarG, ss316M, 0, cy, 0.011).name = `stilling_well_clamp_bracket_${idx}`;
    ap(sw, clampRingG, ss316M, 0, cy, pipeZ).name = `stilling_well_clamp_${idx}`;
  });
  // Slotted lower intake screen (dark perforated core + 3 brushed 316 stainless retainer rings!)
  ap(sw, _cy(0.076, 0.076, 0.52, 6, true), coreM, 0, S.stillingWellMinY + 0.26, pipeZ).name = 'stilling_well_intake_screen';
  const scrRingG = _cy(0.092, 0.092, 0.032, 6, true);
  for (let ri = 0; ri < 3; ri += 1) {
    ap(sw, scrRingG, ss316M, 0, S.stillingWellMinY + 0.06 + ri * 0.20, pipeZ).name = `stilling_well_screen_ring_${ri}`;
  }
  grp.add(sw);
  grp.traverse((o) => { _sr(o); });
  return grp;
}


// =========================================================================
// R28 PILLAR 1 & 2A: ZONE A SUBSTATION 115kV INSTRUMENT CURRENT TRANSFORMER
// (CT/CVT) COLUMN, CAST-ALUMINUM OIL HEAD & NEMA 4X MARSHALLING BOX (+0 DC, <= 360 tris!)
// =========================================================================
export const SUBSTATION_CT_CVT_SPEC = {
  id: 'substation_ct_cvt_zone_a',
  zone: 'zoneA',
  x: -46.75,
  y: 4.0,
  z: 1.30,
  rotY: 0,
  padWidth: 0.84,
  padHeight: 0.14,
  padDepth: 0.84,
  pedestalHeight: 1.55,
  shedCount: 5,
  totalHeight: 3.24,
  porcelainMaterialSpec: GLAZED_PORCELAIN_MATERIAL_SPEC,
  headMaterialSpec: CT_CVT_HEAD_MATERIAL_SPEC,
};

export function createSubstationInstrumentTransformer(rectShadowMat = null) {
  const S = SUBSTATION_CT_CVT_SPEC, PS = GLAZED_PORCELAIN_MATERIAL_SPEC, HS = CT_CVT_HEAD_MATERIAL_SPEC;
  const g = _ps(_g(), S.x, S.y, S.z), ap = addPart;
  g.name = S.id;
  g.rotation.y = S.rotY;
  // Reuse shared concrete, galvanized, cast-aluminum (r=0.34, m=0.84), brass & glazed-porcelain PBR buckets -> +0 DCs!
  const concM = _mkM(0x6e767e, 0.88, 0.06);
  const galvM = _mkM(0x7c8894, 0.44, 0.78);
  const headAlumM = _mkM(HS.color, HS.roughness, HS.metalness);
  const brassM = _mkM(0xc99c4a, 0.30, 0.86);
  const darkM = _mkM(0x202730, 0.50, 0.72);
  const porcelainM = _mkM(PS.color, PS.roughness, PS.metalness);

  // 1. Chamfered concrete pedestal pad (0.84 x 0.14 x 0.84m, grounded flush at y = 0 -> world y = 4.0!)
  ap(g, _bx(S.padWidth, 0.10, S.padDepth), concM, 0, 0.05, 0).name = 'ct_concrete_pad';
  ap(g, _bx(S.padWidth - 0.06, 0.04, S.padDepth - 0.06), concM, 0, 0.12, 0).name = 'ct_concrete_pad_bevel';
  if (rectShadowMat) g.add(createContactShadowMesh(S.padWidth + 0.26, S.padDepth + 0.26, 0.015, 0, 0, rectShadowMat));

  // 2. Bolted hot-dip galvanized tubular pedestal column (height: 1.55m -> y = 0.14..1.69m)
  ap(g, _bx(0.38, 0.026, 0.38), galvM, 0, 0.153, 0).name = 'ct_baseplate';
  const boltG = new THREE.ConeGeometry(0.014, 0.022, 4, 1, true);
  let bi = 0;
  for (const bx of [-0.14, 0.14]) for (const bz of [-0.14, 0.14]) {
    ap(g, boltG, darkM, bx, 0.176, bz).name = `ct_base_bolt_${bi++}`;
  }
  ap(g, _cy(0.086, 0.098, S.pedestalHeight, 7, true), galvM, 0, 0.14 + S.pedestalHeight * 0.5, 0).name = 'ct_pedestal_column';
  ap(g, _createLeanCapFrustumGeo(0.152, 0.162, 0.042, 7), galvM, 0, 1.69, 0).name = 'ct_upper_flange';

  // 3. Vertical ribbed glazed porcelain insulator stack (5 sheds, y = 1.70..2.85m)
  ap(g, _cy(0.072, 0.082, 1.15, 7, true), porcelainM, 0, 2.275, 0).name = 'ct_porcelain_core';
  const shedG = _createSkirtFrustumGeo(0.076, 0.156, 0.050, 6);
  for (let s = 0; s < S.shedCount; s += 1) {
    ap(g, shedG, porcelainM, 0, 1.84 + s * 0.21, 0).name = `ct_porcelain_shed_${s}`;
  }

  // 4. Cast-aluminum cylindrical top oil-expansion dome head (r=0.34, m=0.84) + primary palm lugs + brass oil sight-plug!
  ap(g, _createLeanCapFrustumGeo(0.174, 0.164, 0.28, 7), headAlumM, 0, 2.98, 0).name = 'ct_oil_dome_head';
  ap(g, _createLeanCapFrustumGeo(0.104, 0.172, 0.11, 7), headAlumM, 0, 3.175, 0).name = 'ct_oil_dome_cap';
  const lugG = _bx(0.14, 0.10, 0.030);
  ap(g, lugG, headAlumM, -0.22, 3.00, 0).name = 'ct_terminal_lug_w';
  ap(g, lugG, headAlumM, 0.22, 3.00, 0).name = 'ct_terminal_lug_e';
  const sightG = _createLeanCapFrustumGeo(0.032, 0.036, 0.026, 6);
  sightG.rotateX(_PI * 0.5);
  ap(g, sightG, brassM, 0, 3.00, 0.180).name = 'ct_brass_sight_plug';

  // 5. Side-mounted NEMA 4X galvanized secondary marshalling junction box + flexible stainless conduit down pedestal!
  ap(g, _bx(0.26, 0.34, 0.16), galvM, 0, 1.06, 0.175).name = 'ct_marshalling_box';
  ap(g, _bx(0.28, 0.024, 0.19), galvM, 0, 1.242, 0.182).name = 'ct_marshalling_hood';
  ap(g, _bx(0.022, 0.08, 0.020), darkM, -0.095, 1.06, 0.262).name = 'ct_marshalling_latch';
  const condUpG = _tub(_crv([_v3(0.085, 1.67, 0.07), _v3(0.11, 1.46, 0.14), _v3(0.075, 1.24, 0.17)]), 3, 0.014, 4, false);
  const condDnG = _tub(_crv([_v3(0.065, 0.89, 0.16), _v3(0.11, 0.52, 0.15), _v3(0.12, 0.15, 0.14)]), 3, 0.014, 4, false);
  ap(g, condUpG, headAlumM, 0, 0, 0).name = 'ct_flex_conduit_upper';
  ap(g, condDnG, headAlumM, 0, 0, 0).name = 'ct_flex_conduit_lower';

  g.traverse((o) => { _sr(o); });
  return g;
}

// =========================================================================
// R28 PILLAR 1 & 2B: CONTROL ROOM 1986 MECHANICAL SHIFT-PUNCH TIMECLOCK &
// MASTER KEY BOX + WEST STAIRWELL WALL-HUNG FOLDED ALUMINUM STEP-LADDER (<= +1 DC, <= 460 tris!)
// =========================================================================
export const CTRL_KEY_TIMECLOCK_SPECS = {
  timeclock: {
    id: 'ctrl_shift_timeclock',
    zone: 'controlRoom',
    x: -5.70,
    y: 6.42,
    z: -21.53,
    wallFaceZ: -21.60,
    width: 0.28,
    height: 0.36,
    depth: 0.14,
    cardCount: 6,
    timeDisplay: TIMECLOCK_KEYBOX_LABEL_SPEC.timeDisplay,
    batchBucket: 'ctrl_indoor',
    enamelSpec: HAMMERED_ENAMEL_MATERIAL_SPEC,
  },
  keyBox: {
    id: 'ctrl_master_key_box',
    zone: 'controlRoom',
    x: 6.38,
    y: 6.42,
    z: -21.555,
    wallFaceZ: -21.60,
    width: 0.30,
    height: 0.38,
    depth: 0.09,
    labelText: TIMECLOCK_KEYBOX_LABEL_SPEC.keyBoxText,
    batchBucket: 'ctrl_indoor',
    enamelSpec: HAMMERED_ENAMEL_MATERIAL_SPEC,
  },
};

export const STAIR_FOLDED_LADDER_SPEC = {
  id: 'stair_folded_step_ladder',
  zone: 'westStairs',
  x: -27.93,
  y: 8.72,
  z: -28.40,
  wallFaceX: -28.00,
  length: 1.46,
  height: 0.42,
  depth: 0.135,
  stepCount: 4,
};

function _remapUvRect(geo, uMin, uMax, vMin, vMax) {
  const uv = geo.attributes?.uv;
  if (uv) {
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(i, uMin + uv.getX(i) * (uMax - uMin), vMin + uv.getY(i) * (vMax - vMin));
    }
    uv.needsUpdate = true;
  }
  return geo;
}

export function createControlRoomShiftGearAndLadder() {
  const grp = _g(), ap = addPart, ES = HAMMERED_ENAMEL_MATERIAL_SPEC;
  grp.name = 'ctrl_shift_gear_and_stair_ladder_r28';

  // Control Room subgroup batched strictly under ctrl_indoor (<= +1 ctrl_indoor DC, 0 spawn DCs!)
  const ctrlGrp = _g();
  ctrlGrp.name = 'ctrl_shift_timeclock_and_keybox';
  ctrlGrp.userData.batchBucket = 'ctrl_indoor';
  const tcEnamelM = _mkM(ES.timeclockColor, ES.roughness, ES.metalness);
  const kbEnamelM = _mkM(ES.keyBoxColor, ES.roughness, ES.metalness);
  const chromeM = _mkM(0xb8c4d0, 0.34, 0.86);
  const darkM = _mkM(0x181e26, 0.85, 0.08);
  const cardM = _mkM(0xd8cfb6, 0.86, 0.04);
  const rackSteelM = _mkM(0x4a5662, 0.42, 0.78);
  const atlasTex = createShiftTimeclockKeyBoxTexture(2213);
  const atlasM = _sm({
    color: 0xffffff, map: atlasTex.map, roughness: 0.46, metalness: 0.12, emissive: 0x000000, emissiveIntensity: 0,
  });
  _sr(atlasM);

  // 1. Control Room 1986 Mechanical Shift-Punch Timeclock + Adjacent 6-Card Wall Rack
  const TC = CTRL_KEY_TIMECLOCK_SPECS.timeclock;
  const tc = _ps(_g(), TC.x, TC.y, TC.z);
  tc.name = TC.id;
  // Chamfered industrial grey-green enameled cast-steel housing (0.28 x 0.36 x 0.14m, flush at z=-21.60!)
  ap(tc, _bb(TC.width, TC.height, TC.depth, 0.012, 1), tcEnamelM, -0.08, 0, 0).name = 'timeclock_housing';
  ap(tc, _cy(0.094, 0.094, 0.014, 10, true, 'x'), chromeM, -0.08, 0.048, 0.072).name = 'timeclock_dial_bezel';
  ap(tc, _remapUvRect(_ci(0.086, 10), 0.02, 0.48, 0.04, 0.96), atlasM, -0.08, 0.048, 0.076).name = 'timeclock_dial_face';
  ap(tc, _bx(0.14, 0.032, 0.016), chromeM, -0.08, -0.118, 0.072).name = 'timeclock_punch_throat';
  ap(tc, _pl(0.11, 0.014), darkM, -0.08, -0.118, 0.081).name = 'timeclock_punch_slot';
  // Adjacent wall card-rack holding 6 slotted paper timecards (flush at z=-21.60!)
  ap(tc, _bx(0.135, 0.34, 0.032), rackSteelM, 0.155, 0, -0.054).name = 'timeclock_card_rack';
  const cardG = _pl(0.088, 0.052);
  for (let ci = 0; ci < TC.cardCount; ci += 1) {
    ap(tc, cardG, cardM, 0.155, -0.115 + ci * 0.048, -0.036 + (ci % 2) * 0.002, -0.06).name = `timeclock_card_${ci}`;
  }
  ctrlGrp.add(tc);

  // 2. Control Room Wall-Mounted Industrial Master Key Cabinet ("KEYS · 钥匙箱", 0.30 x 0.38 x 0.09m, flush <= 0.12m!)
  const KB = CTRL_KEY_TIMECLOCK_SPECS.keyBox;
  const kb = _ps(_g(), KB.x, KB.y, KB.z);
  kb.name = KB.id;
  ap(kb, _bx(KB.width, KB.height, 0.070), kbEnamelM, 0, 0, -0.010).name = 'keybox_body';
  ap(kb, _bb(KB.width - 0.014, KB.height - 0.014, 0.020, 0.006, 1), kbEnamelM, 0, 0, 0.035).name = 'keybox_door';
  const lockG = _createLeanCapFrustumGeo(0.013, 0.014, 0.014, 6);
  lockG.rotateX(_PI * 0.5);
  ap(kb, lockG, chromeM, 0.102, 0, 0.050).name = 'keybox_barrel_lock';
  ap(kb, _bx(0.012, 0.052, 0.014), chromeM, -0.146, 0.105, 0.030).name = 'keybox_hinge_top';
  ap(kb, _bx(0.012, 0.052, 0.014), chromeM, -0.146, -0.105, 0.030).name = 'keybox_hinge_bot';
  ap(kb, _remapUvRect(_pl(0.22, 0.072), 0.52, 0.98, 0.12, 0.88), atlasM, 0, 0.102, 0.047).name = 'keybox_nameplate';
  ctrlGrp.add(kb);
  grp.add(ctrlGrp);

  // 3. West Stairwell Wall-Hung Folded Aluminum Maintenance Step-Ladder (normal outdoor static batch -> +0 DCs!)
  const L = STAIR_FOLDED_LADDER_SPEC;
  const lad = _ps(_g(), L.x, L.y, L.z);
  lad.name = L.id;
  const alumM = _mkM(0xa6b2be, 0.34, 0.86);
  const hookSteelM = _mkM(0x202730, 0.50, 0.72);
  const capYellowM = _mkM(0xdca91e, 0.48, 0.12);
  const footRubM = _mkM(0x181d23, 0.85, 0.08);
  // Twin dark-steel wall J-hooks anchored flush against left concrete wall (local x = -0.07 -> world x = -28.00!)
  for (const [hz, tag] of [[-0.44, 'n'], [0.44, 's']]) {
    ap(lad, _bx(0.014, 0.15, 0.044), hookSteelM, -0.063, -0.04, hz).name = `stair_ladder_jhook_plate_${tag}`;
    ap(lad, _bx(0.118, 0.018, 0.036), hookSteelM, -0.008, -0.105, hz).name = `stair_ladder_jhook_arm_${tag}`;
    ap(lad, _bx(0.016, 0.062, 0.036), hookSteelM, 0.056, -0.082, hz).name = `stair_ladder_jhook_lip_${tag}`;
  }
  // Folded extruded brushed-aluminum front rails + folded rear stabilizer legs (parallel to stair wall, total depth <= 0.14m!)
  for (const [ry, tag] of [[-0.175, 'bot'], [0.175, 'top']]) {
    ap(lad, _bx(0.034, 0.044, L.length), alumM, 0.022, ry, 0).name = `stair_ladder_front_rail_${tag}`;
    ap(lad, _bx(0.026, 0.034, L.length - 0.08), alumM, -0.018, ry * 0.94, 0.02).name = `stair_ladder_rear_leg_${tag}`;
    ap(lad, _bx(0.048, 0.050, 0.046), footRubM, 0.006, ry, 0.71).name = `stair_ladder_foot_${tag}`;
  }
  // 4 ribbed aluminum flat step treads + rear brace bar + safety-yellow polymer top cap!
  const stepG = _bx(0.042, 0.35, 0.024);
  for (let si = 0; si < L.stepCount; si += 1) {
    ap(lad, stepG, alumM, 0.024, 0, -0.42 + si * 0.30).name = `stair_ladder_step_${si}`;
  }
  ap(lad, _bx(0.016, 0.34, 0.020), alumM, -0.018, 0, 0.18).name = 'stair_ladder_rear_brace';
  ap(lad, _bx(0.072, L.height, 0.095), capYellowM, 0.004, 0, -0.68).name = 'stair_ladder_top_cap';
  grp.add(lad);

  grp.traverse((o) => { _sr(o); });
  return grp;
}


// =========================================================================
// R29 PILLAR 1 & 2A: ZONE B FLOOR-MOUNTED CAST-IRON TWIN-CHAMBER DUPLEX
// BASKET STRAINER (ASTM A126 / ANSI Class 150, +0 DC, <= 400 tris!)
// =========================================================================
export const PUMP_DUPLEX_STRAINER_SPEC = {
  id: 'pump_duplex_strainer_zone_b',
  zone: 'zoneB',
  x: 39.45,
  y: 0.0,
  z: 6.60,
  rotY: 0.08,
  skidWidth: 0.80,
  skidHeight: 0.06,
  skidDepth: 0.54,
  chamberCount: 2,
  swingBoltLugsPerCover: 4,
  height: 1.24,
  enamelSpec: DUPLEX_STRAINER_MATERIAL_SPEC,
};

export function createPumpDuplexStrainer(rectShadowMat = null) {
  const S = PUMP_DUPLEX_STRAINER_SPEC, ES = DUPLEX_STRAINER_MATERIAL_SPEC;
  const g = _ps(_g(), S.x, S.y, S.z), ap = addPart;
  g.name = S.id;
  g.rotation.y = S.rotY;
  // Harmonized existing facility PBR buckets (rQ=1/mQ=2 metal & rQ=1/mQ=0 satin enamel) -> +0 extra DCs!
  const enamelM = _mkM(ES.color, ES.roughness, ES.metalness);
  const skidM = _mkM(0x202730, 0.48, 0.74);
  const brassM = _mkM(0xc99c4a, 0.30, 0.86);
  const redLeverM = _mkM(0xb8241e, 0.46, 0.14);
  const dialFaceM = _sm({ color: 0xe4e8ec, roughness: 0.50, metalness: 0.12, emissive: 0x000000, emissiveIntensity: 0 });
  const dialRedM = _mkM(0xb42b24, 0.50, 0.12);
  const dialDarkM = _mkM(0x161c22, 0.50, 0.12);

  // 1. Chamfered dark-steel floor skid grounded dead-flush at y = 0.0 + 4 corner anchor bolts
  ap(g, _bx(S.skidWidth, S.skidHeight, S.skidDepth), skidM, 0, S.skidHeight * 0.5, 0).name = 'strainer_skid';
  const aBoltG = new THREE.ConeGeometry(0.015, 0.020, 4, 1, true);
  let abi = 0;
  for (const bx of [-0.34, 0.34]) for (const bz of [-0.21, 0.21]) {
    ap(g, aBoltG, brassM, bx, S.skidHeight + 0.010, bz).name = `strainer_anchor_bolt_${abi++}`;
  }
  if (rectShadowMat) g.add(createContactShadowMesh(S.skidWidth + 0.20, S.skidDepth + 0.20, 0.014, 0, 0, rectShadowMat));

  // 2. Twin parallel cast-iron vertical filter chambers, quick-open domed covers & 4 swing-bolt eyebolt lugs each!
  const chG = _cy(0.132, 0.132, 0.72, 8, true);
  const baseG = _bx(0.28, 0.04, 0.28);
  const covG = _createLeanCapFrustumGeo(0.092, 0.150, 0.074, 6);
  const lugG = _cy(0.013, 0.013, 0.082, 3, true);
  const eyeG = new THREE.ConeGeometry(0.017, 0.022, 3, 1, true);
  for (const [cx, tag] of [[-0.22, 'w'], [0.22, 'e']]) {
    ap(g, baseG, skidM, cx, 0.08, 0).name = `strainer_base_${tag}`;
    ap(g, chG, enamelM, cx, 0.44, 0).name = `strainer_chamber_${tag}`;
    ap(g, covG, enamelM, cx, 0.837, 0).name = `strainer_cover_${tag}`;
    for (let li = 0; li < S.swingBoltLugsPerCover; li += 1) {
      const a = _PI * 0.25 + li * _PI * 0.5;
      const lx = cx + Math.cos(a) * 0.146, lz = Math.sin(a) * 0.146;
      ap(g, lugG, skidM, lx, 0.802, lz).name = `strainer_lug_${tag}_${li}`;
      ap(g, eyeG, brassM, lx, 0.854, lz).name = `strainer_eyebolt_${tag}_${li}`;
    }
  }

  // 3. Central changeover plug-valve manifold, crossover tie pipe, red horizontal lever & bolted ANSI Class 150 pipe flanges!
  ap(g, _bx(0.20, 0.34, 0.22), enamelM, 0, 0.44, 0).name = 'strainer_manifold';
  ap(g, _cy(0.056, 0.056, 0.44, 6, true, 'z'), enamelM, 0, 0.44, 0).name = 'strainer_crossover_pipe';
  ap(g, _bx(0.13, 0.044, 0.13), skidM, 0, 0.632, 0).name = 'strainer_valve_bonnet';
  ap(g, _cy(0.017, 0.017, 0.095, 5, true), brassM, 0, 0.695, 0).name = 'strainer_valve_stem';
  ap(g, _bx(0.30, 0.028, 0.032), redLeverM, 0.09, 0.745, 0.03, 0, -0.18).name = 'strainer_changeover_lever';
  const stubG = _cy(0.062, 0.062, 0.11, 6, true, 'z');
  const flRimG = _cy(0.106, 0.106, 0.028, 6, true, 'z');
  const flCapG = _ci(0.106, 6);
  for (const [sx, nm] of [[-1, 'inlet'], [1, 'outlet']]) {
    ap(g, stubG, enamelM, sx * 0.36, 0.44, 0).name = `strainer_stub_${nm}`;
    ap(g, flRimG, skidM, sx * 0.415, 0.44, 0).name = `strainer_flange_${nm}`;
    ap(g, flCapG, skidM, sx * 0.429, 0.44, 0, 0, sx * _PI * 0.5).name = `strainer_flange_face_${nm}`;
  }

  // 4. Top-mounted non-blooming Differential Pressure (ΔP) dial gauge on twin brass impulse tubes!
  _addBar(g, _v3(-0.20, 0.87, 0.02), _v3(-0.024, 1.07, 0.04), 0.012, brassM).name = 'strainer_impulse_tube_w';
  _addBar(g, _v3(0.20, 0.87, 0.02), _v3(0.024, 1.07, 0.04), 0.012, brassM).name = 'strainer_impulse_tube_e';
  ap(g, _bx(0.056, 0.046, 0.046), brassM, 0, 1.075, 0.04).name = 'strainer_dp_manifold_block';
  ap(g, _cy(0.066, 0.066, 0.028, 8, true, 'x'), skidM, 0, 1.165, 0.044).name = 'strainer_dp_gauge';
  ap(g, _ci(0.066, 8), skidM, 0, 1.165, 0.030, 0, _PI).name = 'strainer_dp_gauge_back';
  ap(g, _ci(0.058, 8), dialFaceM, 0, 1.165, 0.0585).name = 'strainer_dp_dial_face';
  ap(g, _pl(0.032, 0.011), dialRedM, 0.024, 1.192, 0.060, 0, 0, -0.68).name = 'strainer_dp_red_zone';
  ap(g, _pl(0.044, 0.006), dialDarkM, -0.006, 1.174, 0.061, 0, 0, 0.62).name = 'strainer_dp_needle';

  g.traverse((o) => { _sr(o); });
  return g;
}

// =========================================================================
// R29 PILLAR 1 & 2B: DAM CREST CABLE-CAR BOARDING SAFETY TACTILE STRIP &
// NEMA 4X DISPATCH INTERCOM/E-STOP + SPAWN TUNNEL CAST-IRON CHAINAGE PLAQUE (<= +1 DC, 0 spawn DCs, <= 320 tris!)
// =========================================================================
export const CABLECAR_BOARDING_SAFETY_SPEC = {
  tactileStrip: {
    id: 'cablecar_tactile_strip',
    zone: 'damCrest',
    x: 0.0,
    y: 10.007,
    z: -44.82,
    width: 2.50,
    height: 0.014,
    depth: 0.24,
  },
  dispatchIntercom: {
    id: 'cablecar_dispatch_intercom',
    zone: 'damCrest',
    x: -4.20,
    y: 11.45,
    z: -46.575,
    columnFaceZ: -46.625,
    width: 0.28,
    height: 0.42,
    depth: 0.10,
  },
};

export const TUNNEL_CHAINAGE_PLAQUE_SPEC = {
  id: 'tunnel_chainage_plaque',
  zone: 'tunnel',
  x: -3.20,
  y: 1.94,
  z: 52.782,
  wallFaceZ: 52.80,
  rotY: _PI,
  width: 0.62,
  height: 0.24,
  thickness: 0.046,
  plaqueText: TACTILE_CHAINAGE_ATLAS_SPEC.chainageText,
};

export function createCableCarDispatchAndTunnelPlaque() {
  const grp = _g(), ap = addPart;
  grp.name = 'cablecar_safety_and_tunnel_plaque_r29';
  const galvM = _mkM(0x4c5864, 0.46, 0.74);
  const steelM = _mkM(0xa4b0bc, 0.34, 0.84);
  const ironM = _mkM(0x202730, 0.48, 0.72);
  const recessM = _mkM(0x101419, 0.86, 0.08);
  const yellowM = _mkM(0xddb01c, 0.50, 0.14);
  const redM = _mkM(0xc4241e, 0.44, 0.16);
  const atlasTex = createTactileAndChainageAtlasTexture(2231);
  const atlasM = _sm({
    color: 0xffffff, map: atlasTex.map, roughness: TACTILE_CHAINAGE_ATLAS_SPEC.roughness,
    metalness: TACTILE_CHAINAGE_ATLAS_SPEC.metalness, emissive: 0x000000, emissiveIntensity: 0,
  });
  _sr(atlasM);

  // 1. Dam Crest Cable-Car Boarding Platform ANSI B77.1 Safety-Yellow Tactile Warning Strip (2.50 x 0.014 x 0.24m, y = 10.007!)
  const T = CABLECAR_BOARDING_SAFETY_SPEC.tactileStrip;
  const tg = _ps(_g(), T.x, T.y, T.z);
  tg.name = T.id;
  ap(tg, _bx(T.width, 0.013, T.depth), yellowM, 0, -0.0005, 0).name = 'cablecar_tactile_base';
  const topG = _remapUvRect(_pl(T.width - 0.04, T.depth - 0.03), 0.01, 0.49, 0.02, 0.98);
  topG.rotateX(-_PI * 0.5);
  ap(tg, topG, atlasM, 0, 0.0068, 0).name = 'cablecar_tactile_top';
  grp.add(tg);

  // 2. Weatherproof NEMA 4X Cable-Car Dispatch Intercom & Red Mushroom E-Stop Station flush on West gantry column!
  const D = CABLECAR_BOARDING_SAFETY_SPEC.dispatchIntercom;
  const dg = _ps(_g(), D.x, D.y, D.z);
  dg.name = D.id;
  ap(dg, _bx(D.width, D.height, D.depth), galvM, 0, 0, 0).name = 'dispatch_nema_enclosure';
  ap(dg, _bx(D.width + 0.02, 0.022, D.depth + 0.026), galvM, 0, D.height * 0.5 + 0.010, 0.012, 0.08).name = 'dispatch_drip_hood';
  ap(dg, _pl(0.18, 0.12), recessM, 0, 0.105, 0.051).name = 'dispatch_speaker_recess';
  const slatG = _bx(0.17, 0.012, 0.012);
  for (let si = 0; si < 4; si += 1) {
    ap(dg, slatG, steelM, 0, 0.068 + si * 0.025, 0.056, 0.36).name = `dispatch_grille_slat_${si}`;
  }
  ap(dg, _cy(0.022, 0.024, 0.014, 6, true, 'x'), steelM, -0.055, -0.018, 0.057).name = 'dispatch_call_collar';
  const callCapG = _createLeanCapFrustumGeo(0.015, 0.016, 0.014, 6); callCapG.rotateX(_PI * 0.5);
  ap(dg, callCapG, steelM, -0.055, -0.018, 0.064).name = 'dispatch_call_button';
  ap(dg, _bx(0.11, 0.10, 0.022), yellowM, 0.040, -0.105, 0.060).name = 'dispatch_estop_collar';
  ap(dg, _cy(0.014, 0.014, 0.020, 6, true, 'x'), ironM, 0.040, -0.105, 0.072).name = 'dispatch_estop_stem';
  const mushG = _createLeanCapFrustumGeo(0.026, 0.036, 0.022, 6); mushG.rotateX(_PI * 0.5);
  ap(dg, mushG, redM, 0.040, -0.105, 0.086).name = 'dispatch_estop_mushroom';
  grp.add(dg);

  // 3. Spawn Tunnel Molded Cast-Iron Chainage / Elevation Marker Plate ("CH 0+045 · EL +1,458M", flush <= 0.06m!)
  const P = TUNNEL_CHAINAGE_PLAQUE_SPEC;
  const pg = _ps(_g(), P.x, P.y, P.z);
  pg.name = P.id;
  pg.rotation.y = P.rotY;
  ap(pg, _bx(P.width, P.height, 0.036), ironM, 0, 0, 0).name = 'tunnel_chainage_plate';
  ap(pg, _remapUvRect(_pl(P.width - 0.04, P.height - 0.03), 0.51, 0.99, 0.05, 0.95), atlasM, 0, 0, 0.019).name = 'tunnel_chainage_face';
  const bG = new THREE.ConeGeometry(0.011, 0.016, 4, 1, true); bG.rotateX(_PI * 0.5);
  let pbi = 0;
  for (const bx of [-0.265, 0.265]) for (const by of [-0.082, 0.082]) {
    ap(pg, bG, steelM, bx, by, 0.024).name = `tunnel_chainage_bolt_${pbi++}`;
  }
  grp.add(pg);

  grp.traverse((o) => { _sr(o); });
  return grp;
}


// =========================================================================
// R30 PILLAR 2A: CONTROL ROOM 1986 OVERHEAD SMOKED-ACRYLIC RED 7-SEGMENT LED
// GRID TELEMETRY SCOREBOARD (<= 240 tris, <= +1 ctrl_indoor DC, 0 spawn DCs!)
// =========================================================================
export const CTRL_GRID_SCOREBOARD_SPEC = {
  id: 'ctrl_grid_scoreboard',
  zone: 'controlRoom',
  x: 0.0,
  y: 7.36,
  z: -21.42,
  width: 2.72,
  height: 0.38,
  depth: 0.14,
  ceilingY: 7.92,
  wallFaceZ: -21.60,
  batchBucket: 'ctrl_indoor',
  headerText: CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC.headerText,
  materialSpec: CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC,
};

export function createControlGridScoreboard(seed = 2243) {
  const S = CTRL_GRID_SCOREBOARD_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z);
  grp.name = S.id;

  const staticGrp = _g();
  staticGrp.name = 'ctrl_grid_scoreboard_housing_grp';
  staticGrp.userData.batchBucket = 'ctrl_indoor';
  _sr(staticGrp);

  const bodyM = _mkM(0x222a33, 0.56, 0.72);
  const alumM = _mkM(0x525c66, 0.62, 0.58);
  const galvM = _mkM(0x5e6b78, 0.54, 0.72);
  const ventM = _mkM(0x14191f, 0.86, 0.08);

  // 1. Matte dark-slate sheet-steel enclosure (2.72 x 0.38 x 0.14m)
  ap(staticGrp, _bx(S.width, S.height, S.depth), bodyM, 0, 0, 0).name = 'ctrl_grid_scoreboard_housing';
  // 2. Beveled brushed-aluminum front bezel perimeter frame (top/bottom/left/right)
  const bz = S.depth * 0.5 + 0.008;
  ap(staticGrp, _bx(S.width + 0.02, 0.028, 0.018), alumM, 0, S.height * 0.5 - 0.012, bz).name = 'ctrl_grid_scoreboard_bezel_top';
  ap(staticGrp, _bx(S.width + 0.02, 0.028, 0.018), alumM, 0, -S.height * 0.5 + 0.012, bz).name = 'ctrl_grid_scoreboard_bezel_bot';
  ap(staticGrp, _bx(0.032, S.height - 0.04, 0.018), alumM, -S.width * 0.5 + 0.012, 0, bz).name = 'ctrl_grid_scoreboard_bezel_left';
  ap(staticGrp, _bx(0.032, S.height - 0.04, 0.018), alumM, S.width * 0.5 - 0.012, 0, bz).name = 'ctrl_grid_scoreboard_bezel_right';
  // 3. Twin top galvanized suspension hanger struts bolted up to acoustic ceiling grid (y=7.92)
  const hangH = Math.max(0.10, S.ceilingY - (S.y + S.height * 0.5));
  for (const [hx, tag] of [[-1.06, 'w'], [1.06, 'e']]) {
    ap(staticGrp, _bx(0.036, hangH, 0.036), galvM, hx, S.height * 0.5 + hangH * 0.5, 0).name = `ctrl_grid_scoreboard_hanger_${tag}`;
    ap(staticGrp, _bx(0.11, 0.016, 0.11), galvM, hx, S.height * 0.5 + hangH - 0.008, 0).name = `ctrl_grid_scoreboard_ceiling_plate_${tag}`;
  }
  // 4. Rear armored power conduit stub into north wall (z=-21.60) + wall flange collar
  const condLen = Math.max(0.06, (S.z - S.depth * 0.5) - S.wallFaceZ);
  ap(staticGrp, _cy(0.020, 0.020, condLen, 6, true, 'x'), galvM, 0.62, 0.02, -S.depth * 0.5 - condLen * 0.5).name = 'ctrl_grid_scoreboard_conduit';
  ap(staticGrp, _bx(0.072, 0.072, 0.016), bodyM, 0.62, 0.02, S.wallFaceZ - S.z + 0.008).name = 'ctrl_grid_scoreboard_wall_flange';
  // 5. Subtle ventilation louver slots along top flange
  const ventG = _bx(0.24, 0.010, 0.056);
  for (let vi = 0; vi < 5; vi += 1) {
    ap(staticGrp, ventG, ventM, -0.84 + vi * 0.42, S.height * 0.5 + 0.005, 0).name = `ctrl_grid_scoreboard_vent_${vi}`;
  }
  grp.add(staticGrp);

  // 6. Recessed live anti-glare smoked-acrylic 7-segment LED face plane (absorbs ~95% room light, non-blooming <= 0.62!)
  const display = createControlGridScoreboardDisplay(seed);
  const MS = CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC;
  const faceMat = _sm({
    color: MS.color,
    map: display.texture,
    emissive: 0xffffff,
    emissiveMap: display.texture,
    emissiveIntensity: MS.onlineEmissiveIntensity,
    roughness: MS.roughness,
    metalness: MS.metalness,
    envMapIntensity: MS.envMapIntensity,
  });
  faceMat.userData.dynamicMat = true;
  _sr(faceMat);
  const faceMesh = _m(_pl(S.width - 0.10, S.height - 0.065), faceMat);
  faceMesh.name = 'ctrl_grid_scoreboard_face';
  _ps(faceMesh, 0, 0, S.depth * 0.5 + 0.004);
  faceMesh.userData.dynamicMat = true;
  faceMesh.userData.dynamic = true;
  faceMesh.userData.ctrlInteriorDynamic = true;
  _sr(faceMesh);
  grp.add(faceMesh);

  grp.display = display;
  grp.faceMesh = faceMesh;
  grp.mat = faceMat;
  grp.dynamicRoots = [faceMesh];
  grp.userData.scoreboard = { display, faceMesh, mat: faceMat };
  return grp;
}

// =========================================================================
// R30 PILLAR 2B: DAM CREST WEATHERED CAST-BRONZE SURVEY BENCHMARK MONUMENT
// ("EL +1,472.00M") & BRUSHED 316SS SAFETY-CHAIN STANCHION GUARD (<= 420 tris, <= +1 DC, 0 spawn DCs!)
// =========================================================================
export const DAM_SURVEY_BENCHMARK_SPEC = {
  id: 'dam_survey_benchmark',
  zone: 'damCrest',
  x: -24.75,
  y: 10.0,
  z: -47.20,
  rotY: 0.42,
  width: 0.36,
  height: 0.28,
  depth: 0.36,
  medallionRadius: 0.115,
  elevationText: DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.elevationText,
  benchmarkCode: DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.benchmarkCode,
  nameplateText: DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.nameplateText,
  materialSpec: DAM_SURVEY_BENCHMARK_MATERIAL_SPEC,
};

export const DAM_SAFETY_CHAIN_SPEC = {
  id: 'dam_safety_chain_guard',
  zone: 'damCrest',
  x: -27.20,
  y: 10.0,
  z: -47.25,
  span: 1.56,
  postHeight: 0.96,
  postRadius: 0.034,
  baseRadius: 0.102,
  chainRuns: 2,
  postW: { x: -27.98, y: 10.0, z: -47.25 },
  postE: { x: -26.42, y: 10.0, z: -47.25 },
  tagText: DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.safetyTagText,
};

export function createDamBenchmarkAndSafetyChain(seed = 2251, rectShadowMat = null) {
  const BM = DAM_SURVEY_BENCHMARK_SPEC, SC = DAM_SAFETY_CHAIN_SPEC, ap = addPart;
  const grp = _g();
  grp.name = 'dam_benchmark_and_safety_chain_r30';

  const concreteM = _mkM(0x465260, 0.88, 0.06);
  const ss316M = _mkM(0xb8c4d0, 0.32, 0.88);
  const darkSteelM = _mkM(0x28323c, 0.46, 0.74);
  const bronzeM = _mkM(0x9a7a42, DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.roughness, DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.metalness);
  const atlasTex = createDamSurveyBenchmarkTexture(seed);
  const atlasM = _sm({
    color: 0xffffff,
    map: atlasTex.map,
    roughness: DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.roughness,
    metalness: DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.metalness,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });
  _sr(atlasM);

  // 1. Weathered Cast-Bronze Elevation Survey Benchmark Monument (seated dead-flush minY = 10.000!)
  const bm = _ps(_g(), BM.x, BM.y, BM.z);
  bm.name = BM.id;
  bm.rotation.y = BM.rotY;
  ap(bm, _bx(BM.width, 0.24, BM.depth), concreteM, 0, 0.12, 0).name = 'dam_benchmark_plinth';
  ap(bm, _bx(0.32, 0.04, 0.32), concreteM, 0, 0.26, 0).name = 'dam_benchmark_cap';
  ap(bm, _cy(BM.medallionRadius, BM.medallionRadius + 0.009, 0.014, 12, true), bronzeM, 0, 0.287, 0).name = 'dam_benchmark_collar';
  const notchG = new THREE.ConeGeometry(0.010, 0.010, 3, 1, true);
  for (let ni = 0; ni < 3; ni += 1) {
    const a = ni * (_PI * 2 / 3) - _PI * 0.5;
    ap(bm, notchG, darkSteelM, Math.cos(a) * (BM.medallionRadius + 0.004), 0.289, Math.sin(a) * (BM.medallionRadius + 0.004)).name = `dam_benchmark_notch_${ni}`;
  }
  const medG = _remapUvRect(_ci(BM.medallionRadius, 12), 0.02, 0.48, 0.04, 0.96);
  medG.rotateX(-_PI * 0.5);
  ap(bm, medG, atlasM, 0, 0.295, 0).name = 'dam_benchmark_medallion';
  ap(bm, _bx(0.24, 0.11, 0.012), bronzeM, 0, 0.135, 0.184).name = 'dam_benchmark_plaque_frame';
  ap(bm, _remapUvRect(_pl(0.22, 0.095), 0.51, 0.99, 0.52, 0.98), atlasM, 0, 0.135, 0.191).name = 'dam_benchmark_nameplate';
  if (rectShadowMat) bm.add(createContactShadowMesh(0.56, 0.56, 0.012, 0, 0, rectShadowMat));
  grp.add(bm);

  // 2. Brushed 316SS Spillway Safety-Chain Stanchion Guard (twin posts, 4-bolt baseplates, 2 catenary chains, hanging tag!)
  const sc = _ps(_g(), SC.x, SC.y, SC.z);
  sc.name = SC.id;
  const halfSpan = SC.span * 0.5;
  const baseG = _createLeanCapFrustumGeo(0.094, SC.baseRadius, 0.018, 8);
  const boltG = new THREE.ConeGeometry(0.009, 0.016, 3, 1, true);
  const postG = _cy(0.032, SC.postRadius, 0.916, 8, true);
  const capG = _createLeanCapFrustumGeo(0.016, 0.035, 0.026, 6);
  const eyeG = _cy(0.014, 0.014, 0.018, 4, true, 'x');
  for (const [sx, tag] of [[-1, 'w'], [1, 'e']]) {
    const px = sx * halfSpan;
    ap(sc, baseG, ss316M, px, 0.009, 0).name = `dam_chain_baseplate_${tag}`;
    for (let bi = 0; bi < 4; bi += 1) {
      const a = _PI * 0.25 + bi * _PI * 0.5;
      ap(sc, boltG, darkSteelM, px + Math.cos(a) * 0.072, 0.024, Math.sin(a) * 0.072).name = `dam_chain_bolt_${tag}_${bi}`;
    }
    ap(sc, postG, ss316M, px, 0.476, 0).name = `dam_chain_post_${tag}`;
    ap(sc, capG, ss316M, px, 0.947, 0).name = `dam_chain_cap_${tag}`;
    ap(sc, eyeG, darkSteelM, px - sx * 0.042, 0.88, 0).name = `dam_chain_eye_upper_${tag}`;
    ap(sc, eyeG, darkSteelM, px - sx * 0.042, 0.46, 0).name = `dam_chain_eye_lower_${tag}`;
  }
  const upperChainCurve = _crv([_v3(-halfSpan + 0.04, 0.88, 0), _v3(-0.36, 0.79, 0), _v3(0, 0.76, 0), _v3(0.36, 0.79, 0), _v3(halfSpan - 0.04, 0.88, 0)]);
  const lowerChainCurve = _crv([_v3(-halfSpan + 0.04, 0.46, 0), _v3(-0.36, 0.40, 0), _v3(0, 0.38, 0), _v3(0.36, 0.40, 0), _v3(halfSpan - 0.04, 0.46, 0)]);
  ap(sc, _tub(upperChainCurve, 6, 0.011, 4, false), ss316M, 0, 0, 0).name = 'dam_chain_upper';
  ap(sc, _tub(lowerChainCurve, 6, 0.010, 4, false), darkSteelM, 0, 0, 0).name = 'dam_chain_lower';
  // High-contrast yellow/black aluminum hanging warning tag ("SPILLWAY EDGE · 注意临水")
  ap(sc, _bx(0.014, 0.036, 0.014), ss316M, 0, 0.742, 0).name = 'dam_chain_tag_clip';
  ap(sc, _bx(0.24, 0.13, 0.008), darkSteelM, 0, 0.662, 0).name = 'dam_chain_tag_plate';
  ap(sc, _remapUvRect(_pl(0.23, 0.12), 0.51, 0.99, 0.02, 0.48), atlasM, 0, 0.662, 0.005).name = 'dam_chain_tag_face_f';
  ap(sc, _remapUvRect(_pl(0.23, 0.12), 0.51, 0.99, 0.02, 0.48), atlasM, 0, 0.662, -0.005, 0, _PI).name = 'dam_chain_tag_face_b';
  grp.add(sc);

  grp.traverse((o) => { _sr(o); });
  grp.userData.atlasTex = atlasTex;
  return grp;
}

// =========================================================================
// R31 PILLAR 2A: ZONE A NFPA 15 115kV TRANSFORMER DELUGE WATER-SPRAY
// FIRE-PROTECTION RING PIPING & MANUAL DELUGE VALVE STATION (<= 420 tris, +0 DC!)
// =========================================================================
export const TRANSFORMER_DELUGE_RING_SPEC = {
  id: 'transformer_a2_deluge_ring',
  zone: 'zoneA',
  transformerId: 'transformer_a2',
  centerX: -41.50,
  centerZ: 11.25,
  floorY: 4.0,
  ringY: 6.38,
  minX: -43.76,
  maxX: -39.24,
  minZ: 9.24,
  maxZ: 13.26,
  pipeRadius: 0.034,
  stanchionCount: 4,
  stanchionPositions: [
    { id: 'nw', x: -43.25, z: 9.24 },
    { id: 'ne', x: -39.75, z: 9.24 },
    { id: 'sw', x: -43.25, z: 13.26 },
    { id: 'se', x: -39.75, z: 13.26 },
  ],
  nozzleCount: 8,
  nozzleAngleDeg: 35,
  valveStation: {
    id: 'deluge_valve_station',
    x: -44.00,
    y: 4.0,
    z: 13.54,
    valveY: 5.10,
    tripLeverY: 5.38,
    drainY: 4.42,
  },
  materialSpec: DELUGE_RING_MATERIAL_SPEC,
};

export function createTransformerDelugeRing(seed = 2263, roundShadowMat = null) {
  void seed;
  const S = TRANSFORMER_DELUGE_RING_SPEC, MS = DELUGE_RING_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id;
  const galvM = _mkM(MS.galvColor, MS.galvRoughness, MS.galvMetalness);
  const brassM = _mkM(MS.brassColor, MS.brassRoughness, MS.brassMetalness);
  const redM = _mkM(MS.redValveColor, MS.redValveRoughness, MS.redValveMetalness);
  const yellowM = _mkM(0xdca91e, 0.44, 0.22);

  // 1. Horizontal Galvanized Perimeter Spray-Ring Manifold + 8 Solid Brass HVWS Open-Orifice Nozzles (~35 deg inward!)
  const ringGrp = _g(); ringGrp.name = 'deluge_spray_ring_manifold';
  const nsG = _cy(S.pipeRadius, S.pipeRadius, S.maxX - S.minX + S.pipeRadius * 2, 4, true, 'z');
  const ewG = _cy(S.pipeRadius, S.pipeRadius, S.maxZ - S.minZ, 4, true, 'x');
  for (const [nm, g, x, z] of [
    ['n', nsG, S.centerX, S.minZ], ['s', nsG, S.centerX, S.maxZ],
    ['w', ewG, S.minX, S.centerZ], ['e', ewG, S.maxX, S.centerZ],
  ]) ap(ringGrp, g, galvM, x, S.ringY, z).name = `deluge_ring_pipe_${nm}`;

  const nozBodyG = _cy(0.022, 0.022, 0.054, 5, true), nozConeG = new THREE.ConeGeometry(0.038, 0.052, 5, 1, true);
  const cT = Math.cos(0.61), sT = -Math.sin(0.61);
  for (const [tag, nx, nz, ix, iz] of [
    ['s0', -42.45, S.maxZ, 0, -1], ['s1', -40.55, S.maxZ, 0, -1],
    ['n0', -42.45, S.minZ, 0, 1], ['n1', -40.55, S.minZ, 0, 1],
    ['w0', S.minX, 10.45, 1, 0], ['w1', S.minX, 12.05, 1, 0],
    ['e0', S.maxX, 10.45, -1, 0], ['e1', S.maxX, 12.05, -1, 0],
  ]) {
    const ng = _ps(_g(), nx + ix * 0.048, S.ringY - 0.022, nz + iz * 0.048);
    ng.name = `deluge_hvws_nozzle_${tag}`;
    ng.quaternion.setFromUnitVectors(_UP, _v3(ix * cT, sT, iz * cT).normalize());
    ap(ng, nozBodyG, brassM, 0, -0.022, 0);
    ap(ng, nozConeG, brassM, 0, 0.028, 0, _PI);
    ringGrp.add(ng);
  }
  grp.add(ringGrp);

  // 2. 4 Bolted Galvanized Support Stanchions dead-flush at minY = 4.000
  const stGrp = _g(); stGrp.name = 'deluge_support_stanchions';
  const padH = 0.024, postH = S.ringY - S.floorY - padH;
  const bpG = _createLeanCapFrustumGeo(0.082, 0.092, padH, 4), ptG = _cy(0.026, 0.026, postH, 4, true), clG = _cy(0.044, 0.044, 0.056, 3, true);
  for (const sp of S.stanchionPositions) {
    ap(stGrp, bpG, galvM, sp.x, S.floorY + padH * 0.5, sp.z).name = `deluge_stanchion_${sp.id}`;
    ap(stGrp, ptG, galvM, sp.x, S.floorY + padH + postH * 0.5, sp.z);
    ap(stGrp, clG, galvM, sp.x, S.ringY, sp.z);
  }
  grp.add(stGrp);

  // 3. Manual Emergency Deluge Supply Riser & Indicating Control Valve Station (SW corner)
  const V = S.valveStation, vg = _ps(_g(), V.x, V.y, V.z); vg.name = V.id;
  const flH = 0.026, riserH = S.ringY - V.y - flH, vy = V.valveY - V.y, dy = V.drainY - V.y;
  ap(vg, _createLeanCapFrustumGeo(0.11, 0.132, flH, 6), redM, 0, flH * 0.5, 0).name = 'deluge_riser_flange';
  const studG = new THREE.ConeGeometry(0.011, 0.018, 3, 1, true);
  for (let bi = 0; bi < 4; bi += 1) {
    const a = _PI * 0.25 + bi * _PI * 0.5;
    ap(vg, studG, galvM, Math.cos(a) * 0.095, flH + 0.009, Math.sin(a) * 0.095);
  }
  const spokeG = _cy(0.008, 0.008, 0.196, 3, true);
  for (const [nm, g, mt, x, y, z, rx = 0, ry = 0, rz = 0] of [
    ['deluge_supply_riser', _cy(0.046, 0.046, riserH, 6, true), redM, 0, flH + riserH * 0.5, 0],
    ['deluge_diaphragm_body', _cy(0.088, 0.088, 0.24, 6, true), redM, 0, vy, 0],
    ['', _cy(0.062, 0.062, 0.14, 4, true), redM, -0.065, vy, 0.035],
    ['', _cy(0.014, 0.014, 0.095, 4, true, 'x'), brassM, 0, vy, 0.095],
    ['deluge_handwheel_rim', _tor(0.102, 0.014, 3, 6), redM, 0, vy, 0.142],
    ['', spokeG, redM, 0, vy, 0.142],
    ['', spokeG, redM, 0, vy, 0.142, 0, 0, _PI * 0.5],
    ['deluge_manual_trip_lever', _bx(0.16, 0.022, 0.022), yellowM, 0.095, V.tripLeverY - V.y, 0.035, 0, 0, 0.28],
    ['deluge_brass_drain_cock', _cy(0.014, 0.014, 0.10, 4, true, 'z'), brassM, 0.072, dy, 0.02],
    ['', _cy(0.008, 0.008, 0.072, 3, true), brassM, 0.108, dy + 0.022, 0.02, 0, 0, 0.35],
  ]) { const m = ap(vg, g, mt, x, y, z, rx, ry, rz); if (nm) m.name = nm; }
  if (roundShadowMat) vg.add(createContactShadowMesh(0.42, 0.42, 0, 0, 0, roundShadowMat));
  grp.add(vg);

  const pTop = _v3(V.x, S.ringY, V.z), pSw = _v3(S.minX, S.ringY, S.maxZ), bD = _v3().subVectors(pSw, pTop);
  const br = _m(_cy(0.036, 0.036, bD.length(), 4, true), galvM);
  br.name = 'deluge_overhead_supply_header';
  br.position.copy(pTop).add(pSw).multiplyScalar(0.5);
  br.quaternion.setFromUnitVectors(_UP, bD.normalize());
  ringGrp.add(br);
  grp.traverse((o) => { _sr(o); });
  return grp;
}

// =========================================================================
// R31 PILLAR 2B: ZONE B VERTICAL ASME SECTION VIII COMPRESSED-AIR RECEIVER TANK
// & SPRING-RETRACTABLE PNEUMATIC AIR HOSE REEL (<= 440 tris, <= +1 DC, 0 spawn DCs!)
// =========================================================================
export const PUMP_AIR_RECEIVER_SPEC = {
  id: 'zone_b_air_receiver_station',
  zone: 'zoneB',
  x: 49.55,
  y: 0.0,
  z: -0.80,
  rotY: -0.46,
  tankRadius: 0.27,
  tankHeight: 1.68,
  tripodLegCount: 3,
  hoseReelOffsetLocal: { x: 0.42, y: 0.86, z: 0.02 },
  materialSpec: AIR_RECEIVER_PLATE_MATERIAL_SPEC,
};

export function createPumpAirReceiverStation(seed = 2261, roundShadowMat = null) {
  const S = PUMP_AIR_RECEIVER_SPEC, MS = AIR_RECEIVER_PLATE_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY;
  const enamelM = _mkM(MS.vesselColor, MS.vesselRoughness, MS.vesselMetalness);
  const darkM = _mkM(0x242c34, 0.44, 0.78);
  const brassM = _mkM(0xb89242, 0.34, 0.86);
  const rubM = _mkM(0x161b21, 0.86, 0.06);
  const hoseM = _mkM(0xdca91e, 0.76, 0.06);
  const atlasTex = createAirReceiverPlateTexture(seed);
  const atlasM = _sm({ color: 0xffffff, map: atlasTex.map, roughness: MS.roughness, metalness: MS.metalness, emissive: 0x000000, emissiveIntensity: 0 });
  _sr(atlasM);

  const r = S.tankRadius, seamG = _cy(r + 0.005, r + 0.005, 0.016, 8, true);
  ap(grp, _lth([_v2(0.001, 0.24), _v2(r * 0.72, 0.27), _v2(r, 0.36), _v2(r, 1.44), _v2(r * 0.72, 1.53), _v2(0.001, 1.56)], 8), enamelM, 0, 0, 0).name = 'air_receiver_tank_body';
  const footG = _createLeanCapFrustumGeo(0.054, 0.064, 0.020, 4), legG = _bx(0.044, 0.36, 0.044);
  for (let li = 0; li < S.tripodLegCount; li += 1) {
    const a = li * (_PI * 2 / 3) + _PI / 6, fx = Math.cos(a) * 0.235, fz = Math.sin(a) * 0.235;
    ap(grp, footG, darkM, fx, 0.010, fz).name = `air_receiver_footplate_${li}`;
    ap(grp, legG, enamelM, fx * 0.96, 0.195, fz * 0.96, 0, -a);
  }
  for (const [nm, g, mt, x, y, z, rx = 0, ry = 0, rz = 0] of [
    ['air_receiver_weld_seam_bot', seamG, darkM, 0, 0.40, 0],
    ['air_receiver_weld_seam_top', seamG, darkM, 0, 1.40, 0],
    ['', _bx(0.205, 0.112, 0.014), darkM, 0, 1.06, r + 0.006],
    ['air_receiver_nameplate_face', _remapUvRect(_pl(0.192, 0.100), 0.02, 0.98, 0.51, 0.99), atlasM, 0, 1.06, r + 0.014],
    ['air_receiver_relief_valve', _cy(0.022, 0.026, 0.096, 5, true), brassM, 0, 1.605, 0],
    ['', _cy(0.014, 0.014, 0.054, 4, true, 'z'), brassM, 0.032, 1.618, 0],
    ['air_receiver_relief_pullring', _tor(0.022, 0.004, 3, 4), brassM, 0, 1.672, 0],
    ['', _cy(0.010, 0.010, 0.088, 4, true, 'z'), brassM, -0.235, 1.24, 0.145],
    ['', _cy(0.010, 0.010, 0.105, 4, true), brassM, -0.275, 1.29, 0.145],
    ['air_receiver_gauge_housing', _cy(0.064, 0.064, 0.030, 8, true, 'x'), darkM, -0.275, 1.385, 0.152],
    ['', _ci(0.064, 8), darkM, -0.275, 1.385, 0.137, 0, _PI],
    ['air_receiver_gauge_face', _remapUvRect(_ci(0.058, 8), 0.273, 0.727, 0.023, 0.477), atlasM, -0.275, 1.385, 0.168],
    ['air_receiver_drain_cock', _cy(0.014, 0.014, 0.095, 4, true), brassM, 0, 0.195, 0],
    ['', _cy(0.008, 0.008, 0.076, 3, true, 'z'), brassM, 0.022, 0.155, 0.018],
  ]) { const m = ap(grp, g, mt, x, y, z, rx, ry, rz); if (nm) m.name = nm; }

  const H = S.hoseReelOffsetLocal, rg = _ps(_g(), H.x, 0, H.z); rg.name = 'air_receiver_hose_reel_station';
  const flRimG = _cy(0.168, 0.168, 0.012, 7, true, 'x'), flCapG = _ci(0.168, 7);
  for (const [nm, g, mt, x, y, z, rx = 0, ry = 0, rz = 0] of [
    ['hose_reel_stand_footplate', _createLeanCapFrustumGeo(0.105, 0.120, 0.020, 4), darkM, 0, 0.010, 0],
    ['', _bx(0.050, 0.86, 0.050), darkM, 0, 0.45, 0],
    ['', _bx(0.22, 0.036, 0.036), darkM, -0.14, 0.72, 0],
    ['', _cy(0.013, 0.013, 0.24, 4, true, 'z'), rubM, -0.14, 0.82, 0.04],
    ['hose_reel_flange_back', flRimG, darkM, 0, H.y, -0.058],
    ['hose_reel_flange_front', flRimG, darkM, 0, H.y, 0.058],
    ['', flCapG, darkM, 0, H.y, -0.064, 0, _PI],
    ['', flCapG, darkM, 0, H.y, 0.064],
    ['hose_reel_coiled_hose', _cy(0.138, 0.138, 0.104, 7, true, 'x'), hoseM, 0, H.y, 0],
    ['', _cy(0.014, 0.014, 0.28, 4, true), hoseM, 0.125, H.y - 0.18, 0.02, 0, 0, -0.10],
    ['hose_reel_bumper_stop', _createLeanCapFrustumGeo(0.022, 0.022, 0.040, 4), rubM, 0.140, H.y - 0.30, 0.02],
    ['hose_reel_brass_coupler', _cy(0.013, 0.017, 0.046, 5, true), brassM, 0.142, H.y - 0.345, 0.02],
  ]) { const m = ap(rg, g, mt, x, y, z, rx, ry, rz); if (nm) m.name = nm; }
  grp.add(rg);
  if (roundShadowMat) grp.add(createContactShadowMesh(1.18, 0.78, 0, 0.16, 0, roundShadowMat));
  grp.traverse((o) => { _sr(o); });
  grp.userData.atlasTex = atlasTex;
  return grp;
}

// =========================================================================
// R32 PILLAR 2A: CONTROL ROOM 1986 VIBRATING FIRE/TRIP ALARM BELL + WIRE GUARD
// CAGE & PERFORATED STEEL OFFICE WASTEBASKET W/ GREEN-BAR PRINTOUTS (<= 340 tris, +0 DC!)
// =========================================================================
export const CTRL_ALARM_BELL_SPEC = {
  id: 'ctrl_vibrating_alarm_bell',
  zone: 'controlRoom',
  x: -3.45,
  y: 6.96,
  z: -21.55,
  wallFaceZ: -21.60,
  ceilingY: 7.92,
  gongRadius: 0.145,
  batchBucket: 'ctrl_indoor',
  materialSpec: ALARM_BELL_WASTEBASKET_MATERIAL_SPEC,
};

export const CTRL_WASTEBASKET_SPEC = {
  id: 'ctrl_desk_wastebasket',
  zone: 'controlRoom',
  x: 3.80,
  y: 4.0,
  z: -17.10,
  height: 0.34,
  topRadius: 0.155,
  bottomRadius: 0.115,
  paperBallCount: 3,
  batchBucket: 'ctrl_indoor',
  materialSpec: ALARM_BELL_WASTEBASKET_MATERIAL_SPEC,
};

export function createControlBellAndWastebasket(rectShadowMat = null) {
  const B = CTRL_ALARM_BELL_SPEC, W = CTRL_WASTEBASKET_SPEC, MS = ALARM_BELL_WASTEBASKET_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = 'ctrl_bell_and_wastebasket_r32'; grp.userData.batchBucket = 'ctrl_indoor';
  const redM = _mkM(MS.bellEnamelColor, MS.bellEnamelRoughness, MS.bellEnamelMetalness);
  const emtM = _mkM(MS.emtSteelColor, MS.emtSteelRoughness, MS.emtSteelMetalness);
  const ssM = _mkM(0xb6c0c8, 0.30, 0.88);
  const binM = _mkM(MS.wastebasketColor, MS.wastebasketRoughness, MS.wastebasketMetalness);
  const darkM = _mkM(0x181e26, 0.86, 0.08);
  const papM = _sm({ color: MS.greenBarPaperColor, roughness: MS.greenBarPaperRoughness, metalness: MS.greenBarPaperMetalness, emissive: 0x000000, emissiveIntensity: 0 });
  const papM2 = _sm({ color: 0xc2dec4, roughness: MS.greenBarPaperRoughness, metalness: MS.greenBarPaperMetalness, emissive: 0x000000, emissiveIntensity: 0 });

  // 1. 1986 Edwards Adaptabel Wall-Mounted Vibrating Fire/Trip Alarm Bell + Wire Guard Dome Cage (flush at z = -21.60!)
  const bg = _ps(_g(), B.x, B.y, B.wallFaceZ); bg.name = B.id;
  const gongG = _lth([_v2(B.gongRadius, 0), _v2(0.136, 0.028), _v2(0.096, 0.056), _v2(0.018, 0.066)], 8);
  gongG.rotateX(_PI * 0.5);
  const capG = _createLeanCapFrustumGeo(0.015, 0.018, 0.014, 6); capG.rotateX(_PI * 0.5);
  const archG = _tor(0.156, 0.0045, 3, 4, _PI); archG.scale(1, 0.72, 1);
  const condH = B.ceilingY - (B.y + 0.08);
  for (const [nm, g, mt, x, y, z, rx = 0, ry = 0, rz = 0] of [
    ['ctrl_alarm_bell_backbox', _bx(0.16, 0.16, 0.056), binM, 0, 0, 0.028],
    ['ctrl_alarm_bell_gong', gongG, redM, 0, 0, 0.056],
    ['ctrl_alarm_bell_cap_nut', capG, ssM, 0, 0, 0.125],
    ['ctrl_alarm_bell_striker', _bx(0.036, 0.052, 0.036), binM, 0, -0.148, 0.056],
    ['', _cy(0.010, 0.010, 0.022, 4, true), ssM, 0, -0.165, 0.068],
    ['ctrl_alarm_bell_wire_ring', _cy(0.158, 0.158, 0.010, 8, true, 'x'), emtM, 0, 0, 0.058],
    ['ctrl_alarm_bell_wire_cage_h', archG, emtM, 0, 0, 0.058, _PI * 0.5],
    ['ctrl_alarm_bell_wire_cage_v', archG, emtM, 0, 0, 0.058, _PI * 0.5, _PI * 0.5],
    ['', _cy(0.056, 0.056, 0.008, 6, true, 'x'), emtM, 0, 0, 0.152],
    ['ctrl_alarm_bell_conduit', _cy(0.012, 0.012, condH, 4, true), emtM, 0, 0.08 + condH * 0.5, 0.024],
    ['', _cy(0.017, 0.017, 0.024, 4, true), emtM, 0, 0.092, 0.024],
  ]) { const m = ap(bg, g, mt, x, y, z, rx, ry, rz); if (nm) m.name = nm; }
  grp.add(bg);

  // 2. 1986 Tapered Perforated Steel Office Wastebasket + 3 Crumpled Matte Green-Bar Printouts (flush minY = 4.000!)
  const wg = _ps(_g(), W.x, W.y, W.z); wg.name = W.id;
  for (const [nm, g, mt, x, y, z, rx = 0] of [
    ['ctrl_wastebasket_foot', _cy(0.112, W.bottomRadius, 0.016, 8, true), binM, 0, 0.008, 0],
    ['ctrl_wastebasket_body', _cy(W.topRadius, W.bottomRadius, W.height - 0.012, 10, true), binM, 0, 0.008 + (W.height - 0.012) * 0.5, 0],
    ['ctrl_wastebasket_rim', _cy(W.topRadius + 0.005, W.topRadius + 0.005, 0.014, 10, true), emtM, 0, W.height - 0.007, 0],
    ['ctrl_wastebasket_liner', _ci(0.140, 8), darkM, 0, 0.245, 0, -_PI * 0.5],
  ]) ap(wg, g, mt, x, y, z, rx).name = nm;
  const ballG = new THREE.IcosahedronGeometry(0.062, 0);
  for (const [bi, bx, by, bz, sx, sy, sz, rx, ry, mt] of [
    [0, -0.042, 0.305, 0.028, 1.15, 0.88, 0.96, 0.4, 0.7, papM],
    [1, 0.048, 0.322, -0.024, 0.95, 1.08, 0.88, 1.1, 0.3, papM2],
    [2, 0.006, 0.348, 0.036, 0.88, 0.82, 1.04, 0.8, 1.6, papM],
  ]) {
    const bm = ap(wg, ballG, mt, bx, by, bz, rx, ry);
    bm.scale.set(sx, sy, sz);
    bm.name = `ctrl_wastebasket_paper_${bi}`;
  }
  if (rectShadowMat) wg.add(createContactShadowMesh(0.42, 0.42, 0, 0, 0, rectShadowMat));
  grp.add(wg);
  grp.traverse((o) => { _sr(o); });
  return grp;
}

// =========================================================================
// R32 PILLAR 2B: DAM CREST PORTABLE 316-STAINLESS STEEL SPILLWAY MAINTENANCE
// DAVIT CRANE (<= 360 tris, +0 DC after static batching, 0 spawn DCs!)
// =========================================================================
export const DAM_DAVIT_CRANE_SPEC = {
  id: 'dam_davit_crane',
  zone: 'damCrest',
  x: 6.25,
  y: 10.0,
  z: -43.95,
  rotY: 1.15,
  mastHeight: 1.72,
  boomAngleDeg: 42,
  boomReach: 1.05,
  hookMinY: 10.88,
  materialSpec: DAM_DAVIT_MATERIAL_SPEC,
};

export function createDamDavitCrane(roundShadowMat = null) {
  const S = DAM_DAVIT_CRANE_SPEC, MS = DAM_DAVIT_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY;
  const ssM = _mkM(MS.ss316Color, MS.ss316Roughness, MS.ss316Metalness);
  const darkM = _mkM(MS.darkSteelColor, MS.darkSteelRoughness, MS.darkSteelMetalness);
  const wireM = _mkM(MS.wireRopeColor, MS.wireRopeRoughness, MS.wireRopeMetalness);
  const brassM = _mkM(MS.brassPinColor, MS.brassPinRoughness, MS.brassPinMetalness);

  // 1. Flush Bolted 4-Bolt Stainless Deck Socket Sleeve (minY = 10.000!) + 316SS Swivel Mast
  const studG = new THREE.ConeGeometry(0.011, 0.018, 3, 1, true);
  ap(grp, _createLeanCapFrustumGeo(0.142, 0.154, 0.022, 6), ssM, 0, 0.011, 0).name = 'davit_socket_flange';
  for (let bi = 0; bi < 4; bi += 1) {
    const a = _PI * 0.25 + bi * _PI * 0.5;
    ap(grp, studG, darkM, Math.cos(a) * 0.112, 0.031, Math.sin(a) * 0.112).name = `davit_anchor_bolt_${bi}`;
  }
  ap(grp, _cy(0.068, 0.072, 0.18, 6, true), ssM, 0, 0.112, 0).name = 'davit_socket_sleeve';
  ap(grp, _cy(0.009, 0.009, 0.168, 4, true, 'x'), brassM, 0, 0.155, 0).name = 'davit_retention_pin';
  ap(grp, _cy(0.048, 0.052, S.mastHeight, 6, true), ssM, 0, 0.02 + S.mastHeight * 0.5, 0).name = 'davit_swivel_mast';
  ap(grp, _ci(0.048, 6), ssM, 0, 0.02 + S.mastHeight, 0, -_PI * 0.5);

  // 2. 42-deg Angled Gusseted Boom Arm (~1.05m reach) + Welded Triangular Gusset + Tip Sheave Clevis
  const bRad = (S.boomAngleDeg * _PI) / 180, reach = S.boomReach;
  const bY0 = 1.66, bY1 = bY0 + reach * Math.tan(bRad);
  const boomBar = _addBar(grp, _v3(0, bY0, 0), _v3(reach, bY1, 0), 0.068, ssM);
  boomBar.name = 'davit_boom_arm';
  // Welded triangular stiffener gusset prism (4 tris)
  const gPos = new Float32Array([
    0.04, 1.32, 0.008, 0.38, 1.98, 0.008, 0.04, 1.66, 0.008,
    0.04, 1.32, -0.008, 0.04, 1.66, -0.008, 0.38, 1.98, -0.008,
    0.04, 1.32, 0.008, 0.04, 1.32, -0.008, 0.38, 1.98, -0.008,
    0.04, 1.32, 0.008, 0.38, 1.98, -0.008, 0.38, 1.98, 0.008,
  ]);
  const gusGeo = new THREE.BufferGeometry();
  gusGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  gusGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(24), 2));
  gusGeo.computeVertexNormals();
  ap(grp, gusGeo, ssM, 0, 0, 0).name = 'davit_boom_gusset';
  ap(grp, _bx(0.14, 0.13, 0.012), ssM, reach, bY1, 0.030).name = 'davit_sheave_clevis_l';
  ap(grp, _bx(0.14, 0.13, 0.012), ssM, reach, bY1, -0.030).name = 'davit_sheave_clevis_r';

  // 3. Side-Mounted Manual Gear-Brake Hand-Crank Winch + Top Boom Sheave + Tensioned Hoist Cable + Ball & Hook!
  const wx = -0.11, wy = 1.08;
  for (const [nm, g, mt, x, y, z, rx = 0, ry = 0, rz = 0] of [
    ['davit_winch_frame', _bx(0.15, 0.18, 0.13), ssM, wx, wy, 0],
    ['davit_winch_gear', _cy(0.084, 0.084, 0.016, 6, false, 'x'), darkM, wx - 0.02, wy, 0.072],
    ['davit_winch_drum', _cy(0.054, 0.054, 0.102, 6, true, 'x'), wireM, wx, wy, 0],
    ['davit_winch_crank', _bx(0.020, 0.19, 0.014), ssM, wx - 0.02, wy + 0.08, 0.088, 0, 0, -0.35],
    ['davit_winch_grip', _cy(0.014, 0.014, 0.090, 5, true, 'x'), darkM, wx + 0.015, wy + 0.165, 0.132],
    ['davit_top_sheave', _cy(0.064, 0.064, 0.026, 6, false, 'x'), darkM, reach, bY1, 0],
    ['davit_cable_drop', _cy(0.007, 0.007, bY1 - 1.16, 4, true), wireM, reach, (bY1 + 1.16) * 0.5, 0],
    ['davit_overhaul_ball', _sp(0.062, 6, 4), darkM, reach, 1.12, 0],
    ['davit_hook_shank', _cy(0.011, 0.011, 0.046, 4, true), ssM, reach, 1.045, 0],
    ['davit_load_hook', _tor(0.050, 0.011, 3, 5, _PI * 1.35), ssM, reach, 0.960, 0, 0, 0, _PI * 0.85],
    ['davit_hook_latch', _bx(0.010, 0.060, 0.008), brassM, reach + 0.026, 0.992, 0, 0, 0, 0.42],
  ]) { const m = ap(grp, g, mt, x, y, z, rx, ry, rz); if (nm) m.name = nm; }
  const cP0 = _v3(wx, wy + 0.05, 0), cP1 = _v3(reach, bY1 + 0.058, 0), cD = _v3().subVectors(cP1, cP0);
  const boomCable = _m(_cy(0.007, 0.007, cD.length(), 4, true), wireM);
  boomCable.name = 'davit_cable_boom';
  boomCable.position.copy(cP0).add(cP1).multiplyScalar(0.5);
  boomCable.quaternion.setFromUnitVectors(_UP, cD.normalize());
  grp.add(boomCable);
  if (roundShadowMat) grp.add(createContactShadowMesh(0.46, 0.46, 0, 0, 0, roundShadowMat));
  grp.traverse((o) => { _sr(o); });
  return grp;
}

// R33 Pillar 2A: Dam Crest Live Storm-Wind Animated FAA 5-Band Striped Windsock Mast (<= 320 tris, <= +1 dyn DC, 0 spawn DCs!)
export const DAM_WINDSOCK_MAST_SPEC = {
  id: 'dam_windsock_mast', zone: 'damCrest', x: 7.4, y: 15.0, z: -53.2,
  parapetTopY: 15.0, mastHeight: 2.65, sockLength: 1.32, throatRadius: 0.24, tailRadius: 0.11,
  capLightEmissiveIntensity: 0.45, materialSpec: WINDSOCK_STRIPE_MATERIAL_SPEC,
};

export function computeWindsockPose(timeSeconds = 0, windGust = 0.55, frozen = false) {
  if (frozen) return { swivelYaw: 0.14, liftPitch: -0.14, tailWavePhase: 0.85, extensionScale: 0.94 };
  const t = Math.max(0, +timeSeconds || 0);
  const rg = windGust && typeof windGust === 'object' ? windGust.strength : windGust;
  const g = Math.max(0, Math.min(1, Number.isFinite(+rg) ? +rg : 0.55));
  return {
    swivelYaw: +(0.12 + Math.sin(t * 0.52) * (0.12 + g * 0.14) + Math.cos(t * 1.15) * 0.04 * g).toFixed(4),
    liftPitch: +(-0.52 + g * 0.46 + Math.sin(t * 3.6) * (0.02 + g * 0.03)).toFixed(4),
    tailWavePhase: +((t * (4.4 + g * 5.2)) % (Math.PI * 2)).toFixed(4),
    extensionScale: +(0.80 + g * 0.21 + Math.sin(t * 6.8) * (0.012 + g * 0.018)).toFixed(4),
  };
}

export function createDamWindsockMast(seed = 2273) {
  const S = DAM_WINDSOCK_MAST_SPEC, MS = WINDSOCK_STRIPE_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id;
  const galvM = _mkM(0x7b8894, 0.52, 0.70), dkM = _mkM(0x45515c, 0.52, 0.70), ssM = _mkM(0xaab6c2, 0.30, 0.86);
  const capM = _sm({ color: 0xa81c18, emissive: 0x8c1612, emissiveIntensity: S.capLightEmissiveIntensity, roughness: 0.28, metalness: 0.14 });
  const sockTex = createWindsockStripeTexture(seed);
  const sockM = _sm({ color: 0xffffff, map: sockTex.map, roughness: MS.roughness, metalness: MS.metalness, emissive: 0, emissiveIntensity: 0, side: THREE.DoubleSide });

  const bG = new THREE.ConeGeometry(0.012, 0.024, 4, 1, true), wp = 'windsock_';
  let bi = 0;
  for (const bx of [-0.13, 0.13]) for (const bz of [-0.13, 0.13]) ap(grp, bG, ssM, bx, 0.038, bz).name = `${wp}anchor_bolt_${bi++}`;
  for (const [nm, g, mt, x, y, z] of [
    [`${wp}baseplate`, _bx(0.36, 0.026, 0.36), dkM, 0, 0.013, 0],
    [`${wp}mast_lower`, _cy(0.044, 0.056, 1.28, 6, true), galvM, 0, 0.666, 0],
    [`${wp}tilt_collar`, _cy(0.064, 0.064, 0.10, 6), dkM, 0, 1.31, 0],
    [`${wp}tilt_hinge`, _bx(0.09, 0.13, 0.04), dkM, 0.05, 1.31, 0],
    [`${wp}mast_upper`, _cy(0.032, 0.044, 1.32, 6, true), galvM, 0, 2.01, 0],
    [`${wp}guy_collar`, _cy(0.046, 0.046, 0.06, 6, true), dkM, 0, 2.06, 0],
    [`${wp}cap_stem`, _cy(0.014, 0.018, 0.07, 5, true), ssM, 0, 2.685, 0],
    ['dam_windsock_cap_light', new THREE.IcosahedronGeometry(0.036, 0), capM, 0, 2.75, 0],
  ]) ap(grp, g, mt, x, y, z).name = nm;

  const hG = _ps(_g(), 0, 2.35, 0); hG.rotation.y = 0.14; hG.name = `${wp}swivel_head`;
  const spG = _cy(0.006, 0.006, S.throatRadius * 2, 3, true);
  for (const [nm, g, x, rx, ry, rz] of [
    ['swivel_bearing', _cy(0.038, 0.038, 0.09, 6, true), 0, 0, 0, 0],
    ['standoff_arm', _cy(0.010, 0.010, 0.24, 4, true), 0.14, 0, 0, _PI * 0.5],
    ['throat_hoop', _tor(S.throatRadius, 0.008, 3, 8), 0.26, 0, _PI * 0.5, 0],
    ['throat_spoke_v', spG, 0.26, 0, 0, 0],
    ['throat_spoke_h', spG, 0.26, _PI * 0.5, 0, 0],
  ]) ap(hG, g, ssM, x, 0, 0, rx, ry, rz).name = wp + nm;
  grp.add(hG);

  const sockPivot = _ps(_g(), 0.26, 0, 0); sockPivot.name = 'dam_windsock_cone_pivot'; sockPivot.userData.dynamic = true;
  const sockGeo = new THREE.CylinderGeometry(S.tailRadius, S.throatRadius, S.sockLength, 10, 4, true);
  sockGeo.translate(0, S.sockLength * 0.5, 0); sockGeo.rotateZ(-_PI * 0.5);
  const rest = new Float32Array(sockGeo.attributes.position.array);
  const sockMesh = _m(sockGeo, sockM); sockMesh.name = 'dam_windsock_cone'; sockMesh.userData.dynamic = true;
  sockPivot.add(sockMesh); hG.add(sockPivot);

  const updateWindsock = (t, wg, frz = false) => {
    const p = computeWindsockPose(t, wg, frz);
    sockPivot.rotation.set(0, p.swivelYaw - 0.14, p.liftPitch);
    sockPivot.scale.set(p.extensionScale, 1, 1);
    const pos = sockGeo.attributes.position, a = pos.array;
    for (let i = 0; i < a.length; i += 3) {
      const rx = rest[i], tn = Math.max(0, rx / S.sockLength), w = tn * tn;
      a[i] = rx;
      a[i + 1] = rest[i + 1] + Math.sin(p.tailWavePhase - tn * 5.2) * 0.055 * w;
      a[i + 2] = rest[i + 2] + Math.cos(p.tailWavePhase * 0.85 - tn * 4.4) * 0.072 * w;
    }
    pos.needsUpdate = true;
    return (grp.userData.lastPose = p);
  };
  updateWindsock(8.4, 0.55, true);
  Object.assign(grp.userData, { sockPivot, sockMesh, sockTex, updateWindsock });
  grp.traverse(_sr);
  return grp;
}

// R33 Pillar 2B: Spawn Tunnel Expansion-Joint Cover Plate & NEMA 4 Cast-Iron Pull Box (<= 340 tris, +0 DCs!)
export const TUNNEL_EXPANSION_JOINT_SPEC = {
  id: 'tunnel_expansion_joint_plate', zone: 'tunnel', x: -1.75, y: 2.25, z: 52.783,
  wallFaceZ: 52.80, width: 0.24, height: 4.50, thickness: 0.018, boltCount: 12,
};

export const TUNNEL_NEMA4_PULLBOX_SPEC = {
  id: 'tunnel_nema4_pull_box', zone: 'tunnel', x: -3.20, y: 1.08, z: 52.725,
  wallFaceZ: 52.80, width: 0.34, height: 0.34, depth: 0.15, coverScrewCount: 8, brassGlandCount: 2, conduitDropCount: 2,
};

export function createTunnelJointAndPullBox() {
  const J = TUNNEL_EXPANSION_JOINT_SPEC, P = TUNNEL_NEMA4_PULLBOX_SPEC, ap = addPart;
  const grp = _g(); grp.name = 'tunnel_joint_and_pullbox_r33';
  const galvM = _mkM(0x748596, 0.40, 0.80), ironM = _mkM(0x36414d, 0.40, 0.80);
  const neoM = _mkM(0x161b22, 0.90, 0.08), ssM = _mkM(0xaab6c2, 0.30, 0.86), brM = _mkM(0xc99c4a, 0.30, 0.86);
  const mkStud = (r, h) => { const g = new THREE.ConeGeometry(r, h, 4, 1, true); g.rotateX(-_PI * 0.5); return g; };

  const jg = _ps(_g(), J.x, 0, J.wallFaceZ); jg.name = J.id;
  ap(jg, _bx(J.width + 0.02, J.height, 0.008), neoM, 0, J.height * 0.5, -0.004).name = 'tunnel_joint_neoprene_backing';
  ap(jg, _bx(J.width, J.height, J.thickness), galvM, 0, J.height * 0.5, -0.008 - J.thickness * 0.5).name = 'tunnel_joint_galv_plate';
  const jBG = mkStud(0.011, 0.012), jWG = _pl(0.028, 0.028); jWG.rotateY(_PI);
  for (let r = 0, i = 0; r < 6; r += 1) for (const bx of [-0.082, 0.082]) {
    ap(jg, jWG, ssM, bx, 0.35 + r * 0.75, -0.027);
    ap(jg, jBG, ssM, bx, 0.35 + r * 0.75, -0.032).name = `tunnel_joint_bolt_${i++}`;
  }

  const pg = _ps(_g(), P.x, P.y, P.wallFaceZ); pg.name = P.id;
  const tp = 'tunnel_pullbox_';
  for (const [nm, w, h, d, mt, z] of [
    ['body', P.width, P.height, P.depth, ironM, -P.depth * 0.5],
    ['gasket', P.width + 0.008, P.height + 0.008, 0.008, neoM, -P.depth - 0.004],
    ['cover', P.width + 0.014, P.height + 0.014, 0.014, ironM, -P.depth - 0.015],
  ]) ap(pg, _bx(w, h, d), mt, 0, 0, z).name = tp + nm;
  const lG = _bx(0.044, 0.044, 0.020), lBG = mkStud(0.008, 0.012), sG = mkStud(0.007, 0.010);
  let li = 0;
  for (const lx of [-0.184, 0.184]) for (const ly of [-0.145, 0.145]) {
    ap(pg, lG, ironM, lx, ly, -0.010).name = `${tp}lug_${li}`;
    ap(pg, lBG, ssM, lx, ly, -0.024).name = `${tp}wedge_${li++}`;
  }
  [[-1, 1], [0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0]].forEach(([sx, sy], si) => {
    ap(pg, sG, ssM, sx * 0.148, sy * 0.148, -P.depth - 0.026).name = `${tp}screw_${si}`;
  });
  const dL = P.y - P.height * 0.5, gG = _cy(0.018, 0.016, 0.036, 5, true), cG = _cy(0.014, 0.014, dL, 5, true), clG = _bx(0.056, 0.022, 0.036);
  [-0.068, 0.068].forEach((cx, ci) => {
    ap(pg, gG, brM, cx, -P.height * 0.5 - 0.018, -0.070).name = `${tp}gland_${ci}`;
    ap(pg, cG, galvM, cx, -P.height * 0.5 - dL * 0.5, -0.070).name = `${tp}conduit_${ci}`;
    ap(pg, clG, ironM, cx, -P.height * 0.5 - dL * 0.55, -0.052).name = `${tp}clamp_${ci}`;
  });
  grp.add(jg, pg); grp.traverse(_sr);
  return grp;
}

// R34 Pillar 2A: Zone A Substation IEC 61230 Wall-Mounted Grounding Hot-Stick Rack (<= 320 tris, +0 DCs!)
export const HOT_STICK_RACK_SPEC = {
  id: 'zone_a_hot_stick_rack', zone: 'zoneA',
  x: -36.25, y: 5.55, z: 16.80, wallFaceZ: 16.80,
  width: 1.92, height: 0.62, depth: 0.16,
  stickCount: 3, stickLength: 1.85,
  materialSpec: HOT_STICK_RACK_MATERIAL_SPEC,
};

export function createSubstationHotStickRack() {
  const S = HOT_STICK_RACK_SPEC, MS = HOT_STICK_RACK_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.wallFaceZ); grp.name = S.id;
  const galvM = _mkM(MS.galvColor, MS.galvRoughness, MS.galvMetalness);
  const frpM = _mkM(MS.frpColor, MS.frpRoughness, MS.frpMetalness);
  const clampM = _mkM(MS.clampColor, MS.clampRoughness, MS.clampMetalness);
  const copM = _mkM(MS.copperColor, MS.copperRoughness, MS.copperMetalness);
  const gripM = _mkM(MS.gripColor, MS.gripRoughness, MS.gripMetalness);

  const rG = _bx(0.056, 0.58, 0.032), bG = new THREE.ConeGeometry(0.011, 0.014, 4, 1, true); bG.rotateX(_PI * 0.5);
  const jArmG = _cy(0.010, 0.010, 0.095, 3, true, 'x'), jLipG = new THREE.ConeGeometry(0.011, 0.032, 3, 1, true);
  const frpG = _cy(0.016, 0.016, 1.44, 5, true, 'z'), grpG = _cy(0.020, 0.020, 0.265, 5, true, 'z');
  const grdG = _cy(0.026, 0.026, 0.016, 4, true, 'z'), cBodG = _bx(0.105, 0.024, 0.026);
  const cJawG = _cy(0.010, 0.014, 0.085, 4, true, 'z'), tBltG = _cy(0.005, 0.005, 0.042, 3, true);
  let bi = 0, ji = 0;
  for (const [rx, tag] of [[-0.56, 'l'], [0.56, 'r']]) {
    ap(grp, rG, galvM, rx, 0.01, 0.016).name = `hot_stick_rail_${tag}`;
    for (const by of [-0.24, 0.24]) ap(grp, bG, clampM, rx, by, 0.036).name = `hot_stick_anchor_${bi++}`;
  }
  [0.23, 0.08, -0.07].forEach((sy, si) => {
    for (const rx of [-0.56, 0.56]) {
      ap(grp, jArmG, galvM, rx, sy - 0.020, 0.078).name = `hot_stick_jhook_${ji}`;
      ap(grp, jLipG, galvM, rx, sy - 0.004, 0.124).name = `hot_stick_jlip_${ji++}`;
    }
    ap(grp, frpG, frpM, 0.06, sy, 0.094).name = `hot_stick_frp_${si}`;
    ap(grp, grpG, gripM, -0.792, sy, 0.094).name = `hot_stick_grip_${si}`;
    ap(grp, grdG, gripM, -0.655, sy, 0.094).name = `hot_stick_guard_${si}`;
    ap(grp, cBodG, clampM, 0.835, sy, 0.094).name = `hot_stick_clamp_body_${si}`;
    ap(grp, cJawG, clampM, 0.910, sy + 0.020, 0.094, 0, 0, -0.36).name = `hot_stick_clamp_jaw_${si}`;
    ap(grp, tBltG, clampM, 0.858, sy - 0.026, 0.094).name = `hot_stick_clamp_tbolt_${si}`;
  });
  ap(grp, _cy(0.010, 0.010, 0.11, 4, true, 'x'), galvM, 0, -0.15, 0.055).name = 'hot_stick_cable_peg';
  ap(grp, _tor(0.086, 0.013, 3, 8), copM, 0, -0.205, 0.074).name = 'hot_stick_copper_lead';
  grp.traverse(_sr);
  return grp;
}

// R34 Pillar 2B: Zone B Portable Safety-Yellow Dual-Head Halogen Tripod Worklight (<= 380 tris, <= +1 local DC, 0 spawn DCs!)
export const PUMP_TRIPOD_WORKLIGHT_SPEC = {
  id: 'zone_b_tripod_worklight', zone: 'zoneB',
  x: 36.82, y: 0.0, z: 7.12, rotY: 0.58,
  totalHeight: 1.62, legCount: 3, legSpreadRadius: 0.33, headCount: 2,
  liveEmissiveIntensity: WORKLIGHT_TRIPOD_MATERIAL_SPEC.lensLiveEmissiveIntensity,
  cutEmissiveIntensity: WORKLIGHT_TRIPOD_MATERIAL_SPEC.lensCutEmissiveIntensity,
  materialSpec: WORKLIGHT_TRIPOD_MATERIAL_SPEC,
};

export function createPumpTripodWorklight(roundShadowMat = null) {
  const S = PUMP_TRIPOD_WORKLIGHT_SPEC, MS = WORKLIGHT_TRIPOD_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY;
  const yelM = _mkM(MS.yellowColor, MS.yellowRoughness, MS.yellowMetalness);
  const cageM = _mkM(MS.cageColor, MS.cageRoughness, MS.cageMetalness);
  const rubM = _mkM(MS.rubberColor, MS.rubberRoughness, MS.rubberMetalness);
  const lensM = _sm({
    color: MS.lensLiveColor, emissive: MS.lensEmissive, emissiveIntensity: MS.lensLiveEmissiveIntensity,
    roughness: MS.lensRoughness, metalness: MS.lensMetalness,
  });
  lensM.userData.dynamicMat = true; _sr(lensM);

  const addTube = (p0, p1, r, segs, mt, nm) => {
    const d = _v3().subVectors(p1, p0), m = _m(_cy(r, r, d.length(), segs, true), mt);
    m.position.copy(p0).add(p1).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(_UP, d.normalize());
    m.name = nm; grp.add(m);
  };
  const fpG = _cy(0.022, 0.026, 0.026, 5, true);
  for (let i = 0; i < 3; i += 1) {
    const a = (i * _PI * 2) / 3 + _PI / 6, ca = Math.cos(a), sa = Math.sin(a), r = S.legSpreadRadius;
    ap(grp, fpG, rubM, ca * r, 0.013, sa * r).name = `worklight_footpad_${i}`;
    addTube(_v3(ca * r, 0.020, sa * r), _v3(ca * 0.024, 0.66, sa * 0.024), 0.013, 4, yelM, `worklight_tripod_leg_${i}`);
    addTube(_v3(0, 0.28, 0), _v3(ca * 0.19, 0.30, sa * 0.19), 0.007, 3, cageM, `worklight_truss_strut_${i}`);
  }
  for (const [nm, g, mt, x, y, z] of [
    ['worklight_slider_hub', _cy(0.030, 0.030, 0.055, 5, true), rubM, 0, 0.28, 0],
    ['worklight_apex_hub', _cy(0.032, 0.032, 0.065, 5, true), rubM, 0, 0.66, 0],
    ['worklight_mast_lower', _cy(0.019, 0.019, 0.78, 5, true), yelM, 0, 0.65, 0],
    ['worklight_twist_collar', _cy(0.026, 0.026, 0.068, 5, true), rubM, 0, 1.05, 0],
    ['worklight_mast_upper', _cy(0.014, 0.014, 0.37, 5, true), yelM, 0, 1.235, 0],
    ['worklight_power_cord', _tor(0.072, 0.010, 3, 7), rubM, 0, 0.94, -0.055],
    ['worklight_crossbar_yoke', _bx(0.48, 0.028, 0.034), yelM, 0, 1.42, 0],
    ['worklight_carry_grip', _cy(0.015, 0.015, 0.12, 4, true, 'z'), rubM, 0, 1.472, 0],
    ['worklight_grip_post_l', _cy(0.006, 0.006, 0.052, 3, true), cageM, -0.055, 1.446, 0],
    ['worklight_grip_post_r', _cy(0.006, 0.006, 0.052, 3, true), cageM, 0.055, 1.446, 0],
  ]) ap(grp, g, mt, x, y, z).name = nm;

  const hBodG = _bx(0.180, 0.140, 0.084), hTopG = _bx(0.186, 0.012, 0.028), hBotG = _bx(0.186, 0.012, 0.022);
  const finG = _cy(0.007, 0.007, 0.140, 4, true, 'z'), wHG = _cy(0.004, 0.004, 0.178, 3, true, 'z');
  const wVG = _cy(0.004, 0.004, 0.136, 3, true), brkG = _bx(0.034, 0.060, 0.024), lnsG = _pl(0.162, 0.122);
  for (const [hx, tag] of [[-0.185, 'l'], [0.185, 'r']]) {
    const hd = _ps(_g(), hx, 1.535, 0); hd.rotation.x = 0.16; hd.name = `worklight_head_${tag}`;
    ap(hd, brkG, cageM, 0, -0.088, 0).name = `worklight_bracket_${tag}`;
    ap(hd, hBodG, yelM, 0, 0, 0).name = `worklight_housing_${tag}`;
    ap(hd, hTopG, yelM, 0, 0.072, 0.042).name = `worklight_hood_top_${tag}`;
    ap(hd, hBotG, yelM, 0, -0.072, 0.039).name = `worklight_hood_bot_${tag}`;
    for (const fy of [-0.032, 0.032]) ap(hd, finG, cageM, 0, fy, -0.048);
    ap(hd, wHG, cageM, 0, 0, 0.052).name = `worklight_wire_cage_${tag}`;
    for (const wx of [-0.048, 0.048]) ap(hd, wVG, cageM, wx, 0, 0.052);
    ap(hd, lnsG, lensM, 0, 0, 0.0435).name = `worklight_halogen_lens_${tag}`;
    grp.add(hd);
  }
  if (roundShadowMat) grp.add(createContactShadowMesh(0.76, 0.76, 0, 0, 0, roundShadowMat));
  grp.userData.lensMat = lensM;
  grp.traverse(_sr);
  return grp;
}

const _r35AtlasCache = new Map();
function _getR35Atlas(seed = 2281) {
  if (_r35AtlasCache.has(seed)) return _r35AtlasCache.get(seed);
  const MS = CORNERSTONE_SAFETY_CAN_MATERIAL_SPEC, tex = createCornerstoneAndSafetyCanTexture(seed);
  const mat = _sm({ color: 0xffffff, map: tex.map, roughness: MS.roughness, metalness: MS.metalness, emissive: 0x000000, emissiveIntensity: 0 });
  _sr(mat);
  const entry = { tex, mat };
  _r35AtlasCache.set(seed, entry);
  return entry;
}

// R35 Pillar 2A: Control Room Exterior 1986 Cast-Bronze Dedication Cornerstone Plaque (<= 160 tris, <= +1 local DC, 0 spawn DCs!)
export const CTRL_CORNERSTONE_PLAQUE_SPEC = {
  id: 'ctrl_cornerstone_plaque', zone: 'courtyard',
  x: -2.56, y: 6.34, z: -9.70, wallFaceZ: -9.70,
  width: 0.68, height: 0.42, thickness: 0.028, rosetteCount: 4,
  materialSpec: CORNERSTONE_SAFETY_CAN_MATERIAL_SPEC,
};

export function createControlCornerstonePlaque(seed = 2281) {
  const S = CTRL_CORNERSTONE_PLAQUE_SPEC, MS = CORNERSTONE_SAFETY_CAN_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.wallFaceZ); grp.name = S.id;
  const bronzeM = _mkM(MS.bronzeColor, MS.roughness, MS.metalness);
  const darkBrzM = _mkM(0x4a3820, 0.38, 0.80);
  const atlas = _getR35Atlas(seed);

  ap(grp, _bx(S.width, S.height, 0.016), darkBrzM, 0, 0, 0.008).name = 'ctrl_cornerstone_backing';
  ap(grp, _bx(S.width - 0.024, S.height - 0.024, 0.012), bronzeM, 0, 0, 0.022).name = 'ctrl_cornerstone_tablet';
  ap(grp, _bx(S.width - 0.044, S.height - 0.044, 0.004), darkBrzM, 0, 0, 0.028).name = 'ctrl_cornerstone_bezel';
  ap(grp, _remapUvRect(_pl(S.width - 0.064, S.height - 0.064), 0.01, 0.99, 0.51, 0.99), atlas.mat, 0, 0, 0.0305).name = 'ctrl_cornerstone_face';
  const rosG = _createLeanCapFrustumGeo(0.012, 0.016, 0.009, 6); rosG.rotateX(_PI * 0.5);
  let ri = 0;
  for (const rx of [-0.296, 0.296]) for (const ry of [-0.166, 0.166]) {
    ap(grp, rosG, bronzeM, rx, ry, 0.0325).name = `ctrl_cornerstone_rosette_${ri++}`;
  }
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.mat;
  grp.traverse(_sr);
  return grp;
}

// R35 Pillar 2B: Zone B Justrite OSHA Red Self-Closing Foot-Pedal Oily-Waste Rag Safety Can (<= 280 tris, +0 extra DC beyond shared atlas, 0 spawn DCs!)
export const PUMP_OILY_WASTE_CAN_SPEC = {
  id: 'zone_b_oily_waste_can', zone: 'zoneB',
  x: 47.55, y: 0.0, z: 6.65, rotY: -0.55,
  radius: 0.205, totalHeight: 0.56, lidAngleDeg: 0, ventCount: 6,
  materialSpec: CORNERSTONE_SAFETY_CAN_MATERIAL_SPEC,
};

export function createPumpOilyWasteCan(seed = 2281, roundShadowMat = null) {
  const S = PUMP_OILY_WASTE_CAN_SPEC, MS = CORNERSTONE_SAFETY_CAN_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY;
  const redM = _mkM(MS.canRedColor, MS.canRedRoughness, MS.canRedMetalness);
  const galvM = _mkM(MS.galvColor, 0.44, 0.78);
  const darkM = _mkM(MS.darkSteelColor, 0.46, 0.74);
  const ventM = _mkM(0x10141a, 0.86, 0.06);
  const atlas = _getR35Atlas(seed);

  const ventG = _ci(0.016, 4);
  for (let i = 0; i < S.ventCount; i += 1) {
    const a = (i * _PI * 2) / S.ventCount + _PI / 6;
    ap(grp, ventG, ventM, Math.sin(a) * 0.200, 0.046, Math.cos(a) * 0.200, 0, a).name = `oily_can_vent_${i}`;
  }
  const lidG = _lth([_v2(0.215, 0.484), _v2(0.215, 0.504), _v2(0.135, 0.546), _v2(0.001, 0.560)], 8);
  const lblG = _remapUvRect(new THREE.CylinderGeometry(0.2075, 0.2065, 0.165, 5, 1, true, -0.68, 1.36), 0.02, 0.98, 0.02, 0.48);
  const armG = _cy(0.007, 0.007, 0.135, 4, true, 'x');
  for (const [nm, g, mt, x, y, z, rx = 0, ry = 0, rz = 0] of [
    ['oily_can_base_skirt', _cy(0.194, 0.200, 0.092, 10, true), galvM, 0, 0.046, 0],
    ['oily_can_base_baffle', _ci(0.194, 6), darkM, 0, 0.088, 0, -_PI * 0.5],
    ['oily_can_body', _cy(S.radius, 0.202, 0.393, 10, true), redM, 0, 0.2885, 0],
    ['oily_can_bead_lower', _cy(0.211, 0.211, 0.014, 8, true), redM, 0, 0.178, 0],
    ['oily_can_bead_upper', _cy(0.211, 0.211, 0.014, 8, true), redM, 0, 0.396, 0],
    ['oily_can_top_rim', _cy(0.212, 0.206, 0.016, 8, true), galvM, 0, 0.486, 0],
    ['oily_can_lid', lidG, redM, 0, 0, 0],
    ['oily_can_lid_hinge', _cy(0.012, 0.012, 0.092, 4, true, 'z'), galvM, 0, 0.496, -0.216],
    ['oily_can_treadle_arm_l', armG, galvM, -0.088, 0.038, 0.195],
    ['oily_can_treadle_arm_r', armG, galvM, 0.088, 0.038, 0.195],
    ['oily_can_foot_pedal', _bx(0.205, 0.014, 0.044), darkM, 0, 0.038, 0.258],
    ['oily_can_actuator_rod', _cy(0.007, 0.007, 0.458, 4, true), galvM, 0, 0.266, -0.222],
    ['oily_can_actuator_link', _cy(0.010, 0.010, 0.036, 4, true, 'x'), galvM, 0, 0.496, -0.218],
    ['oily_can_carry_handle', _tor(0.216, 0.007, 3, 4, _PI), galvM, 0, 0.430, 0, -2.15],
    ['oily_waste_can_label', lblG, atlas.mat, 0, 0.286, 0],
  ]) ap(grp, g, mt, x, y, z, rx, ry, rz).name = nm;
  if (roundShadowMat) grp.add(createContactShadowMesh(0.62, 0.62, 0, 0, 0, roundShadowMat));
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.mat;
  grp.traverse(_sr);
  return grp;
}

const _r36AtlasCache = new Map();
function _getR36Atlas(seed = 2291) {
  if (_r36AtlasCache.has(seed)) return _r36AtlasCache.get(seed);
  const MS = GROUND_PIT_LOGBOOK_MATERIAL_SPEC, tex = createGroundPitAndLogbookTexture(seed);
  const mat = _sm({ color: 0xffffff, map: tex.map, roughness: MS.roughness, metalness: MS.metalness, emissive: 0x000000, emissiveIntensity: 0 });
  _sr(mat);
  const e = { tex, mat }; _r36AtlasCache.set(seed, e); return e;
}

export const SUBSTATION_GROUND_PIT_SPEC = {
  id: 'zone_a_ground_pit', zone: 'zoneA', x: -46.85, y: 4.0, z: 3.85, rotY: 0,
  collarSize: 0.50, collarHeight: 0.020, coverSize: 0.36, coverHeight: 0.014,
  boltCount: 4, maxProudHeight: 0.032, materialSpec: GROUND_PIT_LOGBOOK_MATERIAL_SPEC,
};

export function createSubstationGroundPit(seed = 2291) {
  const S = SUBSTATION_GROUND_PIT_SPEC, MS = GROUND_PIT_LOGBOOK_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY;
  const concM = _mkM(MS.concreteColor, 0.88, 0.06), ironM = _mkM(MS.ironColor, MS.roughness, MS.metalness);
  const ssM = _mkM(0xa6b2be, 0.34, 0.86), copM = _mkM(MS.copperColor, 0.36, 0.82), slotM = _mkM(0x10141a, 0.86, 0.06);
  const atlas = _getR36Atlas(seed);
  const sq = (rt, rb, h) => { const g = _createLeanCapFrustumGeo(rt, rb, h, 4); g.rotateY(_PI * 0.25); return g; };
  const faceG = _remapUvRect(_pl(0.348, 0.348), 0.01, 0.99, 0.51, 0.99); faceG.rotateX(-_PI * 0.5);
  const slotG = _pl(0.018, 0.052); slotG.rotateX(-_PI * 0.5);
  const hexG = _createLeanCapFrustumGeo(0.010, 0.012, 0.006, 6), clBoltG = _createLeanCapFrustumGeo(0.009, 0.011, 0.006, 4);
  for (const [nm, g, mt, x, y, z] of [
    ['ground_pit_collar', sq(0.320, 0.3536, 0.020), concM, 0, 0.010, 0],
    ['ground_pit_rim', sq(0.274, 0.274, 0.014), ironM, 0, 0.016, 0],
    ['ground_pit_cover_plate', sq(0.2546, 0.2546, 0.014), ironM, 0, 0.018, 0],
    ['ground_pit_cover_face', faceG, atlas.mat, 0, 0.0258, 0],
    ['ground_pit_slot_l', slotG, slotM, -0.148, 0.0262, 0],
    ['ground_pit_slot_r', slotG, slotM, 0.148, 0.0262, 0],
    ['ground_pit_knockout_slot', _bx(0.064, 0.014, 0.044), slotM, 0, 0.011, -0.228],
    ['ground_pit_earth_tail', _cy(0.008, 0.008, 0.11, 4, true, 'x'), copM, 0, 0.012, -0.265],
    ['ground_pit_rod_clamp', sq(0.024, 0.024, 0.020), ironM, 0, 0.012, -0.278],
    ['ground_pit_clamp_bolt', clBoltG, ssM, 0, 0.025, -0.278],
  ]) ap(grp, g, mt, x, y, z).name = nm;
  let bi = 0;
  for (const bx of [-0.146, 0.146]) for (const bz of [-0.146, 0.146]) ap(grp, hexG, ssM, bx, 0.0285, bz).name = `ground_pit_bolt_${bi++}`;
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.mat; grp.traverse(_sr);
  return grp;
}

export const CTRL_DISPATCH_PHONE_SPEC = {
  id: 'ctrl_dispatch_phone', zone: 'controlRoom', x: -1.14, y: 5.0, z: -18.24, rotY: 0,
  width: 0.22, height: 0.11, depth: 0.21, lineKeyCount: 6, activeHoldEmissiveIntensity: 0,
  materialSpec: GROUND_PIT_LOGBOOK_MATERIAL_SPEC,
};

export const CTRL_SHIFT_LOGBOOK_SPEC = {
  id: 'ctrl_shift_logbook', zone: 'controlRoom', x: 1.12, y: 5.0, z: -17.86, rotY: -0.06,
  width: 0.24, height: 0.026, depth: 0.19, cornerGuardCount: 4, hasFountainPen: true,
  materialSpec: GROUND_PIT_LOGBOOK_MATERIAL_SPEC,
};

const _m0 = (c, r, m) => _sm({ color: c, roughness: r, metalness: m, emissive: 0, emissiveIntensity: 0 });

export function createControlPhoneAndLogbook(seed = 2291) {
  const P = CTRL_DISPATCH_PHONE_SPEC, L = CTRL_SHIFT_LOGBOOK_SPEC, MS = GROUND_PIT_LOGBOOK_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = 'ctrl_phone_and_logbook_r36';
  const bakM = _m0(MS.bakeliteColor, 0.44, 0.14), keyWM = _m0(0xdcdad2, 0.44, 0.10), holdM = _m0(0xe6a832, 0.44, 0.10);
  const rubM = _m0(0x161b21, 0.86, 0.06), redM = _m0(MS.clothRedColor, 0.86, 0.04), papM = _m0(0xd6d1c4, 0.88, 0);
  const brsM = _mkM(MS.brassColor, 0.34, 0.84), atlas = _getR36Atlas(seed);

  const ph = _ps(_g(), P.x, P.y, P.z); ph.name = P.id; ph.rotation.y = P.rotY;
  const cupG = _createLeanCapFrustumGeo(0.020, 0.026, 0.032, 6), keyG = _createLeanCapFrustumGeo(0.0085, 0.0105, 0.010, 4);
  const plgG = new THREE.ConeGeometry(0.006, 0.016, 4, 1, true), cordPts = [];
  for (let i = 0; i <= 7; i += 1) {
    const t = i / 7, a = t * _PI * 5;
    cordPts.push(_v3(-0.114 - Math.sin(t * _PI) * 0.016 + Math.cos(a) * 0.005, 0.042 + (1 - t) * 0.064, 0.072 - t * 0.115));
  }
  for (const [nm, g, mt, x, y, z, rx = 0] of [
    ['ctrl_phone_base', _bx(P.width, 0.056, P.depth), bakM, 0, 0.028, 0],
    ['ctrl_phone_body_slope', _bx(0.214, 0.048, 0.165), bakM, 0, 0.070, -0.014, 0.24],
    ['ctrl_phone_cradle', _bx(0.064, 0.026, 0.178), rubM, -0.060, 0.098, -0.008],
    ['ctrl_phone_plunger_n', plgG, keyWM, -0.060, 0.114, -0.036],
    ['ctrl_phone_plunger_s', plgG, keyWM, -0.060, 0.114, 0.020],
    ['ctrl_phone_handset_bar', _cy(0.013, 0.013, 0.156, 4, true, 'x'), bakM, -0.060, 0.126, -0.008],
    ['ctrl_phone_handset_ear', cupG, bakM, -0.060, 0.116, -0.082],
    ['ctrl_phone_handset_mouth', cupG, bakM, -0.060, 0.116, 0.066],
    ['ctrl_phone_handset_cord', _tub(_crv(cordPts), 7, 0.0052, 3, false), rubM, 0, 0, 0],
    ['ctrl_phone_keypad_bezel', _bx(0.098, 0.012, 0.096), rubM, 0.040, 0.092, -0.008, 0.24],
    ['ctrl_phone_keypad_keys', _bx(0.078, 0.008, 0.078), keyWM, 0.040, 0.099, -0.008, 0.24],
  ]) ap(ph, g, mt, x, y, z, rx).name = nm;
  for (let ki = 0; ki < P.lineKeyCount; ki += 1) ap(ph, keyG, ki ? keyWM : holdM, -0.068 + ki * 0.0272, 0.062, 0.078, 0.22).name = `ctrl_phone_line_key_${ki}`;

  const lb = _ps(_g(), L.x, L.y, L.z); lb.name = L.id; lb.rotation.y = L.rotY;
  const coverG = _remapUvRect(_pl(0.234, 0.184), 0.01, 0.99, 0.01, 0.49); coverG.rotateX(-_PI * 0.5);
  const crnG = _pl(0.018, 0.018); crnG.rotateX(-_PI * 0.5);
  for (const [nm, g, mt, x, y, z] of [
    ['ctrl_logbook_base', _bx(L.width, 0.024, L.depth), rubM, 0, 0.012, 0],
    ['ctrl_logbook_pages', _bx(0.230, 0.020, 0.180), papM, 0.003, 0.032, 0],
    ['ctrl_logbook_spine', _bx(0.028, 0.024, L.depth + 0.002), redM, -0.107, 0.033, 0],
    ['ctrl_logbook_cover_face', coverG, atlas.mat, 0, 0.0455, 0],
  ]) ap(lb, g, mt, x, y, z).name = nm;
  let ci = 0;
  for (const cx of [-0.110, 0.110]) for (const cz of [-0.085, 0.085]) ap(lb, crnG, brsM, cx, 0.0462, cz).name = `ctrl_logbook_corner_${ci++}`;
  const pen = _ps(_g(), 0.018, 0.0505, 0.014); pen.name = 'ctrl_logbook_fountain_pen'; pen.rotation.y = 0.56;
  const clipG = _pl(0.034, 0.004); clipG.rotateX(-_PI * 0.5);
  const nibG = new THREE.ConeGeometry(0.0040, 0.018, 4, 1, true); nibG.rotateZ(-_PI * 0.5);
  ap(pen, _cy(0.0044, 0.0040, 0.118, 4, true, 'z'), bakM, 0, 0, 0).name = 'ctrl_logbook_pen_barrel';
  ap(pen, _cy(0.0052, 0.0052, 0.014, 4, true, 'z'), brsM, -0.016, 0, 0).name = 'ctrl_logbook_pen_band';
  ap(pen, clipG, brsM, -0.038, 0.005, 0).name = 'ctrl_logbook_pen_clip';
  ap(pen, nibG, brsM, 0.068, 0, 0).name = 'ctrl_logbook_pen_nib';
  lb.add(pen); grp.add(ph, lb);
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.mat; grp.traverse(_sr);
  return grp;
}

const _r37AtlasCache = new Map();
function _getR37Atlas(seed = 3701) {
  const k = seed === 3702 || seed === 3703 ? 3701 : seed;
  if (_r37AtlasCache.has(k)) return _r37AtlasCache.get(k);
  const MS = FDC_CAUTION_SIGN_MATERIAL_SPEC, tex = createFdcAndCautionSignTexture(k);
  const mk = (r, m) => _sr(_sm({ color: 0xffffff, map: tex.map, roughness: r, metalness: m, emissive: 0, emissiveIntensity: 0 }));
  const e = { tex, fdcMat: mk(MS.brassRoughness, MS.brassMetalness), signMat: mk(MS.signRoughness, MS.signMetalness) };
  _r37AtlasCache.set(k, e); return e;
}

export const CTRL_FDC_SIAMESE_SPEC = {
  id: 'ctrl_fdc_siamese', zone: 'courtyard', batchBucket: 'courtyard_outdoor',
  x: -7.88, y: 5.18, z: -9.70, wallFaceZ: -9.70,
  escutcheonRadius: 0.15, inletCount: 2, anchorBoltCount: 4, pinLugCountPerInlet: 3,
  materialSpec: FDC_CAUTION_SIGN_MATERIAL_SPEC,
};

export function createControlFdcSiamese(seed = 3702) {
  const S = CTRL_FDC_SIAMESE_SPEC, MS = FDC_CAUTION_SIGN_MATERIAL_SPEC, ap = addPart, C = THREE.ConeGeometry, rx = (g) => { g.rotateX(_PI * 0.5); return g; };
  const grp = _ps(_g(), S.x, S.y, S.wallFaceZ); grp.name = S.id;
  const brM = _m0(MS.brassColor, 0.46, 0.78), bzM = _m0(MS.darkBronzeColor, 0.54, 0.74), ssM = _m0(MS.steelColor, 0.36, 0.84), thM = _m0(MS.tetherColor, 0.52, 0.72), atlas = _getR37Atlas(seed);
  const faceG = _ci(0.144, 10), fuv = faceG.attributes.uv;
  if (fuv) { for (let i = 0; i < fuv.count; i += 1) fuv.setXY(i, 0.5 + (fuv.getX(i) - 0.5) * 0.477, 0.75 + (fuv.getY(i) - 0.5) * 0.477); fuv.needsUpdate = true; }
  const bG = rx(new C(0.0085, 0.009, 6, 1, true)), fp = 'ctrl_fdc_';
  for (const [nm, g, mt, y, z] of [
    ['escutcheon_disc', rx(_createLeanCapFrustumGeo(0.146, S.escutcheonRadius, 0.016, 10)), brM, 0, 0.008],
    ['escutcheon_face', faceG, atlas.fdcMat, 0, 0.0168],
    ['riser_stub', rx(_cy(0.042, 0.046, 0.068, 6, true)), bzM, 0, 0.048],
    ['y_body', rx(_createLeanCapFrustumGeo(0.048, 0.050, 0.058, 6)), brM, 0, 0.096],
    ['clapper_boss', _cy(0.018, 0.020, 0.014, 4, true), bzM, 0.044, 0.096],
  ]) ap(grp, g, mt, 0, y, z).name = fp + nm;
  for (let i = 0; i < 4; i += 1) { const a = _PI * (0.25 + i * 0.5); ap(grp, bG, ssM, Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.0205).name = `${fp}anchor_bolt_${i}`; }
  const brG = rx(_cy(0.036, 0.04, 0.078, 6, true)), swG = rx(_cy(0.043, 0.043, 0.032, 6, true)), lgG = new C(0.0065, 0.015, 4, 1, true);
  const cpG = rx(_createLeanCapFrustumGeo(0.034, 0.042, 0.016, 6)), ntG = rx(new C(0.012, 0.01, 4, 1, true)), chG = rx(_cy(0.0032, 0.0032, 0.096, 3, true));
  for (const [s, tg] of [[-1, 'l'], [1, 'r']]) {
    const inG = _ps(_g(), s * 0.034, -0.004, 0.1); inG.name = `${fp}inlet_${tg}`; inG.rotation.set(0.314, s * 0.628, 0);
    for (const [nm, g, mt, z] of [['branch', brG, brM, 0.038], ['swivel', swG, brM, 0.088], ['cap', cpG, bzM, 0.111], ['cap_nut', ntG, brM, 0.123]]) ap(inG, g, mt, 0, 0, z).name = `${fp}${nm}_${tg}`;
    for (let i = 0; i < 3; i += 1) { const a = (i * _PI * 2) / 3 + _PI * 0.16; ap(inG, lgG, brM, Math.cos(a) * 0.046, Math.sin(a) * 0.046, 0.088, 0, 0, a - _PI * 0.5).name = `${fp}pinlug_${tg}_${i}`; }
    ap(inG, chG, thM, -s * 0.014, -0.036, 0.064, 0.24, -s * 0.22, 0).name = `${fp}chain_${tg}`;
    grp.add(inG);
  }
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.fdcMat; grp.traverse(_sr);
  return grp;
}

export const PLAZA_AFRAME_SIGN_SPEC = {
  id: 'plaza_aframe_caution_sign', zone: 'southPlaza', x: -3.75, y: 0.0, z: 38.65, rotY: 0.28,
  height: 0.64, width: 0.32, footSpread: 0.40, splayDeg: 17, materialSpec: FDC_CAUTION_SIGN_MATERIAL_SPEC,
};
export const COURTYARD_AFRAME_SIGN_SPEC = PLAZA_AFRAME_SIGN_SPEC;

export function createPlazaAframeSign(seed = 3703, rectShadowMat = null) {
  const S = PLAZA_AFRAME_SIGN_SPEC, MS = FDC_CAUTION_SIGN_MATERIAL_SPEC, ap = addPart, p = 'plaza_aframe_';
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY;
  const yM = _m0(MS.signYellowColor, MS.signRoughness, MS.signMetalness), hM = _m0(MS.darkPolymerColor, 0.72, 0.04), fM = _m0(MS.rubberFootColor, 0.84, 0.02);
  const atlas = _getR37Atlas(seed), legG = _bx(S.width, 0.54, 0.020), faceG = _remapUvRect(_pl(0.272, 0.452), 0.04, 0.96, 0.02, 0.48), sp = (S.splayDeg * _PI) / 180;
  for (const [tg, ry] of [['front', 0], ['rear', _PI]]) {
    const sd = _g(), lg = _ps(_g(), 0, 0.278, 0.105); sd.rotation.y = ry; sd.name = `${p}side_${tg}`; lg.rotation.x = -sp;
    ap(lg, legG, yM, 0, 0, 0).name = `${p}leg_${tg}`; _sr(ap(lg, faceG, atlas.signMat, 0, 0, 0.0112)).name = `${p}face_${tg}`;
    sd.add(lg); grp.add(sd);
  }
  const stG = _bx(0.068, 0.072, 0.048), hgG = _cy(0.014, 0.014, 0.052, 5, true, 'z'), ftG = _bx(0.044, 0.016, 0.042);
  for (const [nm, g, mt, x, y, z] of [
    ['handle_stile_l', stG, yM, -0.126, 0.570, 0], ['handle_stile_r', stG, yM, 0.126, 0.570, 0], ['handle_top', _bx(S.width, 0.032, 0.052), yM, 0, 0.624, 0],
    ['hinge_l', hgG, hM, -0.116, 0.540, 0], ['hinge_r', hgG, hM, 0.116, 0.540, 0], ['spreader', _bx(0.024, 0.016, 0.265), hM, 0, 0.20, 0],
  ]) ap(grp, g, mt, x, y, z).name = p + nm;
  for (let i = 0; i < 4; i += 1) ap(grp, ftG, fM, i & 1 ? 0.132 : -0.132, 0.008, i & 2 ? 0.184 : -0.184).name = `${p}foot_${i}`;
  if (rectShadowMat) grp.add(createContactShadowMesh(0.46, 0.52, 0, 0, 0, rectShadowMat));
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.signMat;
  return grp;
}

const _r38AtlasCache = new Map();
function _getR38Atlas(seed = 3801) {
  const k = seed === 3802 || seed === 3803 ? 3801 : seed;
  if (_r38AtlasCache.has(k)) return _r38AtlasCache.get(k);
  const MS = STAIR_SIGN_OIL_WEIR_MATERIAL_SPEC, tex = createStairSignAndOilWeirTexture(k);
  const lumeMat = _sr(_sm({
    color: 0xffffff, map: tex.map, roughness: MS.lumeRoughness, metalness: MS.lumeMetalness,
    emissive: MS.lumeEmissiveColor, emissiveIntensity: MS.lumeEmissiveIntensity,
  }));
  const weirMat = _sr(_sm({
    color: 0xffffff, map: tex.map, roughness: MS.weirRoughness, metalness: MS.weirMetalness,
    emissive: 0, emissiveIntensity: 0,
  }));
  const e = { tex, lumeMat, weirMat };
  _r38AtlasCache.set(k, e);
  return e;
}

export const WEST_STAIR_EGRESS_SPEC = {
  id: 'west_stair_egress_plaques', zone: 'westStairs', batchBucket: 'west_stairs',
  floorSign: {
    id: 'west_stair_floor_sign', wallId: 'west_stairs_wall_e', wallFaceX: -20.80,
    x: -20.80, y: 6.96, z: -25.40, rotY: -_PI * 0.5, width: 0.56, height: 0.38, depth: 0.016, screwCount: 4,
  },
  egressChevron: {
    id: 'west_stair_egress_chevron', wallId: 'west_stairs_wall_w', wallFaceX: -28.00,
    x: -28.00, y: 6.46, z: -24.68, rotY: _PI * 0.5, width: 0.42, height: 0.22, depth: 0.014, rivetCount: 4,
  },
  maxEmissiveIntensity: 0.16, materialSpec: STAIR_SIGN_OIL_WEIR_MATERIAL_SPEC,
};

export function createWestStairEgressPlaques(seed = 3802) {
  const S = WEST_STAIR_EGRESS_SPEC, MS = STAIR_SIGN_OIL_WEIR_MATERIAL_SPEC, ap = addPart, C = THREE.ConeGeometry;
  const grp = _g(); grp.name = S.id;
  const ssM = _m0(MS.steelColor, 0.38, 0.84), alM = _m0(MS.aluminumColor, 0.44, 0.80), frmM = _m0(0x64707c, 0.42, 0.82), atlas = _getR38Atlas(seed);
  const mkPlaque = (D, bpM, rim, fd, fw, fh, u0, u1, fz, fNm, rG, rx, ry, rz) => {
    const g = _ps(_g(), D.x, D.y, D.z), p = `${D.id}_`, hG = _bx(D.width, rim, fd), vG = _bx(rim, D.height - rim * 2, fd);
    g.name = D.id; g.rotation.y = D.rotY; rG.rotateX(_PI * 0.5);
    for (const [nm, geo, mt, x, y, z] of [
      ['backplate', _bx(D.width, D.height, 0.008), bpM, 0, 0, 0.004],
      ['frame_t', hG, frmM, 0, (D.height - rim) * 0.5, 0.008 + fd * 0.5],
      ['frame_b', hG, frmM, 0, -(D.height - rim) * 0.5, 0.008 + fd * 0.5],
      ['frame_l', vG, frmM, -(D.width - rim) * 0.5, 0, 0.008 + fd * 0.5],
      ['frame_r', vG, frmM, (D.width - rim) * 0.5, 0, 0.008 + fd * 0.5],
      ['face', _remapUvRect(_pl(fw, fh), u0, u1, 0.51, 0.99), atlas.lumeMat, 0, 0, fz],
    ]) ap(g, geo, mt, x, y, z).name = p + nm;
    let i = 0;
    for (const sx of [-rx, rx]) for (const sy of [-ry, ry]) ap(g, rG, ssM, sx, sy, rz).name = `${p}${fNm}_${i++}`;
    return g;
  };
  grp.add(
    mkPlaque(S.floorSign, ssM, 0.020, 0.008, 0.516, 0.336, 0.01, 0.49, 0.0102, 'screw', new C(0.0072, 0.0045, 6, 1, true), 0.264, 0.174, 0.0175),
    mkPlaque(S.egressChevron, alM, 0.014, 0.006, 0.390, 0.190, 0.51, 0.99, 0.0098, 'rivet', new C(0.0055, 0.0038, 5, 1, true), 0.198, 0.098, 0.0155)
  );
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.lumeMat; grp.traverse(_sr);
  return grp;
}

export const ZONE_A_OIL_WEIR_SPEC = {
  id: 'zone_a_oil_weir_valve_box', zone: 'zoneA', batchBucket: 'zone_a_outdoor',
  x: -50.15, y: 4.00, z: 6.75, rotY: 0.14,
  collarWidth: 0.58, collarDepth: 0.44, collarHeight: 0.055,
  hingeCount: 2, boltCount: 2, materialSpec: STAIR_SIGN_OIL_WEIR_MATERIAL_SPEC,
};

export function createZoneAOilWeirValveBox(seed = 3803) {
  const S = ZONE_A_OIL_WEIR_SPEC, MS = STAIR_SIGN_OIL_WEIR_MATERIAL_SPEC, ap = addPart, p = 'zone_a_oil_weir_';
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY;
  const concM = _m0(MS.concreteColor, 0.88, 0.06), sumpM = _m0(0x14191e, 0.88, 0.06), ironM = _m0(MS.ironColor, 0.60, 0.72);
  const ssM = _m0(MS.steelColor, 0.38, 0.84), brsM = _m0(MS.brassColor, 0.48, 0.78), atlas = _getR38Atlas(seed);
  const flat = (g) => { g.rotateX(-_PI * 0.5); return g; }, cS = _bx(0.068, S.collarHeight, 0.304), cN = _bx(0.215, S.collarHeight, 0.068);
  const hngG = _cy(0.012, 0.012, 0.058, 5, true, 'z'), boltG = new THREE.ConeGeometry(0.010, 0.008, 5, 1, true);
  for (const [nm, g, mt, x, y, z, rx = 0] of [
    ['collar_s', _bx(S.collarWidth, S.collarHeight, 0.068), concM, 0, 0.0275, 0.186],
    ['collar_w', cS, concM, -0.256, 0.0275, 0], ['collar_e', cS, concM, 0.256, 0.0275, 0],
    ['collar_nw', cN, concM, -0.1825, 0.0275, -0.186], ['collar_ne', cN, concM, 0.1825, 0.0275, -0.186],
    ['sump_floor', flat(_pl(0.45, 0.31)), sumpM, 0, 0.016, 0], ['overflow_lip', _bx(0.148, 0.010, 0.072), ssM, 0, 0.026, -0.190],
    ['lid_plate', _bx(0.464, 0.016, 0.324), ironM, 0, 0.056, 0],
    ['lid_face', flat(_remapUvRect(_pl(0.452, 0.312), 0.01, 0.99, 0.01, 0.49)), atlas.weirMat, 0, 0.0648, 0],
    ['hinge_w', hngG, ironM, -0.145, 0.061, -0.164], ['hinge_e', hngG, ironM, 0.145, 0.061, -0.164],
    ['lift_slot', flat(_pl(0.088, 0.024)), sumpM, 0, 0.0652, 0.122], ['lift_bar', _cy(0.0045, 0.0045, 0.078, 4, true, 'z'), ssM, 0, 0.0665, 0.122],
    ['bolt_0', boltG, ssM, -0.198, 0.068, 0.130], ['bolt_1', boltG, ssM, 0.198, 0.068, 0.130],
    ['hasp_leaf', _bx(0.036, 0.006, 0.052), ssM, 0, 0.067, 0.182], ['hasp_staple', _bx(0.010, 0.024, 0.018), ssM, 0, 0.065, 0.212],
    ['padlock_body', _bx(0.034, 0.038, 0.018), brsM, 0, 0.044, 0.231], ['padlock_shackle', _tor(0.011, 0.0032, 3, 5, _PI), ssM, 0, 0.063, 0.226, 0.36],
  ]) ap(grp, g, mt, x, y, z, rx).name = p + nm;
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.weirMat; grp.traverse(_sr);
  return grp;
}

const _r39AtlasCache = new Map();
function _getR39Atlas(seed = 3901) {
  const k = seed === 3902 || seed === 3903 ? 3901 : seed;
  if (_r39AtlasCache.has(k)) return _r39AtlasCache.get(k);
  const MS = KNOX_BOX_SPILLWAY_TAG_MATERIAL_SPEC, tex = createKnoxBoxAndSpillwayTagTexture(k);
  const mk = (r, m) => _sr(_sm({ color: 0xffffff, map: tex.map, roughness: r, metalness: m, emissive: 0, emissiveIntensity: 0 }));
  const e = { tex, knoxMat: mk(MS.knoxRoughness, MS.knoxMetalness), bayMat: mk(MS.bayRoughness, MS.bayMetalness) };
  _r39AtlasCache.set(k, e);
  return e;
}

export const CTRL_KNOX_BOX_SPEC = {
  id: 'ctrl_knox_box', zone: 'courtyard', batchBucket: 'courtyard_outdoor',
  x: -2.42, y: 5.18, z: -9.70, wallFaceZ: -9.70,
  width: 0.22, height: 0.19, depth: 0.12, conduitTopY: 5.66,
  materialSpec: KNOX_BOX_SPILLWAY_TAG_MATERIAL_SPEC,
};

export function createControlKnoxBox(seed = 3902) {
  const S = CTRL_KNOX_BOX_SPEC, MS = KNOX_BOX_SPILLWAY_TAG_MATERIAL_SPEC, ap = addPart, p = 'ctrl_knox_';
  const grp = _ps(_g(), S.x, S.y, S.wallFaceZ); grp.name = S.id;
  const chM = _m0(MS.charcoalColor, 0.56, 0.64), drM = _m0(0x232931, 0.52, 0.66), gsM = _m0(0x12161b, 0.58, 0.60);
  const ssM = _m0(MS.stainlessColor, 0.34, 0.86), gvM = _m0(MS.galvColor, 0.44, 0.80), atlas = _getR39Atlas(seed);
  for (const [nm, g, mt, x, y, z] of [
    ['flange', _bx(0.244, 0.214, 0.010), chM, 0, 0, 0.005],
    ['body', _bx(S.width, S.height, 0.106), chM, 0, 0, 0.063],
    ['gasket', _bx(0.204, 0.174, 0.006), gsM, 0, 0, 0.112],
    ['door', _bx(0.194, 0.164, 0.014), drM, 0, 0, 0.115],
    ['face', _remapUvRect(_pl(0.184, 0.154), 0.01, 0.99, 0.51, 0.99), atlas.knoxMat, 0, 0, 0.1232],
    ['hinge', _cy(0.009, 0.009, 0.148, 6, true), ssM, -0.105, 0, 0.112],
    ['lock_cover', _bx(0.056, 0.064, 0.007), ssM, 0.036, -0.022, 0.1265],
    ['tamper_eyelet', _bx(0.014, 0.018, 0.012), ssM, 0.068, -0.022, 0.124],
    ['gland', _cy(0.016, 0.018, 0.020, 6, true), gvM, 0, 0.105, 0.076],
    ['conduit_stub', _cy(0.010, 0.010, 0.365, 6, true), gvM, 0, 0.278, 0.076],
    ['saddle_collar', _bx(0.038, 0.044, 0.046), gvM, 0, 0.478, 0.076],
  ]) ap(grp, g, mt, x, y, z).name = p + nm;
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.knoxMat; grp.traverse(_sr);
  return grp;
}

export const DAM_SPILLWAY_RAIL_TAG_SPEC = {
  id: 'dam_spillway_rail_and_bay_tag', zone: 'damCrest', batchBucket: 'dam_crest',
  bayTag: {
    id: 'dam_spillway_bay_tag', wallId: 'dam_bound_w', wallFaceX: -35.80,
    x: -35.80, y: 12.30, z: -45.35, rotY: _PI * 0.5, width: 0.78, height: 0.44, rivetCount: 6,
  },
  parapetRail: {
    id: 'dam_parapet_expansion_rail', parapetId: 'dam_parapet_s_center', topY: 11.300, z: -38.18,
    minX: 12.6, maxX: 19.0, centerX: 15.8, postXs: [12.6, 15.8, 19.0], couplingXs: [14.5, 17.4],
    topRailY: 11.88, midRailY: 11.58,
  },
  materialSpec: KNOX_BOX_SPILLWAY_TAG_MATERIAL_SPEC,
};

export function createDamSpillwayRailAndBayTag(seed = 3903) {
  const S = DAM_SPILLWAY_RAIL_TAG_SPEC, B = S.bayTag, R = S.parapetRail, MS = KNOX_BOX_SPILLWAY_TAG_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id;
  const slM = _m0(MS.slateColor, 0.56, 0.76), gvM = _m0(MS.galvColor, 0.46, 0.80), ssM = _m0(MS.stainlessColor, 0.34, 0.86);
  const cuM = _m0(MS.copperColor, 0.42, 0.82), atlas = _getR39Atlas(seed);

  const tagG = _ps(_g(), B.x, B.y, B.z); tagG.name = B.id; tagG.rotation.y = B.rotY;
  ap(tagG, _bx(B.width, B.height, 0.014), slM, 0, 0, 0.007).name = 'dam_bay_tag_backplate';
  ap(tagG, _remapUvRect(_pl(0.74, 0.40), 0.01, 0.99, 0.01, 0.49), atlas.bayMat, 0, 0, 0.0152).name = 'dam_bay_tag_face';
  const rvG = new THREE.ConeGeometry(0.012, 0.009, 5, 1, true); rvG.rotateX(_PI * 0.5);
  let ri = 0;
  for (const rx of [-0.34, 0, 0.34]) for (const ry of [-0.175, 0.175]) ap(tagG, rvG, ssM, rx, ry, 0.0195).name = `dam_bay_tag_rivet_${ri++}`;

  const rlG = _ps(_g(), R.centerX, R.topY, R.z); rlG.name = R.id;
  const span = R.maxX - R.minX, flG = _bx(0.13, 0.014, 0.13), psG = _cy(0.022, 0.022, 0.610, 5, true);
  const slTopG = _cy(0.032, 0.032, 0.28, 6, true, 'z'), slMidG = _cy(0.028, 0.028, 0.24, 5, true, 'z');
  const setG = new THREE.ConeGeometry(0.009, 0.016, 4, 1, true), jmpG = _tor(0.115, 0.007, 3, 3, _PI);
  R.postXs.forEach((px, i) => {
    const lx = px - R.centerX;
    ap(rlG, flG, gvM, lx, 0.007, 0).name = `dam_rail_flange_${i}`;
    ap(rlG, psG, gvM, lx, 0.310, 0).name = `dam_rail_post_${i}`;
  });
  const topY = R.topRailY - R.topY, midY = R.midRailY - R.topY;
  ap(rlG, _cy(0.021, 0.021, span + 0.04, 6, true, 'z'), gvM, 0, topY, 0).name = 'dam_rail_pipe_top';
  ap(rlG, _cy(0.018, 0.018, span + 0.04, 6, true, 'z'), gvM, 0, midY, 0).name = 'dam_rail_pipe_mid';
  R.couplingXs.forEach((cx, i) => {
    const lx = cx - R.centerX;
    ap(rlG, slTopG, ssM, lx, topY, 0).name = `dam_rail_slip_sleeve_${i}`;
    ap(rlG, slMidG, ssM, lx, midY, 0).name = `dam_rail_mid_sleeve_${i}`;
    ap(rlG, setG, ssM, lx - 0.075, topY + 0.036, 0).name = `dam_rail_setscrew_${i}_a`;
    ap(rlG, setG, ssM, lx + 0.075, topY + 0.036, 0).name = `dam_rail_setscrew_${i}_b`;
    ap(rlG, jmpG, cuM, lx, topY + 0.018, 0).name = `dam_rail_copper_jumper_${i}`;
  });

  grp.add(tagG, rlG);
  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.bayMat; grp.traverse(_sr);
  return grp;
}

const _r40AtlasCache = new Map();
function _getR40Atlas(seed = 4001) {
  const k = seed === 4002 || seed === 4003 ? 4001 : seed;
  if (_r40AtlasCache.has(k)) return _r40AtlasCache.get(k);
  const MS = SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC, tex = createSubstationFinialAndPanalarmTexture(k);
  const plateMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: MS.plateRoughness, metalness: MS.plateMetalness, emissive: 0, emissiveIntensity: 0 }));
  const panalarmMat = _sr(_sm({
    color: 0xffffff, map: tex.map, roughness: MS.panalarmRoughness, metalness: MS.panalarmMetalness,
    envMapIntensity: MS.panalarmEnvMapIntensity, emissive: 0xffffff, emissiveMap: tex.map, emissiveIntensity: MS.panalarmLiveEmissive,
  }));
  panalarmMat.userData.dynamicMat = true;
  const e = { tex, plateMat, panalarmMat };
  _r40AtlasCache.set(k, e);
  return e;
}

export const SUBSTATION_LIGHTNING_FINIAL_SPEC = {
  id: 'substation_lightning_finials', zone: 'zoneA', batchBucket: 'zone_a_outdoor',
  westCol: { x: -55.10, y: 9.52, z: -0.35 }, eastCol: { x: -45.60, y: 9.52, z: -0.35 },
  colTopY: 9.52, finialHeight: 1.85, peakY: 11.37,
  staticWireY: 11.32, staticWireSag: 0.14,
  phaseXs: [-52.95, -50.35, -47.75], busbarY: 10.14, strainCenterZ: 0.88, strainLength: 0.54,
  phasePlate: { x: -45.60, y: 6.25, z: -0.20, wallFaceZ: -0.2075, width: 0.36, height: 0.24 },
  materialSpec: SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC,
};

export function createSubstationLightningFinials(seed = 4002) {
  const S = SUBSTATION_LIGHTNING_FINIAL_SPEC, MS = SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const galvM = _m0(MS.galvColor, 0.44, 0.82), cuM = _m0(MS.copperColor, 0.34, 0.86);
  const porcM = _m0(MS.porcelainColor, 0.22, 0.12), darkM = _m0(0x283340, 0.48, 0.76);
  const atlas = _getR40Atlas(seed);

  // 1. Two tapered galvanized lightning-shield finial masts + copper air-terminal tips + overhead static ground wire
  const flG = _bx(0.32, 0.04, 0.32), mastG = _cy(0.022, 0.052, 1.65, 5, true);
  const tipG = new THREE.ConeGeometry(0.024, 0.16, 5, 1, true);
  for (const [tag, col] of [['w', S.westCol], ['e', S.eastCol]]) {
    ap(grp, flG, darkM, col.x, S.colTopY + 0.02, col.z).name = `substation_finial_flange_${tag}`;
    ap(grp, mastG, galvM, col.x, S.colTopY + 0.865, col.z).name = `substation_finial_mast_${tag}`;
    ap(grp, tipG, cuM, col.x, S.colTopY + 1.77, col.z).name = `substation_finial_tip_${tag}`;
  }
  const wPts = [];
  for (let i = 0; i <= 4; i += 1) {
    const t = i / 4;
    wPts.push(_v3(S.westCol.x + (S.eastCol.x - S.westCol.x) * t, S.staticWireY - Math.sin(t * _PI) * S.staticWireSag, S.westCol.z));
  }
  const wire = _m(_tub(_crv(wPts), 4, 0.012, 3, false), galvM);
  wire.name = 'substation_static_shield_wire';
  grp.add(wire);

  // 2. Three horizontal multi-shed brown-porcelain strain insulator strings with opposing curved galvanized arcing horns
  const coreG = _cy(0.036, 0.036, S.strainLength, 5, true, 'x');
  const shedG = new THREE.ConeGeometry(0.088, 0.046, 5, 1, true); shedG.rotateX(_PI * 0.5);
  const hLineG = _tub(_crv([_v3(0, 0.042, 0.24), _v3(0, 0.125, 0.18), _v3(0, 0.145, 0.09)]), 2, 0.0085, 3, false);
  const hGndG = _tub(_crv([_v3(0, 0.042, -0.24), _v3(0, 0.125, -0.18), _v3(0, 0.145, -0.09)]), 2, 0.0085, 3, false);
  S.phaseXs.forEach((px, pi) => {
    const ph = ['A', 'B', 'C'][pi], sg = _ps(_g(), px, S.busbarY, S.strainCenterZ);
    sg.name = `substation_strain_insulator_${ph}`;
    ap(sg, coreG, porcM, 0, 0, 0).name = `substation_strain_core_${ph}`;
    for (const sz of [-0.14, 0, 0.14]) ap(sg, shedG, porcM, 0, 0, sz);
    ap(sg, hLineG, galvM, 0, 0, 0).name = `substation_arcing_horn_line_${ph}`;
    ap(sg, hGndG, galvM, 0, 0, 0).name = `substation_arcing_horn_gnd_${ph}`;
    grp.add(sg);
  });

  // 3. Weathered safety-yellow/black Phase-ID warning plate bolted dead-flush onto east portal column (emissiveIntensity: 0)
  const P = S.phasePlate, pg = _ps(_g(), P.x, P.y, P.wallFaceZ); pg.name = 'substation_phase_id_plate';
  ap(pg, _bx(P.width, P.height, 0.012), darkM, 0, 0, 0.006).name = 'substation_phase_id_plate_back';
  ap(pg, _remapUvRect(_pl(P.width - 0.02, P.height - 0.02), 0.01, 0.99, 0.01, 0.49), atlas.plateMat, 0, 0, 0.0132).name = 'substation_phase_id_plate_face';
  grp.add(pg);

  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.plateMat; grp.traverse(_sr);
  return grp;
}

export const CTRL_PANALARM_POD_SPEC = {
  id: 'ctrl_panalarm_pod', zone: 'controlRoom', batchBucket: 'ctrl_indoor',
  x: -0.62, y: 5.000, z: -17.76, rotY: 0.16,
  width: 0.25, depth: 0.14, height: 0.105, footCount: 4, buttonCount: 2,
  maxEmissiveIntensity: 0.45, materialSpec: SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC,
};

function _createSlopedBenchboardGeo(w, d, hFront, hBack, topFlat) {
  const hw = w * 0.5, hd = d * 0.5, zCrest = -hd + topFlat;
  // 5-vertex profile in YZ (counter-clockwise from right +X): (hd,0),(hd,hFront),(zCrest,hBack),(-hd,hBack),(-hd,0)
  const pr = [[hd, 0], [hd, hFront], [zCrest, hBack], [-hd, hBack], [-hd, 0]], pos = [];
  const tri = (a, b, c) => pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  for (let i = 1; i < pr.length - 1; i += 1) {
    tri([hw, pr[0][1], pr[0][0]], [hw, pr[i + 1][1], pr[i + 1][0]], [hw, pr[i][1], pr[i][0]]);
    tri([-hw, pr[0][1], pr[0][0]], [-hw, pr[i][1], pr[i][0]], [-hw, pr[i + 1][1], pr[i + 1][0]]);
  }
  for (let i = 0; i < pr.length; i += 1) {
    const [z0, y0] = pr[i], [z1, y1] = pr[(i + 1) % pr.length];
    tri([-hw, y0, z0], [hw, y0, z0], [hw, y1, z1]);
    tri([-hw, y0, z0], [hw, y1, z1], [-hw, y1, z1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export function createControlPanalarmPod(seed = 4003) {
  const S = CTRL_PANALARM_POD_SPEC, MS = SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC, ap = addPart, p = 'ctrl_panalarm_';
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY; grp.userData.batchBucket = S.batchBucket;
  const encM = _m0(MS.enclosureColor, 0.62, 0.42), rubM = _m0(0x11151b, 0.90, 0.04);
  const bezM = _m0(0x9aa6b2, 0.36, 0.84), ambM = _m0(0xd89c28, 0.42, 0.08), grnM = _m0(0x3a946e, 0.42, 0.08);
  const guardM = _sr(_sm({ color: 0xcfe0ec, roughness: 0.28, metalness: 0.05, transparent: true, opacity: 0.36, depthWrite: false, side: THREE.DoubleSide, emissive: 0, emissiveIntensity: 0 }));
  const atlas = _getR40Atlas(seed);

  // 1. Four rubber feet dead-flush at y=5.000 + heavy sloped dark-slate benchboard enclosure (maxY = 5.105)
  const ftG = _cy(0.010, 0.011, 0.006, 4, true);
  let fi = 0;
  for (const fx of [-0.105, 0.105]) for (const fz of [-0.052, 0.052]) ap(grp, ftG, rubM, fx, 0.003, fz).name = `${p}foot_${fi++}`;
  ap(grp, _createSlopedBenchboardGeo(S.width, S.depth, 0.036, 0.099, 0.044), encM, 0, 0.006, 0).name = `${p}enclosure`;
  ap(grp, _bx(S.width + 0.004, 0.008, 0.048), rubM, 0, 0.101, -0.048).name = `${p}top_bezel`;

  // 2. Anti-glare smoked-acrylic 4-window backlit alarm faceplate seated flush along sloped front deck
  const slopeAng = Math.atan2(0.099 - 0.036, S.depth - 0.044);
  const faceMesh = ap(grp, _remapUvRect(_pl(0.228, 0.084), 0.01, 0.99, 0.51, 0.99), atlas.panalarmMat, 0, 0.0745, 0.0245, -(Math.PI * 0.5 - slopeAng));
  faceMesh.name = `${p}faceplate`; faceMesh.userData.ctrlInteriorDynamic = true;

  // 3. Two oil-tight 22mm metal-bezel industrial pushbuttons (ALARM SILENCE amber + RESET green)
  const colG = _cy(0.0115, 0.012, 0.009, 5, true), capG = _createLeanCapFrustumGeo(0.0085, 0.0098, 0.008, 5);
  colG.rotateX(_PI * 0.5); capG.rotateX(_PI * 0.5);
  for (const [tag, bx, mt] of [['silence', -0.052, ambM], ['reset', 0.052, grnM]]) {
    ap(grp, colG, bezM, bx, 0.022, 0.074).name = `${p}btn_bezel_${tag}`;
    ap(grp, capG, mt, bx, 0.022, 0.079).name = `${p}btn_cap_${tag}`;
  }

  // 4. Translucent hinged flip-up acrylic safety guard cover shielding the critical ALARM SILENCE actuator
  const gPivot = _ps(_g(), -0.052, 0.036, 0.072); gPivot.name = `${p}safety_guard`; gPivot.rotation.x = -0.34;
  gPivot.userData.ctrlInteriorDynamic = true;
  ap(gPivot, _cy(0.0028, 0.0028, 0.042, 4, true, 'z'), bezM, 0, 0, 0).name = `${p}guard_hinge`;
  ap(gPivot, _bx(0.040, 0.028, 0.003), guardM, 0, -0.014, 0.020).name = `${p}guard_lid`;
  const sideG = _pl(0.020, 0.028); sideG.rotateY(_PI * 0.5);
  ap(gPivot, sideG, guardM, -0.020, -0.014, 0.010).name = `${p}guard_cheek_l`;
  ap(gPivot, sideG, guardM, 0.020, -0.014, 0.010).name = `${p}guard_cheek_r`;
  grp.add(gPivot);

  // 5. Short shielded rear instrumentation cable stub tucking neatly toward back console loom
  ap(grp, _cy(0.010, 0.011, 0.012, 4, true, 'x'), rubM, 0.06, 0.024, -0.075).name = `${p}cable_grommet`;
  ap(grp, _cy(0.0055, 0.0055, 0.032, 4, true, 'x'), rubM, 0.06, 0.022, -0.094).name = `${p}cable_stub`;

  grp.userData.atlasTex = atlas.tex; grp.userData.panalarmMat = atlas.panalarmMat; grp.traverse(_sr);
  return grp;
}

const _r41AtlasCache = new Map();
function _getR41Atlas(seed = 4101) {
  const k = seed === 4102 || seed === 4103 ? 4101 : seed;
  if (_r41AtlasCache.has(k)) return _r41AtlasCache.get(k);
  const MS = PUMP_STENCIL_BLUEPRINT_ROSTER_MATERIAL_SPEC, tex = createPumpStencilAndBlueprintRosterTexture(k);
  const stencilMat = _sr(_sm({
    color: 0xffffff, map: tex.map, roughness: MS.stencilRoughness, metalness: MS.stencilMetalness,
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    emissive: 0, emissiveIntensity: 0,
  }));
  const rosterMat = _sr(_sm({
    color: 0xffffff, map: tex.map, roughness: MS.rosterRoughness, metalness: MS.rosterMetalness,
    emissive: 0, emissiveIntensity: 0,
  }));
  const e = { tex, stencilMat, rosterMat };
  _r41AtlasCache.set(k, e);
  return e;
}

export const ZONE_B_PUMP_SAMPLER_STENCIL_SPEC = {
  id: 'zone_b_pump_sampler_and_stencil', zone: 'zoneB', batchBucket: 'zone_b_indoor',
  sampler: { id: 'pump_b1_oil_sampler', x: 41.18, y: 1.20, z: 8.757, drumShellZ: 8.757, drumRadius: 0.76, drumCenterY: 1.25, drumCenterZ: 8.0 },
  stencil: { id: 'zone_b_pump_floor_stencil', x: 43.14, y: 0.005, z: 9.82, width: 2.00, depth: 0.48 },
  materialSpec: PUMP_STENCIL_BLUEPRINT_ROSTER_MATERIAL_SPEC,
};

export function createZoneBPumpSamplerAndStencil(seed = 4102) {
  const S = ZONE_B_PUMP_SAMPLER_STENCIL_SPEC, MS = PUMP_STENCIL_BLUEPRINT_ROSTER_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const brzM = _m0(MS.bronzeColor, 0.36, 0.84), brsM = _m0(MS.brassColor, 0.30, 0.88);
  const oilM = _m0(MS.amberOilColor, 0.18, 0.08), redM = _m0(0xb82c24, 0.44, 0.24);
  const galvM = _m0(MS.galvColor, 0.44, 0.80), darkM = _m0(0x202730, 0.68, 0.42);
  const atlas = _getR41Atlas(seed);

  // 1. Brass Oil-Sampling Spigot Petcock & Shielded Pyrex Sight-Glass seated dead-flush on pump_b1 outer drum shell (134 tris)
  const M = S.sampler, sg = _ps(_g(), M.x, M.y, M.z); sg.name = M.id;
  ap(sg, _bx(0.16, 0.16, 0.040), brzM, 0, 0, 0.005).name = 'pump_sampler_flange';
  const boltG = _cy(0.009, 0.009, 0.016, 4, true, 'x');
  let bi = 0;
  for (const bx of [-0.058, 0.058]) for (const by of [-0.058, 0.058]) ap(sg, boltG, brsM, bx, by, 0.028).name = `pump_sampler_bolt_${bi++}`;
  ap(sg, _cy(0.044, 0.044, 0.034, 6, true, 'x'), brsM, 0, 0.022, 0.040).name = 'pump_sampler_guard_ring';
  ap(sg, _ci(0.036, 6), oilM, 0, 0.022, 0.055).name = 'pump_sampler_sight_glass';
  ap(sg, _pl(0.062, 0.005), darkM, 0, 0.024, 0.057).name = 'pump_sampler_oil_level';
  ap(sg, _cy(0.011, 0.011, 0.086, 5, true, 'x'), brsM, 0, -0.044, 0.064).name = 'pump_sampler_petcock_barrel';
  ap(sg, _cy(0.009, 0.007, 0.054, 5, true), brsM, 0, -0.070, 0.102).name = 'pump_sampler_petcock_spout';
  ap(sg, _cy(0.006, 0.006, 0.022, 4, true), brsM, 0, -0.028, 0.082).name = 'pump_sampler_t_stem';
  ap(sg, _bx(0.056, 0.012, 0.012), redM, 0, -0.014, 0.082).name = 'pump_sampler_t_handle';
  ap(sg, _cy(0.034, 0.026, 0.052, 6, true), galvM, 0, -0.148, 0.098).name = 'pump_sampler_drip_cup';
  const cupBotG = _ci(0.026, 6); cupBotG.rotateX(-_PI * 0.5);
  ap(sg, cupBotG, galvM, 0, -0.174, 0.098).name = 'pump_sampler_drip_cup_bot';
  ap(sg, _bx(0.022, 0.068, 0.010), galvM, 0, -0.140, 0.064).name = 'pump_sampler_drip_bracket';
  grp.add(sg);

  // 2. OSHA 1910.22 Weathered Painted Floor Safety-Lane Stencil seated flush at y=0.005 (2 tris, zero z-fighting)
  const T = S.stencil, stG = _remapUvRect(_pl(T.width, T.depth), 0.01, 0.99, 0.51, 0.99);
  stG.rotateX(-_PI * 0.5);
  const stMesh = ap(grp, stG, atlas.stencilMat, T.x, T.y, T.z);
  stMesh.name = 'zone_b_pump_floor_stencil_face'; stMesh.renderOrder = 2;

  grp.userData.atlasTex = atlas.tex; grp.userData.stencilMat = atlas.stencilMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

export const CTRL_BLUEPRINT_ROSTER_SPEC = {
  id: 'ctrl_blueprint_rack_and_roster', zone: 'controlRoom', batchBucket: 'ctrl_indoor', wallFaceZ: -21.60,
  rack: { id: 'ctrl_blueprint_tube_rack', x: -6.76, y: 7.16, wallFaceZ: -21.60, width: 0.52, height: 0.36, depth: 0.22, cols: 3, rows: 2, scrollCount: 6 },
  roster: { id: 'ctrl_shift_roster_board', x: -5.88, y: 7.16, wallFaceZ: -21.60, width: 0.54, height: 0.34, depth: 0.024, tileCount: 4 },
  materialSpec: PUMP_STENCIL_BLUEPRINT_ROSTER_MATERIAL_SPEC,
};

export function createControlBlueprintRackAndRoster(seed = 4103) {
  const S = CTRL_BLUEPRINT_ROSTER_SPEC, MS = PUMP_STENCIL_BLUEPRINT_ROSTER_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const steelM = _m0(MS.rackSteelColor, 0.54, 0.62), darkM = _m0(0x161c22, 0.86, 0.14);
  const alumM = _m0(0x98a4b0, 0.36, 0.84), paperM = _m0(MS.scrollPaperColor, 0.86, 0.0);
  const capMs = [_m0(0x2f6ea8, 0.46, 0.12), _m0(0xcfa034, 0.46, 0.12), _m0(0xb83c32, 0.46, 0.12)];
  const magMs = [_m0(0x48946e, 0.42, 0.14), _m0(0x48946e, 0.42, 0.14), _m0(0xcfa034, 0.42, 0.14), _m0(0xb84a42, 0.42, 0.14)];
  const atlas = _getR41Atlas(seed);

  // 1. Rolled Blueprint Storage Tube Rack (3x2 cubby grid + 6 rolled cyanotype scrolls with colored index caps, 140 tris)
  const R = S.rack, rg = _ps(_g(), R.x, R.y, R.wallFaceZ); rg.name = R.id;
  ap(rg, _bx(R.width, R.height, 0.18), steelM, 0, 0, 0.09).name = 'ctrl_blueprint_rack_frame';
  ap(rg, _pl(R.width - 0.03, R.height - 0.03), darkM, 0, 0, 0.181).name = 'ctrl_blueprint_rack_recess';
  ap(rg, _bx(R.width - 0.03, 0.010, 0.040), steelM, 0, 0, 0.195).name = 'ctrl_blueprint_rack_shelf_mid';
  ap(rg, _bx(0.010, R.height - 0.03, 0.040), steelM, -0.082, 0, 0.195).name = 'ctrl_blueprint_rack_div_l';
  ap(rg, _bx(0.010, R.height - 0.03, 0.040), steelM, 0.082, 0, 0.195).name = 'ctrl_blueprint_rack_div_r';
  const capG = _ci(0.038, 5), depths = [0.072, 0.094, 0.062, 0.088, 0.068, 0.082];
  let si = 0;
  for (const ry of [0.082, -0.082]) {
    for (const rx of [-0.158, 0, 0.158]) {
      const len = depths[si];
      ap(rg, _cy(0.039, 0.039, len, 5, true, 'x'), paperM, rx, ry, 0.172 + len * 0.5).name = `ctrl_blueprint_scroll_${si}`;
      ap(rg, capG, capMs[si % 3], rx, ry, 0.173 + len).name = `ctrl_blueprint_cap_${si}`;
      si += 1;
    }
  }
  grp.add(rg);

  // 2. Magnetic Shift-Roster Name-Tile Board (slim anodized aluminum channel + porcelain face + 4 tiles & status magnets, 62 tris)
  const B = S.roster, bg = _ps(_g(), B.x, B.y, B.wallFaceZ); bg.name = B.id;
  ap(bg, _bx(B.width, B.height, 0.020), alumM, 0, 0, 0.010).name = 'ctrl_roster_board_frame';
  ap(bg, _remapUvRect(_pl(B.width - 0.036, B.height - 0.036), 0.01, 0.99, 0.01, 0.49), atlas.rosterMat, 0, 0, 0.0215).name = 'ctrl_roster_board_face';
  const railG = _pl(0.32, 0.009), magG = _createLeanCapFrustumGeo(0.0095, 0.0105, 0.005, 4);
  magG.rotateX(_PI * 0.5);
  for (let i = 0; i < B.tileCount; i += 1) {
    const ty = 0.056 - i * 0.051;
    ap(bg, railG, alumM, -0.052, ty - 0.016, 0.0235).name = `ctrl_roster_tile_${i}`;
    ap(bg, magG, magMs[i], 0.172, ty, 0.024).name = `ctrl_roster_magnet_${i}`;
  }
  grp.add(bg);

  grp.userData.atlasTex = atlas.tex; grp.userData.rosterMat = atlas.rosterMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

const _r42AtlasCache = new Map();
function _getR42Atlas(seed = 4201) {
  const k = seed === 4202 || seed === 4203 ? 4201 : seed;
  if (_r42AtlasCache.has(k)) return _r42AtlasCache.get(k);
  const MS = PLAZA_MARKER_TRAM_PLATE_MATERIAL_SPEC, tex = createPlazaMarkerAndTramPlateTexture(k);
  const plazaMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: MS.plazaRoughness, metalness: MS.plazaMetalness, emissive: 0, emissiveIntensity: 0 }));
  const tramPlateMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: MS.tramPlateRoughness, metalness: MS.tramPlateMetalness, emissive: 0, emissiveIntensity: 0 }));
  const e = { tex, plazaMat, tramPlateMat };
  _r42AtlasCache.set(k, e);
  return e;
}

export const PLAZA_SECTOR_BOLLARD_SPEC = {
  id: 'plaza_sector_marker_bollard', zone: 'southPlaza',
  x: 4.35, y: 0.0, z: 38.75, rotY: -0.26, width: 0.28, height: 0.86,
  materialSpec: PLAZA_MARKER_TRAM_PLATE_MATERIAL_SPEC,
};

export const PLAZA_STORM_MANHOLE_SPEC = {
  id: 'plaza_storm_drain_manhole', zone: 'southPlaza',
  x: -1.75, y: 0.0, z: 41.55, outerRadius: 0.34, coverRadius: 0.305, height: 0.014,
  materialSpec: PLAZA_MARKER_TRAM_PLATE_MATERIAL_SPEC,
};

export function createPlazaSectorMarkerAndManhole(seed = 4202) {
  const B = PLAZA_SECTOR_BOLLARD_SPEC, M = PLAZA_STORM_MANHOLE_SPEC, MS = PLAZA_MARKER_TRAM_PLATE_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = 'plaza_sector_marker_and_manhole';
  const concM = _m0(MS.concreteColor, 0.86, 0.04), ambM = _m0(MS.amberBandColor, 0.42, 0.12);
  const alumM = _m0(MS.stainlessColor, 0.36, 0.82), ironM = _m0(MS.castIronColor, 0.72, 0.64);
  const atlas = _getR42Atlas(seed), oct = _PI / 8;

  // 1. Precast Concrete Sector Marker Bollard (dead-flush minY=0.000, reflects cleanly in South Plaza puddle mirror, 78 tris)
  const bg = _ps(_g(), B.x, B.y, B.z); bg.name = B.id; bg.rotation.y = B.rotY;
  ap(bg, _cy(0.162, 0.172, 0.06, 8, true), concM, 0, 0.030, 0, 0, oct).name = 'plaza_bollard_plinth';
  ap(bg, _cy(0.148, 0.156, 0.72, 8, true), concM, 0, 0.420, 0, 0, oct).name = 'plaza_bollard_shaft';
  ap(bg, new THREE.ConeGeometry(0.150, 0.08, 8, 1, false), concM, 0, 0.820, 0, 0, oct).name = 'plaza_bollard_cap';
  ap(bg, _cy(0.154, 0.154, 0.066, 8, true), ambM, 0, 0.700, 0, 0, oct).name = 'plaza_bollard_amber_band';
  ap(bg, _bx(0.146, 0.214, 0.008), alumM, 0, 0.460, 0.142).name = 'plaza_bollard_plaque_back';
  ap(bg, _remapUvRect(_pl(0.134, 0.202), 0.01, 0.49, 0.51, 0.99), atlas.plazaMat, 0, 0.460, 0.1475).name = 'plaza_bollard_plaque_face';
  grp.add(bg);

  // 2. Circular ASTM A48 Cast-Iron Storm-Drain Manhole Cover (dead-flush minY=0.000, top y=0.014, zero z-fighting, 72 tris)
  const mg = _ps(_g(), M.x, M.y, M.z); mg.name = M.id; _sr(mg);
  ap(mg, _createLeanCapFrustumGeo(0.328, M.outerRadius, 0.011, 12), ironM, 0, 0.0055, 0).name = 'plaza_manhole_frame_ring';
  ap(mg, _cy(M.coverRadius - 0.004, M.coverRadius, 0.006, 12, true), ironM, 0, 0.011, 0).name = 'plaza_manhole_cover_disc';
  const discG = _ci(M.coverRadius - 0.003, 12), duv = discG.attributes.uv;
  if (duv) { for (let i = 0; i < duv.count; i += 1) duv.setXY(i, 0.75 + (duv.getX(i) - 0.5) * 0.46, 0.75 + (duv.getY(i) - 0.5) * 0.46); duv.needsUpdate = true; }
  discG.rotateX(-_PI * 0.5);
  ap(mg, discG, atlas.plazaMat, 0, 0.0142, 0).name = 'plaza_manhole_cover_face';
  grp.add(mg);

  grp.userData.atlasTex = atlas.tex; grp.userData.atlasMat = atlas.plazaMat;
  return grp;
}

export const CABLE_CAR_INTERIOR_SAFETY_SPEC = {
  id: 'cable_car_interior_safety_kit', zone: 'damCrest', batchBucket: 'dam_crest',
  cabinBounds: { minX: -2.4, maxX: 2.4, minY: 10.0, maxY: 13.2, minZ: -49.8, maxZ: -45.4 },
  grabRail: { id: 'cable_car_grab_rail', xMin: -1.65, xMax: 1.65, y: 11.42, z: -49.74, standoffXs: [-1.55, 0.0, 1.55] },
  emergencyBrake: { id: 'cable_car_emergency_brake', x: 2.34, y: 11.18, z: -46.82, wallFaceX: 2.398 },
  capacityPlate: { id: 'cable_car_capacity_plate', x: 2.388, y: 11.20, z: -46.30, wallFaceX: 2.398, width: 0.34, height: 0.20, rivetCount: 4 },
  materialSpec: PLAZA_MARKER_TRAM_PLATE_MATERIAL_SPEC,
};

export function createCableCarInteriorSafetyKit(seed = 4203) {
  const S = CABLE_CAR_INTERIOR_SAFETY_SPEC, MS = PLAZA_MARKER_TRAM_PLATE_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const ssM = _m0(MS.stainlessColor, 0.28, 0.88), darkM = _m0(MS.housingSteelColor, 0.52, 0.72);
  const recM = _m0(0x14191f, 0.84, 0.22), redM = _m0(MS.brakeRedColor, 0.44, 0.20);
  const atlas = _getR42Atlas(seed);

  // 1. Brushed 316SS Interior Window-Perimeter Passenger Grab Rail + 3 Flanged Standoffs (84 tris)
  const R = S.grabRail, rg = _g(); rg.name = R.id;
  const span = R.xMax - R.xMin;
  ap(rg, _cy(0.018, 0.018, span, 6, false, 'z'), ssM, (R.xMin + R.xMax) * 0.5, R.y, R.z).name = 'cable_car_grab_rail_bar';
  const flG = _bx(0.064, 0.064, 0.010), stG = _cy(0.0095, 0.0095, 0.054, 4, true, 'x');
  R.standoffXs.forEach((sx, i) => {
    ap(rg, flG, ssM, sx, R.y - 0.052, -49.792).name = `cable_car_grab_flange_${i}`;
    ap(rg, stG, ssM, sx, R.y - 0.022, R.z - 0.026, -0.46).name = `cable_car_grab_standoff_${i}`;
  });
  grp.add(rg);

  // 2. Red Manual Emergency Track-Brake Pull Lever inside Recessed Break-Seal Wall Housing (60 tris)
  const E = S.emergencyBrake, eg = _ps(_g(), E.wallFaceX, E.y, E.z); eg.name = E.id;
  ap(eg, _bx(0.052, 0.26, 0.17), darkM, -0.026, 0, 0).name = 'cable_car_brake_housing';
  const recG = _pl(0.135, 0.215); recG.rotateY(-_PI * 0.5);
  ap(eg, recG, recM, -0.053, 0, 0).name = 'cable_car_brake_recess';
  ap(eg, _bx(0.014, 0.032, 0.154), redM, -0.056, 0.098, 0).name = 'cable_car_brake_header';
  ap(eg, _cy(0.015, 0.015, 0.024, 5, true, 'z'), darkM, -0.060, 0.048, 0).name = 'cable_car_brake_pivot';
  ap(eg, _bx(0.016, 0.130, 0.016), redM, -0.086, -0.006, 0, 0, 0, -0.34).name = 'cable_car_brake_arm';
  ap(eg, _bx(0.022, 0.024, 0.106), redM, -0.110, -0.068, 0).name = 'cable_car_brake_t_handle';
  grp.add(eg);

  // 3. Riveted ANSI B77.1 Anodized Aluminum Load-Limit Capacity Plate (30 tris, emissiveIntensity: 0)
  const P = S.capacityPlate, pg = _ps(_g(), P.wallFaceX, P.y, P.z); pg.name = P.id;
  ap(pg, _bx(0.010, P.height, P.width), ssM, -0.005, 0, 0).name = 'cable_car_capacity_plate_back';
  const faceG = _remapUvRect(_pl(P.width - 0.018, P.height - 0.018), 0.01, 0.99, 0.01, 0.49); faceG.rotateY(-_PI * 0.5);
  ap(pg, faceG, atlas.tramPlateMat, -0.0112, 0, 0).name = 'cable_car_capacity_plate_face';
  const rvG = new THREE.ConeGeometry(0.0058, 0.0048, 4, 1, true); rvG.rotateZ(_PI * 0.5);
  let ri = 0;
  for (const ry of [-0.078, 0.078]) for (const rz of [-0.146, 0.146]) ap(pg, rvG, ssM, -0.0126, ry, rz).name = `cable_car_capacity_rivet_${ri++}`;
  grp.add(pg);

  grp.userData.atlasTex = atlas.tex; grp.userData.tramPlateMat = atlas.tramPlateMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

const _r43AtlasCache = new Map();
function _getR43Atlas(seed = 4301) {
  const k = seed === 4302 || seed === 4303 ? 4301 : seed;
  if (_r43AtlasCache.has(k)) return _r43AtlasCache.get(k);
  const MS = BULKHEAD_SEEPAGE_CABLE_MARKER_MATERIAL_SPEC, tex = createBulkheadSeepageAndCableMarkerTexture(k);
  const hatchMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: MS.hatchRoughness, metalness: MS.hatchMetalness, emissive: 0, emissiveIntensity: 0 }));
  const seepageMat = _sr(_sm({
    color: 0xffffff, map: tex.map, roughness: MS.seepageRoughness, metalness: MS.seepageMetalness,
    transparent: true, opacity: MS.seepageOpacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    emissive: 0, emissiveIntensity: 0,
  }));
  const markerMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: MS.markerRoughness, metalness: MS.markerMetalness, emissive: 0, emissiveIntensity: 0 }));
  const e = { tex, hatchMat, seepageMat, markerMat };
  _r43AtlasCache.set(k, e);
  return e;
}

export const TUNNEL_BULKHEAD_SEEPAGE_SPEC = {
  id: 'tunnel_bulkhead_and_seepage', zone: 'tunnel', batchBucket: 'tunnel_indoor',
  x: -2.44, y: 0.96, z: 52.80, wallFaceZ: 52.80, rotY: _PI, width: 0.58, height: 1.12,
  hatch: { id: 'tunnel_watertight_bulkhead_hatch', x: -2.44, y: 0.96, z: 52.80, wallFaceZ: 52.80, rotY: _PI, width: 0.58, height: 1.12, clampCount: 4, hingeCount: 2 },
  seepageDecals: [
    { id: 'tunnel_seepage_decal_main', x: -2.50, y: 2.26, z: 52.790, width: 0.58, height: 1.12 },
    { id: 'tunnel_seepage_decal_west', x: -4.45, y: 2.27, z: 52.790, width: 0.90, height: 1.10 },
  ],
  materialSpec: BULKHEAD_SEEPAGE_CABLE_MARKER_MATERIAL_SPEC,
};

export function createTunnelBulkheadAndSeepage(seed = 4302) {
  const S = TUNNEL_BULKHEAD_SEEPAGE_SPEC, H = S.hatch, MS = BULKHEAD_SEEPAGE_CABLE_MARKER_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const frameM = _m0(MS.steelFrameColor, 0.56, 0.72), gaskM = _m0(MS.gasketColor, 0.90, 0.06);
  const leverM = _m0(MS.leverColor, 0.42, 0.80);
  const atlas = _getR43Atlas(seed);

  // 1. Watertight Bulkhead Steel Dogging Hatch flush on tunnel_wall_s (z = 52.80, facing -Z, 154 tris)
  const hg = _ps(_g(), H.x, H.y, H.wallFaceZ); hg.name = H.id; hg.rotation.y = H.rotY;
  ap(hg, _bx(H.width, H.height, 0.036), frameM, 0, 0, 0.018).name = 'tunnel_bulkhead_flange_frame';
  ap(hg, _bx(0.51, 1.05, 0.014), gaskM, 0, 0, 0.041).name = 'tunnel_bulkhead_epdm_gasket';
  ap(hg, _bx(0.47, 1.00, 0.030), frameM, 0, 0, 0.056).name = 'tunnel_bulkhead_hatch_leaf';
  ap(hg, _remapUvRect(_pl(0.44, 0.96), 0.01, 0.49, 0.51, 0.99), atlas.hatchMat, 0, 0, 0.0725).name = 'tunnel_bulkhead_hatch_face';
  const hingeG = _cy(0.018, 0.018, 0.105, 5, true);
  [-0.34, 0.34].forEach((hy, i) => { ap(hg, hingeG, leverM, -0.258, hy, 0.046).name = `tunnel_bulkhead_hinge_${i}`; });
  const lugG = _bx(0.038, 0.028, 0.024), armG = _bx(0.088, 0.015, 0.014);
  [[-1, -0.12], [-1, 0.12], [1, -0.28], [1, 0.28]].forEach(([sx, cy], i) => {
    ap(hg, lugG, frameM, sx * 0.246, cy, 0.048).name = `tunnel_bulkhead_keeper_${i}`;
    ap(hg, armG, leverM, sx * 0.228, cy - 0.014, 0.076, 0, 0, sx * 0.42).name = `tunnel_bulkhead_dog_clamp_${i}`;
  });
  grp.add(hg);

  // 2. Transparent Calcified Efflorescence & Rust-Mineral Water-Seepage Streaks (4 tris, zero z-fighting!)
  for (const d of S.seepageDecals) {
    const sm = ap(grp, _remapUvRect(_pl(d.width, d.height), 0.51, 0.99, 0.51, 0.99), atlas.seepageMat, d.x, d.y, d.z, 0, _PI);
    sm.name = d.id; sm.renderOrder = 2;
  }

  grp.userData.atlasTex = atlas.tex; grp.userData.hatchMat = atlas.hatchMat; grp.userData.seepageMat = atlas.seepageMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

export const ZONE_A_CABLE_MARKER_SPEC = {
  id: 'zone_a_cable_marker_post', zone: 'zoneA', batchBucket: 'zone_a_outdoor',
  x: -38.15, y: 4.00, z: 14.25, rotY: -0.35,
  padWidth: 0.24, padDepth: 0.20, width: 0.19, depth: 0.15, height: 0.82, boltCount: 2,
  materialSpec: BULKHEAD_SEEPAGE_CABLE_MARKER_MATERIAL_SPEC,
};

export function createZoneACableMarkerPost(seed = 4303) {
  const S = ZONE_A_CABLE_MARKER_SPEC, MS = BULKHEAD_SEEPAGE_CABLE_MARKER_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY; grp.userData.batchBucket = S.batchBucket;
  const concM = _m0(MS.concreteColor, 0.88, 0.04), steelM = _m0(MS.steelFrameColor, 0.56, 0.66), boltM = _m0(MS.boltColor, 0.34, 0.84);
  const atlas = _getR43Atlas(seed);

  // Embedded concrete collar pad (dead-flush minY = 4.000), tapered precast shaft, rainwater-shedding bevel cap & bolted 115kV enamel plaque (62 tris)
  ap(grp, _bx(S.padWidth, 0.050, S.padDepth), concM, 0, 0.025, 0).name = 'zone_a_cable_marker_pad';
  const shaftG = _cy(0.118, 0.136, 0.72, 4, false); shaftG.rotateY(_PI * 0.25); shaftG.scale(1.02, 1, 0.80);
  ap(grp, shaftG, concM, 0, 0.410, 0).name = 'zone_a_cable_marker_shaft';
  ap(grp, _bx(0.184, 0.050, 0.148), concM, 0, 0.788, 0, 0.18).name = 'zone_a_cable_marker_cap';
  ap(grp, _bx(0.150, 0.208, 0.008), steelM, 0, 0.560, 0.073, -0.014).name = 'zone_a_cable_marker_plaque_back';
  ap(grp, _remapUvRect(_pl(0.142, 0.200), 0.01, 0.99, 0.01, 0.49), atlas.markerMat, 0, 0.560, 0.078, -0.014).name = 'zone_a_cable_marker_plaque_face';
  const boltG = new THREE.ConeGeometry(0.0058, 0.006, 4, 1, true); boltG.rotateX(_PI * 0.5);
  [[0.646, 0.079], [0.474, 0.081]].forEach(([by, bz], i) => { ap(grp, boltG, boltM, 0, by, bz).name = `zone_a_cable_marker_bolt_${i}`; });

  grp.userData.atlasTex = atlas.tex; grp.userData.markerMat = atlas.markerMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

const _r44AtlasCache = new Map();
function _getR44Atlas(seed = 4401) {
  const k = seed === 4402 || seed === 4403 ? 4401 : seed;
  if (_r44AtlasCache.has(k)) return _r44AtlasCache.get(k);
  const MS = DIELECTRIC_RUNNER_RESCUE_STATION_MATERIAL_SPEC, tex = createDielectricRunnerAndRescueStationTexture(k);
  const matFaceMat = _sr(_sm({
    color: 0xffffff, map: tex.map, roughness: MS.matRoughness, metalness: MS.matMetalness,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, emissive: 0, emissiveIntensity: 0,
  }));
  const plaqueMat = _sr(_sm({
    color: 0xffffff, map: tex.map, roughness: MS.plaqueRoughness, metalness: MS.plaqueMetalness,
    emissive: 0, emissiveIntensity: 0,
  }));
  const e = { tex, matFaceMat, plaqueMat };
  _r44AtlasCache.set(k, e);
  return e;
}

export const CTRL_DIELECTRIC_RUNNER_SPEC = {
  id: 'ctrl_dielectric_runner_mats', zone: 'controlRoom', batchBucket: 'ctrl_indoor',
  floorY: 4.030, thickness: 0.012, width: 0.88, length: 4.50,
  mats: [
    { id: 'ctrl_dielectric_runner_w', x: -6.26, y: 4.030, z: -15.75, width: 0.88, length: 4.50, rotY: 0 },
    { id: 'ctrl_dielectric_runner_e', x: 6.26, y: 4.030, z: -15.75, width: 0.88, length: 4.50, rotY: 0 },
    { id: 'ctrl_dielectric_runner_center', x: -0.80, y: 4.030, z: -16.66, width: 0.88, length: 4.50, rotY: _PI * 0.5 },
  ],
  materialSpec: DIELECTRIC_RUNNER_RESCUE_STATION_MATERIAL_SPEC,
};

export function createControlDielectricRunnerMats(seed = 4402) {
  const S = CTRL_DIELECTRIC_RUNNER_SPEC, MS = DIELECTRIC_RUNNER_RESCUE_STATION_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const padM = _m0(MS.matBaseColor, MS.matRoughness, MS.matMetalness), atlas = _getR44Atlas(seed);
  const padG = _cy(0.696, Math.SQRT1_2, S.thickness, 4, true);
  padG.rotateY(_PI * 0.25); padG.scale(S.width, 1, S.length);
  const topScale = 0.696 / Math.SQRT1_2;
  const faceG = _remapUvRect(_pl(S.width * topScale, S.length * topScale), 0.01, 0.99, 0.51, 0.99);
  faceG.rotateX(-_PI * 0.5);
  for (const m of S.mats) {
    const mg = _ps(_g(), m.x, m.y, m.z); mg.name = m.id;
    if (m.rotY) mg.rotation.y = m.rotY;
    ap(mg, padG, padM, 0, S.thickness * 0.5, 0).name = `${m.id}_pad`;
    const fm = ap(mg, faceG, atlas.matFaceMat, 0, S.thickness + 0.0005, 0);
    fm.name = `${m.id}_face`; fm.receiveShadow = true;
    grp.add(mg);
  }
  grp.userData.atlasTex = atlas.tex; grp.userData.matFaceMat = atlas.matFaceMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

export const ZONE_A_HV_RESCUE_STATION_SPEC = {
  id: 'zone_a_hv_rescue_station', zone: 'zoneA', batchBucket: 'zone_a_outdoor',
  x: -51.18, y: 4.00, z: 6.55, rotY: _PI * 0.5 + 0.18,
  baseWidth: 0.40, baseHeight: 0.06, baseDepth: 0.34,
  stanchionHeight: 1.98, plaqueWidth: 0.38, plaqueHeight: 0.28, plaqueY: 1.48, poleLength: 1.88,
  materialSpec: DIELECTRIC_RUNNER_RESCUE_STATION_MATERIAL_SPEC,
};

export function createZoneAHvRescueStation(seed = 4403) {
  const S = ZONE_A_HV_RESCUE_STATION_SPEC, MS = DIELECTRIC_RUNNER_RESCUE_STATION_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY; grp.userData.batchBucket = S.batchBucket;
  const concM = _m0(MS.concreteColor, 0.88, 0.04), steelM = _m0(MS.stanchionColor, 0.46, 0.78);
  const hookM = _m0(MS.hookColor, 0.42, 0.82), poleM = _m0(MS.poleColor, MS.poleRoughness, MS.poleMetalness);
  const gripM = _m0(MS.gripColor, 0.88, 0.04), atlas = _getR44Atlas(seed);

  // Precast concrete anchor plinth (dead-flush minY = 4.000), steel base flange & 4 corner anchor bolts (40 tris)
  ap(grp, _bx(S.baseWidth, S.baseHeight, S.baseDepth), concM, 0, S.baseHeight * 0.5, 0).name = 'zone_a_rescue_base_pad';
  ap(grp, _bx(0.16, 0.014, 0.16), steelM, 0, S.baseHeight + 0.007, 0).name = 'zone_a_rescue_base_flange';
  const boltG = new THREE.ConeGeometry(0.008, 0.010, 4, 1, true);
  let bi = 0;
  for (const bx of [-0.062, 0.062]) for (const bz of [-0.062, 0.062]) ap(grp, boltG, hookM, bx, S.baseHeight + 0.019, bz).name = `zone_a_rescue_anchor_bolt_${bi++}`;

  // Galvanized steel square stanchion post (0.072 x 1.98 x 0.072m) & rain cap (20 tris)
  const postG = _cy(0.05091, 0.05091, S.stanchionHeight, 4, true); postG.rotateY(_PI * 0.25);
  ap(grp, postG, steelM, 0, S.baseHeight + S.stanchionHeight * 0.5, 0).name = 'zone_a_rescue_stanchion';
  ap(grp, _bx(0.088, 0.018, 0.088), steelM, 0, S.baseHeight + S.stanchionHeight + 0.009, 0).name = 'zone_a_rescue_rain_cap';

  // Bolted enamel "EMERGENCY · 115kV / HV RESCUE HOOK" station sign centered at y = 1.48 facing +Z (14 tris)
  ap(grp, _bx(S.plaqueWidth, S.plaqueHeight, 0.010), steelM, 0, S.plaqueY, 0.041).name = 'zone_a_rescue_plaque_back';
  ap(grp, _remapUvRect(_pl(S.plaqueWidth - 0.014, S.plaqueHeight - 0.014), 0.01, 0.99, 0.01, 0.49), atlas.plaqueMat, 0, S.plaqueY, 0.0475).name = 'zone_a_rescue_plaque_face';

  // Twin galvanized steel J-hook cradle brackets on viewer-right (-X) side of stanchion, away from cable trench (36 tris)
  const jG = _tub(_crv([_v3(-0.036, 0, 0), _v3(-0.145, 0, 0.008), _v3(-0.228, -0.006, 0.015), _v3(-0.254, 0.026, 0.015)]), 3, 0.010, 3, false);
  ap(grp, jG, steelM, 0, 1.24, 0).name = 'zone_a_rescue_bracket_upper';
  ap(grp, jG, steelM, 0, 0.56, 0).name = 'zone_a_rescue_bracket_lower';

  // Authentic 1.88m safety-yellow fiberglass insulated rescue pole + rubber grip + handguard + steel shepherd's crook (80 tris)
  const px = -0.225, pz = 0.015;
  ap(grp, _cy(0.020, 0.020, 0.36, 5, true), gripM, px, 0.32, pz).name = 'zone_a_rescue_grip';
  ap(grp, _cy(0.020, 0.036, 0.024, 5, true), gripM, px, 0.51, pz).name = 'zone_a_rescue_handguard';
  ap(grp, _cy(0.015, 0.015, 1.06, 5, true), poleM, px, 1.05, pz).name = 'zone_a_rescue_pole';
  ap(grp, _cy(0.017, 0.015, 0.14, 5, true), hookM, px, 1.65, pz).name = 'zone_a_rescue_hook_shank';
  const crookG = _tub(_crv([
    _v3(px, 1.71, pz), _v3(px, 1.86, pz), _v3(px + 0.040, 2.00, pz),
    _v3(px + 0.095, 1.98, pz), _v3(px + 0.110, 1.86, pz), _v3(px + 0.070, 1.78, pz),
  ]), 5, 0.010, 4, false);
  ap(grp, crookG, hookM, 0, 0, 0).name = 'zone_a_rescue_crook';

  grp.userData.atlasTex = atlas.tex; grp.userData.plaqueMat = atlas.plaqueMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

const _r45AtlasCache = new Map();
function _getR45Atlas(seed = 4501) {
  const k = seed === 4502 || seed === 4503 ? 4501 : seed;
  if (_r45AtlasCache.has(k)) return _r45AtlasCache.get(k);
  const MS = CATWALK_SIGN_PENDANT_MATERIAL_SPEC, tex = createCatwalkSignAndCranePendantTexture(k);
  const mk = (r, m) => _sr(_sm({ color: 0xffffff, map: tex.map, roughness: r, metalness: m, emissive: 0, emissiveIntensity: 0 }));
  const e = { tex, plaqueMat: mk(MS.plaqueRoughness, MS.plaqueMetalness), pendantMat: mk(MS.pendantRoughness, MS.pendantMetalness) };
  _r45AtlasCache.set(k, e);
  return e;
}

export const CATWALK_LOAD_SIGN_CRADLE_SPEC = {
  id: 'catwalk_load_sign_and_cradles', zone: 'zoneA', batchBucket: 'zone_a_outdoor',
  sign: { id: 'catwalk_load_rating_sign', x: -38.76, y: 4.828, z: 17.95, thickness: 0.012, height: 0.30, width: 0.44, midRailY: 4.568, topRailY: 5.088 },
  cradles: [{ id: 'catwalk_pipe_cradle_0', x: -38.76, y: 4.028, z: 16.90 }, { id: 'catwalk_pipe_cradle_1', x: -38.76, y: 4.028, z: 18.60 }],
  materialSpec: CATWALK_SIGN_PENDANT_MATERIAL_SPEC,
};

export function createCatwalkLoadSignAndCradles(seed = 4502) {
  const S = CATWALK_LOAD_SIGN_CRADLE_SPEC, MS = CATWALK_SIGN_PENDANT_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const galvM = _m0(MS.galvColor, 0.48, 0.74), boltM = _m0(0x36414c, 0.48, 0.74), atlas = _getR45Atlas(seed);
  const sg = _ps(_g(), S.sign.x, S.sign.y, S.sign.z); sg.name = S.sign.id;
  ap(sg, _bx(S.sign.thickness, S.sign.height, S.sign.width), galvM, -0.028, 0, 0).name = 'catwalk_sign_backplate';
  const faceG = _remapUvRect(_pl(S.sign.width - 0.022, S.sign.height - 0.022), 0.01, 0.99, 0.51, 0.99);
  faceG.rotateY(-_PI * 0.5);
  ap(sg, faceG, atlas.plaqueMat, -0.0352, 0, 0).name = 'catwalk_sign_face';
  const strapG = _cy(0.009, 0.009, 0.52, 3, true), topColG = _cy(0.032, 0.032, 0.034, 4, true, 'x'), botColG = _cy(0.026, 0.026, 0.034, 4, true, 'x');
  const cTop = _ps(_g(), 0, S.sign.topRailY - S.sign.y, 0), cBot = _ps(_g(), 0, S.sign.midRailY - S.sign.y, 0);
  cTop.name = 'catwalk_sign_clamp_top'; cBot.name = 'catwalk_sign_clamp_bot';
  for (const sz of [-0.145, 0.145]) { ap(sg, strapG, galvM, -0.020, 0, sz); ap(cTop, topColG, galvM, 0, 0, sz); ap(cBot, botColG, galvM, 0, 0, sz); }
  sg.add(cTop, cBot); grp.add(sg);

  const baseG = _bx(0.16, 0.020, 0.14), webG = _cy(0.040, 0.046, 0.056, 4, true); webG.rotateY(_PI * 0.25);
  const yokeG = _tub(_crv([_v3(-0.048, 0.118, 0), _v3(-0.024, 0.080, 0), _v3(0.024, 0.080, 0), _v3(0.048, 0.118, 0)]), 3, 0.014, 3, false);
  const boltG = new THREE.ConeGeometry(0.0085, 0.014, 3, 1, true);
  for (const c of S.cradles) {
    const cg = _ps(_g(), c.x, c.y, c.z); cg.name = c.id;
    ap(cg, baseG, galvM, 0, 0.010, 0); ap(cg, webG, galvM, 0, 0.048, 0); ap(cg, yokeG, galvM, 0, 0, 0);
    for (const bz of [-0.046, 0.046]) ap(cg, boltG, boltM, -0.052, 0.027, bz);
    grp.add(cg);
  }
  grp.userData.atlasTex = atlas.tex; grp.userData.plaqueMat = atlas.plaqueMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

export const PUMP_CRANE_FESTOON_PENDANT_SPEC = {
  id: 'pump_crane_festoon_and_pendant', zone: 'zoneB', batchBucket: 'zone_b_outdoor',
  beamZ: 6.45, bottomFlangeY: 4.820, spanMinX: 39.35, spanMaxX: 41.80, hoistX: 41.95,
  trolleys: [39.55, 40.35, 41.15].map((x, i) => ({ id: `pump_festoon_trolley_${i}`, x, y: 4.79, z: 6.45 })),
  loops: [[39.55, 40.35, 4.40], [40.35, 41.15, 4.38], [41.15, 41.80, 4.44]].map(([x0, x1, droopY], i) => ({ id: `pump_festoon_loop_${i}`, x0, x1, droopY })),
  pendant: { id: 'pump_crane_pendant_station', x: 39.75, y: 2.48, z: 6.45, width: 0.095, height: 0.36, depth: 0.088, minY: 2.29, maxY: 2.67, topY: 4.820 },
  materialSpec: CATWALK_SIGN_PENDANT_MATERIAL_SPEC,
};

export function createPumpCraneFestoonAndPendant(seed = 4503) {
  const S = PUMP_CRANE_FESTOON_PENDANT_SPEC, MS = CATWALK_SIGN_PENDANT_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const galvM = _m0(MS.galvColor, 0.48, 0.74), cableM = _m0(MS.cableColor, 0.84, 0.08);
  const yelM = _m0(MS.pendantColor, MS.pendantRoughness, MS.pendantMetalness), redM = _m0(MS.estopRedColor, 0.44, 0.16);
  const atlas = _getR45Atlas(seed);
  const sadG = _bx(0.088, 0.068, 0.256), whlG = _cy(0.016, 0.016, 0.276, 4, true, 'x');
  for (const t of S.trolleys) {
    const tg = _ps(_g(), t.x, t.y, t.z); tg.name = t.id;
    ap(tg, sadG, galvM, 0, 0.016, 0); ap(tg, whlG, galvM, 0, 0.036, 0);
    grp.add(tg);
  }
  for (const lp of S.loops) {
    const xm = (lp.x0 + lp.x1) * 0.5, dx = (lp.x1 - lp.x0) * 0.25;
    ap(grp, _tub(_crv([
      _v3(lp.x0, 4.77, S.beamZ), _v3(xm - dx, lp.droopY + 0.09, S.beamZ), _v3(xm, lp.droopY, S.beamZ),
      _v3(xm + dx, lp.droopY + 0.09, S.beamZ), _v3(lp.x1, lp.x1 > 41.5 ? 4.74 : 4.77, S.beamZ),
    ]), 4, 0.015, 3, false), cableM, 0, 0, 0).name = lp.id;
  }
  const P = S.pendant, pg = _ps(_g(), P.x, P.y, P.z), cordLen = P.topY - P.maxY, bmpG = _bx(0.104, 0.020, 0.094);
  pg.name = P.id;
  ap(pg, _cy(0.010, 0.010, cordLen, 4, true), cableM, 0, P.maxY - P.y + cordLen * 0.5, 0).name = 'pump_pendant_drop_cord';
  ap(pg, _cy(0.013, 0.023, 0.066, 4, true), cableM, 0, 0.218, 0).name = 'pump_pendant_strain_boot';
  ap(pg, _bx(P.width, P.height, P.depth), yelM, 0, 0, 0).name = 'pump_pendant_body';
  ap(pg, bmpG, cableM, 0, 0.180, 0); ap(pg, bmpG, cableM, 0, -0.180, 0);
  const estopG = _createLeanCapFrustumGeo(0.018, 0.013, 0.022, 5); estopG.rotateX(_PI * 0.5);
  ap(pg, estopG, redM, 0, 0.112, 0.055).name = 'pump_pendant_estop';
  ap(pg, _remapUvRect(_pl(0.082, 0.316), 0.01, 0.99, 0.01, 0.49), atlas.pendantMat, 0, 0, 0.0455).name = 'pump_pendant_faceplate';
  grp.add(pg);
  grp.userData.atlasTex = atlas.tex; grp.userData.pendantMat = atlas.pendantMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

const _r46AtlasCache = new Map();
function _getR46Atlas(seed = 4601) {
  const k = seed === 4602 || seed === 4603 ? 4601 : seed;
  if (_r46AtlasCache.has(k)) return _r46AtlasCache.get(k);
  const MS = FLOOD_BENCHMARK_MEGGER_MATERIAL_SPEC, tex = createFloodBenchmarkAndMeggerTexture(k);
  const mk = (r, m) => _sr(_sm({ color: 0xffffff, map: tex.map, roughness: r, metalness: m, emissive: 0, emissiveIntensity: 0 }));
  const e = { tex, bronzeMat: mk(MS.bronzeRoughness, MS.bronzeMetalness), brassMat: mk(MS.brassRoughness, MS.brassMetalness), meggerMat: mk(MS.meggerFaceRoughness, MS.meggerFaceMetalness) };
  _r46AtlasCache.set(k, e);
  return e;
}

export const COURTYARD_FLOOD_BENCHMARK_SPEC = {
  id: 'courtyard_flood_benchmark', zone: 'courtyard', batchBucket: 'courtyard_outdoor',
  x: -6.45, y: 5.18, z: -9.70, wallFaceZ: -9.70,
  plaque: { id: 'courtyard_flood_plaque', x: -6.45, y: 5.18, z: -9.70, width: 0.40, height: 0.24, depth: 0.022, studCount: 4 },
  medallion: { id: 'courtyard_survey_medallion', x: -6.45, y: 4.90, z: -9.70, radius: 0.072, depth: 0.018 },
  materialSpec: FLOOD_BENCHMARK_MEGGER_MATERIAL_SPEC,
};

export function createCourtyardFloodBenchmark(seed = 4602) {
  const S = COURTYARD_FLOOD_BENCHMARK_SPEC, P = S.plaque, M = S.medallion, MS = FLOOD_BENCHMARK_MEGGER_MATERIAL_SPEC, ap = addPart, fp = 'courtyard_flood_', mp = 'courtyard_survey_medallion';
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const brzM = _m0(MS.bronzeColor, MS.bronzeRoughness, MS.bronzeMetalness), brsM = _m0(MS.brassColor, MS.brassRoughness, MS.brassMetalness), atlas = _getR46Atlas(seed);
  const pg = _ps(_g(), P.x, P.y, S.wallFaceZ); pg.name = P.id;
  ap(pg, _bx(P.width, P.height, 0.014), brzM, 0, 0, 0.007).name = `${fp}plaque_frame`;
  const rimH = _bx(P.width, 0.014, 0.008), rimV = _bx(0.014, P.height - 0.028, 0.008);
  for (const s of [-1, 1]) { ap(pg, rimH, brzM, 0, s * (P.height * 0.5 - 0.007), 0.018); ap(pg, rimV, brzM, s * (P.width * 0.5 - 0.007), 0, 0.018); }
  ap(pg, _remapUvRect(_pl(0.368, 0.208), 0.01, 0.49, 0.51, 0.99), atlas.bronzeMat, 0, 0, 0.0155).name = `${fp}plaque_face`;
  ap(pg, _bx(0.33, 0.01, 0.008), brsM, 0, 0.002, 0.0195).name = `${fp}datum_bar`;
  const studG = new THREE.ConeGeometry(0.0072, 0.006, 4, 1, true); studG.rotateX(_PI * 0.5);
  let si = 0;
  for (const sx of [-0.172, 0.172]) for (const sy of [-0.092, 0.092]) ap(pg, studG, brzM, sx, sy, 0.023).name = `${fp}stud_${si++}`;
  const mg = _ps(_g(), M.x, M.y, S.wallFaceZ); mg.name = M.id;
  const colG = _createLeanCapFrustumGeo(0.066, M.radius, M.depth, 10); colG.rotateX(_PI * 0.5);
  ap(mg, colG, brsM, 0, 0, M.depth * 0.5).name = `${mp}_collar`;
  const medG = _ci(0.064, 10), muv = medG.attributes.uv;
  if (muv) { for (let i = 0; i < muv.count; i += 1) muv.setXY(i, 0.75 + (muv.getX(i) - 0.5) * 0.47, 0.75 + (muv.getY(i) - 0.5) * 0.47); muv.needsUpdate = true; }
  ap(mg, medG, atlas.brassMat, 0, 0, M.depth + 0.0008).name = `${mp}_face`;
  grp.add(pg, mg); grp.userData.atlasTex = atlas.tex; grp.userData.bronzeMat = atlas.bronzeMat; grp.userData.brassMat = atlas.brassMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

export const CTRL_MEGGER_TESTER_SPEC = {
  id: 'ctrl_megger_tester', zone: 'controlRoom', batchBucket: 'ctrl_indoor',
  x: 1.48, y: 5.000, z: -17.80, rotY: -0.24, width: 0.145, height: 0.056, depth: 0.200, footCount: 4,
  materialSpec: FLOOD_BENCHMARK_MEGGER_MATERIAL_SPEC,
};

export function createControlMeggerTester(seed = 4603) {
  const S = CTRL_MEGGER_TESTER_SPEC, MS = FLOOD_BENCHMARK_MEGGER_MATERIAL_SPEC, ap = addPart, bx = -0.02, p = 'ctrl_megger_', ly = 0.028;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.rotation.y = S.rotY; grp.userData.batchBucket = S.batchBucket;
  const yelM = _m0(MS.meggerColor, MS.meggerRoughness, MS.meggerMetalness), blkM = _m0(0x181d23, 0.78, 0.08), redM = _m0(0xb82e28, 0.46, 0.10), atlas = _getR46Atlas(seed);
  const footG = _cy(0.011, 0.013, 0.008, 4, true), faceG = _remapUvRect(_pl(0.13, 0.182), 0.01, 0.99, 0.01, 0.49);
  const jackG = _cy(0.0072, 0.0072, 0.012, 4, true), clipG = new THREE.ConeGeometry(0.0065, 0.026, 4, 1, true);
  footG.rotateY(_PI * 0.25); faceG.rotateX(-_PI * 0.5 + 0.06); clipG.rotateX(_PI * 0.5);
  let fi = 0;
  for (const fx of [-0.054, 0.054]) for (const fz of [-0.08, 0.08]) ap(grp, footG, blkM, bx + fx, 0.004, fz).name = `${p}feet_${fi++}`;
  for (const [nm, g, mt, x, y, z, rx = 0] of [
    ['body', _bx(S.width, S.height, S.depth), yelM, bx, 0.036, 0],
    ['bezel', _bx(0.136, 0.01, 0.19), blkM, bx, 0.064, 0, 0.06],
    ['face', faceG, atlas.meggerMat, bx, 0.0702, 0],
    ['dial', _createLeanCapFrustumGeo(0.015, 0.018, 0.012, 6), blkM, bx, 0.073, 0.044, 0.06],
    ['jack_red', jackG, redM, bx - 0.042, 0.075, -0.08],
    ['jack_black', jackG, blkM, bx + 0.042, 0.075, -0.08],
    ['lead_red', _tub(_crv([[0.052, ly + 0.006, -0.072], [0.076, ly, -0.074], [0.09, ly, -0.046], [0.066, ly, -0.024], [0.084, ly, -0.014]].map((v) => _v3(...v))), 5, 0.004, 3, false), redM, 0, 0, 0],
    ['lead_black', _tub(_crv([[0.052, ly + 0.006, -0.052], [0.078, ly, 0.008], [0.09, ly, 0.04], [0.066, ly, 0.062], [0.084, ly, 0.068]].map((v) => _v3(...v))), 5, 0.004, 3, false), blkM, 0, 0, 0],
    ['clip_red', clipG, redM, 0.084, ly + 0.002, -0.004],
    ['clip_black', clipG, blkM, 0.084, ly + 0.002, 0.078],
  ]) ap(grp, g, mt, x, y, z, rx).name = p + nm;
  grp.userData.atlasTex = atlas.tex; grp.userData.meggerMat = atlas.meggerMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

const _r47AtlasCache = new Map();
function _getR47Atlas(seed = 4701) {
  const k = seed === 4702 || seed === 4703 ? 4701 : seed;
  if (_r47AtlasCache.has(k)) return _r47AtlasCache.get(k);
  const MS = EXIT_SIGN_CREST_JBOX_MATERIAL_SPEC, tex = createExitSignAndCrestJBoxTexture(k);
  const exitFaceMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: 0.84, metalness: 0.04, emissive: 0x18a852, emissiveMap: tex.map, emissiveIntensity: MS.exitEmissiveIntensity }));
  const lampLensMat = _sr(_sm({ color: 0xdce6df, roughness: 0.72, metalness: 0.04, emissive: 0xc2d8c8, emissiveIntensity: MS.lampEmissiveIntensity }));
  const jboxFaceMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: 0.42, metalness: 0.72, emissive: 0, emissiveIntensity: MS.jboxEmissiveIntensity }));
  const e = { tex, exitFaceMat, lampLensMat, jboxFaceMat };
  _r47AtlasCache.set(k, e);
  return e;
}

export const CTRL_EMERGENCY_EXIT_COMBO_SPEC = {
  id: 'ctrl_emergency_exit_combo', zone: 'controlRoom', batchBucket: 'ctrl_indoor',
  x: 0.0, y: 7.67, z: -17.25, ceilY: 7.920,
  canopyWidth: 0.22, canopyHeight: 0.018, canopyDepth: 0.11,
  housingWidth: 0.42, housingHeight: 0.22, housingDepth: 0.085,
  lampOffsetX: 0.26, materialSpec: EXIT_SIGN_CREST_JBOX_MATERIAL_SPEC,
};

export function createControlEmergencyExitCombo(seed = 4702) {
  const S = CTRL_EMERGENCY_EXIT_COMBO_SPEC, MS = EXIT_SIGN_CREST_JBOX_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.z); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const bodyM = _m0(MS.housingColor, 0.50, 0.72), stemM = _m0(0x6c7a88, 0.46, 0.76), atlas = _getR47Atlas(seed);
  ap(grp, _bx(S.canopyWidth, S.canopyHeight, S.canopyDepth), bodyM, 0, S.ceilY - S.y - S.canopyHeight * 0.5, 0).name = 'ctrl_exit_canopy';
  const stemG = _cy(0.0085, 0.0085, 0.13, 6, true);
  ap(grp, stemG, stemM, -0.072, 0.175, 0).name = 'ctrl_exit_stem_l';
  ap(grp, stemG, stemM, 0.072, 0.175, 0).name = 'ctrl_exit_stem_r';
  ap(grp, _bb(S.housingWidth, S.housingHeight, S.housingDepth, 0.008, 0.5), bodyM, 0, 0, 0).name = 'ctrl_exit_housing';
  ap(grp, _remapUvRect(_pl(0.388, 0.188), 0.01, 0.99, 0.51, 0.99), atlas.exitFaceMat, 0, 0, S.housingDepth * 0.5 + 0.001).name = 'ctrl_exit_face';
  const brkG = _cy(0.0085, 0.0085, 0.056, 4, true, 'z'), lampG = _createLeanCapFrustumGeo(0.024, 0.035, 0.064, 7), lensG = _ci(0.032, 7);
  for (const [sx, tag] of [[-1, 'l'], [1, 'r']]) {
    ap(grp, brkG, stemM, sx * 0.232, 0, 0).name = `ctrl_exit_bracket_${tag}`;
    ap(grp, lampG, bodyM, sx * S.lampOffsetX, 0, 0.012, -_PI * 0.5 + 0.18).name = `ctrl_exit_lamp_${tag}`;
    ap(grp, lensG, atlas.lampLensMat, sx * S.lampOffsetX, -0.0058, 0.0438, 0.18).name = `ctrl_exit_lens_${tag}`;
  }
  grp.userData.atlasTex = atlas.tex; grp.userData.exitFaceMat = atlas.exitFaceMat; grp.userData.lampLensMat = atlas.lampLensMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

export const DAM_CREST_CLEAT_JBOX_SPEC = {
  id: 'dam_crest_cleat_and_jbox', zone: 'damCrest', batchBucket: 'dam_crest_outdoor',
  cleat: { id: 'dam_crest_mooring_cleat', x: 2.55, y: 10.00, z: -43.15, rotY: -0.35, baseWidth: 0.36, baseHeight: 0.028, baseDepth: 0.16, hornSpan: 0.54, boltCount: 4, ropeRingCount: 3 },
  jbox: { id: 'dam_crest_power_jbox', x: 6.35, y: 10.00, z: -46.05, rotY: -0.68, plinthWidth: 0.46, plinthHeight: 0.06, plinthDepth: 0.36, legTopY: 1.24, boxWidth: 0.38, boxHeight: 0.46, boxDepth: 0.22 },
  materialSpec: EXIT_SIGN_CREST_JBOX_MATERIAL_SPEC,
};

export function createDamCrestCleatAndJBox(seed = 4703) {
  const S = DAM_CREST_CLEAT_JBOX_SPEC, C = S.cleat, J = S.jbox, MS = EXIT_SIGN_CREST_JBOX_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const ironM = _m0(MS.cleatIronColor, 0.62, 0.74), ropeM = _m0(MS.ropeColor, 0.90, 0.04);
  const concM = _m0(0x767f88, 0.88, 0.04), galvM = _m0(0x72808d, 0.48, 0.74), ssM = _m0(MS.jboxSteelColor, 0.42, 0.78), atlas = _getR47Atlas(seed);

  // 1. Heavy Cast-Iron Double-Horn Mooring Cleat + 3-Ring Coiled Braided Nylon Hawser (134 tris)
  const cg = _ps(_g(), C.x, C.y, C.z); cg.name = C.id; cg.rotation.y = C.rotY;
  const cBaseG = _createLeanCapFrustumGeo(0.66, Math.SQRT1_2, C.baseHeight, 4); cBaseG.rotateY(_PI * 0.25); cBaseG.scale(C.baseWidth, 1, C.baseDepth);
  ap(cg, cBaseG, ironM, 0, C.baseHeight * 0.5, 0).name = 'dam_cleat_baseplate';
  const boltG = new THREE.ConeGeometry(0.0085, 0.009, 3, 1, true);
  let bi = 0;
  for (const bx of [-0.145, 0.145]) for (const bz of [-0.056, 0.056]) ap(cg, boltG, galvM, bx, C.baseHeight + 0.0045, bz).name = `dam_cleat_bolt_${bi++}`;
  const postG = _cy(0.026, 0.034, 0.092, 4, true);
  ap(cg, postG, ironM, -0.088, 0.074, 0).name = 'dam_cleat_post_l';
  ap(cg, postG, ironM, 0.088, 0.074, 0).name = 'dam_cleat_post_r';
  ap(cg, _tub(_crv([[-0.27, 0.148, 0], [-0.14, 0.122, 0], [0, 0.118, 0], [0.14, 0.122, 0], [0.27, 0.148, 0]].map((v) => _v3(...v))), 4, 0.025, 3, false), ironM, 0, 0, 0).name = 'dam_cleat_horn_bar';
  const coilGrp = _g(); coilGrp.name = 'dam_cleat_rope_coil';
  for (let ri = 0; ri < 3; ri += 1) {
    const r0 = 0.106 - ri * 0.004, y0 = 0.028 + ri * 0.022;
    const rg = _lth([_v2(r0 + 0.008, y0), _v2(r0 + 0.012, y0 + 0.011), _v2(r0 - 0.010, y0 + 0.021)], 6);
    rg.scale(1.42, 1, 0.60);
    ap(coilGrp, rg, ropeM, 0, 0, 0).name = `dam_cleat_rope_coil_${ri}`;
  }
  cg.add(coilGrp);

  // 2. Brushed-316SS NEMA 4X Power Distribution Junction Pedestal + Curved RMC Conduit Sweep (82 tris)
  const jg = _ps(_g(), J.x, J.y, J.z); jg.name = J.id; jg.rotation.y = J.rotY;
  const plinthG = _createLeanCapFrustumGeo(Math.SQRT1_2, Math.SQRT1_2, J.plinthHeight, 4); plinthG.rotateY(_PI * 0.25); plinthG.scale(J.plinthWidth, 1, J.plinthDepth);
  ap(jg, plinthG, concM, 0, J.plinthHeight * 0.5, 0).name = 'dam_jbox_plinth';
  const legH = J.legTopY - J.plinthHeight, legG = _cy(0.024, 0.024, legH, 4, true); legG.rotateY(_PI * 0.25);
  ap(jg, legG, galvM, -0.135, J.plinthHeight + legH * 0.5, -0.085).name = 'dam_jbox_leg_l';
  ap(jg, legG, galvM, 0.135, J.plinthHeight + legH * 0.5, -0.085).name = 'dam_jbox_leg_r';
  ap(jg, _bx(J.boxWidth, J.boxHeight, J.boxDepth), ssM, 0, 1.04, 0.02).name = 'dam_jbox_body';
  const hoodG = _createLeanCapFrustumGeo(Math.SQRT1_2, Math.SQRT1_2, 0.026, 4); hoodG.rotateY(_PI * 0.25); hoodG.scale(0.41, 1, 0.25);
  ap(jg, hoodG, ssM, 0, 1.283, 0.030, 0.16).name = 'dam_jbox_hood';
  ap(jg, _cy(0.015, 0.015, 0.068, 4, true), galvM, 0.198, 1.04, 0.095).name = 'dam_jbox_latch';
  ap(jg, _remapUvRect(_pl(0.34, 0.40), 0.01, 0.99, 0.01, 0.49), atlas.jboxFaceMat, 0, 1.04, 0.1315).name = 'dam_jbox_face';
  ap(jg, _tub(_crv([[0, 0.81, 0.02], [0, 0.72, 0.01], [0, 0.62, -0.04], [0, 0.34, -0.04], [0, 0.06, -0.04]].map((v) => _v3(...v))), 4, 0.016, 3, false), galvM, 0, 0, 0).name = 'dam_jbox_conduit_sweep';

  grp.add(cg, jg); grp.userData.atlasTex = atlas.tex; grp.userData.jboxFaceMat = atlas.jboxFaceMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

const _r48AtlasCache = new Map();
function _getR48Atlas(seed = 4801) {
  const k = seed === 4802 || seed === 4803 ? 4801 : seed;
  if (_r48AtlasCache.has(k)) return _r48AtlasCache.get(k);
  const MS = SF6_NAMEPLATE_INTERCOM_MATERIAL_SPEC, tex = createSf6NameplateAndTunnelIntercomTexture(k);
  const plateFaceMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: MS.plateRoughness, metalness: MS.plateMetalness, emissive: 0, emissiveIntensity: 0 }));
  const intercomFaceMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: MS.intercomRoughness, metalness: MS.intercomMetalness, emissive: 0, emissiveIntensity: 0 }));
  const e = { tex, plateFaceMat, intercomFaceMat };
  _r48AtlasCache.set(k, e);
  return e;
}

export const ZONE_A_SF6_MANIFOLD_SPEC = {
  id: 'zone_a_sf6_manifold_and_nameplate', zone: 'zoneA', batchBucket: 'zone_a_outdoor',
  breakerOrigin: { x: -49.40, y: 4.0, z: 0.65 },
  nameplate: { id: 'sf6_ieee_nameplate', x: -49.38, y: 4.62, z: 0.938, doorFaceZ: 0.934, width: 0.26, height: 0.16, depth: 0.008 },
  manifold: { id: 'sf6_gas_manifold', x: -49.11, y: 4.86, z: 0.78, cabSideX: -49.13, width: 0.040, height: 0.13, depth: 0.16, portCount: 3, girderY: 5.48 },
  materialSpec: SF6_NAMEPLATE_INTERCOM_MATERIAL_SPEC,
};

export function createZoneASf6ManifoldAndNameplate(seed = 4802) {
  const S = ZONE_A_SF6_MANIFOLD_SPEC, N = S.nameplate, M = S.manifold, MS = SF6_NAMEPLATE_INTERCOM_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const ssM = _m0(0x8c99a6, MS.plateRoughness, MS.plateMetalness), copM = _m0(MS.copperColor, 0.36, 0.84), brsM = _m0(MS.brassColor, 0.42, 0.80), atlas = _getR48Atlas(seed);

  // 1. IEEE C37.04 Brushed-Steel Nameplate dead-flush on lower-center cabinet door (z = 0.934, clearing latch & density gauge!)
  const ng = _ps(_g(), N.x, N.y, N.z); ng.name = N.id;
  ap(ng, _bx(N.width, N.height, N.depth), ssM, 0, 0, 0).name = 'sf6_ieee_nameplate_back';
  ap(ng, _remapUvRect(_pl(0.246, 0.146), 0.01, 0.99, 0.51, 0.99), atlas.plateFaceMat, 0, 0, N.depth * 0.5 + 0.0008).name = 'sf6_ieee_nameplate_face';
  const rivG = new THREE.ConeGeometry(0.0045, 0.0035, 4, 1, true); rivG.rotateX(_PI * 0.5);
  let ri = 0;
  for (const rx of [-0.114, 0.114]) for (const ry of [-0.064, 0.064]) ap(ng, rivG, ssM, rx, ry, N.depth * 0.5 + 0.0018).name = `sf6_ieee_rivet_${ri++}`;

  // 2. 3-Port SF6 Gas-Servicing Manifold Block, Brass DILO Valve Caps & Copper Capillary Tubes rising to girder (y = 5.48)
  const mg = _ps(_g(), M.x, M.y, M.z); mg.name = M.id;
  ap(mg, _bx(M.width, M.height, M.depth), ssM, 0, 0, 0).name = 'sf6_manifold_block';
  const capG = _createLeanCapFrustumGeo(0.010, 0.012, 0.024, 6); capG.rotateZ(-_PI * 0.5);
  const riseY = M.girderY - M.y;
  for (let i = 0; i < 3; i += 1) {
    const lz = (i - 1) * 0.048;
    ap(mg, capG, brsM, M.width * 0.5 + 0.012, 0, lz).name = `sf6_dilo_port_${i}`;
    const cCurve = _crv([_v3(0.004, 0.065, lz), _v3(0.006, 0.24, lz * 0.85 - 0.02), _v3(-0.006, 0.46, lz * 0.65 - 0.07), _v3(-0.016, riseY, lz * 0.55 - 0.09)]);
    ap(mg, _tub(cCurve, 3, 0.0042, 3, false), copM, 0, 0, 0).name = `sf6_capillary_${i}`;
  }
  grp.add(ng, mg); grp.userData.atlasTex = atlas.tex; grp.userData.plateFaceMat = atlas.plateFaceMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

export const TUNNEL_INTERCOM_TRAPEZE_SPEC = {
  id: 'tunnel_intercom_and_trapeze', zone: 'tunnel', batchBucket: 'tunnel_indoor',
  wallFaceX: -6.20,
  intercom: { id: 'tunnel_intercom_box', x: -6.20, y: 1.24, z: 46.12, width: 0.24, height: 0.34, depth: 0.11, conduitTopY: 1.66 },
  trapezes: [
    { id: 'tunnel_unistrut_trapeze_0', xMin: -6.20, xMax: -5.84, y: 2.28, topY: 4.25, z: 46.50 },
    { id: 'tunnel_unistrut_trapeze_1', xMin: -6.20, xMax: -5.84, y: 2.28, topY: 4.25, z: 48.70 },
  ],
  materialSpec: SF6_NAMEPLATE_INTERCOM_MATERIAL_SPEC,
};

export function createTunnelIntercomAndTrapeze(seed = 4803) {
  const S = TUNNEL_INTERCOM_TRAPEZE_SPEC, I = S.intercom, MS = SF6_NAMEPLATE_INTERCOM_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const alM = _m0(MS.intercomColor, MS.intercomRoughness, MS.intercomMetalness), galvM = _m0(0x748290, 0.46, 0.76), redM = _m0(0xb42420, 0.42, 0.28), atlas = _getR48Atlas(seed);

  // 1. IP66 Weatherproof Cast-Aluminum Tunnel Emergency Intercom Call Box flush on west wall (wallFaceX = -6.20, facing +X)
  const ig = _ps(_g(), I.x, I.y, I.z); ig.name = I.id;
  ap(ig, _bb(I.depth, I.height, I.width, 0.008, 0.5), alM, I.depth * 0.5, 0, 0).name = 'tunnel_intercom_body';
  ap(ig, _bx(0.126, 0.016, 0.252), alM, 0.065, 0.175, 0, 0, 0, -0.14).name = 'tunnel_intercom_hood';
  ap(ig, _remapUvRect(_pl(0.214, 0.304), 0.01, 0.99, 0.01, 0.49), atlas.intercomFaceMat, I.depth + 0.0012, 0, 0, 0, _PI * 0.5).name = 'tunnel_intercom_face';
  const btnG = _createLeanCapFrustumGeo(0.016, 0.019, 0.016, 5); btnG.rotateZ(-_PI * 0.5);
  ap(ig, btnG, redM, I.depth + 0.008, -0.036, -0.044).name = 'tunnel_intercom_button';
  const dropH = I.conduitTopY - (I.y + I.height * 0.5);
  ap(ig, _cy(0.014, 0.014, dropH, 4, true), galvM, 0.056, I.height * 0.5 + dropH * 0.5, 0).name = 'tunnel_intercom_conduit';
  ap(ig, _cy(0.020, 0.020, 0.024, 4, true), galvM, 0.056, I.height * 0.5 + 0.014, 0).name = 'tunnel_intercom_hub';
  grp.add(ig);

  // 2. 2 Galvanized Unistrut Pipe/Cable Trapeze Hanger Brackets (z = 46.50 & 48.70, clearing pipes, bulkhead light & ribs!)
  const barG = _bx(0.36, 0.036, 0.042), rodH = 1.97, rodG = _cy(0.006, 0.006, rodH, 4, true), ancG = _bx(0.090, 0.016, 0.044);
  S.trapezes.forEach((T, i) => {
    const tg = _ps(_g(), (T.xMin + T.xMax) * 0.5, T.y, T.z); tg.name = T.id;
    ap(tg, barG, galvM, 0, 0, 0).name = `tunnel_unistrut_bar_${i}`;
    ap(tg, rodG, galvM, 0.115, rodH * 0.5, 0).name = `tunnel_unistrut_rod_${i}_0`;
    ap(tg, rodG, galvM, 0.165, rodH * 0.5, 0).name = `tunnel_unistrut_rod_${i}_1`;
    ap(tg, ancG, galvM, 0.140, rodH - 0.008, 0).name = `tunnel_unistrut_anchor_${i}`;
    grp.add(tg);
  });

  grp.userData.atlasTex = atlas.tex; grp.userData.intercomFaceMat = atlas.intercomFaceMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

const _r49AtlasCache = new Map();
function _getR49Atlas(seed = 4901) {
  const k = seed === 4902 || seed === 4903 ? 4901 : seed;
  if (_r49AtlasCache.has(k)) return _r49AtlasCache.get(k);
  const MS = SPRINKLER_RISER_SUMP_FLOW_MATERIAL_SPEC, tex = createSprinklerRiserAndSumpFlowTexture(k);
  const riserSignMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: MS.signRoughness, metalness: MS.signMetalness, emissive: 0, emissiveIntensity: 0 }));
  const checkTagMat = _sr(_sm({ color: 0xffffff, map: tex.map, roughness: MS.brassRoughness, metalness: MS.brassMetalness, emissive: 0, emissiveIntensity: 0 }));
  const stencilMat = _sr(_sm({
    color: 0xffffff, map: tex.map, roughness: MS.stencilRoughness, metalness: 0.04,
    transparent: true, opacity: MS.stencilOpacity, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    emissive: 0, emissiveIntensity: 0,
  }));
  const e = { tex, riserSignMat, checkTagMat, stencilMat };
  _r49AtlasCache.set(k, e);
  return e;
}

export const CTRL_SPRINKLER_RISER_SPEC = {
  id: 'ctrl_sprinkler_riser_tree', zone: 'controlRoom', batchBucket: 'ctrl_indoor',
  x: 7.46, minY: 4.030, maxY: 7.660, wallFaceZ: -21.60, pipeZ: -21.48, pipeRadius: 0.044,
  alarmValveY: 5.45, gaugeSupplyY: 5.24, gaugeSystemY: 5.68, signY: 5.96, gongY: 6.38,
  materialSpec: SPRINKLER_RISER_SUMP_FLOW_MATERIAL_SPEC,
};

export function createControlSprinklerRiserTree(seed = 4902) {
  const S = CTRL_SPRINKLER_RISER_SPEC, MS = SPRINKLER_RISER_SUMP_FLOW_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, 0, S.pipeZ); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const redM = _m0(MS.riserRedColor, MS.riserRoughness, MS.riserMetalness);
  const brsM = _m0(MS.brassColor, MS.brassRoughness, MS.brassMetalness);
  const stlM = _m0(0x4c5864, 0.50, 0.72), atlas = _getR49Atlas(seed);
  // 1. Bolted floor flange seated dead-flush ON TOP of ctrlDryFloor (minY = 4.030) + vertical Schedule-40 riser & wall clamps
  const flG = _createLeanCapFrustumGeo(0.096, 0.104, 0.024, 6);
  ap(grp, flG, stlM, 0, S.minY + 0.012, 0).name = 'ctrl_riser_floor_flange';
  const pipeH = S.maxY - S.minY;
  ap(grp, _cy(S.pipeRadius, S.pipeRadius, pipeH, 6, true), redM, 0, S.minY + pipeH * 0.5, 0).name = 'ctrl_riser_pipe';
  const clampG = _bx(0.11, 0.030, 0.12);
  ap(grp, clampG, stlM, 0, 4.72, -0.06).name = 'ctrl_riser_clamp_0';
  ap(grp, clampG, stlM, 0, 6.94, -0.06).name = 'ctrl_riser_clamp_1';
  // 2. Bulged flanged alarm check-valve body at y = 5.45
  const vg = _ps(_g(), 0, S.alarmValveY, 0); vg.name = 'ctrl_riser_alarm_valve';
  ap(vg, _cy(0.080, 0.080, 0.28, 6, true), redM, 0, 0, 0).name = 'ctrl_riser_alarm_valve_body';
  const vFlG = _bx(0.174, 0.026, 0.174);
  ap(vg, vFlG, redM, 0, 0.153, 0).name = 'ctrl_riser_valve_flange_top';
  ap(vg, vFlG, redM, 0, -0.153, 0).name = 'ctrl_riser_valve_flange_bot';
  grp.add(vg);
  // 3. Brass trim piping bypass loop & test drain cock flanking alarm valve (+X side, clear of loto_ctrl & acoustic panel!)
  const tg = _g(); tg.name = 'ctrl_riser_brass_trim';
  const loopCrv = _crv([[0.042, 5.20, 0.01], [0.128, 5.24, 0.03], [0.128, 5.66, 0.03], [0.042, 5.70, 0.01]].map((v) => _v3(...v)));
  ap(tg, _tub(loopCrv, 3, 0.011, 3, false), brsM, 0, 0, 0).name = 'ctrl_riser_brass_loop';
  const cockG = _cy(0.010, 0.010, 0.048, 4, true); cockG.rotateZ(_PI * 0.5);
  ap(tg, cockG, brsM, 0.144, 5.45, 0.036).name = 'ctrl_riser_drain_cock';
  grp.add(tg);
  // 4. Twin 0-200 PSI analog brass pressure gauges (y = 5.24 supply & y = 5.68 system) facing +Z (UV -> top-right dial!)
  const gBezelG = _cy(0.040, 0.040, 0.024, 6, true); gBezelG.rotateX(_PI * 0.5);
  const gDialG = _ci(0.038, 6), guv = gDialG.attributes.uv;
  if (guv) { for (let i = 0; i < guv.count; i += 1) guv.setXY(i, 0.75 + (guv.getX(i) - 0.5) * 0.352, 0.797 + (guv.getY(i) - 0.5) * 0.352); guv.needsUpdate = true; }
  for (const [nm, gy] of [['ctrl_riser_gauge_supply', S.gaugeSupplyY], ['ctrl_riser_gauge_system', S.gaugeSystemY]]) {
    const gg = _ps(_g(), 0.108, gy, 0.050); gg.name = nm;
    ap(gg, gBezelG, brsM, 0, 0, 0).name = `${nm}_case`;
    ap(gg, gDialG, atlas.riserSignMat, 0, 0, 0.0128).name = `${nm}_face`;
    grp.add(gg);
  }
  // 5. Domed red cast-iron water-motor alarm gong bell at y = 6.38
  const gongG = _createLeanCapFrustumGeo(0.050, 0.088, 0.046, 8); gongG.rotateX(_PI * 0.5);
  ap(grp, gongG, redM, 0, S.gongY, 0.058).name = 'ctrl_riser_water_gong';
  // 6. Bolted NFPA 13 "WET PIPE SPRINKLER · 85 PSI" enameled steel sign at y = 5.96 facing +Z (UV -> top-left quadrant!)
  const sg = _ps(_g(), 0, S.signY, 0.052); sg.name = 'ctrl_riser_sign_plate';
  ap(sg, _bx(0.27, 0.18, 0.008), redM, 0, 0, 0).name = 'ctrl_riser_sign_back';
  ap(sg, _remapUvRect(_pl(0.258, 0.168), 0.01, 0.49, 0.51, 0.99), atlas.riserSignMat, 0, 0, 0.0048).name = 'ctrl_riser_sign_face';
  grp.add(sg);
  grp.userData.atlasTex = atlas.tex; grp.userData.riserSignMat = atlas.riserSignMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

export const ZONE_B_SUMP_FLOW_VALVE_SPEC = {
  id: 'zone_b_sump_flow_and_check_valve', zone: 'zoneB', batchBucket: 'zone_b_outdoor',
  stencil: { id: 'zone_b_sump_flow_stencil', x: 40.96, y: 0.005, z: 9.84, width: 1.20, depth: 0.38, rotY: -0.06 },
  checkValve: { id: 'pump_b1_check_valve_tag', x: 43.62, y: 1.30, z: 8.640, rotY: -0.24, voluteCenterX: 43.78, voluteCenterZ: 8.0, voluteRadius: 0.66 },
  materialSpec: SPRINKLER_RISER_SUMP_FLOW_MATERIAL_SPEC,
};

export function createZoneBSumpFlowAndCheckValve(seed = 4903) {
  const S = ZONE_B_SUMP_FLOW_VALVE_SPEC, T = S.stencil, V = S.checkValve, MS = SPRINKLER_RISER_SUMP_FLOW_MATERIAL_SPEC, ap = addPart;
  const grp = _g(); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const brsM = _m0(MS.brassColor, MS.brassRoughness, MS.brassMetalness), atlas = _getR49Atlas(seed);
  // 1. Weathered Sump Drainage Directional Flow Stencil dead-flush at y = 0.005 pointing toward zone_b_sump_manway
  const stG = _remapUvRect(_pl(T.width, T.depth), 0.01, 0.99, 0.01, 0.49); stG.rotateX(-_PI * 0.5);
  const stMesh = ap(grp, stG, atlas.stencilMat, T.x, T.y, T.z, 0, T.rotY, 0);
  stMesh.name = T.id; stMesh.renderOrder = 2;
  // 2. Brass Swing Check-Valve Trim Boss, Hex Swing-Pin Cap, Twin Mounting Studs & Brushed-Brass "CV-B01" P&ID Tag
  const vg = _ps(_g(), V.x, V.y, V.z); vg.name = V.id; vg.rotation.y = V.rotY;
  ap(vg, _bx(0.16, 0.088, 0.036), brsM, 0, 0, 0.008).name = 'pump_check_valve_boss';
  const hexG = _createLeanCapFrustumGeo(0.022, 0.024, 0.032, 6); hexG.rotateX(_PI * 0.5);
  ap(vg, hexG, brsM, -0.044, 0, 0.034).name = 'pump_check_valve_hex_cap';
  const studG = _createLeanCapFrustumGeo(0.006, 0.007, 0.014, 6); studG.rotateX(_PI * 0.5);
  ap(vg, studG, brsM, 0.002, 0.024, 0.034).name = 'pump_check_valve_stud_l';
  ap(vg, studG, brsM, 0.068, 0.024, 0.034).name = 'pump_check_valve_stud_r';
  ap(vg, _bx(0.084, 0.048, 0.008), brsM, 0.036, -0.004, 0.030).name = 'pump_check_valve_pid_plate';
  ap(vg, _remapUvRect(_pl(0.078, 0.042), 0.515, 0.985, 0.512, 0.598), atlas.checkTagMat, 0.036, -0.004, 0.0348).name = 'pump_check_valve_pid_face';
  grp.add(vg);
  grp.userData.atlasTex = atlas.tex; grp.userData.stencilMat = atlas.stencilMat; grp.userData.checkTagMat = atlas.checkTagMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

const _r50AtlasCache = new Map();
function _getR50Atlas(seed = 5001) {
  const k = seed === 5002 || seed === 5003 ? 5001 : seed;
  if (_r50AtlasCache.has(k)) return _r50AtlasCache.get(k);
  const MS = COMMISSIONING_PLAQUE_ROLLMARK_MATERIAL_SPEC, tex = createCommissioningPlaquesAndRollmarkTexture(k);
  const mk = (r, m) => _sr(_sm({ color: 0xffffff, map: tex, roughness: r, metalness: m, emissive: 0, emissiveIntensity: 0 }));
  const e = { tex, blueprintMat: mk(MS.blueprintRoughness, MS.blueprintMetalness), plaqueMat: mk(MS.plaqueRoughness, MS.plaqueMetalness) };
  _r50AtlasCache.set(k, e);
  return e;
}

const _addFrameRails = (grp, w, h, t, d, z, mat, pre) => {
  const rH = _bx(w, t, d), rV = _bx(t, h - t * 2, d);
  for (const [s, n] of [[1, 'top'], [-1, 'bot']]) addPart(grp, rH, mat, 0, s * (h * 0.5 - t * 0.5), z).name = `${pre}_${n}`;
  for (const [s, n] of [[-1, 'left'], [1, 'right']]) addPart(grp, rV, mat, s * (w * 0.5 - t * 0.5), 0, z).name = `${pre}_${n}`;
};

export const CTRL_TURBINE_SCHEMATIC_SPEC = {
  id: 'ctrl_turbine_schematic_plaque', zone: 'controlRoom', batchBucket: 'ctrl_indoor',
  x: -2.76, y: 6.62, wallFaceZ: -21.60, width: 0.92, height: 0.56, depth: 0.032,
  materialSpec: COMMISSIONING_PLAQUE_ROLLMARK_MATERIAL_SPEC,
};

export function createControlTurbineSchematicPlaque(seed = 5002) {
  const S = CTRL_TURBINE_SCHEMATIC_SPEC, MS = COMMISSIONING_PLAQUE_ROLLMARK_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.wallFaceZ); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const frameM = _m0(MS.frameColor, MS.frameRoughness, MS.frameMetalness), studM = _m0(MS.studColor, MS.studRoughness, MS.studMetalness), atlas = _getR50Atlas(seed);
  ap(grp, _bx(S.width, S.height, 0.010), frameM, 0, 0, 0.005).name = 'ctrl_turbine_schematic_back';
  _addFrameRails(grp, S.width, S.height, 0.030, S.depth, S.depth * 0.5, frameM, 'ctrl_turbine_schematic_rail');
  const studG = new THREE.ConeGeometry(0.0085, 0.006, 4, 1, true); studG.rotateX(_PI * 0.5);
  let si = 0;
  for (const sx of [-0.445, 0.445]) for (const sy of [-0.265, 0.265]) ap(grp, studG, studM, sx, sy, S.depth - 0.003).name = `ctrl_turbine_schematic_stud_${si++}`;
  ap(grp, _remapUvRect(_pl(S.width - 0.060, S.height - 0.060), 0.01, 0.99, 0.51, 0.99), atlas.blueprintMat, 0, 0, 0.012).name = 'ctrl_turbine_schematic_face';
  grp.userData.atlasTex = atlas.tex; grp.userData.blueprintMat = atlas.blueprintMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}

export const DAM_CREST_COMMISSIONING_PLAQUE_SPEC = {
  id: 'dam_crest_commissioning_plaque', zone: 'damCrest', batchBucket: 'dam_crest_outdoor',
  x: -23.15, y: 11.22, wallFaceZ: -51.200, width: 1.16, height: 0.70, depth: 0.042,
  materialSpec: COMMISSIONING_PLAQUE_ROLLMARK_MATERIAL_SPEC,
};

export function createDamCrestCommissioningPlaque(seed = 5003) {
  const S = DAM_CREST_COMMISSIONING_PLAQUE_SPEC, MS = COMMISSIONING_PLAQUE_ROLLMARK_MATERIAL_SPEC, ap = addPart;
  const grp = _ps(_g(), S.x, S.y, S.wallFaceZ); grp.name = S.id; grp.userData.batchBucket = S.batchBucket;
  const brzM = _m0(MS.plaqueBronzeColor, MS.plaqueRoughness, MS.plaqueMetalness), trimM = _m0(MS.plaqueTrimColor, 0.44, 0.78), atlas = _getR50Atlas(seed);
  ap(grp, _bx(S.width, S.height, 0.018), brzM, 0, 0, 0.009).name = 'dam_crest_commissioning_plinth';
  ap(grp, _bx(S.width - 0.044, S.height - 0.044, 0.012), brzM, 0, 0, 0.024).name = 'dam_crest_commissioning_bezel';
  _addFrameRails(grp, S.width - 0.036, S.height - 0.044, 0.030, 0.012, 0.034, trimM, 'dam_crest_commissioning_rail');
  const hexG = new THREE.ConeGeometry(0.015, 0.010, 6, 1, true); hexG.rotateX(_PI * 0.5);
  let si = 0;
  for (const sx of [-0.515, 0.515]) for (const sy of [-0.285, 0.285]) ap(grp, hexG, trimM, sx, sy, 0.037).name = `dam_crest_commissioning_stud_${si++}`;
  ap(grp, _remapUvRect(_pl(S.width - 0.108, S.height - 0.108), 0.01, 0.64, 0.01, 0.49), atlas.plaqueMat, 0, 0, 0.0312).name = 'dam_crest_commissioning_face';
  grp.userData.atlasTex = atlas.tex; grp.userData.plaqueMat = atlas.plaqueMat;
  grp.traverse((o) => { _sr(o); if (o.isMesh) o.userData.batchBucket = S.batchBucket; });
  return grp;
}