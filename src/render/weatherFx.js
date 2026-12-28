// Rainy-night atmospheric effects:
// 1. Stormy gradient Sky Dome shader with moonlight cloud wisps & subtle distant sheet-lightning flashes
// 2. GPU vertex-shader camera-local 3D rain streaks with indoor roof exclusion
// 3. GPU ground-level raindrop impact splash bursts (indoor-occluded!)
// 4. Animated dam sluice waterfall discharge sheets & mist foam
// 5. Rain-rippled wet spillway water shader with warm-lamp & alarm reflections
// 6. Soft volumetric lamp light cones & drifting canyon mist layers

import * as THREE from 'three';
import { createSeededRng, GAME_CONFIG } from '../config/gameConfig.js';

// Deterministic subtle distant storm sheet-lightning pulse (returns 0..1 intensity).
export function computeStormLightning(timeSeconds) {
  const period = 23.0;
  const phase = timeSeconds % period;
  // Crisp double-flicker flash near second 14.5 of each cycle
  const f1 = Math.exp(-Math.pow((phase - 14.5) / 0.08, 2));
  const f2 = Math.exp(-Math.pow((phase - 14.74) / 0.14, 2)) * 0.65;
  return Math.min(1.0, f1 + f2);
}

// R16 Pillar 1: Deterministic pooled glistening raindrop drip-bead solver for M-01A suppressor/handguard underside!
export const SUPPRESSOR_DRIP_ANCHORS = [
  { x: 0, y: -0.0085, z: -0.742, period: 1.55, phase: 0.12, dropDist: 0.105 },
  { x: -0.004, y: -0.0085, z: -0.668, period: 1.85, phase: 0.54, dropDist: 0.098 },
  { x: 0.003, y: -0.025, z: -0.458, period: 2.05, phase: 0.31, dropDist: 0.092 },
  { x: -0.006, y: -0.025, z: -0.362, period: 1.72, phase: 0.78, dropDist: 0.088 },
];

export function computeSuppressorDripStates(opticWetness = 0, timeSeconds = 0, isIndoors = false, adsBlend = 0) {
  const wet = Math.max(0, Math.min(1, Number(opticWetness) || 0)), ads = Math.max(0, Math.min(1, Number(adsBlend) || 0));
  const active = !isIndoors && wet > 0.35 && ads < 0.72;
  const wg = active ? Math.min(1, (wet - 0.35) / 0.45) * (1 - Math.max(0, (ads - 0.35) / 0.37)) : 0;
  const t = Math.max(0, Number(timeSeconds) || 0);
  const beads = SUPPRESSOR_DRIP_ANCHORS.map((a) => {
    if (!active) return { x: a.x, y: a.y, z: a.z, size: 0, alpha: 0, cycle: 0 };
    const c = ((t / a.period) + a.phase) % 1;
    const grow = c < 0.42 ? c / 0.42 : (c - 0.42) / 0.58;
    const dy = c < 0.42 ? -grow * 0.0055 : -0.0055 - grow * grow * a.dropDist;
    const size = c < 0.42 ? 0.45 + grow * 0.55 : 1 - grow * 0.35;
    const alpha = (c < 0.42 ? 0.35 + grow * 0.65 : 1 - grow * grow) * wg;
    return { x: a.x, y: +(a.y + dy).toFixed(5), z: a.z, size: +size.toFixed(4), alpha: +Math.max(0, alpha).toFixed(4), cycle: +c.toFixed(4) };
  });
  return { active, wetGain: +wg.toFixed(4), beads };
}

export function createRainNightSkyDome() {
  const geo = new THREE.SphereGeometry(420, 32, 20);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uLightning: { value: 0 },
      uHorizonColor: { value: new THREE.Vector3(0.095, 0.175, 0.275) },
      uZenithColor: { value: new THREE.Vector3(0.022, 0.048, 0.098) },
      uWarmGlowColor: { value: new THREE.Vector3(0.45, 0.32, 0.16) },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uLightning;
      uniform vec3 uHorizonColor;
      uniform vec3 uZenithColor;
      uniform vec3 uWarmGlowColor;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p *= 2.02;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);

        vec3 horizon = uHorizonColor;
        vec3 midSky = mix(uHorizonColor, uZenithColor, 0.56);
        vec3 zenith = uZenithColor;

        vec3 col = mix(horizon, midSky, smoothstep(0.0, 0.28, h));
        col = mix(col, zenith, smoothstep(0.24, 0.85, h));

        vec2 uv = d.xz / (d.y + 0.32) * 1.4 + vec2(uTime * 0.014, uTime * 0.008);
        float clouds = fbm(uv);
        float cloudMask = smoothstep(0.36, 0.78, clouds) * smoothstep(0.02, 0.35, h);
        col = mix(col, uHorizonColor * 1.35, cloudMask * 0.44);

        // Diffused moon halo behind overcast storm clouds
        vec3 moonDir = normalize(vec3(-0.32, 0.42, -0.85));
        float mDot = max(dot(d, moonDir), 0.0);
        float moonHalo = pow(mDot, 9.0) * 0.32 + pow(mDot, 64.0) * 0.48;
        col += vec3(0.58, 0.78, 1.0) * moonHalo * (1.0 - cloudMask * 0.45);

        // Subtle distant sheet-lightning cloud illumination over the northern canyon mountains!
        if (uLightning > 0.01) {
          vec3 boltDir = normalize(vec3(0.22, 0.28, -0.92));
          float flashCone = pow(max(dot(d, boltDir), 0.0), 3.0);
          col += vec3(0.46, 0.66, 0.96) * uLightning * (0.28 + flashCone * 0.55) * (0.5 + cloudMask * 0.8);
        }

        // Warm atmospheric facility bounce near low horizon
        float warmGlow = exp(-abs(d.y) * 9.5) * 0.14;
        col += uWarmGlowColor * warmGlow;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  return {
    mesh,
    update(timeSeconds, cameraPos, lightning = 0) {
      mat.uniforms.uTime.value = timeSeconds;
      mat.uniforms.uLightning.value = lightning;
      mesh.position.copy(cameraPos);
    },
    setPalette(atmo = {}) {
      if (Array.isArray(atmo.skyHorizon)) mat.uniforms.uHorizonColor.value.set(...atmo.skyHorizon);
      if (Array.isArray(atmo.skyZenith)) mat.uniforms.uZenithColor.value.set(...atmo.skyZenith);
      if (Array.isArray(atmo.skyWarmGlow)) mat.uniforms.uWarmGlowColor.value.set(...atmo.skyWarmGlow);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// Shared GLSL roof-exclusion check keeping rain streaks & floor splashes strictly outdoors.
const GLSL_SHELTER_MASK = `
  bool isSheltered(vec3 wp) {
    return
      (wp.x > -7.6 && wp.x < 7.6 && wp.z > 45.0 && wp.z < 54.5 && wp.y < 4.7) ||
      (wp.x > -10.6 && wp.x < 10.6 && wp.z > -22.5 && wp.z < -9.5 && wp.y < 8.8) ||
      (wp.x > 34.8 && wp.x < 59.0 && wp.z > -1.6 && wp.z < 12.6 && wp.y < 7.0) ||
      (wp.x > -32.4 && wp.x < -14.0 && wp.z > 2.2 && wp.z < 12.1 && wp.y < 7.4) ||
      (wp.x > 14.0 && wp.x < 32.4 && wp.z > 2.2 && wp.z < 12.1 && wp.y < 4.5) ||
      (wp.x > -2.8 && wp.x < 2.8 && wp.z > -50.3 && wp.z < -45.1 && wp.y < 13.4);
  }
`;

// GPU-driven camera-local 3D rain streaks with zero CPU particle loops.
export function createRainSystem(streakCount = 1600) {
  const rng = createSeededRng(GAME_CONFIG.seed + 709);
  const boxW = 30;
  const boxH = 18;
  const boxD = 30;

  const positions = new Float32Array(streakCount * 2 * 3);
  const seeds = new Float32Array(streakCount * 2 * 3);

  for (let i = 0; i < streakCount; i += 1) {
    const x = (rng() - 0.5) * boxW;
    const y = (rng() - 0.5) * boxH;
    const z = (rng() - 0.5) * boxD;
    const speed = 15.0 + rng() * 6.5;
    const alpha = 0.22 + rng() * 0.38;

    const i0 = i * 6;
    positions[i0] = x;
    positions[i0 + 1] = y;
    positions[i0 + 2] = z;
    positions[i0 + 3] = x;
    positions[i0 + 4] = y;
    positions[i0 + 5] = z;

    seeds[i0] = speed;
    seeds[i0 + 1] = 0.0;
    seeds[i0 + 2] = alpha;
    seeds[i0 + 3] = speed;
    seeds[i0 + 4] = 1.0;
    seeds[i0 + 5] = alpha;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uCamPos: { value: new THREE.Vector3() },
      uBoxSize: { value: new THREE.Vector3(boxW, boxH, boxD) },
      uWind: { value: new THREE.Vector2(1.4, -0.3) },
      uIntensity: { value: 1.0 },
      uLightning: { value: 0.0 },
    },
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime;
      uniform vec3 uCamPos;
      uniform vec3 uBoxSize;
      uniform vec2 uWind;
      varying float vAlpha;
      varying float vEnd;
      ${GLSL_SHELTER_MASK}

      void main() {
        float speed = aSeed.x;
        float isTail = aSeed.y;
        float baseAlpha = aSeed.z;

        vec3 p = position;
        p.y -= uTime * speed;
        p.x += uTime * uWind.x;
        p.z += uTime * uWind.y;

        vec3 rel = mod(p - uCamPos + uBoxSize * 0.5, uBoxSize) - uBoxSize * 0.5;
        vec3 worldPos = uCamPos + rel;

        vec3 streakVec = vec3(-uWind.x * 0.056, 0.54, -uWind.y * 0.056);
        worldPos += streakVec * (1.0 - isTail);

        float dist = length(rel.xz);
        float edgeFade = 1.0 - smoothstep(uBoxSize.x * 0.34, uBoxSize.x * 0.49, dist);
        float nearFade = smoothstep(0.9, 2.2, length(rel));

        vAlpha = isSheltered(worldPos) ? 0.0 : baseAlpha * edgeFade * nearFade;
        vEnd = isTail;

        gl_Position = projectionMatrix * viewMatrix * vec4(worldPos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uIntensity;
      uniform float uLightning;
      varying float vAlpha;
      varying float vEnd;

      void main() {
        float grad = mix(0.25, 1.0, vEnd);
        // R03: Lightning-synchronized cold-white momentary rain-curtain rim shimmer!
        vec3 baseRainCol = vec3(0.68, 0.84, 1.0);
        vec3 flashRainCol = vec3(0.95, 0.98, 1.0);
        vec3 rainCol = mix(baseRainCol, flashRainCol, clamp(uLightning * 0.88, 0.0, 1.0));
        float glintBoost = 1.0 + uLightning * (0.68 + vEnd * 0.82);
        float alpha = clamp(vAlpha * grad * uIntensity * (1.0 + uLightning * 0.45), 0.0, 0.95);
        gl_FragColor = vec4(rainCol * glintBoost, alpha);
      }
    `,
  });

  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;

  return {
    mesh: lines,
    setQuality(quality) {
      const drawVerts = quality === 'low' ? Math.floor(streakCount * 0.45) * 2 : streakCount * 2;
      geo.setDrawRange(0, drawVerts);
      mat.uniforms.uIntensity.value = quality === 'low' ? 0.65 : 0.92;
    },
    update(timeSeconds, cameraPos, wind = null, lightning = 0) {
      mat.uniforms.uTime.value = timeSeconds;
      mat.uniforms.uCamPos.value.copy(cameraPos);
      mat.uniforms.uLightning.value = lightning;
      if (wind) {
        mat.uniforms.uWind.value.set(wind.x, wind.z);
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// GPU ground-level raindrop impact splash bursts popping around the player's current deck height!
export function createRainSplashSystem(count = 240) {
  const rng = createSeededRng(GAME_CONFIG.seed + 919);
  const spread = 24;
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count * 2); // x: phase offset, y: cycle speed

  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (rng() - 0.5) * spread;
    positions[i * 3 + 1] = 0;
    positions[i * 3 + 2] = (rng() - 0.5) * spread;
    phases[i * 2] = rng();
    phases[i * 2 + 1] = 1.6 + rng() * 1.4;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 2));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uFocusPos: { value: new THREE.Vector3() },
      uSpread: { value: spread },
      uOpacity: { value: 0.42 },
    },
    vertexShader: `
      attribute vec2 aPhase;
      uniform float uTime;
      uniform vec3 uFocusPos;
      uniform float uSpread;
      varying float vLife;
      varying float vAlpha;
      ${GLSL_SHELTER_MASK}

      void main() {
        float life = fract(uTime * aPhase.y + aPhase.x);
        vec2 relXZ = mod(position.xz - uFocusPos.xz + uSpread * 0.5, uSpread) - uSpread * 0.5;
        vec3 wp = vec3(uFocusPos.x + relXZ.x, uFocusPos.y + 0.05 + life * 0.14, uFocusPos.z + relXZ.y);

        float dist = length(relXZ);
        float edgeFade = 1.0 - smoothstep(uSpread * 0.32, uSpread * 0.49, dist);
        vLife = life;
        vAlpha = isSheltered(wp) ? 0.0 : edgeFade * (1.0 - life);

        vec4 mvPos = modelViewMatrix * vec4(wp, 1.0);
        gl_PointSize = clamp((10.0 + life * 18.0) / max(1.2, -mvPos.z), 1.5, 16.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying float vLife;
      varying float vAlpha;

      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        // Soft expanding ring + mist crown
        float ring = (1.0 - smoothstep(0.0, 0.12, abs(d - (0.12 + vLife * 0.34))));
        float core = (1.0 - smoothstep(0.0, 0.32, d)) * (1.0 - vLife);
        float a = (ring * 0.85 + core * 0.45) * vAlpha * uOpacity;
        gl_FragColor = vec4(0.72, 0.88, 1.0, a);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  return {
    mesh: points,
    setQuality(quality) {
      geo.setDrawRange(0, quality === 'low' ? Math.floor(count * 0.4) : count);
      mat.uniforms.uOpacity.value = quality === 'low' ? 0.28 : 0.44;
    },
    update(timeSeconds, focusPos) {
      mat.uniforms.uTime.value = timeSeconds;
      mat.uniforms.uFocusPos.value.copy(focusPos);
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// Animated dam sluice waterfall discharge sheets & rising spillway cold-mist spray plumes!
// Merges all 4 discharge sheets into ONE single geometry (saving 6 DCs across main + reflection passes!)
// and adds 1 GPU Points draw call for subtle rising wind-reactive spillway spray mist (no bloom blowout!).
export function createDamWaterfallSheets(gateXs = [-53, -43, 43, 53]) {
  const group = new THREE.Group();
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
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
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        // Fast falling whitewater streaks
        float s1 = noise(vec2(vUv.x * 14.0, vUv.y * 5.0 + uTime * 3.8));
        float s2 = noise(vec2(vUv.x * 26.0 + 3.1, vUv.y * 9.0 + uTime * 5.6));
        float foam = smoothstep(0.32, 0.85, s1 * 0.65 + s2 * 0.45);
        float bottomSpray = (1.0 - smoothstep(0.0, 0.32, vUv.y)) * 0.72;
        float edgeX = smoothstep(0.0, 0.14, vUv.x) * (1.0 - smoothstep(0.86, 1.0, vUv.x));
        float topFade = 1.0 - smoothstep(0.9, 1.0, vUv.y);
        vec3 col = mix(vec3(0.38, 0.62, 0.82), vec3(0.84, 0.94, 1.0), clamp(foam + bottomSpray, 0.0, 1.0));
        float alpha = (0.28 + foam * 0.42 + bottomSpray * 0.35) * edgeX * topFade;
        gl_FragColor = vec4(col, alpha * 0.72);
      }
    `,
  });

  // Merge all waterfall sheets into a single BufferGeometry -> 1 draw call total!
  const basePlane = new THREE.PlaneGeometry(5.6, 11.4).toNonIndexed();
  const basePos = basePlane.attributes.position.array;
  const baseUv = basePlane.attributes.uv.array;
  const vPerSheet = basePlane.attributes.position.count;
  const mergedPos = new Float32Array(vPerSheet * gateXs.length * 3);
  const mergedUv = new Float32Array(vPerSheet * gateXs.length * 2);
  const rotMat = new THREE.Matrix4().makeRotationX(0.05);
  const tmpV = new THREE.Vector3();
  gateXs.forEach((gx, si) => {
    const pOff = si * vPerSheet * 3;
    const uOff = si * vPerSheet * 2;
    mergedUv.set(baseUv, uOff);
    for (let vi = 0; vi < vPerSheet; vi += 1) {
      tmpV.set(basePos[vi * 3], basePos[vi * 3 + 1], basePos[vi * 3 + 2]).applyMatrix4(rotMat);
      mergedPos[pOff + vi * 3] = tmpV.x + gx;
      mergedPos[pOff + vi * 3 + 1] = tmpV.y + 3.6;
      mergedPos[pOff + vi * 3 + 2] = tmpV.z - 48.95;
    }
  });
  basePlane.dispose();

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(mergedUv, 2));
  geo.computeBoundingBox();
  geo.computeBoundingSphere();
  const mergedSheets = new THREE.Mesh(geo, mat);
  group.add(mergedSheets);

  // R04: Subtle rising spillway waterfall cold-mist spray plumes (1 GPU Points draw call, wind & lightning reactive!)
  const rng = createSeededRng(GAME_CONFIG.seed + 1847);
  const mistSources = [
    ...gateXs.map((gx) => ({ x: gx, y: 0.4, z: -48.6, rise: 13.5, spreadX: 3.4 })),
    { x: -29.5, y: 6.2, z: -53.2, rise: 10.5, spreadX: 3.6 },
    { x: 29.5, y: 6.2, z: -53.2, rise: 10.5, spreadX: 3.6 },
  ];
  const mistCount = mistSources.length * 10;
  const mistPos = new Float32Array(mistCount * 3);
  const mistMeta = new Float32Array(mistCount * 3); // x: phase, y: riseHeight, z: sizeScale
  for (let i = 0; i < mistCount; i += 1) {
    const src = mistSources[i % mistSources.length];
    mistPos[i * 3] = src.x + (rng() - 0.5) * src.spreadX;
    mistPos[i * 3 + 1] = src.y + rng() * 1.4;
    mistPos[i * 3 + 2] = src.z + (rng() - 0.5) * 2.2;
    mistMeta[i * 3] = rng();
    mistMeta[i * 3 + 1] = src.rise * (0.82 + rng() * 0.36);
    mistMeta[i * 3 + 2] = 0.85 + rng() * 0.65;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  mistGeo.setAttribute('aMeta', new THREE.BufferAttribute(mistMeta, 3));
  mistGeo.computeBoundingBox();
  mistGeo.computeBoundingSphere();

  const mistMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uWind: { value: new THREE.Vector2(1.4, -0.3) },
      uLightning: { value: 0 },
    },
    vertexShader: `
      attribute vec3 aMeta;
      uniform float uTime;
      uniform vec2 uWind;
      varying float vAlpha;
      varying float vSeed;
      varying float vCycle;
      void main() {
        float cyc = fract(uTime * 0.16 + aMeta.x);
        float rise = cyc * aMeta.y;
        float sway = sin(uTime * 0.65 + aMeta.x * 12.56) * 0.65;
        vec3 wp = position + vec3(uWind.x * cyc * 1.45 + sway, rise, uWind.y * cyc * 1.15 - cyc * 0.6);
        vec4 mv = modelViewMatrix * vec4(wp, 1.0);
        float viewDist = max(0.5, -mv.z);
        gl_PointSize = clamp((340.0 + cyc * 380.0) * aMeta.z / max(2.2, viewDist), 8.0, 96.0);
        // Gentle bell-curve fade + near-camera distance fade so mist emerges organically (zero circular bokeh dots!)
        float nearFade = smoothstep(1.6, 4.8, viewDist);
        vAlpha = smoothstep(0.0, 0.24, cyc) * (1.0 - smoothstep(0.58, 1.0, cyc)) * 0.165 * nearFade;
        vSeed = aMeta.x;
        vCycle = cyc;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uLightning;
      varying float vAlpha;
      varying float vSeed;
      varying float vCycle;

      float mHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float mNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(mHash(i), mHash(i + vec2(1.0, 0.0)), u.x),
          mix(mHash(i + vec2(0.0, 1.0)), mHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float mFbm(vec2 p) {
        float v = 0.0;
        float a = 0.54;
        mat2 r = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 3; i++) {
          v += a * mNoise(p);
          p = r * p * 2.06 + vec2(6.3, 11.7);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        if (vAlpha < 0.002) discard;
        vec2 p = gl_PointCoord - 0.5;
        float r = length(p);
        if (r >= 0.49) discard;

        // Multi-lobe swirling turbulent cold-mist vapor shader dissolving softly before r = 0.5
        float spin = vSeed * 6.28318 + vCycle * 1.45;
        float cs = cos(spin);
        float sn = sin(spin);
        vec2 rp = mat2(cs, -sn, sn, cs) * p;
        vec2 seedOff = vec2(vSeed * 19.7, vSeed * 31.3);
        vec2 warp = vec2(
          mFbm(rp * 3.4 + seedOff + vec2(vCycle * 0.9, -vCycle * 0.6)),
          mFbm(rp * 3.4 + seedOff.yx + vec2(-vCycle * 0.8, vCycle * 1.1))
        ) - 0.5;
        vec2 wp = rp + warp * 0.30;

        float l1 = 1.0 - smoothstep(0.05, 0.35, length(wp - vec2(-0.11, -0.05)));
        float l2 = 1.0 - smoothstep(0.05, 0.32, length(wp - vec2(0.11, 0.06)));
        float l3 = 1.0 - smoothstep(0.04, 0.29, length(wp - vec2(0.0, -0.12)));
        float lobes = clamp(l1 * 0.60 + l2 * 0.56 + l3 * 0.50, 0.0, 1.0);
        float wisp = smoothstep(0.22, 0.82, mFbm(wp * 4.8 + seedOff));
        float outerEnv = 1.0 - smoothstep(0.16, 0.48, r);
        float puff = lobes * (0.45 + 0.55 * wisp) * outerEnv * outerEnv;
        if (puff < 0.005) discard;

        // Restrained cool nocturnal spray mist that gently catches storm lightning without bloom blowout
        vec3 col = vec3(0.46, 0.62, 0.78) + vec3(0.18, 0.26, 0.36) * clamp(uLightning, 0.0, 1.0);
        gl_FragColor = vec4(col, puff * vAlpha * (1.0 + uLightning * 0.35));
      }
    `,
  });
  mistMat.userData.skipReflection = true;
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  mistPoints.userData.skipReflection = true;
  mistPoints.renderOrder = 2;
  group.add(mistPoints);

  return {
    group,
    mistPoints,
    update(timeSeconds, wind = null, lightning = 0) {
      mat.uniforms.uTime.value = timeSeconds;
      mistMat.uniforms.uTime.value = timeSeconds;
      mistMat.uniforms.uLightning.value = lightning;
      if (wind) {
        mistMat.uniforms.uWind.value.set(wind.x, wind.z);
      }
    },
    dispose() {
      geo.dispose();
      mat.dispose();
      mistGeo.dispose();
      mistMat.dispose();
    },
  };
}

// Animated rain-rippled dark water surface with real-time Planar Reflections + warm-lamp & alarm shimmer!
export function createWetWaterSurface(width, depth, y, centerX, centerZ, reflectionUniforms = null) {
  const geo = new THREE.PlaneGeometry(width, depth, 1, 1);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uPowerA: { value: 1.0 },
      uPowerB: { value: 1.0 },
      uAlarm: { value: 0.0 },
      uReflectionMap: reflectionUniforms ? reflectionUniforms.uReflectionMap : { value: null },
      uReflectionMatrix: reflectionUniforms ? reflectionUniforms.uReflectionMatrix : { value: new THREE.Matrix4() },
      uReflectionPlaneY: reflectionUniforms ? reflectionUniforms.uReflectionPlaneY : { value: -2.1 },
      uReflectionStrength: reflectionUniforms ? reflectionUniforms.uReflectionStrength : { value: 0.0 },
    },
    vertexShader: `
      uniform mat4 uReflectionMatrix;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying vec4 vReflCoord;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vReflCoord = uReflectionMatrix * wp;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uPowerA;
      uniform float uPowerB;
      uniform float uAlarm;
      uniform sampler2D uReflectionMap;
      uniform float uReflectionPlaneY;
      uniform float uReflectionStrength;
      varying vec3 vWorldPos;
      varying vec2 vUv;
      varying vec4 vReflCoord;

      float hash21(vec2 p) {
        p = fract(p * vec2(234.34, 435.345));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      // Organic multi-scale randomized raindrop impact rings (zero uniform grid look!)
      float rainRipples(vec2 wp, float t) {
        vec2 scaled = wp * 1.18;
        vec2 cell = floor(scaled);
        vec2 f = fract(scaled) - 0.5;
        float h = hash21(cell);
        vec2 jitter = vec2(hash21(cell + 17.3) - 0.5, hash21(cell + 43.1) - 0.5) * 0.42;
        float cycle = fract(t * (0.95 + h * 0.45) + h);
        float r = cycle * 0.34;
        float d = length(f - jitter);
        float ring = (1.0 - smoothstep(0.0, 0.036, abs(d - r))) * (1.0 - cycle) * (1.0 - cycle);
        return ring;
      }

      void main() {
        vec2 wp = vWorldPos.xz;
        float wave = sin(wp.x * 1.4 + uTime * 2.1) * 0.5 + cos(wp.y * 1.7 - uTime * 1.8) * 0.5;
        float rip = rainRipples(wp, uTime) * 0.72
          + rainRipples(wp * 1.48 + vec2(3.7, 1.9), uTime * 1.22) * 0.55;

        vec3 N = normalize(vec3(
          sin(wp.x * 2.4 + uTime * 2.6) * 0.06 + rip * 0.22,
          1.0,
          cos(wp.y * 2.2 - uTime * 2.3) * 0.06 + rip * 0.22
        ));
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.6);

        vec3 deepWater = vec3(0.018, 0.044, 0.076);
        vec3 skyFallback = vec3(0.10, 0.19, 0.30);
        vec3 waterCol = mix(deepWater, skyFallback, fresnel * 0.72);

        // Real-time mirrored planar reflection of dam, towers, glowing signs & dynamic lights!
        float planeMatch = 1.0 - smoothstep(0.6, 2.6, abs(vWorldPos.y - uReflectionPlaneY));
        if (uReflectionStrength > 0.01 && planeMatch > 0.01 && vReflCoord.w > 0.05) {
          vec2 ruv = vReflCoord.xy / vReflCoord.w;
          vec2 waveDistort = vec2(
            sin(wp.y * 1.8 + uTime * 2.4) * 0.008 + rip * 0.022,
            cos(wp.x * 1.6 - uTime * 2.1) * 0.008 + rip * 0.018
          );
          vec2 sampleUv = clamp(ruv + waveDistort, vec2(0.003), vec2(0.997));
          float uvEdge = smoothstep(0.0, 0.05, ruv.x) * (1.0 - smoothstep(0.95, 1.0, ruv.x))
            * smoothstep(0.0, 0.05, ruv.y) * (1.0 - smoothstep(0.95, 1.0, ruv.y));
          vec3 reflCol = texture2D(uReflectionMap, sampleUv).rgb;
          float reflAmt = mix(0.32, 0.88, fresnel) * planeMatch * uvEdge * uReflectionStrength;
          waterCol = mix(waterCol, reflCol * 0.92, clamp(reflAmt, 0.0, 0.85));
        }

        float shimmer = 0.7 + 0.3 * sin(wp.y * 3.8 + uTime * 4.5 + wave * 2.0);
        float cBand = exp(-pow((wp.x) * 0.11, 2.0)) * exp(-pow((wp.y - 22.0) * 0.07, 2.0));
        waterCol += vec3(0.95, 0.70, 0.32) * cBand * (0.24 + fresnel * 0.32) * shimmer;

        float aBand = exp(-pow((wp.x + 28.0) * 0.09, 2.0)) * exp(-pow((wp.y - 19.0) * 0.08, 2.0));
        waterCol += vec3(0.95, 0.66, 0.22) * aBand * uPowerA * 0.28 * shimmer;

        float bBand = exp(-pow((wp.x - 28.0) * 0.09, 2.0)) * exp(-pow((wp.y - 19.0) * 0.08, 2.0));
        waterCol += vec3(0.28, 0.76, 0.95) * bBand * uPowerB * 0.26 * shimmer;

        if (uAlarm > 0.01) {
          float pulse = 0.5 + 0.5 * sin(uTime * 7.5);
          waterCol += vec3(0.85, 0.14, 0.12) * pulse * uAlarm * (0.14 + fresnel * 0.22);
        }

        waterCol += vec3(0.45, 0.68, 0.92) * rip * 0.28;

        gl_FragColor = vec4(waterCol, 0.94);
      }
    `,
  });
  mat.userData.usesPlanarReflection = true;

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(centerX, y, centerZ);

  return {
    mesh,
    update(timeSeconds, mission) {
      mat.uniforms.uTime.value = timeSeconds;
      mat.uniforms.uPowerA.value = mission.breakers.A ? 0.12 : 1.0;
      mat.uniforms.uPowerB.value = mission.breakers.B ? 0.12 : 1.0;
      mat.uniforms.uAlarm.value = mission.alarmActive ? 1.0 : 0.0;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}

// Soft additive volumetric storm-haze light cone & floodlight/streetlamp halo hanging beneath maintenance lamps.
// Uses strictly ascending GLSL smoothstep bounds (zero hard circular rim edges or reversed smoothsteps; +0 extra DCs!).
export function createLightConeMesh(colorHex, topRadius = 0.24, bottomRadius = 3.2, height = 5.8, opacity = 0.11, stormHaze = 0.0) {
  const geo = new THREE.CylinderGeometry(topRadius, bottomRadius, height, 18, 1, true);
  geo.translate(0, -height * 0.5, 0);

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uStormHaze: { value: stormHaze },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying float vViewDist;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDist = length(mvPos.xyz);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uStormHaze;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      varying float vViewDist;
      void main() {
        float botFade = smoothstep(0.0, 0.36, vUv.y) * pow(smoothstep(0.0, 0.92, vUv.y), mix(1.45, 1.72, uStormHaze));
        float topFeather = 1.0 - smoothstep(mix(0.84, 0.72, uStormHaze), 1.0, vUv.y);
        float ndv = abs(dot(normalize(vNormalView), normalize(vViewDir)));
        float rimFade = pow(smoothstep(0.08, 0.96, ndv), mix(2.15, 2.55, uStormHaze));
        float nearFade = smoothstep(0.9, 3.6, vViewDist);
        float hazeCore = exp(-pow((vUv.y - 0.76) * 4.4, 2.0)) * pow(smoothstep(0.18, 0.98, ndv), 2.8) * (0.18 + 0.24 * uStormHaze);
        vec3 col = mix(uColor, uColor * vec3(0.88, 0.95, 1.08), (1.0 - vUv.y) * 0.38 * uStormHaze);
        float a = (botFade * topFeather * rimFade + hazeCore * topFeather * rimFade) * nearFade * uOpacity;
        gl_FragColor = vec4(col, a);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.baseOpacity = opacity;
  mesh.userData.stormHaze = stormHaze;
  return mesh;
}

// Soft drifting canyon mist layers floating across spillway & northern gorge.
// Uses strictly ascending GLSL smoothstep bounds (zero Metal/ANGLE undefined top-edge seam!)
// and couples drift velocity cohesively to the ~18s storm wind gust cycle (strictly frozen when ?freeze=1).
export function createCanyonMistLayers() {
  const group = new THREE.Group();
  const layers = [
    { x: 0, y: 0.4, z: 22.5, w: 74, h: 9, op: 0.11, speed: 0.018 },
    { x: 0, y: 2.2, z: -66.0, w: 152, h: 28, op: 0.13, speed: -0.014 },
    { x: 0, y: 8.5, z: -88.0, w: 184, h: 36, op: 0.15, speed: 0.012 },
  ];

  const entries = [];
  for (const l of layers) {
    const geo = new THREE.PlaneGeometry(l.w, l.h);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uDriftPhase: { value: 0 },
        uSpeed: { value: l.speed },
        uOpacity: { value: l.op },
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
        uniform float uDriftPhase;
        uniform float uSpeed;
        uniform float uOpacity;
        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
            mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          float drift = uDriftPhase * uSpeed;
          vec2 p = vec2(vUv.x * 4.5 + drift, vUv.y * 1.8);
          float m = noise(p) * 0.65 + noise(p * 2.2 - vec2(drift * 1.4, 0.0)) * 0.35;
          float edgeX = smoothstep(0.0, 0.24, vUv.x) * (1.0 - smoothstep(0.76, 1.0, vUv.x));
          float edgeY = smoothstep(0.0, 0.34, vUv.y) * pow(1.0 - smoothstep(0.24, 0.94, vUv.y), 1.45);
          float alpha = smoothstep(0.34, 0.84, m) * edgeX * edgeY * uOpacity;
          gl_FragColor = vec4(0.32, 0.46, 0.62, alpha);
        }
      `,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(l.x, l.y, l.z);
    group.add(mesh);
    entries.push({ geo, mat });
  }

  return {
    group,
    entries,
    update(timeSeconds, wind = null) {
      // Exact closed-form analytical integral of the ~18s storm gust breathing velocity (100% deterministic when frozen!)
      const omega = (Math.PI * 2) / 18.0;
      const driftPhase = timeSeconds * 1.05 - (0.42 / omega) * Math.cos(timeSeconds * omega - 0.6);
      const gustBoost = wind ? 0.88 + wind.strength * 0.24 : 1.0;
      for (let i = 0; i < entries.length; i += 1) {
        entries[i].mat.uniforms.uTime.value = timeSeconds;
        entries[i].mat.uniforms.uDriftPhase.value = driftPhase;
        entries[i].mat.uniforms.uOpacity.value = layers[i].op * gustBoost;
      }
    },
    dispose() {
      for (const e of entries) {
        e.geo.dispose();
        e.mat.dispose();
      }
    },
  };
}
