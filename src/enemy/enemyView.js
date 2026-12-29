// Commercial-grade anatomically sculpted tactical facility guard humanoid & animation view.
// Features:
// - 512x512 UV-mapped painted realistic human face (natural eyes with iris/pupil/catchlight, eyebrows,
//   skin shading & pores, knitted balaclava hem) behind lightly smoked curved ballistic shooting glasses
// - 512x512 stitched ripstop folded tactical parka/cargo trousers & 512x512 MOLLE Cordura plate carrier
//   with subdued HELIOS SEC patch, tactical rifle sling, collar placket, rear NVG battery counterweight
// - Seamless connected broad shoulders, articulated gloved hands with fingers, laced suede combat boots
// - Exact 2-bone analytical arm IK locking both hands to carbine, 2-bone knee-bending stride & crumple death pose.

import * as THREE from 'three';
import {
  ENEMY_STATE,
  computeHitFlinchPose,
  computeAlertTransitionPose,
  computeEnemyLightIntensity,
  computeWoundedLimpFactor,
  computeCombatBraceFactor,
  computeEnemyHeadScanYaw,
  computeEnemyBreathingPose,
  computeEnemyWoundStage,
  computeEnemyAntennaFlex,
  computeLowHpStaggerPose,
} from './enemyLogic.js';
import { getWindGust, isPositionIndoors } from '../level/livingWorld.js';
export { computeEnemyAntennaFlex };
import {
  createMuzzleFlashTexture,
  createTacticalFabricTexture,
  createPlateCarrierTexture,
  createRealisticHumanFaceTexture,
  createGunMetalTextures,
  createBodyWoundDecalTexture,
  createBloodPoolTexture,
  createCallsignPatchTexture,
  createSmokePuffTexture,
} from '../render/proceduralTextures.js';
import { createBeveledBoxGeometry } from '../level/bevelGeo.js';
import { createRoundContactShadowTexture, batchStaticLevelMeshes } from '../level/staticBatcher.js';

export function computeEnemyBreathVaporState(t = 0, ph, frozen = false, isAlive = true) {
  if (!isAlive) return { visible: false, opacity: 0, scale: 0.4, offsetZ: 0.13, offsetY: 0.015 };
  if (frozen) return { visible: true, opacity: 0.1, scale: 0.68, offsetZ: 0.155, offsetY: 0.008 };
  const c = ((((Number.isFinite(+ph) ? +ph : (+t || 0) * 1.45) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2));
  if (c < Math.PI) return { visible: false, opacity: 0, scale: 0.45, offsetZ: 0.13, offsetY: 0.012 };
  const u = (c - Math.PI) / Math.PI, op = +(Math.min(0.24, Math.sin(u * Math.PI) * 0.22)).toFixed(4);
  return { visible: op > 0.008, opacity: op, scale: +(0.52 + u * 0.62).toFixed(4), offsetZ: +(0.135 + u * 0.14).toFixed(4), offsetY: +(0.01 + u * 0.055).toFixed(4) };
}

const _m = (g, mt) => new THREE.Mesh(g, mt);
const _g = () => new THREE.Group();
const _bx = (...a) => new THREE.BoxGeometry(...a);
const _cy = (...a) => new THREE.CylinderGeometry(...a);
const _sm = (o) => new THREE.MeshStandardMaterial(o);
const _v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _tor = (...a) => new THREE.TorusGeometry(...a);
const _pl = (...a) => new THREE.PlaneGeometry(...a);
const _sp = (...a) => new THREE.SphereGeometry(...a);
const _tub = (...a) => new THREE.TubeGeometry(...a);
const _crv = (pts) => new THREE.CatmullRomCurve3(pts);

let sharedEnemyFlashTex = null;
let sharedEnemyShadowMat = null;
let sharedFabricTex = null;
let sharedCarrierTex = null;
let sharedFaceTex = null;
let sharedGunTex = null;
let sharedWoundMat = null;
let sharedBloodPoolMat = null;
let sharedCallsignMat = null;
let sharedGoggleScuffTex = null;
const sharedCallsignMats = new Map();

// R24 Pillar 4: Distinct per-guard Velcro IFF squad callsign variants (keeping 'S-07' on primary showcase guard!)
export const ENEMY_CALLSIGN_VARIANTS = ['S-07', 'S-04', 'S-11', 'S-09'];

// R48 Pillar 4: Deterministic ballistic vest Kevlar-dust / blood-spurt & lethal radio-squelch solver
export function computeBallisticImpactFeedback(hitZone = 'torso', remainingHp = 100) {
  const z = hitZone === 'head' || hitZone === 'limb' ? hitZone : 'torso';
  const hp = Number.isFinite(Number(remainingHp)) ? Number(remainingHp) : 0;
  const lethal = hp <= 0;
  return {
    dustBurstCount: z === 'torso' ? 6 : z === 'limb' ? 2 : 1,
    bloodSpurtCount: z === 'head' ? 8 : z === 'torso' ? 4 : 3,
    triggerDeathSquelch: lethal,
    squelchDelayMs: lethal ? (z === 'head' ? 75 : z === 'torso' ? 95 : 115) : 0,
  };
}

// R49 Pillar 4: Outdoor alpine-rain waterproof Gore-Tex roughness drop (matte indoors, 0.46 rain-slick outdoors!)
export function computeEnemyWetRoughness(baseRoughness = 0.82, rainIntensity = 1.0, isIndoors = false) {
  const base = Math.max(0.15, Math.min(1.0, Number.isFinite(Number(baseRoughness)) ? Number(baseRoughness) : 0.82));
  if (isIndoors) return Number(base.toFixed(4));
  const rain = Math.max(0, Math.min(1, Number.isFinite(Number(rainIntensity)) ? Number(rainIntensity) : 1.0));
  return Number(Math.max(0.28, base - rain * 0.36).toFixed(4));
}

export function resolveEnemyCallsign(agent) {
  const explicit = agent?.def?.callsign;
  if (typeof explicit === 'string' && explicit.trim()) return explicit.trim();
  const id = String(agent?.id || agent?.def?.id || '');
  if (!id || id === 'guard_courtyard_1' || agent?.seedOffset === 101) return 'S-07';
  const seed = Number(agent?.seedOffset);
  if (Number.isFinite(seed) && seed > 101 && (seed - 101) % 37 === 0) {
    return ENEMY_CALLSIGN_VARIANTS[Math.abs(Math.round((seed - 101) / 37)) % ENEMY_CALLSIGN_VARIANTS.length];
  }
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ENEMY_CALLSIGN_VARIANTS[Math.abs(h) % ENEMY_CALLSIGN_VARIANTS.length];
}

function getSharedCallsignMat(callsign = 'S-07') {
  if (!sharedCallsignMats.has(callsign)) {
    sharedCallsignMats.set(callsign, _sm({
      map: createCallsignPatchTexture(callsign),
      roughness: 0.88,
      metalness: 0.03,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }));
  }
  return sharedCallsignMats.get(callsign);
}

const UP_AXIS = _v3(0, 1, 0);

function ensureSharedAssets() {
  if (!sharedEnemyFlashTex) sharedEnemyFlashTex = createMuzzleFlashTexture();
  if (!sharedFabricTex) sharedFabricTex = createTacticalFabricTexture();
  if (!sharedCarrierTex) sharedCarrierTex = createPlateCarrierTexture();
  if (!sharedFaceTex) sharedFaceTex = createRealisticHumanFaceTexture();
  if (!sharedGunTex) sharedGunTex = createGunMetalTextures();
  if (!sharedGoggleScuffTex) {
    const s = 64, d = new Uint8Array(s * s * 4);
    for (let y = 0; y < s; y += 1) for (let x = 0; x < s; x += 1) {
      const i = (y * s + x) * 4;
      const scuff = Math.abs(((x * 3 + y * 5) % 29) - 14) < 1 || Math.abs(((x * 7 - y * 2 + 128) % 37) - 18) < 1;
      const rain = ((x * 11 + y * 13) % 19) < 3;
      const v = scuff ? 112 : rain ? 22 : 46 + (((x ^ y) & 7) * 3);
      d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255;
    }
    sharedGoggleScuffTex = new THREE.DataTexture(d, s, s, THREE.RGBAFormat);
    sharedGoggleScuffTex.wrapS = sharedGoggleScuffTex.wrapT = THREE.RepeatWrapping;
    sharedGoggleScuffTex.needsUpdate = true;
  }
  if (!sharedCallsignMat) {
    sharedCallsignMat = getSharedCallsignMat('S-07');
  }
  if (!sharedWoundMat) {
    sharedWoundMat = _sm({
      map: createBodyWoundDecalTexture(),
      transparent: true,
      roughness: 0.16, // wet glistening crimson blood!
      metalness: 0.08,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      side: THREE.DoubleSide,
    });
  }
  if (!sharedBloodPoolMat) {
    sharedBloodPoolMat = _sm({
      map: createBloodPoolTexture(),
      transparent: true,
      roughness: 0.06, // reflective liquid arterial blood pool catching moonlight!
      metalness: 0.16,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
  }
  if (!sharedEnemyShadowMat) {
    sharedEnemyShadowMat = new THREE.MeshBasicMaterial({
      map: createRoundContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.80,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
  }
}

function applyWetRimSheen(mat, rimColorHex = 0x628eb8, rimStrength = 0.13) {
  const rimCol = new THREE.Color(rimColorHex);
  mat.customProgramCacheKey = () => `wet_rim_${rimColorHex}_${rimStrength}`;
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `
        vec3 wetV = normalize(vViewPosition);
        float wetRim = pow(1.0 - clamp(abs(dot(normalize(normal), wetV)), 0.0, 1.0), 3.4);
        gl_FragColor.rgb += vec3(${rimCol.r.toFixed(3)}, ${rimCol.g.toFixed(3)}, ${rimCol.b.toFixed(3)}) * wetRim * ${rimStrength.toFixed(3)};
        #include <dithering_fragment>
      `
    );
  };
  return mat;
}

function createSculptedLathe(profile, radialSegs = 22, scaleX = 1, scaleZ = 1) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  if (scaleX !== 1 || scaleZ !== 1) {
    geo.scale(scaleX, 1, scaleZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function orientLimbSegment(obj, pStart, pEnd, poleDir, tmpDir, tmpX, tmpZ, tmpMat) {
  obj.position.copy(pStart);
  tmpDir.subVectors(pEnd, pStart).normalize();
  const yAxis = tmpDir.clone().negate();
  tmpX.crossVectors(yAxis, poleDir);
  if (tmpX.lengthSq() < 1e-5) {
    tmpX.set(1, 0, 0);
  } else {
    tmpX.normalize();
  }
  tmpZ.crossVectors(tmpX, yAxis).normalize();
  tmpMat.makeBasis(tmpX, yAxis, tmpZ);
  obj.quaternion.setFromRotationMatrix(tmpMat);
}

function solveTwoBoneElbow(shoulder, target, len1, len2, poleHint, outElbow, outHand) {
  const toTarget = _v3().subVectors(target, shoulder);
  const rawDist = toTarget.length();
  const minDist = Math.abs(len1 - len2) + 0.015;
  const maxDist = len1 + len2 - 0.008;
  const d = Math.max(minDist, Math.min(maxDist, rawDist));

  const dir = rawDist > 1e-5 ? toTarget.divideScalar(rawDist) : _v3(0, -1, 0);
  outHand.copy(shoulder).addScaledVector(dir, d);

  const cosAngle = Math.max(-1, Math.min(1, (len1 * len1 + d * d - len2 * len2) / (2 * len1 * d)));
  const along = len1 * cosAngle;
  const perpLen = Math.sqrt(Math.max(0, len1 * len1 - along * along));

  const bendDir = poleHint.clone().addScaledVector(dir, -poleHint.dot(dir));
  if (bendDir.lengthSq() < 1e-5) {
    bendDir.set(0, -1, 0);
  } else {
    bendDir.normalize();
  }

  outElbow.copy(shoulder).addScaledVector(dir, along).addScaledVector(bendDir, perpLen);
}

export class EnemyView {
  constructor(agent) {
    ensureSharedAssets();
    this.agent = agent;
    this.iffCallsign = resolveEnemyCallsign(agent);
    this._callsignMat = getSharedCallsignMat(this.iffCallsign);
    this.root = _g();
    this.bodyPivot = _g();
    this.root.add(this.bodyPivot);

    // Anatomical shoulder sockets embedded deeply inside broad muscular torso (zero floating gap!)
    this._vShoulderL = _v3(-0.186, 0.412, -0.004);
    this._vShoulderR = _v3(0.186, 0.412, -0.004);
    this._vGripR = _v3();
    this._vGripL = _v3();
    this._vElbowL = _v3();
    this._vElbowR = _v3();
    this._vHandL = _v3();
    this._vHandR = _v3();
    this._poleL = _v3(-0.55, -0.78, -0.28).normalize();
    this._poleR = _v3(0.55, -0.80, -0.28).normalize();
    this._tmpDir = _v3();
    this._tmpX = _v3();
    this._tmpZ = _v3();
    this._tmpMat = new THREE.Matrix4();
    this._upperArmLen = 0.285;
    this._foreArmLen = 0.275;

    // 512px Realistic Military Tactical Uniform PBR Materials (unified wet-rim program key so per-bone staticBatcher merges cleanly!)
    // R16 Pillar 4: Realistic roughness contrast — rain-dampened waterproof Gore-Tex upper shoulders/hood (0.46)
    // contrasting sharply against dry matte woven 1000D Cordura plate carrier (0.88)!
    this.jacketMat = applyWetRimSheen(
      _sm({
        color: 0x5c6a5b, // weathered olive-drab rain parka lower hem & forearms
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.030,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    this.jacketWetMat = this.jacketMat.clone();
    this.jacketWetMat.roughness = 0.46;
    this.jacketWetMat.metalness = 0.06;
    this.jacketWetMat.onBeforeCompile = this.jacketMat.onBeforeCompile;
    this.jacketWetMat.customProgramCacheKey = this.jacketMat.customProgramCacheKey;
    // R24 Pillar 4: Rain-soaked darkened upper-shoulder fabric sheen (shares jacketWetMat tier -> +0 DC!)
    this.shoulderRainSoakMat = this.jacketWetMat.clone();
    this.shoulderRainSoakMat.color.setHex(0x3b463d);
    this.shoulderRainSoakMat.onBeforeCompile = this.jacketMat.onBeforeCompile;
    this.shoulderRainSoakMat.customProgramCacheKey = this.jacketMat.customProgramCacheKey;
    this.patchWetMat = this.jacketWetMat.clone();
    this.patchWetMat.color.setHex(0x262b31);
    this.patchWetMat.onBeforeCompile = this.jacketMat.onBeforeCompile;
    this.patchWetMat.customProgramCacheKey = this.jacketMat.customProgramCacheKey;
    this.pantsMat = applyWetRimSheen(
      _sm({
        color: 0x424c56, // matte charcoal-slate combat trousers with woven folds
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.030,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    // R24 Pillar 4: Rain-darkened knee-seam trouser fabric welt contrast (shares pantsMat tier -> +0 DC!)
    this.kneeSeamWetMat = this.pantsMat.clone();
    this.kneeSeamWetMat.color.setHex(0x262f38);
    this.kneeSeamWetMat.onBeforeCompile = this.pantsMat.onBeforeCompile;
    this.kneeSeamWetMat.customProgramCacheKey = this.pantsMat.customProgramCacheKey;
    this.vestMat = applyWetRimSheen(
      _sm({
        color: 0xb0a084, // dry matte 1000D Cordura plate carrier (roughness 0.88 vs wet Gore-Tex 0.46!)
        map: sharedCarrierTex.map,
        bumpMap: sharedCarrierTex.bumpMap,
        bumpScale: 0.038,
        roughness: 0.88,
        metalness: 0.04,
      }),
      0x7aa4cc,
      0.12
    );
    this.pouchMat = applyWetRimSheen(
      _sm({
        color: 0x766852,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.026,
        roughness: 0.82,
        metalness: 0.05,
        emissiveIntensity: 0,
      }),
      0x7aa4cc,
      0.12
    );
    this.helmetMat = applyWetRimSheen(
      _sm({
        color: 0x4b554a, // R19 Pillar 1: rain-dampened ranger-olive ballistic helmet shell (0.38 wet rim glint!)
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.014,
        roughness: 0.38,
        metalness: 0.12,
      }),
      0x8ab4dc,
      0.18
    );
    this.gearMat = applyWetRimSheen(
      _sm({
        color: 0x262b31, // matte charcoal gloves, kneepads, webbing, gaiter
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.82,
        metalness: 0.05,
        emissiveIntensity: 0,
      }),
      0x7aa4cc,
      0.12
    );
    this.bootMat = applyWetRimSheen(
      _sm({
        color: 0x5c4f41, // weathered coyote-suede tactical boots
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    // R10 + R15 Pillar 4: Dusty sole rand & dark wet-mud boot rim / cuff weathering (shares fabric PBR bucket -> +0 DCs!)
    this.bootDustMat = applyWetRimSheen(
      _sm({
        color: 0x6c6152,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    this.bootMudMat = applyWetRimSheen(
      _sm({
        color: 0x2a2119,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.026,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    // R49 Pillar 4: Alpine clay/mud-splatter lower combat boot cuff band material (#3a3228, roughness 0.88, +0 Enemy DC!)
    this.bootMudCuffMat = this.bootMudMat.clone();
    this.bootMudCuffMat.color.setHex(0x3a3228);
    this.bootMudCuffMat.roughness = 0.88;
    this.bootMudCuffMat.emissiveIntensity = 0;
    this.bootMudCuffMat.onBeforeCompile = this.bootMudMat.onBeforeCompile;
    this.bootMudCuffMat.customProgramCacheKey = this.bootMudMat.customProgramCacheKey;
    // R20 Pillar 4: Deep matte-vulcanized outsole tread-lug rubber contrast rim (shares fabric PBR bucket -> +0 extra DCs!)
    this.bootLugMat = applyWetRimSheen(
      _sm({
        color: 0x0a0d11,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.030,
        roughness: 0.82,
        metalness: 0.05,
        emissiveIntensity: 0,
      }),
      0x7aa4cc,
      0.12
    );
    // R28 Pillar 4: Metallic-contrast boot lace-hook eyelet studs (shares fabric PBR bucket -> +0 extra DCs!)
    this.bootEyeletMat = applyWetRimSheen(
      _sm({
        color: 0x8e9aa6,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    // R21 Pillar 4: Dark matte carbon-knuckle armor material (shares fabric PBR bucket -> +0 extra DCs!)
    this.gloveKnuckleMat = applyWetRimSheen(
      _sm({
        color: 0x141a22,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.028,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    // R17 Pillar 4: Weathered wet-concrete knee-pad scuff grime (shares fabric PBR bucket -> +0 extra DCs!)
    this.kneeScuffMat = applyWetRimSheen(
      _sm({
        color: 0x5c6260,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.028,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    // 512px UV-mapped painted human face + knitted balaclava head material with damp rainy-night roughness map!
    this.headFaceMat = applyWetRimSheen(
      _sm({
        color: 0xffffff,
        map: sharedFaceTex.map,
        roughnessMap: sharedFaceTex.roughnessMap,
        bumpMap: sharedFaceTex.bumpMap,
        bumpScale: 0.018,
        roughness: 0.82,
        metalness: 0.04,
      }),
      0x749cc4,
      0.09
    );
    // R14 + R22 Pillar 4: Dark-smoked anti-fog polycarbonate ballistic protective goggles
    // (sharper wet-rain rim sheen & micro-scuff lens roughness/bump contrast without brightening shadowed face!)
    this.goggleMat = applyWetRimSheen(
      _sm({
        color: 0x131e29,
        roughnessMap: sharedGoggleScuffTex,
        bumpMap: sharedGoggleScuffTex,
        bumpScale: 0.004,
        roughness: 0.14,
        metalness: 0.15,
        transparent: true,
        opacity: 0.74,
        depthWrite: false,
      }),
      0x9bc4e8,
      0.30
    );
    // R17 Pillar 4: Enhanced brushed titanium chest-rig buckle metallic specular contrast (+0 extra DCs!)
    this.metalAccentMat = _sm({
      color: 0x9aa9b8,
      roughness: 0.24,
      metalness: 0.90,
      emissiveIntensity: 0,
    });
    this.gunMat = _sm({
      color: 0x343d48,
      map: sharedGunTex.map,
      roughnessMap: sharedGunTex.roughnessMap,
      bumpMap: sharedGunTex.bumpMap,
      bumpScale: 0.015,
      roughness: 0.40,
      metalness: 0.74,
    });
    this.strobeMat = _sm({
      color: 0x52d6b0,
      emissive: 0x27a882,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.2,
    });
    // R04: Realistic dark-emerald/teal Anti-Reflective (AR) multi-coated NVG objective lens glass (NOT glowing LED!)
    this.nvgLensMat = _sm({
      color: 0x0b3a33,
      emissive: 0x051e1a,
      emissiveIntensity: 0.20,
      roughness: 0.06,
      metalness: 0.72,
    });
    this.strobeMat.userData.dynamicMat = true;
    this.vestMat.userData.dynamicMat = true;

    this.pelvisGroup = _g();
    this.pelvisGroup.position.set(0, 0.89, 0);
    this.bodyPivot.add(this.pelvisGroup);

    this.upperBodyPivot = _g();
    this.upperBodyPivot.position.set(0, 0.04, 0);
    this.pelvisGroup.add(this.upperBodyPivot);

    this._buildPelvis();
    this._buildTorsoAndVest();
    this._buildHeadAndHelmet();
    this._buildArticulatedLegs();
    this._buildWeaponAndIkArms();

    const shadowGeo = _pl(1.24, 1.24);
    shadowGeo.rotateX(-Math.PI / 2);
    this.contactShadow = _m(shadowGeo, sharedEnemyShadowMat);
    this.contactShadow.position.set(0, 0.018, 0);
    this.contactShadow.renderOrder = 2;
    this.contactShadow.userData.skipReflection = true;
    this.root.add(this.contactShadow);

    // Iter 7 & 9: Pooled body-attached bullet-hole & blood-stain decals (move WITH the guard's bones!)
    // + R15 Pillar 4: Progressive HP-coupled arterial wound & wet blood-spatter decals on plate-carrier & shoulder!
    const woundGeo = _pl(0.22, 0.26);
    this.woundPool = [];
    this._nextWoundIdx = 0;
    for (let i = 0; i < 16; i += 1) {
      const wMesh = _m(woundGeo, sharedWoundMat);
      wMesh.visible = false;
      wMesh.renderOrder = 4;
      this.woundPool.push(wMesh);
    }

    const torsoWoundSpecs = [
      { name: 'enemy_wound_chest', pos: [-0.055, 0.305, 0.172], rot: [-0.05, 0.0, 0.22], sc: 0.90 },
      { name: 'enemy_wound_shoulder', pos: [0.128, 0.408, 0.132], rot: [-0.08, 0.38, -0.35], sc: 0.82 },
      { name: 'enemy_wound_vest_low', pos: [0.068, 0.195, 0.175], rot: [-0.04, 0.0, 0.48], sc: 0.96 },
    ];
    this.torsoWoundDecals = torsoWoundSpecs.map((ws) => {
      const m = _m(woundGeo, sharedWoundMat);
      m.name = ws.name;
      m.position.set(ws.pos[0], ws.pos[1], ws.pos[2]);
      m.rotation.set(ws.rot[0], ws.rot[1], ws.rot[2]);
      m.scale.setScalar(ws.sc);
      m.visible = false;
      m.renderOrder = 4;
      m.userData.skipReflection = true;
      this.upperBodyPivot.add(m);
      return m;
    });

    const poolGeo = _pl(1.55, 1.55);
    poolGeo.rotateX(-Math.PI / 2);
    this.bloodPool = _m(poolGeo, sharedBloodPoolMat);
    this.bloodPool.position.set(-0.08, 0.025, -0.58);
    this.bloodPool.scale.setScalar(0.05);
    this.bloodPool.visible = false;
    this.bloodPool.renderOrder = 3;
    this.bloodPool.userData.skipReflection = true;
    this.root.add(this.bloodPool);
    this._bloodPoolProgress = 0;
    this._lastSyncTime = 0;

    // Iter 10 & R03: Physical kinetic pain hit-flinch & post-hit heavy breathing recovery state
    this._flinchTimer = 0;
    this._flinchPart = 'torso';
    this._flinchSide = 0;
    this._hitRecoveryTimer = 0;
    this._wasLightOn = false;

    // Micro sub-meshes skipped during low-res PlanarReflectionPass (zero visual impact in puddles, saves reflection DCs!)
    this.reflectionHideMeshes = [
      this.whipAntennaPivot,
      this.weaponLightCone,
      this.contactShadow,
      this.bloodPool,
      this._callsignFace,
      this._callsignFaceR,
      this._helmetIffFace,
      ...(this.torsoWoundDecals || []),
      ...(this._reflHideHead || []),
    ].filter(Boolean);
  }

  _buildPelvis() {
    const pelvisStatic = _g();

    const hipsGeo = createSculptedLathe(
      [
        [0.148, -0.10],
        [0.164, -0.02],
        [0.170, 0.05],
        [0.156, 0.11],
      ],
      22,
      1.18,
      0.86
    );
    const hips = _m(hipsGeo, this.pantsMat);
    hips.castShadow = true;

    const parkaHemGeo = createSculptedLathe(
      [
        [0.174, -0.06],
        [0.170, 0.00],
        [0.164, 0.06],
        [0.156, 0.10],
      ],
      22,
      1.22,
      0.88
    );
    const parkaHem = _m(parkaHemGeo, this.jacketMat);
    parkaHem.castShadow = true;

    const beltGeo = createSculptedLathe(
      [
        [0.166, 0.038],
        [0.175, 0.048],
        [0.175, 0.098],
        [0.166, 0.108],
      ],
      22,
      1.22,
      0.88
    );
    const belt = _m(beltGeo, this.gearMat);
    belt.castShadow = true;
    const buckle = _m(createBeveledBoxGeometry(0.072, 0.054, 0.030, 0.007, 1), this.metalAccentMat);
    buckle.position.set(0, 0.072, 0.150);

    // R37 Pillar 4: Right-front tactical belt matte-aluminum D-shape utility carabiner clip (spring gate + webbing loop, +0 Enemy DC!)
    const caraGrp = _g(), caraArc = _tor(0.013, 0.0036, 5, 8, Math.PI);
    caraGrp.position.set(0.132, 0.072, 0.132); caraGrp.rotation.y = 0.62;
    for (const [g, mt, x, y, z, rz = 0] of [
      [_bx(0.018, 0.050, 0.014), this.gearMat, 0, 0.002, 0],
      [_bx(0.018, 0.014, 0.018), this.gearMat, 0, -0.024, 0.008],
      [_cy(0.0036, 0.0036, 0.052, 6), this.metalAccentMat, -0.012, -0.054, 0.012],
      [caraArc, this.metalAccentMat, 0.001, -0.028, 0.012],
      [caraArc, this.metalAccentMat, 0.001, -0.080, 0.012, Math.PI],
      [_cy(0.0028, 0.0028, 0.046, 6), this.metalAccentMat, 0.0135, -0.054, 0.012, 0.08],
    ]) { const m = _m(g, mt); m.position.set(x, y, z); if (rz) m.rotation.z = rz; caraGrp.add(m); }
    pelvisStatic.add(caraGrp);
    this._beltCarabinerBuilt = true;

    const sidePouchL = _m(createBeveledBoxGeometry(0.068, 0.125, 0.115, 0.014, 1), this.pouchMat);
    sidePouchL.position.set(-0.212, 0.035, 0.01);
    // R12 Pillar 4: Compact dark-nylon left-hip multitool & pistol-mag dual pouch (merged into pelvisStatic -> 0 extra DCs!)
    const dualHipGrp = _g();
    dualHipGrp.position.set(-0.186, 0.048, 0.098);
    dualHipGrp.rotation.y = -0.54;
    const dualBack = _m(createBeveledBoxGeometry(0.092, 0.114, 0.018, 0.004, 1), this.gearMat);
    const pistolMagPouch = _m(createBeveledBoxGeometry(0.040, 0.110, 0.034, 0.006, 1), this.gearMat);
    pistolMagPouch.position.set(-0.022, -0.002, 0.020);
    const pistolMagFlap = _m(createBeveledBoxGeometry(0.042, 0.044, 0.038, 0.005, 1), this.gearMat);
    pistolMagFlap.position.set(-0.022, 0.034, 0.022);
    const pistolMagTab = _m(_bx(0.016, 0.022, 0.008), this.pouchMat);
    pistolMagTab.position.set(-0.022, 0.006, 0.042);
    const pistolMagFloor = _m(_bx(0.028, 0.014, 0.024), this.metalAccentMat);
    pistolMagFloor.position.set(-0.022, 0.056, 0.018);
    const toolPouch = _m(createBeveledBoxGeometry(0.038, 0.098, 0.032, 0.006, 1), this.gearMat);
    toolPouch.position.set(0.022, -0.006, 0.018);
    const toolFlap = _m(createBeveledBoxGeometry(0.040, 0.038, 0.035, 0.005, 1), this.gearMat);
    toolFlap.position.set(0.022, 0.028, 0.020);
    const toolSnap = _m(_cy(0.0055, 0.0055, 0.006, 8), this.metalAccentMat);
    toolSnap.rotation.x = Math.PI / 2;
    toolSnap.position.set(0.022, 0.014, 0.039);
    dualHipGrp.add(dualBack, pistolMagPouch, pistolMagFlap, pistolMagTab, pistolMagFloor, toolPouch, toolFlap, toolSnap);
    pelvisStatic.add(dualHipGrp);
    const sidePouchR = _m(createBeveledBoxGeometry(0.064, 0.120, 0.105, 0.014, 1), this.gearMat);
    sidePouchR.position.set(0.212, 0.030, -0.01);
    // R07 Pillar 5: Compact rear-hip IFAK trauma pouch with subtle low-vis dark-red medical cross emblem (0 extra DCs!)
    const medPouch = _m(createBeveledBoxGeometry(0.148, 0.114, 0.082, 0.016, 1), this.pouchMat);
    medPouch.position.set(0.082, 0.052, -0.156);
    const ifakVelcro = _m(_bx(0.062, 0.056, 0.008), this.gearMat);
    ifakVelcro.position.set(0.082, 0.054, -0.196);
    const ifakPullTab = _m(createBeveledBoxGeometry(0.018, 0.062, 0.022, 0.003, 1), this.gearMat);
    ifakPullTab.position.set(0.158, 0.052, -0.162);
    // Low-vis muted dark-red medical cross sharing exact fabric PBR/wet-rim key -> merges into pelvisStatic batch (0 extra DCs!)
    const ifakCrossMat = applyWetRimSheen(
      _sm({
        color: 0x822220,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.026,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    const crossH = _m(_bx(0.038, 0.011, 0.006), ifakCrossMat);
    crossH.position.set(0.082, 0.054, -0.201);
    const crossV = _m(_bx(0.011, 0.038, 0.006), ifakCrossMat);
    crossV.position.set(0.082, 0.054, -0.201);
    // R32 Pillar 4: High-visibility matte-red rip-away IFAK nylon pull-tab webbing loop handle (roughness 0.84, emissive 0, +0 Enemy DC!)
    const ifakPullMat = applyWetRimSheen(
      _sm({
        color: 0xb8241e,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.026,
        roughness: 0.84,
        metalness: 0.04,
        emissive: 0x000000,
        emissiveIntensity: 0,
      }),
      0x7aa4cc,
      0.12
    );
    const ifakRedLoop = _m(_tor(0.025, 0.0060, 5, 10, Math.PI), ifakPullMat);
    ifakRedLoop.position.set(0.082, 0.108, -0.168);
    const ifakRedHandle = _m(createBeveledBoxGeometry(0.044, 0.018, 0.014, 0.003, 1), ifakPullMat);
    ifakRedHandle.position.set(0.082, 0.132, -0.172);
    const ifakRedSideTab = _m(_bx(0.016, 0.044, 0.012), ifakPullMat);
    ifakRedSideTab.position.set(0.162, 0.052, -0.172);
    this._ifakRedPullTabBuilt = true;
    // R34 Pillar 4: Rear-Belt Twin Unlit Tactical Chem-Light Bundle (emissiveIntensity: 0, +0 Enemy DC!)
    const mkChemMat = (hex) => {
      const m = this.gearMat.clone();
      m.color.setHex(hex);
      m.emissive.setHex(0x000000);
      m.emissiveIntensity = 0;
      m.onBeforeCompile = this.gearMat.onBeforeCompile;
      m.customProgramCacheKey = this.gearMat.customProgramCacheKey;
      return m;
    };
    const chemTubeG = _cy(0.0072, 0.0072, 0.118, 6), chemEyeG = _tor(0.0056, 0.0020, 4, 6);
    for (const [cx, hex] of [[-0.024, 0x4b5c34], [-0.008, 0x8c6828]]) {
      const cm = mkChemMat(hex);
      const st = _m(chemTubeG, cm); st.position.set(cx, 0.026, -0.176);
      const ey = _m(chemEyeG, cm); ey.position.set(cx, 0.088, -0.176);
      pelvisStatic.add(st, ey);
    }
    for (const by of [0.004, 0.052]) {
      const bd = _m(_bx(0.036, 0.011, 0.022), this.gearMat); bd.position.set(-0.016, by, -0.175);
      pelvisStatic.add(bd);
    }
    this._chemLightBundleBuilt = true;
    pelvisStatic.add(ifakVelcro, ifakPullTab, crossH, crossV, ifakRedLoop, ifakRedHandle, ifakRedSideTab);

    // R18 Pillar 4: Battle-Belt Stiff-Mouth Olive/Charcoal Cordura Tactical Dump Pouch (rear-left hip, zero holster/pouch overlap, +0 DC!)
    const dumpBagGeo = createSculptedLathe(
      [
        [0.022, -0.145],
        [0.068, -0.135],
        [0.080, -0.082],
        [0.076, -0.018],
        [0.068, 0.026],
        [0.056, 0.044],
      ],
      16,
      1.14,
      0.78
    );
    const dumpBag = _m(dumpBagGeo, this.pouchMat);
    dumpBag.position.set(-0.106, -0.014, -0.178);
    dumpBag.rotation.x = 0.08;
    const dumpThroat = _m(_cy(0.055, 0.064, 0.042, 14), this.gearMat);
    dumpThroat.scale.set(1.10, 1.0, 0.74);
    dumpThroat.position.set(-0.106, 0.026, -0.175);
    const dumpRim = _m(_tor(0.064, 0.0095, 6, 16), this.gearMat);
    dumpRim.rotation.x = Math.PI / 2 + 0.08;
    dumpRim.scale.set(1.14, 0.78, 1);
    dumpRim.position.set(-0.106, 0.026, -0.174);
    const dumpDrawcord = _m(_tor(0.056, 0.0038, 5, 14), this.pouchMat);
    dumpDrawcord.rotation.x = Math.PI / 2 + 0.08;
    dumpDrawcord.scale.set(1.12, 0.76, 1);
    dumpDrawcord.position.set(-0.106, 0.036, -0.174);
    const dumpCordLock = _m(_cy(0.009, 0.009, 0.020, 8), this.metalAccentMat);
    dumpCordLock.position.set(-0.106, 0.036, -0.224);
    const dumpGrommet = _m(_tor(0.0085, 0.0025, 5, 10), this.metalAccentMat);
    dumpGrommet.rotation.x = Math.PI / 2;
    dumpGrommet.position.set(-0.106, -0.156, -0.188);
    const dumpBeltTab = _m(createBeveledBoxGeometry(0.092, 0.068, 0.028, 0.005, 1), this.gearMat);
    dumpBeltTab.position.set(-0.106, 0.064, -0.158);
    // R42 Pillar 4: Reinforced stiffened roll-mouth drawstring collar rim & trailing elastic cinch toggle (+0 Enemy DC!)
    const dumpCollarBand = _m(_cy(0.062, 0.066, 0.018, 12, 1, true), this.gearMat);
    dumpCollarBand.scale.set(1.13, 1.0, 0.77);
    dumpCollarBand.rotation.x = 0.08;
    dumpCollarBand.position.set(-0.106, 0.031, -0.174);
    const dumpCinchToggle = _m(_cy(0.0046, 0.0046, 0.015, 6), this.gearMat);
    dumpCinchToggle.rotation.z = Math.PI / 2;
    dumpCinchToggle.position.set(-0.106, 0.034, -0.228);
    const dumpCinchTailL = _m(_cy(0.0019, 0.0019, 0.026, 4), this.pouchMat);
    dumpCinchTailL.position.set(-0.111, 0.021, -0.227); dumpCinchTailL.rotation.z = 0.18;
    const dumpCinchTailR = _m(_cy(0.0019, 0.0019, 0.026, 4), this.pouchMat);
    dumpCinchTailR.position.set(-0.101, 0.021, -0.227); dumpCinchTailR.rotation.z = -0.18;
    this._battleBeltDumpPouchBuilt = true;
    this._dumpPouchDrawstringBuilt = true;

    pelvisStatic.add(
      hips, parkaHem, belt, buckle, sidePouchL, sidePouchR, medPouch,
      dumpBag, dumpThroat, dumpRim, dumpDrawcord, dumpCordLock, dumpGrommet, dumpBeltTab,
      dumpCollarBand, dumpCinchToggle, dumpCinchTailL, dumpCinchTailR
    );
    this._unifyLimbFabricShadow(pelvisStatic);
    batchStaticLevelMeshes(pelvisStatic, []);
    this.pelvisGroup.add(pelvisStatic);
  }

  _unifyLimbFabricShadow(grp) {
    grp.traverse((o) => {
      if (o.isMesh && o.material && !o.material.userData?.noShadow && o.material !== this.metalAccentMat && o.material !== this.gunMat && o.material !== this.nvgLensMat) {
        o.castShadow = true;
      }
    });
  }

  _buildTorsoAndVest() {
    const torsoStatic = _g();

    // Sculpted athletic upper torso with natural jacket storm collar & lapel fold
    const torsoGeo = createSculptedLathe(
      [
        [0.154, -0.03],
        [0.150, 0.07],
        [0.168, 0.20],
        [0.188, 0.34],
        [0.186, 0.425],
        [0.146, 0.485],
        [0.080, 0.535],
        [0.074, 0.578],
      ],
      26,
      1.26,
      0.84
    );
    const torso = _m(torsoGeo, this.jacketWetMat);
    torso.castShadow = true;

    // Seamless rain-soaked trapezius shoulder yoke enclosing shoulder joints completely (R24 darkened rain-wet shoulder cap -> +0 DC!)
    const shoulderYoke = _m(_cy(0.084, 0.084, 0.36, 20), this.shoulderRainSoakMat);
    shoulderYoke.rotation.z = Math.PI / 2;
    shoulderYoke.scale.set(1.0, 1.0, 1.15);
    shoulderYoke.position.set(0, 0.412, -0.004);
    shoulderYoke.castShadow = true;
    this._rainSoakedShoulderBuilt = true;
    // R41 Pillar 4: Waterproof Gore-Tex outer raglan shoulder rain-sheen tape seam (clear of plate-carrier shoulder pads, +0 Enemy DC!)
    for (const sx of [-1, 1]) {
      const seam = _m(_tub(_crv([_v3(sx * 0.168, 0.454, -0.064), _v3(sx * 0.176, 0.478, 0), _v3(sx * 0.168, 0.454, 0.064)]), 6, 0.0038, 4, false), this.gearMat);
      torsoStatic.add(seam);
    }
    this._shoulderSeamTapeBuilt = true;

    // Rolled storm-parka collar lip, front waterproof chest-pocket zippers & rear bunched storm hood!
    const collarRim = _m(_tor(0.076, 0.014, 10, 22), this.jacketWetMat);
    collarRim.rotation.x = Math.PI / 2 + 0.12;
    collarRim.scale.set(1.12, 0.92, 1);
    collarRim.position.set(0, 0.562, 0.008);
    collarRim.castShadow = true;
    // R45 Pillar 4: Sculpted tactical ripstop ballistic soft-armor collar / neck-gaiter fold (zero face/chin clip, +0 Enemy DC!)
    const balCollar = _g(); balCollar.name = 'enemy_ballistic_neck_collar';
    const bArmorArc = _m(_tub(_crv([
      _v3(-0.072, 0.526, 0.056), _v3(-0.092, 0.542, 0.002), _v3(-0.076, 0.548, -0.064),
      _v3(0, 0.550, -0.088), _v3(0.076, 0.548, -0.064), _v3(0.092, 0.542, 0.002), _v3(0.072, 0.526, 0.056),
    ]), 12, 0.015, 6, false), this.vestMat);
    const bGaiterFold = _m(_tor(0.067, 0.011, 6, 16), this.pouchMat);
    bGaiterFold.rotation.x = Math.PI / 2 + 0.14; bGaiterFold.scale.set(1.06, 0.94, 1); bGaiterFold.position.set(0, 0.542, 0.008);
    const bTabFront = _m(_bx(0.044, 0.018, 0.010), this.gearMat);
    bTabFront.position.set(0, 0.524, 0.072); bTabFront.rotation.x = -0.24;
    balCollar.add(bArmorArc, bGaiterFold, bTabFront);
    torsoStatic.add(balCollar);
    this._ballisticNeckCollarBuilt = true;

    // R03: Waterproof rubberized storm-parka chest pocket zipper seams & metallic zipper pulls flanking upper chest!
    for (const sx of [-1, 1]) {
      const zipWelt = _m(createBeveledBoxGeometry(0.012, 0.105, 0.008, 0.002, 1), this.gearMat);
      zipWelt.position.set(sx * 0.168, 0.378, 0.126);
      zipWelt.rotation.y = sx * 0.42;
      zipWelt.rotation.z = -sx * 0.14;
      const zipTeeth = _m(_bx(0.0035, 0.095, 0.009), this.metalAccentMat);
      zipTeeth.position.set(sx * 0.168, 0.378, 0.128);
      zipTeeth.rotation.y = sx * 0.42;
      zipTeeth.rotation.z = -sx * 0.14;
      const zipPull = _m(createBeveledBoxGeometry(0.008, 0.018, 0.006, 0.001, 1), this.metalAccentMat);
      zipPull.position.set(sx * 0.162, 0.420, 0.135);
      zipPull.rotation.y = sx * 0.42;
      torsoStatic.add(zipWelt, zipTeeth, zipPull);
    }
    // Front central waterproof storm-flap zipper placket peaking above plate carrier
    const placket = _m(createBeveledBoxGeometry(0.028, 0.125, 0.012, 0.003, 1), this.jacketWetMat);
    placket.position.set(0, 0.490, 0.096);
    placket.rotation.x = -0.34;
    const collarZip = _m(_bx(0.005, 0.115, 0.014), this.gearMat);
    collarZip.position.set(0.010, 0.490, 0.098);
    collarZip.rotation.x = -0.34;
    torsoStatic.add(placket, collarZip);

    // R03 + R16: Bunched & folded rain-dampened Gore-Tex waterproof storm hood stowed organically behind parka collar!
    const hoodOuterCurve = _crv([
      _v3(-0.105, 0.512, -0.042),
      _v3(-0.072, 0.520, -0.118),
      _v3(0.0, 0.514, -0.142),
      _v3(0.072, 0.520, -0.118),
      _v3(0.105, 0.512, -0.042),
    ]);
    const hoodOuterRoll = _m(_tub(hoodOuterCurve, 18, 0.036, 10, false), this.jacketWetMat);
    hoodOuterRoll.scale.set(1.0, 0.78, 1.0);
    hoodOuterRoll.position.y = 0.112;
    const hoodInnerCurve = _crv([
      _v3(-0.082, 0.488, -0.088),
      _v3(-0.036, 0.482, -0.146),
      _v3(0.036, 0.482, -0.146),
      _v3(0.082, 0.488, -0.088),
    ]);
    const hoodLowerFold = _m(_tub(hoodInnerCurve, 14, 0.028, 8, false), this.jacketWetMat);
    const hoodCreaseSeam = _m(_tub(hoodInnerCurve, 14, 0.006, 6, false), this.gearMat);
    hoodCreaseSeam.position.set(0, 0.018, -0.012);
    const hoodToggle = _m(_cy(0.008, 0.008, 0.020, 8), this.gearMat);
    hoodToggle.rotation.z = Math.PI / 2;
    hoodToggle.position.set(0, 0.502, -0.166);
    torsoStatic.add(hoodOuterRoll, hoodLowerFold, hoodCreaseSeam, hoodToggle);

    // Contrasting 512px MOLLE Cordura JPC Plate Carrier (front plate shows MOLLE webbing & HELIOS SEC patch!)
    const frontPlate = _m(createBeveledBoxGeometry(0.288, 0.335, 0.058, 0.022, 0.34), this.vestMat);
    frontPlate.position.set(0, 0.275, 0.138);
    frontPlate.rotation.x = -0.05;
    frontPlate.castShadow = true;

    const backPlate = _m(createBeveledBoxGeometry(0.288, 0.335, 0.058, 0.022, 0.34), this.vestMat);
    backPlate.position.set(0, 0.28, -0.136);
    backPlate.rotation.x = 0.04;

    // Sculpted 3D curved TubeGeometry 2-point tactical rifle sling draping organically over right shoulder & across chest!
    const slingCurve = _crv([
      _v3(0.098, 0.34, -0.168),
      _v3(0.138, 0.455, -0.122),
      _v3(0.146, 0.494, 0.012),
      _v3(0.138, 0.432, 0.145),
      _v3(0.105, 0.348, 0.178),
      _v3(0.022, 0.258, 0.186),
      _v3(-0.088, 0.214, 0.176),
      _v3(-0.212, 0.195, 0.068),
      _v3(-0.185, 0.215, -0.118),
      _v3(-0.095, 0.238, -0.168),
    ]);
    const slingGeo = _tub(slingCurve, 34, 0.014, 8, false);
    const sling = _m(slingGeo, this.gearMat);
    // Anodized steel tri-glide sling adjuster buckle & quick-pull cinch tab on chest sling
    const slingTriglide = _m(createBeveledBoxGeometry(0.036, 0.022, 0.016, 0.003, 1), this.metalAccentMat);
    slingTriglide.position.set(0.095, 0.335, 0.186);
    slingTriglide.rotation.z = -0.68;
    const slingPullTab = _m(createBeveledBoxGeometry(0.016, 0.044, 0.010, 0.002, 1), this.pouchMat);
    slingPullTab.position.set(0.065, 0.305, 0.192);
    slingPullTab.rotation.z = -0.68;
    // Lower chest curved sling hanger arc dipping forward cleanly toward the carbine receiver/forend!
    const frontLeadCurve = _crv([
      _v3(0.105, 0.348, 0.178),
      _v3(0.115, 0.295, 0.228),
      _v3(0.072, 0.275, 0.244),
      _v3(0.012, 0.268, 0.212),
    ]);
    const frontSlingLead = _m(_tub(frontLeadCurve, 14, 0.0105, 6, false), this.gearMat);
    const slingDRing = _m(_tor(0.014, 0.0035, 8, 16), this.metalAccentMat);
    slingDRing.position.set(0.072, 0.275, 0.245);
    torsoStatic.add(slingTriglide, slingPullTab, frontSlingLead, slingDRing);

    for (const sx of [-1, 1]) {
      const cummerbund = _m(createBeveledBoxGeometry(0.048, 0.145, 0.252, 0.012, 1), this.pouchMat);
      cummerbund.position.set(sx * 0.204, 0.185, 0);
      const strap = _m(createBeveledBoxGeometry(0.072, 0.054, 0.278, 0.014, 1), this.pouchMat);
      strap.position.set(sx * 0.122, 0.464, 0);
      strap.rotation.z = -sx * 0.22;
      // R09 Pillar 4: Matte-polymer ROC quick-release shoulder buckle + quick-pull paracord tab (0 extra DCs!)
      const rocBody = _m(_bx(0.054, 0.024, 0.068), this.gearMat);
      rocBody.position.set(sx * 0.122, 0.446, 0.118);
      rocBody.rotation.set(0.46, 0, -sx * 0.16);
      const rocSlide = _m(_bx(0.036, 0.010, 0.048), this.pouchMat);
      rocSlide.position.set(sx * 0.122, 0.454, 0.124);
      rocSlide.rotation.set(0.46, 0, -sx * 0.16);
      // R17 Pillar 4: Brushed titanium quick-release latch bar & chest D-ring clip on ROC shoulder buckles (+0 DCs!)
      const rocTiBar = _m(_bx(0.046, 0.008, 0.016), this.metalAccentMat);
      rocTiBar.position.set(sx * 0.122, 0.458, 0.132);
      rocTiBar.rotation.set(0.46, 0, -sx * 0.16);
      const rocCord = _m(_bx(0.012, 0.026, 0.010), this.gearMat);
      rocCord.position.set(sx * 0.146, 0.432, 0.136);
      rocCord.rotation.z = sx * 0.35;
      // R29 Pillar 4: Low-profile MOLLE cummerbund side utility/mag pouches along left & right rib flanks (+0 Enemy DC!)
      const cSidePouch = _m(createBeveledBoxGeometry(0.042, 0.116, 0.128, 0.008, 1), this.pouchMat);
      cSidePouch.position.set(sx * 0.236, 0.184, 0.012);
      const cSideFlap = _m(createBeveledBoxGeometry(0.045, 0.042, 0.130, 0.006, 1), this.gearMat);
      cSideFlap.position.set(sx * 0.237, 0.222, 0.012);
      const cMolle1 = _m(_bx(0.005, 0.014, 0.118), this.gearMat);
      cMolle1.position.set(sx * 0.257, 0.166, 0.012);
      const cMolle2 = _m(_bx(0.005, 0.014, 0.118), this.gearMat);
      cMolle2.position.set(sx * 0.257, 0.192, 0.012);
      const cPullTab = _m(_bx(0.008, 0.022, 0.018), this.bootLugMat);
      cPullTab.position.set(sx * 0.258, 0.196, 0.012);
      // R31 Pillar 4: Plate-Carrier Dual Shoulder Polymer D-Rings mounted cleanly on left & right front shoulder straps (+0 Enemy DC!)
      const dRingLoop = _m(_bx(0.026, 0.009, 0.020), this.pouchMat);
      dRingLoop.position.set(sx * 0.120, 0.486, 0.068);
      dRingLoop.rotation.set(0.26, 0, -sx * 0.20);
      const dRingBar = _m(_bx(0.024, 0.0052, 0.0052), this.gearMat);
      dRingBar.position.set(sx * 0.120, 0.489, 0.076);
      dRingBar.rotation.set(0.26, 0, -sx * 0.20);
      const dRingArc = _m(_tor(0.0115, 0.0030, 5, 10, Math.PI), this.gearMat);
      dRingArc.position.set(sx * 0.120, 0.486, 0.079);
      dRingArc.rotation.set(-1.28, 0, -sx * 0.20);
      torsoStatic.add(cummerbund, strap, rocBody, rocSlide, rocTiBar, rocCord, cSidePouch, cSideFlap, cMolle1, cMolle2, cPullTab, dRingLoop, dRingBar, dRingArc);
    }
    this._cummerbundSidePouchesBuilt = true;
    this._shoulderDRingsBuilt = true;

    // R09 Pillar 4: 2 horizontally tucked unlit matte green/IR chemical lightsticks in elastic Velcro chest-admin loops (0 extra DCs!)
    const chemGreenMat = applyWetRimSheen(
      _sm({
        color: 0x3b6646,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    const chemIrMat = applyWetRimSheen(
      _sm({
        color: 0x2b362e,
        map: sharedFabricTex.map,
        bumpMap: sharedFabricTex.bumpMap,
        bumpScale: 0.022,
        roughness: 0.82,
        metalness: 0.05,
      }),
      0x7aa4cc,
      0.12
    );
    const chemPatch = _m(_bx(0.118, 0.054, 0.008), this.gearMat);
    chemPatch.position.set(0.020, 0.386, 0.168);
    chemPatch.rotation.x = -0.05;
    torsoStatic.add(chemPatch);
    const chemGeo = _cy(0.0068, 0.0068, 0.106, 6);
    chemGeo.rotateZ(Math.PI / 2);
    for (const [cy, cMat] of [[0.398, chemGreenMat], [0.374, chemIrMat]]) {
      const stick = _m(chemGeo, cMat);
      stick.position.set(0.020, cy, 0.175);
      torsoStatic.add(stick);
      for (const lx of [-0.012, 0.052]) {
        const loop = _m(_bx(0.014, 0.018, 0.016), this.gearMat);
        loop.position.set(lx, cy, 0.175);
        torsoStatic.add(loop);
      }
    }
    // R39 Pillar 4: Crye JPC chest admin-pouch dual heat-shrink paracord zipper pull loops (+0 Enemy DC!)
    const adminWelt = _m(_bx(0.096, 0.007, 0.007), this.gearMat);
    adminWelt.position.set(0.022, 0.352, 0.167);
    torsoStatic.add(adminWelt);
    const zipLoopGeo = _tor(0.0085, 0.0022, 4, 8), zipTabGeo = _bx(0.0065, 0.015, 0.0065);
    for (const px of [-0.006, 0.050]) {
      const zl = _m(zipLoopGeo, this.pouchMat), zt = _m(zipTabGeo, this.bootLugMat);
      zl.position.set(px, 0.342, 0.171); zt.position.set(px, 0.330, 0.173);
      torsoStatic.add(zl, zt);
    }
    this._adminZipperPullsBuilt = true;

    // R07 Pillar 5: 3 open-top Kydex chest pouches with ribbed polymer STANAG/PMAG magazine tops & tan Ranger pull-tabs (0 extra DCs!)
    const rangerLoopGeo = _tor(0.0145, 0.0040, 5, 12);
    for (let i = -1; i <= 1; i += 1) {
      const mx = i * 0.084;
      const mz = 0.178 - Math.abs(i) * 0.01;
      const myRot = i * 0.14;
      const magPouch = _m(createBeveledBoxGeometry(0.075, 0.136, 0.054, 0.011, 1), this.gearMat);
      magPouch.position.set(mx, 0.168, mz);
      magPouch.rotation.y = myRot;
      const kydexLip = _m(createBeveledBoxGeometry(0.078, 0.014, 0.058, 0.004, 1), this.pouchMat);
      kydexLip.position.set(mx, 0.232, mz);
      kydexLip.rotation.y = myRot;
      // Polymer PMAG/STANAG upper magazine body peeking out of open-top Kydex sleeve
      const pmagBody = _m(createBeveledBoxGeometry(0.056, 0.044, 0.030, 0.004, 1), this.gearMat);
      pmagBody.position.set(mx, 0.252, mz - 0.002);
      pmagBody.rotation.y = myRot;
      // Beveled baseplate floorpad + coyote-tan Ranger finger pull-tab loop arching cleanly on top!
      const pmagFloor = _m(createBeveledBoxGeometry(0.060, 0.012, 0.035, 0.003, 1), this.pouchMat);
      pmagFloor.position.set(mx, 0.274, mz - 0.002);
      pmagFloor.rotation.y = myRot;
      const rangerTab = _m(rangerLoopGeo, this.pouchMat);
      rangerTab.scale.set(1.15, 0.85, 1.0);
      rangerTab.position.set(mx, 0.289, mz - 0.002);
      rangerTab.rotation.y = myRot;
      // R41 Pillar 4: 4mm elastic bungee shock-cord retention loop & matte Hypalon pull tab over each front mag pouch (+0 Enemy DC!)
      const bungee = _m(_tub(_crv([_v3(-0.024, 0.228, 0.022), _v3(-0.020, 0.278, 0.011), _v3(0, 0.296, 0), _v3(0.020, 0.278, -0.011), _v3(0.024, 0.228, -0.020)]), 6, 0.0022, 4, false), this.gearMat);
      bungee.position.set(mx, 0, mz); bungee.rotation.y = myRot;
      const hypalonTab = _m(_bx(0.022, 0.007, 0.016), this.bootLugMat);
      hypalonTab.position.set(mx, 0.298, mz); hypalonTab.rotation.y = myRot;
      torsoStatic.add(magPouch, kydexLip, pmagBody, pmagFloor, rangerTab, bungee, hypalonTab);
    }
    this._magPouchBungeeTabsBuilt = true;

    // R11 Pillar 4: Clipped shoulder-strap U-94 PTT (Push-To-Talk) radio switch with spring-steel clip,
    // shrouded tactile button guard ring, Nexus TP-120 jack & curved ComTac headset downlead cord (0 extra DCs!)
    const ptt = _m(createBeveledBoxGeometry(0.044, 0.072, 0.032, 0.008, 1), this.gearMat);
    ptt.position.set(-0.118, 0.398, 0.160);
    ptt.rotation.z = 0.14;
    const pttClip = _m(createBeveledBoxGeometry(0.048, 0.056, 0.014, 0.003, 1), this.metalAccentMat);
    pttClip.position.set(-0.116, 0.400, 0.140);
    pttClip.rotation.z = 0.14;
    const pttGuard = _m(_tor(0.0155, 0.0032, 6, 12), this.gearMat);
    pttGuard.position.set(-0.118, 0.402, 0.175);
    const pttBtn = _m(_cy(0.0115, 0.0115, 0.012, 10), this.metalAccentMat);
    pttBtn.rotation.x = Math.PI / 2;
    pttBtn.position.set(-0.118, 0.402, 0.176);
    const pttTopJack = _m(_cy(0.0075, 0.0085, 0.020, 8), this.metalAccentMat);
    pttTopJack.position.set(-0.114, 0.440, 0.156);
    // R15 Pillar 4: Coiled dark-rubber U-94 PTT-to-ComTac headset comms cable routing cleanly up collar into earpro cup!
    const comtacBaseCurve = _crv([
      _v3(-0.114, 0.448, 0.155),
      _v3(-0.118, 0.498, 0.115),
      _v3(-0.114, 0.556, 0.060),
      _v3(-0.109, 0.606, 0.016),
      _v3(-0.106, 0.636, -0.006),
    ]);
    const pttCablePts = [];
    for (let ci = 0; ci <= 24; ci += 1) {
      const t = ci / 24;
      const pt = comtacBaseCurve.getPoint(t);
      const env = Math.sin(t * Math.PI);
      const turns = t * Math.PI * 10;
      pt.x += Math.cos(turns) * 0.0046 * env;
      pt.z += Math.sin(turns) * 0.0046 * env;
      pttCablePts.push(pt);
    }
    const comtacLeadCord = _m(_tub(_crv(pttCablePts), 24, 0.0032, 5, false), this.gearMat);
    const earEntryBoot = _m(_cy(0.0052, 0.0044, 0.014, 6), this.gearMat);
    earEntryBoot.position.set(-0.106, 0.635, -0.006);
    this._pttHeadsetCableBuilt = true;
    // R44 Pillar 4: Protective Matte-Polymer PTT Shroud Guard Cage & Twin Black Elastic Shoulder Comms Keeper Loops (+0 Enemy DC!)
    const pttShroud = _g();
    pttShroud.name = 'enemy_ptt_shroud_guard';
    pttShroud.position.set(-0.118, 0.400, 0.172);
    pttShroud.rotation.z = 0.14;
    for (const sx of [-0.021, 0.021]) {
      const rail = _m(_bx(0.0055, 0.052, 0.018), this.gearMat);
      rail.position.set(sx, 0, 0.005);
      pttShroud.add(rail);
    }
    for (const sy of [-0.025, 0.025]) {
      const br = _m(_bx(0.047, 0.0055, 0.018), this.gearMat);
      br.position.set(0, sy, 0.005);
      const lip = _m(_bx(0.044, 0.0032, 0.004), this.bootLugMat);
      lip.position.set(0, sy, 0.0145);
      pttShroud.add(br, lip);
    }
    this._pttShroudGuardBuilt = true;
    const keeperCoords = [[-0.126, 0.484, 0.075], [-0.126, 0.492, -0.055]];
    keeperCoords.forEach(([kx, ky, kz], i) => {
      const kg = _g();
      kg.name = `enemy_comms_keeper_loop_${i}`;
      kg.position.set(kx, ky, kz);
      kg.rotation.z = 0.22;
      const band = _m(_bx(0.078, 0.010, 0.018), this.bootLugMat);
      const cinch = _m(_cy(0.0072, 0.0072, 0.016, 6, true), this.gearMat);
      cinch.rotation.x = Math.PI / 2;
      cinch.position.set(-0.020, 0.008, 0);
      kg.add(band, cinch);
      torsoStatic.add(kg);
    });
    this._commsKeeperLoopsBuilt = true;
    torsoStatic.add(pttClip, pttGuard, pttTopJack, comtacLeadCord, earEntryBoot, pttShroud);

    // R22 Pillar 4: Compact rectangular tactical shoulder speaker-mic handpiece clipped cleanly onto
    // left upper plate-carrier shoulder strap (grille ribs, top lapel clip, side PTT bar & PTT jumper, +0 DC!)
    const smGrp = _g();
    smGrp.name = 'enemy_shoulder_speaker_mic';
    smGrp.position.set(-0.092, 0.456, 0.142);
    smGrp.rotation.set(-0.32, -0.18, 0.16);
    const smBody = _m(createBeveledBoxGeometry(0.046, 0.066, 0.025, 0.005, 1), this.gearMat);
    const smFace = _m(_bx(0.036, 0.032, 0.004), this.bootLugMat);
    smFace.position.set(0, 0.010, 0.012);
    smGrp.add(smBody, smFace);
    for (const gy of [0.002, 0.010, 0.018]) {
      const rib = _m(_bx(0.034, 0.0032, 0.0045), this.gearMat);
      rib.position.set(0, gy, 0.0138);
      smGrp.add(rib);
    }
    const smLapelClip = _m(_bx(0.026, 0.028, 0.012), this.metalAccentMat);
    smLapelClip.position.set(0, 0.032, -0.012);
    const smClipPin = _m(_cy(0.0035, 0.0035, 0.028, 6), this.metalAccentMat);
    smClipPin.rotation.z = Math.PI / 2;
    smClipPin.position.set(0, 0.026, -0.015);
    const smSidePtt = _m(createBeveledBoxGeometry(0.008, 0.034, 0.014, 0.002, 1), this.pouchMat);
    smSidePtt.position.set(-0.025, 0.002, 0.002);
    const smBoot = _m(_cy(0.005, 0.006, 0.014, 6), this.gearMat);
    smBoot.position.set(-0.006, -0.036, 0.002);
    smGrp.add(smLapelClip, smClipPin, smSidePtt, smBoot);
    const smJumper = _m(_tub(_crv([
      _v3(-0.098, 0.424, 0.150),
      _v3(-0.106, 0.422, 0.160),
      _v3(-0.114, 0.436, 0.158),
    ]), 8, 0.0030, 4, false), this.gearMat);
    torsoStatic.add(smGrp, smJumper);
    this._shoulderSpeakerMicBuilt = true;

    // R18 Pillar 4: Rear MOLLE CamelBak Hydration Pack + Over-Shoulder Insulated Neoprene Sip-Tube & Angled Bite Valve (+0 DC!)
    const rearPack = _g();
    rearPack.name = 'enemy_camelbak_hydration_pack';
    const hydroBody = _m(createBeveledBoxGeometry(0.228, 0.345, 0.098, 0.026, 1), this.pouchMat);
    hydroBody.position.set(0.018, 0.285, -0.204);
    const hydroCrown = _m(createBeveledBoxGeometry(0.188, 0.068, 0.082, 0.020, 1), this.pouchMat);
    hydroCrown.position.set(0.018, 0.452, -0.194);
    hydroCrown.rotation.x = 0.22;
    const hydroFillerRing = _m(_tor(0.036, 0.008, 6, 14), this.gearMat);
    hydroFillerRing.position.set(0.018, 0.365, -0.255);
    const hydroFillerCap = _m(_cy(0.032, 0.034, 0.014, 12), this.gearMat);
    hydroFillerCap.rotation.x = Math.PI / 2;
    hydroFillerCap.position.set(0.018, 0.365, -0.256);
    rearPack.add(hydroBody, hydroCrown, hydroFillerRing, hydroFillerCap);
    // Horizontal rear MOLLE webbing rows & lower elastic shock-cord retention criss-cross
    for (const my of [0.18, 0.23, 0.28]) {
      const mRow = _m(_bx(0.185, 0.022, 0.010), this.gearMat);
      mRow.position.set(0.018, my, -0.253);
      rearPack.add(mRow);
    }
    // Over-shoulder insulated black neoprene drinking hose curving over left shoulder strap (visible in ?cam=enemyClose!)
    const sipCurve = _crv([
      _v3(-0.068, 0.442, -0.214),
      _v3(-0.118, 0.502, -0.112),
      _v3(-0.144, 0.512, 0.018),
      _v3(-0.156, 0.464, 0.128),
      _v3(-0.156, 0.386, 0.168),
      _v3(-0.152, 0.354, 0.174),
    ]);
    const sipTube = _m(_tub(sipCurve, 22, 0.0085, 6, false), this.gearMat);
    // Web-Dominator shoulder-strap hose retention clip + 90-deg angled shutoff collar & bite valve!
    const hoseClip = _m(createBeveledBoxGeometry(0.026, 0.030, 0.022, 0.004, 1), this.pouchMat);
    hoseClip.position.set(-0.156, 0.442, 0.142);
    const valveCollar = _m(_cy(0.0095, 0.0095, 0.016, 8), this.metalAccentMat);
    valveCollar.position.set(-0.152, 0.352, 0.174);
    const biteValve = _m(createBeveledBoxGeometry(0.014, 0.013, 0.028, 0.003, 1), this.gearMat);
    biteValve.position.set(-0.146, 0.343, 0.184);
    biteValve.rotation.set(0.28, 0.24, 0);
    rearPack.add(sipTube, hoseClip, valveCollar, biteValve);
    // R31 Pillar 4: Twin Elastic Webbing Hydration-Tube Keeper Loops seated cleanly along right shoulder strap (+0 Enemy DC!)
    const keepBandGeo = _cy(0.0114, 0.0114, 0.018, 8, true);
    const keepTabGeo = _bx(0.022, 0.016, 0.006);
    const upVec = _v3(0, 1, 0);
    for (const kt of [0.44, 0.78]) {
      const kPt = sipCurve.getPoint(kt);
      const kTan = sipCurve.getTangent(kt).normalize();
      const kBand = _m(keepBandGeo, this.bootLugMat);
      kBand.position.copy(kPt);
      kBand.quaternion.setFromUnitVectors(upVec, kTan);
      const kTab = _m(keepTabGeo, this.gearMat);
      kTab.position.set(kPt.x + 0.008, kPt.y - 0.004, kPt.z - 0.004);
      kTab.quaternion.setFromUnitVectors(upVec, kTan);
      rearPack.add(kBand, kTab);
    }
    this._hydrationKeepersBuilt = true;
    this._rearHydrationPackBuilt = true;
    const radioBox = _m(createBeveledBoxGeometry(0.076, 0.16, 0.06, 0.01, 1), this.gearMat);
    radioBox.position.set(-0.118, 0.30, -0.192);

    // Helical coiled spring comms cord routing from rear radio connector over left shoulder into PTT handset!
    const commsPts = [];
    const commsPath = _crv([
      _v3(-0.116, 0.382, -0.186),
      _v3(-0.142, 0.468, -0.118),
      _v3(-0.146, 0.495, 0.010),
      _v3(-0.136, 0.462, 0.125),
      _v3(-0.118, 0.432, 0.158),
    ]);
    const coilSteps = 32;
    for (let ci = 0; ci <= coilSteps; ci += 1) {
      const t = ci / coilSteps;
      const basePt = commsPath.getPoint(t);
      // Taper helical spring radius smoothly to zero at radio & PTT strain-relief boots
      const env = Math.sin(t * Math.PI);
      const turns = t * Math.PI * 14;
      const rad = 0.0085 * env;
      basePt.x += Math.cos(turns) * rad;
      basePt.y += Math.sin(turns) * rad * 0.72;
      commsPts.push(basePt);
    }
    const commsCord = _m(
      _tub(_crv(commsPts), 34, 0.0040, 5, false),
      this.gearMat
    );
    const radioPlug = _m(_cy(0.008, 0.009, 0.022, 10), this.metalAccentMat);
    radioPlug.position.set(-0.116, 0.384, -0.186);
    const pttPlug = _m(_cy(0.007, 0.008, 0.018, 10), this.metalAccentMat);
    pttPlug.position.set(-0.118, 0.435, 0.158);

    // R14 Pillar 4: CAT Gen-7 Combat Application Tourniquet mounted in elastic retainer on lower front-right cummerbund (+0 DCs!)
    const mkCatMat = (hex) => {
      const m = this.gearMat.clone();
      m.color.setHex(hex);
      m.onBeforeCompile = this.gearMat.onBeforeCompile;
      m.customProgramCacheKey = this.gearMat.customProgramCacheKey;
      return m;
    };
    const catGrp = _g();
    catGrp.name = 'enemy_cat_tourniquet';
    catGrp.position.set(0.148, 0.132, 0.154);
    catGrp.rotation.y = 0.42;
    const addCat = (geo, mat, y = 0, z = 0) => {
      const m = _m(geo, mat);
      m.position.set(0, y, z);
      catGrp.add(m);
    };
    addCat(createBeveledBoxGeometry(0.054, 0.046, 0.036, 0.005, 1), this.pouchMat);
    addCat(createBeveledBoxGeometry(0.044, 0.122, 0.028, 0.006, 1), this.gearMat);
    addCat(createBeveledBoxGeometry(0.036, 0.024, 0.012, 0.003, 1), this.gearMat, 0.044, 0.016);
    addCat(_cy(0.0052, 0.0052, 0.092, 8), this.metalAccentMat, -0.004, 0.017);
    addCat(createBeveledBoxGeometry(0.034, 0.018, 0.008, 0.002, 1), mkCatMat(0xb6bec6), 0.044, 0.021);
    addCat(createBeveledBoxGeometry(0.032, 0.016, 0.010, 0.002, 1), mkCatMat(0xa82622), -0.056, 0.014);
    // R43 Pillar 4: Lower-front plate-carrier horizontal CAT tourniquet tucked inside elastic dangler sleeve beneath chest mag pouches (+0 Enemy DC!)
    const danglerTq = _g(); danglerTq.name = 'enemy_plate_dangler_cat_tq'; danglerTq.position.set(0, 0.072, 0.166);
    const addDtq = (geo, mat, x, y, z, rz = 0) => { const o = _m(geo, mat); o.position.set(x, y, z); if (rz) o.rotation.z = rz; danglerTq.add(o); };
    addDtq(_bx(0.114, 0.034, 0.024), this.pouchMat, 0, 0.004, -0.004);
    addDtq(_bx(0.068, 0.036, 0.032), this.gearMat, 0, 0, 0.002);
    addDtq(_cy(0.0135, 0.0135, 0.124, 8), this.bootLugMat, 0, 0, 0.004, Math.PI / 2);
    addDtq(_cy(0.0036, 0.0036, 0.084, 6), this.gearMat, 0, 0.005, 0.017, Math.PI / 2);
    addDtq(_bx(0.016, 0.018, 0.012), this.gearMat, 0.032, 0.004, 0.015);
    addDtq(_bx(0.024, 0.016, 0.006), mkCatMat(0xc8ced4), -0.034, 0.004, 0.018);
    torsoStatic.add(danglerTq);
    this._catTourniquetBuilt = true;

    // R19 Pillar 4: Chest-Rig TCCC Tactical Trauma Shears & Coyote GrimLoc Locking Carabiner (+0 DCs!)
    const mkP = (p, g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = _m(g, m); o.position.set(x, y, z); if (rx || ry || rz) o.rotation.set(rx, ry, rz); p.add(o); return o; };
    const shearsGrp = _g(); shearsGrp.name = 'enemy_trauma_shears'; shearsGrp.position.set(-0.082, 0.335, 0.17); shearsGrp.rotation.set(-0.05, 0.08, -0.34);
    mkP(shearsGrp, _bx(0.036, 0.018, 0.012), this.gearMat, 0, -0.008, 0.004);
    mkP(shearsGrp, _bx(0.01, 0.064, 0.0045), this.metalAccentMat, -0.003, -0.022, 0.002, 0, 0, 0.08);
    mkP(shearsGrp, _bx(0.01, 0.062, 0.0045), this.metalAccentMat, 0.004, -0.024, 0.004, 0, 0, -0.1);
    mkP(shearsGrp, _cy(0.0042, 0.0042, 0.009, 6), this.metalAccentMat, 0, 0.004, 0.006, Math.PI / 2);
    mkP(shearsGrp, _tor(0.013, 0.0042, 5, 10), this.gearMat, -0.016, 0.028, 0.004);
    mkP(shearsGrp, _tor(0.016, 0.0044, 5, 10), this.gearMat, 0.016, 0.032, 0.004).scale.set(0.84, 1.32, 1);
    this._traumaShearsBuilt = true;
    const grimGrp = _g(); grimGrp.name = 'enemy_grimloc_carabiner'; grimGrp.position.set(0.118, 0.395, 0.168); grimGrp.rotation.set(-0.08, -0.18, 0.12);
    mkP(grimGrp, _bx(0.034, 0.01, 0.01), this.pouchMat, 0, 0.022, 0);
    mkP(grimGrp, _bx(0.009, 0.048, 0.01), this.pouchMat, -0.013, 0, 0);
    mkP(grimGrp, _tor(0.021, 0.0048, 5, 10, Math.PI), this.pouchMat, -0.002, 0, 0, 0, 0, -Math.PI / 2);
    mkP(grimGrp, _bx(0.007, 0.034, 0.008), this.pouchMat, 0.015, 0.002, 0, 0, 0, 0.08);
    mkP(grimGrp, _bx(0.009, 0.011, 0.012), this.gearMat, -0.015, 0.016, 0.003);
    this._grimLocBuilt = true;

    // R30 Pillar 4: Rear Radio Whip-Antenna Folding Retention Shock-Cord Loop & Polymer Cord-Lock Toggle along upper rear-left shoulder (+0 Enemy DC!)
    const antLoopGrp = _g();
    antLoopGrp.name = 'enemy_antenna_retention_loop';
    antLoopGrp.position.set(-0.120, 0.448, -0.172);
    mkP(antLoopGrp, _bx(0.022, 0.014, 0.008), this.pouchMat, 0.004, -0.002, 0.010);
    mkP(antLoopGrp, _tor(0.014, 0.0026, 5, 10), this.gearMat, -0.002, 0.002, -0.010, Math.PI * 0.46, 0.08, 0.14);
    mkP(antLoopGrp, _cy(0.0052, 0.0052, 0.011, 6), this.gearMat, 0.012, 0.004, -0.008, 0, 0, Math.PI * 0.38);
    mkP(antLoopGrp, _cy(0.0034, 0.0034, 0.0035, 6), this.metalAccentMat, 0.017, 0.006, -0.008, 0, 0, Math.PI * 0.38);
    this._antennaRetentionLoopBuilt = true;
    // R34 Pillar 4: Plate-Carrier Upper-Rear Emergency Drag-Handle Recovery Strap (+0 Enemy DC!)
    const dragGrp = _g(); dragGrp.name = 'enemy_rear_drag_handle';
    mkP(dragGrp, createBeveledBoxGeometry(0.118, 0.022, 0.016, 0.004, 1), this.pouchMat, 0, 0.448, -0.172);
    for (const sx of [-0.052, 0.052]) mkP(dragGrp, _bx(0.024, 0.044, 0.012), this.pouchMat, sx, 0.428, -0.166);
    mkP(dragGrp, _bx(0.032, 0.026, 0.019), this.gearMat, 0, 0.448, -0.173);
    this._rearDragHandleBuilt = true;
    // R48 Pillar 4: Rear Plate-Carrier Reinforced Lumbar Drag-Handle Strap on upper-back vest panel (+0 Enemy DC!)
    const lumbarStrap = _g(); lumbarStrap.name = 'enemy_drag_handle_strap';
    mkP(lumbarStrap, createBeveledBoxGeometry(0.132, 0.018, 0.014, 0.003, 1), this.pouchMat, 0, 0.464, -0.184);
    mkP(lumbarStrap, _bx(0.056, 0.022, 0.018), this.bootLugMat, 0, 0.464, -0.186);
    for (const sx of [-0.058, 0.058]) {
      mkP(lumbarStrap, _bx(0.020, 0.048, 0.010), this.pouchMat, sx, 0.440, -0.178);
      mkP(lumbarStrap, _bx(0.022, 0.008, 0.012), this.gearMat, sx, 0.422, -0.179);
    }
    this._lumbarDragHandleBuilt = true;
    // R46 Pillar 4: Lower-right chest/cummerbund MOLLE Medical Trauma-Shears Pouch + twin EMT handle loops (+0 Enemy DC!)
    const shearsPouchGrp = _g(); shearsPouchGrp.name = 'enemy_trauma_shears_pouch';
    shearsPouchGrp.position.set(0.194, 0.196, 0.118); shearsPouchGrp.rotation.y = 0.68;
    mkP(shearsPouchGrp, _bx(0.044, 0.088, 0.020), this.pouchMat, 0, 0, 0);
    for (const my of [-0.020, 0.014]) mkP(shearsPouchGrp, _bx(0.046, 0.011, 0.022), this.gearMat, 0, my, 0);
    mkP(shearsPouchGrp, _bx(0.016, 0.044, 0.014), this.pouchMat, 0, 0.030, 0.006);
    mkP(shearsPouchGrp, _cy(0.0042, 0.0042, 0.005, 6), this.metalAccentMat, 0, 0.022, 0.013, Math.PI / 2);
    mkP(shearsPouchGrp, _tor(0.012, 0.0036, 4, 8), this.gearMat, -0.013, 0.056, 0.002).name = 'enemy_trauma_shears_ring_0';
    const r1 = mkP(shearsPouchGrp, _tor(0.014, 0.0038, 4, 8), this.gearMat, 0.014, 0.060, 0.002);
    r1.name = 'enemy_trauma_shears_ring_1'; r1.scale.set(0.86, 1.24, 1);
    this._traumaShearsPouchBuilt = true;

    torsoStatic.add(
      torso,
      shoulderYoke,
      collarRim,
      frontPlate,
      backPlate,
      sling,
      ptt,
      pttBtn,
      rearPack,
      radioBox,
      commsCord,
      radioPlug,
      pttPlug,
      catGrp,
      shearsGrp,
      shearsPouchGrp,
      grimGrp,
      antLoopGrp,
      dragGrp,
      lumbarStrap
    );
    this._unifyLimbFabricShadow(torsoStatic);
    batchStaticLevelMeshes(torsoStatic, []);
    this.upperBodyPivot.add(torsoStatic);

    // R06 Pillar 4: Flexing Matte-Black 1/4-Wave Tactical Radio Whip Antenna + Helical Spring Base Coil!
    // Batched into 1 lightweight dynamic sub-group on the rear radio pouch (zero extra shader overhead!).
    this.whipAntennaPivot = _g();
    this.whipAntennaPivot.position.set(-0.124, 0.382, -0.198);
    this.whipAntennaPivot.rotation.set(-0.12, 0, 0.07);
    this.whipAntennaPivot.userData.skipReflection = true;
    const whipStatic = _g();
    // Unified matte-black anodized tactical finish (gearMat) so whip antenna batches into 1 single ultra-lightweight mesh!
    // R37 Pillar 4: PRC-152 radio SMA hex connector + flexible helical gooseneck base spring boot (+0 Enemy DC!)
    const bncMount = _m(_cy(0.0102, 0.0112, 0.012, 6), this.gearMat);
    bncMount.position.set(0, 0.006, 0);
    const gooseneckBoot = _m(_cy(0.0074, 0.0096, 0.012, 8), this.gearMat);
    gooseneckBoot.position.set(0, 0.015, 0);
    whipStatic.add(bncMount, gooseneckBoot);
    for (let sc = 0; sc < 6; sc += 1) {
      const springTurn = _m(_tor(0.0074 - sc * 0.00025, 0.0019, 4, 8), this.gearMat);
      springTurn.rotation.x = Math.PI / 2 + 0.12;
      springTurn.position.set(0, 0.022 + sc * 0.0062, 0);
      whipStatic.add(springTurn);
    }
    this._radioGooseneckBaseBuilt = true;
    const whipFerrule = _m(_cy(0.0055, 0.0068, 0.022, 8), this.gearMat);
    whipFerrule.position.set(0, 0.062, 0);
    const whipRod = _m(_cy(0.0020, 0.0046, 0.46, 8), this.gearMat);
    whipRod.position.set(0, 0.298, 0);
    const whipTip = _m(_sp(0.0044, 6, 6), this.gearMat);
    whipTip.position.set(0, 0.530, 0);
    whipStatic.add(whipFerrule, whipRod, whipTip);
    batchStaticLevelMeshes(whipStatic, []);
    whipStatic.traverse((obj) => {
      obj.userData.skipReflection = true;
    });
    this.whipAntennaPivot.add(whipStatic);
    this.upperBodyPivot.add(this.whipAntennaPivot);
  }

  _buildHeadAndHelmet() {
    this.headGroup = _g();
    this.headGroup.position.set(0, 0.545, 0.006);
    this.upperBodyPivot.add(this.headGroup);

    const headStatic = _g();

    // Knitted charcoal tactical neck gaiter column
    const neck = _m(_cy(0.058, 0.068, 0.125, 20), this.gearMat);
    neck.position.set(0, 0.04, -0.004);
    headStatic.add(neck);

    // 512px UV-mapped realistic human head & painted eyes/brows/skin/balaclava!
    // Rotating sphere by -PI/2 maps u=0.5 (canvas center x=256) cleanly to +Z (front of face)!
    const craniumGeo = _sp(0.104, 28, 22);
    const cranium = _m(craniumGeo, this.headFaceMat);
    cranium.rotation.y = -Math.PI / 2;
    cranium.scale.set(1.02, 1.08, 0.88); // note: after -90° Y rotation, local X is depth (+Z) and local Z is width (+X)!
    cranium.position.set(0, 0.158, 0.002);
    cranium.castShadow = true;

    // Subtle sculpted lower chin/jaw draped in knitted tactical gaiter
    const jaw = _m(_sp(0.086, 20, 14), this.gearMat);
    jaw.scale.set(0.86, 0.82, 0.94);
    jaw.position.set(0, 0.095, 0.020);

    // Subtle 3D nasal contour beneath painted bridge
    const noseContour = _m(_sp(0.015, 12, 10), this.gearMat);
    noseContour.scale.set(0.82, 1.15, 0.95);
    noseContour.position.set(0, 0.132, 0.101);

    // R14 Pillar 4: Low-profile ESS Profile / Oakley M-Frame style beveled tactical ballistic protective goggles!
    // Matte charcoal thermoplastic perimeter frame + dark-smoked polycarbonate lens + elastic retention strap under ARC rails!
    const glassesLens = _m(
      _cy(0.104, 0.102, 0.040, 24, 1, true, -0.68, 1.36),
      this.goggleMat
    );
    glassesLens.name = 'enemy_ballistic_goggles_lens';
    glassesLens.position.set(0, 0.162, 0.015);
    glassesLens.renderOrder = 3;
    const glassesTopFrame = _m(
      _cy(0.107, 0.107, 0.010, 24, 1, true, -0.74, 1.48),
      this.gearMat
    );
    glassesTopFrame.position.set(0, 0.184, 0.015);
    const glassesBotFrame = _m(
      _cy(0.105, 0.105, 0.009, 24, 1, true, -0.72, 1.44),
      this.gearMat
    );
    glassesBotFrame.position.set(0, 0.141, 0.015);
    const glassesNoseBridge = _m(createBeveledBoxGeometry(0.020, 0.022, 0.016, 0.003, 1), this.gearMat);
    glassesNoseBridge.position.set(0, 0.146, 0.114);
    for (const sx of [-1, 1]) {
      const sideFrame = _m(createBeveledBoxGeometry(0.012, 0.044, 0.020, 0.003, 1), this.gearMat);
      sideFrame.position.set(sx * 0.072, 0.162, 0.088);
      sideFrame.rotation.y = sx * 0.65;
      // Elastic goggle retention strap routing snugly around helmet shell beneath Ops-Core ARC rails!
      const strapCurve = _crv([
        _v3(sx * 0.074, 0.163, 0.084),
        _v3(sx * 0.104, 0.164, 0.042),
        _v3(sx * 0.110, 0.164, -0.028),
        _v3(sx * 0.092, 0.164, -0.094),
        _v3(sx * 0.036, 0.164, -0.122),
      ]);
      const goggleStrap = _m(_tub(strapCurve, 10, 0.0068, 4, false), this.gearMat);
      headStatic.add(sideFrame, goggleStrap);
    }
    const strapRearClip = _m(createBeveledBoxGeometry(0.044, 0.018, 0.012, 0.002, 1), this.gearMat);
    strapRearClip.position.set(0, 0.164, -0.124);
    headStatic.add(glassesBotFrame, strapRearClip);
    this.ballisticGoggles = glassesLens;
    this._ballisticGogglesBuilt = true;

    // Matte speckled Ops-Core FAST ballistic helmet dome + rear nape + NVG battery counterweight pack + rails!
    const helmetDome = _m(
      _sp(0.121, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
      this.helmetMat
    );
    helmetDome.scale.set(0.96, 0.96, 1.08);
    helmetDome.position.set(0, 0.176, -0.008);
    helmetDome.rotation.x = -0.10;
    helmetDome.castShadow = true;

    const helmetBack = _m(
      _cy(0.113, 0.107, 0.072, 24, 1, false, Math.PI * 0.62, Math.PI * 0.76),
      this.helmetMat
    );
    helmetBack.scale.set(0.96, 1, 1.04);
    helmetBack.position.set(0, 0.134, -0.016);
    helmetBack.castShadow = true;

    const helmetRim = _m(_tor(0.114, 0.008, 10, 28), this.gearMat);
    helmetRim.rotation.x = Math.PI / 2 - 0.10;
    helmetRim.scale.set(0.96, 1.08, 1);
    helmetRim.position.set(0, 0.180, -0.008);

    // R05 Pillar 4: Matte-black Velcro-mounted rear FAST helmet NVG battery/counterweight pouch & curved power cable to PVS-31!
    const velcroBackPad = _m(createBeveledBoxGeometry(0.088, 0.064, 0.008, 0.002, 1), this.gearMat);
    velcroBackPad.position.set(0, 0.184, -0.118);
    const batteryPack = _m(createBeveledBoxGeometry(0.076, 0.054, 0.032, 0.008, 1), this.gearMat);
    batteryPack.position.set(0, 0.184, -0.136);
    const battTopStrap = _m(createBeveledBoxGeometry(0.022, 0.058, 0.036, 0.003, 1), this.pouchMat);
    battTopStrap.position.set(0, 0.184, -0.136);
    // R40 Pillar 4: Helmet Counterweight / NVG Battery-Pack Wrap-Around Velcro Retention Strap (+0 Enemy DC!)
    const battVelcroStrap = _m(_bx(0.082, 0.015, 0.037), this.pouchMat);
    battVelcroStrap.position.set(0, 0.175, -0.136);
    const battVelcroTab = _m(_bx(0.024, 0.017, 0.004), this.gearMat);
    battVelcroTab.position.set(0.014, 0.175, -0.1555);
    const battVelcroKeep = _m(_bx(0.014, 0.011, 0.003), this.bootLugMat);
    battVelcroKeep.position.set(0.014, 0.175, -0.1572);
    headStatic.add(battVelcroStrap, battVelcroTab, battVelcroKeep);
    this._nvgBatteryVelcroStrapBuilt = true;
    // R42 Pillar 4: Rear helmet counterweight pouch criss-cross shock-cord retention web & polymer cord-lock toggle (+0 Enemy DC!)
    for (const ang of [-0.94, 0.94]) {
      const scBand = _m(_cy(0.0022, 0.0022, 0.082, 5), this.gearMat);
      scBand.position.set(0, 0.185, -0.1535); scBand.rotation.z = ang;
      headStatic.add(scBand);
    }
    const scToggle = _m(_cy(0.0050, 0.0050, 0.013, 6), this.bootLugMat);
    scToggle.rotation.z = Math.PI / 2; scToggle.position.set(0, 0.160, -0.1545);
    const scPlunger = _m(_cy(0.0034, 0.0034, 0.004, 6), this.pouchMat);
    scPlunger.rotation.z = Math.PI / 2; scPlunger.position.set(0.007, 0.160, -0.1545);
    headStatic.add(scToggle, scPlunger);
    this._helmetShockCordWebBuilt = true;
    const battCapKnob = _m(_cy(0.0085, 0.0095, 0.010, 10), this.metalAccentMat);
    battCapKnob.rotation.x = Math.PI / 2;
    battCapKnob.position.set(-0.020, 0.194, -0.154);
    // R27 Pillar 4: Tiny non-blooming green micro status LED pip on rear helmet counterweight battery pack (shares nvgLensMat batch -> +0 Enemy DC!)
    const battLedBezel = _m(_cy(0.0046, 0.0046, 0.0032, 8), this.gearMat);
    battLedBezel.rotation.x = Math.PI / 2;
    battLedBezel.position.set(0.018, 0.194, -0.1525);
    const battLedPipMat = _sm({
      color: 0x36c86e, emissive: 0x051e1a, emissiveIntensity: 0.20, roughness: 0.08, metalness: 0.72,
    });
    const battLedPip = _m(_sp(0.0028, 6, 5), battLedPipMat);
    battLedPip.position.set(0.018, 0.194, -0.1542);
    headStatic.add(battLedBezel, battLedPip);
    this._counterweightStatusLedBuilt = true;
    const battLemoPlug = _m(_cy(0.0058, 0.0058, 0.014, 8), this.metalAccentMat);
    battLemoPlug.rotation.z = Math.PI / 2;
    battLemoPlug.position.set(0.042, 0.196, -0.132);
    // R20 Pillar 4: Helical coiled PVS-31 power cord routed from rear FAST battery pack along right ARC-rail retention channel into PVS-31 mount (+0 DCs!)
    const nvgSpineCurve = _crv([
      _v3(0.046, 0.196, -0.132),
      _v3(0.098, 0.197, -0.096),
      _v3(0.116, 0.197, -0.044),
      _v3(0.116, 0.198, 0.018),
      _v3(0.104, 0.212, 0.068),
      _v3(0.064, 0.233, 0.106),
      _v3(0.022, 0.248, 0.120),
    ]);
    const coiledPts = [];
    const upRef = _v3(0, 1, 0);
    const tangent = _v3(), sideA = _v3(), sideB = _v3();
    for (let ci = 0; ci <= 64; ci += 1) {
      const t = ci / 64;
      const p = nvgSpineCurve.getPoint(t);
      nvgSpineCurve.getTangent(t, tangent).normalize();
      sideA.crossVectors(tangent, upRef).normalize();
      sideB.crossVectors(sideA, tangent).normalize();
      // Tight helical coil along central ARC-rail channel, smoothly tapering straight into front/rear LEMO strain-relief boots!
      const env = Math.sin(Math.max(0, Math.min(1, (t - 0.06) / 0.88)) * Math.PI);
      const rad = 0.0044 * env;
      const phase = t * Math.PI * 22;
      coiledPts.push(p.clone().addScaledVector(sideA, Math.cos(phase) * rad).addScaledVector(sideB, Math.sin(phase) * rad));
    }
    const nvgPowerCable = _m(_tub(_crv(coiledPts), 48, 0.0024, 4, false), this.gearMat);
    nvgPowerCable.name = 'enemy_pvs31_coiled_cable';
    // Twin molded polymer ARC-rail cable-retention clips pinning the coiled cord neatly above the right ARC rail!
    for (const cz of [-0.040, 0.018]) {
      const clip = _m(createBeveledBoxGeometry(0.010, 0.013, 0.016, 0.002, 1), this.gearMat);
      clip.position.set(0.114, 0.196, cz);
      headStatic.add(clip);
    }
    const nvgFrontPlug = _m(_cy(0.0052, 0.0052, 0.012, 8), this.metalAccentMat);
    nvgFrontPlug.rotation.z = Math.PI / 2;
    nvgFrontPlug.position.set(0.024, 0.248, 0.120);
    headStatic.add(velcroBackPad, battTopStrap, battCapKnob, battLemoPlug, nvgPowerCable, nvgFrontPlug);
    this._pvs31CoiledCableBuilt = true;

    // R08 Pillar 4: Sculpted Ops-Core polymer ARC accessory rails, olive/coyote ComTac/Peltor active ear-cups
    // on articulated helmet-rail wire mounts & slender curved gooseneck boom mic (merged into headStatic -> 0 extra DCs!)
    const arcScrewGeo = _cy(0.0038, 0.0038, 0.006, 6);
    arcScrewGeo.rotateZ(Math.PI / 2);
    const irBaseMat = _sm({ color: 0x1c2530, roughness: 0.24, metalness: 0.90 });
    const irGlintMat = _sm({ color: 0x425162, roughness: 0.24, metalness: 0.90 });
    irBaseMat.userData.noShadow = true;
    irGlintMat.userData.noShadow = true;
    for (const sx of [-1, 1]) {
      // Stepped polymer Ops-Core ARC accessory rail + upper dovetail slot + retention hook + 2 mounting screws
      const arcRail = _m(createBeveledBoxGeometry(0.016, 0.026, 0.128, 0.004, 1), this.gearMat);
      arcRail.position.set(sx * 0.109, 0.180, -0.010);
      const arcSlot = _m(_bx(0.019, 0.008, 0.104), this.helmetMat);
      arcSlot.position.set(sx * 0.112, 0.185, -0.008);
      const arcHook = _m(createBeveledBoxGeometry(0.014, 0.012, 0.020, 0.002, 1), this.gearMat);
      arcHook.position.set(sx * 0.104, 0.184, 0.056);
      headStatic.add(arcRail, arcSlot, arcHook);
      // R50 Pillar 4: Anodized ARC-rail side-mount clip + locking cam lug (merged into headStatic -> +0 Enemy DC, emissiveIntensity === 0!)
      const railClip = _m(createBeveledBoxGeometry(0.011, 0.022, 0.026, 0.0025, 1), this.metalAccentMat);
      railClip.name = sx < 0 ? 'enemy_helmet_rail_clip' : 'enemy_helmet_rail_clip_r';
      railClip.position.set(sx * 0.118, 0.180, 0.022);
      const railClipTab = _m(_bx(0.005, 0.010, 0.016), this.gearMat);
      railClipTab.position.set(sx * 0.123, 0.184, 0.022);
      headStatic.add(railClip, railClipTab);
      for (const sz of [-0.048, 0.032]) {
        const sc = _m(arcScrewGeo, this.metalAccentMat);
        sc.position.set(sx * 0.117, 0.178, sz);
        headStatic.add(sc);
      }
      // R35 Pillar 4: 3M Peltor ComTac ARC-rail polymer sliding adapter clip & twin spring-steel swivel wire arms (+0 Enemy DC!)
      const railClamp = _m(createBeveledBoxGeometry(0.015, 0.024, 0.030, 0.003, 1), this.gearMat);
      railClamp.position.set(sx * 0.115, 0.178, -0.040);
      const adapterPivot = _m(_cy(0.0072, 0.0072, 0.011, 7), this.gearMat);
      adapterPivot.rotation.z = Math.PI / 2;
      adapterPivot.position.set(sx * 0.123, 0.174, -0.040);
      const wireFore = _m(_tub(_crv([
        _v3(sx * 0.124, 0.174, -0.036), _v3(sx * 0.132, 0.155, -0.021), _v3(sx * 0.123, 0.133, 0.002),
      ]), 5, 0.0025, 4, false), this.metalAccentMat);
      const wireRear = _m(_tub(_crv([
        _v3(sx * 0.124, 0.174, -0.044), _v3(sx * 0.132, 0.153, -0.038), _v3(sx * 0.123, 0.133, -0.026),
      ]), 5, 0.0025, 4, false), this.metalAccentMat);
      const cupSwivel = _m(_cy(0.009, 0.009, 0.012, 8), this.gearMat);
      cupSwivel.rotation.z = Math.PI / 2;
      cupSwivel.position.set(sx * 0.120, 0.132, -0.012);
      // Olive/coyote active noise-canceling Peltor ComTac ear-cup + ambient mic pod + volume buttons + gel seal pad
      const earCup = _m(_sp(0.044, 16, 12), this.bootMat);
      earCup.scale.set(0.56, 1.08, 0.88);
      earCup.position.set(sx * 0.106, 0.132, -0.012);
      const micBlister = _m(createBeveledBoxGeometry(0.012, 0.026, 0.018, 0.003, 1), this.helmetMat);
      micBlister.position.set(sx * 0.124, 0.138, 0.006);
      const volBtn = _m(_bx(0.006, 0.014, 0.008), this.gearMat);
      volBtn.position.set(sx * 0.125, 0.120, -0.018);
      const earPad = _m(_tor(0.036, 0.007, 8, 18), this.gearMat);
      earPad.rotation.y = Math.PI / 2;
      earPad.scale.set(0.86, 1.06, 1);
      earPad.position.set(sx * 0.101, 0.132, -0.012);
      // R13 Pillar 4: 4-Point H-Nape Helmet Chinstrap Webbing & Matte Polymer Side-Release Buckles (0 extra DCs!)
      const frontStrap = _m(_bx(0.008, 0.088, 0.013), this.pouchMat);
      frontStrap.position.set(sx * 0.077, 0.126, 0.038);
      frontStrap.rotation.set(0.18, 0, sx * 0.25);
      const rearStrap = _m(_bx(0.008, 0.076, 0.012), this.pouchMat);
      rearStrap.position.set(sx * 0.078, 0.126, -0.002);
      rearStrap.rotation.set(-0.32, 0, sx * 0.24);
      const sideBuckle = _m(createBeveledBoxGeometry(0.011, 0.020, 0.017, 0.002, 1), this.gearMat);
      sideBuckle.position.set(sx * 0.068, 0.095, 0.036);
      sideBuckle.rotation.set(0.20, sx * 0.28, sx * 0.22);
      const jawStrap = _m(_bx(0.008, 0.044, 0.014), this.pouchMat);
      jawStrap.position.set(sx * 0.048, 0.069, 0.056);
      jawStrap.rotation.set(0.42, sx * 0.35, sx * 0.62);
      // R28 Pillar 4: Dark retroreflective Velcro IR glint square/flag patches on left & right helmet flanks (+0 Enemy DC!)
      const irGrp = _g();
      irGrp.position.set(sx * 0.105, 0.218, -0.020);
      irGrp.rotation.set(0, sx * 0.12, sx * 0.38);
      irGrp.add(_m(_bx(0.005, 0.026, 0.042), this.gearMat));
      const irField = _m(_bx(0.0028, 0.021, 0.036), irBaseMat);
      irField.position.x = sx * 0.0032;
      const irCanton = _m(_bx(0.0030, 0.0095, 0.014), irGlintMat);
      irCanton.position.set(sx * 0.0040, 0.0042, 0.0095);
      irGrp.add(irField, irCanton);
      for (const sy of [-0.006, 0.0, 0.006]) {
        const irBar = _m(_bx(0.0030, 0.0026, 0.018), irGlintMat);
        irBar.position.set(sx * 0.0040, sy, -0.0075);
        irGrp.add(irBar);
      }
      headStatic.add(railClamp, adapterPivot, wireFore, wireRear, cupSwivel, earCup, micBlister, volBtn, earPad, frontStrap, rearStrap, sideBuckle, jawStrap, irGrp);
      // R38 Pillar 4: FAST ballistic helmet matte charcoal Velcro loop-pile side mounting panels above ARC rails (+0 Enemy DC!)
      const vGrp = _g();
      vGrp.position.set(sx * 0.093, 0.242, 0.014);
      vGrp.rotation.set(0.04, sx * 0.16, sx * 0.58);
      vGrp.add(_m(_bx(0.0032, 0.027, 0.059), this.gearMat));
      const vLoop = _m(_bx(0.0045, 0.024, 0.056), this.bootLugMat);
      vLoop.position.x = sx * 0.0012;
      vGrp.add(vLoop);
      headStatic.add(vGrp);
    }
    this._arcRailEarproArmsBuilt = true;
    this._helmetIrGlintBuilt = true;
    this._helmetVelcroPanelsBuilt = true;
    // R29 Pillar 4: Subtle coiled grey/translucent acoustic-tube comms earpiece curving from left collar behind left ear beneath helmet rim (+0 Enemy DC!)
    const acousticTubeMat = this.helmetMat.clone();
    acousticTubeMat.color.setHex(0xb8c4ce);
    acousticTubeMat.onBeforeCompile = this.helmetMat.onBeforeCompile;
    acousticTubeMat.customProgramCacheKey = this.helmetMat.customProgramCacheKey;
    const earSpine = _crv([
      _v3(-0.064, 0.008, -0.018),
      _v3(-0.088, 0.056, -0.036),
      _v3(-0.101, 0.106, -0.038),
      _v3(-0.100, 0.146, -0.024),
    ]);
    const earCoilPts = [];
    const eTan = _v3(), eA = _v3(), eB = _v3();
    for (let ci = 0; ci <= 44; ci += 1) {
      const t = ci / 44, p = earSpine.getPoint(t);
      earSpine.getTangent(t, eTan).normalize();
      eA.crossVectors(eTan, _v3(0, 0, 1)).normalize();
      eB.crossVectors(eA, eTan).normalize();
      const env = Math.sin(Math.max(0, Math.min(1, (t - 0.06) / 0.74)) * Math.PI);
      const rad = 0.0046 * env, ang = t * Math.PI * 18;
      earCoilPts.push(p.clone().addScaledVector(eA, Math.cos(ang) * rad).addScaledVector(eB, Math.sin(ang) * rad));
    }
    const acousticTube = _m(_tub(_crv(earCoilPts), 36, 0.0019, 4, false), acousticTubeMat);
    const acousticClip = _m(_bx(0.007, 0.012, 0.009), this.metalAccentMat);
    acousticClip.position.set(-0.064, 0.012, -0.018);
    const acousticBud = _m(_sp(0.0046, 6, 5), acousticTubeMat);
    acousticBud.position.set(-0.098, 0.146, -0.020);
    headStatic.add(acousticTube, acousticClip, acousticBud);
    this._acousticTubeEarpieceBuilt = true;
    const chinCup = _m(createBeveledBoxGeometry(0.044, 0.011, 0.020, 0.003, 1), this.pouchMat);
    chinCup.position.set(0, 0.056, 0.074);
    headStatic.add(chinCup);
    // Slender curved gooseneck boom microphone extending across left cheek toward balaclava mouth + foam windscreen
    const boomCurve = _crv([
      _v3(-0.114, 0.122, -0.004),
      _v3(-0.112, 0.106, 0.042),
      _v3(-0.078, 0.097, 0.088),
      _v3(-0.024, 0.095, 0.104),
    ]);
    const micArm = _m(_tub(boomCurve, 8, 0.0032, 5, false), this.gearMat);
    // R50 Pillar 4: Open-cell matte charcoal acoustic foam boom-mic windscreen bulb & retention collar (merged into headStatic -> +0 Enemy DC!)
    const micFoam = _m(_sp(0.0115, 10, 8), this.bootLugMat);
    micFoam.name = 'enemy_boom_mic_windscreen';
    micFoam.scale.set(1.28, 0.84, 0.90);
    micFoam.position.set(-0.019, 0.095, 0.105);
    const micFoamCollar = _m(_cy(0.0052, 0.0064, 0.006, 6), this.gearMat);
    micFoamCollar.rotation.z = Math.PI / 2;
    micFoamCollar.position.set(-0.028, 0.095, 0.104);
    headStatic.add(micFoamCollar);
    this._boomMicWindscreenBuilt = true;
    this._helmetRailClipBuilt = true;

    // R25 Pillar 4: Wilcox L4 G24 3-hole helmet shroud, vertical breakaway dovetail swing-arm & PVS-31 binocular articulating bridge (+0 DC!)
    const addH = (p, geo, mt, x, y, z, rx = 0, rz = 0) => { const m = _m(geo, mt); m.position.set(x, y, z); if (rx || rz) m.rotation.set(rx, 0, rz); p.add(m); };
    const shroud = _g(); shroud.position.set(0, 0.226, 0.111); shroud.rotation.x = -0.28;
    addH(shroud, createBeveledBoxGeometry(0.054, 0.048, 0.014, 0.004, 1), this.metalAccentMat, 0, 0, 0);
    addH(shroud, _bx(0.032, 0.032, 0.012), this.gearMat, 0, 0, 0.006);
    const scG = _cy(0.0036, 0.0036, 0.006, 6); scG.rotateX(Math.PI / 2);
    for (const [bx, by] of [[0, 0.017], [-0.018, -0.015], [0.018, -0.015]]) addH(shroud, scG, this.gearMat, bx, by, 0.007);
    const nvgArm = _g();
    for (const [geo, mt, x, y, z, rx, rz] of [
      [_bx(0.028, 0.028, 0.018), this.metalAccentMat, 0, 0.230, 0.119, -0.28, 0],
      [_bx(0.022, 0.034, 0.014), this.gearMat, 0, 0.246, 0.125, -0.18, 0],
      [_cy(0.0075, 0.0075, 0.010, 8), this.metalAccentMat, -0.015, 0.244, 0.126, 0, Math.PI / 2],
      [_bx(0.008, 0.016, 0.012), this.metalAccentMat, 0.015, 0.238, 0.123, 0, 0],
      [createBeveledBoxGeometry(0.026, 0.018, 0.024, 0.003, 1), this.metalAccentMat, 0, 0.261, 0.129, -0.35, 0],
      [createBeveledBoxGeometry(0.030, 0.018, 0.024, 0.003, 1), this.gearMat, 0, 0.271, 0.130, 0, 0],
      [_cy(0.006, 0.0065, 0.010, 6), this.metalAccentMat, 0, 0.271, 0.143, Math.PI / 2, 0],
    ]) addH(nvgArm, geo, mt, x, y, z, rx, rz);
    const podG = _bx(0.026, 0.013, 0.018), pinG = _cy(0.0042, 0.0042, 0.022, 6); pinG.rotateX(Math.PI / 2);
    for (const sx of [-1, 1]) {
      addH(nvgArm, podG, this.gearMat, sx * 0.020, 0.273, 0.129, 0, sx * 0.10);
      addH(nvgArm, pinG, this.metalAccentMat, sx * 0.015, 0.272, 0.130);
    }
    // R47 Pillar 4: Wilcox L4G24 anodized aluminum breakaway lever & knurled vertical adjustment knob (+0 Enemy DC!)
    const l4Knob = _m(_cy(0.0082, 0.0082, 0.012, 8), this.metalAccentMat);
    l4Knob.name = 'enemy_nvg_l4g24_knob'; l4Knob.rotation.z = Math.PI / 2; l4Knob.position.set(-0.017, 0.246, 0.127);
    const l4Ring = _m(_tor(0.0080, 0.0014, 4, 8), this.gearMat);
    l4Ring.rotation.y = Math.PI / 2; l4Ring.position.set(-0.020, 0.246, 0.127);
    const l4Lever = _m(_bx(0.006, 0.020, 0.010), this.metalAccentMat);
    l4Lever.position.set(0.017, 0.242, 0.124); l4Lever.rotation.x = -0.22;
    nvgArm.add(l4Knob, l4Ring, l4Lever);
    this._wilcoxG24Built = true;
    this._wilcoxL4G24KnobBuilt = true;
    for (const sx of [-1, 1]) {
      const tubeGrp = _g();
      tubeGrp.position.set(sx * 0.032, 0.274, 0.128);
      tubeGrp.rotation.x = Math.PI * 0.26;

      const tube = _m(_cy(0.015, 0.017, 0.074, 14), this.gearMat);
      const diopterRing = _m(_tor(0.0162, 0.0020, 6, 14), this.gearMat);
      diopterRing.rotation.x = Math.PI / 2;
      diopterRing.position.y = -0.016;
      // Knurled sacrificial lens ring bezel framing the front objective aperture
      const sacBezel = _m(_tor(0.0148, 0.0028, 6, 16), this.metalAccentMat);
      sacBezel.rotation.x = Math.PI / 2;
      sacBezel.position.y = 0.037;
      // Recessed dark-emerald/teal Anti-Reflective multi-coated glass objective disc!
      const arLens = _m(new THREE.CircleGeometry(0.0132, 14), this.nvgLensMat);
      arLens.rotation.x = -Math.PI / 2;
      arLens.position.y = 0.0355;
      // R30 Pillar 4: Hinged PVS-31 sacrificial lens flip-up cover cap flipped cleanly open (~115 deg) atop dual tubes (+0 Enemy DC!)
      const capFlipGrp = _g();
      capFlipGrp.name = `enemy_nvg_flip_cap_${sx < 0 ? 'l' : 'r'}`;
      const capKnuckleL = _m(_cy(0.0022, 0.0022, 0.0032, 6), this.gearMat);
      capKnuckleL.rotation.z = Math.PI / 2;
      capKnuckleL.position.set(-0.0032, 0.0385, -0.0155);
      const capKnuckleR = capKnuckleL.clone();
      capKnuckleR.position.x = 0.0032;
      const capHingePin = _m(_cy(0.0010, 0.0010, 0.010, 6), this.metalAccentMat);
      capHingePin.rotation.z = Math.PI / 2;
      capHingePin.position.set(0, 0.0385, -0.0155);
      const dustCap = _m(_cy(0.0148, 0.0152, 0.0040, 10), this.gearMat);
      dustCap.position.set(0, 0.0505, -0.0235);
      dustCap.rotation.x = -2.01;
      const capLip = _m(_tor(0.0144, 0.0013, 4, 10), this.gearMat);
      capLip.position.set(0, 0.0518, -0.0228);
      capLip.rotation.x = -2.01 + Math.PI / 2;
      const capTab = _m(_bx(0.0056, 0.0024, 0.0045), this.gearMat);
      capTab.position.set(0, 0.0625, -0.0310);
      capTab.rotation.x = -2.01;
      capFlipGrp.add(capKnuckleL, capKnuckleR, capHingePin, dustCap, capLip, capTab);

      tubeGrp.add(tube, diopterRing, sacBezel, arLens, capFlipGrp);
      headStatic.add(tubeGrp);
      this._nvgFlipCapsBuilt = true;

      // R12 Pillar 4: Curved matte-black NVG shock-cord retention bungee & metal J-hook securing PVS-31 shroud (0 extra DCs!)
      const bungeeCurve = _crv([
        _v3(sx * 0.103, 0.186, 0.055),
        _v3(sx * 0.088, 0.214, 0.094),
        _v3(sx * 0.056, 0.233, 0.118),
        _v3(sx * 0.024, 0.240, 0.125),
      ]);
      const bungeeCord = _m(_tub(bungeeCurve, 8, 0.0028, 4, false), this.gearMat);
      const bungeeSleeve = _m(_cy(0.0046, 0.0046, 0.012, 6), this.gearMat);
      bungeeSleeve.rotation.z = sx * 0.9;
      bungeeSleeve.position.set(sx * 0.040, 0.237, 0.122);
      const bungeeHook = _m(_tor(0.0068, 0.0020, 4, 8, Math.PI * 1.35), this.metalAccentMat);
      bungeeHook.position.set(sx * 0.023, 0.241, 0.126);
      bungeeHook.rotation.set(0.25, sx * 0.4, sx * 0.3);
      headStatic.add(bungeeCord, bungeeSleeve, bungeeHook);
    }

    // Helmet ARC rail compact tactical weapon light + strobe pod
    const railLight = _m(_cy(0.011, 0.012, 0.062, 14), this.gearMat);
    railLight.rotation.x = Math.PI / 2;
    railLight.position.set(-0.116, 0.184, 0.012);
    const railLens = _m(new THREE.CircleGeometry(0.009, 12), this.metalAccentMat);
    railLens.position.set(-0.116, 0.184, 0.044);

    // R11 + R47 Pillar 4: Matte-tan Hel-Star / Manta helmet rear-crown IR-strobe beacon module & subdued Velcro backing (strictly emissiveIntensity: 0, +0 Enemy DC!)
    const mantaGrp = _g();
    mantaGrp.name = 'enemy_helmet_ir_strobe';
    mantaGrp.position.set(0, 0.278, -0.056);
    mantaGrp.rotation.x = -0.42;
    const mantaVelcroBacking = _m(_bx(0.058, 0.004, 0.080), this.bootLugMat);
    mantaVelcroBacking.position.y = -0.001;
    const mantaVelcro = _m(_bx(0.052, 0.005, 0.074), this.gearMat);
    const mantaBody = _m(createBeveledBoxGeometry(0.046, 0.016, 0.068, 0.005, 1), this.pouchMat);
    mantaBody.position.y = 0.009;
    const mantaRing = _m(_tor(0.0155, 0.0024, 5, 12), this.metalAccentMat);
    mantaRing.rotation.x = Math.PI / 2;
    mantaRing.position.set(0, 0.0175, 0.004);
    const mantaDome = _m(_sp(0.0145, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.52), this.gearMat);
    mantaDome.scale.set(1.0, 0.78, 1.0);
    mantaDome.position.set(0, 0.017, 0.004);
    const mantaSwitch = _m(_bx(0.006, 0.008, 0.022), this.gearMat);
    mantaSwitch.position.set(0.024, 0.010, -0.012);
    mantaGrp.add(mantaVelcroBacking, mantaVelcro, mantaBody, mantaRing, mantaDome, mantaSwitch);
    headStatic.add(mantaGrp);
    this._helmetIrStrobeBuilt = true;

    // R21 Pillar 4: Compact dark paracord / Velcro retention tie cord securing helmet IR strobe across crown to rear counterweight pouch (+0 DC!)
    for (const sx of [-1, 1]) {
      const tieCurve = _crv([
        _v3(sx * 0.018, 0.282, -0.062),
        _v3(sx * 0.019, 0.266, -0.088),
        _v3(sx * 0.017, 0.238, -0.114),
        _v3(sx * 0.015, 0.206, -0.132),
      ]);
      const tieCord = _m(_tub(tieCurve, 8, 0.0022, 4, false), this.bootLugMat);
      headStatic.add(tieCord);
    }
    const strobeCinch = _m(_bx(0.050, 0.006, 0.012), this.bootLugMat);
    strobeCinch.position.set(0, 0.285, -0.062);
    strobeCinch.rotation.x = -0.42;
    const rearTieTab = _m(createBeveledBoxGeometry(0.036, 0.014, 0.008, 0.002, 1), this.pouchMat);
    rearTieTab.position.set(0, 0.214, -0.128);
    const cordLock = _m(_cy(0.0045, 0.0045, 0.010, 6), this.metalAccentMat);
    cordLock.rotation.z = Math.PI / 2;
    cordLock.position.set(0, 0.214, -0.134);
    headStatic.add(strobeCinch, rearTieTab, cordLock);
    this._strobeRetentionWireBuilt = true;

    // Subtle matte helmet-side tactical IR strobe pod + R16 Pillar 4 FAST Helmet Right/Rear Hook-and-Loop Velcro Panels & Subdued "S-07" IR/IFF Tab!
    const strobePod = _m(createBeveledBoxGeometry(0.018, 0.022, 0.042, 0.004, 1), this.gearMat);
    strobePod.position.set(0.093, 0.224, -0.025);
    const strobeLed = _m(_sp(0.009, 10, 8), this.strobeMat);
    strobeLed.position.set(0.102, 0.226, -0.015);
    // Matte hook-and-loop Velcro patch panels contoured onto right & upper-rear FAST helmet shell (merged into headStatic -> +0 DC!)
    const helmetVelcroR = _m(createBeveledBoxGeometry(0.007, 0.044, 0.068, 0.0018, 1), this.gearMat);
    helmetVelcroR.position.set(0.105, 0.208, 0.012);
    helmetVelcroR.rotation.set(0, 0.34, 0.24);
    const helmetVelcroRear = _m(createBeveledBoxGeometry(0.072, 0.042, 0.007, 0.0018, 1), this.gearMat);
    helmetVelcroRear.position.set(0, 0.236, -0.112);
    helmetVelcroRear.rotation.x = 0.44;
    headStatic.add(helmetVelcroR, helmetVelcroRear);
    // Subdued IR/IFF unit callsign tab (per-guard squad variant, 'S-07' on primary guard!) seated cleanly on right FAST helmet Velcro panel
    const helmetIffFace = _m(_pl(0.058, 0.036), this._callsignMat);
    helmetIffFace.name = 'enemy_helmet_iff_patch';
    helmetIffFace.position.set(0.111, 0.210, 0.016);
    helmetIffFace.rotation.set(0, Math.PI / 2 + 0.34, 0.24);
    helmetIffFace.userData.skipReflection = true;
    this._helmetIffFace = helmetIffFace;
    this._helmetVelcroIffBuilt = true;

    headStatic.add(
      jaw,
      noseContour,
      glassesTopFrame,
      glassesNoseBridge,
      helmetDome,
      helmetBack,
      helmetRim,
      batteryPack,
      micArm,
      micFoam,
      shroud,
      nvgArm,
      railLight,
      railLens,
      strobePod
    );
    this._unifyLimbFabricShadow(headStatic);
    battLedPip.castShadow = false;
    batchStaticLevelMeshes(headStatic, []);
    // R33 Pillar 4: 7°C alpine storm cold-air breath condensation vapor wisp (translucent soft puff, opacity <= 0.24!)
    this._breathVaporMat = new THREE.MeshBasicMaterial({
      color: 0xdce8f4,
      map: createSmokePuffTexture(421),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this._breathVaporMesh = _m(_pl(0.11, 0.085), this._breathVaporMat);
    this._breathVaporMesh.name = 'enemy_cold_breath_vapor';
    this._breathVaporMesh.position.set(0, 0.008, 0.155);
    this._breathVaporMesh.userData.skipReflection = true;
    this._breathVaporMesh.visible = false;
    this._coldBreathVaporBuilt = true;
    // Keep cranium & transparent glassesLens outside static batch so painted face UV & alpha render crisp!
    glassesLens.userData.skipReflection = true;
    strobeLed.userData.skipReflection = true;
    this._reflHideHead = [glassesLens, strobeLed, this._breathVaporMesh];
    this.headGroup.add(headStatic, cranium, glassesLens, strobeLed, helmetIffFace, this._breathVaporMesh);
  }

  _buildArticulatedLegs() {
    const buildLeg = (sx) => {
      const hipPivot = _g();
      hipPivot.position.set(sx * 0.115, 0.0, 0);

      const thighStatic = _g();
      const thighGeo = createSculptedLathe(
        [
          [0.069, -0.43],
          [0.081, -0.31],
          [0.096, -0.15],
          [0.099, -0.03],
          [0.078, 0.04],
        ],
        20,
        1.0,
        1.10
      );
      const thighMesh = _m(thighGeo, this.pantsMat);
      thighMesh.castShadow = true;

      const cargoPocket = _m(createBeveledBoxGeometry(0.036, 0.158, 0.128, 0.009, 1), this.pantsMat);
      cargoPocket.position.set(sx * 0.088, -0.21, 0.006);
      cargoPocket.castShadow = true;
      const pocketFlap = _m(createBeveledBoxGeometry(0.040, 0.042, 0.132, 0.006, 1), this.pantsMat);
      pocketFlap.position.set(sx * 0.089, -0.145, 0.006);
      pocketFlap.castShadow = true;
      thighStatic.add(thighMesh, cargoPocket, pocketFlap);

      // Dual horizontal elastic leg-rig webbing straps + vertical belt drop-hanger + Cobra quick-release buckles on BOTH thighs!
      // Consolidate left-thigh clip material into metallic-steel bootEyeletMat fabric bucket so total Enemy DC stays <= 31 with breath vapor!
      const thighClipMat = sx > 0 ? this.metalAccentMat : this.bootEyeletMat;
      for (const strapY of [-0.142, -0.232]) {
        const legStrap = _m(_cy(0.097, 0.095, 0.025, 20), this.gearMat);
        legStrap.scale.set(1.0, 1, 1.10);
        legStrap.position.set(0, strapY, 0);
        // Sculpted 3-piece quick-release side-pinch buckle (housing + metallic center latch + pinch ears)
        const buckleBody = _m(createBeveledBoxGeometry(0.018, 0.032, 0.044, 0.004, 1), this.gearMat);
        buckleBody.position.set(sx * 0.095, strapY, 0.056);
        buckleBody.rotation.y = sx * 0.42;
        const buckleClip = _m(createBeveledBoxGeometry(0.020, 0.018, 0.022, 0.003, 1), thighClipMat);
        buckleClip.position.set(sx * 0.097, strapY, 0.058);
        buckleClip.rotation.y = sx * 0.42;
        thighStatic.add(legStrap, buckleBody, buckleClip);
      }
      // Vertical drop-leg belt hanger strap + upper thigh quick-release swivel buckle
      const dropHanger = _m(createBeveledBoxGeometry(0.016, 0.155, 0.036, 0.003, 1), this.gearMat);
      dropHanger.position.set(sx * 0.096, -0.072, 0.010);
      const topQrBuckle = _m(createBeveledBoxGeometry(0.022, 0.042, 0.046, 0.005, 1), this.gearMat);
      topQrBuckle.position.set(sx * 0.100, -0.078, 0.012);
      const topQrLatch = _m(createBeveledBoxGeometry(0.025, 0.016, 0.032, 0.003, 1), thighClipMat);
      topQrLatch.position.set(sx * 0.102, -0.078, 0.012);
      thighStatic.add(dropHanger, topQrBuckle, topQrLatch);

      if (sx > 0) {
        // R10 Pillar 4: Contoured matte-polymer Safariland ALS/SLS-style drop-leg pistol holster
        // (curved thigh shroud, tapered Kydex shell, rotating SLS retention hood bail, thumb-release guard & protruding pistol!)
        const thighShroud = _m(createBeveledBoxGeometry(0.018, 0.168, 0.122, 0.006, 1), this.gearMat);
        thighShroud.position.set(0.097, -0.186, 0.010);
        const holsterUpper = _m(createBeveledBoxGeometry(0.054, 0.118, 0.092, 0.012, 1), this.gearMat);
        holsterUpper.position.set(0.115, -0.166, 0.014);
        const holsterLower = _m(createBeveledBoxGeometry(0.044, 0.072, 0.066, 0.010, 1), this.gearMat);
        holsterLower.position.set(0.114, -0.242, 0.024);
        holsterLower.rotation.x = 0.08;
        const sightChannel = _m(createBeveledBoxGeometry(0.018, 0.145, 0.016, 0.004, 1), this.gearMat);
        sightChannel.position.set(0.116, -0.190, 0.060);
        // Rotating SLS retention hood bail arch looping over rear of holstered pistol slide + thumb guard
        const hoodBail = _m(_tor(0.032, 0.0055, 6, 12, Math.PI * 1.05), this.gearMat);
        hoodBail.rotation.y = Math.PI / 2;
        hoodBail.rotation.z = -0.32;
        hoodBail.position.set(0.116, -0.104, 0.012);
        const hoodThumbGuard = _m(createBeveledBoxGeometry(0.012, 0.032, 0.026, 0.003, 1), this.metalAccentMat);
        hoodThumbGuard.position.set(0.095, -0.108, -0.006);
        // Protruding tactical sidearm slide + rear sight notch + checkered pistol grip butt & mag baseplate!
        const pistolSlide = _m(createBeveledBoxGeometry(0.027, 0.046, 0.068, 0.005, 1), this.metalAccentMat);
        pistolSlide.position.set(0.116, -0.094, 0.022);
        const pistolGrip = _m(createBeveledBoxGeometry(0.026, 0.078, 0.038, 0.005, 1), this.gearMat);
        pistolGrip.position.set(0.116, -0.078, -0.020);
        pistolGrip.rotation.x = 0.34;
        const magFloorPlate = _m(createBeveledBoxGeometry(0.028, 0.012, 0.042, 0.003, 1), this.metalAccentMat);
        magFloorPlate.position.set(0.116, -0.044, -0.033);
        magFloorPlate.rotation.x = 0.34;
        thighStatic.add(
          thighShroud, holsterUpper, holsterLower, sightChannel, hoodBail, hoodThumbGuard, pistolSlide, pistolGrip, magFloorPlate
        );
        // R27 Pillar 4: 2 sculpted polymer quick-release retention strap buckles along thigh drop-leg holster (+0 Enemy DC!)
        for (const by of [-0.142, -0.232]) {
          const qrShell = _m(createBeveledBoxGeometry(0.015, 0.030, 0.036, 0.003, 1), this.bootLugMat);
          qrShell.position.set(0.105, by, -0.036);
          qrShell.rotation.y = -0.34;
          const qrProng = _m(_bx(0.017, 0.016, 0.024), this.gearMat);
          qrProng.position.set(0.106, by, -0.034);
          qrProng.rotation.y = -0.34;
          const qrKeeper = _m(_bx(0.012, 0.032, 0.010), this.gearMat);
          qrKeeper.position.set(0.102, by, -0.056);
          qrKeeper.rotation.y = -0.34;
          const qrPin = _m(_cy(0.0026, 0.0026, 0.022, 6), this.metalAccentMat);
          qrPin.position.set(0.107, by, -0.036);
          thighStatic.add(qrShell, qrProng, qrKeeper, qrPin);
        }
        this._holsterRetentionBucklesBuilt = true;
        // R40 Pillar 4: Safariland Thigh-Holster Elastic Leg-Strap Silicone Anti-Slip Weave Band (+0 Enemy DC!)
        const antiSlipBand = _m(_cy(0.0982, 0.0968, 0.022, 16, true), this.pouchMat);
        antiSlipBand.scale.set(1.0, 1, 1.10);
        antiSlipBand.position.set(0, -0.186, 0);
        thighStatic.add(antiSlipBand);
        const silStripeGeo = _tor(0.0988, 0.0014, 4, 16); silStripeGeo.rotateX(Math.PI / 2);
        for (const sy of [-0.193, -0.186, -0.179]) {
          const stp = _m(silStripeGeo, this.bootLugMat);
          stp.scale.set(1.0, 1, 1.10);
          stp.position.set(0, sy, 0);
          thighStatic.add(stp);
        }
        this._holsterAntiSlipStrapBuilt = true;
      } else {
        // Left thigh drop-leg tactical utility / double rifle mag subload panel!
        const subloadPlate = _m(createBeveledBoxGeometry(0.022, 0.145, 0.118, 0.006, 1), this.pouchMat);
        subloadPlate.position.set(-0.104, -0.188, 0.008);
        for (const mz of [-0.026, 0.030]) {
          const legMag = _m(createBeveledBoxGeometry(0.034, 0.115, 0.044, 0.006, 1), this.gearMat);
          legMag.position.set(-0.118, -0.188, mz);
          thighStatic.add(legMag);
        }
        thighStatic.add(subloadPlate);
      }
      this._unifyLimbFabricShadow(thighStatic);
      batchStaticLevelMeshes(thighStatic, []);
      hipPivot.add(thighStatic);

      const kneePivot = _g();
      kneePivot.position.set(0, -0.42, 0);
      hipPivot.add(kneePivot);

      const shinStatic = _g();
      const kneeBall = _m(_sp(0.069, 14, 12), this.pantsMat);
      kneeBall.castShadow = true;
      const kneePad = _m(_sp(0.061, 16, 12), this.gearMat);
      kneePad.scale.set(0.92, 1.18, 0.56);
      kneePad.position.set(0, -0.01, 0.056);
      // R24 Pillar 4: Dark vulcanized knee-pad border bezel + rain-soaked darkened upper/lower knee-seam fabric welts (+0 DCs!)
      const kneePadBorder = _m(_tor(0.055, 0.0085, 6, 14), this.bootLugMat);
      kneePadBorder.scale.set(0.94, 1.18, 0.62);
      kneePadBorder.position.set(0, -0.01, 0.053);
      for (const kwy of [0.052, -0.072]) {
        const kneeSeamWelt = _m(_cy(0.0705, 0.0705, 0.012, 12), this.kneeSeamWetMat);
        kneeSeamWelt.scale.set(1.0, 1.0, 1.06);
        kneeSeamWelt.position.set(0, kwy, -0.002);
        shinStatic.add(kneeSeamWelt);
      }
      shinStatic.add(kneePadBorder);
      this._kneePadBorderContrastBuilt = true;
      // R36 Pillar 4: Hard-shell tactical knee-pad metal rivets (3 per cap = 6 total) & rear elastic calf retention straps (+0 Enemy DC!)
      const kRivetGeo = _cy(0.0054, 0.0062, 0.006, 6);
      kRivetGeo.rotateX(Math.PI / 2);
      for (const [rx, ry, rz] of [[-0.034, 0.036, 0.072], [0.034, 0.036, 0.072], [0, -0.060, 0.072]]) {
        const rivet = _m(kRivetGeo, this.bootEyeletMat);
        rivet.position.set(rx, ry, rz);
        shinStatic.add(rivet);
      }
      for (const csy of [-0.082, -0.114]) {
        const calfStrap = _m(_cy(0.072, 0.071, 0.015, 10, false, Math.PI * 0.58, Math.PI * 0.84), this.pouchMat);
        calfStrap.position.set(0, csy, -0.004);
        shinStatic.add(calfStrap);
      }
      this._kneepadRivetsBuilt = true;
      this._kneepadCalfStrapsBuilt = true;
      // R43 Pillar 4: Combat pants knee-pad height-adjust matte-polymer shock-cord eyelets & cord-lock anchor grommets above each kneepad (+0 Enemy DC!)
      const cordEyeGeo = _tor(0.0064, 0.0021, 4, 8), cordStubGeo = _cy(0.0019, 0.0019, 0.020, 4);
      for (const ex of [-0.020, 0.020]) {
        const ey = _m(cordEyeGeo, this.bootLugMat); ey.position.set(ex, 0.064, 0.061);
        const cs = _m(cordStubGeo, this.gearMat); cs.position.set(ex, 0.054, 0.062);
        shinStatic.add(ey, cs);
      }
      this._kneepadCordEyeletsBuilt = true;
      // R17 Pillar 4: Weathered wet-concrete scuff patina & abraded grit patches across front knee-pad cap (+0 DCs!)
      const kneeScuffCap = _m(_sp(0.046, 10, 8), this.kneeScuffMat);
      kneeScuffCap.scale.set(0.86, 0.96, 0.24);
      kneeScuffCap.position.set(sx * 0.005, -0.016, 0.086);
      const kneeScuffLower = _m(_bx(0.044, 0.014, 0.012), this.bootMudMat);
      kneeScuffLower.position.set(-sx * 0.006, -0.044, 0.084);
      shinStatic.add(kneeScuffCap, kneeScuffLower);
      this._kneePadGrimeBuilt = true;
      // Twin rear elastic kneepad retention straps + sculpted side quick-release clips!
      const kneeStrapTop = _m(_cy(0.073, 0.072, 0.020, 12), this.gearMat);
      kneeStrapTop.scale.set(1.0, 1.0, 1.06);
      kneeStrapTop.position.set(0, 0.026, -0.004);
      const kneeStrapBot = _m(_cy(0.071, 0.070, 0.020, 12), this.gearMat);
      kneeStrapBot.scale.set(1.0, 1.0, 1.06);
      kneeStrapBot.position.set(0, -0.048, -0.004);
      for (const ksy of [0.026, -0.048]) {
        // Molded polymer quick-release buckle + locking clip on outer side of knee (shares matte polymer bucket -> -2 DCs!)
        const kClip = _m(_bx(0.016, 0.024, 0.032), this.gearMat);
        kClip.position.set(sx * 0.074, ksy, 0.008);
        const kPin = _m(_bx(0.018, 0.014, 0.014), this.gearMat);
        kPin.position.set(sx * 0.076, ksy, 0.008);
        // Rear strap tensioner loop behind popliteal crease
        const kRearLoop = _m(_bx(0.034, 0.024, 0.014), this.pouchMat);
        kRearLoop.position.set(0, ksy, -0.074);
        shinStatic.add(kClip, kPin, kRearLoop);
      }
      // R15 Pillar 4: Dual angled rear elastic knee-pad stabilizer straps crossing cleanly behind knee (+0 DCs!)
      for (const rxSign of [-1, 1]) {
        const rearElastic = _m(_bx(0.088, 0.014, 0.008), this.gearMat);
        rearElastic.position.set(0, -0.011, -0.074);
        rearElastic.rotation.z = rxSign * 0.52;
        shinStatic.add(rearElastic);
      }
      this._kneePadStrapsBuilt = true;

      const calfGeo = createSculptedLathe(
        [
          [0.058, -0.37],
          [0.070, -0.25],
          [0.075, -0.13],
          [0.069, -0.02],
        ],
        20,
        0.98,
        1.06
      );
      const calfMesh = _m(calfGeo, this.pantsMat);
      calfMesh.castShadow = true;

      // Detailed laced coyote-suede tactical combat boot (padded collar, laces, reinforced rubber toe bumper, serrated lugged outsole!)
      const bootAnkle = _m(_cy(0.058, 0.060, 0.125, 18), this.bootMat);
      bootAnkle.position.set(0, -0.39, 0.0);
      const bootCollar = _m(_tor(0.057, 0.012, 8, 18), this.gearMat);
      bootCollar.rotation.x = Math.PI / 2;
      bootCollar.position.set(0, -0.33, 0.0);
      const bootMid = _m(createBeveledBoxGeometry(0.108, 0.068, 0.165, 0.018, 1), this.bootMat);
      bootMid.position.set(0, -0.432, 0.046);
      // 3 crisp horizontal boot lace bars across vamp + R28 metallic lace-hook eyelets & dark waterproof ankle gaiter rim (+0 Enemy DC!)
      const eyeletGeo = _cy(0.0046, 0.0046, 0.0056, 6);
      eyeletGeo.rotateZ(Math.PI / 2);
      for (let li = 0; li < 3; li += 1) {
        const ly = -0.365 - li * 0.022;
        const lz = 0.056 + li * 0.014;
        const lace = _m(_bx(0.056, 0.008, 0.012), this.gearMat);
        lace.position.set(0, ly, lz);
        shinStatic.add(lace);
        for (const ex of [-0.030, 0.030]) {
          const eyelet = _m(eyeletGeo, this.bootEyeletMat);
          eyelet.position.set(ex, ly, lz + 0.001);
          shinStatic.add(eyelet);
        }
      }
      // Dark waterproof ankle gaiter rim & storm collar hugging top of tactical boot (+0 Enemy DC!)
      const gaiterRim = _m(_cy(0.0635, 0.0650, 0.040, 14), this.bootLugMat);
      gaiterRim.position.set(0, -0.312, 0.002);
      const gaiterWelt = _m(_tor(0.061, 0.0075, 6, 14), this.bootLugMat);
      gaiterWelt.rotation.x = Math.PI / 2;
      gaiterWelt.position.set(0, -0.332, 0.004);
      const gaiterHook = _m(_bx(0.012, 0.014, 0.008), this.bootEyeletMat);
      gaiterHook.position.set(0, -0.340, 0.062);
      shinStatic.add(gaiterRim, gaiterWelt, gaiterHook);
      // R45 Pillar 4: Subdued brass combat-boot speed-lace hook pairs (3 pairs per upper ankle gusset, shares fabric PBR bucket -> +0 Enemy DC!)
      const brassHookMat = this.bootEyeletMat.clone();
      brassHookMat.color.setHex(0xa88b4a);
      brassHookMat.onBeforeCompile = this.bootEyeletMat.onBeforeCompile;
      brassHookMat.customProgramCacheKey = this.bootEyeletMat.customProgramCacheKey;
      const hookGrp = _g(); hookGrp.name = sx < 0 ? 'enemy_boot_lace_hook_l' : 'enemy_boot_lace_hook_r';
      const hookBaseG = _bx(0.0054, 0.0066, 0.0070), hookLipG = _bx(0.0048, 0.0030, 0.0046);
      for (let hi = 0; hi < 3; hi += 1) {
        const hy = -0.354 + hi * 0.0125, hz = 0.055 - hi * 0.0025;
        for (const hx of [-0.032, 0.032]) {
          const hb = _m(hookBaseG, brassHookMat); hb.position.set(hx, hy, hz);
          const hl = _m(hookLipG, brassHookMat); hl.position.set(hx + (hx < 0 ? -0.0022 : 0.0022), hy + 0.0024, hz + 0.0026);
          hookGrp.add(hb, hl);
        }
      }
      shinStatic.add(hookGrp);
      this._bootSpeedLaceHooksBuilt = true;
      // R38 Pillar 4: Combat boot gusseted lace-tongue ridge, side pleats & rolled padded top collar fold (+0 Enemy DC!)
      const bTongue = _m(createBeveledBoxGeometry(0.046, 0.068, 0.014, 0.004, 1), this.bootMat);
      bTongue.position.set(0, -0.376, 0.052); bTongue.rotation.x = -0.48;
      const bCrown = _m(_bx(0.042, 0.014, 0.014), this.pouchMat);
      bCrown.position.set(0, -0.342, 0.050); bCrown.rotation.x = -0.22;
      const bFold = _m(_tor(0.059, 0.0095, 6, 14), this.bootMat);
      bFold.rotation.x = Math.PI / 2; bFold.position.set(0, -0.337, 0.002);
      shinStatic.add(bTongue, bCrown, bFold);
      for (const gx of [-0.022, 0.022]) {
        const gPl = _m(_bx(0.007, 0.054, 0.012), this.pouchMat);
        gPl.position.set(gx, -0.378, 0.051); gPl.rotation.x = -0.48;
        shinStatic.add(gPl);
      }
      this._bootLaceEyeletsBuilt = true;
      this._bootAnkleGaiterBuilt = true;
      this._bootGussetTonguesBuilt = true;
      const bootToe = _m(_sp(0.054, 16, 12), this.bootMat);
      bootToe.scale.set(0.98, 0.62, 1.38);
      bootToe.position.set(0, -0.438, 0.114);
      // Reinforced vulcanized matte-rubber toe bumper cap wrapping front nose of combat boot!
      const bootToeCap = _m(
        _sp(0.055, 12, 8, -Math.PI * 0.45, Math.PI * 0.90, Math.PI * 0.32, Math.PI * 0.62),
        this.gearMat
      );
      bootToeCap.rotation.y = Math.PI / 2;
      bootToeCap.scale.set(1.42, 0.60, 1.00);
      bootToeCap.position.set(0, -0.440, 0.118);
      const bootSole = _m(createBeveledBoxGeometry(0.118, 0.022, 0.266, 0.007, 1), this.bootLugMat);
      bootSole.position.set(0, -0.455, 0.058);
      // R10 + R15 + R20 Pillar 4: Weather-scuffed wet-mud boot rim + sharpened dark vulcanized tread-lug rim contrast (+0 DCs!)
      const bootDustWelt = _m(createBeveledBoxGeometry(0.121, 0.013, 0.264, 0.004, 1), this.bootDustMat);
      bootDustWelt.position.set(0, -0.443, 0.057);
      const bootMudRim = _m(createBeveledBoxGeometry(0.123, 0.014, 0.268, 0.004, 1), this.bootMudMat);
      bootMudRim.position.set(0, -0.452, 0.058);
      const bootMudCuff = _m(_cy(0.062, 0.063, 0.046, 14), this.bootMudMat);
      bootMudCuff.position.set(0, -0.326, 0.0);
      // R49 Pillar 4: Weathered alpine clay/mud-splatter lower combat boot cuff band (#3a3228, roughness 0.88, +0 Enemy DC!)
      const alpineMudCuff = _m(_cy(0.0636, 0.0646, 0.028, 12), this.bootMudCuffMat);
      alpineMudCuff.name = sx < 0 ? 'enemy_boot_mud_cuff_l' : 'enemy_boot_mud_cuff_r';
      alpineMudCuff.position.set(0, -0.354, 0.002);
      shinStatic.add(alpineMudCuff);
      this._bootMudCuffsBuilt = true;
      const bootHeelDust = _m(createBeveledBoxGeometry(0.112, 0.034, 0.066, 0.008, 1), this.bootDustMat);
      bootHeelDust.position.set(0, -0.432, -0.044);
      this._bootMudWeatheringBuilt = true;
      this._bootLugContrastBuilt = true;
      // Sharpened dark vulcanized Vibram-style outsole tread lugs & wrap-up side lug teeth along outer/inner sole rims!
      for (let lg = 0; lg < 6; lg += 1) {
        const lz = -0.058 + lg * 0.044;
        const lug = _m(_bx(0.129, 0.017, 0.025), this.bootLugMat);
        lug.position.set(0, -0.466, lz);
        shinStatic.add(lug);
      }
      const heelBlock = _m(_bx(0.124, 0.018, 0.074), this.bootLugMat);
      heelBlock.position.set(0, -0.465, -0.036);
      // R33 Pillar 4: Tactical boot rear heel webbing pull-loop tab (merged into shinStatic -> +0 Enemy DC!)
      const heelPullBase = _m(_bx(0.018, 0.036, 0.006), this.gearMat);
      heelPullBase.position.set(0, -0.348, -0.058);
      const heelPullLoop = _m(_tor(0.012, 0.0032, 4, 8, Math.PI * 1.15), this.bootLugMat);
      heelPullLoop.rotation.y = Math.PI * 0.5;
      heelPullLoop.position.set(0, -0.326, -0.064);
      shinStatic.add(heelPullBase, heelPullLoop);
      this._bootPullLoopsBuilt = true;

      shinStatic.add(
        kneeBall,
        kneePad,
        kneeStrapTop,
        kneeStrapBot,
        calfMesh,
        bootAnkle,
        bootCollar,
        bootMid,
        bootToe,
        bootToeCap,
        bootSole,
        bootDustWelt,
        bootMudRim,
        bootMudCuff,
        bootHeelDust,
        heelBlock
      );
      this._unifyLimbFabricShadow(shinStatic);
      batchStaticLevelMeshes(shinStatic, []);
      kneePivot.add(shinStatic);

      hipPivot.rotation.y = sx * 0.14;
      hipPivot.rotation.z = sx * 0.045;
      return { hipPivot, kneePivot };
    };

    const left = buildLeg(-1);
    const right = buildLeg(1);
    this.leftLegPivot = left.hipPivot;
    this.leftKneePivot = left.kneePivot;
    this.rightLegPivot = right.hipPivot;
    this.rightKneePivot = right.kneePivot;
    this.pelvisGroup.add(this.leftLegPivot, this.rightLegPivot);
  }

  _buildWeaponAndIkArms() {
    this.weaponRig = _g();
    this.upperBodyPivot.add(this.weaponRig);

    const carbineStatic = _g();
    const receiver = _m(createBeveledBoxGeometry(0.052, 0.088, 0.24, 0.008, 1), this.gunMat);
    const handguard = _m(createBeveledBoxGeometry(0.045, 0.058, 0.24, 0.008, 1), this.gunMat);
    handguard.position.set(0, 0.012, 0.21);
    const barrel = _m(_cy(0.012, 0.014, 0.16, 18), this.metalAccentMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.014, 0.36);
    const suppressor = _m(_cy(0.022, 0.022, 0.15, 20), this.gearMat);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.014, 0.48);
    const stockTube = _m(_cy(0.017, 0.017, 0.17, 16), this.gunMat);
    stockTube.rotation.x = Math.PI / 2;
    stockTube.position.set(0, 0.016, -0.17);
    const buttStock = _m(createBeveledBoxGeometry(0.042, 0.122, 0.095, 0.009, 1), this.pouchMat);
    buttStock.position.set(0, -0.012, -0.245);
    const grip = _m(createBeveledBoxGeometry(0.035, 0.102, 0.046, 0.007, 1), this.gearMat);
    grip.position.set(0, -0.072, -0.068);
    grip.rotation.x = -0.28;
    const foreGrip = _m(_cy(0.014, 0.016, 0.082, 16), this.gearMat);
    foreGrip.position.set(0, -0.048, 0.195);
    const mag = _m(createBeveledBoxGeometry(0.030, 0.158, 0.058, 0.006, 1), this.pouchMat);
    mag.position.set(0, -0.10, 0.055);
    mag.rotation.x = 0.22;
    // R32 Pillar 4: Carbine magazine bottom textured black polymer Ranger tactical pull-loop (+0 Enemy DC!)
    const magPullGrp = _g();
    magPullGrp.position.set(0, -0.10, 0.055);
    magPullGrp.rotation.x = 0.22;
    const magBasePad = _m(createBeveledBoxGeometry(0.034, 0.016, 0.064, 0.003, 1), this.bootLugMat);
    magBasePad.position.set(0, -0.079, 0);
    const magPullLoop = _m(_tor(0.022, 0.0052, 5, 10, Math.PI), this.bootLugMat);
    magPullLoop.position.set(0, -0.086, 0);
    magPullLoop.rotation.set(0, Math.PI / 2, Math.PI);
    const magGripRib = _m(_bx(0.037, 0.009, 0.042), this.gearMat);
    magGripRib.position.set(0, -0.080, 0);
    magPullGrp.add(magBasePad, magPullLoop, magGripRib);
    carbineStatic.add(magPullGrp);
    this._rifleMagPullLoopBuilt = true;
    const optic = _m(createBeveledBoxGeometry(0.042, 0.046, 0.084, 0.006, 1), this.gunMat);
    optic.position.set(0, 0.068, -0.01);
    // R23 Pillar 4: Sculpted FDE/tan top-rail AN/PEQ-15 tactical laser/illuminator module & pressure pad (+0 Enemy DC!)
    const peqGrp = _g();
    peqGrp.position.set(0, 0.056, 0.225);
    const peqClamp = _m(_bx(0.036, 0.010, 0.064), this.gunMat);
    peqClamp.position.set(0, -0.012, 0);
    const peqBox = _m(createBeveledBoxGeometry(0.046, 0.024, 0.082, 0.004, 1), this.pouchMat);
    const peqLaserSnout = _m(_cy(0.0075, 0.0080, 0.018, 8), this.pouchMat);
    peqLaserSnout.rotation.x = Math.PI / 2;
    peqLaserSnout.position.set(0.013, 0.001, 0.044);
    const peqLaserLens = _m(_cy(0.0052, 0.0052, 0.006, 8), this.gearMat);
    peqLaserLens.rotation.x = Math.PI / 2;
    peqLaserLens.position.set(0.013, 0.001, 0.053);
    const peqIllumSnout = _m(_cy(0.0095, 0.0100, 0.022, 8), this.pouchMat);
    peqIllumSnout.rotation.x = Math.PI / 2;
    peqIllumSnout.position.set(-0.013, 0.001, 0.046);
    const peqIllumLens = _m(_cy(0.0068, 0.0068, 0.006, 8), this.gearMat);
    peqIllumLens.rotation.x = Math.PI / 2;
    peqIllumLens.position.set(-0.013, 0.001, 0.057);
    const peqModeDial = _m(_cy(0.0082, 0.0090, 0.006, 8), this.gearMat);
    peqModeDial.position.set(0.006, 0.014, -0.022);
    const peqBattCap = _m(_cy(0.0072, 0.0072, 0.012, 8), this.metalAccentMat);
    peqBattCap.rotation.x = Math.PI / 2;
    peqBattCap.position.set(-0.014, 0.001, -0.044);
    const peqTapePad = _m(_bx(0.022, 0.007, 0.052), this.gearMat);
    peqTapePad.position.set(0, -0.008, -0.080);
    peqGrp.add(peqClamp, peqBox, peqLaserSnout, peqLaserLens, peqIllumSnout, peqIllumLens, peqModeDial, peqBattCap, peqTapePad);
    carbineStatic.add(peqGrp);
    this._carbinePeqModuleBuilt = true;
    // R26 Pillar 4: Dark-rubber rail weapon-light pressure-switch tape pad, twin zip-tie bands & switch lead atop carbine forend (+0 Enemy DC!)
    const swPad = _m(createBeveledBoxGeometry(0.026, 0.0075, 0.062, 0.0018, 1), this.bootLugMat);
    swPad.position.set(0, 0.045, 0.145);
    for (const bz of [0.130, 0.160]) {
      const btn = _m(_bx(0.017, 0.004, 0.018), this.gearMat);
      btn.position.set(0, 0.0495, bz);
      carbineStatic.add(btn);
    }
    for (const zz of [0.122, 0.168]) {
      const zipBand = _m(_bx(0.050, 0.066, 0.0048), this.bootLugMat);
      zipBand.position.set(0, 0.014, zz);
      const zipLock = _m(_bx(0.007, 0.008, 0.007), this.bootLugMat);
      zipLock.position.set(-0.026, 0.024, zz);
      carbineStatic.add(zipBand, zipLock);
    }
    const swLeadCurve = _crv([
      _v3(0.012, 0.045, 0.166),
      _v3(0.026, 0.036, 0.205),
      _v3(0.032, 0.022, 0.236),
      _v3(0.032, 0.016, 0.254),
    ]);
    carbineStatic.add(swPad, _m(_tub(swLeadCurve, 8, 0.0026, 4, false), this.bootLugMat));
    this._carbinePressureSwitchBuilt = true;
    // R07 Pillar 5: Rail-mounted scout tactical weapon-light body & bezel on carbine barrel side (0 extra DCs!)
    const tacLightBody = _m(_cy(0.012, 0.013, 0.088, 10), this.gearMat);
    tacLightBody.rotation.x = Math.PI / 2;
    tacLightBody.position.set(0.032, 0.016, 0.295);
    const tacLightBezel = _m(_cy(0.0155, 0.013, 0.022, 10), this.metalAccentMat);
    tacLightBezel.rotation.x = Math.PI / 2;
    tacLightBezel.position.set(0.032, 0.016, 0.342);
    carbineStatic.add(tacLightBody, tacLightBezel);
    // Iter 12: Carbine Picatinny top rail teeth, charging handle, brass deflector & glossy optic lens!
    for (let r = 0; r < 10; r += 1) {
      const tooth = _m(_bx(0.026, 0.006, 0.014), this.metalAccentMat);
      tooth.position.set(0, 0.047, -0.09 + r * 0.042);
      carbineStatic.add(tooth);
    }
    const brassDefl = _m(createBeveledBoxGeometry(0.016, 0.024, 0.030, 0.003, 1), this.gunMat);
    brassDefl.position.set(-0.028, 0.016, -0.02);
    const chargeHdl = _m(_bx(0.042, 0.012, 0.018), this.metalAccentMat);
    chargeHdl.position.set(0, 0.036, -0.115);

    // R23 Pillar 4: 3D curved TubeGeometry carbine sling anchored cleanly by dark-steel QD sling swivel studs & sockets (+0 Enemy DC!)
    const rifleSlingCurve = _crv([
      _v3(-0.028, 0.012, -0.112),
      _v3(-0.044, -0.048, -0.035),
      _v3(-0.046, -0.076, 0.065),
      _v3(-0.038, -0.046, 0.165),
      _v3(-0.028, 0.008, 0.228),
    ]);
    const rifleSlingMesh = _m(_tub(rifleSlingCurve, 18, 0.0085, 6, false), this.gearMat);
    const qdSocketGeo = _cy(0.0095, 0.0102, 0.008, 8);
    qdSocketGeo.rotateZ(Math.PI / 2);
    const qdStudGeo = _cy(0.0062, 0.0066, 0.014, 8);
    qdStudGeo.rotateZ(Math.PI / 2);
    const qdBtnGeo = _cy(0.0038, 0.0038, 0.005, 8);
    qdBtnGeo.rotateZ(Math.PI / 2);
    const qdBaleGeo = _tor(0.0115, 0.0028, 6, 12);
    for (const [qx, qy, qz] of [[-0.024, 0.012, -0.112], [-0.023, 0.008, 0.228]]) {
      const sock = _m(qdSocketGeo, this.gunMat);
      sock.position.set(qx, qy, qz);
      const stud = _m(qdStudGeo, this.gunMat);
      stud.position.set(qx - 0.007, qy, qz);
      const btn = _m(qdBtnGeo, this.metalAccentMat);
      btn.position.set(qx - 0.0145, qy, qz);
      const bale = _m(qdBaleGeo, this.gunMat);
      bale.position.set(qx - 0.009, qy - 0.006, qz);
      bale.rotation.y = Math.PI / 2;
      carbineStatic.add(sock, stud, btn, bale);
    }
    this._carbineQdSwivelsBuilt = true;

    carbineStatic.add(
      receiver,
      handguard,
      barrel,
      suppressor,
      stockTube,
      buttStock,
      grip,
      foreGrip,
      mag,
      optic,
      brassDefl,
      chargeHdl,
      rifleSlingMesh
    );
    batchStaticLevelMeshes(carbineStatic, []);
    this.weaponRig.add(carbineStatic);

    this._rightGripAnchor = _v3(0.010, -0.072, -0.068);
    this._leftGripAnchor = _v3(-0.018, -0.032, 0.195);

    this.muzzleFlash = _g();
    this.muzzleFlash.position.set(0, 0.014, 0.60);
    const flashMat = new THREE.MeshBasicMaterial({
      map: sharedEnemyFlashTex,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const f1 = _m(_pl(0.38, 0.38), flashMat);
    const f2 = _m(_pl(0.42, 0.22), flashMat);
    f2.rotation.y = Math.PI / 2;
    this.muzzleFlash.add(f1, f2);
    this.muzzleFlash.visible = false;
    this.weaponRig.add(this.muzzleFlash);

    // R07 + R16 Priority #0: Soft Fresnel volumetric enemy weapon-mounted flashlight cone
    // (smooth view-normal Fresnel edge falloff + near-camera fade + soft axial tip/base falloff -> ZERO hard polygon edges!)
    const coneLen = 5.8;
    const wConeGeo = _cy(0.026, 0.88, coneLen, 18, 1, true);
    wConeGeo.translate(0, -coneLen * 0.5, 0);
    wConeGeo.rotateX(-Math.PI / 2); // apex at z=0 (uv.y=1), expanding forward along +Z (uv.y=0)
    this._weaponLightMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      uniforms: { uOpacity: { value: 0.0 } },
      vertexShader: 'varying float vAxial;varying vec3 vNormalView;varying vec3 vViewPos;void main(){vAxial=1.0-uv.y;vec4 mv=modelViewMatrix*vec4(position,1.0);vViewPos=mv.xyz;vNormalView=normalize(normalMatrix*normal);gl_Position=projectionMatrix*mv;}',
      fragmentShader: 'uniform float uOpacity;varying float vAxial;varying vec3 vNormalView;varying vec3 vViewPos;void main(){float fr=pow(clamp(abs(dot(normalize(vNormalView),normalize(-vViewPos))),0.0,1.0),2.2);float cf=smoothstep(0.45,2.2,length(vViewPos));float af=smoothstep(0.0,0.14,vAxial)*(1.0-smoothstep(0.55,1.0,vAxial));float a=fr*cf*af*uOpacity;if(a<0.002)discard;gl_FragColor=vec4(0.76,0.90,1.0,a);}',
    });
    this.weaponLightCone = _m(wConeGeo, this._weaponLightMat);
    this.weaponLightCone.position.set(0.032, 0.016, 0.352);
    this.weaponLightCone.visible = false;
    this.weaponLightCone.renderOrder = 5;
    this.weaponLightCone.userData.skipReflection = true;
    this.weaponRig.add(this.weaponLightCone);

    const buildArmChain = (sx) => {
      const upperGrp = _g();
      const upperStatic = _g();
      // R16 Pillar 4: Rain-dampened waterproof Gore-Tex upper shoulders/sleeves (roughness 0.46) contrasting with dry Cordura vest (0.88)!
      const deltoid = _m(_sp(0.079, 18, 14), this.jacketWetMat);
      deltoid.scale.set(1.04, 1.02, 1.06);
      deltoid.position.set(-sx * 0.012, -0.008, 0);
      deltoid.castShadow = true;
      // R24 Pillar 4: Contoured rain-soaked upper deltoid shoulder cap darkening (merges with upperStatic -> +0 DCs!)
      const deltoidRainCap = _m(_sp(0.0802, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.44), this.shoulderRainSoakMat);
      deltoidRainCap.scale.set(1.04, 1.02, 1.06);
      deltoidRainCap.position.set(-sx * 0.012, -0.007, 0);
      const upperGeo = createSculptedLathe(
        [
          [0.055, -this._upperArmLen],
          [0.065, -this._upperArmLen * 0.52],
          [0.075, -0.02],
        ],
        18,
        1.0,
        1.06
      );
      const upperMesh = _m(upperGeo, this.jacketWetMat);
      upperMesh.castShadow = true;
      // Matte hook-and-loop Velcro sleeve panel backing on BOTH upper shoulders (harmonized with jacketWetMat -> -2 solo DCs!)
      const patch = _m(createBeveledBoxGeometry(0.015, 0.058, 0.074, 0.003, 1), this.patchWetMat);
      patch.position.set(sx * 0.072, -0.085, 0);
      upperStatic.add(deltoid, deltoidRainCap, upperMesh, patch);
      this._unifyLimbFabricShadow(upperStatic);
      batchStaticLevelMeshes(upperStatic, []);
      upperGrp.add(upperStatic);
      // R03 + R16 + R24 Pillar 4: Low-visibility subdued IR/IFF per-guard Velcro unit callsign tab on BOTH upper shoulder sleeves!
      const callsignFace = _m(_pl(0.068, 0.052), this._callsignMat);
      callsignFace.name = sx < 0 ? 'enemy_sleeve_iff_patch_l' : 'enemy_sleeve_iff_patch_r';
      callsignFace.position.set(sx * 0.0805, -0.085, 0);
      callsignFace.rotation.y = sx * (Math.PI / 2);
      callsignFace.userData.skipReflection = true;
      if (sx < 0) this._callsignFace = callsignFace;
      else this._callsignFaceR = callsignFace;
      this._sleeveVelcroIffBuilt = true;
      upperGrp.add(callsignFace);

      const foreGrp = _g();
      const foreStatic = _g();
      const elbowBall = _m(_sp(0.057, 14, 12), this.jacketMat);
      elbowBall.castShadow = true;
      // R04: Articulated matte-polymer tactical elbow pad with Cordura sleeve backing & twin elastic rear straps!
      const elbowBack = _m(_cy(0.056, 0.054, 0.068, 12), this.pouchMat);
      elbowBack.scale.set(1.02, 1.0, 1.06);
      elbowBack.position.set(0, -0.012, -0.006);
      const elbowPad = _m(_sp(0.045, 12, 8), this.gearMat);
      elbowPad.scale.set(0.88, 1.20, 0.56);
      elbowPad.position.set(0, -0.012, -0.045);
      for (const ry of [-0.026, 0.002]) {
        const padRib = _m(_bx(0.046, 0.008, 0.012), this.gearMat);
        padRib.position.set(0, ry, -0.065);
        foreStatic.add(padRib);
      }
      for (const sy of [0.016, -0.042]) {
        const eStrap = _m(_cy(0.059, 0.058, 0.013, 12), this.gearMat);
        eStrap.scale.set(1.02, 1.0, 1.05);
        eStrap.position.set(0, sy, -0.002);
        const eClip = _m(_bx(0.012, 0.016, 0.018), this.gearMat);
        eClip.position.set(sx * 0.060, sy, -0.004);
        foreStatic.add(eStrap, eClip);
      }
      foreStatic.add(elbowBack);

      const foreGeo = createSculptedLathe(
        [
          [0.045, -this._foreArmLen + 0.04],
          [0.053, -this._foreArmLen * 0.60],
          [0.059, -0.02],
        ],
        18,
        0.98,
        1.04
      );
      const foreMesh = _m(foreGeo, this.jacketMat);
      foreMesh.castShadow = true;

      // R04: Compact dark-Cordura tactical wrist-map / GPS pouch strapped onto left forearm!
      if (sx < 0) {
        const mapY = -this._foreArmLen * 0.58;
        const mapPouch = _m(createBeveledBoxGeometry(0.050, 0.090, 0.018, 0.004, 1), this.pouchMat);
        mapPouch.position.set(-0.022, mapY, 0.040);
        mapPouch.rotation.y = -0.42;
        const mapInset = _m(_bx(0.036, 0.060, 0.005), this.gearMat);
        mapInset.position.set(-0.026, mapY, 0.048);
        mapInset.rotation.y = -0.42;
        const mapFlap = _m(_bx(0.042, 0.014, 0.019), this.gearMat);
        mapFlap.position.set(-0.022, mapY + 0.038, 0.041);
        mapFlap.rotation.y = -0.42;
        foreStatic.add(mapPouch, mapInset, mapFlap);
        for (const fy of [mapY + 0.030, mapY - 0.030]) {
          const wStrap = _m(_cy(0.054, 0.052, 0.012, 12), this.gearMat);
          wStrap.scale.set(1.0, 1.0, 1.06);
          wStrap.position.set(0, fy, 0);
          foreStatic.add(wStrap);
        }
        // R26 Pillar 4: Compact dark tactical field watch strapped around guard's left wrist (+0 Enemy DC!)
        const watchTrimMat = this.gearMat.clone();
        watchTrimMat.color.setHex(0x8a98a6);
        watchTrimMat.onBeforeCompile = this.gearMat.onBeforeCompile;
        watchTrimMat.customProgramCacheKey = this.gearMat.customProgramCacheKey;
        const watchY = -this._foreArmLen + 0.068;
        const watchStrap = _m(_cy(0.0485, 0.0485, 0.015, 12), this.bootLugMat);
        watchStrap.scale.set(1.0, 1.0, 1.06);
        watchStrap.position.set(0, watchY, 0);
        const watchBuckle = _m(_bx(0.009, 0.016, 0.007), watchTrimMat);
        watchBuckle.position.set(0.048, watchY, 0.002);
        const watchCaseGrp = _g();
        watchCaseGrp.position.set(-0.036, watchY, 0.028);
        watchCaseGrp.rotation.set(Math.PI * 0.5, 0, 0.90);
        const watchCase = _m(_cy(0.0175, 0.0185, 0.0085, 10), this.bootLugMat);
        const watchBezel = _m(_tor(0.0168, 0.0022, 5, 10), watchTrimMat);
        watchBezel.rotation.x = Math.PI / 2;
        watchBezel.position.y = 0.0042;
        const watchDial = _m(_cy(0.0142, 0.0142, 0.002, 10), this.gearMat);
        watchDial.position.y = 0.0044;
        const watchCrown = _m(_cy(0.0028, 0.0028, 0.005, 6), watchTrimMat);
        watchCrown.rotation.z = Math.PI / 2;
        watchCrown.position.set(0.019, 0.001, 0);
        const watchHand = _m(_bx(0.0022, 0.0012, 0.011), watchTrimMat);
        watchHand.position.set(0.002, 0.0056, -0.002);
        watchHand.rotation.y = 0.45;
        watchCaseGrp.add(watchCase, watchBezel, watchDial, watchCrown, watchHand);
        foreStatic.add(watchStrap, watchBuckle, watchCaseGrp);
        this._leftWristWatchBuilt = true;
      }

      // Velcro wrist cuff + sculpted multi-finger ballistic tactical glove (R21 matte-rubber palm & dark carbon-knuckle armor contrast, +0 DC!)
      const wristCuff = _m(_cy(0.047, 0.048, 0.032, 18), this.gearMat);
      wristCuff.position.set(0, -this._foreArmLen + 0.046, 0);
      const glovePalm = _m(_sp(0.044, 14, 12), this.gearMat);
      glovePalm.scale.set(0.88, 1.04, 1.06);
      glovePalm.position.set(0, -this._foreArmLen, 0.008);
      const palmRubberPad = _m(createBeveledBoxGeometry(0.056, 0.052, 0.020, 0.005, 1), this.bootLugMat);
      palmRubberPad.position.set(0, -this._foreArmLen - 0.004, -0.022);
      const thumbSaddle = _m(createBeveledBoxGeometry(0.024, 0.030, 0.026, 0.004, 1), this.pouchMat);
      thumbSaddle.position.set(-sx * 0.028, -this._foreArmLen - 0.004, 0.004);
      const knuckleGuard = _m(createBeveledBoxGeometry(0.068, 0.028, 0.046, 0.008, 1), this.gloveKnuckleMat);
      knuckleGuard.position.set(0, -this._foreArmLen - 0.014, 0.024);
      // 4 dorsal carbon-knuckle armor domes + curled gloved fingers with matte-rubber grip pads!
      const kDomeGeo = _sp(0.0085, 6, 5);
      for (let fi = 0; fi < 4; fi += 1) {
        const fx = -0.021 + fi * 0.014;
        const kDome = _m(kDomeGeo, this.gloveKnuckleMat);
        kDome.position.set(fx, -this._foreArmLen - 0.014, 0.045);
        const finger = _m(_cy(0.0085, 0.0075, 0.042, 8), this.bootLugMat);
        finger.rotation.x = Math.PI * 0.38;
        finger.position.set(fx, -this._foreArmLen - 0.032, 0.018);
        foreStatic.add(kDome, finger);
      }
      const thumb = _m(_cy(0.0095, 0.0085, 0.038, 8), this.bootLugMat);
      thumb.rotation.z = sx * 0.55;
      thumb.position.set(-sx * 0.036, -this._foreArmLen - 0.012, 0.012);
      // R39 Pillar 4: Mechanix tactical glove molded TPR knuckle ridge & low-profile wrist hook-tab cuff (+0 Enemy DC!)
      const knuckleRidge = _m(_bx(0.064, 0.011, 0.012), this.gloveKnuckleMat);
      knuckleRidge.position.set(0, -this._foreArmLen - 0.007, 0.047);
      const knuckleFlexRib = _m(_bx(0.052, 0.006, 0.008), this.bootLugMat);
      knuckleFlexRib.position.set(0, -this._foreArmLen - 0.019, 0.047);
      const wristHookTab = _m(_bx(0.024, 0.018, 0.012), this.pouchMat);
      wristHookTab.position.set(0, -this._foreArmLen + 0.046, -0.048);
      const wristPullLoop = _m(_bx(0.014, 0.014, 0.008), this.bootLugMat);
      wristPullLoop.position.set(0, -this._foreArmLen + 0.038, -0.052);

      foreStatic.add(elbowBall, elbowPad, foreMesh, wristCuff, glovePalm, palmRubberPad, thumbSaddle, knuckleGuard, thumb, knuckleRidge, knuckleFlexRib, wristHookTab, wristPullLoop);
      this._gloveKnucklePalmContrastBuilt = true;
      this._gloveKnuckleRidgesBuilt = true;
      this._unifyLimbFabricShadow(foreStatic);
      batchStaticLevelMeshes(foreStatic, []);
      foreGrp.add(foreStatic);

      this.upperBodyPivot.add(upperGrp, foreGrp);
      return { upperGrp, foreGrp };
    };

    const leftArm = buildArmChain(-1);
    const rightArm = buildArmChain(1);
    this.leftArmPivot = leftArm.upperGrp;
    this.leftForePivot = leftArm.foreGrp;
    this.rightArmPivot = rightArm.upperGrp;
    this.rightForePivot = rightArm.foreGrp;
  }

  _updateArmsIK() {
    this.weaponRig.updateMatrix();
    this._vGripR.copy(this._rightGripAnchor).applyMatrix4(this.weaponRig.matrix);
    this._vGripL.copy(this._leftGripAnchor).applyMatrix4(this.weaponRig.matrix);

    solveTwoBoneElbow(
      this._vShoulderR,
      this._vGripR,
      this._upperArmLen,
      this._foreArmLen,
      this._poleR,
      this._vElbowR,
      this._vHandR
    );
    orientLimbSegment(
      this.rightArmPivot,
      this._vShoulderR,
      this._vElbowR,
      UP_AXIS,
      this._tmpDir,
      this._tmpX,
      this._tmpZ,
      this._tmpMat
    );
    orientLimbSegment(
      this.rightForePivot,
      this._vElbowR,
      this._vHandR,
      UP_AXIS,
      this._tmpDir,
      this._tmpX,
      this._tmpZ,
      this._tmpMat
    );

    solveTwoBoneElbow(
      this._vShoulderL,
      this._vGripL,
      this._upperArmLen,
      this._foreArmLen,
      this._poleL,
      this._vElbowL,
      this._vHandL
    );
    orientLimbSegment(
      this.leftArmPivot,
      this._vShoulderL,
      this._vElbowL,
      UP_AXIS,
      this._tmpDir,
      this._tmpX,
      this._tmpZ,
      this._tmpMat
    );
    orientLimbSegment(
      this.leftForePivot,
      this._vElbowL,
      this._vHandL,
      UP_AXIS,
      this._tmpDir,
      this._tmpX,
      this._tmpZ,
      this._tmpMat
    );
  }

  // Iter 7 & 10: Attaches a real 3D gunshot wound & crimson soaked-fabric blood decal directly onto the struck bone
  // (moves seamlessly with walking, aiming & death collapse!) + triggers kinetic pain hit-flinch!
  addWound(worldPoint, worldNormal, part = 'torso', incomingDir = null) {
    const slot = this.woundPool[this._nextWoundIdx];
    this._nextWoundIdx = (this._nextWoundIdx + 1) % this.woundPool.length;

    // Select exact anatomical parent bone so decal sticks tightly to body part
    let parent = this.upperBodyPivot;
    let scaleW = 1.0;
    if (part === 'head') {
      parent = this.headGroup;
      scaleW = 0.58;
    } else if (part === 'limb') {
      const localY = worldPoint.y - this.agent.position.y;
      if (localY < 0.86) {
        const toHitX = (worldPoint.x - this.agent.position.x) * Math.cos(this.agent.yaw) - (worldPoint.z - this.agent.position.z) * Math.sin(this.agent.yaw);
        parent = toHitX < 0 ? this.leftLegPivot : this.rightLegPivot;
        scaleW = 0.78;
      } else {
        parent = this.upperBodyPivot;
        scaleW = 0.85;
      }
    }

    this.root.updateMatrixWorld(true);
    const localPos = _v3(worldPoint.x, worldPoint.y, worldPoint.z);
    parent.worldToLocal(localPos);

    // Clamp wound cleanly onto realistic body shell envelope so AABB-corner hits still sit flush on chest/head/limb!
    let localNorm = _v3(
      worldNormal ? worldNormal.x : 0,
      worldNormal ? worldNormal.y : 0,
      worldNormal ? worldNormal.z : 1
    );
    const invParentQuat = new THREE.Quaternion();
    parent.getWorldQuaternion(invParentQuat).invert();
    localNorm.applyQuaternion(invParentQuat).normalize();

    if (parent === this.upperBodyPivot) {
      localPos.x = Math.max(-0.18, Math.min(0.18, localPos.x));
      localPos.y = Math.max(0.06, Math.min(0.46, localPos.y));
      // Snap cleanly onto front/back JPC plate carrier surface (z = ±0.172) or side ribcage
      if (Math.abs(localNorm.z) >= Math.abs(localNorm.x)) {
        localPos.z = (localNorm.z >= 0 ? 0.176 : -0.174);
      } else {
        localPos.x = (localNorm.x >= 0 ? 0.215 : -0.215);
        localPos.z = Math.max(-0.12, Math.min(0.12, localPos.z));
      }
    } else if (parent === this.headGroup) {
      localPos.set(
        Math.max(-0.08, Math.min(0.08, localPos.x)),
        Math.max(0.10, Math.min(0.24, localPos.y)),
        localNorm.z >= 0 ? 0.116 : -0.116
      );
    } else {
      // Thigh/leg surface flush snap
      localPos.x = Math.max(-0.07, Math.min(0.07, localPos.x));
      localPos.y = Math.max(-0.76, Math.min(-0.08, localPos.y));
      localPos.z = localNorm.z >= 0 ? 0.095 : -0.095;
    }

    if (slot.parent && slot.parent !== parent) {
      slot.parent.remove(slot);
    }
    parent.add(slot);
    slot.position.copy(localPos);
    slot.lookAt(localPos.clone().add(localNorm));
    slot.rotateZ((Math.random() - 0.5) * 0.55);
    slot.scale.setScalar(scaleW * (0.85 + Math.random() * 0.35));
    slot.visible = true;

    // Trigger physical pain flinch stagger + post-hit heavy breathing recovery!
    this._flinchTimer = 0.28;
    this._hitRecoveryTimer = 3.2;
    this._flinchPart = part;
    this._flinchSide = incomingDir ? Math.sign(incomingDir.x * Math.cos(this.agent.yaw) - incomingDir.z * Math.sin(this.agent.yaw)) : (Math.random() > 0.5 ? 1 : -1);
  }

  clearWounds() {
    for (const w of this.woundPool) {
      w.visible = false;
      if (w.parent) w.parent.remove(w);
    }
    for (const tw of this.torsoWoundDecals || []) {
      tw.visible = false;
    }
    this._nextWoundIdx = 0;
    this.bloodPool.visible = false;
    this.bloodPool.scale.setScalar(0.05);
    this._bloodPoolProgress = 0;
    this._flinchTimer = 0;
    this._hitRecoveryTimer = 0;
    this._combatBraceCur = 0;
    this._wasLightOn = false;
    if (this.weaponLightCone) this.weaponLightCone.visible = false;
  }

  _clampBodyAboveFloor(groundY, isDead = false) {
    this.root.updateMatrixWorld(true);
    let minWorldY = Infinity;
    if (isDead) {
      if (!this._clampTmpBox) this._clampTmpBox = new THREE.Box3();
      const tb = this._clampTmpBox;
      this.bodyPivot.traverse((o) => {
        if (!o.isMesh || !o.visible || !o.geometry) return;
        if (o.material?.transparent || o.material?.isShaderMaterial) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        tb.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        if (tb.min.y < minWorldY) minWorldY = tb.min.y;
      });
    } else {
      const tmp = this._tmpDir;
      const sampleOn = (obj, pts) => {
        if (!obj) return;
        for (let i = 0; i < pts.length; i += 1) {
          const pt = pts[i];
          tmp.set(pt[0], pt[1], pt[2]).applyMatrix4(obj.matrixWorld);
          if (tmp.y < minWorldY) minWorldY = tmp.y;
        }
      };
      const bootPts = [
        [-0.065, -0.476, -0.075],
        [0.065, -0.476, -0.075],
        [-0.065, -0.476, 0.194],
        [0.065, -0.476, 0.194],
        [0, -0.34, -0.07],
        [0, 0.0, 0.095],
      ];
      sampleOn(this.leftKneePivot, bootPts);
      sampleOn(this.rightKneePivot, bootPts);
    }
    const targetMinY = groundY + 0.002;
    if (minWorldY < targetMinY) {
      this.bodyPivot.position.y += targetMinY - minWorldY;
    }
  }

  sync(timeSeconds = 0, frozen = false, collisionWorld = null) {
    const dt = this._lastSyncTime > 0 ? Math.max(0, Math.min(0.1, timeSeconds - this._lastSyncTime)) : 0.016;
    this._lastSyncTime = timeSeconds;
    if (typeof this._upperBodyBaseY !== 'number') {
      this._upperBodyBaseY = this.upperBodyPivot.position.y;
    }
    const a = this.agent;
    this.root.position.set(a.position.x, a.position.y, a.position.z);
    this.root.rotation.y = a.yaw;
    this.jacketWetMat.roughness = computeEnemyWetRoughness(0.82, 1.0, isPositionIndoors(a.position));

    // R15 Pillar 4: Progressively reveal dark arterial wound & wet blood-spatter decals on torso/vest as HP drops (resets cleanly to 0 on reset()!)
    const woundStage = computeEnemyWoundStage(a.hp, a.config.maxHp);
    if (this.torsoWoundDecals) {
      for (let wi = 0; wi < this.torsoWoundDecals.length; wi += 1) {
        this.torsoWoundDecals[wi].visible = wi < woundStage;
      }
    }

    if (this._flinchTimer > 0) {
      this._flinchTimer = Math.max(0, this._flinchTimer - dt);
    }
    if (this._hitRecoveryTimer > 0) {
      this._hitRecoveryTimer = Math.max(0, this._hitRecoveryTimer - dt);
    }

    if (a.hitFlashTimer > 0) {
      this.vestMat.emissive.setHex(0x9e2624);
      this.vestMat.emissiveIntensity = 1.15;
    } else {
      this.vestMat.emissive.setHex(0x000000);
      this.vestMat.emissiveIntensity = 0.0;
    }

    if (a.state === ENEMY_STATE.DEAD) {
      this.strobeMat.color.setHex(0x20262c);
      this.strobeMat.emissive.setHex(0x000000);
      this.strobeMat.emissiveIntensity = 0.0;
    } else if (a.state === ENEMY_STATE.COMBAT) {
      this.strobeMat.color.setHex(0xe8483c);
      this.strobeMat.emissive.setHex(0xd92c20);
      this.strobeMat.emissiveIntensity = 1.4;
    } else if (a.state === ENEMY_STATE.INVESTIGATE || a.state === ENEMY_STATE.SEARCH) {
      this.strobeMat.color.setHex(0xeab547);
      this.strobeMat.emissive.setHex(0xd49422);
      this.strobeMat.emissiveIntensity = 1.1;
    } else {
      this.strobeMat.color.setHex(0x45c49b);
      this.strobeMat.emissive.setHex(0x1f8c6b);
      this.strobeMat.emissiveIntensity = 0.65;
    }

    if (a.state === ENEMY_STATE.DEAD) {
      const p = Math.min(1, a.deathAnimProgress);
      const ease = 1 - (1 - p) * (1 - p);
      const df = a.deathFall || {
        fallsForward: false,
        fallPitch: -1.44,
        fallRoll: 0.22,
        fallYawTwist: 0.16,
        poolOffsetLocal: { x: -0.08, z: -0.64 },
      };
      // R05 Pillar 4 + Wall-Aware Anti-Clipping: Directional ballistic collapse rotated cleanly away from walls & clamped above floor!
      this.root.rotation.y = a.yaw + ease * (df.fallYawOffset || 0);
      this.bodyPivot.rotation.set(ease * df.fallPitch, ease * df.fallYawTwist * 0.35, ease * df.fallRoll);
      this.bodyPivot.position.set(ease * df.poolOffsetLocal.x * 0.18, ease * (df.fallsForward ? 0.12 : 0.16), 0);
      this.pelvisGroup.position.y = 0.89 - ease * 0.20;
      this.upperBodyPivot.rotation.set(
        ease * (df.fallsForward ? 0.18 : -0.14),
        ease * df.fallYawTwist,
        ease * df.fallRoll * 0.25
      );
      this.headGroup.rotation.set(
        ease * (df.fallsForward ? 0.24 : -0.22),
        ease * (0.28 + df.fallYawTwist * 0.5),
        -ease * (0.14 + df.fallRoll * 0.35)
      );

      this.leftLegPivot.rotation.x = ease * (df.fallsForward ? -0.18 : 0.28);
      this.leftKneePivot.rotation.x = ease * (df.fallsForward ? 0.42 : 0.55);
      this.rightLegPivot.rotation.x = ease * (df.fallsForward ? -0.12 : 0.16);
      this.rightKneePivot.rotation.x = ease * (df.fallsForward ? 0.32 : 0.36);

      this.weaponRig.position.set(0.24, 0.24, 0.14);
      this.weaponRig.rotation.set(1.28, -0.35, 0.72);
      if (this.whipAntennaPivot) {
        this.whipAntennaPivot.rotation.set(-0.28 * ease - 0.12, 0, 0.12 + df.fallRoll * 0.4 * ease);
      }
      this._updateArmsIK();
      // Guarantee fallen legs, torso, helmet & carbine rest flush on top of floor (zero underground sinking!)
      this._clampBodyAboveFloor(a.position.y, true);

      this.muzzleFlash.visible = false;
      if (this.weaponLightCone) {
        if (this._wasLightOn && p < 0.24) {
          const flick = Math.sin(timeSeconds * 78.0 + a.seedOffset) > 0.15 ? (1 - p / 0.24) * 0.11 : 0;
          this.weaponLightCone.visible = flick > 0.005;
          this._weaponLightMat.uniforms.uOpacity.value = flick;
        } else {
          this.weaponLightCone.visible = false;
          this._wasLightOn = false;
        }
      }
      this.contactShadow.scale.set(1.28, 1, 1.78);
      this.contactShadow.position.set(ease * df.poolOffsetLocal.x * 0.65, 0.018, ease * df.poolOffsetLocal.z * 0.88);

      // R05 Pillar 4: Expanding dark glossy wet arterial blood pool directly beneath downed torso (~1.8s smooth growth!)
      if (p > 0.18) {
        this._bloodPoolProgress = Math.min(1, this._bloodPoolProgress + dt / 1.8);
        const poolEase = 1 - Math.pow(1 - this._bloodPoolProgress, 2.2);
        this.bloodPool.position.set(df.poolOffsetLocal.x, 0.025, df.poolOffsetLocal.z);
        this.bloodPool.visible = true;
        this.bloodPool.scale.set(0.16 + poolEase * 1.04, 1, 0.18 + poolEase * 1.14);
      }
      this._lastBreathVaporState = computeEnemyBreathVaporState(timeSeconds, 0, frozen, false);
      if (this._breathVaporMesh) {
        this._breathVaporMesh.visible = false;
        this._breathVaporMat.opacity = 0;
      }
      return;
    }

    this.contactShadow.scale.set(1, 1, 1);
    this.contactShadow.position.set(0, 0.018, 0);
    this.bloodPool.visible = false;
    this.bodyPivot.rotation.set(0, 0, 0);
    this.bodyPivot.position.set(0, 0, 0);

    const speed = Math.hypot(a.velocity.x, a.velocity.z);
    const moveBlend = Math.min(1, speed / 2.2);
    const aiming = a.state === ENEMY_STATE.COMBAT || a.state === ENEMY_STATE.SEARCH;
    const alert = aiming || a.state === ENEMY_STATE.INVESTIGATE;
    const injuredFactor = a.hp < a.config.maxHp ? 1.0 - a.hp / Math.max(1, a.config.maxHp) : 0;
    const recoveryFactor = Math.max(this._hitRecoveryTimer / 3.2, injuredFactor * 0.72);
    // R14 Pillar 4: Deterministic living breathing rise & gentle rifle micro-sway (strictly phase 0 when ?freeze=1!)
    const breathPose = computeEnemyBreathingPose(a.state, timeSeconds, a.seedOffset, frozen, recoveryFactor);
    this._lastBreathingPose = breathPose;
    const bv = this._lastBreathVaporState = computeEnemyBreathVaporState(timeSeconds, breathPose.phase, frozen, a.isAlive());
    if (this._breathVaporMesh) {
      this._breathVaporMesh.visible = bv.visible; this._breathVaporMat.opacity = bv.opacity;
      this._breathVaporMesh.scale.setScalar(bv.scale); this._breathVaporMesh.position.set(0, bv.offsetY, bv.offsetZ);
    }
    const breath = frozen ? 0 : Math.sin(breathPose.phase) * (1.0 + recoveryFactor * 1.15);
    const alertScanSway = frozen
      ? 0
      : alert
        ? Math.sin(timeSeconds * 1.65 + a.seedOffset * 1.3) * 0.055 * (1 - moveBlend * 0.5)
        : 0;
    const weightShift = frozen
      ? 0
      : Math.sin(timeSeconds * (0.85 + recoveryFactor * 0.45) + a.seedOffset) * (0.012 + recoveryFactor * 0.008) * (1 - moveBlend);

    const ph = a.walkPhase;
    // R08 Pillar 4: Wounded asymmetric limp cadence when HP < 50% (favoring injured right leg + pelvis dip + defensive hunch!)
    const limpFactor = computeWoundedLimpFactor(a.hp, a.config.maxHp);
    const limpStepWave = Math.max(0, Math.sin(ph));
    const leftThighWalk = Math.sin(ph) * 0.48;
    const rightThighWalk = -Math.sin(ph) * 0.48 * (1 - limpFactor * 0.36);
    const leftKneeWalk = Math.max(0.06, -Math.cos(ph) * 0.58 + 0.28);
    const rightKneeWalk = Math.max(0.06, Math.cos(ph) * 0.58 * (1 - limpFactor * 0.26) + 0.28 + limpFactor * 0.12);

    // R10 Pillar 4: Subtle mid-range combat shooting crouch-lean brace (8m..28m COMBAT, zero hitbox/TTK change!)
    const targetBrace = computeCombatBraceFactor(a.state, a.combatTargetDist);
    if (typeof this._combatBraceCur !== 'number') this._combatBraceCur = targetBrace;
    else this._combatBraceCur += (targetBrace - this._combatBraceCur) * (dt <= 0 ? 1 : Math.min(1, dt * 6.5));
    const brace = this._combatBraceCur * (1 - moveBlend * 0.65);

    const idleLThigh = (aiming ? -0.18 : -0.12) - brace * 0.14;
    const idleLKnee = (aiming ? 0.26 : 0.16) + brace * 0.22;
    const idleRThigh = (aiming ? 0.14 : 0.08) + brace * 0.10;
    const idleRKnee = (aiming ? 0.22 : 0.14) + brace * 0.18;

    this.leftLegPivot.rotation.x = idleLThigh * (1 - moveBlend) + leftThighWalk * moveBlend;
    this.leftKneePivot.rotation.x = idleLKnee * (1 - moveBlend) + leftKneeWalk * moveBlend;
    this.rightLegPivot.rotation.x = idleRThigh * (1 - moveBlend) + rightThighWalk * moveBlend;
    this.rightKneePivot.rotation.x = idleRKnee * (1 - moveBlend) + rightKneeWalk * moveBlend;

    const walkBounce = Math.abs(Math.cos(ph)) * 0.028 * moveBlend;
    const limpPelvisDip = limpStepWave * 0.065 * limpFactor * moveBlend;
    const limpSideShift = Math.sin(ph) * 0.028 * limpFactor * moveBlend;
    const stagger = computeLowHpStaggerPose(a.lowHpStaggerTimer);
    this._lastLowHpStagger = stagger;

    this.pelvisGroup.position.set(
      weightShift + limpSideShift,
      0.89 - (aiming ? 0.032 : 0.012) - brace * 0.052 - recoveryFactor * 0.014 - limpPelvisDip - stagger.pelvisDrop + walkBounce,
      0
    );

    // R06 Pillar 4: Deterministic 0.22s ballistic hit-flinch stagger (torso, shoulders & weapon recoil) + firing recoil!
    // R09 Pillar 4: Brief 0.35s tactical alert-transition chin-dip toward shoulder-mic + rifle snap-up!
    // R17 Pillar 4: Brief 0.18s heavy torso stagger when crossing below 50% HP!
    const flinch = computeHitFlinchPose(a.hitFlinchTimer, a.hitFlinchDir, a.yaw);
    const alertPose = computeAlertTransitionPose(a.alertTransitionTimer);
    const woundedHunch = recoveryFactor * 0.065 + limpFactor * (0.105 + limpStepWave * 0.045 * moveBlend);
    const limpTorsoRoll = limpFactor * (0.065 + limpStepWave * 0.068 * moveBlend);

    const recFrac = Math.max(0, Math.min(1, (a.fireRecoilTimer || 0) / 0.14));
    const fireRecoil = recFrac > 0 ? Math.sin(recFrac * Math.PI) * (0.45 + 0.55 * recFrac) : 0;

    this.upperBodyPivot.position.y = this._upperBodyBaseY + breathPose.chestRiseY;
    this.upperBodyPivot.rotation.set(
      (aiming ? 0.09 : 0.035) + brace * 0.085 + woundedHunch + breathPose.shoulderPitch + flinch.torsoPitch + stagger.torsoPitch - fireRecoil * 0.068,
      (aiming ? 0.26 : 0.16 + Math.sin(ph) * 0.06 * moveBlend) + brace * 0.06 + alertScanSway + flinch.torsoYaw + fireRecoil * 0.034,
      -weightShift * 1.4 + limpTorsoRoll + flinch.torsoRoll + stagger.torsoRoll + alertScanSway * 0.25
    );

    const headScanYaw = frozen ? 0 : computeEnemyHeadScanYaw(a.state, timeSeconds, a.seedOffset);
    this.headGroup.rotation.set(
      (aiming ? -0.04 : -0.01 + breath * 0.016) +
        alertPose.chinDipPitch +
        (this._flinchPart === 'head' ? flinch.torsoPitch * 1.25 : flinch.torsoPitch * 0.55) +
        fireRecoil * 0.032,
      (aiming ? -0.26 : -0.16) + headScanYaw + alertPose.chinDipYaw,
      (aiming ? 0.04 + alertScanSway * 0.3 : 0) + alertPose.chinDipRoll
    );

    const recoilKick = Math.max(a.muzzleFlashTimer > 0 ? 0.022 : 0, fireRecoil * 0.044);
    const sway = Math.sin(ph) * 0.014 * moveBlend;
    const patPosX = 0.055 + sway + breathPose.rifleSwayX;
    const patPosY = 0.285 + breathPose.rifleSwayY;
    const patPosZ = 0.245 + flinch.weaponKickZ * 0.75;
    const patRotX = 0.28 + flinch.weaponPitch * 0.8;
    const patRotY = -0.58 + alertScanSway * 0.5;
    const patRotZ = 0.14 + flinch.torsoRoll * 0.4 + breathPose.rifleRollZ;

    if (aiming) {
      const rb = alertPose.rifleRaiseBlend;
      const aimPosX = 0.145 + brace * 0.014 + alertScanSway * 0.06 + breathPose.rifleSwayX * 0.5;
      const aimPosY = 0.365 - brace * 0.012 + breathPose.rifleSwayY * 0.8;
      const aimPosZ = 0.265 - brace * 0.010 - recoilKick + flinch.weaponKickZ;
      const aimRotX = -0.015 - recoilKick * 1.9 - fireRecoil * 0.12 - breath * 0.008 + flinch.weaponPitch;
      const aimRotY = -0.26 - alertScanSway * 0.4 + flinch.torsoYaw * 0.35;
      const aimRotZ = 0.03 + flinch.torsoRoll * 0.45 + breathPose.rifleRollZ * 0.4;
      this.weaponRig.position.set(
        patPosX + (aimPosX - patPosX) * rb,
        patPosY + (aimPosY - patPosY) * rb,
        patPosZ + (aimPosZ - patPosZ) * rb
      );
      this.weaponRig.rotation.set(
        patRotX + (aimRotX - patRotX) * rb,
        patRotY + (aimRotY - patRotY) * rb,
        patRotZ + (aimRotZ - patRotZ) * rb
      );
    } else {
      this.weaponRig.position.set(patPosX, patPosY, patPosZ);
      this.weaponRig.rotation.set(patRotX, patRotY, patRotZ);
    }

    // R17 Pillar 4: Dynamic storm-wind & stride PRC-152 whip-antenna flex (strictly 0 when frozen === true!)
    const stormWind = frozen ? 0 : getWindGust(timeSeconds).strength;
    const antennaFlex = computeEnemyAntennaFlex(timeSeconds, speed, stormWind, frozen);
    this._lastAntennaFlex = antennaFlex;
    if (this.whipAntennaPivot) {
      this.whipAntennaPivot.rotation.set(
        -0.12 + antennaFlex.pitchRad + flinch.torsoPitch * 1.65,
        0,
        0.07 + antennaFlex.rollRad + flinch.torsoRoll * 2.1
      );
    }

    this._updateArmsIK();
    // Guarantee alive combat/patrol/brace boots rest flush on concrete (zero 5-10cm ankle sinking!)
    this._clampBodyAboveFloor(a.position.y, false);

    this.muzzleFlash.visible = a.muzzleFlashTimer > 0;
    if (this.muzzleFlash.visible) {
      this.muzzleFlash.rotation.z = Math.random() * Math.PI;
    }

    // R07 Pillar 5 + Wall Anti-Clipping: Enemy weapon-mounted flashlight cone clamps cleanly against solid walls!
    if (this.weaponLightCone) {
      const lightInt = computeEnemyLightIntensity(a.state, a.isAlive());
      if (lightInt > 0.001) {
        this._wasLightOn = true;
        this.weaponLightCone.visible = true;
        this._weaponLightMat.uniforms.uOpacity.value = lightInt * 0.145;
        if (collisionWorld) {
          this.root.updateMatrixWorld(true);
          this._tmpX.set(0, 0, 0).applyMatrix4(this.weaponLightCone.matrixWorld);
          this._tmpZ.set(0, 0, 1).applyMatrix4(this.weaponLightCone.matrixWorld).sub(this._tmpX).normalize();
          const coneHit = collisionWorld.raycast(
            { x: this._tmpX.x, y: this._tmpX.y, z: this._tmpX.z },
            { x: this._tmpZ.x, y: this._tmpZ.y, z: this._tmpZ.z },
            5.8,
            'sight'
          );
          const clampedLen = coneHit ? Math.max(0.22, coneHit.distance - 0.08) : 5.8;
          this.weaponLightCone.scale.z = Math.max(0.04, Math.min(1.0, clampedLen / 5.8));
        } else {
          this.weaponLightCone.scale.z = 1.0;
        }
      } else {
        this._wasLightOn = false;
        this.weaponLightCone.visible = false;
      }
    }
  }

  getTacticalGearDiagnostics() {
    const visibleTorsoWounds = (this.torsoWoundDecals || []).filter((w) => w.visible).length;
    return {
      hasBallisticGoggles: Boolean(this._ballisticGogglesBuilt),
      hasCatTourniquet: Boolean(this._catTourniquetBuilt),
      hasBootMudWeathering: Boolean(this._bootMudWeatheringBuilt),
      hasKneePadStraps: Boolean(this._kneePadStrapsBuilt),
      hasKneePadGrime: Boolean(this._kneePadGrimeBuilt),
      titaniumBuckleRoughness: this.metalAccentMat?.roughness ?? null,
      titaniumBuckleMetalness: this.metalAccentMat?.metalness ?? null,
      lastAntennaFlex: this._lastAntennaFlex || { pitchRad: 0, rollRad: 0, tipBend: 0 },
      lastLowHpStagger: this._lastLowHpStagger || { active: false, intensity: 0, torsoPitch: 0, torsoRoll: 0, pelvisDrop: 0 },
      hasPttHeadsetCable: Boolean(this._pttHeadsetCableBuilt),
      hasHelmetVelcroIffPatch: Boolean(this._helmetVelcroIffBuilt),
      hasSleeveVelcroIffPatch: Boolean(this._sleeveVelcroIffBuilt),
      hasRearHydrationPack: Boolean(this._rearHydrationPackBuilt),
      hasHydrationSipTube: Boolean(this._rearHydrationPackBuilt),
      hasHydrationBiteValve: Boolean(this._rearHydrationPackBuilt),
      hasBattleBeltDumpPouch: Boolean(this._battleBeltDumpPouchBuilt),
      hasDumpPouchCinchRim: Boolean(this._battleBeltDumpPouchBuilt),
      dumpPouchPos: { x: -0.106, y: -0.014, z: -0.178 },
      helmetRoughness: this.helmetMat?.roughness ?? null,
      hasTraumaShears: Boolean(this._traumaShearsBuilt),
      hasGrimLocCarabiner: Boolean(this._grimLocBuilt),
      traumaShearsPos: { x: -0.082, y: 0.335, z: 0.170 },
      grimLocPos: { x: 0.118, y: 0.395, z: 0.168 },
      hasPvs31CoiledPowerCable: Boolean(this._pvs31CoiledCableBuilt),
      pvs31CableCoilTurns: 11,
      pvs31ArcRetentionClips: 2,
      hasBootLugSoleContrast: Boolean(this._bootLugContrastBuilt),
      bootLugColorHex: this.bootLugMat?.color?.getHex() ?? null,
      hasHelmetStrobeRetentionWire: Boolean(this._strobeRetentionWireBuilt),
      strobeRetentionSpan: { strobeY: 0.282, counterweightY: 0.206, strobeZ: -0.062, counterweightZ: -0.132 },
      hasGloveKnucklePalmContrast: Boolean(this._gloveKnucklePalmContrastBuilt),
      glovePalmRubberColorHex: this.bootLugMat?.color?.getHex() ?? null,
      gloveKnuckleCarbonColorHex: this.gloveKnuckleMat?.color?.getHex() ?? null,
      iffCallsign: this.iffCallsign,
      availableCallsignVariants: ENEMY_CALLSIGN_VARIANTS,
      hasRainSoakedShoulderDarkening: Boolean(this._rainSoakedShoulderBuilt),
      shoulderSoakColorHex: this.shoulderRainSoakMat?.color?.getHex() ?? null,
      hasKneePadBorderContrast: Boolean(this._kneePadBorderContrastBuilt),
      kneeSeamColorHex: this.kneeSeamWetMat?.color?.getHex() ?? null,
      goreTexRoughness: this.jacketWetMat?.roughness ?? null,
      corduraVestRoughness: this.vestMat?.roughness ?? null,
      torsoWoundCount: (this.torsoWoundDecals || []).length,
      visibleTorsoWoundCount: visibleTorsoWounds,
      goggleRoughness: this.goggleMat?.roughness ?? null,
      goggleMetalness: this.goggleMat?.metalness ?? null,
      hasShoulderSpeakerMic: Boolean(this._shoulderSpeakerMicBuilt),
      speakerMicPos: { x: -0.092, y: 0.456, z: 0.142 },
      speakerMicGrilleRibCount: 3,
      hasSpeakerMicLapelClip: Boolean(this._shoulderSpeakerMicBuilt),
      hasSpeakerMicSidePtt: Boolean(this._shoulderSpeakerMicBuilt),
      hasGoggleScuffContrast: Boolean(this.goggleMat?.roughnessMap),
      goggleRimSheenStrength: 0.30,
      hasCarbinePeqModule: Boolean(this._carbinePeqModuleBuilt),
      peqModulePos: { x: 0, y: 0.056, z: 0.225 },
      peqEmitterCount: 2,
      hasPeqSelectorDial: Boolean(this._carbinePeqModuleBuilt),
      hasCarbineQdSlingSwivels: Boolean(this._carbineQdSwivelsBuilt),
      qdSwivelCount: 2,
      hasWilcoxG24Shroud: Boolean(this._wilcoxG24Built),
      shroudMountScrewCount: 3,
      hasG24BreakawayArm: Boolean(this._wilcoxG24Built),
      hasPvs31ArticulatingBridge: Boolean(this._wilcoxG24Built),
      nvgBridgeGapMeters: 0,
      hasLeftWristTacticalWatch: Boolean(this._leftWristWatchBuilt),
      leftWristWatchPos: { x: -0.036, y: -0.207, z: 0.028 },
      hasCarbinePressureSwitchPad: Boolean(this._carbinePressureSwitchBuilt),
      carbineZipTieCount: 2,
      hasWeaponLightSwitchLead: Boolean(this._carbinePressureSwitchBuilt),
      hasCounterweightStatusLed: Boolean(this._counterweightStatusLedBuilt),
      counterweightLedEmissiveIntensity: 0.20,
      hasHolsterRetentionBuckles: Boolean(this._holsterRetentionBucklesBuilt),
      holsterRetentionBuckleCount: 2,
      hasHelmetSideIrGlintPatches: Boolean(this._helmetIrGlintBuilt),
      helmetIrGlintPatchCount: 2,
      hasBootLaceEyelets: Boolean(this._bootLaceEyeletsBuilt),
      bootLaceEyeletCount: 12,
      hasBootAnkleGaiterRim: Boolean(this._bootAnkleGaiterBuilt),
      hasCummerbundSidePouches: Boolean(this._cummerbundSidePouchesBuilt),
      cummerbundSidePouchCount: 2,
      hasAcousticTubeEarpiece: Boolean(this._acousticTubeEarpieceBuilt),
      acousticTubeCoilTurns: 9,
      hasNvgFlipCaps: Boolean(this._nvgFlipCapsBuilt),
      nvgFlipCapCount: 2,
      hasAntennaRetentionLoop: Boolean(this._antennaRetentionLoopBuilt),
      hasShoulderDRings: Boolean(this._shoulderDRingsBuilt),
      shoulderDRingCount: 2,
      hasHydrationKeepers: Boolean(this._hydrationKeepersBuilt),
      hydrationKeeperCount: 2,
      hasIfakRedPullTab: Boolean(this._ifakRedPullTabBuilt),
      hasRifleMagPullLoop: Boolean(this._rifleMagPullLoopBuilt),
      hasColdBreathVapor: Boolean(this._coldBreathVaporBuilt),
      hasBootPullLoops: Boolean(this._bootPullLoopsBuilt),
      bootPullLoopCount: 2,
      hasRearDragHandle: Boolean(this._rearDragHandleBuilt),
      hasChemLightBundle: Boolean(this._chemLightBundleBuilt),
      chemLightCount: 2,
      hasArcRailEarproArms: Boolean(this._arcRailEarproArmsBuilt),
      earproSwivelArmCount: 4,
      hasKneepadRivets: Boolean(this._kneepadRivetsBuilt),
      kneepadRivetCount: 6,
      hasKneepadCalfStraps: Boolean(this._kneepadCalfStrapsBuilt),
      hasBeltCarabiner: Boolean(this._beltCarabinerBuilt),
      hasRadioGooseneckBase: Boolean(this._radioGooseneckBaseBuilt),
      hasHelmetVelcroPanels: Boolean(this._helmetVelcroPanelsBuilt),
      hasBootGussetTongues: Boolean(this._bootGussetTonguesBuilt),
      hasAdminZipperPulls: Boolean(this._adminZipperPullsBuilt),
      hasGloveKnuckleRidges: Boolean(this._gloveKnuckleRidgesBuilt),
      hasHolsterAntiSlipStrap: Boolean(this._holsterAntiSlipStrapBuilt),
      hasNvgBatteryVelcroStrap: Boolean(this._nvgBatteryVelcroStrapBuilt),
      hasMagPouchBungeeTabs: Boolean(this._magPouchBungeeTabsBuilt),
      magPouchBungeeCount: 3,
      hasShoulderSeamTape: Boolean(this._shoulderSeamTapeBuilt),
      hasHelmetShockCordWeb: Boolean(this._helmetShockCordWebBuilt),
      hasDumpPouchDrawstring: Boolean(this._dumpPouchDrawstringBuilt),
      hasKneepadCordEyelets: Boolean(this._kneepadCordEyeletsBuilt),
      hasPttShroudGuard: Boolean(this._pttShroudGuardBuilt),
      hasCommsKeeperLoops: Boolean(this._commsKeeperLoopsBuilt),
      commsKeeperLoopCount: 2,
      hasBallisticNeckCollar: Boolean(this._ballisticNeckCollarBuilt),
      hasBootSpeedLaceHooks: Boolean(this._bootSpeedLaceHooksBuilt),
      bootSpeedLaceHookPairsPerBoot: 3,
      hasTraumaShearsPouch: Boolean(this._traumaShearsPouchBuilt),
      traumaShearsRingCount: 2,
      hasWilcoxL4G24Knob: Boolean(this._wilcoxL4G24KnobBuilt),
      hasHelmetIrStrobe: Boolean(this._helmetIrStrobeBuilt),
      hasLumbarDragHandle: Boolean(this._lumbarDragHandleBuilt),
      hasBootMudCuffs: Boolean(this._bootMudCuffsBuilt),
      hasBoomMicWindscreen: Boolean(this._boomMicWindscreenBuilt),
      hasHelmetRailClip: Boolean(this._helmetRailClipBuilt),
      lastBreathVaporState: this._lastBreathVaporState || computeEnemyBreathVaporState(0, 0, true, true),
      qdSwivelPositions: [
        { x: -0.024, y: 0.012, z: -0.112 },
        { x: -0.023, y: 0.008, z: 0.228 },
      ],
      lastBreathingPose: this._lastBreathingPose || {
        phase: 0,
        chestRiseY: 0,
        shoulderPitch: 0,
        rifleSwayX: 0,
        rifleSwayY: 0,
        rifleRollZ: 0,
      },
    };
  }

  getMuzzleWorldPosition() {
    this.root.updateMatrixWorld(true);
    const out = _v3(0, 0.014, 0.58);
    this.weaponRig.localToWorld(out);
    return { x: out.x, y: out.y, z: out.z };
  }

  // Exact carbine ejection port world position & outward ejection vector (right side of enemy carbine = local -X!)
  getEjectionPortWorldPose() {
    this.root.updateMatrixWorld(true);
    const port = _v3(-0.034, 0.018, -0.015);
    this.weaponRig.localToWorld(port);
    const dirTarget = _v3(-0.92, 0.55, -0.22);
    this.weaponRig.localToWorld(dirTarget);
    dirTarget.sub(port).normalize();
    return {
      position: { x: port.x, y: port.y, z: port.z },
      dir: { x: dirTarget.x, y: dirTarget.y, z: dirTarget.z },
    };
  }

  dispose() {
    this.jacketWetMat.dispose();
    this.shoulderRainSoakMat.dispose();
    this.patchWetMat.dispose();
    this.jacketMat.dispose();
    this.pantsMat.dispose();
    this.kneeSeamWetMat.dispose();
    this.vestMat.dispose();
    this.pouchMat.dispose();
    this.helmetMat.dispose();
    this.gearMat.dispose();
    this.bootMat.dispose();
    this.bootDustMat.dispose();
    this.bootMudMat.dispose();
    this.bootMudCuffMat.dispose();
    this.bootLugMat.dispose();
    this.bootEyeletMat.dispose();
    this.gloveKnuckleMat.dispose();
    this.kneeScuffMat.dispose();
    this.headFaceMat.dispose();
    this.goggleMat.dispose();
    this.metalAccentMat.dispose();
    this.gunMat.dispose();
    this.strobeMat.dispose();
    this.nvgLensMat.dispose();
    if (this._breathVaporMat) this._breathVaporMat.dispose();
    if (this._weaponLightMat) this._weaponLightMat.dispose();
  }
}
