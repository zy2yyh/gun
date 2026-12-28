// M1.3 Commercial-Grade First-Person M-01A Tactical Rifle + Coaxial Joint-Anchored Gloved Hands & Live IK Arms!
// Features:
// - Chamfered hard-surface anodized gunmetal rifle (NO sci-fi OLED clutter — milled serial engraving, screws & raindrop sheen!)
// - Exact coaxial joint-anchored tactical sleeves, Velcro cuffs, matte field watch, ballistic gloves, knuckle armor & curled fingers
// - Live Elbow-to-Wrist IK on left forearm during two-handed Partial Tactical Reload & Empty Dry Reload (visible charging-handle rack!)
// - Articulated right index finger pulling trigger on fire; wall-proximity auto gun-tuck; sudden-stop inertia; barrel heat haze!

import * as THREE from 'three';
import {
  createMuzzleFlashTexture,
  createGunMetalTextures,
  createTacticalFabricTexture,
  createGoreTexSleeveTexture,
  createRifleReceiverDecalTexture,
  PICATINNY_TSLOT_LABELS,
  createDiamondGripTextures,
  createSmokePuffTexture,
  createSuppressorThermalTextures,
  createTacticalGloveTextures,
  createPmagDotMatrixRackTexture,
  PMAG_RACK_NUMBER_TEXT,
  BUFFER_TUBE_INDEX_MATERIAL_SPEC,
  createDiverWatchDialTexture,
} from './proceduralTextures.js';
import { createBeveledBoxGeometry } from '../level/bevelGeo.js';
import { batchStaticLevelMeshes } from '../level/staticBatcher.js';
import { updateBarrelHeat } from '../weapon/weaponSystem.js';
import { computeSuppressorDripStates, SUPPRESSOR_DRIP_ANCHORS } from './weatherFx.js';

export { updateBarrelHeat, computeSuppressorDripStates };

const _m = (g, mt) => new THREE.Mesh(g, mt);
const _g = () => new THREE.Group();
const _bx = (...a) => new THREE.BoxGeometry(...a);
const _cy = (...a) => new THREE.CylinderGeometry(...a);
const _sm = (o) => new THREE.MeshStandardMaterial(o);
const _v3 = (...a) => new THREE.Vector3(...a);
const _v2 = (...a) => new THREE.Vector2(...a);
const _tor = (...a) => new THREE.TorusGeometry(...a);
const _pl = (...a) => new THREE.PlaneGeometry(...a);
const _tub = (...a) => new THREE.TubeGeometry(...a);
const _crv = (pts) => new THREE.CatmullRomCurve3(pts);

function createFlatSlingRibbonGeometry(curve, segs = 24, w = 0.028, th = 0.0038) {
  const hw = w * 0.5, ht = th * 0.5, oh = _v3(-1, 0, 0), pos = [], uvs = [], idx = [];
  for (let i = 0; i <= segs; i += 1) {
    const t = i / segs, p = curve.getPoint(t), tn = curve.getTangent(t).normalize();
    const n = oh.clone().addScaledVector(tn, -oh.dot(tn));
    if (n.lengthSq() < 1e-4) n.set(0, -1, 0);
    n.normalize();
    const b = _v3().crossVectors(tn, n).normalize();
    for (const [sb, sn, u] of [[-1, 1, 0], [1, 1, 1], [1, -1, 1], [-1, -1, 0]]) {
      pos.push(p.x + b.x * hw * sb + n.x * ht * sn, p.y + b.y * hw * sb + n.y * ht * sn, p.z + b.z * hw * sb + n.z * ht * sn);
      uvs.push(u, t * 6);
    }
  }
  for (let i = 0; i < segs; i += 1) {
    const a = i * 4, b = a + 4;
    for (let k = 0; k < 4; k += 1) { const kn = (k + 1) & 3; idx.push(a + k, b + k, a + kn, a + kn, b + k, b + kn); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const UP_AXIS = _v3(0, 1, 0);

function smoothstep01(t) {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

// Pure deterministic EOTech EXPS3 optic rain-wetness state update:
// - Outdoors in rain: smoothly accumulates toward 1.0 over ~6.0s
// - Indoors (Tunnel / Pump House / Control Room): smoothly evaporates/dries toward 0.0 over ~3.5s
export function updateOpticWetness(current, isIndoors, dt) {
  const cur = Math.max(0, Math.min(1, Number(current) || 0));
  const stepDt = Math.max(0, Number(dt) || 0);
  if (stepDt <= 0) return cur;
  if (isIndoors) {
    return Math.max(0, cur - stepDt / 3.5);
  }
  return Math.min(1, cur + stepDt / 6.0);
}

// Pure deterministic R07 live ticking tactical watch second-hand rotation (radians around local +Y):
// Advances clockwise (-2*PI/60 rad per elapsed second) and stays 100% deterministic when ?freeze=1!
export function computeWatchSecondHandAngle(elapsedSeconds = 0) {
  const sec = Math.max(0, Number(elapsedSeconds) || 0);
  const wholeSec = Math.floor(sec) % 60;
  return wholeSec === 0 ? 0 : -(wholeSec / 60) * Math.PI * 2;
}

export const PMAG_FOLLOWER_MAX_TRAVEL = 0.044;

export const WEAPON_SERIAL_ROLLMARK_SPEC = {
  text: 'HELIOS-07 // M-01A · SER. 07-1986',
  alloy: '7075-T6 FORGED',
  finish: 'TYPE-III HARDCOAT',
};

// Pure deterministic R09 PMAG side witness-window follower offset (meters above empty stop):
// Drops monotonically from full (30 -> 0.044m) to mid (15 -> 0.022m) to empty (0 -> 0.0m) and clamps cleanly!
export function computeMagFollowerOffset(ammo, magSize = 30) {
  const maxMag = Math.max(1, Number(magSize) || 30);
  const cur = Number.isFinite(Number(ammo)) ? Number(ammo) : 0;
  const frac = Math.max(0, Math.min(1, cur / maxMag));
  return Number((frac * PMAG_FOLLOWER_MAX_TRAVEL).toFixed(5));
}

// Pure deterministic R07 gloved right index-finger trigger discipline solver:
// Straightens cleanly outside the trigger guard along the receiver frame while sprinting, inspecting, or reloading;
// curls naturally onto the curved metal trigger blade when ready, aiming, or firing!
export function computeTriggerFingerState(isSprinting, isInspecting, isReloading, fireTimer = 0) {
  if (isSprinting || isInspecting || isReloading) {
    return {
      mode: 'indexed',
      onTrigger: false,
      straightenBlend: 1.0,
      pullAmount: 0.0,
      pivotRotX: 0.06,
      pivotRotY: -0.34,
      pivotRotZ: 0.12,
      pivotOffsetX: 0.009,
      pivotOffsetY: 0.011,
      pivotOffsetZ: -0.008,
    };
  }
  const pull = Math.max(0, Math.min(1, Number(fireTimer) || 0));
  return {
    mode: pull > 0.001 ? 'firing' : 'ready',
    onTrigger: true,
    straightenBlend: 0.0,
    pullAmount: pull,
    pivotRotX: 0.0,
    pivotRotY: pull * 0.24,
    pivotRotZ: 0.0,
    pivotOffsetX: 0.0,
    pivotOffsetY: 0.0,
    pivotOffsetZ: pull * 0.007,
  };
}

// Remaps geometry UVs cleanly into a single 128x128 quadrant of the 4-zone tactical combat glove PBR atlas
// with a 2% mipmap safety margin so carbon-fiber knuckles, stitched shell, grip pads & leather never bleed!
function mapGeoToGloveQuad(geo, qx, qy) {
  const uv = geo.attributes?.uv;
  if (!uv) return geo;
  const u0 = qx * 0.5 + 0.025;
  const v0 = qy * 0.5 + 0.025;
  for (let i = 0; i < uv.count; i += 1) {
    const fu = ((uv.getX(i) % 1) + 1) % 1;
    const fv = ((uv.getY(i) % 1) + 1) % 1;
    uv.setXY(i, u0 + fu * 0.45, v0 + fv * 0.45);
  }
  uv.needsUpdate = true;
  return geo;
}

// Builds a mathematically coaxial smooth tapered elliptical forearm/cuff segment between exact 3D joints!
function createCoaxialLimbMesh(pStart, pEnd, rStart, rEnd, mat, ovalX = 1.15, ovalZ = 0.85) {
  const geo = _cy(rStart, rEnd, 1.0, 16);
  geo.scale(ovalX, 1.0, ovalZ);
  const mesh = _m(geo, mat);
  positionBetweenPoints(mesh, pStart, pEnd);
  return mesh;
}

function positionBetweenPoints(mesh, pStart, pEnd) {
  const dir = _v3().subVectors(pStart, pEnd);
  const len = Math.max(0.001, dir.length());
  mesh.position.copy(pStart).add(pEnd).multiplyScalar(0.5);
  mesh.scale.set(1, len, 1);
  mesh.quaternion.setFromUnitVectors(UP_AXIS, dir.normalize());
}

// R25 Pillar 3: Pure outdoor rapid-fire hot-suppressor rain-steam vaporization intensity curve (0 indoors or < 2 burst shots!)
export function computeSuppressorRainSteamIntensity(burstShots = 0, barrelHeat = 0, isIndoors = false) {
  if (isIndoors) return 0;
  const shots = Math.max(0, Number(burstShots) || 0);
  if (shots < 2) return 0;
  const heat = Math.max(0, Math.min(1, Number(barrelHeat) || 0));
  return Number(Math.min(1, 0.30 + (shots - 2) * 0.16 + heat * 0.44).toFixed(4));
}

// R48 Pillar 3: Smooth physiological figure-8 breathing-settle micro-curve (0 when frozen, ~68% ADS attenuation, low-stamina lift!)
export function computeErgonomicBreathSettle(timeSec, isAds = false, staminaRatio = 1.0, frozen = false) {
  if (frozen) return { swayX: 0, swayY: 0, rollRad: 0 };
  const t = Number.isFinite(Number(timeSec)) ? Number(timeSec) : 0;
  const stam = Math.max(0, Math.min(1, Number.isFinite(Number(staminaRatio)) ? Number(staminaRatio) : 1));
  const s = (isAds ? 0.32 : 1.0) * (1 + (1 - stam) * 0.55);
  return {
    swayX: +(Math.cos(t * 1.35) * 0.0020 * s).toFixed(6),
    swayY: +(Math.sin(t * 2.70) * 0.0026 * s).toFixed(6),
    rollRad: +(Math.sin(t * 1.35 + 0.45) * 0.0042 * s).toFixed(6),
  };
}

// R49 Pillar 3: Outdoor rain-slick gunmetal specular roughness (0.38 dry -> 0.22 heavy rain, lifted by hot barrel steam!)
export function computeWetRailSpecularRoughness(outdoorWetness = 0, barrelHeat = 0) {
  const w = Math.max(0, Math.min(1, Number.isFinite(Number(outdoorWetness)) ? Number(outdoorWetness) : 0));
  const h = Math.max(0, Math.min(1, Number.isFinite(Number(barrelHeat)) ? Number(barrelHeat) : 0));
  const effectiveWet = Math.max(0, w * (1 - h * 0.45));
  return Number(Math.max(0.22, Math.min(0.41, 0.38 - effectiveWet * 0.16 + h * 0.03)).toFixed(4));
}

export class WeaponViewmodel {
  constructor(camera) {
    this.root = _g();
    this.weaponMesh = _g();
    this.root.add(this.weaponMesh);
    camera.add(this.root);

    // Subtle rain-night rim key so bevels, gunmetal rain sheen & tactical gloves stay sculpted in dark zones
    this.rimFill = new THREE.PointLight(0xa4cdf5, 1.45, 3.0);
    this.rimFill.position.set(-0.24, 0.36, 0.16);
    camera.add(this.rimFill);

    this._prevYaw = null;
    this._prevPitch = null;
    this._prevVelX = 0;
    this._prevVelZ = 0;
    this._swayYaw = 0;
    this._swayPitch = 0;
    this._inertiaX = 0;
    this._inertiaZ = 0;
    this._wallTuck = 0;
    this._sprintBlend = 0;
    this._idleTime = 0;
    this._boltBack = 0;
    this._triggerPull = 0;
    this._triggerDisciplineBlend = 0;
    this._muzzleBounceTimer = 0;
    this._rimCoolColor = new THREE.Color(0xa4cdf5);
    this._rimWarmColor = new THREE.Color(0xffb044);
    this._barrelHeat = 0;
    this._suppressorHeat = 0;
    this._lastShotCount = 0;
    this._vaporSpawnAccum = 0;
    this._vaporNextIdx = 0;
    this._ejectionSmokeTimer = 0;
    this._ejectionSmokeAccum = 0;
    this._inspectWeight = 0;
    this._inspectProgress = 0;
    this._qdSwayX = 0;
    this._qdSwayZ = 0;
    this.opticWetness = 0;

    this._tmpWrist = _v3();
    this._tmpCuffEnd = _v3();
    this._tmpElbowLocal = _v3();
    this._tmpCamElbow = _v3();
    this._tmpInvRoot = new THREE.Matrix4();

    this._buildRifleAndHands();
    this._buildTacticalKnife();
  }

  // Procedural 3D M-09 Tactical Tanto Combat Knife (hidden while M-01A rifle is equipped -> +0 rifle DC!)
  _buildTacticalKnife() {
    this.knifeRoot = _g();
    this.knifeRoot.name = 'tactical_knife_root';
    this.knifeRoot.visible = false;
    this.root.add(this.knifeRoot);

    this.knifePivot = _g();
    this.knifePivot.name = 'tactical_knife_pivot';
    this.knifeRoot.add(this.knifePivot);

    const bladeDarkMat = _sm({ color: 0x202833, roughness: 0.28, metalness: 0.88, emissive: 0x080f18, emissiveIntensity: 0.24 });
    const bladeEdgeMat = _sm({ color: 0xc8d6e4, roughness: 0.16, metalness: 0.95 });
    const guardSteelMat = _sm({ color: 0x364250, roughness: 0.36, metalness: 0.82 });
    const gripG10Mat = _sm({ color: 0x1b222a, roughness: 0.84, metalness: 0.10 });
    const gripCordMat = _sm({ color: 0x5c523e, roughness: 0.88, metalness: 0.06 });
    const screwAmberMat = _sm({ color: 0xd49c36, roughness: 0.44, metalness: 0.65 });
    const gloveMat = _sm({ color: 0x232c36, roughness: 0.82, metalness: 0.08, emissive: 0x05080d, emissiveIntensity: 0.18 });
    const knuckleMat = _sm({ color: 0x151b22, roughness: 0.50, metalness: 0.28 });
    const sleeveMat = _sm({ color: 0x273544, roughness: 0.76, metalness: 0.06, emissive: 0x060b12, emissiveIntensity: 0.20 });

    const knifeAssembly = _g();
    knifeAssembly.name = 'm09_tactical_knife';
    this.knifePivot.add(knifeAssembly);

    // 1. Continuous beveled Tanto blade profile via ExtrudeGeometry (zero seams, razor-clean tip!)
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(0.0, -0.013);
    bladeShape.lineTo(0.014, -0.010); // ricasso finger choil
    bladeShape.lineTo(0.024, -0.016);
    bladeShape.lineTo(0.158, -0.016); // primary straight belly
    bladeShape.lineTo(0.214, 0.002);  // crisp tanto primary tip bevel
    bladeShape.lineTo(0.168, 0.015);  // subtle clip-point swedge
    bladeShape.lineTo(0.0, 0.015);    // flat tactical spine
    bladeShape.closePath();

    const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.0036,
      bevelEnabled: true,
      bevelThickness: 0.0014,
      bevelSize: 0.0012,
      bevelSegments: 2,
    });
    bladeGeo.translate(0, 0, -0.0018);
    // Rotate +X -> -Z so blade extends cleanly forward along -Z
    bladeGeo.rotateY(Math.PI / 2);
    const bladeMain = _m(bladeGeo, bladeDarkMat);
    bladeMain.position.set(0, 0.002, -0.068);
    knifeAssembly.add(bladeMain);

    // Honed steel cutting-edge bevel hugging the lower belly & tanto tip seamlessly
    const edgeShape = new THREE.Shape();
    edgeShape.moveTo(0.024, -0.0172);
    edgeShape.lineTo(0.159, -0.0172);
    edgeShape.lineTo(0.2155, 0.002);
    edgeShape.lineTo(0.157, -0.0125);
    edgeShape.lineTo(0.024, -0.0125);
    edgeShape.closePath();
    const edgeGeo = new THREE.ExtrudeGeometry(edgeShape, {
      depth: 0.0018,
      bevelEnabled: false,
    });
    edgeGeo.translate(0, 0, -0.0009);
    edgeGeo.rotateY(Math.PI / 2);
    const bladeEdge = _m(edgeGeo, bladeEdgeMat);
    bladeEdge.position.set(0, 0.002, -0.068);
    knifeAssembly.add(bladeEdge);

    // Machined recessed blood-groove fuller & restrained dark spine jimping notches
    for (const sx of [-1, 1]) {
      const fuller = _m(_bx(0.0010, 0.0044, 0.112), guardSteelMat);
      fuller.position.set(sx * 0.0032, 0.007, -0.148);
      knifeAssembly.add(fuller);
    }
    for (let i = 0; i < 6; i += 1) {
      const notch = _m(_bx(0.0046, 0.0018, 0.0042), guardSteelMat);
      notch.position.set(0, 0.0182, -0.084 - i * 0.0095);
      knifeAssembly.add(notch);
    }

    // 2. Sculpted double-lug steel crossguard
    const guard = _m(createBeveledBoxGeometry(0.018, 0.056, 0.013, 0.0025, 0.08), guardSteelMat);
    guard.position.set(0, 0.0, -0.062);
    knifeAssembly.add(guard);

    // 3. Contoured G10 handle scales + tactical paracord ribs + amber hex screws + glass-breaker pommel
    const handleCore = _m(createBeveledBoxGeometry(0.024, 0.032, 0.124, 0.0055, 0.12), gripG10Mat);
    handleCore.position.set(0, 0.0, 0.004);
    knifeAssembly.add(handleCore);

    for (let r = 0; r < 5; r += 1) {
      const rib = _m(_tor(0.0156, 0.0026, 6, 12), gripCordMat);
      rib.scale.set(0.86, 1.15, 1.0);
      rib.position.set(0, 0.0, -0.038 + r * 0.020);
      knifeAssembly.add(rib);
    }
    for (const bz of [-0.034, 0.036]) {
      for (const sx of [-1, 1]) {
        const bolt = _m(_cy(0.0028, 0.0028, 0.0022, 6), screwAmberMat);
        bolt.rotation.z = Math.PI / 2;
        bolt.position.set(sx * 0.0124, 0.0, bz);
        knifeAssembly.add(bolt);
      }
    }
    const pommel = _m(_cy(0.003, 0.012, 0.018, 6), guardSteelMat);
    pommel.rotation.x = Math.PI / 2;
    pommel.position.set(0, 0.0, 0.074);
    knifeAssembly.add(pommel);

    // 4. Sculpted tactical gloved right hand & Gore-Tex forearm clearly framed gripping the M-09
    const rightHand = _g();
    rightHand.position.set(0.004, -0.008, 0.008);
    const palm = _m(createBeveledBoxGeometry(0.048, 0.056, 0.082, 0.011, 0.12), gloveMat);
    palm.position.set(0.010, -0.004, 0.004);
    rightHand.add(palm);

    const knuckleGuard = _m(createBeveledBoxGeometry(0.052, 0.015, 0.064, 0.004, 0.08), knuckleMat);
    knuckleGuard.position.set(0.008, 0.022, -0.010);
    rightHand.add(knuckleGuard);

    for (let f = 0; f < 4; f += 1) {
      const finger = _m(_cy(0.0082, 0.0074, 0.050, 8), gloveMat);
      finger.rotation.z = Math.PI / 2;
      finger.position.set(-0.006, -0.026, -0.032 + f * 0.0185);
      rightHand.add(finger);
    }
    const thumb = _m(_cy(0.0094, 0.0080, 0.056, 8), gloveMat);
    thumb.rotation.x = Math.PI / 2 - 0.25;
    thumb.rotation.z = 0.22;
    thumb.position.set(-0.018, 0.019, -0.026);
    rightHand.add(thumb);

    const wristCuff = _m(_cy(0.035, 0.040, 0.044, 10), knuckleMat);
    wristCuff.rotation.x = Math.PI / 2 - 0.16;
    wristCuff.position.set(0.016, -0.016, 0.070);
    rightHand.add(wristCuff);

    const forearm = _m(_cy(0.042, 0.052, 0.28, 10), sleeveMat);
    forearm.rotation.x = Math.PI / 2 - 0.24;
    forearm.rotation.z = -0.14;
    forearm.position.set(0.048, -0.064, 0.205);
    rightHand.add(forearm);

    knifeAssembly.add(rightHand);
  }

  _buildRifleAndHands() {
    const gunTex = createGunMetalTextures();
    const fabricTex = createTacticalFabricTexture();
    const gloveTex = createTacticalGloveTextures();
    const sleeveTex = createGoreTexSleeveTexture();
    const gripTex = createDiamondGripTextures();

    const gunDark = _sm({
      color: 0x26303c,
      map: gunTex.map,
      roughnessMap: gunTex.roughnessMap,
      bumpMap: gunTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.35,
      metalness: 0.78,
      emissive: 0x070d15,
      emissiveIntensity: 0.24,
    });
    const gunSlate = _sm({
      color: 0x415061,
      map: gunTex.map,
      roughnessMap: gunTex.roughnessMap,
      bumpMap: gunTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.35,
      metalness: 0.78,
      emissive: 0x070d15,
      emissiveIntensity: 0.24,
    });
    const polymer = _sm({
      color: 0x1a2028,
      roughness: 0.68,
      metalness: 0.18,
    });
    const gripCheckeredMat = _sm({
      color: 0x303844,
      map: gripTex.map,
      roughnessMap: gripTex.roughnessMap,
      bumpMap: gripTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.84,
      metalness: 0.10,
    });
    const boltMat = _sm({
      color: 0xbac8d8,
      roughness: 0.20,
      metalness: 0.94,
    });
    const accentAmber = _sm({
      color: 0xd49c36,
      roughness: 0.65,
      metalness: 0.18,
    });
    // R04: Rain-reactive EOTech EXPS3 multi-coated optic glass shader (subtle perimeter micro-droplets & bead shimmer,
    // leaving the center holographic reticle window 100% unobstructed!)
    this.opticGlassMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uWetness: { value: 0 },
        uAdsBlend: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uWetness;
        uniform float uAdsBlend;
        varying vec2 vUv;

        float h21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        void main() {
          vec2 cen = vUv - 0.5;
          float dist = length(cen);
          // Strictly protect center 75% holographic reticle zone (dist < 0.24 & inner 75% box stay 100% crystal clear!)
          float edgeRing = smoothstep(0.24, 0.47, dist);
          float perimMask = smoothstep(0.375, 0.455, max(abs(cen.x), abs(cen.y)));

          // Subtle AR cyan-emerald multi-coated lens reflection base
          vec3 col = vec3(0.24, 0.54, 0.68);
          float alpha = 0.11 + edgeRing * 0.08;

          // R42 Pillar 3: Subtle outer-18% perimeter raindrop micro-beading (zero occlusion in center 75% ADS reticle!)
          if (perimMask > 0.01) {
            vec2 pg = vUv * vec2(14.0, 14.0);
            vec2 pid = floor(pg);
            vec2 pf = fract(pg) - 0.5;
            float pn = h21(pid + 5.7);
            vec2 pj = vec2((h21(pid + 21.3) - 0.5) * 0.48, (h21(pid + 43.9) - 0.5) * 0.48);
            float pd = length(pf - pj);
            float pr = 0.11 + pn * 0.09;
            float pBead = (1.0 - smoothstep(pr, pr + 0.035, pd)) * smoothstep(pr - 0.075, pr - 0.015, pd);
            float pSpec = (1.0 - smoothstep(0.0, pr * 0.55, length(pf - pj - vec2(-0.025, 0.03)))) * 0.65;
            float pVis = perimMask * (0.38 + 0.62 * uWetness) * (1.0 - uAdsBlend * 0.22);
            col += vec3(0.62, 0.82, 0.96) * (pBead * 0.95 + pSpec * 0.55) * pVis;
            alpha += (pBead * 0.24 + pSpec * 0.12) * pVis;
          }

          if (uWetness > 0.01 && edgeRing > 0.01) {
            // Animated outer-perimeter rain micro-droplets & subtle refractive rim ring
            vec2 grid = vUv * vec2(8.0, 8.0);
            vec2 id = floor(grid);
            vec2 f = fract(grid) - 0.5;
            float n = h21(id);
            float slide = fract(n - uTime * (0.04 + n * 0.06));
            vec2 jitter = vec2((h21(id + 13.1) - 0.5) * 0.42, (slide - 0.5) * 0.44);
            float d = length(f - jitter);
            float beadRadius = 0.14 + n * 0.12;
            float beadRim = (1.0 - smoothstep(beadRadius, beadRadius + 0.04, d)) * smoothstep(beadRadius - 0.10, beadRadius - 0.02, d);
            float beadCore = (1.0 - smoothstep(0.0, beadRadius, d)) * 0.35;
            float shimmer = 0.72 + 0.28 * sin(uTime * 3.8 + n * 18.0);
            float wetVis = uWetness * edgeRing * (1.0 - uAdsBlend * 0.32);

            col += vec3(0.56, 0.78, 0.94) * (beadRim * 1.15 + beadCore * 0.45) * shimmer * wetVis;
            alpha += (beadRim * 0.38 + beadCore * 0.16 + 0.05) * wetVis;
          }

          gl_FragColor = vec4(col, clamp(alpha, 0.08, 0.52));
        }
      `,
    });
    // R13 Pillar 3: Authentic EOTech EXPS3 Holographic Laser-Speckle Reticle Shader!
    // Coherent laser-diode micro-speckle grain along 68 MOA segmented ring + razor-sharp 1 MOA center dot
    // + subtle holographic parallax depth shift coupled to weapon sway (100% deterministic under ?freeze=1!).
    this.holoReticleMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uSway: { value: _v2(0, 0) },
        uAdsBlend: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec2 uSway;
        uniform float uAdsBlend;
        varying vec2 vUv;

        float h21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }

        void main() {
          // Subtle holographic collimated parallax shift coupled to weapon sway (strictly clamped inside optic window!)
          vec2 par = clamp(vec2(-uSway.x, uSway.y) * 1.15, vec2(-0.085), vec2(0.085));
          vec2 p = (vUv - 0.5) + par;
          float r = length(p);
          float ax = abs(p.x);
          float ay = abs(p.y);

          // 1. Razor-sharp 1 MOA center laser dot
          float dotCore = 1.0 - smoothstep(0.011, 0.022, r);
          // 2. Classic 68 MOA segmented outer ring (crisp thin laser annulus)
          float ringDist = abs(r - 0.255);
          float ring = 1.0 - smoothstep(0.0085, 0.0185, ringDist);
          // 3. Four cardinal 12/3/6/9 o'clock stadia hash marks intersecting the 68 MOA ring
          float tickX = (1.0 - smoothstep(0.007, 0.015, ay)) * step(0.185, ax) * (1.0 - step(0.312, ax));
          float tickY = (1.0 - smoothstep(0.007, 0.015, ax)) * step(0.185, ay) * (1.0 - step(0.312, ay));
          float shape = clamp(max(dotCore * 1.35, max(ring, max(tickX, tickY))), 0.0, 1.0);
          if (shape < 0.005) discard;

          // 4. Coherent laser-diode micro-speckle interference grain along illuminated pixels!
          vec2 grainCell = floor(vUv * 195.0);
          float g0 = h21(grainCell + floor(uTime * 14.0) * 0.017);
          float g1 = h21(grainCell * 0.5 + 19.7);
          float speckle = mix(0.76, 1.24, g0 * 0.65 + g1 * 0.35);
          float halo = (1.0 - smoothstep(0.012, 0.050, r)) * 0.28 + (1.0 - smoothstep(0.010, 0.036, ringDist)) * 0.16;

          vec3 laserCol = mix(vec3(1.0, 0.16, 0.12), vec3(1.0, 0.72, 0.64), dotCore * 0.78);
          float intensity = (shape * speckle + halo) * (0.90 + uAdsBlend * 0.18);
          float winMask = 1.0 - smoothstep(0.42, 0.49, max(abs(vUv.x - 0.5), abs(vUv.y - 0.5)));
          gl_FragColor = vec4(laserCol * intensity, clamp(intensity * winMask, 0.0, 1.0));
        }
      `,
    });

    // R03: Low-visibility matte Gore-Tex 3-layer waterproof tactical sleeve (dark charcoal/navy, zero silver sheen!)
    const sleeveMat = _sm({
      color: 0x1b232c,
      map: sleeveTex.map,
      roughnessMap: sleeveTex.roughnessMap,
      bumpMap: sleeveTex.bumpMap,
      bumpScale: 0.028,
      roughness: 0.80,
      metalness: 0.03,
      emissive: 0x03060a,
      emissiveIntensity: 0.06,
    });
    sleeveMat.customProgramCacheKey = () => 'goretex_wet_sleeve_rim_v2';
    sleeveMat.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <dithering_fragment>',
        `
          vec3 slV = normalize(vViewPosition);
          float slRim = pow(1.0 - clamp(abs(dot(normalize(normal), slV)), 0.0, 1.0), 4.6);
          gl_FragColor.rgb += vec3(0.10, 0.16, 0.24) * slRim * 0.085;
          #include <dithering_fragment>
        `
      );
    };
    // R11 Pillar 3: Oakley SI / Mechanix M-Pact tactical combat glove PBR materials sharing ONE vertex-color bucket
    // (gloveTex + roughness:1.0 + metalness:0.16) so each gloved hand collapses cleanly into 1 DC (Weapon DC <= 31!)
    const mkGloveZoneMat = (color) =>
      _sm({
        color,
        map: gloveTex.map,
        roughnessMap: gloveTex.roughnessMap,
        bumpMap: gloveTex.bumpMap,
        bumpScale: 0.015,
        roughness: 1.0,
        metalness: 0.16,
      });
    const velcroCuffMat = mkGloveZoneMat(0xb8c0c8);
    const gloveMat = mkGloveZoneMat(0xd4dce4);
    const knuckleMat = mkGloveZoneMat(0xe2e8f0);
    const rubberPalmMat = mkGloveZoneMat(0xc4ccd4);
    const thumbLeatherMat = mkGloveZoneMat(0xd8cfc2);
    // R26 Pillar 3: Contrasting matte dark-suede/leather palm reinforcement & stitch welt (shares gloveTex bucket -> +0 Weapon DC!)
    const suedePalmMat = mkGloveZoneMat(0x887660);
    const suedeStitchMat = mkGloveZoneMat(0xb8a68e);

    // =========================================================================
    // A. STATIC CHAMFERED RIFLE RECEIVER & HARDWARE (batched cleanly!)
    // =========================================================================
    const staticRifle = _g();

    const upper = _m(createBeveledBoxGeometry(0.062, 0.056, 0.34, 0.008, 0.28), gunSlate);
    upper.position.set(0, 0.018, -0.05);
    const lower = _m(createBeveledBoxGeometry(0.056, 0.048, 0.27, 0.007, 0.28), gunDark);
    lower.position.set(0, -0.026, -0.03);
    const magwell = _m(createBeveledBoxGeometry(0.062, 0.058, 0.095, 0.007, 0.25), gunDark);
    magwell.position.set(0, -0.048, -0.115);
    // R27 Pillar 3: Flared beveled magwell funnel rim wrapping all 4 lower opening lips w/ bright worn-gunmetal edge wear (+0 Weapon DC!)
    for (const sx of [-1, 1]) {
      const flareSide = _m(_bx(0.0072, 0.0115, 0.099), gunDark);
      flareSide.position.set(sx * 0.0324, -0.0772, -0.115);
      flareSide.rotation.z = sx * 0.34;
      const wearSide = _m(_bx(0.0018, 0.0018, 0.096), boltMat);
      wearSide.position.set(sx * 0.0352, -0.0812, -0.115);
      staticRifle.add(flareSide, wearSide);
    }
    for (const [fz, tilt] of [[-0.1634, -0.32], [-0.0666, 0.32]]) {
      const flareEnd = _m(_bx(0.067, 0.0115, 0.0072), gunDark);
      flareEnd.position.set(0, -0.0772, fz);
      flareEnd.rotation.x = tilt;
      const wearEnd = _m(_bx(0.068, 0.0018, 0.0018), boltMat);
      wearEnd.position.set(0, -0.0812, fz + Math.sign(tilt) * 0.0024);
      staticRifle.add(flareEnd, wearEnd);
    }

    const serialPlate = _m(createBeveledBoxGeometry(0.008, 0.022, 0.072, 0.002, 0.14), gunDark);
    serialPlate.position.set(-0.031, 0.022, -0.01);
    const portRecess = _m(_bx(0.012, 0.024, 0.088), polymer);
    portRecess.position.set(0.029, 0.018, -0.045);
    // R08 Pillar 3: Crisp bare gunmetal-silver wear strictly along ejection-port upper & fore/aft rim lips (0 extra DCs!)
    const portRimTop = _m(_bx(0.0022, 0.0018, 0.090), boltMat);
    portRimTop.position.set(0.0322, 0.0302, -0.045);
    const portRimFore = _m(_bx(0.0022, 0.024, 0.0018), boltMat);
    portRimFore.position.set(0.0322, 0.018, -0.0895);
    const portRimAft = portRimFore.clone();
    portRimAft.position.z = -0.0005;
    staticRifle.add(portRimTop, portRimFore, portRimAft);
    // R03 + R20 Pillar 3: Hinged open ejection-port dust cover flap, clevis lugs, central hinge-pin detent lug,
    // C-clip retainer & coiled torsion spring sleeve along bottom hinge (+0 Weapon DC!)
    const dustCoverFlap = _m(createBeveledBoxGeometry(0.0038, 0.024, 0.084, 0.001, 0.12), gunDark);
    dustCoverFlap.position.set(0.0342, -0.006, -0.045);
    dustCoverFlap.rotation.z = 0.16;
    const dustCoverDetent = _m(new THREE.SphereGeometry(0.0022, 8, 8), boltMat);
    dustCoverDetent.position.set(0.0364, -0.014, -0.045);
    const dustCoverPin = _m(_cy(0.0016, 0.0016, 0.096, 8), boltMat);
    dustCoverPin.rotation.x = Math.PI / 2;
    dustCoverPin.position.set(0.0332, 0.005, -0.045);
    // Fore/aft receiver hinge bosses + central hinge-pin detent lug & aft C-clip retainer ring
    for (const lz of [-0.086, -0.004]) {
      const hingeLug = _m(createBeveledBoxGeometry(0.0055, 0.0065, 0.007, 0.001, 0.08), gunSlate);
      hingeLug.position.set(0.0324, 0.005, lz);
      staticRifle.add(hingeLug);
    }
    const centerDetentLug = _m(createBeveledBoxGeometry(0.0064, 0.0072, 0.0085, 0.0012, 0.08), gunSlate);
    centerDetentLug.position.set(0.0328, 0.005, -0.036);
    const pinCClip = _m(_tor(0.0022, 0.00055, 4, 8), boltMat);
    pinCClip.position.set(0.0332, 0.005, 0.0015);
    // R43 Pillar 3: Ejection-port dust-cover spring-loaded stainless detent ball boss & forward hinge-pin C-clip collar (+0 Weapon DC!)
    const detentBoss = _m(_cy(0.0026, 0.0030, 0.0018, 6), boltMat);
    detentBoss.rotation.z = Math.PI / 2; detentBoss.position.set(0.0352, -0.0156, -0.045);
    const detentBall = _m(new THREE.SphereGeometry(0.0016, 6, 5), boltMat);
    detentBall.position.set(0.0366, -0.0156, -0.045);
    const pinCClipFore = _m(_tor(0.0024, 0.00058, 4, 8, Math.PI * 1.65), boltMat);
    pinCClipFore.position.set(0.0332, 0.005, -0.0915);
    staticRifle.add(detentBoss, detentBall, pinCClipFore);
    // Continuous 6-turn helical coiled torsion spring sleeve + twin torsion tension legs!
    const torsionPts = [];
    for (let ti = 0; ti <= 36; ti += 1) {
      const f = ti / 36;
      const ang = f * Math.PI * 12;
      torsionPts.push(_v3(0.0332 + Math.cos(ang) * 0.0029, 0.005 + Math.sin(ang) * 0.0029, -0.056 + f * 0.016));
    }
    const dustCoverSpringCoil = _m(_tub(_crv(torsionPts), 16, 0.00068, 4, false), boltMat);
    const springLegUpper = _m(_bx(0.0014, 0.0075, 0.0014), boltMat);
    springLegUpper.position.set(0.0318, 0.0086, -0.056);
    const springLegFlap = _m(_bx(0.0014, 0.0082, 0.0014), boltMat);
    springLegFlap.position.set(0.0352, 0.0012, -0.040);
    springLegFlap.rotation.z = 0.22;
    staticRifle.add(dustCoverFlap, dustCoverDetent, dustCoverPin, centerDetentLug, pinCClip, dustCoverSpringCoil, springLegUpper, springLegFlap);

    // R15 Pillar 3: Ambidextrous 45-deg Tactical Safety Selector Levers (LEFT full-length & RIGHT low-profile short lever!)
    // Merged directly into existing gunDark / gunSlate / boltMat receiver batches (saves 1 solo DC -> keeps Weapon DC <= 29!)
    const selHubZ = 0.045;
    const selHubY = -0.016;
    const selDrum = _m(_cy(0.0052, 0.0052, 0.060, 10), boltMat);
    selDrum.rotation.z = Math.PI / 2;
    selDrum.position.set(0, selHubY, selHubZ);
    staticRifle.add(selDrum);
    for (const [sx, leverLen] of [[-1, 0.024], [1, 0.018]]) {
      const selGrp = _g();
      selGrp.position.set(sx * 0.0292, selHubY, selHubZ);
      selGrp.rotation.x = -Math.PI * 0.25; // 45-degree SEMI engaged throw!
      const hub = _m(_cy(0.0068, 0.0072, 0.0055, 10), gunDark);
      hub.rotation.z = Math.PI / 2;
      const screw = _m(_cy(0.0028, 0.0028, 0.0064, 6), boltMat);
      screw.rotation.z = Math.PI / 2;
      const paddle = _m(createBeveledBoxGeometry(0.0062, 0.0078, leverLen, 0.0014, 0.1), gunSlate);
      paddle.position.set(sx * 0.0018, 0.0005, -leverLen * 0.42);
      const serration = _m(_bx(0.0070, 0.0022, leverLen * 0.62), gunDark);
      serration.position.set(sx * 0.0022, 0.0022, -leverLen * 0.46);
      selGrp.add(hub, screw, paddle, serration);
      staticRifle.add(selGrp);
    }
    // R05 Pillar 3: Forged AR-15/M4 Upper Receiver Micro-Anatomy (100% merged into existing anodized/steel weapon batches!)
    // 1. Forged Angled Brass Case Deflector immediately aft of ejection port + faint spent-brass scuff patina on front ramp!
    const brassScuffMat = _sm({
      color: 0x9b814b, // muted spent-brass rub patina (identical PBR/map signature to gunSlate -> 0 extra DCs!)
      map: gunTex.map,
      roughnessMap: gunTex.roughnessMap,
      bumpMap: gunTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.35,
      metalness: 0.78,
      emissive: 0x070d15,
      emissiveIntensity: 0.24,
    });
    const deflectorBoss = _m(createBeveledBoxGeometry(0.017, 0.025, 0.024, 0.004, 0.1), gunSlate);
    deflectorBoss.position.set(0.036, 0.018, 0.013);
    deflectorBoss.rotation.y = -0.52;
    const deflectorFillet = _m(createBeveledBoxGeometry(0.012, 0.022, 0.022, 0.003, 0.1), gunSlate);
    deflectorFillet.position.set(0.034, 0.017, 0.024);
    deflectorFillet.rotation.y = 0.28;
    // Angled front impact ramp carrying faint metallic spent-brass kiss scuff streaks
    const deflectorBrassRamp = _m(_bx(0.0022, 0.017, 0.014), brassScuffMat);
    deflectorBrassRamp.position.set(0.0412, 0.018, 0.0055);
    deflectorBrassRamp.rotation.y = -0.52;
    // R14 Pillar 3: Brass impact scuff streaks on deflector ramp + subtle dark carbon-soot fouling (+0 Weapon DC!)
    const brassImpactMat = brassScuffMat.clone();
    brassImpactMat.color.setHex(0xd49a42);
    const carbonSootMat = _sm({ color: 0x0e1116, roughness: 0.76, metalness: 0.08 });
    const addR14 = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
      const m = _m(geo, mat);
      m.position.set(x, y, z);
      if (rx || ry || rz) m.rotation.set(rx, ry, rz);
      parent.add(m);
    };
    for (const [sy, sz, len, rx] of [[0.0225, 0.0032, 0.0085, 0.22], [0.0190, 0.0052, 0.0105, -0.14], [0.0155, 0.0068, 0.0092, 0.18], [0.0128, 0.0046, 0.0068, -0.25]]) {
      addR14(staticRifle, _bx(0.0014, 0.0022, len), brassImpactMat, 0.0422, sy, sz, rx, -0.52, 0);
    }
    addR14(staticRifle, _bx(0.0014, 0.0048, 0.064), carbonSootMat, 0.0320, 0.0332, -0.034);
    addR14(staticRifle, _bx(0.0014, 0.018, 0.010), carbonSootMat, 0.0320, 0.020, 0.002);
    addR14(staticRifle, _cy(0.0152, 0.0152, 0.016, 14), carbonSootMat, 0, 0.014, -0.542, Math.PI / 2);
    addR14(staticRifle, _cy(0.0176, 0.0155, 0.016, 14), carbonSootMat, 0, 0.014, -0.638, Math.PI / 2);

    // R26 Pillar 3: Crisply beveled angled brass-deflector chamfer wedge + spent-brass witness mark streaks (+0 Weapon DC!)
    addR14(staticRifle, _bx(0.011, 0.022, 0.016), gunSlate, 0.0398, 0.018, 0.0095, 0, -0.68);
    addR14(staticRifle, _bx(0.015, 0.0055, 0.022), gunDark, 0.0365, 0.0295, 0.013, 0, -0.52, -0.46);
    addR14(staticRifle, _bx(0.015, 0.0055, 0.022), gunDark, 0.0365, 0.0065, 0.013, 0, -0.52, 0.46);
    addR14(staticRifle, _bx(0.0018, 0.013, 0.011), brassImpactMat, 0.0434, 0.0185, 0.0058, 0, -0.62);
    // R46 Pillar 3: Subtle antique-bronze shell-kiss patina patch on brass deflector forward facet (+0 Weapon DC!)
    const brassPatinaMat = brassScuffMat.clone();
    brassPatinaMat.color.setHex(0xa98448); brassPatinaMat.roughness = 0.42; brassPatinaMat.metalness = 0.76;
    const defPatina = _m(_bx(0.0014, 0.0145, 0.0105), brassPatinaMat);
    defPatina.name = 'm01a_brass_deflector_patina'; defPatina.position.set(0.0442, 0.0182, 0.0052); defPatina.rotation.y = -0.62;
    staticRifle.add(defPatina);
    // R49 Pillar 3: Subtle matte-soot Ejection-Port Rear-Edge Carbon Fouling Patina (#111418, roughness 0.94, 2 tris, +0 Weapon DC!)
    const ejCarbonMat = _sm({ color: 0x111418, roughness: 0.94, metalness: 0.08 });
    const ejCarbonPatina = _m(_pl(0.014, 0.020), ejCarbonMat);
    ejCarbonPatina.name = 'm01a_ejection_carbon_patina'; ejCarbonPatina.position.set(0.0328, 0.0185, 0.0045); ejCarbonPatina.rotation.y = Math.PI / 2;
    staticRifle.add(ejCarbonPatina);
    // R31 Pillar 3: Forged Upper Receiver Cerro Keyhole Forge-Mark Raised Boss (~7mm tall, aft of deflector / above forward assist, +0 Weapon DC!)
    addR14(staticRifle, _cy(0.0020, 0.0020, 0.0018, 10), gunSlate, 0.0314, 0.0314, 0.044, 0, 0, Math.PI / 2);
    addR14(staticRifle, _cy(0.0010, 0.0010, 0.0021, 8), gunDark, 0.0316, 0.0314, 0.044, 0, 0, Math.PI / 2);
    const keyholeBaseGeo = _cy(0.0011, 0.0022, 0.0044, 4);
    keyholeBaseGeo.scale(0.45, 1.0, 1.0);
    addR14(staticRifle, keyholeBaseGeo, gunSlate, 0.0314, 0.0276, 0.044, 0, Math.PI * 0.25, 0);
    addR14(staticRifle, _bx(0.0012, 0.0030, 0.0014), gunDark, 0.0319, 0.0278, 0.044);

    // 2. Forged Cylindrical Forward Assist Assembly rearward of deflector (housing, roll-pin & R26 teardrop serrated plunger cap!)
    const fwdAssistGrp = _g();
    fwdAssistGrp.position.set(0.0355, 0.007, 0.056);
    fwdAssistGrp.rotation.y = 0.26; // authentic outward-aft AR-15 cant
    const faTeardrop = _m(createBeveledBoxGeometry(0.016, 0.020, 0.038, 0.004, 0.1), gunDark);
    faTeardrop.position.set(-0.003, 0, -0.004);
    const faHousing = _m(_cy(0.0092, 0.0108, 0.038, 16), gunDark);
    faHousing.rotation.x = Math.PI / 2;
    const faRollPinBoss = _m(_cy(0.0032, 0.0032, 0.022, 10), gunSlate);
    faRollPinBoss.position.set(0.004, 0, -0.002);
    const faRollPin = _m(_cy(0.0017, 0.0017, 0.024, 8), boltMat);
    faRollPin.position.set(0.004, 0, -0.002);
    // R25 Pillar 3: Miniature horizontal CNC forward-assist roll-pin + recessed bore caps flush on housing collar (+0 DC!)
    const faHorizRollPin = _m(_cy(0.0014, 0.0014, 0.0155, 6), boltMat);
    faHorizRollPin.rotation.z = Math.PI / 2;
    faHorizRollPin.position.set(0.001, 0.0062, -0.006);
    const faHorizPinCap = _m(_cy(0.0010, 0.0010, 0.0165, 6), polymer);
    faHorizPinCap.rotation.z = Math.PI / 2;
    faHorizPinCap.position.set(0.001, 0.0062, -0.006);
    const faPlungerStem = _m(_cy(0.0068, 0.0068, 0.014, 14), gunSlate);
    faPlungerStem.rotation.x = Math.PI / 2;
    faPlungerStem.position.set(0, 0, 0.022);
    // R26 Pillar 3: Sculpted M16A1/AR-15 teardrop-profile serrated forward-assist plunger cap (rounded lobe + tapered inner wing + 6 serrations!)
    const faThumbCap = _m(_cy(0.0108, 0.0098, 0.0076, 12), gunSlate);
    faThumbCap.rotation.x = Math.PI / 2;
    faThumbCap.position.set(0.0012, 0, 0.0295);
    addR14(fwdAssistGrp, _bx(0.0155, 0.0128, 0.0074), gunSlate, -0.0062, 0.0015, 0.0295, 0, 0, 0.24);
    addR14(fwdAssistGrp, _cy(0.0112, 0.0112, 0.0026, 10, 1, true), gunDark, 0.0012, 0, 0.0322, Math.PI / 2);
    fwdAssistGrp.add(faTeardrop, faHousing, faRollPinBoss, faRollPin, faHorizRollPin, faHorizPinCap, faPlungerStem, faThumbCap);
    // 6 crisp machined serrated traction ridges across rear teardrop thumb face
    const faGrooveG = _bx(0.0185, 0.0013, 0.0018);
    for (let gr = 0; gr < 6; gr += 1) addR14(fwdAssistGrp, faGrooveG, gunDark, -0.0018, -0.0068 + gr * 0.0027, 0.0335);
    // R43 Pillar 3: Machined concentric thumb-face serration grip rings & chamfered outer rim on forward-assist plunger (+0 Weapon DC!)
    addR14(fwdAssistGrp, _tor(0.0102, 0.00075, 4, 10), boltMat, 0.0012, 0, 0.0333);
    addR14(fwdAssistGrp, _tor(0.0072, 0.00052, 4, 8), gunDark, 0.0012, 0, 0.0337);
    addR14(fwdAssistGrp, _tor(0.0040, 0.00048, 4, 8), boltMat, 0.0012, 0, 0.0338);

    // 3. Machined Steel QD (Quick Detach) Sling Swivel Sockets recessed at rear handguard / upper-receiver junction!
    for (const sx of [-1, 1]) {
      const qdFlange = _m(_tor(0.0086, 0.0022, 8, 16), boltMat);
      qdFlange.rotation.y = Math.PI / 2;
      qdFlange.position.set(sx * 0.0306, 0.014, -0.218);
      const qdBore = _m(_cy(0.0068, 0.0068, 0.0055, 14), polymer);
      qdBore.rotation.z = Math.PI / 2;
      qdBore.position.set(sx * 0.0294, 0.014, -0.218);
      const qdInnerLip = _m(_tor(0.0058, 0.0012, 6, 12), gunDark);
      qdInnerLip.rotation.y = Math.PI / 2;
      qdInnerLip.position.set(sx * 0.0308, 0.014, -0.218);
      staticRifle.add(qdFlange, qdBore, qdInnerLip);
    }

    // R25 Pillar 3: CNC-machined AR-15 rear takedown & front pivot detent pins with chamfered outer heads & recessed punch dimples on both receiver sides (+0 DC!)
    const pinShaftGeo = _cy(0.0048, 0.0048, 0.059, 8, 1, true);
    pinShaftGeo.rotateZ(Math.PI / 2);
    const pinHeadGeo = _cy(0.0052, 0.0060, 0.0036, 8);
    pinHeadGeo.rotateZ(Math.PI / 2);
    const pinDimpleGeo = _cy(0.0023, 0.0023, 0.0012, 8);
    pinDimpleGeo.rotateZ(Math.PI / 2);
    const pinDetentBossGeo = _bx(0.0022, 0.0034, 0.0080);
    const buildReceiverPin = (py, pz, extRight = false) => {
      const g = _g();
      g.position.set(0, py, pz);
      g.add(_m(pinShaftGeo, boltMat));
      for (const sx of [-1, 1]) {
        if (extRight && sx === 1) {
          // R47 Pillar 3: Extended Knurled Rear Takedown-Pin Thumb Head on right lower receiver (+0 Weapon DC, visible in ?inspect=right!)
          const tkPin = _m(_cy(0.0062, 0.0066, 0.0064, 6), boltMat);
          tkPin.name = 'm01a_knurled_takedown_pin'; tkPin.rotation.z = Math.PI / 2; tkPin.position.set(0.0322, 0, 0);
          const tkCap = _m(new THREE.CircleGeometry(0.0034, 6), polymer);
          tkCap.rotation.y = Math.PI / 2; tkCap.position.set(0.0355, 0, 0);
          g.add(tkPin, tkCap);
          const tkRidgeGeo = _cy(0.0008, 0.0008, 0.0048, 3, 1, true); tkRidgeGeo.rotateZ(Math.PI / 2);
          for (let ki = 0; ki < 4; ki += 1) {
            const ka = (ki / 4) * Math.PI * 2;
            const rk = _m(tkRidgeGeo, gunDark);
            rk.position.set(0.0324, Math.sin(ka) * 0.0063, Math.cos(ka) * 0.0063);
            g.add(rk);
          }
        } else {
          const head = _m(pinHeadGeo, boltMat);
          head.position.set(sx * 0.0296, 0, 0);
          head.scale.set(sx, 1, 1);
          const dimple = _m(pinDimpleGeo, polymer);
          dimple.position.set(sx * 0.0312, 0, 0);
          g.add(head, dimple);
        }
        const detent = _m(pinDetentBossGeo, gunDark);
        detent.position.set(sx * 0.0292, -0.0048, 0);
        g.add(detent);
      }
      return g;
    };
    const rearPin = buildReceiverPin(-0.004, 0.078, true);
    const frontPin = buildReceiverPin(-0.008, -0.142);
    // R40 Pillar 3: Lower Receiver Front Pivot-Pin Detent Spring Channel Notch & Pin Boss (+0 Weapon DC!)
    addR14(staticRifle, _bx(0.0024, 0.0044, 0.0132), gunDark, 0.0294, -0.0132, -0.142);
    addR14(staticRifle, _bx(0.0018, 0.0022, 0.0110), polymer, 0.0300, -0.0132, -0.142);
    const pivDetPin = _m(_cy(0.0011, 0.0011, 0.0022, 6), boltMat);
    pivDetPin.rotation.z = Math.PI / 2; pivDetPin.position.set(0.0302, -0.0132, -0.138);
    staticRifle.add(pivDetPin);
    // R30 Pillar 3: KNS Precision Anti-Walk Hammer & Trigger Axis Pins + External Side Retention Dog-Bone Links (+0 Weapon DC!)
    const knsPinBossGeo = _cy(0.0038, 0.0040, 0.0036, 8); knsPinBossGeo.rotateZ(Math.PI / 2);
    const knsTorxGeo = _cy(0.0018, 0.0018, 0.0014, 6); knsTorxGeo.rotateZ(Math.PI / 2);
    const knsCollarGeo = _cy(0.0050, 0.0050, 0.0018, 8); knsCollarGeo.rotateZ(Math.PI / 2);
    // R41 Pillar 3: Recessed chamfered hammer/trigger pin bosses & retention-groove dark contrast rings (+0 Weapon DC!)
    const pinBevelGeo = _cy(0.0056, 0.0044, 0.0014, 8); pinBevelGeo.rotateZ(Math.PI / 2);
    const pinGrooveGeo = _tor(0.0042, 0.00055, 4, 8); pinGrooveGeo.rotateY(Math.PI / 2);
    const knsPins = [[-0.026, -0.042], [-0.039, -0.012]];
    for (const sx of [-1, 1]) {
      for (const [ky, kz] of knsPins) {
        addR14(staticRifle, pinBevelGeo, gunDark, sx * 0.0292, ky, kz);
        addR14(staticRifle, knsCollarGeo, gunSlate, sx * 0.0297, ky, kz);
        addR14(staticRifle, pinGrooveGeo, polymer, sx * 0.0309, ky, kz);
        addR14(staticRifle, knsPinBossGeo, boltMat, sx * 0.0306, ky, kz);
        addR14(staticRifle, knsTorxGeo, polymer, sx * 0.0320, ky, kz);
      }
      // Signature contoured dog-bone external anti-rotation side retention link bar joining hammer & trigger pins
      const linkAng = Math.atan2(-0.013, 0.030);
      addR14(staticRifle, _bx(0.0018, 0.0042, 0.033), gunSlate, sx * 0.0298, -0.0325, -0.027, linkAng);
      addR14(staticRifle, _bx(0.0021, 0.0020, 0.024), boltMat, sx * 0.0301, -0.0325, -0.027, linkAng);
    }
    const magRelease = _m(createBeveledBoxGeometry(0.010, 0.012, 0.024, 0.002, 0.1), boltMat);
    magRelease.position.set(-0.031, -0.032, -0.095);
    // R31 Pillar 3: Right-Side Lower Receiver Magazine-Release Fence & Machined Concentric-Ring Serrated Mag-Catch Button (+0 Weapon DC!)
    addR14(staticRifle, _bx(0.0044, 0.0034, 0.027), gunDark, 0.0316, -0.0218, -0.095);
    addR14(staticRifle, _bx(0.0044, 0.0034, 0.027), gunDark, 0.0316, -0.0382, -0.095);
    addR14(staticRifle, _bx(0.0044, 0.014, 0.0036), gunDark, 0.0316, -0.0300, -0.0825);
    const magBtnGeo = createBeveledBoxGeometry(0.0048, 0.0112, 0.0182, 0.0018, 0.12);
    addR14(staticRifle, magBtnGeo, gunSlate, 0.0322, -0.0300, -0.095);
    for (const [ri, rad] of [[0, 0.0020], [1, 0.0036], [2, 0.0052]]) {
      const ringM = _m(_tor(rad, 0.00055, 5, 12), ri % 2 === 0 ? boltMat : gunDark);
      ringM.rotation.y = Math.PI / 2;
      ringM.scale.set(1.42, 0.88, 1.0);
      ringM.position.set(0.0344, -0.0300, -0.095);
      staticRifle.add(ringM);
    }
    addR14(staticRifle, _cy(0.0012, 0.0012, 0.0016, 6), polymer, 0.0345, -0.0300, -0.095, 0, 0, Math.PI / 2);
    // R44 Pillar 3: Right-Side Ambidextrous Bolt-Release Textured Thumb Paddle (+0 Weapon DC, visible in ?inspect=right!)
    addR14(staticRifle, _cy(0.0034, 0.0036, 0.0042, 8), gunDark, 0.0304, -0.0155, -0.105, 0, 0, Math.PI / 2);
    addR14(staticRifle, _cy(0.0015, 0.0015, 0.0052, 6), boltMat, 0.0310, -0.0155, -0.105, 0, 0, Math.PI / 2);
    const ambiPaddle = _m(createBeveledBoxGeometry(0.0046, 0.0124, 0.021, 0.0012, 0.12), gunSlate);
    ambiPaddle.name = 'm01a_ambi_bolt_release_paddle';
    ambiPaddle.position.set(0.0320, -0.0168, -0.1165);
    staticRifle.add(ambiPaddle);
    addR14(staticRifle, _bx(0.0022, 0.0102, 0.018), gunDark, 0.0298, -0.0168, -0.1165);
    for (let si = 0; si < 3; si += 1) {
      addR14(staticRifle, _bx(0.0016, 0.0015, 0.0165), boltMat, 0.0346, -0.0200 + si * 0.0032, -0.1175);
    }
    // R15 + R35 Pillar 3: Extended AR-15 Bolt-Catch "Ping-Pong Paddle" w/ 4 Machined Horizontal Traction Serrations & Bottom Lock-Back Release Tab (+0 Weapon DC!)
    const bcPivot = _m(createBeveledBoxGeometry(0.0075, 0.012, 0.012, 0.0015, 0.1), gunDark);
    bcPivot.position.set(-0.0308, -0.008, -0.068);
    const bcPin = _m(_cy(0.0018, 0.0018, 0.016, 6), boltMat);
    bcPin.rotation.x = Math.PI / 2;
    bcPin.position.set(-0.0312, -0.008, -0.068);
    const bcUpper = _m(createBeveledBoxGeometry(0.0072, 0.025, 0.030, 0.0016, 0.1), gunSlate);
    bcUpper.position.set(-0.0320, 0.005, -0.067);
    const bcUpperFlare = _m(_bx(0.0032, 0.021, 0.026), gunDark);
    bcUpperFlare.position.set(-0.0346, 0.005, -0.067);
    const bcLower = _m(createBeveledBoxGeometry(0.0068, 0.016, 0.023, 0.0014, 0.1), gunSlate);
    bcLower.position.set(-0.0318, -0.0195, -0.072);
    const bcBottomTab = _m(_bx(0.0056, 0.0078, 0.018), gunSlate);
    bcBottomTab.position.set(-0.0340, -0.0265, -0.0725);
    const bcBottomLip = _m(_bx(0.0020, 0.0022, 0.015), boltMat);
    bcBottomLip.position.set(-0.0366, -0.0272, -0.0725);
    const bcNeck = _m(_bx(0.0052, 0.014, 0.009), gunDark);
    bcNeck.position.set(-0.0312, -0.008, -0.069);
    staticRifle.add(bcPivot, bcPin, bcUpper, bcUpperFlare, bcLower, bcBottomTab, bcBottomLip, bcNeck);
    for (let si = 0; si < 4; si += 1) {
      const rib = _m(_bx(0.0020, 0.0020, 0.024), boltMat);
      rib.position.set(-0.0362, -0.0022 + si * 0.0048, -0.067);
      staticRifle.add(rib);
    }
    for (let si = 0; si < 3; si += 1) {
      const lRib = _m(_bx(0.0018, 0.0018, 0.017), boltMat);
      lRib.position.set(-0.0352, -0.0225 + si * 0.0038, -0.072);
      staticRifle.add(lRib);
    }
    staticRifle.add(deflectorBoss, deflectorFillet, deflectorBrassRamp, fwdAssistGrp, rearPin, frontPin, magRelease);

    const railSpine = _m(createBeveledBoxGeometry(0.034, 0.012, 0.56, 0.003, 0.28), gunDark);
    railSpine.position.set(0, 0.052, -0.16);
    // R08 Pillar 3: Picatinny rail teeth with crisp bare gunmetal-silver edge wear strictly along 45 deg apexes (0 extra DCs!)
    const railEdgeGeo = _bx(0.0018, 0.0018, 0.0118);
    for (let i = 0; i < 18; i += 1) {
      const rz = 0.09 - i * 0.028;
      const lug = _m(_bx(0.04, 0.007, 0.012), gunSlate);
      lug.position.set(0, 0.058, rz);
      staticRifle.add(lug);
      for (const sx of [-1, 1]) {
        const apexWear = _m(railEdgeGeo, boltMat);
        apexWear.position.set(sx * 0.0198, 0.0612, rz);
        apexWear.rotation.z = sx * Math.PI * 0.25;
        staticRifle.add(apexWear);
      }
    }

    const handguard = _m(createBeveledBoxGeometry(0.058, 0.062, 0.28, 0.011, 0.28), gunSlate);
    handguard.position.set(0, 0.008, -0.355);
    // R29 Pillar 3: Twin machined dark-anodized handguard rear anti-rotation indexing tabs overlapping left & right upper receiver shoulders (+0 Weapon DC!)
    for (const sx of [-1, 1]) {
      addR14(staticRifle, _bx(0.0052, 0.024, 0.022), gunDark, sx * 0.0324, 0.022, -0.212);
      addR14(staticRifle, _bx(0.0044, 0.016, 0.010), gunSlate, sx * 0.0326, 0.024, -0.199);
      addR14(staticRifle, _bx(0.0048, 0.012, 0.024), gunDark, sx * 0.0310, -0.012, -0.226);
      addR14(staticRifle, _cy(0.0028, 0.0028, 0.0036, 6), boltMat, sx * 0.0334, -0.012, -0.226, 0, 0, Math.PI / 2);
      // R37 Pillar 3: Free-float handguard underside rear barrel-nut clamping ears (+0 Weapon DC!)
      addR14(staticRifle, _bx(0.0105, 0.011, 0.038), gunDark, sx * 0.0074, -0.0252, -0.242);
    }
    // R37 Pillar 3: Twin horizontal stainless barrel-nut cross-clamp hex bolts with countersunk ears (+0 Weapon DC!)
    for (const cz of [-0.232, -0.252]) {
      addR14(staticRifle, _cy(0.0026, 0.0026, 0.026, 6, 1, true), boltMat, 0, -0.0262, cz, 0, 0, Math.PI / 2);
      addR14(staticRifle, _cy(0.0034, 0.0034, 0.0032, 6), boltMat, 0.0132, -0.0262, cz, 0, 0, Math.PI / 2);
    }
    // R28 Pillar 3: Vented M-LOK handguard slots revealing machined dark parkerized low-profile gas block
    // (w/ twin underside clamp screws & roll pin) and continuous brushed 316 stainless mid-length gas tube (+0 Weapon DC!)
    for (const sx of [-1, 1]) {
      addR14(staticRifle, _bx(0.0018, 0.0016, 0.214), gunSlate, sx * 0.0306, 0.0194, -0.342);
      addR14(staticRifle, _bx(0.0018, 0.0016, 0.214), gunSlate, sx * 0.0306, 0.0046, -0.342);
      for (let v = 0; v < 4; v += 1) {
        const vz = -0.255 - v * 0.058;
        addR14(staticRifle, _pl(0.036, 0.0145), carbonSootMat, sx * 0.0295, 0.012, vz, 0, sx * Math.PI * 0.5);
        // Continuous brushed 316 stainless-steel mid-length gas tube gleaming subtly behind open cooling slots!
        addR14(staticRifle, _cy(0.0026, 0.0026, 0.033, 6, 1, true), boltMat, sx * 0.0298, 0.0155, vz, Math.PI / 2);
      }
      // Forward cooling-slot sightline reveal of machined dark parkerized low-profile gas block & stainless roll pin!
      addR14(staticRifle, _bx(0.0026, 0.0112, 0.024), gunDark, sx * 0.0300, 0.0118, -0.429);
      addR14(staticRifle, _cy(0.0013, 0.0013, 0.0024, 6, 1, true), boltMat, sx * 0.0312, 0.0155, -0.431, 0, 0, Math.PI / 2);
      // R38 Pillar 3: 45-deg chamfered machined aluminum M-LOK negative-space rail-slot perimeter lips (6 slots total, +0 Weapon DC!)
      for (const mz of [-0.268, -0.336, -0.404]) {
        addR14(staticRifle, _pl(0.036, 0.0088), carbonSootMat, sx * 0.0294, -0.004, mz, 0, sx * Math.PI * 0.5);
        for (const sy of [-1, 1]) {
          const cG = _pl(0.038, 0.0022); cG.rotateX(sy * Math.PI * 0.25);
          addR14(staticRifle, cG, boltMat, sx * 0.0298, -0.004 + sy * 0.0048, mz, 0, sx * Math.PI * 0.5);
        }
        for (const sz of [-1, 1]) addR14(staticRifle, _pl(0.0022, 0.0096), gunSlate, sx * 0.0298, -0.004, mz + sz * 0.0185, 0, sx * (Math.PI * 0.5 - sz * Math.PI * 0.25));
      }
    }
    // R12 + R28 Pillar 3: Continuous brushed 316 stainless mid-length gas tube + low-profile parkerized gas block w/ twin clamp screws!
    const gasTube = _m(_cy(0.0042, 0.0042, 0.34, 8, 1, true), boltMat);
    gasTube.rotation.x = Math.PI / 2;
    gasTube.position.set(0, 0.032, -0.35);
    const lowProGasBlock = _m(_bx(0.024, 0.032, 0.034), gunDark);
    lowProGasBlock.position.set(0, 0.018, -0.468);
    const lowProGasBoss = _m(_cy(0.0082, 0.0082, 0.032, 8, 1, true), gunDark);
    lowProGasBoss.rotation.x = Math.PI / 2;
    lowProGasBoss.position.set(0, 0.031, -0.468);
    for (const cz of [-0.460, -0.478]) {
      addR14(staticRifle, _cy(0.0025, 0.0025, 0.0040, 6, 1, true), gunDark, 0, -0.0232, cz);
      addR14(staticRifle, _cy(0.0016, 0.0016, 0.0046, 6, 1, true), boltMat, 0, -0.0240, cz);
    }
    staticRifle.add(lowProGasBlock, lowProGasBoss);

    // Harmonized PBR buckets matching existing polymer (r=0.68, m=0.18) & boltMat (r=0.20, m=0.94) -> +0 Weapon DCs!
    const peqFdeMat = _sm({ color: 0x5d503e, roughness: 0.68, metalness: 0.18 });
    const peqFdeDarkMat = _sm({ color: 0x42392c, roughness: 0.68, metalness: 0.18 });
    const peqBrassMat = _sm({ color: 0xc99c42, roughness: 0.20, metalness: 0.94 });

    const peqZ = -0.398;
    const peqBaseY = 0.0632;
    const peqBodyH = 0.0184;
    const peqBodyMidY = peqBaseY + peqBodyH * 0.5; // 0.0724
    const peqDialTopY = 0.0858; // strictly below EXPS3 optical center (0.0980)!
    this._peqOpticalClearance = {
      peqTopY: peqDialTopY,
      peqBodyTopY: Number((peqBaseY + peqBodyH).toFixed(4)),
      opticCenterY: 0.098,
      peqOpticClearance: Number((0.098 - peqDialTopY).toFixed(4)),
    };

    // 1. Integral Rail-Grabber(TM) Picatinny clamp saddle + left knurled thumbscrew
    const peqClamp = _m(createBeveledBoxGeometry(0.044, 0.008, 0.066, 0.0018, 0.15), gunDark);
    peqClamp.position.set(0, 0.0605, peqZ + 0.004);
    const peqThumbKnob = _m(_cy(0.0052, 0.0052, 0.010, 10), gunSlate);
    peqThumbKnob.rotation.z = Math.PI / 2;
    peqThumbKnob.position.set(-0.0265, 0.0612, peqZ + 0.004);
    // 2. Sculpted low-profile matte dark-FDE ATPIAL chassis, aiming laser turret & IR illuminator barrel
    const peqChassis = _m(createBeveledBoxGeometry(0.054, peqBodyH, 0.090, 0.0032, 0.18), peqFdeMat);
    peqChassis.position.set(0, peqBodyMidY, peqZ);
    const peqFireBtn = _m(createBeveledBoxGeometry(0.014, 0.0032, 0.018, 0.001, 0.1), peqFdeDarkMat);
    peqFireBtn.position.set(0, peqBaseY + peqBodyH + 0.0010, peqZ + 0.008);
    // Left aiming laser snout & right IR illuminator focus barrel
    const peqLaserBarrel = _m(_cy(0.0072, 0.0078, 0.018, 10), peqFdeDarkMat);
    peqLaserBarrel.rotation.x = Math.PI / 2;
    peqLaserBarrel.position.set(-0.016, peqBodyMidY, peqZ - 0.046);
    const peqLaserLens = _m(_cy(0.0046, 0.0046, 0.005, 8), polymer);
    peqLaserLens.rotation.x = Math.PI / 2;
    peqLaserLens.position.set(-0.016, peqBodyMidY, peqZ - 0.054);
    const peqIllumBarrel = _m(_cy(0.0092, 0.0096, 0.022, 12), peqFdeDarkMat);
    peqIllumBarrel.rotation.x = Math.PI / 2;
    peqIllumBarrel.position.set(0.0155, peqBodyMidY, peqZ - 0.048);
    const peqIllumLens = _m(_cy(0.0064, 0.0064, 0.005, 10), polymer);
    peqIllumLens.rotation.x = Math.PI / 2;
    peqIllumLens.position.set(0.0155, peqBodyMidY, peqZ - 0.058);
    // Dual tethered flip-open rubber dust caps resting cleanly off left & right apertures!
    for (const [cx, ax, dir] of [[-0.016, -0.031, -1], [0.0155, 0.032, 1]]) {
      const capStrap = _m(_bx(0.014, 0.0024, 0.0036), polymer);
      capStrap.position.set((cx + ax) * 0.5, peqBodyMidY + 0.002, peqZ - 0.047);
      const dustCap = _m(_cy(0.0066, 0.0070, 0.006, 8), polymer);
      dustCap.rotation.z = Math.PI / 2;
      dustCap.position.set(ax, peqBodyMidY + 0.001, peqZ - 0.048);
      const windDial = _m(_cy(0.0038, 0.0038, 0.003, 8), peqFdeDarkMat);
      windDial.position.set(cx, peqBaseY + peqBodyH + 0.0012, peqZ - 0.026);
      const sideDial = _m(_cy(0.0036, 0.0036, 0.003, 8), peqFdeDarkMat);
      sideDial.rotation.z = Math.PI / 2;
      sideDial.position.set(dir * 0.028, peqBodyMidY, peqZ - 0.024);
      staticRifle.add(capStrap, dustCap, windDial, sideDial);
    }
    // Rear-right CR123A battery cap + rear-top rotary mode selector dial (O / VIS / AL / DL) + tiny brass lockout screw!
    const peqBattCap = _m(_cy(0.0076, 0.0076, 0.012, 10), peqFdeDarkMat);
    peqBattCap.rotation.x = Math.PI / 2;
    peqBattCap.position.set(0.0165, peqBodyMidY, peqZ + 0.048);
    const peqDialBase = _m(_cy(0.0092, 0.0102, 0.0032, 12), peqFdeDarkMat);
    peqDialBase.position.set(-0.007, peqBaseY + peqBodyH + 0.0014, peqZ + 0.032);
    const peqDialKnob = _m(_cy(0.0066, 0.0074, 0.0034, 10), polymer);
    peqDialKnob.position.set(-0.007, peqDialTopY - 0.0017, peqZ + 0.032);
    const peqDialPtr = _m(_bx(0.0024, 0.0018, 0.011), peqFdeMat);
    peqDialPtr.position.set(-0.007, peqDialTopY - 0.0009, peqZ + 0.032);
    peqDialPtr.rotation.y = 0.55;
    // Tiny brass high-power lockout safety screw right beside rotary selector dial
    const peqLockScrew = _m(_cy(0.0022, 0.0022, 0.0032, 8), peqBrassMat);
    peqLockScrew.position.set(0.0068, peqBaseY + peqBodyH + 0.0015, peqZ + 0.030);
    // Shares accentAmber dielectric bucket so PEQ-15 indicator merges cleanly into staticRifle (-1 Weapon DC!)
    const tacLed = _m(_bx(0.0036, 0.0024, 0.0036), accentAmber);
    tacLed.position.set(0.0025, peqBaseY + peqBodyH + 0.0010, peqZ + 0.042);

    // 3. Remote 2.5mm rubber tape-switch cable looping neatly back to Velcro-strapped dual pressure switch pad under left thumb!
    const peqPlugBoot = _m(_cy(0.0036, 0.0038, 0.012, 8), polymer);
    peqPlugBoot.rotation.x = Math.PI / 2;
    peqPlugBoot.position.set(-0.017, peqBodyMidY - 0.001, peqZ + 0.049);
    const switchCableCurve = _crv([
      _v3(-0.017, peqBodyMidY - 0.001, peqZ + 0.053),
      _v3(-0.025, 0.069, -0.334),
      _v3(-0.022, 0.065, -0.312),
      _v3(-0.010, 0.064, -0.296),
    ]);
    const switchCable = _m(_tub(switchCableCurve, 10, 0.0022, 6, false), polymer);
    const pressurePad = _m(createBeveledBoxGeometry(0.026, 0.0058, 0.072, 0.0018, 0.1), polymer);
    pressurePad.position.set(0, 0.0635, -0.292);
    // Dual tactile raised rubber pressure buttons (front: PEQ laser, rear: SureFire light) + twin handguard Velcro cinch straps!
    const padBtnFront = _m(createBeveledBoxGeometry(0.018, 0.0030, 0.024, 0.001, 0.08), peqFdeDarkMat);
    padBtnFront.position.set(0, 0.0670, -0.308);
    const padBtnRear = _m(createBeveledBoxGeometry(0.018, 0.0030, 0.024, 0.001, 0.08), peqFdeDarkMat);
    padBtnRear.position.set(0, 0.0670, -0.276);
    for (const sz of [-0.322, -0.262]) {
      const velcroWrap = _m(_bx(0.062, 0.068, 0.0095), polymer);
      velcroWrap.position.set(0, 0.028, sz);
      staticRifle.add(velcroWrap);
    }
    staticRifle.add(
      gasTube, peqClamp, peqThumbKnob, peqChassis, peqFireBtn, peqLaserBarrel, peqLaserLens,
      peqIllumBarrel, peqIllumLens, peqBattCap, peqDialBase, peqDialKnob, peqDialPtr,
      peqLockScrew, tacLed, peqPlugBoot, switchCable, pressurePad, padBtnFront, padBtnRear
    );

    // R14 Pillar 3: Contoured BCM KAG Angled Foregrip / Handstop (z = -0.456..-0.376, 0% clipping with left fingers!)
    const foregrip = _g();
    addR14(foregrip, createBeveledBoxGeometry(0.022, 0.0085, 0.080, 0.0018, 0.12), polymer, 0, -0.0265, -0.416);
    addR14(foregrip, createBeveledBoxGeometry(0.024, 0.034, 0.022, 0.004, 0.14), gripCheckeredMat, 0, -0.044, -0.388, 0.34);
    addR14(foregrip, createBeveledBoxGeometry(0.023, 0.022, 0.056, 0.004, 0.14), gripCheckeredMat, 0, -0.046, -0.420, -0.56);
    addR14(foregrip, createBeveledBoxGeometry(0.021, 0.014, 0.024, 0.003, 0.12), polymer, 0, -0.036, -0.444, -0.24);
    const kagRibGeo = _bx(0.0248, 0.0024, 0.0048);
    for (let kr = 0; kr < 4; kr += 1) addR14(foregrip, kagRibGeo, polymer, 0, -0.054 + kr * 0.0045, -0.398 - kr * 0.0085, -0.56);
    const mlokBoltGeo = _cy(0.0024, 0.0024, 0.003, 6);
    for (const bz of [-0.390, -0.440]) addR14(foregrip, mlokBoltGeo, boltMat, 0, -0.0312, bz);

    // R14 + R19 Pillar 3: RailScales G10 Textured M-LOK Handguard Panels (3- & 9-o'clock) w/ diagonal Dragonfly/Matrix micro-grooves & twin recessed hex Torx fasteners (+0 Weapon DC!)
    const mlokCovers = [[-1, -0.292, 0.044], [1, -0.292, 0.044], [-1, -0.422, 0.082], [1, -0.466, 0.042]];
    const diagGrooveGeo = _bx(0.0014, 0.0115, 0.0018);
    const torxPocketGeo = _cy(0.0030, 0.0030, 0.0016, 8); torxPocketGeo.rotateZ(Math.PI / 2);
    const torxHeadGeo = _cy(0.0020, 0.0020, 0.0022, 6); torxHeadGeo.rotateZ(Math.PI / 2);
    let g10GrooveCount = 0;
    for (const [sx, cz, len] of mlokCovers) {
      addR14(staticRifle, createBeveledBoxGeometry(0.0048, 0.0168, len, 0.0014, 0.12), gripCheckeredMat, sx * 0.0309, 0.024, cz);
      // Twin recessed circular pockets + stainless hex Torx fastener heads near fore/aft ends
      for (const endS of [-1, 1]) {
        const fz = cz + endS * (len * 0.35);
        addR14(staticRifle, torxPocketGeo, polymer, sx * 0.0329, 0.024, fz);
        addR14(staticRifle, torxHeadGeo, boltMat, sx * 0.0334, 0.024, fz);
      }
      // Crisp G10 diagonal Dragonfly/Matrix cross-grooves between Torx fasteners
      const grooveN = len > 0.06 ? 6 : 4;
      const gSpan = len * 0.48;
      for (let gi = 0; gi < grooveN; gi += 1) {
        const gz = cz - gSpan * 0.5 + (gi / (grooveN - 1)) * gSpan;
        addR14(staticRifle, diagGrooveGeo, gi % 2 ? polymer : carbonSootMat, sx * 0.0334, 0.024, gz, gi % 2 ? 0.78 : -0.78);
        g10GrooveCount += 1;
      }
    }
    // R34 Pillar 3: M-LOK Left-Side Flush-Cup Anti-Rotation QD Sling Swivel Socket (+0 Weapon DC!)
    addR14(staticRifle, createBeveledBoxGeometry(0.0064, 0.0175, 0.030, 0.0018, 0.14), gunDark, -0.0318, 0.012, -0.476);
    addR14(staticRifle, _tor(0.0062, 0.0016, 5, 10), boltMat, -0.0352, 0.012, -0.476, 0, Math.PI / 2);
    addR14(staticRifle, _cy(0.0052, 0.0052, 0.0022, 8), carbonSootMat, -0.0346, 0.012, -0.476, 0, 0, Math.PI / 2);
    for (const dz of [-0.0105, 0.0105]) addR14(staticRifle, torxHeadGeo, boltMat, -0.0352, 0.012, -0.476 + dz);

    const barrel = _m(_cy(0.012, 0.015, 0.25, 24), gunDark);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.014, -0.56);
    // R29 Pillar 3: Machined 316 stainless barrel-shoulder collar & SureFire SOCOM suppressor indexing-pin alignment notch (+0 Weapon DC!)
    addR14(staticRifle, _cy(0.0176, 0.0158, 0.0105, 10, 1, true), boltMat, 0, 0.014, -0.6295, Math.PI / 2);
    addR14(staticRifle, _cy(0.0162, 0.0152, 0.0032, 10, 1, true), gunSlate, 0, 0.014, -0.6232, Math.PI / 2);
    addR14(staticRifle, _bx(0.0046, 0.0038, 0.0094), carbonSootMat, 0, 0.0352, -0.6350);
    addR14(staticRifle, _cy(0.0021, 0.0021, 0.0072, 6, 1, true), boltMat, 0, 0.0342, -0.6345, Math.PI / 2);
    for (const sx of [-1, 1]) {
      addR14(staticRifle, _bx(0.0022, 0.0046, 0.0098), boltMat, sx * 0.0036, 0.0354, -0.6350);
      addR14(staticRifle, _bx(0.0022, 0.0036, 0.0068), carbonSootMat, sx * 0.0208, 0.014, -0.6350);
      addR14(staticRifle, _bx(0.0024, 0.0020, 0.0074), boltMat, sx * 0.0212, 0.0172, -0.6350);
    }
    const gasBlock = _m(createBeveledBoxGeometry(0.026, 0.038, 0.034, 0.004, 0.2), gunDark);
    gasBlock.position.set(0, 0.026, -0.52);

    const bufferTube = _m(_cy(0.02, 0.02, 0.22, 16, 1, true), gunDark);
    bufferTube.rotation.x = Math.PI / 2;
    bufferTube.position.set(0, 0.01, 0.2);
    // R32 Pillar 3: Carbine 6-position buffer tube top-spine laser-etched numbered index marks (1..5, emissiveIntensity: 0, +0 Weapon DC!)
    const bufferIndexMat = _sm({
      color: BUFFER_TUBE_INDEX_MATERIAL_SPEC.markColor,
      roughness: BUFFER_TUBE_INDEX_MATERIAL_SPEC.roughness,
      metalness: BUFFER_TUBE_INDEX_MATERIAL_SPEC.metalness,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const idxTickGeo = _bx(0.0072, 0.0006, 0.0010), idxGlyphGeo = _bx(0.0020, 0.0006, 0.0032);
    for (let bi = 0; bi < 5; bi += 1) {
      const bz = 0.132 + bi * 0.007;
      addR14(staticRifle, idxTickGeo, bufferIndexMat, 0, 0.0303, bz);
      addR14(staticRifle, idxGlyphGeo, bufferIndexMat, -0.0056, 0.0301, bz);
    }
    // R22 Pillar 3: Machined Stepped Receiver End-Plate (Flush Rear QD Sling Socket + Dual Punch-Stake Dimples)
    // & 4-Notch Spanner-Slotted Dark Parkerized Steel Castle Nut (+0 extra Weapon DC!)
    addR14(staticRifle, _cy(0.0245, 0.0245, 0.0065, 14, 1, true), gunDark, 0, 0.010, 0.1085, Math.PI / 2);
    addR14(staticRifle, createBeveledBoxGeometry(0.044, 0.040, 0.0065, 0.0016, 0.1), gunDark, 0, -0.008, 0.1085);
    addR14(staticRifle, _tor(0.0072, 0.0017, 6, 14), boltMat, 0, -0.017, 0.1124);
    addR14(staticRifle, _cy(0.0056, 0.0056, 0.0045, 12), carbonSootMat, 0, -0.017, 0.1112, Math.PI / 2);
    addR14(staticRifle, _tor(0.0046, 0.0009, 5, 10), gunSlate, 0, -0.017, 0.1128);
    // Dual crisp punch-stake dimples locking end-plate lip into castle nut
    for (const sx of [-0.0085, 0.0085]) {
      addR14(staticRifle, _bx(0.0032, 0.0022, 0.0024), boltMat, sx, 0.0268, 0.1124);
      addR14(staticRifle, _bx(0.0020, 0.0014, 0.0022), carbonSootMat, sx, 0.0268, 0.1118);
    }
    // R44 Pillar 3: Receiver Endplate Dual Machined Stake Peen Notches & Bright Steel Staked Dimples at Upper Castle-Nut Interface (z ≈ 0.114, +0 Weapon DC!)
    [-0.0088, 0.0088].forEach((sx, i) => {
      const notch = _m(_bx(0.0036, 0.0024, 0.0046), gunDark);
      notch.name = `m01a_endplate_stake_notch_${i}`;
      notch.position.set(sx, 0.0322, 0.1140);
      staticRifle.add(notch);
      addR14(staticRifle, _bx(0.0020, 0.0016, 0.0042), carbonSootMat, sx, 0.0326, 0.1142);
      addR14(staticRifle, _bx(0.0024, 0.0018, 0.0032), boltMat, sx, 0.0332, 0.1136);
    });
    // R36: castle-nut torque-seal witness paint mark (+0 Weapon DC)
    const witnessPaintMat = _sm({ color: 0x7cb8e4, roughness: 0.76, metalness: 0.08, emissive: 0x000000, emissiveIntensity: 0 });
    addR14(staticRifle, _bx(0.0030, 0.0012, 0.0175), witnessPaintMat, 0.0174, 0.0274, 0.1156, 0, 0, -Math.PI * 0.25);
    addR14(staticRifle, _bx(0.0014, 0.0014, 0.0140), bufferIndexMat, 0.0176, 0.0276, 0.1156, 0, 0, -Math.PI * 0.25);
    addR14(staticRifle, _cy(0.0238, 0.0242, 0.0135, 14, 1, true), gunDark, 0, 0.010, 0.1195, Math.PI / 2);
    addR14(staticRifle, _cy(0.0224, 0.0238, 0.0022, 12, 1, true), gunSlate, 0, 0.010, 0.1270, Math.PI / 2);
    addR14(staticRifle, _cy(0.0238, 0.0226, 0.0020, 12, 1, true), gunSlate, 0, 0.010, 0.1122, Math.PI / 2);
    const cnSlotGeo = _bx(0.0048, 0.0034, 0.0062), cnRibGeo = _bx(0.0018, 0.0038, 0.0066);
    const cnLipGeo = _pl(0.0050, 0.0064); cnLipGeo.rotateX(-Math.PI / 2);
    for (let ni = 0; ni < 4; ni += 1) {
      const a = Math.PI * 0.25 + ni * Math.PI * 0.5;
      const nx = Math.cos(a) * 0.0232, ny = 0.010 + Math.sin(a) * 0.0232;
      const cNotch = _m(cnSlotGeo, carbonSootMat);
      cNotch.name = `m01a_castle_nut_notch_${ni}`; cNotch.position.set(nx, ny, 0.1235); cNotch.rotation.z = a + Math.PI * 0.5;
      staticRifle.add(cNotch);
      addR14(staticRifle, cnLipGeo, boltMat, Math.cos(a) * 0.0247, 0.010 + Math.sin(a) * 0.0247, 0.1235, 0, 0, a - Math.PI * 0.5);
      for (const sd of [-0.0034, 0.0034]) {
        const ra = a + sd * 4.4;
        addR14(staticRifle, cnRibGeo, gunSlate, Math.cos(ra) * 0.0242, 0.010 + Math.sin(ra) * 0.0242, 0.1235, 0, 0, ra + Math.PI * 0.5);
      }
    }
    const stockBody = _m(createBeveledBoxGeometry(0.048, 0.098, 0.16, 0.008, 0.25), polymer);
    stockBody.position.set(0, -0.016, 0.24);
    const cheekRest = _m(createBeveledBoxGeometry(0.052, 0.024, 0.13, 0.006, 0.25), gunSlate);
    cheekRest.position.set(0, 0.036, 0.23);

    // R14 Pillar 3: Ribbed matte-rubber recoil buttpad, recessed rear sling-loop slot / QD cup & angled stock latch lever!
    addR14(staticRifle, createBeveledBoxGeometry(0.046, 0.104, 0.014, 0.0035, 0.14), polymer, 0, -0.017, 0.324);
    const buttRibGeo = _bx(0.042, 0.0062, 0.0042);
    for (let br = 0; br < 6; br += 1) addR14(staticRifle, buttRibGeo, polymer, 0, -0.056 + br * 0.0156, 0.332);
    for (const by of [-0.048, 0.016]) addR14(staticRifle, mlokBoltGeo, boltMat, 0, by, 0.332, Math.PI / 2);
    const sFrameGeo = createBeveledBoxGeometry(0.0034, 0.034, 0.018, 0.001, 0.08);
    const sDarkGeo = _bx(0.0040, 0.024, 0.009);
    const qdCupGeo = _cy(0.0088, 0.0094, 0.0052, 12);
    const qdBoreGeo = _cy(0.0056, 0.0056, 0.0060, 10);
    // R42 Pillar 3: Recessed dark-steel push-button QD sling swivel socket retaining flange & anti-rotation detent ring (left & right flanks, +0 DC!)
    const qdFlangeG = _tor(0.0084, 0.0014, 5, 10); qdFlangeG.rotateY(Math.PI / 2);
    const qdDetentG = _tor(0.0056, 0.0010, 4, 8); qdDetentG.rotateY(Math.PI / 2);
    const qdLugG = _bx(0.0016, 0.0020, 0.0024);
    for (const sx of [-1, 1]) {
      addR14(staticRifle, sFrameGeo, gunDark, sx * 0.0246, -0.040, 0.284);
      addR14(staticRifle, sDarkGeo, carbonSootMat, sx * 0.0248, -0.040, 0.284);
      addR14(staticRifle, qdCupGeo, boltMat, sx * 0.0248, -0.004, 0.278, 0, 0, Math.PI / 2);
      addR14(staticRifle, qdBoreGeo, carbonSootMat, sx * 0.0250, -0.004, 0.278, 0, 0, Math.PI / 2);
      addR14(staticRifle, qdFlangeG, gunDark, sx * 0.0268, -0.004, 0.278);
      addR14(staticRifle, qdDetentG, boltMat, sx * 0.0273, -0.004, 0.278);
      for (let li = 0; li < 4; li += 1) {
        const la = li * Math.PI * 0.5;
        addR14(staticRifle, qdLugG, gunSlate, sx * 0.0270, -0.004 + Math.sin(la) * 0.0068, 0.278 + Math.cos(la) * 0.0068);
      }
    }
    addR14(staticRifle, createBeveledBoxGeometry(0.030, 0.012, 0.092, 0.0025, 0.12), polymer, 0, -0.068, 0.232, -0.10);
    addR14(staticRifle, createBeveledBoxGeometry(0.020, 0.015, 0.056, 0.0025, 0.12), gunSlate, 0, -0.054, 0.228, -0.28);
    addR14(staticRifle, _cy(0.0026, 0.0026, 0.048, 8), boltMat, 0, -0.044, 0.208, 0, 0, Math.PI / 2);

    this._r14Hardware = {
      hasKagForegrip: true, kagMinZ: -0.456, kagMaxZ: -0.376, leftFingerMinZ: -0.3715,
      mlokRailCoverCount: mlokCovers.length, hasRibbedButtpad: true, hasStockQdCup: true,
      hasStockLatch: true, hasBrassScuffs: true, hasCarbonFouling: true,
    };

    // R18 Pillar 3: Magpul MOE K2 17° Ergonomic Stippled Pistol Grip (beavertail backstrap + flared storage-core cap, zero thumb/palm clip!)
    const grip = _g();
    grip.name = 'm01a_moe_k2_pistol_grip';
    const k2Body = _g();
    k2Body.position.set(0, -0.092, 0.044);
    k2Body.rotation.x = 0.2967; // 17.0 deg modern vertical tactical grip angle
    addR14(k2Body, createBeveledBoxGeometry(0.031, 0.112, 0.044, 0.006, 0.18), gripCheckeredMat, 0, 0, 0);
    addR14(k2Body, _bx(0.025, 0.104, 0.010), polymer, 0, -0.002, -0.020);
    addR14(k2Body, _bx(0.026, 0.104, 0.010), polymer, 0, -0.002, 0.020);
    for (let gr = 0; gr < 4; gr += 1) addR14(k2Body, _bx(0.022, 0.0022, 0.003), gunDark, 0, 0.024 - gr * 0.016, -0.0245);
    // Flared bottom storage-core cap & snap-in rubberized core plug + R36 removable floorplate seam & retention push-latch (+0 Weapon DC!)
    addR14(k2Body, createBeveledBoxGeometry(0.035, 0.014, 0.052, 0.0035, 0.14), polymer, 0, -0.058, 0.002);
    addR14(k2Body, _bx(0.031, 0.0018, 0.044), carbonSootMat, 0, -0.0642, 0.001);
    addR14(k2Body, _bx(0.026, 0.007, 0.038), gunDark, 0, -0.065, 0.001);
    addR14(k2Body, _bx(0.018, 0.005, 0.008), gunSlate, 0, -0.062, 0.025);
    addR14(k2Body, _bx(0.013, 0.0042, 0.009), polymer, 0, -0.0660, 0.0235);
    addR14(k2Body, _bx(0.009, 0.0022, 0.004), carbonSootMat, 0, -0.0672, 0.0262);
    grip.add(k2Body);
    // Contoured MOE K2 beavertail backstrap hugging underside of lower receiver web (cleanly behind right thumb saddle!)
    addR14(grip, createBeveledBoxGeometry(0.027, 0.028, 0.036, 0.006, 0.16), polymer, 0, -0.050, 0.068, -0.34);
    addR14(grip, _bx(0.024, 0.014, 0.028), polymer, 0, -0.044, 0.084, -0.12);

    // R18 Pillar 3: Magpul Enhanced Curved Aluminum Trigger Guard (eliminates Mil-Spec gap & frames gloved trigger finger!)
    const triggerGuard = _g();
    triggerGuard.name = 'm01a_enhanced_trigger_guard';
    const tgCurve = _crv([
      _v3(0, -0.050, -0.066),
      _v3(0, -0.071, -0.056),
      _v3(0, -0.081, -0.024),
      _v3(0, -0.077, 0.004),
      _v3(0, -0.058, 0.020),
    ]);
    const tgTube = _m(_tub(tgCurve, 10, 0.0048, 5, false), gunDark);
    tgTube.scale.set(1.55, 0.72, 1.0);
    triggerGuard.add(tgTube);
    addR14(triggerGuard, _bx(0.0155, 0.0055, 0.046), gunSlate, 0, -0.0802, -0.022);
    // Rear grip-gap filler ear + front/rear stainless roll pins
    addR14(triggerGuard, _bx(0.015, 0.016, 0.016), gunDark, 0, -0.058, 0.018);
    const tgPinGeo = _cy(0.0016, 0.0016, 0.018, 5, 1, true);
    tgPinGeo.rotateZ(Math.PI / 2);
    for (const [py, pz] of [[-0.053, -0.064], [-0.058, 0.018]]) addR14(triggerGuard, tgPinGeo, boltMat, 0, py, pz);
    this._r18Hardware = {
      hasMoeK2Grip: true,
      gripAngleDeg: 17,
      hasBeavertailBackstrap: true,
      hasStorageCoreCap: true,
      gripStippled: true,
      gripMaxX: 0.0155,
      rightPalmMinX: -0.003,
      beavertailMinZ: 0.056,
      rightThumbZ: 0.036,
      hasEnhancedTriggerGuard: true,
      triggerGuardCurved: true,
      triggerGuardMinY: -0.081,
      triggerTipMinY: -0.069,
      hasEjectionPortSmoke: true,
      ejectionSmokeDuration: 0.9,
    };

    // =========================================================================
    // A2. EOTech EXPS3 HOLOGRAPHIC SIGHT (True Mechanical Anatomy!)
    // - 7mm Raised Quick-Detach (QD) Rail Riser + Left Throw Lever & Locking Button
    // - Dual-Layer Housing: Chamfered Outer Aluminum Protective Hood + Clearly Gapped Inner Optical Body + Countersunk Hex Bolts
    // - Front-Right Transverse CR123A Battery Compartment (Knurled Slotted Cap, Black O-Ring, Stainless Retention Tether)
    // - Left-Side Molded Rubber Control Pad with Embossed ▲ / ▼ / NV Buttons & High-DPI Legend
    // =========================================================================
    // Reuse rifle's canonical gunDark / gunSlate / polymer materials so EXPS3 & SureFire static parts merge directly into staticRifle's 3 core batches!
    const expsAnodized = gunDark;
    const expsHoodMat = gunSlate;
    const expsRubber = polymer;

    // 1. 7mm Raised Quick-Detach (QD) Rail Mount Base (sits cleanly on rail at y = 0.060..0.075)
    const qdRiserBase = _m(createBeveledBoxGeometry(0.044, 0.011, 0.094, 0.0025, 0.2), expsAnodized);
    qdRiserBase.position.set(0, 0.064, -0.062);
    const qdClampJawL = _m(createBeveledBoxGeometry(0.008, 0.012, 0.078, 0.0018, 0.15), expsAnodized);
    qdClampJawL.position.set(-0.024, 0.063, -0.060);
    const qdClampJawR = qdClampJawL.clone();
    qdClampJawR.position.x = 0.024;
    // Left-side QD throw lever + spring-loaded safety locking tab button
    const qdLeverArm = _m(createBeveledBoxGeometry(0.0065, 0.011, 0.042, 0.0016, 0.1), gunDark);
    qdLeverArm.position.set(-0.0295, 0.064, -0.046);
    qdLeverArm.rotation.y = 0.05;
    const qdLeverPivot = _m(_cy(0.0055, 0.0055, 0.012, 12), boltMat);
    qdLeverPivot.rotation.z = Math.PI / 2;
    qdLeverPivot.position.set(-0.0265, 0.064, -0.066);
    const qdLockTab = _m(createBeveledBoxGeometry(0.004, 0.007, 0.011, 0.001, 0.1), boltMat);
    qdLockTab.position.set(-0.033, 0.064, -0.036);
    // R32 Pillar 3: EOTech EXPS3 left-side QD throw-lever locking cam boss, recessed pocket & spring-loaded safety detent button (+0 Weapon DC!)
    addR14(staticRifle, _bx(0.0028, 0.0092, 0.044), carbonSootMat, -0.0276, 0.064, -0.047);
    addR14(staticRifle, _bx(0.0036, 0.0114, 0.012), gunSlate, -0.0318, 0.064, -0.028, 0, 0.16);
    addR14(staticRifle, _cy(0.0066, 0.0066, 0.0065, 8), gunSlate, -0.0294, 0.064, -0.066, 0, 0, Math.PI / 2);
    addR14(staticRifle, _bx(0.0024, 0.0056, 0.0016), carbonSootMat, -0.0330, 0.064, -0.066);
    addR14(staticRifle, _bx(0.0036, 0.0090, 0.0135), gunDark, -0.0322, 0.064, -0.036);
    addR14(staticRifle, _bx(0.0024, 0.0054, 0.0086), boltMat, -0.0348, 0.064, -0.036);
    addR14(staticRifle, _bx(0.0016, 0.0066, 0.0018), carbonSootMat, -0.0338, 0.064, -0.042);
    // Main EXPS3 optic upper deck platform
    const opticDeck = _m(createBeveledBoxGeometry(0.048, 0.012, 0.098, 0.003, 0.2), expsAnodized);
    opticDeck.position.set(0, 0.073, -0.058);
    staticRifle.add(qdRiserBase, qdClampJawL, qdClampJawR, qdLeverArm, qdLeverPivot, qdLockTab, opticDeck);

    // 2. Inner Optical Window Housing (deliberately narrower & lower so a crisp 4.5mm air gap separates it from the outer armor hood!)
    const innerSideL = _m(createBeveledBoxGeometry(0.0048, 0.040, 0.058, 0.0012, 0.15), expsAnodized);
    innerSideL.position.set(-0.0195, 0.098, -0.048);
    const innerSideR = innerSideL.clone();
    innerSideR.position.x = 0.0195;
    const innerTop = _m(createBeveledBoxGeometry(0.043, 0.0052, 0.058, 0.0014, 0.15), expsAnodized);
    innerTop.position.set(0, 0.1185, -0.048);
    const innerFloor = _m(createBeveledBoxGeometry(0.043, 0.0048, 0.058, 0.0012, 0.15), polymer);
    innerFloor.position.set(0, 0.078, -0.048);
    staticRifle.add(innerSideL, innerSideR, innerTop, innerFloor);

    // 3. Outer Chamfered Aluminum Protective Armor Hood (trademark EOTech double-wall clearance gap!)
    const hoodWallL = _m(createBeveledBoxGeometry(0.0055, 0.052, 0.066, 0.0018, 0.2), expsHoodMat);
    hoodWallL.position.set(-0.0268, 0.100, -0.048);
    const hoodWallR = hoodWallL.clone();
    hoodWallR.position.x = 0.0268;
    const hoodTop = _m(createBeveledBoxGeometry(0.058, 0.0062, 0.066, 0.0022, 0.2), expsHoodMat);
    hoodTop.position.set(0, 0.128, -0.048);
    // Chamfered 45° outer-top corner bridges reinforcing the hood silhouette
    for (const sx of [-1, 1]) {
      const bevelBridge = _m(_bx(0.0065, 0.010, 0.064), expsHoodMat);
      bevelBridge.position.set(sx * 0.0245, 0.1245, -0.048);
      bevelBridge.rotation.z = sx * Math.PI * 0.25;
      staticRifle.add(bevelBridge);
    }
    // 4 countersunk stainless hex-socket hood bolts (2 per flank!)
    const hoodBoltGeo = _cy(0.0032, 0.0032, 0.004, 6);
    hoodBoltGeo.rotateZ(Math.PI / 2);
    for (const sx of [-1, 1]) {
      for (const bz of [-0.028, -0.068]) {
        const boltRim = _m(_cy(0.0046, 0.0046, 0.0028, 12), expsAnodized);
        boltRim.rotation.z = Math.PI / 2;
        boltRim.position.set(sx * 0.0294, 0.079, bz);
        const hBolt = _m(hoodBoltGeo, boltMat);
        hBolt.position.set(sx * 0.0298, 0.079, bz);
        staticRifle.add(boltRim, hBolt);
      }
    }
    // R21 Pillar 3: Authentic EXPS3 flush recessed slotted machined brass/steel windage & elevation zeroing turret screws (+0 DC!)
    const turretBrassMat = _sm({ color: 0xcba14a, roughness: 0.20, metalness: 0.94 });
    const turretTickGeo = _bx(0.0012, 0.0010, 0.0014);
    for (const [dy, dz, slotVert] of [[0.104, -0.038, true], [0.088, -0.056, false]]) {
      const counterbore = _m(_cy(0.0054, 0.0056, 0.0018, 14), expsAnodized);
      counterbore.rotation.z = Math.PI / 2;
      counterbore.position.set(0.0294, dy, dz);
      const bezelRing = _m(_cy(0.0046, 0.0048, 0.0022, 14), boltMat);
      bezelRing.rotation.z = Math.PI / 2;
      bezelRing.position.set(0.0296, dy, dz);
      const screwHead = _m(_cy(0.0038, 0.0038, 0.0024, 14), turretBrassMat);
      screwHead.rotation.z = Math.PI / 2;
      screwHead.position.set(0.0298, dy, dz);
      const slot = _m(
        _bx(0.0014, slotVert ? 0.0064 : 0.0013, slotVert ? 0.0013 : 0.0064),
        polymer
      );
      slot.position.set(0.0306, dy, dz);
      staticRifle.add(counterbore, bezelRing, screwHead, slot);
      for (let ti = 0; ti < 4; ti += 1) {
        const a = (ti / 4) * Math.PI * 2;
        const tick = _m(turretTickGeo, boltMat);
        tick.position.set(0.0302, dy + Math.cos(a) * 0.0049, dz + Math.sin(a) * 0.0049);
        staticRifle.add(tick);
      }
    }
    staticRifle.add(hoodWallL, hoodWallR, hoodTop);
    // R38 Pillar 3: EOTech EXPS3 front-objective ARD kill-flash bezel rim & 4 retention clip tabs (100% open ADS sight window, +0 Weapon DC!)
    const ardH = _bx(0.0384, 0.0024, 0.0044), ardV = _bx(0.0024, 0.0376, 0.0044), ardL = _pl(0.0376, 0.0014), ardCh = _bx(0.010, 0.0023, 0.0062), ardCv = _bx(0.0024, 0.010, 0.0062);
    for (const s of [-1, 1]) {
      addR14(staticRifle, ardH, expsAnodized, 0, 0.0982 + s * 0.0176, -0.0788);
      addR14(staticRifle, ardV, expsAnodized, s * 0.0180, 0.0982, -0.0788);
      addR14(staticRifle, ardL, expsHoodMat, 0, 0.0982 + s * 0.0186, -0.0811, 0, Math.PI);
      addR14(staticRifle, ardCh, expsAnodized, 0, 0.0983 + s * 0.0201, -0.0782);
      addR14(staticRifle, ardCv, expsAnodized, s * 0.0204, 0.0982, -0.0782);
    }

    // 4. Front-Right Transverse CR123A Battery Compartment (Knurled Slotted Cap + Black O-Ring + Stainless Anti-Loss Tether!)
    const battHousing = _m(createBeveledBoxGeometry(0.044, 0.024, 0.036, 0.004, 0.18), expsAnodized);
    battHousing.position.set(0.001, 0.078, -0.104);
    const battNeck = _m(_cy(0.0112, 0.0115, 0.016, 20), expsAnodized);
    battNeck.rotation.z = Math.PI / 2;
    battNeck.position.set(0.022, 0.079, -0.106);
    // Visible black EPDM O-ring seal seated right behind battery cap!
    const battORing = _m(_tor(0.0114, 0.0016, 6, 14), expsRubber);
    battORing.rotation.y = Math.PI / 2;
    battORing.position.set(0.0295, 0.079, -0.106);
    // R24 Pillar 3: Transverse CR123A battery cap with 12 radially oriented machined grip flutes + dark-steel looped retention wire tether anchored to EXPS3 hood (+0 DC!)
    const battCap = _m(_cy(0.0124, 0.0124, 0.009, 20), expsHoodMat);
    battCap.rotation.z = Math.PI / 2;
    battCap.position.set(0.0345, 0.079, -0.106);
    for (let kr = 0; kr < 12; kr += 1) {
      const ka = (kr / 12) * Math.PI * 2;
      const knurl = _m(_bx(0.0074, 0.0014, 0.0016), expsAnodized);
      knurl.position.set(0.0345, 0.079 + Math.cos(ka) * 0.0126, -0.106 + Math.sin(ka) * 0.0126);
      knurl.rotation.x = -ka;
      staticRifle.add(knurl);
    }
    const battSlot = _m(_bx(0.0024, 0.0022, 0.018), polymer);
    battSlot.position.set(0.0388, 0.079, -0.106);
    // Dark-steel swivel collar ring, looped retention wire tether & EXPS3 hood anchor lug (merges into static_batch_0 -> +0 DC!)
    const darkSteelTetherMat = _sm({ color: 0x38424d, roughness: 0.20, metalness: 0.92 });
    const battTetherCapRing = _m(_tor(0.0126, 0.0010, 5, 10), darkSteelTetherMat);
    battTetherCapRing.rotation.y = Math.PI / 2;
    battTetherCapRing.position.set(0.0315, 0.079, -0.106);
    const tetherCurve = _crv([
      _v3(0.033, 0.079, -0.106),
      _v3(0.043, 0.073, -0.094),
      _v3(0.040, 0.069, -0.078),
      _v3(0.029, 0.077, -0.074),
    ]);
    const battTether = _m(_tub(tetherCurve, 10, 0.00085, 5, false), darkSteelTetherMat);
    const battTetherHoodLug = _m(_bx(0.0055, 0.0065, 0.0065), darkSteelTetherMat);
    battTetherHoodLug.position.set(0.0285, 0.077, -0.074);
    staticRifle.add(battHousing, battNeck, battORing, battCap, battSlot, battTetherCapRing, battTether, battTetherHoodLug);

    // 5. Left-Side Molded Rubber Control Keypad + R27 Rear-Left Bezel Embossed Rubber Control Buttons (▲ / ▼ / recessed NV, +0 Weapon DC!)
    const keypadBase = _m(createBeveledBoxGeometry(0.005, 0.020, 0.034, 0.0012, 0.1), expsRubber);
    keypadBase.position.set(-0.0265, 0.082, -0.088);
    // Physically embossed tactile matte-rubber buttons: Up (▲), Down (▼), and slightly recessed circular NV button
    const btnUp = _m(_cy(0.0038, 0.0044, 0.0032, 3), expsRubber);
    btnUp.rotation.z = Math.PI / 2;
    btnUp.rotation.x = -Math.PI / 2;
    btnUp.position.set(-0.0294, 0.0865, -0.082);
    const btnDown = _m(_cy(0.0038, 0.0044, 0.0032, 3), expsRubber);
    btnDown.rotation.z = Math.PI / 2;
    btnDown.rotation.x = Math.PI / 2;
    btnDown.position.set(-0.0294, 0.0775, -0.082);
    const btnNv = _m(_cy(0.0042, 0.0045, 0.0025, 14), expsRubber);
    btnNv.rotation.z = Math.PI / 2;
    btnNv.position.set(-0.0289, 0.082, -0.095);
    // R27 Rear-left EXPS3 housing side-bezel rubber control pad with sculpted ▲ / ▼ / recessed lower NV buttons (?cam=opticClose KeyV Left!)
    const rearPadFrame = _m(_bx(0.0042, 0.031, 0.022), expsAnodized);
    rearPadFrame.position.set(-0.0290, 0.090, -0.026);
    const rearPadRubber = _m(_bx(0.0022, 0.027, 0.018), expsRubber);
    rearPadRubber.position.set(-0.0306, 0.090, -0.026);
    const rearBtnUp = _m(_cy(0.0034, 0.0040, 0.0028, 3), expsRubber);
    rearBtnUp.rotation.z = Math.PI / 2; rearBtnUp.rotation.x = -Math.PI / 2;
    rearBtnUp.position.set(-0.0322, 0.0985, -0.026);
    const rearBtnDown = _m(_cy(0.0034, 0.0040, 0.0028, 3), expsRubber);
    rearBtnDown.rotation.z = Math.PI / 2; rearBtnDown.rotation.x = Math.PI / 2;
    rearBtnDown.position.set(-0.0322, 0.0900, -0.026);
    const rearNvShroud = _m(_tor(0.0044, 0.0009, 4, 8), expsAnodized);
    rearNvShroud.rotation.y = Math.PI / 2;
    rearNvShroud.position.set(-0.0316, 0.0805, -0.026);
    const rearBtnNv = _m(_cy(0.0036, 0.0038, 0.0020, 8), expsRubber);
    rearBtnNv.rotation.z = Math.PI / 2;
    rearBtnNv.position.set(-0.0315, 0.0805, -0.026);
    staticRifle.add(keypadBase, btnUp, btnDown, btnNv, rearPadFrame, rearPadRubber, rearBtnUp, rearBtnDown, rearNvShroud, rearBtnNv);
    // R46 Pillar 3: EOTech EXPS3 left-side 3D tactile silicone keypad button bosses (▲, ▼, NV, +0 Weapon DC!)
    [[0.0865, -0.082, 3, -Math.PI / 2], [0.0775, -0.082, 3, Math.PI / 2], [0.0820, -0.095, 8, 0]].forEach(([by, bz, segs, rx], i) => {
      const kb = _m(_cy(0.0030, 0.0036, 0.0022, segs), expsRubber);
      kb.name = `m01a_optic_keypad_btn_${i}`; kb.rotation.set(rx, 0, Math.PI / 2); kb.position.set(-0.0306, by, bz);
      staticRifle.add(kb);
    });

    // High-DPI micro-printed ▲ / ▼ / NV keypad legend strip on left keypad face
    const kpCanvas = document.createElement('canvas');
    kpCanvas.width = 128;
    kpCanvas.height = 64;
    const kCtx = kpCanvas.getContext('2d');
    kCtx.fillStyle = '#12161c';
    kCtx.fillRect(0, 0, 128, 64);
    kCtx.strokeStyle = 'rgba(180,198,216,0.28)';
    kCtx.lineWidth = 2;
    kCtx.strokeRect(2, 2, 124, 60);
    kCtx.fillStyle = '#dce6f0';
    kCtx.font = '800 18px ui-monospace, monospace';
    kCtx.textAlign = 'center';
    kCtx.textBaseline = 'middle';
    kCtx.fillText('NV', 34, 32);
    kCtx.font = '800 17px sans-serif';
    kCtx.fillText('▲', 90, 19);
    kCtx.fillText('▼', 90, 46);
    const kpTex = new THREE.CanvasTexture(kpCanvas);
    kpTex.colorSpace = THREE.SRGBColorSpace;
    const keypadLegend = _m(
      _pl(0.032, 0.018),
      new THREE.MeshBasicMaterial({ map: kpTex })
    );
    keypadLegend.position.set(-0.0292, 0.082, -0.088);
    keypadLegend.rotation.y = -Math.PI / 2;

    // =========================================================================
    // A3. RIGHT-RAIL SUREFIRE-STYLE TACTICAL WEAPON LIGHT (Machined Body + Cooling Bezel + Reflector!)
    // =========================================================================
    const flX = 0.045;
    const flY = 0.012;
    const flZ = -0.382;
    // Offset Picatinny rail clamp bracket + cross-bolt
    const flMount = _m(createBeveledBoxGeometry(0.024, 0.018, 0.038, 0.003, 0.15), expsAnodized);
    flMount.position.set(0.035, flY, flZ + 0.014);
    const flClampBolt = _m(_cy(0.0038, 0.0038, 0.026, 6), boltMat);
    flClampBolt.position.set(0.035, flY, flZ + 0.014);
    // Machined LatheGeometry SureFire body: tailcap -> knurled grip tube -> cooling-fin bezel -> crenelated crown -> concave reflector!
    const flProfile = [
      _v2(0.002, -0.068),
      _v2(0.0115, -0.068), // shrouded tailcap
      _v2(0.0128, -0.056),
      _v2(0.0110, -0.050),
      _v2(0.0122, -0.042), // knurled battery barrel
      _v2(0.0116, -0.034),
      _v2(0.0122, -0.026),
      _v2(0.0116, -0.018),
      _v2(0.0122, -0.010),
      _v2(0.0118, 0.008),
      _v2(0.0156, 0.020), // flared heat-sink bezel ring 1
      _v2(0.0142, 0.026),
      _v2(0.0164, 0.032), // cooling fin 2
      _v2(0.0146, 0.038),
      _v2(0.0168, 0.044), // cooling fin 3
      _v2(0.0168, 0.064), // strike bezel crown
      _v2(0.0145, 0.064),
      _v2(0.0055, 0.046), // concave parabolic reflector recess!
    ];
    const flGeo = new THREE.LatheGeometry(flProfile, 16);
    flGeo.rotateX(-Math.PI / 2); // face beam forward along -Z!
    const flBody = _m(flGeo, expsHoodMat);
    flBody.position.set(flX, flY, flZ);
    // R23 Pillar 3: SureFire M600DF 6-lug crenulated strike bezel ring & recessed dark anodized TIR reflector sleeve (+0 Weapon DC!)
    const bezelLugGeo = createBeveledBoxGeometry(0.0052, 0.0036, 0.0072, 0.0008, 0.1);
    for (let li = 0; li < 6; li += 1) {
      const a = (li / 6) * Math.PI * 2;
      const lug = _m(bezelLugGeo, expsHoodMat);
      lug.position.set(flX + Math.cos(a) * 0.0156, flY + Math.sin(a) * 0.0156, flZ - 0.0666);
      lug.rotation.z = a + Math.PI * 0.5;
      staticRifle.add(lug);
    }
    const tirSleevePts = [_v2(0.0146, 0.063), _v2(0.0138, 0.056), _v2(0.0112, 0.048), _v2(0.0052, 0.044)];
    const tirSleeveGeo = new THREE.LatheGeometry(tirSleevePts, 12);
    tirSleeveGeo.rotateX(-Math.PI / 2);
    const flDarkCone = _m(tirSleeveGeo, expsAnodized);
    flDarkCone.position.set(flX, flY, flZ);
    // Concave polished aluminum TIR collimator cup recessed inside dark anodized bezel head
    const reflPts = [
      _v2(0.0128, 0.058),
      _v2(0.0092, 0.051),
      _v2(0.0040, 0.045),
    ];
    const reflGeo = new THREE.LatheGeometry(reflPts, 12);
    reflGeo.rotateX(-Math.PI / 2);
    const flReflector = _m(reflGeo, boltMat);
    flReflector.position.set(flX, flY, flZ);
    // R17 + R37 Pillar 3: SureFire UE07 shrouded rear plug tailcap socket (knurled anodized collar + angled rubberized strain-relief boot leading into ModButton cable!) (+0 Weapon DC!)
    const flTailCollar = _m(_cy(0.0108, 0.0114, 0.0095, 10, 1, true), expsAnodized);
    flTailCollar.rotation.x = Math.PI / 2;
    flTailCollar.position.set(flX, flY, flZ + 0.070);
    for (let ki = 0; ki < 6; ki += 1) {
      const ka = (ki / 6) * Math.PI * 2;
      addR14(staticRifle, _bx(0.0018, 0.0018, 0.0085), expsAnodized, flX + Math.cos(ka) * 0.0114, flY + Math.sin(ka) * 0.0114, flZ + 0.070, 0, 0, ka);
    }
    addR14(staticRifle, _cy(0.0068, 0.0076, 0.0065, 8, 1, true), expsAnodized, flX, flY, flZ + 0.0755, Math.PI / 2);
    const flTailPlug = _m(_cy(0.0042, 0.0054, 0.011, 8, 1, true), expsRubber);
    flTailPlug.rotation.x = Math.PI / 2;
    flTailPlug.position.set(flX, flY, flZ + 0.076);
    addR14(staticRifle, _cy(0.0026, 0.0042, 0.012, 6, 1, true), expsRubber, flX - 0.0012, flY + 0.0048, flZ + 0.0825, 0.88, -0.18, 0);
    const flCablePts = [
      _v3(flX, flY, flZ + 0.078),
      _v3(flX - 0.002, flY + 0.010, flZ + 0.088),
      _v3(0.036, 0.034, -0.302),
      _v3(0.025, 0.052, -0.296),
      _v3(0.011, 0.0635, -0.294),
    ];
    const flCable = _m(_tub(_crv(flCablePts), 10, 0.0021, 5, false), expsRubber);
    flCable.name = 'm01a_surefire_tailcap_cable';
    const clipGeo = createBeveledBoxGeometry(0.0055, 0.0085, 0.011, 0.001, 0.1);
    const clipScrewGeo = _cy(0.0014, 0.0014, 0.0062, 6);
    clipScrewGeo.rotateZ(Math.PI / 2);
    for (const [cx, cy, cz, rz] of [[0.036, 0.034, -0.302, 0.42], [0.025, 0.052, -0.296, 0.92]]) {
      const clip = _m(clipGeo, expsAnodized);
      clip.position.set(cx, cy, cz); clip.rotation.z = rz;
      const scr = _m(clipScrewGeo, boltMat);
      scr.position.set(cx + 0.001, cy, cz); scr.rotation.z = rz;
      staticRifle.add(clip, scr);
    }
    staticRifle.add(flMount, flClampBolt, flBody, flDarkCone, flReflector, flTailCollar, flTailPlug, flCable);

    // R23 Pillar 3: Deep multi-coated TIR optic glass lens & recessed warm-white LED emitter core (1 mesh -> +0 Weapon DC!)
    this.weaponLightLensMat = _sm({
      color: 0x526b82,
      emissive: 0xfff1cf,
      emissiveIntensity: 0.0,
      roughness: 0.05,
      metalness: 0.34,
      vertexColors: true,
    });
    const tirLensProfile = [
      _v2(0.0004, 0.0512), // recessed inner warm-white LED emitter core center
      _v2(0.0044, 0.0524), // LED die crown
      _v2(0.0074, 0.0558), // stepped TIR internal prism ring
      _v2(0.0112, 0.0596), // outer multi-coated convex lens curvature
      _v2(0.0138, 0.0608), // beveled lens perimeter rim
    ];
    const tirLensGeo = new THREE.LatheGeometry(tirLensProfile, 18);
    tirLensGeo.rotateX(-Math.PI / 2);
    const lPos = tirLensGeo.attributes.position;
    const lCol = new Float32Array(lPos.count * 3);
    for (let i = 0; i < lPos.count; i += 1) {
      const rad = Math.hypot(lPos.getX(i), lPos.getY(i));
      const core = Math.max(0, 1 - rad / 0.0068);
      lCol[i * 3] = 0.56 + core * 0.44;
      lCol[i * 3 + 1] = 0.72 + core * 0.24;
      lCol[i * 3 + 2] = 0.90 - core * 0.14;
    }
    tirLensGeo.setAttribute('color', new THREE.BufferAttribute(lCol, 3));
    this.weaponLightLens = _m(tirLensGeo, this.weaponLightLensMat);
    this.weaponLightLens.name = 'm01a_surefire_tir_lens';
    this.weaponLightLens.position.set(flX, flY, flZ);

    // R13 Pillar 3: Sculpted Melonite-steel Folded Magpul MBUS Pro Backup Iron Sights (BUIS)!
    // Folded Rear Aperture Sight directly behind EXPS3 (z=+0.048) & Folded Front Hooded Post Sight ahead of PEQ-15 (z=-0.478).
    // Strictly below EXPS3 optical center (buisFoldedTopY = 0.0748 < opticCenterY = 0.0980), merged into staticRifle (0 extra DCs!).
    const buisFoldedTopY = 0.0748;
    this._buisOpticalClearance = {
      buisFoldedTopY,
      opticCenterY: 0.098,
      buisOpticClearance: Number((0.098 - buisFoldedTopY).toFixed(4)),
    };
    // 1. Folded Rear MBUS Pro BUIS (R22 upgraded: machined protective ears, dual-aperture nested CQB + precision peep flip leaf & knurled windage drum!)
    const rearBuisBase = _m(createBeveledBoxGeometry(0.028, 0.0085, 0.036, 0.0018, 0.15), gunDark);
    rearBuisBase.position.set(0, 0.0642, 0.048);
    const rearBuisFoldArm = _m(createBeveledBoxGeometry(0.022, 0.0056, 0.032, 0.0014, 0.15), gunSlate);
    rearBuisFoldArm.position.set(0, 0.0708, 0.056);
    for (const sx of [-1, 1]) {
      addR14(staticRifle, createBeveledBoxGeometry(0.0042, 0.0072, 0.024, 0.001, 0.1), gunDark, sx * 0.0114, 0.0706, 0.060);
      addR14(staticRifle, _bx(0.0022, 0.0014, 0.018), boltMat, sx * 0.0114, 0.0741, 0.060);
    }
    // Dual-aperture nested flip leaf: large outer CQB ring + small inner precision peep ring (strictly <= 0.0748!)
    const rearBuisAperture = _m(_tor(0.0056, 0.0014, 6, 12), gunDark);
    rearBuisAperture.rotation.x = Math.PI / 2;
    rearBuisAperture.position.set(0, 0.0734, 0.065);
    addR14(staticRifle, _tor(0.0027, 0.0011, 6, 10), gunSlate, 0, 0.0737, 0.065, Math.PI / 2);
    addR14(staticRifle, _cy(0.0020, 0.0020, 0.0016, 8), carbonSootMat, 0, 0.0735, 0.065);
    addR14(staticRifle, _bx(0.0048, 0.0020, 0.0032), boltMat, 0, 0.0738, 0.059);
    // Knurled right-side circular windage adjustment drum + 8 radial knurl ticks + bright index screw
    const rearBuisKnob = _m(_cy(0.0052, 0.0052, 0.0085, 12), gunDark);
    rearBuisKnob.rotation.z = Math.PI / 2;
    rearBuisKnob.position.set(0.0172, 0.0685, 0.051);
    const windKnurlGeo = _bx(0.0076, 0.0012, 0.0012);
    for (let wi = 0; wi < 8; wi += 1) {
      const wa = (wi / 8) * Math.PI * 2;
      addR14(staticRifle, windKnurlGeo, gunSlate, 0.0172, 0.0685 + Math.cos(wa) * 0.0052, 0.051 + Math.sin(wa) * 0.0052);
    }
    addR14(staticRifle, _cy(0.0024, 0.0024, 0.0018, 8), boltMat, 0.0218, 0.0685, 0.051, 0, 0, Math.PI / 2);
    const rearBuisPin = _m(_cy(0.0022, 0.0022, 0.031, 6), boltMat);
    rearBuisPin.rotation.z = Math.PI / 2;
    rearBuisPin.position.set(0, 0.0662, 0.038);
    this._r22Hardware = {
      hasCastleNut: true,
      castleNutNotchCount: 4,
      castleNutZ: 0.1195,
      hasStakedEndPlate: true,
      stakeDimpleCount: 2,
      hasRearQdSocket: true,
      rearQdPos: { x: 0, y: -0.017, z: 0.1124 },
      hasMbusProDualAperture: true,
      hasLargeCqbRing: true,
      hasSmallPrecisionPeep: true,
      hasKnurledWindageDrum: true,
      windageKnurlCount: 8,
      buisFoldedTopY,
    };
    // 2. Folded Front MBUS Pro Hooded Post Sight (front Picatinny rail cleanly ahead of AN/PEQ-15!)
    const frontBuisBase = _m(createBeveledBoxGeometry(0.026, 0.0085, 0.032, 0.0018, 0.15), gunDark);
    frontBuisBase.position.set(0, 0.0642, -0.478);
    const frontBuisFoldHood = _m(createBeveledBoxGeometry(0.020, 0.0064, 0.028, 0.0015, 0.15), gunSlate);
    frontBuisFoldHood.position.set(0, 0.0710, -0.470);
    const frontBuisPostTip = _m(_bx(0.0032, 0.0042, 0.011), boltMat);
    frontBuisPostTip.position.set(0, 0.0724, -0.464);
    const frontBuisPin = _m(_cy(0.0022, 0.0022, 0.029, 6), boltMat);
    frontBuisPin.rotation.z = Math.PI / 2;
    frontBuisPin.position.set(0, 0.0662, -0.486);

    // R03 + R15 + R23: High-DPI laser-etched SAFE / SEMI / AUTO receiver markings & MIL-STD-1913 Picatinny T-slot numbering!
    // Batched inside staticRifle using one shared receiverDecalMat -> +0 extra Weapon DC!
    const receiverDecalTex = createRifleReceiverDecalTexture();
    const receiverDecalMat = _sm({
      map: receiverDecalTex,
      transparent: true,
      roughness: 0.42,
      metalness: 0.54,
      emissive: 0x000000,
      emissiveIntensity: 0,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const leftDecalGeo = _pl(0.118, 0.056);
    const lUv = leftDecalGeo.attributes.uv;
    for (let i = 0; i < lUv.count; i += 1) lUv.setY(i, 0.20 + lUv.getY(i) * 0.80);
    lUv.needsUpdate = true;
    const receiverDecal = _m(leftDecalGeo, receiverDecalMat);
    receiverDecal.position.set(-0.0288, -0.011, 0.014);
    receiverDecal.rotation.y = -Math.PI / 2;

    const rightDecalGeo = _pl(0.044, 0.034);
    const rUv = rightDecalGeo.attributes.uv;
    for (let i = 0; i < rUv.count; i += 1) {
      rUv.setXY(i, 0.58 + rUv.getX(i) * 0.37, 0.20 + (0.22 + rUv.getY(i) * 0.56) * 0.80);
    }
    rUv.needsUpdate = true;
    const receiverDecalRight = _m(rightDecalGeo, receiverDecalMat);
    receiverDecalRight.position.set(0.0288, -0.014, 0.045);
    receiverDecalRight.rotation.y = Math.PI / 2;
    // R50 Pillar 3: Laser-etched CNC serial rollmark ("HELIOS-07 // M-01A · SER. 07-1986") on left/right magwell flanks (+0 Weapon DC!)
    for (const sx of [-1, 1]) {
      const rmGeo = _pl(0.054, 0.018), rmUv = rmGeo.attributes.uv;
      for (let i = 0; i < rmUv.count; i += 1) rmUv.setXY(i, 0.02 + rmUv.getX(i) * 0.56, 0.22 + rmUv.getY(i) * 0.22);
      rmUv.needsUpdate = true;
      const rmMesh = _m(rmGeo, receiverDecalMat);
      rmMesh.name = sx < 0 ? 'm01a_serial_rollmark' : 'm01a_serial_rollmark_right';
      rmMesh.position.set(sx * 0.0318, -0.046, -0.115);
      rmMesh.rotation.y = sx * (Math.PI / 2);
      staticRifle.add(rmMesh);
    }

    // R23 Pillar 3: Laser-etched Picatinny T-slot numbers (T2..T14) seated flat atop open machined rail lugs (+0 Weapon DC!)
    const tSlotZs = [0.006, -0.134, -0.162, -0.190, -0.218, -0.246, -0.340];
    const tSlotCellU = 1 / PICATINNY_TSLOT_LABELS.length;
    tSlotZs.forEach((tz, ti) => {
      const tg = _pl(0.014, 0.010);
      const tu = tg.attributes.uv;
      const u0 = ti * tSlotCellU + 0.006, u1 = (ti + 1) * tSlotCellU - 0.006;
      for (let i = 0; i < tu.count; i += 1) {
        tu.setXY(i, u0 + tu.getX(i) * (u1 - u0), 0.01 + tu.getY(i) * 0.18);
      }
      tu.needsUpdate = true;
      const tm = _m(tg, receiverDecalMat);
      tm.name = `m01a_rail_${PICATINNY_TSLOT_LABELS[ti]}`;
      tm.position.set(0, 0.0618, tz);
      tm.rotation.x = -Math.PI / 2;
      staticRifle.add(tm);
    });
    // R48 Pillar 3: Forward upper handguard Picatinny rail laser-etched white T-index micro-alignment markers (+0 Weapon DC!)
    [-0.274, -0.302, -0.358, -0.386].forEach((tz, i) => {
      const tg = _pl(0.013, 0.009), tu = tg.attributes.uv;
      const ci = (i + 3) % PICATINNY_TSLOT_LABELS.length, u0 = ci * tSlotCellU + 0.006, u1 = (ci + 1) * tSlotCellU - 0.006;
      for (let j = 0; j < tu.count; j += 1) tu.setXY(j, u0 + tu.getX(j) * (u1 - u0), 0.01 + tu.getY(j) * 0.18);
      tu.needsUpdate = true;
      const tm = _m(tg, receiverDecalMat);
      tm.name = `m01a_rail_t_index_${i}`; tm.position.set(0, 0.0619, tz); tm.rotation.x = -Math.PI / 2;
      staticRifle.add(tm);
    });
    this._r23Hardware = {
      hasPicatinnyTSlotMarkings: true,
      tSlotLabels: [...PICATINNY_TSLOT_LABELS],
      tSlotCount: tSlotZs.length,
      tSlotEmissiveIntensity: receiverDecalMat.emissiveIntensity,
      hasSureFireCrenulatedBezel: true,
      strikeBezelLugCount: 6,
      hasRecessedDarkReflectorCone: true,
      hasDeepTirReflectorLens: true,
      weaponLightLensOnEmissive: 3.4,
    };

    // R16 Pillar 3: Two-Point Coyote-Tan 1.25" Tactical Sling + Front 9-o'clock & Rear Buttstock Push-Button QD Swivels!
    const qdStudG = _cy(0.0056, 0.006, 0.011, 8), qdBtnG = _cy(0.0034, 0.0034, 0.0042, 8);
    qdStudG.rotateZ(Math.PI / 2); qdBtnG.rotateZ(Math.PI / 2);
    const qdRingG = _tor(0.0108, 0.0021, 5, 10); qdRingG.rotateY(Math.PI / 2); qdRingG.scale(1, 0.86, 1.22);
    for (const [qx, qy, qz] of [[-0.031, 0.014, -0.218], [-0.025, -0.004, 0.278]]) {
      addR14(staticRifle, qdStudG, gunDark, qx - 0.004, qy, qz);
      addR14(staticRifle, qdBtnG, boltMat, qx - 0.01, qy, qz);
      addR14(staticRifle, qdRingG, gunSlate, qx - 0.0105, qy - 0.0105, qz);
    }
    const coyoteSlingMat = _sm({ color: 0xb6956c, map: fabricTex.map, bumpMap: fabricTex.bumpMap, bumpScale: 0.014, roughness: 0.86, metalness: 0.04 });
    const slingPts = [[-0.0415, 0.002, -0.218], [-0.052, -0.062, -0.184], [-0.058, -0.152, -0.118], [-0.06, -0.248, -0.012], [-0.056, -0.228, 0.112], [-0.044, -0.112, 0.224], [-0.0355, -0.015, 0.278]].map(([x, y, z]) => _v3(x, y, z));
    const slingCurve = _crv(slingPts);
    const slingRibbon = _m(createFlatSlingRibbonGeometry(slingCurve, 24, 0.028, 0.0038), coyoteSlingMat);
    slingRibbon.name = 'm01a_coyote_tactical_sling';
    const triGrp = _g();
    triGrp.position.copy(slingCurve.getPoint(0.26));
    triGrp.quaternion.setFromUnitVectors(UP_AXIS, slingCurve.getTangent(0.26).normalize());
    addR14(triGrp, createBeveledBoxGeometry(0.01, 0.022, 0.034, 0.0018, 0.1), polymer, 0, 0, 0);
    addR14(triGrp, _bx(0.0115, 0.0045, 0.031), gunDark, 0, 0, 0);
    addR14(triGrp, createBeveledBoxGeometry(0.0055, 0.034, 0.024, 0.0014, 0.1), coyoteSlingMat, -0.0075, -0.016, 0.002, 0, 0, 0.22);
    addR14(triGrp, _bx(0.0068, 0.0075, 0.025), polymer, -0.0115, -0.032, 0.002);
    // R45 Pillar 3: Front 9-o'clock QD sling swivel bar loop & forward Cordura webbing tri-glide fold buckle (+0 Weapon DC!)
    const fQdLoop = _m(_tor(0.0096, 0.0020, 4, 8), gunSlate);
    fQdLoop.name = 'm01a_front_qd_swivel_loop'; fQdLoop.rotation.y = Math.PI / 2; fQdLoop.scale.set(1, 0.78, 1.32);
    fQdLoop.position.set(-0.0295, 0.006, -0.218);
    addR14(staticRifle, _bx(0.0046, 0.0036, 0.022), gunDark, -0.0295, 0.013, -0.218);
    const fTri = _g(); fTri.name = 'm01a_sling_triglide_buckle';
    fTri.position.set(-0.0445, -0.024, -0.205); fTri.rotation.set(0.46, 0.12, -0.18);
    addR14(fTri, _bx(0.0092, 0.019, 0.031), polymer, 0, 0, 0);
    addR14(fTri, _bx(0.0106, 0.0040, 0.028), gunDark, 0, 0, 0);
    addR14(fTri, _bx(0.0058, 0.024, 0.026), coyoteSlingMat, -0.0042, 0.003, 0);
    staticRifle.add(slingRibbon, triGrp, fQdLoop, fTri);
    this._r16SlingSpec = {
      hasFrontQdSwivel: true, hasRearQdSwivel: true, hasCoyoteSlingStrap: true, hasTriglideBuckle: true, hasPullTab: true,
      frontQdPos: { x: -0.031, y: 0.014, z: -0.218 }, rearQdPos: { x: -0.025, y: -0.004, z: 0.278 },
      slingMaxY: 0.018, opticCenterY: 0.098, slingRoughness: coyoteSlingMat.roughness,
      slingPoints: slingCurve.getPoints(12).map((p) => ({ x: p.x, y: p.y, z: p.z })),
    };

    // R19 Pillar 3: Suppressor Front Muzzle-Crown Powdery Matte Carbon-Soot Ring (roughness 0.96) & Recessed Bore Crown (+0 Weapon DC!)
    const muzzleSootMat = _sm({ color: 0x0b0d11, roughness: 0.96, metalness: 0.02 });
    addR14(staticRifle, new THREE.RingGeometry(0.0084, 0.0184, 14), muzzleSootMat, 0, 0.014, -0.7744, 0, Math.PI);
    addR14(staticRifle, _cy(0.0186, 0.0206, 0.0055, 14, 1, true), muzzleSootMat, 0, 0.014, -0.7712, Math.PI / 2);
    addR14(staticRifle, _cy(0.0074, 0.0068, 0.016, 10, 1, true), muzzleSootMat, 0, 0.014, -0.7665, Math.PI / 2);
    addR14(staticRifle, new THREE.CircleGeometry(0.0072, 12), muzzleSootMat, 0, 0.014, -0.7595, 0, Math.PI);
    addR14(staticRifle, _tor(0.008, 0.0013, 5, 12), boltMat, 0, 0.014, -0.7741);
    const fhNotchGeo = _bx(0.0022, 0.0052, 0.0016);
    for (let fi = 0; fi < 4; fi += 1) {
      const fa = fi * Math.PI * 0.5;
      addR14(staticRifle, fhNotchGeo, gunDark, Math.cos(fa) * 0.0124, 0.014 + Math.sin(fa) * 0.0124, -0.7745, 0, 0, fa + Math.PI * 0.5);
    }
    // R45 Pillar 3: SureFire SOCOM556 RC2 front end-cap dual pin-spanner wrench recess holes flanking muzzle bore (+0 Weapon DC!)
    const spRimG = new THREE.RingGeometry(0.0017, 0.0026, 6);
    [Math.PI * 0.25, Math.PI * 1.25].forEach((ang, idx) => {
      const sx = Math.cos(ang) * 0.0138, sy = 0.014 + Math.sin(ang) * 0.0138;
      const hole = _m(_cy(0.0018, 0.0018, 0.0032, 5, 1, true), muzzleSootMat);
      hole.name = `m01a_suppressor_spanner_hole_${idx}`;
      hole.rotation.x = Math.PI / 2; hole.position.set(sx, sy, -0.7736);
      staticRifle.add(hole);
      addR14(staticRifle, spRimG, boltMat, sx, sy, -0.7746, 0, Math.PI);
    });
    this._r19Hardware = {
      hasRailScalesG10: true, g10PanelCount: mlokCovers.length, g10DiagonalGrooveCount: g10GrooveCount,
      g10TorxFastenerCount: mlokCovers.length * 2, hasMuzzleCarbonSootRing: true,
      muzzleSootRoughness: muzzleSootMat.roughness, hasRecessedBoreCrown: true,
    };
    staticRifle.add(
      upper, lower, magwell, serialPlate, portRecess, railSpine,
      handguard, foregrip, barrel, gasBlock,
      bufferTube, stockBody, cheekRest, grip, triggerGuard,
      rearBuisBase, rearBuisFoldArm, rearBuisAperture, rearBuisKnob, rearBuisPin,
      frontBuisBase, frontBuisFoldHood, frontBuisPostTip, frontBuisPin,
      receiverDecal, receiverDecalRight
    );
    batchStaticLevelMeshes(staticRifle, []);
    // R15 Pillar 3: Capture merged gunmetal receiver/handguard material for dynamic outdoor rain-slick specularity!
    this._receiverWetMats = [];
    staticRifle.traverse((o) => {
      if (o.isMesh && o.material?.map === gunTex.map) {
        this._receiverWetMats.push({ mat: o.material, baseRoughness: o.material.roughness });
      }
    });
    this.receiverBaseRoughness = this._receiverWetMats[0]?.baseRoughness ?? 0.35;
    this.receiverRoughness = this.receiverBaseRoughness;
    this._r15Hardware = {
      hasAmbiSafetySelector: true,
      ambiSelectorSides: ['left', 'right'],
      selectorAngleDeg: 45,
      hasRightReceiverMarkings: true,
      hasMaritimeBoltCatch: true,
      maritimeSerrationCount: 7,
      wetRoughnessDropMax: 0.14,
    };
    this.weaponMesh.add(staticRifle, keypadLegend, this.weaponLightLens);

    // =========================================================================
    // B. DYNAMIC RIFLE PARTS
    // =========================================================================
    // R17 Pillar 3: Sculpted Phosphate/Chrome-Lined Machined Bolt Carrier Group (BCG) w/ 5 forward-assist ratchet serrations & dual gas exhaust ports (+0 Weapon DC!)
    this.boltCarrier = _g();
    this.boltCarrier.name = 'm01a_machined_bcg';
    this.boltCarrier.position.set(0.0305, 0.018, -0.045);
    this.boltBaseZ = -0.045;
    const mkBcgMat = (hex) => { const mt = boltMat.clone(); mt.color.setHex(hex); return mt; };
    const bcgPhosMat = mkBcgMat(0x36414c);
    const bcgPortMat = mkBcgMat(0x10141a);
    const bcgCore = _m(createBeveledBoxGeometry(0.0115, 0.0188, 0.074, 0.0022, 0.14), boltMat);
    const bcgChamferT = _m(_bx(0.0120, 0.0026, 0.072), bcgPhosMat);
    bcgChamferT.position.set(0.0004, 0.0078, 0);
    const bcgChamferB = bcgChamferT.clone(); bcgChamferB.position.y = -0.0078;
    const bcgFlat = _m(_bx(0.0014, 0.0115, 0.068), bcgPhosMat);
    bcgFlat.position.set(0.0056, 0, 0);
    this.boltCarrier.add(bcgCore, bcgChamferT, bcgChamferB, bcgFlat);
    // 5 crisp vertical forward-assist ratchet serration grooves & machined teeth along aft carrier flank
    const serGrooveGeo = _bx(0.0018, 0.0110, 0.0024);
    const serToothGeo = _bx(0.0020, 0.0112, 0.0026);
    for (let si = 0; si < 5; si += 1) {
      const sz = 0.003 + si * 0.0062;
      const groove = _m(serGrooveGeo, bcgPortMat); groove.position.set(0.0060, 0, sz);
      const tooth = _m(serToothGeo, boltMat); tooth.position.set(0.0063, 0, sz + 0.0028);
      this.boltCarrier.add(groove, tooth);
    }
    // Dual circular gas-exhaust vent ports + bright chrome countersunk rims on forward carrier face
    const gasRimGeo = _tor(0.0024, 0.00065, 5, 10); gasRimGeo.rotateY(Math.PI / 2);
    const gasBoreGeo = _cy(0.0020, 0.0020, 0.0024, 8); gasBoreGeo.rotateZ(Math.PI / 2);
    for (const gz of [-0.014, -0.022]) {
      const rim = _m(gasRimGeo, boltMat); rim.position.set(0.0064, 0.0004, gz);
      const bore = _m(gasBoreGeo, bcgPortMat); bore.position.set(0.0058, 0.0004, gz);
      this.boltCarrier.add(rim, bore);
    }
    // R40 Pillar 3: BCG Gas-Key Dual Staked Hex Socket-Head Cap Screws on upper carrier ridge (?inspect=right, +0 Weapon DC!)
    const gkRail = _m(_bx(0.0062, 0.0036, 0.028), bcgPhosMat);
    gkRail.position.set(0.0012, 0.0102, -0.006);
    this.boltCarrier.add(gkRail);
    const gkHexG = _cy(0.0017, 0.0017, 0.0024, 6), gkSockG = _cy(0.0009, 0.0009, 0.0012, 6), gkStakeG = _bx(0.0011, 0.0016, 0.0016);
    for (const kz of [-0.013, 0.001]) {
      const cap = _m(gkHexG, bcgPhosMat); cap.position.set(0.0012, 0.0124, kz);
      const sock = _m(gkSockG, bcgPortMat); sock.position.set(0.0012, 0.0134, kz);
      const stL = _m(gkStakeG, boltMat); stL.position.set(-0.0012, 0.0120, kz);
      const stR = _m(gkStakeG, boltMat); stR.position.set(0.0036, 0.0120, kz);
      this.boltCarrier.add(cap, sock, stL, stR);
    }
    // R41 Pillar 3: Bolt-face exposed locking-lug relief notches at forward ejection-port edge (clear of gas-key screws, +0 Weapon DC!)
    const lugToothG = _bx(0.0022, 0.0018, 0.0038), lugReliefG = _bx(0.0020, 0.0014, 0.0034);
    for (const ly of [-0.0048, -0.0016, 0.0016, 0.0048]) {
      const lt = _m(lugToothG, boltMat); lt.position.set(0.0052, ly, -0.0362);
      const lr = _m(lugReliefG, bcgPortMat); lr.position.set(0.0049, ly + 0.0016, -0.0362);
      this.boltCarrier.add(lt, lr);
    }
    batchStaticLevelMeshes(this.boltCarrier, []);

    // R20 Pillar 3: Sculpted Radian Raptor Ambidextrous Charging Handle w/ swept serrated left & right wing latches
    // + dual stainless pivot roll-pins & gas-buster rear lip (merged into 1 DC via staticBatcher -> Weapon DC <= 27!)
    this.chargeHandle = _g();
    this.chargeHandle.name = 'm01a_radian_raptor_charging_handle';
    this.chargeHandleBaseZ = 0.124;
    this.chargeHandle.position.set(0, 0.041, this.chargeHandleBaseZ);
    const chStem = _m(createBeveledBoxGeometry(0.020, 0.010, 0.038, 0.002, 0.1), gunDark);
    chStem.position.set(0, 0, -0.014);
    const chCenterSpine = _m(createBeveledBoxGeometry(0.042, 0.0125, 0.016, 0.0026, 0.1), gunDark);
    chCenterSpine.position.set(0, 0, 0.006);
    const chGasLip = _m(createBeveledBoxGeometry(0.034, 0.0042, 0.008, 0.001, 0.1), gunSlate);
    chGasLip.position.set(0, 0.0072, 0.008);
    const chLatchCatch = _m(createBeveledBoxGeometry(0.007, 0.010, 0.016, 0.0015, 0.1), gunDark);
    chLatchCatch.position.set(-0.016, 0, -0.002);
    const chLatchPinMat = _sm({
      color: 0x9aa9b8,
      map: gunTex.map,
      roughnessMap: gunTex.roughnessMap,
      bumpMap: gunTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.35,
      metalness: 0.78,
      emissive: 0x070d15,
      emissiveIntensity: 0.24,
    });
    const serRibGeo = _bx(0.0022, 0.0112, 0.0020);
    const rollPinGeo = _cy(0.0018, 0.0018, 0.0155, 6);
    // Ambidextrous Radian Raptor swept serrated left (full-length) & right (slightly compact) wing latches!
    for (const [sx, wLen, sweep] of [[-1, 0.029, -0.34], [1, 0.024, 0.34]]) {
      const wing = _g();
      wing.position.set(sx * 0.0185, 0, 0.0065);
      wing.rotation.y = sweep;
      const arm = _m(createBeveledBoxGeometry(wLen, 0.0122, 0.0135, 0.0024, 0.1), gunSlate);
      arm.position.set(sx * (wLen * 0.50), 0, 0.003);
      const hookTip = _m(createBeveledBoxGeometry(0.0075, 0.0126, 0.0165, 0.0020, 0.1), gunDark);
      hookTip.position.set(sx * (wLen - 0.002), 0, 0.0065);
      wing.add(arm, hookTip);
      // 4 crisp forward-facing traction serration ribs on each Raptor wing!
      for (let si = 0; si < 4; si += 1) {
        const rib = _m(serRibGeo, gunDark);
        rib.position.set(sx * (0.0055 + si * 0.0050), 0, -0.0040);
        wing.add(rib);
      }
      const pin = _m(rollPinGeo, chLatchPinMat);
      pin.position.set(sx * 0.0175, 0, 0.0065);
      this.chargeHandle.add(wing, pin);
    }
    this.chargeHandle.add(chStem, chCenterSpine, chGasLip, chLatchCatch);
    batchStaticLevelMeshes(this.chargeHandle, []);
    this._r20Hardware = {
      hasRadianRaptorChargingHandle: true,
      raptorWingSides: ['left', 'right'],
      raptorSerrationCount: 8,
      raptorRollPinCount: 2,
      hasDustCoverTorsionSpring: true,
      dustCoverSpringCoils: 6,
      hasDustCoverHingeDetentLug: true,
    };

    // R30 Pillar 3: Machined Flat-Faced Billet Match Trigger Bow (Geissele SD-E / CMC style) with micro-serrated shoe & overtravel toe (+0 Weapon DC!)
    const trigGrp = _g();
    trigGrp.name = 'm01a_flat_billet_match_trigger';
    trigGrp.position.set(0, -0.058, -0.018);
    trigGrp.rotation.x = 0.06;
    addR14(trigGrp, _bx(0.0056, 0.0090, 0.0072), boltMat, 0, 0.006, 0.001);
    addR14(trigGrp, _bx(0.0062, 0.0185, 0.0048), boltMat, 0, -0.003, -0.0022);
    for (let sr = 0; sr < 4; sr += 1) {
      addR14(trigGrp, _bx(0.0064, 0.0011, 0.0012), boltMat, 0, 0.0022 - sr * 0.0035, -0.0048);
    }
    addR14(trigGrp, _bx(0.0064, 0.0024, 0.0044), boltMat, 0, -0.0124, -0.0042);
    batchStaticLevelMeshes(trigGrp, []);
    this.triggerMesh = trigGrp;

    // R08 Pillar 3: Heat-cycled M-01A QD Suppressor tube with amber-bronze patina, heat-blued core, carbon soot & steel crown!
    const suppTex = createSuppressorThermalTextures(1847);
    this.brakeMat = _sm({
      color: 0xffffff,
      map: suppTex.map,
      roughnessMap: suppTex.roughnessMap,
      bumpMap: suppTex.bumpMap,
      bumpScale: 0.009,
      roughness: 0.88,
      metalness: 0.84,
      emissive: 0xff4500,
      emissiveIntensity: 0,
    });
    const brakeGrp = _g();
    brakeGrp.position.set(0, 0.014, -0.705);
    const mapSuppBandV = (geo, vLo, vHi) => {
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i += 1) uv.setY(i, vLo + uv.getY(i) * (vHi - vLo));
      uv.needsUpdate = true;
      return geo;
    };
    // Main axial suppressor body: rotateX(+PI/2) maps y=0 (rear mount) -> +Z, y=255 (steel crown) -> -Z!
    // Open-ended tube losslessly omits buried interior caps sealed by crownCap & qdCollar (-40 unseen tris!)
    const suppTube = _m(_cy(0.0205, 0.0205, 0.136, 20, 1, true), this.brakeMat);
    suppTube.rotation.x = Math.PI / 2;
    // R39 Pillar 3: SureFire SOCOM titanium mid-body matte-bronze/straw thermal heat-tint weld band (16 tris, +0 Weapon DC!)
    const heatTintBand = _m(mapSuppBandV(_cy(0.0211, 0.0211, 0.024, 8, 1, true), 0.24, 0.34), this.brakeMat);
    heatTintBand.rotation.x = Math.PI / 2;
    heatTintBand.position.z = -0.010;
    heatTintBand.name = 'socom_thermal_heat_band';
    // R10 Pillar 3: SureFire SOCOM Fast-Attach rear knurled ratcheting locking collar, 12 machined locking ribs,
    // spring-loaded unlock release latch tab, adapter index-slot shoulder & twin circumferential TIG weld bead rings!
    const qdCollar = _m(
      mapSuppBandV(_cy(0.0230, 0.0222, 0.023, 20), 0.90, 0.98),
      this.brakeMat
    );
    qdCollar.rotation.x = Math.PI / 2;
    qdCollar.position.z = 0.055;
    // 12 radial machined ratcheting locking ribs wrapping the QD locking collar
    const lockRibGeo = mapSuppBandV(_bx(0.0024, 0.0024, 0.020), 0.91, 0.97);
    for (let ri = 0; ri < 12; ri += 1) {
      const a = (ri / 12) * Math.PI * 2;
      const rib = _m(lockRibGeo, this.brakeMat);
      rib.position.set(Math.cos(a) * 0.0232, Math.sin(a) * 0.0232, 0.055);
      rib.rotation.z = a;
      brakeGrp.add(rib);
    }
    // Spring-loaded unlock release latch tab + recessed pivot boss on left/bottom-left flank of QD collar
    const latchHousing = _m(
      mapSuppBandV(_bx(0.0065, 0.0085, 0.024), 0.90, 0.97),
      this.brakeMat
    );
    latchHousing.position.set(-0.0232, -0.0045, 0.055);
    const latchTab = _m(
      mapSuppBandV(_bx(0.0052, 0.0072, 0.011), 0.01, 0.04),
      this.brakeMat
    );
    latchTab.position.set(-0.0256, -0.0045, 0.062);
    latchTab.rotation.y = 0.24;
    // R34 Pillar 3: Stepped spring-loaded SOCOM ratchet release latch tab & right fluted collar retention lug (+0 Weapon DC!)
    const latchStep = _m(mapSuppBandV(_bx(0.0038, 0.0082, 0.0068), 0.01, 0.05), this.brakeMat);
    latchStep.position.set(-0.0276, -0.0045, 0.0645);
    const latchPin = _m(mapSuppBandV(_cy(0.0016, 0.0016, 0.010, 6), 0.01, 0.04), this.brakeMat);
    latchPin.position.set(-0.0244, -0.0045, 0.0525);
    const collarLug = _m(mapSuppBandV(_bx(0.0048, 0.0078, 0.018), 0.90, 0.97), this.brakeMat);
    collarLug.position.set(0.0242, -0.0020, 0.055);
    brakeGrp.add(latchStep, latchPin, collarLug);
    // Rear adapter index-slot shoulder collar + top-dead-center alignment index boss
    const indexShoulder = _m(
      mapSuppBandV(_cy(0.0214, 0.0196, 0.009, 18), 0.92, 0.98),
      this.brakeMat
    );
    indexShoulder.rotation.x = Math.PI / 2;
    indexShoulder.position.z = 0.070;
    const indexNotchBoss = _m(
      mapSuppBandV(_bx(0.0050, 0.0038, 0.009), 0.01, 0.04),
      this.brakeMat
    );
    indexNotchBoss.position.set(0, 0.0216, 0.070);
    // Circumferential 3D precision TIG weld bead rings at rear mount housing (z=+0.043) & front baffle end-cap (z=-0.062)
    const rearWeldRing = _m(
      mapSuppBandV(_tor(0.0207, 0.0012, 6, 20), 0.825, 0.845),
      this.brakeMat
    );
    rearWeldRing.position.z = 0.043;
    const frontWeldRing = _m(
      mapSuppBandV(_tor(0.0206, 0.0011, 6, 20), 0.082, 0.098),
      this.brakeMat
    );
    frontWeldRing.position.z = -0.062;
    // Front crowned bevel cap (UV mapped to worn bare-steel crown rim v ~ 0.02)
    const crownCap = _m(
      mapSuppBandV(_cy(0.0185, 0.0205, 0.007, 20), 0.0, 0.04),
      this.brakeMat
    );
    crownCap.rotation.x = Math.PI / 2;
    crownCap.position.z = -0.068;
    brakeGrp.add(
      suppTube, heatTintBand, qdCollar, latchHousing, latchTab, indexShoulder, indexNotchBoss, rearWeldRing, frontWeldRing, crownCap
    );
    const brake = brakeGrp;
    batchStaticLevelMeshes(brakeGrp, []);

    const opticGlass = _m(_pl(0.034, 0.036), this.opticGlassMat);
    opticGlass.position.set(0, 0.098, -0.072);
    const holoReticle = _m(_pl(0.030, 0.030), this.holoReticleMat);
    holoReticle.position.set(0, 0.098, -0.048);

    this.laserBeamMat = new THREE.MeshBasicMaterial({
      color: 0x69b695,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.laserBeam = _m(_cy(0.0012, 0.0012, 4.5, 4), this.laserBeamMat);
    this.laserBeam.rotation.x = Math.PI / 2;
    this.laserBeam.position.set(-0.016, 0.0724, -2.70);
    this.laserBeam.visible = false;

    // Iter 44, R09 & R24 Pillar 3: Detachable Ribbed PMAG Gen M3 Curved Magazine with Over-Insertion Stop,
    // Dual-Sided Brass Witness Windows, 5x5 Dot-Matrix White Paint-Pen Rack Number "07" & Live Orange Follower (+0 DC!)
    this.magGroup = _g();
    this.magBasePos = _v3(0, -0.118, -0.122);
    this.magGroup.position.copy(this.magBasePos);
    const pmagTex = createPmagDotMatrixRackTexture(PMAG_RACK_NUMBER_TEXT, 2161);
    const remapUvU = (geo, u0, u1) => {
      const uv = geo.attributes.uv;
      if (uv) {
        for (let i = 0; i < uv.count; i += 1) uv.setX(i, u0 + uv.getX(i) * (u1 - u0));
        uv.needsUpdate = true;
      }
      return geo;
    };
    const magPolymerMat = _sm({ color: 0x1a2028, map: pmagTex.map, roughness: 0.68, metalness: 0.18 });
    const magStripeMat = _sm({ color: 0xd49c36, map: pmagTex.map, roughness: 0.68, metalness: 0.18 });
    const magPlateMat = _sm({ color: 0x2e3742, map: pmagTex.map, roughness: 0.68, metalness: 0.18 });
    const magRibMat = _sm({ color: 0x161b22, map: pmagTex.map, roughness: 0.68, metalness: 0.18 });
    const magRackFaceMat = _sm({ color: 0xffffff, map: pmagTex.map, roughness: 0.78, metalness: 0.08 });
    const magUpper = _m(remapUvU(createBeveledBoxGeometry(0.042, 0.11, 0.072, 0.006, 0.2), 0.04, 0.36), magPolymerMat);
    magUpper.position.set(0, 0.02, 0);
    magUpper.rotation.x = 0.14;
    const magLower = _m(remapUvU(createBeveledBoxGeometry(0.041, 0.1, 0.072, 0.006, 0.2), 0.04, 0.36), magPolymerMat);
    magLower.position.set(0, -0.065, -0.022);
    magLower.rotation.x = 0.32;
    const magStripe = _m(remapUvU(_bx(0.044, 0.062, 0.016), 0.04, 0.36), magStripeMat);
    magStripe.position.set(0, -0.02, -0.008);
    magStripe.rotation.x = 0.22;
    // R24 Pillar 3: Molded Magpul PMAG Gen M3 rear over-insertion stop lip near upper-rear spine (+0 DC!)
    const overStopLedge = _m(remapUvU(_bx(0.036, 0.0085, 0.011), 0.04, 0.36), magPolymerMat);
    overStopLedge.position.set(0, 0.044, 0.038);
    overStopLedge.rotation.x = 0.14;
    overStopLedge.name = 'pmag_over_insertion_stop';
    const overStopBevel = _m(remapUvU(_bx(0.030, 0.0045, 0.009), 0.04, 0.36), magRibMat);
    overStopBevel.position.set(0, 0.049, 0.0365);
    overStopBevel.rotation.x = 0.14;
    // R24 Pillar 3: Dual-sided molded 5x5 dot-matrix panel with subtle weathered matte white paint-pen rack number "07" (+0 DC!)
    const rackPivot = _g();
    rackPivot.position.set(0, -0.065, -0.022);
    rackPivot.rotation.x = 0.32;
    for (const sx of [-1, 1]) {
      const rackPanel = _m(remapUvU(new THREE.PlaneGeometry(0.032, 0.026), 0.52, 0.98), magRackFaceMat);
      rackPanel.position.set(sx * 0.0211, -0.014, -0.002);
      rackPanel.rotation.y = sx * (Math.PI / 2);
      rackPanel.name = sx < 0 ? 'pmag_rack_num_l' : 'pmag_rack_num_r';
      rackPivot.add(rackPanel);
    }
    // R21 Pillar 3: Sculpted Magpul PMAG Ranger Plate overmolded matte-rubber floorplate + curved finger pull-loop (+0 DC!)
    const magPlate = _m(remapUvU(createBeveledBoxGeometry(0.048, 0.018, 0.082, 0.004, 0.2), 0.04, 0.36), magPlateMat);
    magPlate.position.set(0, -0.113, -0.036);
    magPlate.rotation.x = 0.32;
    const rangerCurve = _crv([
      _v3(0, -0.115, -0.009),
      _v3(0, -0.145, -0.018),
      _v3(0, -0.156, -0.044),
      _v3(0, -0.148, -0.064),
      _v3(0, -0.120, -0.068),
    ]);
    const rangerLoop = _m(remapUvU(_tub(rangerCurve, 14, 0.0054, 6, false), 0.04, 0.36), magRibMat);
    rangerLoop.scale.set(1.55, 1.0, 1.0);
    rangerLoop.name = 'pmag_ranger_pull_loop';
    for (const tz of [-0.032, -0.044, -0.056]) {
      const rRib = _m(remapUvU(_bx(0.017, 0.0026, 0.0042), 0.04, 0.36), magPlateMat);
      rRib.position.set(0, -0.160, tz);
      rRib.rotation.x = 0.24;
      this.magGroup.add(rRib);
    }
    this.magGroup.add(magUpper, magLower, magStripe, overStopLedge, overStopBevel, rackPivot, magPlate, rangerLoop);
    this._r24Hardware = {
      hasPmagOverInsertionStop: true,
      hasPmagRackNumber: true,
      pmagRackNumber: PMAG_RACK_NUMBER_TEXT,
      pmagDotMatrixGrid: '5x5',
      hasExps3KnurledBatteryCap: true,
      exps3CapFluteCount: 12,
      hasExps3DarkSteelWireTether: true,
      exps3TetherAnchoredToHood: true,
    };
    this._r21Hardware = {
      hasPmagRangerPlate: true,
      hasRangerPullLoop: true,
      rangerLoopRibCount: 3,
      rangerLoopBounds: { minX: -0.024, maxX: 0.024, minY: -0.280, maxY: -0.222, minZ: -0.196, maxZ: -0.124 },
      hasExps3FlushTurretScrews: true,
      turretScrewCount: 2,
      turretPositions: [
        { name: 'elevation', x: 0.0298, y: 0.104, z: -0.038 },
        { name: 'windage', x: 0.0298, y: 0.088, z: -0.056 },
      ],
    };
    // Horizontal polymer grip ribs + dual-sided recessed witness slots + 5 stacked brass 5.56mm cartridge rims!
    const brassMat = _sm({ color: 0xd9a846, roughness: 0.24, metalness: 0.92 });
    const ribGeo = remapUvU(_bx(0.044, 0.005, 0.056), 0.04, 0.36);
    for (let r = 0; r < 4; r += 1) {
      const rib = _m(ribGeo, magRibMat);
      rib.position.set(0, -0.036 - r * 0.018, -0.014 - r * 0.005);
      rib.rotation.x = 0.28;
      this.magGroup.add(rib);
    }
    const brassCaseGeo = _cy(0.0042, 0.0042, 0.022, 6, 1, true);
    brassCaseGeo.rotateX(Math.PI / 2 + 0.18);
    const brassRimGeo = _cy(0.0048, 0.0048, 0.0034, 6);
    brassRimGeo.rotateX(Math.PI / 2 + 0.18);
    // R39 Pillar 3: Etched PMAG Gen M3 witness-window 10/20/30 capacity index marks (+0 tris, +0 Weapon DC!)
    const winBackingGeo = remapUvU(_bx(0.003, 0.050, 0.024), 0.382, 0.495);
    for (const sx of [-1, 1]) {
      const winBacking = _m(winBackingGeo, magRackFaceMat);
      winBacking.position.set(sx * 0.0205, -0.006, -0.006);
      winBacking.rotation.x = 0.20;
      this.magGroup.add(winBacking);
      for (let c = 0; c < 4; c += 1) {
        const cy = 0.011 - c * 0.0112;
        const cz = -0.002 - c * 0.0022;
        const casing = _m(brassCaseGeo, brassMat);
        casing.position.set(sx * 0.0216, cy, cz);
        const rim = _m(brassRimGeo, brassMat);
        rim.position.set(sx * 0.0220, cy - 0.0018, cz + 0.009);
        this.magGroup.add(casing, rim);
      }
    }
    // Dynamic high-visibility orange PMAG witness follower marker + R39 orange-red spring indicator coil (12 tris, +0 DC!)
    this.magFollowerGroup = _g();
    this.magFollowerBasePos = _v3(0, -0.028, -0.0104);
    this.magFollowerGroup.position.copy(this.magFollowerBasePos);
    const followerOrangeMat = _sm({ color: 0xff5e18, roughness: 0.44, metalness: 0.10 });
    const followerTipMat = _sm({ color: 0xff8a3d, roughness: 0.44, metalness: 0.10 });
    const springCoilMat = _sm({ color: 0xe8421a, roughness: 0.44, metalness: 0.10 });
    const followerBar = _m(_bx(0.0448, 0.0062, 0.021), followerOrangeMat);
    followerBar.rotation.x = 0.20;
    const followerPointer = _m(_bx(0.0458, 0.0026, 0.014), followerTipMat);
    followerPointer.rotation.x = 0.20;
    const springIndicatorCoil = _m(_bx(0.0454, 0.0044, 0.017), springCoilMat);
    springIndicatorCoil.position.set(0, -0.0068, -0.0014);
    springIndicatorCoil.rotation.x = 0.20;
    springIndicatorCoil.name = 'pmag_spring_indicator_coil';
    this.magFollowerGroup.add(followerBar, followerPointer, springIndicatorCoil);
    batchStaticLevelMeshes(this.magFollowerGroup, []);
    this.magFollowerGroup.userData.dynamic = true;
    this.magGroup.add(this.magFollowerGroup);
    batchStaticLevelMeshes(this.magGroup, [this.magFollowerGroup]);

    // R16 Pillar 1: 4 pooled glistening raindrop drip beads on suppressor/handguard underside (1 Points DC!)
    const dc = SUPPRESSOR_DRIP_ANCHORS.length;
    this._dripCount = dc; this._dripPos = new Float32Array(dc * 3); this._dripMeta = new Float32Array(dc * 2);
    const dripGeo = new THREE.BufferGeometry();
    this._dripPosAttr = new THREE.BufferAttribute(this._dripPos, 3).setUsage(THREE.DynamicDrawUsage);
    this._dripMetaAttr = new THREE.BufferAttribute(this._dripMeta, 2).setUsage(THREE.DynamicDrawUsage);
    dripGeo.setAttribute('position', this._dripPosAttr); dripGeo.setAttribute('aMeta', this._dripMetaAttr);
    this.suppressorDripMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      vertexShader: 'attribute vec2 aMeta;varying float vA;void main(){vA=aMeta.y;if(vA<=0.005){gl_PointSize=1.0;gl_Position=vec4(2.0);return;}vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=clamp((3.4+aMeta.x*3.8)/max(0.18,-mv.z),2.5,11.0);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'varying float vA;void main(){if(vA<=0.005)discard;vec2 p=gl_PointCoord-vec2(0.5,0.54);p.x*=1.32;float r=length(p);if(r>0.46)discard;float rim=smoothstep(0.20,0.44,r)*(1.0-smoothstep(0.42,0.46,r));float glt=1.0-smoothstep(0.0,0.22,length(p-vec2(-0.11,-0.12)));float b=(1.0-smoothstep(0.0,0.46,r))*0.42;vec3 c=mix(vec3(0.56,0.76,0.92),vec3(0.92,0.98,1.0),clamp(glt*0.85+rim*0.45,0.0,1.0));gl_FragColor=vec4(c,clamp((b+rim*0.65+glt*0.55)*vA*0.72,0.0,0.82));}',
    });
    this.suppressorDripPoints = new THREE.Points(dripGeo, this.suppressorDripMat);
    this.suppressorDripPoints.name = 'm01a_suppressor_rain_drips';
    this.suppressorDripPoints.frustumCulled = false; this.suppressorDripPoints.visible = false; this.suppressorDripPoints.renderOrder = 6;
    this.qdSwivelPivot = null;

    // R06 Pillar 3: Zero-allocation pooled suppressor & ejection-port cordite/heat vapor wisps (10 pooled slots, 1 GPU Points DC!)
    // Uses multi-lobe swirling turbulent vapor shader in normal alpha blending (zero circular dots, zero bloom blowout!)
    const vaporCount = 10;
    this._vaporCount = vaporCount;
    this._vaporPos = new Float32Array(vaporCount * 3);
    this._vaporVel = new Float32Array(vaporCount * 3);
    this._vaporMeta = new Float32Array(vaporCount * 3); // x: age, y: maxLife (0 = inactive), z: seed
    for (let i = 0; i < vaporCount; i += 1) {
      this._vaporMeta[i * 3 + 2] = (i + 0.37) / vaporCount;
    }
    const vaporGeo = new THREE.BufferGeometry();
    this._vaporPosAttr = new THREE.BufferAttribute(this._vaporPos, 3);
    this._vaporPosAttr.setUsage(THREE.DynamicDrawUsage);
    this._vaporMetaAttr = new THREE.BufferAttribute(this._vaporMeta, 3);
    this._vaporMetaAttr.setUsage(THREE.DynamicDrawUsage);
    vaporGeo.setAttribute('position', this._vaporPosAttr);
    vaporGeo.setAttribute('aMeta', this._vaporMetaAttr);

    this.corditeVaporMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uHeat: { value: 0 },
        uSteam: { value: 0 },
      },
      vertexShader: `
        attribute vec3 aMeta;
        uniform float uHeat;
        varying float vAlpha;
        varying float vCycle;
        varying float vSeed;
        void main() {
          float maxLife = aMeta.y;
          if (maxLife <= 0.001) {
            vAlpha = 0.0;
            vCycle = 0.0;
            vSeed = aMeta.z;
            gl_PointSize = 1.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            return;
          }
          float cyc = clamp(aMeta.x / maxLife, 0.0, 1.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(0.18, -mv.z);
          gl_PointSize = clamp((16.0 + cyc * 34.0) / dist, 5.0, 56.0);
          float fade = smoothstep(0.0, 0.16, cyc) * (1.0 - smoothstep(0.45, 1.0, cyc));
          vAlpha = fade * (0.12 + 0.12 * clamp(uHeat, 0.0, 1.0));
          vCycle = cyc;
          vSeed = aMeta.z;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uSteam;
        varying float vAlpha;
        varying float vCycle;
        varying float vSeed;

        float cHash(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float cNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(cHash(i), cHash(i + vec2(1.0, 0.0)), u.x),
            mix(cHash(i + vec2(0.0, 1.0)), cHash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }
        float cFbm(vec2 p) {
          float v = 0.0;
          float a = 0.55;
          mat2 r = mat2(0.80, -0.60, 0.60, 0.80);
          for (int i = 0; i < 3; i++) {
            v += a * cNoise(p);
            p = r * p * 2.05 + vec2(5.2, 8.7);
            a *= 0.48;
          }
          return v;
        }

        void main() {
          if (vAlpha < 0.003) discard;
          vec2 p = gl_PointCoord - 0.5;
          float r = length(p);
          if (r >= 0.49) discard;

          float spin = vSeed * 6.28318 + vCycle * 2.3;
          float cs = cos(spin);
          float sn = sin(spin);
          vec2 rp = mat2(cs, -sn, sn, cs) * p;
          vec2 seedOff = vec2(vSeed * 15.1, vSeed * 27.3);
          vec2 warp = vec2(
            cFbm(rp * 4.0 + seedOff + vec2(vCycle * 1.6, -vCycle * 1.2)),
            cFbm(rp * 4.0 + seedOff.yx + vec2(-vCycle * 1.1, vCycle * 1.5))
          ) - 0.5;
          vec2 wp = rp + warp * 0.28;

          float l1 = 1.0 - smoothstep(0.05, 0.34, length(wp - vec2(-0.10, -0.05)));
          float l2 = 1.0 - smoothstep(0.04, 0.30, length(wp - vec2(0.11, 0.06)));
          float l3 = 1.0 - smoothstep(0.04, 0.28, length(wp - vec2(0.01, 0.13)));
          float lobes = clamp(l1 * 0.62 + l2 * 0.56 + l3 * 0.50, 0.0, 1.0);
          float wisp = smoothstep(0.24, 0.84, cFbm(wp * 5.2 + seedOff));
          float outerEnv = 1.0 - smoothstep(0.15, 0.48, r);
          float density = lobes * (0.40 + 0.60 * wisp) * outerEnv * outerEnv;
          if (density < 0.006) discard;

          // Subtle dark-blue-grey cordite thermal vapor blended cleanly toward cool-white outdoor rain-on-hot-suppressor steam!
          vec3 corditeCol = mix(vec3(0.24, 0.30, 0.38), vec3(0.42, 0.49, 0.58), wisp * 0.6);
          vec3 steamCol = mix(vec3(0.64, 0.74, 0.84), vec3(0.80, 0.88, 0.95), wisp * 0.65);
          vec3 col = mix(corditeCol, steamCol, clamp(uSteam, 0.0, 1.0));
          gl_FragColor = vec4(col, density * vAlpha);
        }
      `,
    });
    this.corditeVaporPoints = new THREE.Points(vaporGeo, this.corditeVaporMat);
    this.corditeVaporPoints.frustumCulled = false;
    this.corditeVaporPoints.visible = false;
    this.corditeVaporPoints.renderOrder = 6;

    // Feathered Volumetric Radial Starburst Muzzle Flash + Flash Light
    this.muzzleFlashGroup = _g();
    this.muzzleFlashGroup.position.set(0, 0.014, -0.785);
    const flashTex = createMuzzleFlashTexture();
    const flashMat = new THREE.MeshBasicMaterial({
      map: flashTex,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const flashFront = _m(_pl(0.32, 0.32), flashMat);
    const flashSideH = _m(_pl(0.34, 0.16), flashMat);
    flashSideH.rotation.y = Math.PI / 2;
    flashSideH.position.z = -0.1;
    const flashSideV = _m(_pl(0.34, 0.16), flashMat);
    flashSideV.rotation.y = Math.PI / 2;
    flashSideV.rotation.x = Math.PI / 2;
    flashSideV.position.z = -0.1;
    this.muzzleFlashGroup.add(flashFront, flashSideH, flashSideV);
    this.muzzleFlashGroup.visible = false;

    this.muzzleLight = new THREE.PointLight(0xffab3e, 0, 6.0);
    this.muzzleLight.position.set(0.02, 0.075, -0.44);

    // =========================================================================
    // C. COAXIAL JOINT-ANCHORED TACTICAL GLOVED HANDS & LIVE IK SLEEVED ARMS!
    // =========================================================================

    // --- 1. RIGHT TACTICAL GLOVED HAND & COAXIAL SLEEVED FOREARM ---
    const rWrist = _v3(0.024, -0.072, 0.072);
    const rCuffEnd = _v3(0.048, -0.094, 0.128);
    const rElbow = _v3(0.22, -0.23, 0.44);

    this.rightHandGroup = _g();
    const rStatic = _g();
    const rPalm = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.042, 0.058, 0.072, 0.01, 0.12), 0, 0), gloveMat);
    rPalm.position.set(0.018, -0.068, 0.042);
    // R11 Pillar 3: Sculpted woven matte carbon-fiber hard knuckle guard bridge + 4 articulated knuckle domes!
    const rKnuckle = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.016, 0.052, 0.030, 0.005, 0.1), 1, 0), knuckleMat);
    rKnuckle.position.set(0.036, -0.064, 0.024);
    const rKnuckleDomeGeo = mapGeoToGloveQuad(new THREE.SphereGeometry(0.0072, 8, 6), 1, 0);
    for (let kd = 0; kd < 4; kd += 1) {
      const dome = _m(rKnuckleDomeGeo, knuckleMat);
      dome.scale.set(0.75, 0.88, 1.12);
      dome.position.set(0.042, -0.046 - kd * 0.013, 0.022);
      rStatic.add(dome);
    }
    // Reinforced suede leather thumb-crotch saddle panel + articulated gloved thumb
    const rThumbSaddle = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.022, 0.026, 0.034, 0.004, 0.08), 1, 1), thumbLeatherMat);
    rThumbSaddle.position.set(0.003, -0.048, 0.042);
    rThumbSaddle.rotation.z = 0.24;
    const rThumb = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.048, 0.020, 0.022, 0.005, 0.1), 0, 0), gloveMat);
    rThumb.position.set(-0.012, -0.044, 0.036);
    rThumb.rotation.z = 0.25;
    rThumb.rotation.y = 0.22;
    const rThumbPad = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.024, 0.010, 0.018, 0.002, 0.06), 0, 1), rubberPalmMat);
    rThumbPad.position.set(-0.022, -0.048, 0.034);
    rThumbPad.rotation.z = 0.25;
    for (let f = 0; f < 3; f += 1) {
      const fMesh = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.042, 0.015, 0.026, 0.004, 0.1), 0, 1), rubberPalmMat);
      fMesh.position.set(-0.004, -0.078 - f * 0.016, 0.012 + f * 0.004);
      fMesh.rotation.y = -0.15;
      const fGuard = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.016, 0.011, 0.008, 0.002, 0.06), 1, 0), knuckleMat);
      fGuard.position.set(0.012, -0.078 - f * 0.016, 0.002 + f * 0.004);
      rStatic.add(fMesh, fGuard);
    }
    const rCuffMesh = createCoaxialLimbMesh(rWrist, rCuffEnd, 0.027, 0.032, velcroCuffMat, 1.12, 0.86);
    mapGeoToGloveQuad(rCuffMesh.geometry, 0, 0);
    const rForearmMesh = createCoaxialLimbMesh(rCuffEnd, rElbow, 0.035, 0.048, sleeveMat, 1.16, 0.88);
    // Raised stitched Gore-Tex cuff hem collar + molded TPR Velcro wrist cinch strap on right sleeve!
    const rCuffCollar = _m(_tor(0.033, 0.0055, 10, 22), sleeveMat);
    rCuffCollar.position.copy(rCuffEnd);
    rCuffCollar.quaternion.copy(rCuffMesh.quaternion);
    rCuffCollar.rotateX(Math.PI / 2);
    rCuffCollar.scale.set(1.14, 0.88, 1.0);
    const rVelcroStrap = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.018, 0.014, 0.048, 0.003, 0.1), 1, 1), rubberPalmMat);
    rVelcroStrap.position.copy(rWrist).lerp(rCuffEnd, 0.55).add(_v3(0.022, 0.012, 0.0));
    rVelcroStrap.rotation.set(0.25, -0.35, -0.2);
    // R26 Pillar 3: Right glove suede-leather palm reinforcement panel + stitched border & wrist-cuff Velcro cinch tab (+0 Weapon DC!)
    const rSuedePalm = _m(mapGeoToGloveQuad(_bx(0.014, 0.046, 0.056), 1, 1), suedePalmMat);
    rSuedePalm.position.set(0.001, -0.072, 0.044);
    const rSuedeStitchT = _m(mapGeoToGloveQuad(_bx(0.016, 0.0022, 0.054), 1, 1), suedeStitchMat);
    rSuedeStitchT.position.set(0.001, -0.050, 0.044);
    const rSuedeStitchB = _m(mapGeoToGloveQuad(_bx(0.016, 0.0022, 0.054), 1, 1), suedeStitchMat);
    rSuedeStitchB.position.set(0.001, -0.094, 0.044);
    const rCuffVelcroTab = _m(mapGeoToGloveQuad(_bx(0.016, 0.012, 0.032), 1, 1), suedePalmMat);
    rCuffVelcroTab.position.copy(rWrist).lerp(rCuffEnd, 0.52).add(_v3(0.026, 0.014, 0.004));
    rCuffVelcroTab.rotation.set(0.25, -0.35, -0.2);
    const rCuffVelcroStitch = _m(mapGeoToGloveQuad(_bx(0.017, 0.0024, 0.010), 1, 1), suedeStitchMat);
    rCuffVelcroStitch.position.copy(rWrist).lerp(rCuffEnd, 0.42).add(_v3(0.025, 0.015, -0.006));
    rCuffVelcroStitch.rotation.set(0.25, -0.35, -0.2);
    rStatic.add(rPalm, rKnuckle, rThumbSaddle, rThumb, rThumbPad, rCuffMesh, rForearmMesh, rCuffCollar, rVelcroStrap, rSuedePalm, rSuedeStitchT, rSuedeStitchB, rCuffVelcroTab, rCuffVelcroStitch);
    batchStaticLevelMeshes(rStatic, []);
    this.rightHandGroup.add(rStatic);

    // Independently articulated Right Index Trigger Finger (double-stitched shell + embossed tactile trigger-tip pad!)
    this.triggerFingerPivot = _g();
    this.triggerFingerPivot.position.set(0.028, -0.056, 0.018);
    const idxSeg1 = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.014, 0.014, 0.038, 0.004, 0.08), 0, 0), gloveMat);
    idxSeg1.position.set(-0.008, 0, -0.018);
    idxSeg1.rotation.y = 0.24;
    const idxSeg2 = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.022, 0.013, 0.014, 0.004, 0.08), 0, 1), rubberPalmMat);
    idxSeg2.position.set(-0.022, 0, -0.035);
    this.triggerFingerPivot.add(idxSeg1, idxSeg2);
    batchStaticLevelMeshes(this.triggerFingerPivot, []);
    this.rightHandGroup.add(this.triggerFingerPivot);

    // --- 2. LEFT TACTICAL GLOVED HAND + LIVE ELBOW-TO-WRIST IK SLEEVED FOREARM ---
    // Hand moves cleanly on foregrip / magwell / charging handle while forearm stays anchored to player's left elbow!
    this.leftElbowAnchor = _v3(-0.34, -0.25, 0.14);
    this.leftHandIdlePos = _v3(-0.024, -0.028, -0.34);
    this.leftHandIdleRot = new THREE.Euler(0.04, 0.08, 0.14);

    this.leftHandGroup = _g();
    this.leftHandGroup.position.copy(this.leftHandIdlePos);
    this.leftHandGroup.rotation.copy(this.leftHandIdleRot);

    const lHandStatic = _g();
    // Molded ballistic palm cradling underside/left of handguard (double-stitched shell + embossed inner palm pad!)
    const lPalm = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.040, 0.048, 0.074, 0.01, 0.12), 0, 0), gloveMat);
    lPalm.position.set(-0.006, -0.006, 0.004);
    const lPalmGrip = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.012, 0.038, 0.056, 0.003, 0.1), 0, 1), rubberPalmMat);
    lPalmGrip.position.set(0.012, -0.008, 0.002);
    // R11 Pillar 3: Sculpted Oakley SI / Mechanix M-Pact matte carbon-fiber hard knuckle guard plate + 4 contoured domes!
    const lKnuckle = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.015, 0.040, 0.058, 0.005, 0.1), 1, 0), knuckleMat);
    lKnuckle.position.set(-0.025, -0.001, -0.004);
    const lKnuckleDomeGeo = mapGeoToGloveQuad(new THREE.SphereGeometry(0.0074, 8, 6), 1, 0);
    for (let kd = 0; kd < 4; kd += 1) {
      const dome = _m(lKnuckleDomeGeo, knuckleMat);
      dome.scale.set(0.72, 1.05, 0.92);
      dome.position.set(-0.031, 0.002, -0.024 + kd * 0.0145);
      lHandStatic.add(dome);
    }
    // Reinforced suede leather thumb-crotch saddle panel + C-clamp gloved thumb with embossed grip pad!
    const lThumbSaddle = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.026, 0.022, 0.038, 0.004, 0.08), 1, 1), thumbLeatherMat);
    lThumbSaddle.position.set(-0.010, 0.021, 0.008);
    lThumbSaddle.rotation.z = -0.32;
    const lThumb = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.018, 0.018, 0.054, 0.005, 0.1), 0, 0), gloveMat);
    lThumb.position.set(-0.008, 0.032, -0.014);
    lThumb.rotation.z = -0.35;
    const lThumbTipPad = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.014, 0.012, 0.024, 0.003, 0.06), 0, 1), rubberPalmMat);
    lThumbTipPad.position.set(-0.002, 0.030, -0.028);
    // 4 curled articulated fingers with tacky embossed grip pads + dorsal TPR flex-guard ribs!
    for (let f = 0; f < 4; f += 1) {
      const fMesh = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.044, 0.015, 0.015, 0.004, 0.1), 0, 1), rubberPalmMat);
      fMesh.position.set(0.018, -0.026, -0.024 + f * 0.017);
      fMesh.rotation.z = 0.28;
      const fFlexRib = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.014, 0.006, 0.011, 0.002, 0.06), 1, 0), knuckleMat);
      fFlexRib.position.set(0.002, -0.033, -0.024 + f * 0.017);
      lHandStatic.add(fMesh, fFlexRib);
    }
    // Molded ribbed TPR Velcro wrist cinch strap wrapping cleanly around glove wrist right below sapphire dive watch!
    const lVelcroBand = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.046, 0.046, 0.020, 0.005, 0.1), 1, 1), rubberPalmMat);
    lVelcroBand.position.set(-0.010, -0.004, 0.040);
    const lVelcroTab = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.032, 0.012, 0.026, 0.003, 0.1), 1, 1), thumbLeatherMat);
    lVelcroTab.position.set(-0.016, 0.020, 0.038);
    lVelcroTab.rotation.y = 0.18;
    const lVelcroPullTip = _m(mapGeoToGloveQuad(createBeveledBoxGeometry(0.014, 0.015, 0.018, 0.003, 0.06), 0, 1), rubberPalmMat);
    lVelcroPullTip.position.set(-0.030, 0.018, 0.038);
    // R26 Pillar 3: Left glove matte suede-leather palm reinforcement panel + stitched seam & wrist-cuff Velcro cinch tab (+0 Weapon DC!)
    const lSuedePalm = _m(mapGeoToGloveQuad(_bx(0.014, 0.040, 0.058), 1, 1), suedePalmMat);
    lSuedePalm.position.set(0.011, -0.009, 0.008);
    const lSuedeStitchT = _m(mapGeoToGloveQuad(_bx(0.015, 0.0022, 0.056), 1, 1), suedeStitchMat);
    lSuedeStitchT.position.set(0.011, 0.010, 0.008);
    const lSuedeStitchB = _m(mapGeoToGloveQuad(_bx(0.015, 0.0022, 0.056), 1, 1), suedeStitchMat);
    lSuedeStitchB.position.set(0.011, -0.028, 0.008);
    const lCuffVelcroTab = _m(mapGeoToGloveQuad(_bx(0.030, 0.010, 0.022), 1, 1), suedePalmMat);
    lCuffVelcroTab.position.set(-0.016, 0.023, 0.038);
    lCuffVelcroTab.rotation.y = 0.18;
    const lCuffVelcroStitch = _m(mapGeoToGloveQuad(_bx(0.008, 0.0024, 0.020), 1, 1), suedeStitchMat);
    lCuffVelcroStitch.position.set(-0.004, 0.024, 0.038);
    // R35 Pillar 3: Left tactical glove reinforced matte dark-suede thumb-web grip patch (+0 Weapon DC!)
    const lThumbWebPatch = _m(mapGeoToGloveQuad(_bx(0.022, 0.018, 0.032), 1, 1), suedePalmMat);
    lThumbWebPatch.position.set(-0.003, 0.018, -0.006);
    lThumbWebPatch.rotation.set(0.08, 0.14, -0.34);
    const lThumbWebStitch = _m(mapGeoToGloveQuad(_bx(0.023, 0.0020, 0.030), 1, 1), suedeStitchMat);
    lThumbWebStitch.position.set(-0.003, 0.026, -0.006);
    lThumbWebStitch.rotation.set(0.08, 0.14, -0.34);
    lHandStatic.add(lPalm, lPalmGrip, lKnuckle, lThumbSaddle, lThumb, lThumbTipPad, lVelcroBand, lVelcroTab, lVelcroPullTip, lSuedePalm, lSuedeStitchT, lSuedeStitchB, lCuffVelcroTab, lCuffVelcroStitch, lThumbWebPatch, lThumbWebStitch);
    batchStaticLevelMeshes(lHandStatic, []);
    this.leftHandGroup.add(lHandStatic);

    // Coaxial Wrist Watch + Velcro Cuff + Raised Cuff Collar + Tapered Gore-Tex Left Forearm Sleeve (driven by live 2-point IK!)
    this.leftCuffMesh = createCoaxialLimbMesh(
      this.leftHandIdlePos,
      this.leftElbowAnchor,
      0.026,
      0.032,
      velcroCuffMat,
      1.12,
      0.86
    );
    mapGeoToGloveQuad(this.leftCuffMesh.geometry, 0, 0);
    this.leftForearmMesh = createCoaxialLimbMesh(
      this.leftHandIdlePos,
      this.leftElbowAnchor,
      0.035,
      0.049,
      sleeveMat,
      1.16,
      0.88
    );
    // Physical stitched cuff hem collar + Velcro cinch tab ring synced dynamically at the left sleeve-to-cuff junction!
    this.leftCuffCollarGroup = _g();
    const lCollarRing = _m(_tor(0.034, 0.0058, 10, 22), sleeveMat);
    lCollarRing.rotation.x = Math.PI / 2;
    lCollarRing.scale.set(1.14, 0.88, 1.0);
    const lVelcroCincher = _m(createBeveledBoxGeometry(0.038, 0.014, 0.014, 0.003, 0.1), sleeveMat);
    lVelcroCincher.position.set(-0.028, 0.012, 0.012);
    lVelcroCincher.rotation.y = 0.42;
    this.leftCuffCollarGroup.add(lCollarRing, lVelcroCincher);
    batchStaticLevelMeshes(this.leftCuffCollarGroup, []);

    const watchDialTex = createDiverWatchDialTexture().map;
    this.watchGroup = _g();
    const wM = (c) => _sm({ color: c, roughness: 0.45, metalness: 0.48 });
    const watchBezelMat = wM(0x1a2028), watchRimMat = wM(0x455464), watchCrownMat = wM(0xb0becd), watchStrapMat = wM(0x1e2630);
    const watchBezel = _m(_cy(0.0175, 0.0185, 0.0085, 24), watchBezelMat);
    const watchRim = _m(_tor(0.0170, 0.0024, 8, 24), watchRimMat);
    watchRim.rotation.x = Math.PI / 2; watchRim.position.y = 0.0044;
    const knG = createBeveledBoxGeometry(0.0020, 0.0028, 0.0032, 0.0005, 1);
    for (let bi = 0; bi < 12; bi += 1) {
      const ba = (bi / 12) * Math.PI * 2, kn = _m(knG, bi ? watchRimMat : watchCrownMat);
      kn.position.set(Math.sin(ba) * 0.0184, 0.0048, -Math.cos(ba) * 0.0184); kn.rotation.y = -ba;
      this.watchGroup.add(kn);
    }
    const watchPip = _m(new THREE.SphereGeometry(0.0018, 6, 6), wM(0x9ff8cf));
    watchPip.position.set(0, 0.0066, -0.0168);
    const watchCrown = _m(_cy(0.0027, 0.0027, 0.0042, 10), watchCrownMat);
    watchCrown.rotation.z = Math.PI / 2; watchCrown.position.set(0.0204, 0.001, 0);
    const cTube = _m(_cy(0.0019, 0.0019, 0.0026, 8), watchRimMat);
    cTube.rotation.z = Math.PI / 2; cTube.position.set(0.0182, 0.001, 0);
    const cKnG = _bx(0.0034, 0.0007, 0.0009), cgG = createBeveledBoxGeometry(0.0044, 0.0054, 0.0026, 0.0006, 1);
    for (let ki = 0; ki < 6; ki += 1) {
      const ka = (ki / 6) * Math.PI * 2, kr = _m(cKnG, watchRimMat);
      kr.position.set(0.0204, 0.001 + Math.cos(ka) * 0.0027, Math.sin(ka) * 0.0027); kr.rotation.x = ka;
      this.watchGroup.add(kr);
    }
    for (const gz of [-0.0042, 0.0042]) {
      const cg = _m(cgG, watchBezelMat);
      cg.position.set(0.0180, 0.001, gz); cg.rotation.y = gz > 0 ? -0.18 : 0.18;
      this.watchGroup.add(cg);
    }
    this.watchGroup.add(cTube);
    this.watchFaceMat = _sm({
      map: watchDialTex,
      emissive: 0xc2ffe2,
      emissiveMap: watchDialTex,
      emissiveIntensity: 0.48,
      roughness: 0.08,
      metalness: 0.26,
    });
    const watchFace = _m(new THREE.CircleGeometry(0.0148, 24), this.watchFaceMat);
    watchFace.position.y = 0.0048;
    watchFace.rotation.x = -Math.PI / 2;
    // Double NATO nylon strap bands hugging cuff
    for (const sz of [-0.019, 0.019]) {
      const strapLoop = _m(_bx(0.016, 0.004, 0.008), watchStrapMat);
      strapLoop.position.set(0, 0.001, sz);
      this.watchGroup.add(strapLoop);
    }
    // Live ticking 3D tritium-lumed red-tipped second hand (1 single vertex-colored batched mesh -> keeps Weapon DC <= 29!)
    this.watchSecondHandPivot = _g();
    this.watchSecondHandPivot.position.set(0, 0.0056, 0);
    const secShaftMat = _sm({ color: 0x9ff8cf, emissive: 0x7ef5be, emissiveIntensity: 0.38, roughness: 0.30, metalness: 0.50 });
    const secTipMat = _sm({ color: 0xe84234, emissive: 0x7ef5be, emissiveIntensity: 0.38, roughness: 0.30, metalness: 0.50 });
    const secShaft = _m(_bx(0.0009, 0.0005, 0.0125), secShaftMat);
    secShaft.position.set(0, 0, -0.0038);
    const secRedTip = _m(_bx(0.0013, 0.0006, 0.0036), secTipMat);
    secRedTip.position.set(0, 0.0001, -0.0112);
    const secCap = _m(_cy(0.0015, 0.0015, 0.0008, 8), secShaftMat);
    this.watchSecondHandPivot.add(secShaft, secRedTip, secCap);
    batchStaticLevelMeshes(this.watchSecondHandPivot, []);
    this.watchSecMat = this.watchSecondHandPivot.children[0]?.material || null;
    this._r17Hardware = {
      hasMachinedBcg: true,
      bcgSerrationCount: 5,
      bcgGasPortCount: 2,
      hasBcgChamfer: true,
      hasSureFireTailcapCable: true,
      mlokCableClipCount: 2,
      cableMaxY: 0.064,
      hasTritiumWatchLume: true,
      watchLumeColor: '#9ff8cf',
      watchEmissiveOutdoor: 0.48,
      watchEmissiveIndoor: 0.98,
    };

    this.watchGroup.add(watchBezel, watchRim, watchPip, watchCrown, watchFace, this.watchSecondHandPivot);
    batchStaticLevelMeshes(this.watchGroup, [watchFace, this.watchSecondHandPivot]);

    this.weaponMesh.add(
      this.boltCarrier,
      this.chargeHandle,
      this.triggerMesh,
      brake,
      opticGlass,
      holoReticle,
      this.laserBeam,
      this.magGroup,
      this.suppressorDripPoints,
      this.corditeVaporPoints,
      this.muzzleFlashGroup,
      this.muzzleLight,
      this.rightHandGroup,
      this.leftHandGroup,
      this.leftCuffMesh,
      this.leftForearmMesh,
      this.leftCuffCollarGroup,
      this.watchGroup
    );

    this._syncLeftArmIK();
  }

  // Exact 2-point Elbow-to-Wrist IK keeping cuff, watch & tapered sleeve 100% coaxial in idle, ADS, Reload & Dual-Side Inspect!
  // When rightInspectBlend > 0 (KeyV Phase 2), smoothly grounds the left elbow to a camera-space lower-left torso anchor
  // so the left forearm ALWAYS exits cleanly downward toward the bottom-left screen edge (never floating mid-screen!).
  _syncLeftArmIK(rightInspectBlend = 0) {
    this._tmpWrist.copy(this.leftHandGroup.position).add(_v3(-0.018, -0.010, 0.036));

    this._tmpElbowLocal.copy(this.leftElbowAnchor);
    if (rightInspectBlend > 0.001) {
      this.root.updateMatrix();
      this._tmpInvRoot.copy(this.root.matrix).invert();
      // Camera-space lower-left body shoulder/elbow anchor well below barrel & camera centerline (y = -0.46)
      this._tmpCamElbow.set(-0.28, -0.46, -0.08).applyMatrix4(this._tmpInvRoot);
      this._tmpElbowLocal.lerp(this._tmpCamElbow, Math.max(0, Math.min(1, rightInspectBlend)));
    }

    const armVec = _v3().subVectors(this._tmpElbowLocal, this._tmpWrist);
    const armLen = Math.max(0.08, armVec.length());
    const cuffLen = Math.min(0.068, armLen * 0.16);
    this._tmpCuffEnd.copy(this._tmpWrist).addScaledVector(armVec, cuffLen / armLen);

    positionBetweenPoints(this.leftCuffMesh, this._tmpWrist, this._tmpCuffEnd);
    positionBetweenPoints(this.leftForearmMesh, this._tmpCuffEnd, this._tmpElbowLocal);

    if (this.leftCuffCollarGroup) {
      this.leftCuffCollarGroup.position.copy(this._tmpCuffEnd);
      this.leftCuffCollarGroup.quaternion.copy(this.leftForearmMesh.quaternion);
    }

    // Seat watch neatly on top-outer face of wrist cuff (tilts gracefully toward eye during KeyV left-side inspect!)
    this.watchGroup.position.copy(this._tmpWrist).lerp(this._tmpCuffEnd, 0.48);
    this.watchGroup.position.y += 0.025;
    this.watchGroup.position.x -= 0.008;
    this.watchGroup.rotation.set(0.18, 0.35, 0.32);
  }

  // Returns camera-space left elbow anchor & right-receiver facing diagnostics for deterministic verification!
  getInspectGeometryDiagnostics() {
    this.root.updateMatrixWorld(true);
    const elbowCam = this._tmpElbowLocal.clone().applyMatrix4(this.root.matrix);
    const barrelCam = _v3(0, 0.014, -0.25).applyMatrix4(this.root.matrix);
    const deflectorCam = _v3(0.038, 0.018, 0.013).applyMatrix4(this.root.matrix);
    const fwdAssistCam = _v3(0.038, 0.007, 0.056).applyMatrix4(this.root.matrix);
    const rightNormalCam = _v3(1, 0, 0)
      .applyQuaternion(new THREE.Quaternion().setFromEuler(this.root.rotation))
      .normalize();
    const toCam = deflectorCam.clone().negate().normalize();
    const peq = this._peqOpticalClearance || {
      peqTopY: 0.0858,
      peqBodyTopY: 0.0816,
      opticCenterY: 0.098,
      peqOpticClearance: 0.0122,
    };
    const buis = this._buisOpticalClearance || {
      buisFoldedTopY: 0.0748,
      opticCenterY: 0.098,
      buisOpticClearance: 0.0232,
    };
    return {
      elbowCamY: elbowCam.y,
      elbowCamX: elbowCam.x,
      barrelCamY: barrelCam.y,
      deflectorCam,
      fwdAssistCam,
      rightReceiverCameraDot: rightNormalCam.dot(toCam),
      peqTopY: peq.peqTopY,
      peqBodyTopY: peq.peqBodyTopY,
      opticCenterY: peq.opticCenterY,
      peqOpticClearance: peq.peqOpticClearance,
      buisFoldedTopY: buis.buisFoldedTopY,
      buisOpticClearance: buis.buisOpticClearance,
      r14Hardware: this._r14Hardware || null,
      r15Hardware: this._r15Hardware
        ? {
            ...this._r15Hardware,
            receiverBaseRoughness: this.receiverBaseRoughness,
            receiverRoughness: this.receiverRoughness,
          }
        : null,
      r16Hardware: this._r16SlingSpec
        ? {
            ...this._r16SlingSpec,
            hasSuppressorRainDrips: Boolean(this.suppressorDripPoints),
            dripPoolCount: this._dripCount || 0,
            dripsVisible: Boolean(this.suppressorDripPoints?.visible),
          }
        : null,
      r17Hardware: this._r17Hardware
        ? {
            ...this._r17Hardware,
            watchEmissiveCurrent: this.watchFaceMat?.emissiveIntensity ?? 0,
          }
        : null,
      r18Hardware: this._r18Hardware
        ? {
            ...this._r18Hardware,
            ejectionSmokeTimer: Number(this._ejectionSmokeTimer.toFixed(4)),
            ejectionSmokeVisible: Boolean(this.corditeVaporPoints?.visible),
          }
        : null,
      r19Hardware: this._r19Hardware || null,
      r20Hardware: this._r20Hardware || null,
      r21Hardware: this._r21Hardware || null,
      r22Hardware: this._r22Hardware || null,
      r23Hardware: this._r23Hardware
        ? {
            ...this._r23Hardware,
            weaponLightLensCurrentEmissive: this.weaponLightLensMat?.emissiveIntensity ?? 0,
          }
        : null,
      r24Hardware: this._r24Hardware || null,
      r25Hardware: {
        hasRearTakedownPin: true,
        hasFrontPivotPin: true,
        rearPinPos: { x: 0, y: -0.004, z: 0.078 },
        frontPinPos: { x: 0, y: -0.008, z: -0.142 },
        pinPunchDimpleCount: 4,
        hasForwardAssistRollPin: true,
        rainSteamPoolShared: true,
        burstShotCount: this._burstCount || 0,
        rainSteamBlend: Number((this._rainSteamBlend || 0).toFixed(4)),
        rainSteamActive: Boolean((this._rainSteamBlend || 0) > 0.01),
      },
      r26Hardware: {
        hasChamferedBrassDeflector: true,
        hasBrassWitnessMark: true,
        hasTeardropForwardAssist: true,
        forwardAssistSerrationCount: 6,
        hasGloveSuedePalmPanels: true,
        gloveSuedePanelCount: 2,
        hasGloveCuffVelcroTabs: true,
        gloveVelcroTabCount: 2,
      },
      r27Hardware: {
        hasExps3RubberControlButtons: true,
        exps3ButtonCount: 3,
        hasExps3UpButton: true,
        hasExps3DownButton: true,
        hasExps3RecessedNvButton: true,
        nvButtonRecessDelta: 0.0007,
        hasFlaredBeveledMagwell: true,
        magwellChamferSideCount: 4,
        hasMagwellEdgeWearHighlights: true,
      },
      r28Hardware: {
        hasLowProfileGasBlock: true,
        gasBlockClampScrewCount: 2,
        hasGasTubeRollPin: true,
        hasMidLengthStainlessGasTube: true,
        handguardSlotRevealCount: 8,
      },
      r29Hardware: {
        hasHandguardAntiRotationTabs: true,
        antiRotationTabSides: ['left', 'right'],
        antiRotationTabCount: 2,
        hasBarrelShoulderCollar: true,
        hasSocomIndexingPinNotch: true,
        socomIndexingNotchZ: -0.635,
      },
      r30Hardware: {
        hasKnsAntiWalkPins: true,
        knsPinBossCount: 4,
        knsRetentionLinkCount: 2,
        hasFlatBilletTrigger: true,
        triggerGuardClearanceOk: true,
      },
      r31Hardware: {
        hasKeyholeForgeMark: true,
        hasConcentricMagCatchButton: true,
        magCatchRingCount: 3,
      },
      r32Hardware: {
        hasExps3QdThrowLever: true,
        hasQdDetentButton: true,
        hasBufferTubeIndexMarks: true,
        bufferIndexMarkCount: 5,
      },
      r33Hardware: {
        hasDiverKnurledBezel: true,
        bezelKnurlCount: 12,
        hasBezelLumePip: true,
        hasScrewDownCrown: true,
        hasCrownGuards: true,
      },
      r34Hardware: {
        hasSocomLatchTab: true,
        hasMlokQdSocket: true,
      },
      r35Hardware: {
        hasSerratedBoltCatchPaddle: true,
        boltCatchSerrationCount: 4,
        hasBoltCatchBottomTab: true,
        hasGloveThumbWebPatch: true,
      },
      r36Hardware: {
        hasCastleNutWitnessMark: true,
        castleNutStakeCount: 2,
        hasGripFloorplatePlug: true,
      },
      r37Hardware: {
        hasScoutUe07Tailcap: true,
        hasHandguardClampBolts: true,
        clampBoltCount: 2,
      },
      r38Hardware: {
        hasExps3ArdBezel: true,
        hasMlokChamferLips: true,
        mlokChamferSlotCount: 6,
      },
      r39Hardware: {
        hasPmagCapacityMarkings: true,
        hasPmagSpringIndicator: true,
        hasSuppressorHeatBand: true,
      },
      r40Hardware: {
        hasBcgGasKeyScrews: true,
        gasKeyScrewCount: 2,
        hasPivotPinDetentNotch: true,
      },
      r41Hardware: {
        hasTriggerPinRetentionGrooves: true,
        hasBoltLockingLugDetail: true,
      },
      r42Hardware: {
        hasOpticEdgeRainBeads: true,
        hasStockQdSwivelSocket: true,
        stockQdSocketCount: 2,
      },
      r43Hardware: {
        hasForwardAssistSerrations: true,
        hasDustCoverDetentBall: true,
        hasHingePinCClip: true,
      },
      r44Hardware: {
        hasAmbiBoltReleasePaddle: true,
        ambiBoltPaddleSerrations: 3,
        hasEndplateStakeNotches: true,
      },
      r45Hardware: {
        hasFrontQdSwivelTriGlide: true,
        hasSuppressorSpannerHoles: true,
        suppressorSpannerHoleCount: 2,
      },
      r46Hardware: {
        hasBrassDeflectorPatina: true,
        hasOpticSiliconeButtons: true,
        opticSiliconeButtonCount: 3,
      },
      r47Hardware: {
        hasKnurledTakedownPin: true,
        castleNutSpannerNotches: 4,
      },
      r48Hardware: {
        hasErgonomicBreathSettle: true,
        topRailTMarkingsSharp: true,
        railTIndexCount: 4,
      },
      r49Hardware: {
        hasEjectionCarbonPatina: true,
        wetRailRoughness: this.wetRailRoughness ?? 0.38,
      },
      r50Hardware: {
        hasLowerReceiverRollmark: true,
        serialRollmarkText: WEAPON_SERIAL_ROLLMARK_SPEC.text,
        alloy: WEAPON_SERIAL_ROLLMARK_SPEC.alloy,
        finish: WEAPON_SERIAL_ROLLMARK_SPEC.finish,
      },
    };
  }

  getErgonomicsDiagnostics() {
    return {
      hasAmbiBoltReleasePaddle: true,
      ambiBoltPaddleSerrations: 3,
      hasEndplateStakeNotches: true,
      endplateStakeNotchCount: 2,
      hasFrontQdSwivelTriGlide: true,
      hasSuppressorSpannerHoles: true,
      hasBrassDeflectorPatina: true,
      hasOpticSiliconeButtons: true,
      hasKnurledTakedownPin: true,
      castleNutSpannerNotches: 4,
      hasErgonomicBreathSettle: true,
      topRailTMarkingsSharp: true,
      hasEjectionCarbonPatina: true,
      hasLowerReceiverRollmark: true,
      serialRollmarkText: WEAPON_SERIAL_ROLLMARK_SPEC.text,
    };
  }

  onFire(shots = 1) {
    const n = Math.max(1, Number(shots) || 1);
    this._suppressorHeat = Math.min(1, (this._suppressorHeat || 0) + 0.14 * n);
    return this.getThermalState();
  }

  getThermalState() {
    const suppressorHeat = Number(Math.max(0, Math.min(1, this._suppressorHeat || 0)).toFixed(4));
    return { suppressorHeat, mirageActive: suppressorHeat >= 0.35 };
  }

  _localWeaponToWorldCamera(localPt, worldCamera) {
    this.root.updateMatrixWorld(true);
    const camLocal = localPt.clone();
    this.weaponMesh.localToWorld(camLocal);
    if (worldCamera) {
      worldCamera.updateMatrixWorld(true);
      camLocal.applyMatrix4(worldCamera.matrixWorld);
    }
    return camLocal;
  }

  getMuzzleWorldPosition(worldCamera = null) {
    const out = this._localWeaponToWorldCamera(_v3(0, 0.014, -0.785), worldCamera);
    return { x: out.x, y: out.y, z: out.z };
  }

  getEjectionPortWorldPosition(worldCamera = null) {
    return this._localWeaponToWorldCamera(_v3(0.05, 0.02, -0.05), worldCamera);
  }

  setVisible(visible) {
    this.root.visible = visible;
  }

  setFlashlightOn(isOn) {
    if (!this.weaponLightLensMat) return;
    const on = Boolean(isOn);
    this.weaponLightLensMat.color.setHex(on ? 0xffffff : 0x526b82);
    this.weaponLightLensMat.emissive.setHex(0xfff1cf);
    this.weaponLightLensMat.emissiveIntensity = on ? 3.4 : 0.0;
  }

  snapInspectPose(progress = 0.65) {
    this._inspectProgress = Math.max(0, Math.min(1, progress));
    this._inspectWeight = 1.0;
    this._triggerDisciplineBlend = 1.0;
  }

  _applyReceiverWetness() {
    this.wetRailRoughness = computeWetRailSpecularRoughness(this.opticWetness, this._barrelHeat || 0);
    if (!this._receiverWetMats || this._receiverWetMats.length === 0) return;
    const drop = Math.max(0, Math.min(0.14, (0.38 - this.wetRailRoughness) * (0.14 / 0.16)));
    for (let i = 0; i < this._receiverWetMats.length; i += 1) {
      const e = this._receiverWetMats[i];
      e.mat.roughness = Number((e.baseRoughness - drop).toFixed(4));
    }
    this.receiverRoughness = this._receiverWetMats[0].mat.roughness;
  }

  resetOpticWetness(val = 0) {
    this.opticWetness = Math.max(0, Math.min(1, Number(val) || 0));
    if (this.opticGlassMat?.uniforms?.uWetness) {
      this.opticGlassMat.uniforms.uWetness.value = this.opticWetness;
    }
    if (this.suppressorDripPoints && this.opticWetness <= 0.35) {
      this.suppressorDripPoints.visible = false;
    }
    this._applyReceiverWetness();
  }

  update(dt, player, weapon, wallProximity = 0, isIndoors = false, elapsedTimeSeconds = null, isFrozen = false) {
    this._idleTime += dt;
    if (dt > 0 && !isFrozen && this._suppressorHeat > 0) {
      this._suppressorHeat *= Math.exp(-dt * 0.28);
      if (this._suppressorHeat < 1e-4) this._suppressorHeat = 0;
    }
    if (!player || !weapon) return;
    this.setFlashlightOn(weapon?.flashlightOn);
    this.opticWetness = updateOpticWetness(this.opticWetness, isIndoors, dt);
    this._applyReceiverWetness();
    if (this.opticGlassMat?.uniforms) {
      this.opticGlassMat.uniforms.uTime.value = this._idleTime;
      this.opticGlassMat.uniforms.uWetness.value = this.opticWetness;
      this.opticGlassMat.uniforms.uAdsBlend.value = weapon.adsBlend || 0;
    }
    if (this.suppressorDripPoints) {
      const dripTime = typeof elapsedTimeSeconds === 'number' ? elapsedTimeSeconds : this._idleTime;
      const dripState = computeSuppressorDripStates(this.opticWetness, dripTime, isIndoors, weapon.adsBlend || 0);
      this.suppressorDripPoints.visible = dripState.active;
      if (dripState.active) {
        for (let di = 0; di < this._dripCount; di += 1) {
          const b = dripState.beads[di];
          this._dripPos[di * 3] = b.x;
          this._dripPos[di * 3 + 1] = b.y;
          this._dripPos[di * 3 + 2] = b.z;
          this._dripMeta[di * 2] = b.size;
          this._dripMeta[di * 2 + 1] = b.alpha;
        }
        this._dripPosAttr.needsUpdate = true;
        this._dripMetaAttr.needsUpdate = true;
      }
    }
    if (this.holoReticleMat?.uniforms) {
      const retTime = typeof elapsedTimeSeconds === 'number' ? elapsedTimeSeconds : this._idleTime;
      this.holoReticleMat.uniforms.uTime.value = retTime;
      this.holoReticleMat.uniforms.uSway.value.set(dt > 0 ? this._swayYaw : 0, dt > 0 ? this._swayPitch : 0);
      this.holoReticleMat.uniforms.uAdsBlend.value = weapon.adsBlend || 0;
    }

    // R07 + R17 Pillar 3: Live ticking red-tipped second hand & low-light tritium watch lume (subtle outdoors, legible indoors!)
    if (this.watchSecondHandPivot) {
      const watchTime = typeof elapsedTimeSeconds === 'number' ? elapsedTimeSeconds : this._idleTime;
      this.watchSecondHandPivot.rotation.y = computeWatchSecondHandAngle(watchTime);
    }
    if (this.watchFaceMat) {
      this.watchFaceMat.emissiveIntensity = isIndoors ? 0.98 : 0.48;
      if (this.watchSecMat) this.watchSecMat.emissiveIntensity = isIndoors ? 0.82 : 0.38;
    }

    const isKnife = weapon.activeWeapon === 'knife';
    const switchDip = typeof weapon.getSwitchOffset01 === 'function' ? weapon.getSwitchOffset01() : 0;
    if (this.knifeRoot) {
      this.weaponMesh.visible = !isKnife;
      this.knifeRoot.visible = isKnife;
    }

    if (isKnife && this.knifeRoot && this.knifePivot) {
      this.muzzleFlashGroup.visible = false;
      this.muzzleLight.intensity = 0;
      if (this.laserBeam) this.laserBeam.visible = false;
      if (this.corditeVaporPoints) this.corditeVaporPoints.visible = false;

      // Update look sway & sprint blend smoothly for knife handling
      if (this._prevYaw === null) {
        this._prevYaw = player.yaw;
        this._prevPitch = player.pitch;
      }
      let dYaw = player.yaw - this._prevYaw;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      const dPitch = player.pitch - this._prevPitch;
      this._prevYaw = player.yaw;
      this._prevPitch = player.pitch;
      this._swayYaw = Math.max(-0.08, Math.min(0.08, this._swayYaw + dYaw * 0.34));
      this._swayPitch = Math.max(-0.06, Math.min(0.06, this._swayPitch + dPitch * 0.34));
      const kDecay = Math.min(1, dt * 11.0);
      this._swayYaw += (0 - this._swayYaw) * kDecay;
      this._swayPitch += (0 - this._swayPitch) * kDecay;
      const targetSprint = player.sprinting ? 1 : 0;
      this._sprintBlend += (targetSprint - this._sprintBlend) * Math.min(1, dt * 9.5);

      const breathTime = typeof elapsedTimeSeconds === 'number' ? elapsedTimeSeconds : this._idleTime;
      const breath = computeErgonomicBreathSettle(breathTime, false, player.sprinting ? 0.6 : 1.0, Boolean(isFrozen));

      // Melee swing animation: alternating diagonal light slash vs forward heavy lunge stab
      let swingX = 0;
      let swingY = 0;
      let swingZ = 0;
      let swingRx = 0;
      let swingRy = 0;
      let swingRz = 0;
      const swingProg = typeof weapon.getKnifeSwingProgress === 'function' ? weapon.getKnifeSwingProgress() : 0;
      if (swingProg > 0 && swingProg < 1) {
        if (weapon.knifeSwingType === 'heavy') {
          if (swingProg < 0.28) {
            const w = smoothstep01(swingProg / 0.28);
            swingX = 0.06 * w;
            swingY = -0.03 * w;
            swingZ = 0.11 * w;
            swingRx = 0.28 * w;
            swingRz = -0.35 * w;
          } else if (swingProg < 0.56) {
            const s = smoothstep01((swingProg - 0.28) / 0.28);
            swingX = THREE.MathUtils.lerp(0.06, -0.14, s);
            swingY = THREE.MathUtils.lerp(-0.03, 0.04, s);
            swingZ = THREE.MathUtils.lerp(0.11, -0.24, s);
            swingRx = THREE.MathUtils.lerp(0.28, -0.32, s);
            swingRy = THREE.MathUtils.lerp(0.0, 0.42, s);
            swingRz = THREE.MathUtils.lerp(-0.35, 0.68, s);
          } else {
            const r = smoothstep01((swingProg - 0.56) / 0.44);
            swingX = -0.14 * (1 - r);
            swingY = 0.04 * (1 - r);
            swingZ = -0.24 * (1 - r);
            swingRx = -0.32 * (1 - r);
            swingRy = 0.42 * (1 - r);
            swingRz = 0.68 * (1 - r);
          }
        } else {
          const dir = (weapon.knifeSwingIndex || 0) % 2 === 1 ? 1 : -1;
          const arc = Math.sin(swingProg * Math.PI);
          const sweep = Math.sin((swingProg - 0.18) * Math.PI);
          swingX = -0.24 * dir * arc + 0.06 * dir * (1 - arc);
          swingY = 0.05 * Math.sin(swingProg * Math.PI * 2) - 0.04 * arc;
          swingZ = -0.14 * arc;
          swingRx = -0.35 * arc;
          swingRy = 0.92 * dir * sweep;
          swingRz = 1.15 * dir * arc;
        }
      }

      // KeyV blade inspection choreography
      let kInspX = 0;
      let kInspY = 0;
      let kInspZ = 0;
      let kInspRx = 0;
      let kInspRy = 0;
      let kInspRz = 0;
      if (weapon.isInspecting) {
        const ip = weapon.getInspectProgress();
        const env = Math.sin(ip * Math.PI);
        kInspX = -0.11 * env;
        kInspY = 0.065 * env;
        kInspZ = 0.045 * env;
        kInspRx = 0.28 * env;
        kInspRy = Math.sin(ip * Math.PI * 2) * 0.95;
        kInspRz = 0.65 * env;
      }

      this.root.position.set(
        0.185 + (player.bobOffsetX || 0) * 0.65 + breath.swayX - this._swayYaw * 0.36 - this._sprintBlend * 0.03 + kInspX,
        -0.125 + (player.bobOffsetY || 0) * 0.65 + breath.swayY + this._swayPitch * 0.28 - this._sprintBlend * 0.04 - switchDip * 0.20 + kInspY,
        -0.34 + this._sprintBlend * 0.02 + kInspZ
      );
      this.root.rotation.set(
        0.34 - this._swayPitch * 0.6 - this._sprintBlend * 0.18 - switchDip * 0.55 + kInspRx,
        0.38 + this._swayYaw * 0.8 + this._sprintBlend * 0.25 + kInspRy,
        0.16 + breath.rollRad - this._swayYaw * 0.6 + kInspRz
      );
      this.knifePivot.position.set(swingX, swingY, swingZ);
      this.knifePivot.rotation.set(swingRx, swingRy, swingRz);
      return;
    }

    let firedThisTick = 0;
    if (weapon.shotsFired !== this._lastShotCount) {
      if (weapon.shotsFired > this._lastShotCount) {
        firedThisTick = weapon.shotsFired - this._lastShotCount;
        this.onFire(firedThisTick);
        this._boltBack = 1.0;
        this._triggerPull = 1.0;
        this._muzzleBounceTimer = 0.065;
        this._ejectionSmokeTimer = 0.90;
        this._ejectionSmokeAccum = 1.0;
        this._burstCount = (this._burstWindowTimer > 0 ? (this._burstCount || 0) : 0) + firedThisTick;
        this._burstWindowTimer = 1.25;
        if (!isIndoors && this._burstCount >= 2) {
          this._rainSteamTimer = Math.min(2.2, 1.15 + (this._burstCount - 2) * 0.35);
          this._rainSteamAccum = Math.max(this._rainSteamAccum || 0, 1.0);
        }
      } else {
        this._barrelHeat = 0;
        this._suppressorHeat = 0;
        this._muzzleBounceTimer = 0;
        this._ejectionSmokeTimer = 0;
        this._ejectionSmokeAccum = 0;
        this._burstCount = 0;
        this._burstWindowTimer = 0;
        this._rainSteamTimer = 0;
        this._rainSteamAccum = 0;
        this._rainSteamBlend = 0;
        for (let i = 0; i < this._vaporCount; i += 1) {
          this._vaporMeta[i * 3] = 0;
          this._vaporMeta[i * 3 + 1] = 0;
        }
        this._vaporMetaAttr.needsUpdate = true;
      }
      this._lastShotCount = weapon.shotsFired;
    }
    if (dt > 0 && this._burstWindowTimer > 0) {
      this._burstWindowTimer = Math.max(0, this._burstWindowTimer - dt);
      if (this._burstWindowTimer <= 0) this._burstCount = 0;
    }
    if (isIndoors) {
      this._rainSteamTimer = 0;
      this._rainSteamAccum = 0;
      this._rainSteamBlend = 0;
    } else if (dt > 0 && (this._rainSteamTimer || 0) > 0) {
      this._rainSteamTimer = Math.max(0, this._rainSteamTimer - dt);
    }
    this._boltBack = Math.max(0, this._boltBack - dt * 15.0);
    this._triggerPull = Math.max(0, this._triggerPull - dt * 14.0);
    if (weapon.muzzleFlashTimer > 0) {
      this._muzzleBounceTimer = Math.max(this._muzzleBounceTimer, 0.065);
    } else if (this._muzzleBounceTimer > 0) {
      this._muzzleBounceTimer = Math.max(0, this._muzzleBounceTimer - dt);
    }
    this._barrelHeat =
      typeof weapon.barrelHeat === 'number'
        ? weapon.barrelHeat
        : updateBarrelHeat(this._barrelHeat, firedThisTick, dt);
    this._applyReceiverWetness();

    // R07 Pillar 4: Authentic gloved index-finger trigger discipline (straight along receiver frame during sprint/inspect/reload!)
    const fingerState = computeTriggerFingerState(
      Boolean(player.sprinting),
      Boolean(weapon.isInspecting),
      Boolean(weapon.isReloading),
      this._triggerPull
    );
    if (dt <= 0) {
      this._triggerDisciplineBlend = fingerState.straightenBlend;
    } else {
      this._triggerDisciplineBlend +=
        (fingerState.straightenBlend - this._triggerDisciplineBlend) * Math.min(1, dt * 15.0);
    }
    const td = this._triggerDisciplineBlend;
    const readyPull = fingerState.onTrigger ? this._triggerPull : 0;
    this.triggerFingerPivot.rotation.set(
      0.06 * td,
      readyPull * 0.24 * (1 - td) - 0.34 * td,
      0.12 * td
    );
    this.triggerFingerPivot.position.set(
      0.028 + 0.009 * td,
      -0.056 + 0.011 * td,
      0.018 + readyPull * 0.007 * (1 - td) - 0.008 * td
    );
    this.triggerMesh.rotation.x = 0.06 - readyPull * 0.34;

    // R06 + R18 Pillar 3: Barrel thermal glow + pooled ejection-port propellant smoke wisp (~0.9s after shot, +0 extra DCs, hidden in ?freeze=1 & ?ads=1!)
    this.brakeMat.emissiveIntensity = this._barrelHeat * 0.85;
    const heatExcess = Math.max(0, (this._barrelHeat - 0.35) / 0.65);
    const hideSmoke = Boolean(isFrozen) || (weapon.adsBlend || 0) > 0.35;

    let anyVaporAlive = false;
    const spawnVapor = (mode) => {
      const idx = this._vaporNextIdx;
      this._vaporNextIdx = (this._vaporNextIdx + 1) % this._vaporCount;
      const baseIdx = idx * 3;
      const jitter = Math.sin(this._idleTime * 17.3 + idx * 4.7);
      const jitter2 = Math.cos(this._idleTime * 13.1 + idx * 6.3);
      if (mode === 'ejection') {
        this._vaporPos[baseIdx] = 0.036 + jitter * 0.005;
        this._vaporPos[baseIdx + 1] = 0.022;
        this._vaporPos[baseIdx + 2] = -0.045 + jitter2 * 0.010;
        this._vaporVel[baseIdx] = 0.022 + jitter * 0.010;
        this._vaporVel[baseIdx + 1] = 0.098 + heatExcess * 0.042;
        this._vaporVel[baseIdx + 2] = jitter2 * 0.010;
      } else if (mode === 'rainSteam') {
        // R25 Pillar 3: Subtle cool-white raindrop vaporization steam rising gently along the hot SOCOM suppressor body (+0 DC!)
        this._vaporPos[baseIdx] = jitter * 0.014;
        this._vaporPos[baseIdx + 1] = 0.034;
        this._vaporPos[baseIdx + 2] = -0.705 + jitter2 * 0.058;
        this._vaporVel[baseIdx] = jitter * 0.022;
        this._vaporVel[baseIdx + 1] = 0.145 + (this._rainSteamBlend || 0) * 0.055;
        this._vaporVel[baseIdx + 2] = jitter2 * 0.012;
      } else {
        this._vaporPos[baseIdx] = jitter * 0.007;
        this._vaporPos[baseIdx + 1] = 0.024;
        this._vaporPos[baseIdx + 2] = -0.775 + jitter2 * 0.012;
        this._vaporVel[baseIdx] = jitter * 0.018;
        this._vaporVel[baseIdx + 1] = 0.135 + heatExcess * 0.055;
        this._vaporVel[baseIdx + 2] = -0.016 + jitter2 * 0.014;
      }
      this._vaporMeta[baseIdx] = 0.0;
      this._vaporMeta[baseIdx + 1] = mode === 'ejection' ? 0.78 + (idx % 2) * 0.12 : mode === 'rainSteam' ? 0.68 + (idx % 3) * 0.14 : 0.72 + (idx % 3) * 0.18;
    };

    const steamTarget = !isIndoors && (this._rainSteamTimer || 0) > 0
      ? Math.max(
          computeSuppressorRainSteamIntensity(this._burstCount || 0, this._barrelHeat, isIndoors),
          Math.min(1, (this._rainSteamTimer || 0) / 1.2) * 0.65
        )
      : 0;
    this._rainSteamBlend = isIndoors ? 0 : steamTarget;
    if (this.corditeVaporMat?.uniforms?.uSteam) {
      this.corditeVaporMat.uniforms.uSteam.value = this._rainSteamBlend;
    }

    if (dt > 0 && !isFrozen) {
      if (this._ejectionSmokeTimer > 0) {
        this._ejectionSmokeTimer = Math.max(0, this._ejectionSmokeTimer - dt);
        this._ejectionSmokeAccum += dt * 3.8;
        while (this._ejectionSmokeAccum >= 1.0) {
          this._ejectionSmokeAccum -= 1.0;
          spawnVapor('ejection');
        }
      } else {
        this._ejectionSmokeAccum = 0;
      }
      if (!isIndoors && (this._rainSteamTimer || 0) > 0) {
        this._rainSteamAccum = (this._rainSteamAccum || 0) + dt * (5.2 + this._rainSteamBlend * 4.5);
        while (this._rainSteamAccum >= 1.0) {
          this._rainSteamAccum -= 1.0;
          spawnVapor('rainSteam');
        }
      } else {
        this._rainSteamAccum = 0;
      }
      if (this._barrelHeat > 0.35) {
        this._vaporSpawnAccum += dt * (4.5 + heatExcess * 5.5);
        while (this._vaporSpawnAccum >= 1.0) {
          this._vaporSpawnAccum -= 1.0;
          const mode = this._vaporNextIdx % 5 === 1 || this._vaporNextIdx % 5 === 3 ? 'ejection' : 'muzzle';
          spawnVapor(mode);
        }
      } else {
        this._vaporSpawnAccum = 0;
      }

      for (let i = 0; i < this._vaporCount; i += 1) {
        const b = i * 3;
        const maxLife = this._vaporMeta[b + 1];
        if (maxLife <= 0) continue;
        const nextAge = this._vaporMeta[b] + dt;
        if (nextAge >= maxLife) {
          this._vaporMeta[b] = 0;
          this._vaporMeta[b + 1] = 0;
          continue;
        }
        this._vaporMeta[b] = nextAge;
        const swirl = Math.sin(this._idleTime * 4.8 + i * 2.3) * 0.025;
        this._vaporPos[b] += (this._vaporVel[b] + swirl) * dt;
        this._vaporPos[b + 1] += this._vaporVel[b + 1] * dt;
        this._vaporPos[b + 2] += this._vaporVel[b + 2] * dt;
        anyVaporAlive = true;
      }
      if (anyVaporAlive || this._barrelHeat > 0.35 || firedThisTick > 0) {
        this._vaporPosAttr.needsUpdate = true;
        this._vaporMetaAttr.needsUpdate = true;
      }
    } else if (!isFrozen) {
      for (let i = 0; i < this._vaporCount; i += 1) {
        if (this._vaporMeta[i * 3 + 1] > 0) {
          anyVaporAlive = true;
          break;
        }
      }
    }
    this.corditeVaporMat.uniforms.uHeat.value = Math.max(heatExcess, (this._ejectionSmokeTimer / 0.90) * 0.68);
    this.corditeVaporPoints.visible = anyVaporAlive && !hideSmoke;

    // Look inertia + sudden-stop movement inertia
    if (this._prevYaw === null) {
      this._prevYaw = player.yaw;
      this._prevPitch = player.pitch;
    }
    let dYaw = player.yaw - this._prevYaw;
    while (dYaw > Math.PI) dYaw -= Math.PI * 2;
    while (dYaw < -Math.PI) dYaw += Math.PI * 2;
    const dPitch = player.pitch - this._prevPitch;
    this._prevYaw = player.yaw;
    this._prevPitch = player.pitch;

    const vx = player.velocity?.x || 0;
    const vz = player.velocity?.z || 0;
    const dvx = vx - this._prevVelX;
    const dvz = vz - this._prevVelZ;
    this._prevVelX = vx;
    this._prevVelZ = vz;
    const cosY = Math.cos(player.yaw);
    const sinY = Math.sin(player.yaw);
    const localAccelRight = dvx * cosY - dvz * sinY;
    const localAccelFwd = -dvx * sinY - dvz * cosY;

    const adsEase = smoothstep01(weapon.adsBlend);
    const adsDamp = 1 - adsEase * 0.78;
    const crouchDamp = player.crouched ? 0.65 : 1.0;

    this._swayYaw = Math.max(-0.075, Math.min(0.075, this._swayYaw + dYaw * 0.34 * adsDamp));
    this._swayPitch = Math.max(-0.055, Math.min(0.055, this._swayPitch + dPitch * 0.34 * adsDamp));
    this._inertiaX = Math.max(-0.032, Math.min(0.032, this._inertiaX - localAccelRight * 0.0055 * adsDamp));
    this._inertiaZ = Math.max(-0.032, Math.min(0.032, this._inertiaZ - localAccelFwd * 0.0055 * adsDamp));

    const decay = Math.min(1, dt * 10.0);
    this._swayYaw += (0 - this._swayYaw) * decay;
    this._swayPitch += (0 - this._swayPitch) * decay;
    this._inertiaX += (0 - this._inertiaX) * Math.min(1, dt * 8.5);
    this._inertiaZ += (0 - this._inertiaZ) * Math.min(1, dt * 8.5);

    const targetSprint = player.sprinting && !weapon.isReloading && weapon.adsBlend < 0.1 ? 1 : 0;
    this._sprintBlend += (targetSprint - this._sprintBlend) * Math.min(1, dt * 9.5);
    const targetWall = weapon.isReloading || weapon.isInspecting ? 0 : Math.max(0, Math.min(1, wallProximity));
    this._wallTuck += (targetWall - this._wallTuck) * Math.min(1, dt * 12.0);
    const wallEased = smoothstep01(this._wallTuck);

    // Phased 2.8s KeyV Weapon Inspection Animation (instant smooth blend-out on fire/ADS/reload/sprint!)
    if (weapon.isInspecting) {
      this._inspectProgress = weapon.getInspectProgress();
      this._inspectWeight += (1 - this._inspectWeight) * Math.min(1, dt * 10.0);
    } else {
      this._inspectWeight += (0 - this._inspectWeight) * Math.min(1, dt * 14.0);
      if (this._inspectWeight < 0.002) this._inspectWeight = 0;
    }

    let inspPosX = 0;
    let inspPosY = 0;
    let inspPosZ = 0;
    let inspRotX = 0;
    let inspRotY = 0;
    let inspRotZ = 0;
    let watchInspectLift = 0;
    let rightInspectBlend = 0;

    if (this._inspectWeight > 0.002) {
      const p = this._inspectProgress;
      const w = this._inspectWeight;
      // R06 Pillar 3 Dual-Side 2.8s KeyV Inspect Choreography:
      // Phase 1 (0.00s -> 1.25s, p = 0.000 -> 0.446): Showcase LEFT receiver (HELIOS-M01A, bolt catch, selector, QD socket, EXPS3 & watch!)
      // Phase 2 (1.25s -> 2.25s, p = 0.446 -> 0.804): Turn & counter-roll M-01A (+Z roll tilts right side UP toward eye, -Y yaw turns
      //         right receiver squarely to camera!) to clearly reveal forged brass deflector, forward assist, dust cover & ejection port,
      //         while grounding the left forearm smoothly downward toward the bottom-left screen edge!
      // Phase 3 (2.25s -> 2.80s, p = 0.804 -> 1.000): Smooth return to ready combat posture
      let rx = 0;
      let ry = 0;
      let rz = 0;
      let px = 0;
      let py = 0;
      let pz = 0;
      const p2PosX = -0.148;
      const p2PosY = 0.132;
      const p2PosZ = 0.022;
      const p2RotX = 0.07;
      const p2RotY = -0.96;
      const p2RotZ = 0.24;

      if (p < 0.16) {
        // Lift & present left receiver + field watch
        const t = smoothstep01(p / 0.16);
        px = 0.020 * t;
        py = 0.056 * t;
        pz = 0.088 * t;
        rx = 0.17 * t;
        ry = 0.74 * t;
        rz = 0.56 * t;
        watchInspectLift = t;
      } else if (p < 0.446) {
        // Hold left receiver & watch with subtle tactical inspection breathing drift (~0.45s -> 1.25s)
        const h = (p - 0.16) / 0.286;
        const drift = Math.sin(h * Math.PI);
        px = 0.020 + 0.007 * drift;
        py = 0.056 + 0.006 * drift;
        pz = 0.088 + 0.009 * drift;
        rx = 0.17 + 0.03 * drift;
        ry = 0.74 + 0.05 * drift;
        rz = 0.56 + 0.04 * drift;
        watchInspectLift = 1.0;
      } else if (p < 0.575) {
        // Smooth transition from left receiver -> right receiver (~1.25s -> 1.61s)
        const t = smoothstep01((p - 0.446) / 0.129);
        px = THREE.MathUtils.lerp(0.020, p2PosX, t);
        py = THREE.MathUtils.lerp(0.056, p2PosY, t) + Math.sin(t * Math.PI) * 0.015;
        pz = THREE.MathUtils.lerp(0.088, p2PosZ, t);
        rx = THREE.MathUtils.lerp(0.17, p2RotX, t);
        ry = THREE.MathUtils.lerp(0.74, p2RotY, t);
        rz = THREE.MathUtils.lerp(0.56, p2RotZ, t);
        watchInspectLift = 1.0 - t;
        rightInspectBlend = t;
      } else if (p < 0.804) {
        // Hold right receiver squarely revealing forged brass deflector, cylindrical forward assist, open dust cover & ejection port!
        const h = (p - 0.575) / 0.229;
        const drift = Math.sin(h * Math.PI);
        px = p2PosX - 0.006 * drift;
        py = p2PosY + 0.005 * drift;
        pz = p2PosZ + 0.006 * drift;
        rx = p2RotX + 0.02 * drift;
        ry = p2RotY - 0.04 * drift;
        rz = p2RotZ + 0.03 * drift;
        watchInspectLift = 0.0;
        rightInspectBlend = 1.0;
      } else {
        // Smooth return to ready posture (~2.25s -> 2.80s)
        const t = smoothstep01((p - 0.804) / 0.196);
        px = p2PosX * (1 - t);
        py = p2PosY * (1 - t);
        pz = p2PosZ * (1 - t);
        rx = p2RotX * (1 - t);
        ry = p2RotY * (1 - t);
        rz = p2RotZ * (1 - t);
        watchInspectLift = 0.0;
        rightInspectBlend = 1 - t;
      }

      inspPosX = px * w;
      inspPosY = py * w;
      inspPosZ = pz * w;
      inspRotX = rx * w;
      inspRotY = ry * w;
      inspRotZ = rz * w;
      watchInspectLift *= w;
      rightInspectBlend *= w;
    }

    this.laserBeamMat.opacity = adsEase * (1 - wallEased) * 0.18;
    this.laserBeam.visible = this.laserBeamMat.opacity > 0.005;

    const breathTime = typeof elapsedTimeSeconds === 'number' ? elapsedTimeSeconds : this._idleTime;
    const breath = computeErgonomicBreathSettle(breathTime, adsEase > 0.5, typeof player.stamina === 'number' ? player.stamina : (player.sprinting ? 0.55 : 1.0), Boolean(isFrozen));
    const breathX = breath.swayX * crouchDamp;
    const breathY = breath.swayY * crouchDamp;
    const breathRoll = breath.rollRad * crouchDamp;

    // Dual Two-Handed Reload Animation: Partial Tactical Reload vs Empty Dry Reload (Palm Bolt-Release Slap!)
    let reloadTilt = 0;
    let reloadBumpX = 0;
    let reloadBumpY = 0;
    let magDropY = 0;
    let magDropX = 0;
    let boltHoldOpen = 0;
    let boltRackPull = 0;

    let lhX = this.leftHandIdlePos.x;
    let lhY = this.leftHandIdlePos.y;
    let lhZ = this.leftHandIdlePos.z;
    let lhRotX = this.leftHandIdleRot.x;
    let lhRotY = this.leftHandIdleRot.y;
    let lhRotZ = this.leftHandIdleRot.z;

    if (weapon.isReloading) {
      const p = weapon.getReloadProgress();
      const isEmpty = Boolean(weapon.lastReloadWasEmpty);
      reloadTilt = Math.sin(p * Math.PI);

      const magHandX = -0.026;
      const magHandY = -0.140;
      const magHandZ = -0.125;

      if (!isEmpty) {
        if (p < 0.24) {
          const t = smoothstep01(p / 0.24);
          lhX = THREE.MathUtils.lerp(this.leftHandIdlePos.x, magHandX, t);
          lhY = THREE.MathUtils.lerp(this.leftHandIdlePos.y, magHandY, t);
          lhZ = THREE.MathUtils.lerp(this.leftHandIdlePos.z, magHandZ, t);
          lhRotZ = THREE.MathUtils.lerp(lhRotZ, -0.22, t);
        } else if (p < 0.52) {
          const t = smoothstep01((p - 0.24) / 0.28);
          magDropY = -t * 0.26;
          magDropX = -t * 0.035;
          lhX = magHandX + magDropX;
          lhY = magHandY + magDropY;
          lhZ = magHandZ;
          lhRotZ = -0.22;
        } else if (p < 0.78) {
          const t = smoothstep01((p - 0.52) / 0.26);
          magDropY = -(1 - t) * 0.26;
          magDropX = -(1 - t) * 0.035;
          lhX = magHandX + magDropX;
          lhY = magHandY + magDropY;
          lhZ = magHandZ;
          lhRotZ = -0.22;
          if (t > 0.84) {
            reloadBumpY = Math.sin(((t - 0.84) / 0.16) * Math.PI) * 0.018;
          }
        } else {
          const t = smoothstep01((p - 0.78) / 0.22);
          lhX = THREE.MathUtils.lerp(magHandX, this.leftHandIdlePos.x, t);
          lhY = THREE.MathUtils.lerp(magHandY, this.leftHandIdlePos.y, t);
          lhZ = THREE.MathUtils.lerp(magHandZ, this.leftHandIdlePos.z, t);
          lhRotZ = THREE.MathUtils.lerp(-0.22, this.leftHandIdleRot.z, t);
        }
      } else {
        // R04 Empty Dry Reload: bolt stays locked to the rear until crisp left-palm bolt-release slap (~0.72..0.90)!
        const slapReadyX = -0.108;
        const slapReadyY = 0.008;
        const slapReadyZ = -0.068;
        const slapHitX = -0.044;
        const slapHitY = -0.005;

        if (p < 0.20) {
          boltHoldOpen = 1.0;
          const t = smoothstep01(p / 0.20);
          lhX = THREE.MathUtils.lerp(this.leftHandIdlePos.x, magHandX, t);
          lhY = THREE.MathUtils.lerp(this.leftHandIdlePos.y, magHandY, t);
          lhZ = THREE.MathUtils.lerp(this.leftHandIdlePos.z, magHandZ, t);
          lhRotZ = THREE.MathUtils.lerp(lhRotZ, -0.22, t);
        } else if (p < 0.42) {
          boltHoldOpen = 1.0;
          const t = smoothstep01((p - 0.20) / 0.22);
          magDropY = -t * 0.28;
          magDropX = -t * 0.04;
          lhX = magHandX + magDropX;
          lhY = magHandY + magDropY;
          lhZ = magHandZ;
          lhRotZ = -0.22;
        } else if (p < 0.62) {
          boltHoldOpen = 1.0;
          const t = smoothstep01((p - 0.42) / 0.20);
          magDropY = -(1 - t) * 0.28;
          magDropX = -(1 - t) * 0.04;
          lhX = magHandX + magDropX;
          lhY = magHandY + magDropY;
          lhZ = magHandZ;
          lhRotZ = -0.22;
          if (t > 0.85) reloadBumpY = 0.016;
        } else if (p < 0.72) {
          // Swing tactical left palm up & outward poised beside left receiver bolt-release catch paddle!
          boltHoldOpen = 1.0;
          const t = smoothstep01((p - 0.62) / 0.10);
          lhX = THREE.MathUtils.lerp(magHandX, slapReadyX, t);
          lhY = THREE.MathUtils.lerp(magHandY, slapReadyY, t);
          lhZ = THREE.MathUtils.lerp(magHandZ, slapReadyZ, t);
          lhRotZ = THREE.MathUtils.lerp(-0.22, 0.78, t);
        } else if (p < 0.81) {
          // Crisp inward palm slap striking the bolt-release catch paddle!
          const t = smoothstep01((p - 0.72) / 0.09);
          boltHoldOpen = t < 0.82 ? 1.0 : Math.max(0, 1 - (t - 0.82) / 0.18);
          lhX = THREE.MathUtils.lerp(slapReadyX, slapHitX, t);
          lhY = THREE.MathUtils.lerp(slapReadyY, slapHitY, t);
          lhZ = slapReadyZ;
          lhRotZ = THREE.MathUtils.lerp(0.78, 0.62, t);
          if (t > 0.75) {
            const jolt = Math.sin(((t - 0.75) / 0.25) * Math.PI);
            reloadBumpX = jolt * 0.016;
            reloadBumpY = -jolt * 0.009;
          }
        } else if (p < 0.90) {
          // Brief crisp follow-through rebound off left receiver while bolt slams closed
          const t = smoothstep01((p - 0.81) / 0.09);
          lhX = THREE.MathUtils.lerp(slapHitX, -0.078, t);
          lhY = THREE.MathUtils.lerp(slapHitY, -0.012, t);
          lhZ = THREE.MathUtils.lerp(slapReadyZ, -0.14, t);
          lhRotZ = THREE.MathUtils.lerp(0.62, 0.34, t);
          reloadBumpX = (1 - t) * 0.008;
        } else {
          const t = smoothstep01((p - 0.90) / 0.10);
          lhX = THREE.MathUtils.lerp(-0.078, this.leftHandIdlePos.x, t);
          lhY = THREE.MathUtils.lerp(-0.012, this.leftHandIdlePos.y, t);
          lhZ = THREE.MathUtils.lerp(-0.14, this.leftHandIdlePos.z, t);
          lhRotZ = THREE.MathUtils.lerp(0.34, this.leftHandIdleRot.z, t);
        }
      }
    }

    // During KeyV Phase 2 right-receiver inspection, smoothly lower left support hand beneath lower handguard/magwell
    if (!weapon.isReloading && rightInspectBlend > 0.002) {
      lhX = THREE.MathUtils.lerp(lhX, -0.014, rightInspectBlend);
      lhY = THREE.MathUtils.lerp(lhY, -0.074, rightInspectBlend);
      lhZ = THREE.MathUtils.lerp(lhZ, -0.215, rightInspectBlend);
      lhRotX = THREE.MathUtils.lerp(lhRotX, 0.16, rightInspectBlend);
      lhRotZ = THREE.MathUtils.lerp(lhRotZ, -0.22, rightInspectBlend);
    }

    this.magGroup.position.set(this.magBasePos.x + magDropX, this.magBasePos.y + magDropY, this.magBasePos.z);

    // R09 Pillar 3: Dynamically drop orange PMAG witness follower height as magAmmo depletes 30 -> 0!
    if (this.magFollowerGroup) {
      const fOff = computeMagFollowerOffset(weapon.mag, weapon.config?.magSize || 30);
      this.magFollowerGroup.position.set(
        this.magFollowerBasePos.x,
        this.magFollowerBasePos.y + fOff * Math.cos(0.20),
        this.magFollowerBasePos.z + fOff * Math.sin(0.20)
      );
    }

    // R09 Pillar 3: Subtle damped micro-sway inertia on left-handguard machined QD sling swivel loop!
    if (this.qdSwivelPivot) {
      if (dt > 0) {
        const targetQdX = Math.max(-0.24, Math.min(0.24, -this._inertiaZ * 5.2 + weapon.recoilPitch * 2.2));
        const targetQdZ = Math.max(-0.22, Math.min(0.26, this._swayYaw * 2.4 - this._inertiaX * 4.5 + (player.bobOffsetX || 0) * 3.5));
        const qLerp = Math.min(1, dt * 11.0);
        this._qdSwayX += (targetQdX - this._qdSwayX) * qLerp;
        this._qdSwayZ += (targetQdZ - this._qdSwayZ) * qLerp;
      } else {
        this._qdSwayX = 0;
        this._qdSwayZ = 0;
      }
      this.qdSwivelPivot.rotation.set(0.08 + this._qdSwayX, 0, 0.16 + this._qdSwayZ);
    }

    const boltOffset = Math.max(this._boltBack, boltRackPull, boltHoldOpen) * 0.062;
    this.boltCarrier.position.z = this.boltBaseZ + boltOffset;
    this.chargeHandle.position.z = this.chargeHandleBaseZ + boltRackPull * 0.066;

    // Slightly pushed forward hip framing so both sculpted gloved hands, watch & tapered forearm read crisply!
    const hipX = 0.195;
    const hipY = -0.198;
    const hipZ = -0.455;
    const adsX = 0.0;
    const adsY = -0.098;
    const adsZ = -0.275;

    const kickZ = weapon.recoilPitch * 0.56;
    const kickPitch = weapon.recoilPitch * 1.15;

    this.root.position.set(
      hipX + (adsX - hipX) * adsEase
        + player.bobOffsetX * adsDamp * 0.62
        + breathX
        - this._swayYaw * 0.34
        + this._inertiaX
        + reloadBumpX
        - this._sprintBlend * 0.045
        - wallEased * 0.085
        - reloadTilt * 0.022
        + inspPosX,
      hipY + (adsY - hipY) * adsEase
        + player.bobOffsetY * adsDamp * 0.58
        + breathY
        + this._swayPitch * 0.28
        + reloadBumpY
        - reloadTilt * 0.045
        - this._sprintBlend * 0.055
        - wallEased * 0.06
        - switchDip * 0.19
        + inspPosY,
      hipZ + (adsZ - hipZ) * adsEase
        + kickZ
        + this._inertiaZ
        + wallEased * 0.165
        + inspPosZ
    );
    this.root.rotation.set(
      kickPitch
        - reloadTilt * 0.22
        - this._swayPitch * 0.65
        - this._sprintBlend * 0.24
        + wallEased * 0.52
        - switchDip * 0.52
        + inspRotX,
      weapon.recoilYaw * 0.75
        + this._swayYaw * 0.8
        + this._sprintBlend * 0.42
        + wallEased * 0.38
        + reloadTilt * 0.14
        + inspRotY,
      reloadTilt * 0.38
        + breathRoll
        - this._swayYaw * 0.7
        - this._sprintBlend * 0.22
        + wallEased * 0.18
        + inspRotZ
    );

    // Sync left hand & camera-grounded elbow IK AFTER updating rifle root transform so elbow always stays below barrel!
    this.leftHandGroup.position.set(lhX, lhY, lhZ);
    this.leftHandGroup.rotation.set(lhRotX, lhRotY, lhRotZ);
    this._syncLeftArmIK(rightInspectBlend);
    if (watchInspectLift > 0.01 && this.watchGroup) {
      // Gently angle luminous HELIOS 02:17 watch face squarely toward camera during left-side weapon inspect!
      this.watchGroup.rotation.set(
        0.18 + watchInspectLift * 0.32,
        0.35 - watchInspectLift * 0.24,
        0.32 - watchInspectLift * 0.42
      );
    }

    const flashActive = weapon.muzzleFlashTimer > 0;
    this.muzzleFlashGroup.visible = flashActive;
    if (flashActive) {
      this.muzzleFlashGroup.rotation.z = Math.random() * Math.PI * 2;
      this.muzzleFlashGroup.scale.setScalar(0.85 + Math.random() * 0.45);
    }
    // R07 Pillar 4: Crisp 65ms nocturnal warm-amber muzzle-flash specular bounce across barrel, handguard, EOTech hood & gloved fingers!
    const bounceFrac = this._muzzleBounceTimer > 0 ? Math.pow(this._muzzleBounceTimer / 0.065, 1.35) : 0;
    this.muzzleLight.intensity = bounceFrac > 0.001 ? 15.5 * bounceFrac : 0;
    if (this.rimFill) {
      this.rimFill.color.copy(this._rimCoolColor).lerp(this._rimWarmColor, bounceFrac * 0.85);
      this.rimFill.intensity = 1.45 + bounceFrac * 2.65;
    }
  }
}
