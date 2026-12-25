// Deterministic procedural PBR texture, high-DPI graphic signage, live SCADA display,
// holographic reticle, rifle OLED ammo screen, bullet decal, and PMREM environment map generator.

import * as THREE from 'three';
import { createSeededRng, GAME_CONFIG } from '../config/gameConfig.js';
import { getLang } from '../i18n/i18n.js';
const _MF = 'ui-monospace,monospace';
const _PI = Math.PI, _min = Math.min, _max = Math.max, _rng = createSeededRng;
const _fr = (c, f, x, y, w, h) => { c.fillStyle = f; c.fillRect(x, y, w, h); };
const _ct = (cv, srgb = true, aniso = 0) => {
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (aniso) t.anisotropy = aniso;
  return t;
};

function createValueNoise2D(seed, gridSize = 16) {
  const rng = _rng(seed);
  const grid = new Float32Array(gridSize * gridSize);
  for (let i = 0; i < grid.length; i += 1) {
    grid[i] = rng();
  }

  function sample(u, v) {
    const gx = (((u % 1) + 1) % 1) * gridSize;
    const gy = (((v % 1) + 1) % 1) * gridSize;
    const x0 = Math.floor(gx) % gridSize;
    const y0 = Math.floor(gy) % gridSize;
    const x1 = (x0 + 1) % gridSize;
    const y1 = (y0 + 1) % gridSize;
    const fx = gx - Math.floor(gx);
    const fy = gy - Math.floor(gy);
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);

    const n00 = grid[y0 * gridSize + x0];
    const n10 = grid[y0 * gridSize + x1];
    const n01 = grid[y1 * gridSize + x0];
    const n11 = grid[y1 * gridSize + x1];

    const nx0 = n00 + (n10 - n00) * sx;
    const nx1 = n01 + (n11 - n01) * sx;
    return nx0 + (nx1 - nx0) * sy;
  }

  return function fbm(u, v) {
    return (
      sample(u, v) * 0.55 +
      sample(u * 2, v * 2) * 0.3 +
      sample(u * 4, v * 4) * 0.15
    );
  };
}

function makeCanvas(width = 256, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function configureRepeatTexture(canvas, isColor = true, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  return tex;
}

function configureDataRepeatTexture(data, width, height, isColor = true, repeatX = 1, repeatY = 1) {
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.flipY = true;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

// High-definition 512x512 multi-channel aged wet concrete floor texture set with crisp pebble aggregate grain,
// beveled expansion joints, spalled slab corners, branching hairline cracks, sharp organic puddle shorelines & damp moss!
export function createWetConcreteTextures(seedOffset = 101) {
  const size = 512;
  const albedoC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);

  const aCtx = albedoC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  const grainNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset, 32);
  const fineNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 31, 64);
  const puddleNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 77, 12);
  const stainNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 191, 16);
  const crackNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 313, 24);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const tileY = y & 255;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const tileX = x & 255;

      const grain = grainNoise(u * 2.5, v * 2.5) * 0.65 + fineNoise(u * 5.0, v * 5.0) * 0.35;
      const microPebble = fineNoise(u * 11.0, v * 11.0);
      const puddleVal = puddleNoise(u, v) * 0.74 + grain * 0.26;
      const stain = stainNoise(u, v);
      const crackField = crackNoise(u * 2.5, v * 2.5);

      // Crisp 2x2 poured concrete expansion slabs with recessed caulk joint & beveled edge shadow
      const distX = _min(tileX, 256 - tileX);
      const distY = _min(tileY, 256 - tileY);
      const jointDist = _min(distX, distY);
      const isSeam = tileX <= 3 || tileY <= 3;
      const seamRim = !isSeam && (tileX <= 8 || tileY <= 8 || tileX >= 252 || tileY >= 252);
      const cornerSpall = (tileX < 15 && tileY < 15) || (tileX > 240 && tileY > 240);

      // Razor-sharp branching concrete shrinkage cracks
      const isCrack = Math.abs(crackField - 0.5) < 0.0085 && stain > 0.34;

      // Subtle worn maintenance truck tire / heavy boot wear tracks
      const trackBand = Math.exp(-Math.pow((u - 0.27) * 15, 2)) + Math.exp(-Math.pow((u - 0.73) * 15, 2));
      const wearDarken = trackBand * (0.52 + grain * 0.48) * 18;

      // R09 Pillar 5: Sharp organic puddle depth + rainwater pooling subtly darker & glossier along slab expansion joints!
      const puddleStrength = _max(0, _min(1, (puddleVal - 0.55) / 0.095));
      const jointBand = _max(0, 1 - jointDist / 20);
      const rawJointPool = _max(0, _min(1, jointBand * (0.48 + puddleVal * 0.90) - 0.18));
      const jointPool = isSeam ? _max(rawJointPool, 0.74) : rawJointPool;
      const effPuddle = _max(puddleStrength, jointPool * 0.90);
      const dampHalo = _max(
        _max(0, _min(1, (puddleVal - 0.49) / 0.06)),
        _max(0, 1 - jointDist / 30) * 0.55
      ) * (1 - effPuddle);

      let baseLum = 178 + (grain - 0.5) * 38 + (microPebble - 0.5) * 20 - wearDarken - dampHalo * 22;
      if (seamRim) baseLum -= 16;
      if (isSeam) baseLum -= 62;
      if (cornerSpall && grain > 0.44) baseLum -= 30;
      if (isCrack) baseLum -= 68;
      baseLum *= 1 - effPuddle * 0.28;

      const mossAmt = seamRim && stain > 0.46 ? (stain - 0.46) * 2.5 : 0;
      const rustAmt = _max(0, (stain - 0.65) * 2.2) * (1 - effPuddle * 0.45);
      const oilPatch = _max(0, (stain - 0.74) * 3.4) * puddleStrength;

      aImg.data[idx] = _max(16, _min(246, baseLum + rustAmt * 26 - mossAmt * 28 + oilPatch * 14));
      aImg.data[idx + 1] = _max(16, _min(246, baseLum + rustAmt * 4 + mossAmt * 14 - effPuddle * 4 + oilPatch * 9));
      aImg.data[idx + 2] = _max(20, _min(252, baseLum - rustAmt * 14 - mossAmt * 24 + effPuddle * 15 + oilPatch * 24));
      aImg.data[idx + 3] = 255;

      const dryRough = 0.62 + grain * 0.22 + (microPebble - 0.5) * 0.1 + (isCrack ? 0.16 : 0) - trackBand * 0.08 - dampHalo * 0.18;
      const rough = dryRough * (1 - effPuddle) + 0.048 * effPuddle;
      const rByte = _max(10, _min(250, Math.round(rough * 255)));
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      let bumpVal = 140 + (grain - 0.5) * 58 + (microPebble - 0.5) * 44;
      if (isSeam) bumpVal = 18;
      else if (isCrack) bumpVal = 24;
      else if (seamRim) bumpVal -= 22;
      if (cornerSpall && grain > 0.44) bumpVal -= 34;
      bumpVal = bumpVal * (1 - effPuddle) + 128 * effPuddle;
      const bByte = _max(0, _min(255, Math.round(bumpVal)));
      bImg.data[idx] = bByte;
      bImg.data[idx + 1] = bByte;
      bImg.data[idx + 2] = bByte;
      bImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  return {
    map: configureRepeatTexture(albedoC, true, 1, 1),
    roughnessMap: configureRepeatTexture(roughC, false, 1, 1),
    bumpMap: configureRepeatTexture(bumpC, false, 1, 1),
  };
}

// Injects real-time planar reflections, raindrop ripple distortion & alarm red bounce into wet floor MeshStandardMaterials!
export function enhanceWetFloorShader(material, sharedUniforms, reflectionUniforms = null) {
  if (reflectionUniforms) {
    material.userData.usesPlanarReflection = true;
  }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRainTime = sharedUniforms.uRainTime;
    shader.uniforms.uAlarmLevel = sharedUniforms.uAlarmLevel;
    shader.uniforms.uLightning = sharedUniforms.uLightning || { value: 0.0 };
    shader.uniforms.uReflectionMap = reflectionUniforms ? reflectionUniforms.uReflectionMap : { value: null };
    shader.uniforms.uReflectionMatrix = reflectionUniforms ? reflectionUniforms.uReflectionMatrix : { value: new THREE.Matrix4() };
    shader.uniforms.uReflectionPlaneY = reflectionUniforms ? reflectionUniforms.uReflectionPlaneY : { value: 0.0 };
    shader.uniforms.uReflectionStrength = reflectionUniforms ? reflectionUniforms.uReflectionStrength : { value: 0.0 };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform mat4 uReflectionMatrix;
        varying vec3 vWetWorldPos;
        varying vec4 vReflCoord;`
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 wetWp = modelMatrix * vec4(transformed, 1.0);
        vWetWorldPos = wetWp.xyz;
        vReflCoord = uReflectionMatrix * wetWp;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uRainTime;
        uniform float uAlarmLevel;
        uniform float uLightning;
        uniform sampler2D uReflectionMap;
        uniform float uReflectionPlaneY;
        uniform float uReflectionStrength;
        varying vec3 vWetWorldPos;
        varying vec4 vReflCoord;
        float wetHash21(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float wetPuddleRipple(vec2 wp, float t) {
          vec2 p = wp * 0.92;
          vec2 cell = floor(p);
          vec2 f = fract(p) - 0.5;
          float h = wetHash21(cell);
          vec2 off = (vec2(h, wetHash21(cell + vec2(17.3, 9.1))) - 0.5) * 0.30;
          float cyc = fract(t * 1.18 + h);
          float rad = cyc * 0.43;
          float d = length(f - off);
          float fade = (1.0 - cyc) * (1.0 - cyc);
          float ring1 = 1.0 - smoothstep(0.0, 0.026, abs(d - rad));
          float rad2 = max(0.0, rad - 0.082);
          float ring2 = (1.0 - smoothstep(0.0, 0.022, abs(d - rad2))) * smoothstep(0.08, 0.20, cyc) * 0.56;
          return (ring1 + ring2) * fade;
        }
        // R09 Pillar 5: Organic rainwater pooling around cast-iron floor drainage trench borders (+0 DC, +0 TRIS!)
        float wetDrainTrenchPool(vec3 wp) {
          float n = 0.5 + 0.28 * sin(wp.x * 2.9 + wp.z * 2.1) + 0.22 * cos(wp.x * 5.7 - wp.z * 4.3);
          float pool = 0.0;
          // Courtyard perimeter drainage trenches (y ~= 4.0, z = -8.75, |x| = 4..19)
          if (abs(wp.y - 4.0) < 0.35 && wp.z > -10.0 && wp.z < -7.4 && abs(wp.x) > 3.4 && abs(wp.x) < 19.6) {
            float d = abs(wp.z + 8.75);
            float endFade = smoothstep(3.4, 4.1, abs(wp.x)) * (1.0 - smoothstep(18.8, 19.6, abs(wp.x)));
            pool = max(pool, (1.0 - smoothstep(0.16, 0.62 + n * 0.45, d)) * endFade);
          }
          // Spawn Tunnel side drainage trenches (y ~= 0.0, |x| = 2.85, z = 45.25..52.6)
          if (abs(wp.y) < 0.35 && wp.z > 44.8 && wp.z < 52.9) {
            float d = abs(abs(wp.x) - 2.85);
            float zFade = smoothstep(44.8, 45.4, wp.z) * (1.0 - smoothstep(52.2, 52.9, wp.z));
            pool = max(pool, (1.0 - smoothstep(0.18, 0.52 + n * 0.34, d)) * zFade * 0.82);
          }
          return clamp(pool, 0.0, 1.0);
        }
        float wetOilSlickMask(vec3 wp){
          float zA=smoothstep(-54.0,-51.5,wp.x)*(1.0-smoothstep(-38.5,-36.0,wp.x))*smoothstep(-6.0,-3.5,wp.z)*(1.0-smoothstep(12.5,15.0,wp.z))*(1.0-smoothstep(0.6,1.4,abs(wp.y-4.0)));
          float zB=smoothstep(34.0,36.5,wp.x)*(1.0-smoothstep(49.5,52.0,wp.x))*smoothstep(2.0,4.2,wp.z)*(1.0-smoothstep(13.8,16.0,wp.z))*(1.0-smoothstep(0.6,1.4,abs(wp.y)));
          float zm=max(zA,zB);
          if(zm<0.005)return 0.0;
          vec2 p=wp.xz*0.42;
          float sw=sin(p.x*1.9+cos(p.y*2.3+0.8)*1.4)*0.5+0.5;
          float pn=sin(p.x*3.7-p.y*2.9+sw*2.1)*0.5+0.5;
          return zm*smoothstep(0.42,0.78,sw*0.55+pn*0.45);
        }`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float r09DrainColorPool = wetDrainTrenchPool(vWetWorldPos);
        diffuseColor.rgb *= mix(1.0, 0.72, r09DrainColorPool);`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float r09DrainRoughPool = wetDrainTrenchPool(vWetWorldPos);
        roughnessFactor = mix(roughnessFactor, 0.055, r09DrainRoughPool * 0.88);`
      )
      .replace(
        '#include <dithering_fragment>',
        `// R06: Refined liquid-depth Fresnel contrast, planar reflections & raindrop ripples inside outdoor wet concrete puddles!
        float puddleMask = 1.0 - smoothstep(0.08, 0.44, roughnessFactor);
        if (puddleMask > 0.02) {
          bool shelteredFloor =
            (vWetWorldPos.x > -7.5 && vWetWorldPos.x < 7.5 && vWetWorldPos.z > 45.2 && vWetWorldPos.z < 54.0) ||
            (vWetWorldPos.x > -10.5 && vWetWorldPos.x < 10.5 && vWetWorldPos.z > -22.4 && vWetWorldPos.z < -9.6) ||
            (vWetWorldPos.x > 35.0 && vWetWorldPos.x < 58.8 && vWetWorldPos.z > -1.5 && vWetWorldPos.z < 12.6);

          vec3 wetV = normalize(cameraPosition - vWetWorldPos);
          float wetF0 = pow(1.0 - clamp(wetV.y, 0.0, 1.0), 3.2);
          float distFade = 1.0 - smoothstep(16.0, 48.0, length(cameraPosition - vWetWorldPos));

          float rip = 0.0;
          if (!shelteredFloor) {
            // Deepen dark saturated liquid floor beneath water film (prevents chalky/metallic speckle washout!)
            gl_FragColor.rgb *= mix(1.0, 0.80, puddleMask * 0.82);
            rip = wetPuddleRipple(vWetWorldPos.xz, uRainTime)
              + wetPuddleRipple(vWetWorldPos.xz + vec2(4.1, 2.3), uRainTime * 1.27) * 0.74;
            float lFlash = clamp(uLightning, 0.0, 1.0);
            float warmLuma = clamp(gl_FragColor.r * 1.45 - gl_FragColor.b * 0.65, 0.0, 1.0);
            vec3 ripTint = mix(vec3(0.38, 0.58, 0.84), vec3(0.95, 0.74, 0.44), warmLuma * 0.72)
              + vec3(0.34, 0.46, 0.64) * lFlash;
            float specCrisp = rip * (0.68 + 0.52 * wetF0);
            gl_FragColor.rgb += ripTint * specCrisp * puddleMask * distFade * (0.31 + lFlash * 0.24);
            // Crisp grazing wet micro-sheen catching warm streetlamps & lightning flashes across liquid puddle film
            vec3 sheenCol = mix(vec3(0.06, 0.10, 0.165), vec3(0.18, 0.135, 0.08), warmLuma * 0.55)
              + vec3(0.22, 0.34, 0.52) * lFlash;
            gl_FragColor.rgb += sheenCol * wetF0 * puddleMask * (0.48 + 0.52 * distFade);
          }

          // Sample real planar reflection texture (buildings, warm sodium lamps, glowing signs & live patrolling enemies!)
          float planeMatch = 1.0 - smoothstep(0.18, 0.65, abs(vWetWorldPos.y - uReflectionPlaneY));
          if (!shelteredFloor && uReflectionStrength > 0.01 && planeMatch > 0.01 && vReflCoord.w > 0.05) {
            vec2 ruv = vReflCoord.xy / vReflCoord.w;
            vec2 distort = vec2(
              sin(vWetWorldPos.x * 3.1 + uRainTime * 3.2) * 0.0026 + rip * 0.018,
              cos(vWetWorldPos.z * 2.9 - uRainTime * 2.8) * 0.0026 + rip * 0.018
            );
            vec2 sampleUv = clamp(ruv + distort, vec2(0.003), vec2(0.997));
            float uvEdge = smoothstep(0.0, 0.06, ruv.x) * (1.0 - smoothstep(0.94, 1.0, ruv.x))
              * smoothstep(0.0, 0.06, ruv.y) * (1.0 - smoothstep(0.94, 1.0, ruv.y));

            float fresnel = mix(0.18, 0.96, wetF0);
            vec3 reflCol = texture2D(uReflectionMap, sampleUv).rgb;
            float reflWeight = puddleMask * planeMatch * uvEdge * fresnel * uReflectionStrength * 0.84;
            gl_FragColor.rgb = mix(
              gl_FragColor.rgb,
              reflCol * (1.02 + clamp(uLightning, 0.0, 1.0) * 0.16) + gl_FragColor.rgb * 0.12,
              clamp(reflWeight, 0.0, 0.86)
            );
          }

          float oilSlickMask=wetOilSlickMask(vWetWorldPos);
          if(oilSlickMask>0.01){
            float ow=smoothstep(0.35,0.82,puddleMask);
            float ft=0.55+0.45*sin(vWetWorldPos.x*1.45+vWetWorldPos.z*1.15+sin(vWetWorldPos.z*2.6-vWetWorldPos.x*1.8)*1.1);
            float ct=clamp(wetV.y,0.05,1.0);
            float phase=(4.2+ft*6.4)*sqrt(max(0.08,1.0-0.44*(1.0-ct*ct)))+rip*1.8;
            vec3 ir=0.5+0.5*cos(phase + vec3(0.0, 2.094, 4.188));
            vec3 oc=mix(vec3(dot(ir,vec3(0.299,0.587,0.114))),ir,0.62)*vec3(0.88,0.92,1.0);
            float gr=pow(1.0-clamp(wetV.y,0.0,1.0),2.1);
            gl_FragColor.rgb+=oc*oilSlickMask*ow*(0.24+0.76*gr)*(0.55+0.45*distFade)*0.19;
          }

          if (uAlarmLevel > 0.01) {
            float pulse = 0.5 + 0.5 * sin(uRainTime * 7.5);
            gl_FragColor.rgb += vec3(0.55, 0.08, 0.06) * pulse * uAlarmLevel * puddleMask * 0.22;
          }
        }
        #include <dithering_fragment>`
      );
  };
  material.customProgramCacheKey = () => 'wet_floor_planar_refl_v6';
}

// R08 Pillar 5: World-space capillary wet-concrete absorption band (y = -2.1..-1.1) for spillway basin walls & piers!
// Smoothly transitions soaked low-roughness dark waterline patina upward into rain-streaked dry-upper concrete.
export function enhanceWaterlineConcreteShader(material, waterlineY = -2.1) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWaterlineY = { value: waterlineY };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCapWorldPos;')
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvCapWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;'
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWaterlineY;
        varying vec3 vCapWorldPos;
        float capWaterMask(vec3 wp, float wy) {
          if (wp.z < 10.2 || wp.z > 35.4 || abs(wp.x) > 52.0) return 0.0;
          float wave = sin(wp.x * 1.65 + wp.z * 1.25) * 0.085 + cos(wp.x * 4.1 - wp.z * 3.4) * 0.042;
          float h = wp.y - (wy + wave);
          return 1.0 - smoothstep(0.06, 1.02, h);
        }`
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float capWet = capWaterMask(vCapWorldPos, uWaterlineY);
        if (capWet > 0.005) {
          float splashLip = capWet * capWet;
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.42, 0.46, 0.44), capWet * 0.86);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.84, 0.94, 0.80), splashLip * 0.28);
        }`
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        float capWetR = capWaterMask(vCapWorldPos, uWaterlineY);
        if (capWetR > 0.005) {
          roughnessFactor = mix(roughnessFactor, 0.16, capWetR * 0.88);
        }`
      );
  };
  material.customProgramCacheKey = () => `waterline_concrete_v1_${waterlineY}`;
}

// High-definition 512x512 weathered brutalist concrete wall & ceiling texture (EST. 1986):
// subtle architectural wood-formwork grain, crisp beveled panel seams, recessed tie-rod cone sockets,
// fine sand aggregate pores, branching shrinkage cracks, mineral efflorescence & damp runoff streaks!
export function createConcreteWallTextures(seedOffset = 211) {
  const size = 512;
  const albedoC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);

  const aCtx = albedoC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  const grainNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset, 28);
  const fineNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 19, 64);
  const streakNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 53, 18);
  const crackNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 137, 24);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const panelY = y & 127;
    const plankGrain = Math.sin(y * 0.42) * 3.5;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const panelX = x & 255;

      const grain = grainNoise(u * 2.5, v * 2.5) * 0.62 + fineNoise(u * 6.0, v * 6.0) * 0.38;
      const microSand = fineNoise(u * 13.0, v * 13.0);
      const streak = streakNoise(u * 5.2, v * 0.55);
      const crackVal = crackNoise(u * 2.6, v * 2.0);
      const wetDrip = _max(0, (streak - 0.54) * 2.1);

      // Crisp recessed formwork seams with beveled shadow edges
      const hSeam = panelY <= 2;
      const vSeam = panelX <= 2;
      const isSeam = hSeam || vSeam;
      const seamBevel = !isSeam && (panelY <= 5 || panelX <= 5 || panelY >= 125 || panelX >= 253);
      const isCrack = Math.abs(crackVal - 0.5) < 0.0072 && grain > 0.42;

      // Recessed architectural tie-rod cone holes (smooth conical shadow rim + dark socket center)
      const bx = (x & 127) - 64;
      const by = (y & 127) - 64;
      const boltDist = Math.hypot(bx, by);
      const isBoltCenter = boltDist < 3.2;
      const isBoltCone = !isBoltCenter && boltDist < 6.4;
      const boltDrip = bx > -3 && bx < 3 && by > 3 && by < 28 ? (1 - by / 28) * 0.55 : 0;

      const bottomWeather = Math.pow(v, 2.2) * 30;
      const efflorescence =
        panelY > 3 && panelY < 38 && streak > 0.59 && grain > 0.44
          ? (1 - panelY / 38) * (streak - 0.59) * 64
          : 0;
      const mossMask = _max(0, (v - 0.70) * 3.2) * _max(0, grain - 0.38) * 1.75;

      // Subtle per-panel tone shift so tiled concrete feels authentically cast in batches
      const panelHash = ((x >> 8) * 3 + (y >> 7) * 5) & 3;
      const panelTone = (panelHash - 1.5) * 5.5;

      let lum = 190 + panelTone + plankGrain * 0.5 + (grain - 0.5) * 34 + (microSand - 0.5) * 18 - wetDrip * 22 - bottomWeather + efflorescence;
      if (seamBevel) lum -= 14;
      if (isSeam) lum -= 54;
      if (isCrack) lum -= 62;
      if (isBoltCone) lum -= 24 + (1 - boltDist / 6.4) * 20;
      if (isBoltCenter) lum -= 72;

      const rustDrip = (panelY > 2 && panelY < 26 ? _max(0, streak - 0.58) * 2.2 : 0) + boltDrip;

      aImg.data[idx] = _max(16, _min(248, lum + rustDrip * 22 - mossMask * 34));
      aImg.data[idx + 1] = _max(16, _min(248, lum + rustDrip * 2 + mossMask * 7));
      aImg.data[idx + 2] = _max(20, _min(254, lum - rustDrip * 14 + wetDrip * 8 - mossMask * 30));
      aImg.data[idx + 3] = 255;

      const rough = _max(
        0.22,
        _min(0.95, 0.76 + (grain - 0.5) * 0.14 + (microSand - 0.5) * 0.08 - wetDrip * 0.34 + (efflorescence > 4 ? 0.12 : 0) + mossMask * 0.14)
      );
      const rByte = Math.round(rough * 255);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      let bump = 136 + (grain - 0.5) * 50 + (microSand - 0.5) * 40 + plankGrain;
      if (seamBevel) bump -= 22;
      if (isSeam) bump = 24;
      if (isCrack) bump = 18;
      if (isBoltCone) bump = 64;
      if (isBoltCenter) bump = 12;
      const bByte = _max(0, _min(255, Math.round(bump)));
      bImg.data[idx] = bByte;
      bImg.data[idx + 1] = bByte;
      bImg.data[idx + 2] = bByte;
      bImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  return {
    map: configureRepeatTexture(albedoC, true, 1, 1),
    roughnessMap: configureRepeatTexture(roughC, false, 1, 1),
    bumpMap: configureRepeatTexture(bumpC, false, 1, 1),
  };
}

// High-definition 512x512 weathered precast hydroelectric concrete barrier PBR texture set:
// cast formwork panel seams, recessed tie-rod cone holes (with rust/runoff weep), surface bug-hole air pores,
// top rainwater calcium efflorescence streaks, bottom dark green-brown moss & capillary damp stains, and chipped edge aggregate!
let cachedPrecastBarrierTextures = null;
export function createPrecastConcreteBarrierTextures(seedOffset = 523) {
  if (cachedPrecastBarrierTextures) return cachedPrecastBarrierTextures;
  const size = 512;
  const albedoC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);

  const aCtx = albedoC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  const rng = _rng(GAME_CONFIG.seed + seedOffset);
  const grainNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 11, 28);
  const fineNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 37, 64);
  const streakNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 73, 20);
  const mossNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 127, 16);
  const chipNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 193, 32);

  // Pre-generate deterministic bug-hole air pores (small surface voids from precast vibration casting)
  const bugHoles = [];
  for (let i = 0; i < 340; i += 1) {
    bugHoles.push({
      x: Math.floor(rng() * size),
      y: Math.floor(rng() * size),
      r: 0.9 + rng() * 1.9,
      depth: 0.55 + rng() * 0.45,
    });
  }

  // Formwork tie-rod cone socket centers (authentic precast Jersey/blast barrier 2-row layout)
  const tieCones = [
    [128, 152], [384, 152],
    [128, 356], [384, 356],
  ];

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    const panelY = y & 255;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const panelX = x & 255;

      const grain = grainNoise(u * 3.0, v * 3.0) * 0.62 + fineNoise(u * 7.5, v * 7.5) * 0.38;
      const microAgg = fineNoise(u * 16.0, v * 16.0);
      const streak = streakNoise(u * 6.4, v * 0.48);
      const mossField = mossNoise(u * 3.2, v * 2.2);
      const chipField = chipNoise(u * 4.5, v * 4.5);

      // Subtle steel/plywood precast mold joint seams + beveled casting flash line
      const isVSeam = panelX <= 2 || panelX >= 254;
      const isHSeam = panelY <= 2;
      const isSeam = isVSeam || isHSeam;
      const seamRim = !isSeam && (panelX <= 6 || panelX >= 250 || panelY <= 5 || panelY >= 252);

      // Chipped precast edge spalling exposing coarse dark/light speckled granite aggregate!
      const edgeDist = _min(v, 1.0 - v, (panelX < 128 ? panelX : 256 - panelX) / 256);
      const chipMask = edgeDist < 0.055 && chipField > 0.60 ? _min(1, (chipField - 0.60) * 4.2) * (1 - edgeDist / 0.055) : 0;
      const aggSpeckle = chipMask > 0.08 ? (microAgg > 0.54 ? 24 : -26) * chipMask : 0;

      // Top rainwater calcium efflorescence streaks (chalky pale-grey mineral drips below coping edge)
      const effReach = 0.14 + streak * 0.28;
      const effMask =
        v < effReach && streak > 0.50
          ? Math.pow(1 - v / effReach, 1.15) * _min(1, (streak - 0.50) * 3.2) * (0.65 + grain * 0.35)
          : 0;

      // Bottom dark green-brown moss & capillary wet concrete darkening near ground splash zone
      const dampRise = _max(0, (v - 0.64) / 0.36);
      const wetWick = Math.pow(dampRise, 1.55) * (0.68 + mossField * 0.32);
      const mossMask = Math.pow(_max(0, (v - 0.72) / 0.28), 1.25) * _max(0, mossField - 0.36) * 2.15;

      // Rainwater vertical dark runoff bands
      const rainRunoff = _max(0, (streak - 0.58) * 1.9) * (0.4 + 0.6 * v);

      // Recessed precast formwork tie-rod cones (chamfered conical bevel + dark deep plug + rust weep)
      let coneDark = 0;
      let coneBump = 0;
      let coneRust = 0;
      for (let c = 0; c < tieCones.length; c += 1) {
        const dx = x - tieCones[c][0];
        const dy = y - tieCones[c][1];
        const d = Math.hypot(dx, dy);
        if (d < 10.5) {
          if (d < 4.2) {
            coneDark = _max(coneDark, 84);
            coneBump = -112;
          } else {
            const t = 1 - (d - 4.2) / 6.3;
            coneDark = _max(coneDark, 18 + t * 44);
            coneBump = _min(coneBump, -22 - t * 62);
          }
        }
        if (Math.abs(dx) < 5.5 && dy >= 4 && dy < 44) {
          const dripFall = (1 - (dy - 4) / 40) * (1 - Math.abs(dx) / 5.5);
          coneRust = _max(coneRust, dripFall * (0.55 + grain * 0.45));
        }
      }

      // Base precast concrete luminance (balanced mid-tone so multiplying by cover tint reads authentic weathered concrete!)
      let lum =
        176 +
        (grain - 0.5) * 34 +
        (microAgg - 0.5) * 20 -
        rainRunoff * 24 -
        wetWick * 42 +
        effMask * 44 +
        aggSpeckle -
        coneDark;

      if (seamRim) lum -= 12;
      if (isSeam) lum -= 52;
      if (chipMask > 0.1) lum -= chipMask * 22;

      const rCol = lum + coneRust * 28 - mossMask * 42 - wetWick * 6 + effMask * 8;
      const gCol = lum + coneRust * 8 + mossMask * 2 - wetWick * 2 + effMask * 8;
      const bCol = lum - coneRust * 14 - mossMask * 34 + rainRunoff * 6 + effMask * 4;

      aImg.data[idx] = _max(18, _min(238, rCol));
      aImg.data[idx + 1] = _max(20, _min(238, gCol));
      aImg.data[idx + 2] = _max(22, _min(242, bCol));
      aImg.data[idx + 3] = 255;

      // Roughness: matte dry concrete (~0.84), chalkier on efflorescence (~0.94), slicker on wet runoff/capillary base (~0.46)
      const rough = _max(
        0.34,
        _min(
          0.96,
          0.83 +
            (grain - 0.5) * 0.12 +
            effMask * 0.11 +
            mossMask * 0.08 +
            chipMask * 0.10 -
            rainRunoff * 0.28 -
            wetWick * 0.24
        )
      );
      const rByte = Math.round(rough * 255);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      let bump = 136 + (grain - 0.5) * 48 + (microAgg - 0.5) * 44 + aggSpeckle * 1.4 + coneBump;
      if (seamRim) bump -= 18;
      if (isSeam) bump = 26;
      if (chipMask > 0.12) bump -= chipMask * 38;
      const bByte = _max(0, _min(255, Math.round(bump)));
      bImg.data[idx] = bByte;
      bImg.data[idx + 1] = bByte;
      bImg.data[idx + 2] = bByte;
      bImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  // Stamp scattered precast air-void bug holes cleanly onto albedo & bump maps
  for (const bh of bugHoles) {
    aCtx.fillStyle = `rgba(22, 26, 30, ${(0.45 * bh.depth).toFixed(2)})`;
    aCtx.beginPath();
    aCtx.arc(bh.x, bh.y, bh.r, 0, _PI * 2);
    aCtx.fill();

    bCtx.fillStyle = `rgba(20, 20, 20, ${(0.72 * bh.depth).toFixed(2)})`;
    bCtx.beginPath();
    bCtx.arc(bh.x, bh.y, bh.r * 1.05, 0, _PI * 2);
    bCtx.fill();
  }

  cachedPrecastBarrierTextures = {
    map: configureRepeatTexture(albedoC, true, 1, 1),
    roughnessMap: configureRepeatTexture(roughC, false, 1, 1),
    bumpMap: configureRepeatTexture(bumpC, false, 1, 1),
  };
  return cachedPrecastBarrierTextures;
}

// Cached 256x256 dark oily drip-pan steel texture for Zone B drainage pump catch trays (glossy oil pools + matte grime).
let cachedOilPanTextures = null;
export function createOilStainMetalTextures(seedOffset = 629) {
  if (cachedOilPanTextures) return cachedOilPanTextures;
  const size = 256;
  const albedoC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const aCtx = albedoC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  const rng = _rng(GAME_CONFIG.seed + seedOffset);
  const sludgeNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 19, 14);
  const grainNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 53, 32);

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const n = sludgeNoise(u * 2.2, v * 2.2);
      const g = grainNoise(u * 5.0, v * 5.0);

      // Pooled dark lubricating oil in center/low zones, grimy oxidized steel around edges
      const edgeDist = _min(u, 1 - u, v, 1 - v);
      const oilPool = _max(0, _min(1, (n - 0.42 + _min(0.22, edgeDist) * 0.9) * 2.2));
      const rustRim = edgeDist < 0.14 && g > 0.48 ? (1 - edgeDist / 0.14) * (g - 0.48) * 2.4 : 0;

      const base = 54 + (g - 0.5) * 24 - oilPool * 30;
      aImg.data[idx] = _max(10, _min(130, base + rustRim * 58 + oilPool * 6));
      aImg.data[idx + 1] = _max(10, _min(125, base + rustRim * 22 + oilPool * 3));
      aImg.data[idx + 2] = _max(12, _min(135, base - rustRim * 12 + oilPool * 9));
      aImg.data[idx + 3] = 255;

      // Oil pools are slick/glossy (~0.10 roughness), dry sludge edges are rough (~0.84)
      const rough = _max(0.08, _min(0.92, 0.76 - oilPool * 0.64 + rustRim * 0.16 + (g - 0.5) * 0.12));
      const rByte = Math.round(rough * 255);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      const bump = _max(20, _min(235, 128 + (g - 0.5) * 46 * (1 - oilPool * 0.85)));
      bImg.data[idx] = bump;
      bImg.data[idx + 1] = bump;
      bImg.data[idx + 2] = bump;
      bImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  // Subtle scraped metal wear scratches & oil sheen streaks
  for (let i = 0; i < 28; i += 1) {
    const x0 = rng() * size;
    const y0 = rng() * size;
    const dx = (rng() - 0.5) * 44;
    const dy = (rng() - 0.5) * 32;
    aCtx.strokeStyle = 'rgba(140, 155, 170, 0.22)';
    aCtx.lineWidth = 1;
    aCtx.beginPath();
    aCtx.moveTo(x0, y0);
    aCtx.lineTo(x0 + dx, y0 + dy);
    aCtx.stroke();
  }

  cachedOilPanTextures = {
    map: configureRepeatTexture(albedoC, true, 1, 1),
    roughnessMap: configureRepeatTexture(roughC, false, 1, 1),
    bumpMap: configureRepeatTexture(bumpC, false, 1, 1),
  };
  return cachedOilPanTextures;
}

// High-definition 512x512 weathered industrial steel: fine mill brushing, chipped bare-metal edges,
// raised weld seams, machined rivets/bolts, oil/rust weep trails & diagonal wear scratches!
export function createIndustrialMetalTextures(seedOffset = 317) {
  const size = 512;
  const albedoC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const aCtx = albedoC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  const rng = _rng(GAME_CONFIG.seed + seedOffset);
  const rustNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 41, 16);

  aCtx.fillStyle = '#bcc8d4';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#727272';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine horizontal mill brushing & micro grain
  for (let i = 0; i < 950; i += 1) {
    const y = Math.floor(rng() * size);
    const alpha = 0.03 + rng() * 0.07;
    aCtx.fillStyle = rng() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(14,22,34,${alpha})`;
    aCtx.fillRect(0, y, size, 1);
  }

  // Diagonal wear scratches exposing bright bare steel
  for (let i = 0; i < 65; i += 1) {
    const x0 = rng() * size;
    const y0 = rng() * size;
    const dx = (rng() - 0.5) * 86;
    const dy = (rng() - 0.5) * 48;
    aCtx.strokeStyle = 'rgba(238, 246, 255, 0.36)';
    aCtx.lineWidth = 1.1;
    aCtx.beginPath();
    aCtx.moveTo(x0, y0);
    aCtx.lineTo(x0 + dx, y0 + dy);
    aCtx.stroke();
    rCtx.strokeStyle = 'rgba(34, 34, 34, 0.72)';
    rCtx.beginPath();
    rCtx.moveTo(x0, y0);
    rCtx.lineTo(x0 + dx, y0 + dy);
    rCtx.stroke();
    bCtx.strokeStyle = 'rgba(42, 42, 42, 0.55)';
    bCtx.beginPath();
    bCtx.moveTo(x0, y0);
    bCtx.lineTo(x0 + dx, y0 + dy);
    bCtx.stroke();
  }

  // Panel seams + raised weld bead ripples along center seam
  aCtx.strokeStyle = 'rgba(16,24,36,0.65)';
  aCtx.lineWidth = 4;
  aCtx.strokeRect(2, 2, size - 4, size - 4);
  aCtx.beginPath();
  aCtx.moveTo(0, size / 2);
  aCtx.lineTo(size, size / 2);
  aCtx.stroke();

  bCtx.strokeStyle = '#202020';
  bCtx.lineWidth = 4;
  bCtx.strokeRect(2, 2, size - 4, size - 4);
  for (let wx = 6; wx < size; wx += 9) {
    bCtx.fillStyle = '#d4d4d4';
    bCtx.beginPath();
    bCtx.arc(wx, size / 2, 3.2, 0, _PI * 2);
    bCtx.fill();
  }

  // Chipped paint edge wear highlights (bright bare metal specular border!)
  aCtx.strokeStyle = 'rgba(238, 246, 255, 0.44)';
  aCtx.lineWidth = 3;
  aCtx.strokeRect(7, 7, size - 14, size - 14);
  rCtx.strokeStyle = 'rgba(32, 32, 32, 0.78)';
  rCtx.lineWidth = 4;
  rCtx.strokeRect(7, 7, size - 14, size - 14);

  // Machined rivets with subtle rust/oil drip stains
  for (let i = 24; i < size; i += 48) {
    for (const ry of [18, size / 2 - 18, size / 2 + 18, size - 18]) {
      aCtx.fillStyle = 'rgba(128, 72, 36, 0.34)';
      aCtx.fillRect(i - 2, ry + 3, 4, 24);
      aCtx.fillStyle = '#8fa0b2';
      aCtx.beginPath();
      aCtx.arc(i, ry, 4.0, 0, _PI * 2);
      aCtx.fill();
      aCtx.strokeStyle = 'rgba(20, 28, 38, 0.55)';
      aCtx.lineWidth = 1;
      aCtx.stroke();

      bCtx.fillStyle = '#ececec';
      bCtx.beginPath();
      bCtx.arc(i, ry, 4.0, 0, _PI * 2);
      bCtx.fill();
    }
  }

  // Organic rust corrosion patches
  for (let y = 0; y < size; y += 4) {
    for (let x = 0; x < size; x += 4) {
      const n = rustNoise(x / size, y / size);
      if (n > 0.65) {
        const intensity = _min(0.68, (n - 0.65) * 2.2);
        aCtx.fillStyle = `rgba(146, 82, 44, ${intensity})`;
        aCtx.fillRect(x, y, 4, 4);
        rCtx.fillStyle = `rgba(238, 238, 238, ${intensity})`;
        rCtx.fillRect(x, y, 4, 4);
      }
    }
  }

  return {
    map: configureRepeatTexture(albedoC, true, 1, 1),
    roughnessMap: configureRepeatTexture(roughC, false, 1, 1),
    bumpMap: configureRepeatTexture(bumpC, false, 1, 1),
  };
}

// Cached procedural washed coarse crushed-stone gravel PBR textures for transformer oil-containment fire-quenching beds.
let cachedGravelTextures = null;
export function createCrushedGravelTextures(seedOffset = 419) {
  if (cachedGravelTextures) return cachedGravelTextures;
  const size = 256;
  const albedoC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const aCtx = albedoC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rng = _rng(GAME_CONFIG.seed + seedOffset);

  // Dark wet void gaps between angular gravel stones
  aCtx.fillStyle = '#1b1815';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#d4d4d4';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#202020';
  bCtx.fillRect(0, 0, size, size);

  // Draw 680 overlapping angular crushed-stone aggregate chips (seamless 3x3 wrap!)
  for (let i = 0; i < 680; i += 1) {
    const cx = rng() * size;
    const cy = rng() * size;
    const rad = 4.2 + rng() * 7.8;
    const sides = 5 + Math.floor(rng() * 3);
    const baseAngle = rng() * _PI * 2;
    const shade = 48 + Math.floor(rng() * 44);
    const warm = Math.floor(rng() * 14) - 4;
    const rCol = _min(125, shade + warm + 6);
    const gCol = _min(118, shade + Math.floor(warm * 0.5) + 2);
    const bCol = _min(112, shade - 4);
    const roughByte = Math.round((0.72 + rng() * 0.22) * 255);
    const bumpByte = Math.round((0.46 + rng() * 0.48) * 255);

    const pts = [];
    for (let s = 0; s < sides; s += 1) {
      const a = baseAngle + (s / sides) * _PI * 2;
      const rr = rad * (0.68 + rng() * 0.44);
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }

    for (const ox of [-size, 0, size]) {
      for (const oy of [-size, 0, size]) {
        const px = cx + ox;
        const py = cy + oy;
        if (px < -rad * 2 || px > size + rad * 2 || py < -rad * 2 || py > size + rad * 2) continue;

        const traceStone = (ctx) => {
          ctx.beginPath();
          for (let s = 0; s < sides; s += 1) {
            const vx = px + pts[s][0];
            const vy = py + pts[s][1];
            if (s === 0) ctx.moveTo(vx, vy);
            else ctx.lineTo(vx, vy);
          }
          ctx.closePath();
        };

        traceStone(aCtx);
        aCtx.fillStyle = `rgb(${rCol},${gCol},${bCol})`;
        aCtx.fill();
        aCtx.strokeStyle = 'rgba(12, 10, 8, 0.55)';
        aCtx.lineWidth = 1.2;
        aCtx.stroke();

        // Subtle wet rain-sheen upper facet highlight on stone ridge
        aCtx.fillStyle = 'rgba(210, 204, 196, 0.14)';
        aCtx.beginPath();
        aCtx.arc(px - rad * 0.18, py - rad * 0.18, rad * 0.36, 0, _PI * 2);
        aCtx.fill();

        traceStone(rCtx);
        rCtx.fillStyle = `rgb(${roughByte},${roughByte},${roughByte})`;
        rCtx.fill();

        traceStone(bCtx);
        bCtx.fillStyle = `rgb(${bumpByte},${bumpByte},${bumpByte})`;
        bCtx.fill();
      }
    }
  }

  cachedGravelTextures = {
    map: configureRepeatTexture(albedoC, true, 3, 3),
    roughnessMap: configureRepeatTexture(roughC, false, 3, 3),
    bumpMap: configureRepeatTexture(bumpC, false, 3, 3),
  };
  return cachedGravelTextures;
}

// Animated Raindrop-Streaked Rainy-Night Industrial Glass Shader:
// Deep moody slate-teal semi-transparent glass with vertical sliding rain trails, specular Fresnel reflections,
// subtle interior console glow, AND ballistic uDamage states (0=intact, 1=spiderweb cracked, 2=shattered/discarded)!
export function createRainGlassMaterial({ interiorGlow = true, opacity = 0.68 } = {}) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uInteriorGlow: { value: interiorGlow ? 1.0 : 0.0 },
      uPowerGlow: { value: interiorGlow ? 1.0 : 0.0 },
      uOpacity: { value: opacity },
      uDamage: { value: 0.0 },
      uCrackCenter: { value: new THREE.Vector2(0.5, 0.5) },
      uLightning: { value: 0.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vNormalW = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uInteriorGlow;
      uniform float uPowerGlow;
      uniform float uOpacity;
      uniform float uDamage;
      uniform vec2 uCrackCenter;
      uniform float uLightning;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;

      float h21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      // Sliding, wobbling rain droplets leaving vertical wet specular streaks down rainy-night glass
      vec2 rainDropLayer(vec2 uv, float t) {
        vec2 aspect = vec2(3.2, 1.0);
        vec2 st = uv * aspect;
        st.y += t * 0.28;
        vec2 id = floor(st);
        vec2 gv = fract(st) - 0.5;
        float n = h21(id);
        t += n * 6.2831;

        float w = uv.y * 9.0;
        float x = (n - 0.5) * 0.72;
        x += (0.34 - abs(x)) * sin(3.0 * w) * pow(sin(w), 6.0) * 0.42;
        float y = -sin(t + sin(t + sin(t) * 0.5)) * 0.42;
        y -= (gv.x - x) * (gv.x - x);

        vec2 dropPos = (gv - vec2(x, y)) / aspect;
        float drop = 1.0 - smoothstep(0.012, 0.036, length(dropPos));

        // Vertical sliding rivulet streak behind droplet
        vec2 trailPos = (gv - vec2(x, t * 0.28)) / aspect;
        trailPos.y = (fract(trailPos.y * 8.0) - 0.5) / 8.0;
        float microBead = 1.0 - smoothstep(0.005, 0.018, length(trailPos));
        float streakMask = smoothstep(-0.04, 0.04, dropPos.y) * (1.0 - smoothstep(y, 0.5, gv.y));
        float verticalLine = (1.0 - smoothstep(0.004, 0.022, abs(dropPos.x))) * streakMask;
        microBead *= streakMask;

        return vec2(drop + microBead * 0.65, verticalLine);
      }

      // Continuous vertical glass runoff streaks catching exterior sodium/moonlight glints
      float rainRunoffStreaks(vec2 uv, float t) {
        float col = floor(uv.x * 26.0);
        float fx = fract(uv.x * 26.0) - 0.5;
        float seed = h21(vec2(col, 17.3));
        float wiggle = sin(uv.y * 14.0 + seed * 12.0) * 0.14;
        float speed = 0.24 + seed * 0.36;
        float headY = fract(seed - t * speed);
        float distBehind = fract(uv.y - headY);
        float tail = (1.0 - smoothstep(0.02, 0.55, distBehind)) * smoothstep(0.0, 0.04, distBehind);
        float width = mix(0.11, 0.035, distBehind);
        float line = (1.0 - smoothstep(0.0, width, abs(fx - wiggle))) * tail;
        return line * step(0.32, seed);
      }

      // Realistic procedural radial + concentric spiderweb fracture network around ballistic impact point
      vec3 computeSpiderwebCrack(vec2 uv, vec2 center) {
        vec2 d = (uv - center) * vec2(2.65, 1.0); // compensate for wide ~3.45m x 0.98m pane aspect
        float r = length(d);
        float ang = atan(d.y, d.x);

        // 13 irregular radial fracture rays with jagged angular kinks
        float sector = floor((ang + 3.14159265) / 6.2831853 * 13.0);
        float sHash = h21(vec2(sector, 9.7));
        float kink = sin(r * 22.0 + sHash * 18.0) * 0.048 + sin(r * 52.0 + sector * 3.1) * 0.018;
        float rayAng = fract((ang + 3.14159265) / 6.2831853 * 13.0 + kink) - 0.5;
        float rayArc = abs(rayAng) * max(0.05, r) * 0.48;
        float rayReach = 0.52 + sHash * 0.62;
        float radialLine = (1.0 - smoothstep(0.0022, 0.011, rayArc)) * (1.0 - smoothstep(rayReach * 0.25, rayReach, r));

        // Secondary finer hairline branches between main rays
        float subSector = floor((ang + 3.14159265 + 0.18) / 6.2831853 * 24.0);
        float subHash = h21(vec2(subSector, 23.4));
        float subArc = abs(fract((ang + 3.14159265 + 0.18) / 6.2831853 * 24.0 + sin(r * 34.0 + subHash * 14.0) * 0.035) - 0.5) * max(0.06, r) * 0.26;
        float subLine = (1.0 - smoothstep(0.0014, 0.0065, subArc)) * (1.0 - smoothstep(0.05, 0.38 + subHash * 0.25, r));

        // Concentric polygonal cobweb stress rings connecting radial fractures
        float ringWarp = r + sin(ang * 13.0 + sHash * 6.0) * 0.018;
        float rings = 0.0;
        rings += (1.0 - smoothstep(0.0018, 0.0085, abs(ringWarp - 0.10)));
        rings += (1.0 - smoothstep(0.0018, 0.0080, abs(ringWarp - 0.21))) * 0.88;
        rings += (1.0 - smoothstep(0.0018, 0.0075, abs(ringWarp - 0.35))) * 0.72;
        rings += (1.0 - smoothstep(0.0018, 0.0065, abs(ringWarp - 0.52))) * 0.46;

        float hole = 1.0 - smoothstep(0.022, 0.042, r);
        float frostHalo = (1.0 - smoothstep(0.03, 0.16, r)) * 0.55;
        float crackMask = clamp(radialLine + subLine * 0.68 + rings * 0.85, 0.0, 1.0);
        return vec3(crackMask, hole, frostHalo);
      }

      void main() {
        if (uDamage >= 1.5) discard;

        vec2 scaledUv = vUv * vec2(4.6, 2.2);
        vec2 d1 = rainDropLayer(scaledUv, uTime * 0.92);
        vec2 d2 = rainDropLayer(scaledUv * 1.72 + vec2(3.1, 1.4), uTime * 0.68);
        float runoff = rainRunoffStreaks(vUv, uTime);
        float drops = clamp(d1.x + d2.x * 0.65, 0.0, 1.0);
        float trails = clamp(d1.y * 0.65 + d2.y * 0.45 + runoff * 0.95, 0.0, 1.0);

        // EPDM edge dust, corner condensation & subtle grime vignette
        vec2 edge = min(vUv, 1.0 - vUv);
        float borderGrime = 1.0 - smoothstep(0.0, 0.13, min(edge.x, edge.y));
        float mistFog = smoothstep(0.55, 0.92, sin(vUv.x * 17.0 + sin(vUv.y * 9.0)) * 0.5 + 0.5) * 0.14;

        vec3 N = normalize(vNormalW);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = abs(dot(N, V));
        float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.8);

        // Deep stormy rain-night architectural glass base (dark slate-teal, NOT bright cyan!)
        vec3 baseTint = uInteriorGlow > 0.5
          ? mix(vec3(0.024, 0.048, 0.068), vec3(0.048, 0.095, 0.125), 0.35 + 0.45 * (1.0 - borderGrime))
          : vec3(0.038, 0.068, 0.096);

        // R05: Restrained subtle warm interior ambient ceiling-bounce & SCADA glow when Power A or B is ON,
        // dimming smoothly to dark standby when facility power is cut!
        if (uInteriorGlow > 0.5) {
          float pGlow = clamp(uPowerGlow, 0.0, 1.0);
          float consoleMask = smoothstep(0.10, 0.40, vUv.x) * (1.0 - smoothstep(0.60, 0.90, vUv.x))
            * smoothstep(0.04, 0.28, vUv.y) * (1.0 - smoothstep(0.28, 0.72, vUv.y));
          float warmCeilingBounce = smoothstep(0.12, 0.46, vUv.x) * (1.0 - smoothstep(0.54, 0.88, vUv.x))
            * smoothstep(0.26, 0.86, vUv.y) * (1.0 - borderGrime * 0.72);
          float warmAmberWash = (1.0 - borderGrime * 0.85) * (0.28 + 0.72 * smoothstep(0.15, 0.85, vUv.y));
          vec3 scadaCol = vec3(0.085, 0.185, 0.215) * consoleMask;
          vec3 warmCol = vec3(0.28, 0.195, 0.095) * warmCeilingBounce + vec3(0.11, 0.075, 0.036) * warmAmberWash;
          baseTint += (scadaCol * (0.35 + 0.65 * pGlow) + warmCol * pGlow) * (0.58 + trails * 0.42 + drops * 0.24);
        }

        // R11 Pillar 5: Rain-trail refraction normal perturbation catching moonlight & warm courtyard/dam lamp highlights
        // cleanly along vertical rainwater streaks without washing out interior visibility (+0 DC, +0 TRIS!)
        float runoffR = rainRunoffStreaks(vUv + vec2(0.008, 0.0), uTime);
        float runoffU = rainRunoffStreaks(vUv + vec2(0.0, 0.012), uTime);
        vec3 Nwet = normalize(N + vec3((runoff - runoffR) * 0.48, (runoff - runoffU) * 0.34, 0.0));
        vec3 R = reflect(-V, Nwet);
        float skyRefl = smoothstep(-0.15, 0.65, R.y);
        vec3 envSpec = mix(vec3(0.04, 0.07, 0.11), vec3(0.24, 0.36, 0.50), skyRefl);
        vec3 moonHalf = normalize(normalize(vec3(-0.36, 0.54, 0.76)) + V);
        vec3 warmHalf = normalize(normalize(vec3(0.46, 0.20, 0.86)) + V);
        float moonTrailSpec = pow(max(abs(dot(Nwet, moonHalf)), 0.0), 22.0) * (trails * 0.62 + drops * 0.78);
        float warmLampSpec = pow(max(abs(dot(Nwet, warmHalf)), 0.0), 14.0) * (trails * 0.75 + drops * 0.45);
        float streakGlint = trails * (0.30 + fresnel * 0.52) + drops * (0.48 + fresnel * 0.58);

        vec3 col = mix(baseTint, vec3(0.018, 0.026, 0.036), borderGrime * 0.62 + mistFog);
        col += envSpec * (0.15 + fresnel * 0.66);
        col += vec3(0.46, 0.64, 0.80) * streakGlint * (0.50 + uLightning * 0.28);
        col += vec3(0.68, 0.84, 1.00) * moonTrailSpec * (0.38 + uLightning * 0.35);
        col += vec3(1.00, 0.76, 0.42) * warmLampSpec * 0.34;

        float alpha = clamp(
          uOpacity + fresnel * 0.28 + trails * 0.14 + drops * 0.22 + borderGrime * 0.20,
          0.26,
          0.92
        );

        // Stage 1 ballistic spiderweb crack overlay (bright fractured glass edges + dark entry hole)
        if (uDamage >= 0.5) {
          vec3 crk = computeSpiderwebCrack(vUv, uCrackCenter);
          vec3 crackTint = vec3(0.76, 0.88, 0.96) * (0.72 + fresnel * 0.55);
          col = mix(col, crackTint, clamp(crk.x * 0.88 + crk.z * 0.38, 0.0, 0.95));
          col = mix(col, vec3(0.01, 0.015, 0.02), crk.y * 0.96);
          alpha = clamp(alpha + crk.x * 0.55 + crk.z * 0.32 + crk.y * 0.5, 0.28, 0.98);
        }

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

// High-visibility diagonal yellow-black industrial hazard stripe texture.
export function createHazardStripeTexture() {
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  _fr(ctx, '#e5a817', 0, 0, size, size);

  ctx.fillStyle = '#181e26';
  ctx.beginPath();
  for (let x = -size; x < size * 2; x += 32) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 16, 0);
    ctx.lineTo(x + 16 - size, size);
    ctx.lineTo(x - size, size);
    ctx.closePath();
  }
  ctx.fill();

  _fr(ctx, 'rgba(0, 0, 0, 0.14)', 0, size * 0.72, size, size * 0.28);

  return configureRepeatTexture(c, true, 1, 1);
}

// Weathered 1986 industrial safety yellow floor-line & stair-nosing PBR textures (512x128):
// Matte aged thick industrial yellow paint (#c9981e), jagged flaking chips exposing rough dark concrete,
// diagonal black rubber tire/boot scuff marks, subtle oil stains, rain-wet specular variation,
// and optional center-traffic pedestrian wear gradient for West Stairs anti-slip nosing strips!
export function createWeatheredSafetyStripeTextures(options = {}) {
  const { seedOffset = 809, stairWear = false } =
    typeof options === 'number' ? { seedOffset: options, stairWear: false } : options;
  const width = 512;
  const height = 128;
  const totalPixels = width * height;

  const albedoData = new Uint8Array(totalPixels * 4);
  const roughData = new Uint8Array(totalPixels * 4);
  const bumpData = new Uint8Array(totalPixels * 4);

  const baseSeed = GAME_CONFIG.seed + seedOffset + (stairWear ? 131 : 0);
  const chipMacro = createValueNoise2D(baseSeed + 11, 16);
  const chipMicro = createValueNoise2D(baseSeed + 29, 48);
  const grainNoise = createValueNoise2D(baseSeed + 53, 64);
  const oilNoise = createValueNoise2D(baseSeed + 89, 12);
  const wetNoise = createValueNoise2D(baseSeed + 149, 10);

  // Deterministic oblique black rubber tire & boot-sole scuff tracks crossing the safety line
  const scuffs = stairWear
    ? [
        { u0: 0.34, slope: 0.14, w: 0.045, strength: 0.78 },
        { u0: 0.46, slope: -0.18, w: 0.052, strength: 0.86 },
        { u0: 0.53, slope: 0.11, w: 0.048, strength: 0.82 },
        { u0: 0.62, slope: -0.12, w: 0.042, strength: 0.72 },
        { u0: 0.41, slope: 0.22, w: 0.036, strength: 0.64 },
      ]
    : [
        { u0: 0.17, slope: 0.26, w: 0.046, strength: 0.84 },
        { u0: 0.21, slope: 0.26, w: 0.022, strength: 0.62 },
        { u0: 0.58, slope: -0.32, w: 0.056, strength: 0.88 },
        { u0: 0.82, slope: 0.19, w: 0.038, strength: 0.74 },
      ];

  // Aged matte industrial safety yellow (#c9981e)
  const paintR = 201;
  const paintG = 152;
  const paintB = 30;

  for (let y = 0; y < height; y += 1) {
    const v = y / height;
    const edgeDist = _min(v, 1.0 - v);
    for (let x = 0; x < width; x += 1) {
      const u = x / width;
      const idx = (y * width + x) * 4;

      const macro = chipMacro(u * 4.0, v * 1.4);
      const micro = chipMicro(u * 12.0, v * 4.0);
      const grain = grainNoise(u * 16.0, v * 4.5);
      const oil = oilNoise(u * 3.0, v * 1.2);
      const wet = wetNoise(u * 2.5, v * 1.2);

      // Jagged flaking threshold: heavier at stripe borders, plus center traffic wear on stair nosings!
      const centerWear = stairWear
        ? Math.exp(-Math.pow((u - 0.5) / 0.24, 2)) * 0.34
        : 0.0;
      const edgeWear = edgeDist < 0.18 ? (1.0 - edgeDist / 0.18) * 0.34 : 0.0;
      const chipField = macro * 0.58 + micro * 0.42;
      const flakeThreshold = 0.64 - edgeWear - centerWear;
      const isChipped = chipField > flakeThreshold;
      const chipEdgeRim = !isChipped && chipField > flakeThreshold - 0.045;

      // Oblique black rubber tire / boot scuff streaks with bold rubber core & tread micro-striations
      let scuffAmt = 0;
      for (let s = 0; s < scuffs.length; s += 1) {
        const sc = scuffs[s];
        const centerU = sc.u0 + (v - 0.5) * sc.slope;
        let du = Math.abs(u - centerU);
        if (du > 0.5) du = 1.0 - du;
        if (du < sc.w) {
          const band = 1.0 - du / sc.w;
          const profile = Math.pow(band, 0.65);
          const treadRib = 0.78 + 0.22 * Math.sin((u * 140.0 + v * 36.0) + s * 2.1);
          const streakBreak = _max(0.42, _min(1.0, (grain - 0.14) * 2.2));
          scuffAmt = _max(scuffAmt, profile * sc.strength * treadRib * streakBreak);
        }
      }

      const oilMask = _max(0, _min(1, (oil - 0.60) * 2.6));
      const wetMask = _max(0, _min(1, (wet - 0.54) * 2.8));

      // Underlying rough wet concrete substrate exposed inside flaking paint chips
      const concBase = 68 + (grain - 0.5) * 34 + (micro - 0.5) * 20 - wetMask * 16;
      const concR = concBase - 2;
      const concG = concBase + 1;
      const concB = concBase + 6;

      let r;
      let g;
      let b;
      let rough;
      let bump;

      if (isChipped) {
        r = concR;
        g = concG;
        b = concB;
        rough = 0.88 - wetMask * 0.32 + (grain - 0.5) * 0.08;
        bump = 84 + (grain - 0.5) * 44 + (micro - 0.5) * 32;
      } else {
        // Thick weathered safety yellow paint coat with faded wear & dust dulling
        const fade = (macro - 0.5) * 24 + (grain - 0.5) * 18 - centerWear * 32;
        const rimShade = chipEdgeRim ? -22 : 0;
        r = paintR + fade + rimShade - oilMask * 56 - wetMask * 18;
        g = paintG + fade * 0.82 + rimShade - oilMask * 48 - wetMask * 14;
        b = paintB + fade * 0.35 + rimShade * 0.4 - oilMask * 10 + wetMask * 6;
        rough = 0.82 + (grain - 0.5) * 0.10 - wetMask * 0.42 - oilMask * 0.28;
        // Thick thermoplastic paint layer sits visibly proud above raw concrete
        bump = 178 + (grain - 0.5) * 24 + (chipEdgeRim ? 24 : 0);
      }

      // Apply bold black rubber tire / boot scuff marks over paint & exposed concrete
      if (scuffAmt > 0.01) {
        const k = _min(0.94, scuffAmt * 1.32);
        r = r * (1 - k) + 18 * k;
        g = g * (1 - k) + 20 * k;
        b = b * (1 - k) + 23 * k;
        rough = rough * (1 - k * 0.50) + 0.72 * (k * 0.50);
        bump -= k * 14;
      }

      // Subtle milled anti-slip traction grooves along stair nosing strips
      if (stairWear && !isChipped) {
        const groove = Math.sin(v * _PI * 10.0);
        if (groove < -0.55) {
          r -= 20;
          g -= 16;
          b -= 6;
          bump -= 34;
        }
      }

      albedoData[idx] = _max(12, _min(240, Math.round(r)));
      albedoData[idx + 1] = _max(12, _min(235, Math.round(g)));
      albedoData[idx + 2] = _max(12, _min(220, Math.round(b)));
      albedoData[idx + 3] = 255;

      const rByte = _max(24, _min(248, Math.round(_max(0.18, _min(0.96, rough)) * 255)));
      roughData[idx] = rByte;
      roughData[idx + 1] = rByte;
      roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;

      const bByte = _max(0, _min(255, Math.round(bump)));
      bumpData[idx] = bByte;
      bumpData[idx + 1] = bByte;
      bumpData[idx + 2] = bByte;
      bumpData[idx + 3] = 255;
    }
  }

  return {
    width,
    height,
    map: configureDataRepeatTexture(albedoData, width, height, true, 1, 1),
    roughnessMap: configureDataRepeatTexture(roughData, width, height, false, 1, 1),
    bumpMap: configureDataRepeatTexture(bumpData, width, height, false, 1, 1),
  };
}

// R18 Pillar 1: Wet-outdoor checkered-steel diamond-plate PBR response calibration (+0 extra shader compiles!)
export const WET_DIAMOND_PLATE_MATERIAL_SPEC = {
  roughness: 0.34,
  metalness: 0.78,
  bumpScale: 0.032,
};

// Industrial 256x256 checker/diamond-plate anti-slip steel tread deck PBR texture set (cable car floor & substation trench covers):
// Alternating 90-degree raised elliptical tread lozenges, wet-glinting metallic crests, dark damp valley grime & plate seams!
let cachedDiamondPlateTextures = null;
export function createDiamondPlateTextures(seedOffset = 853) {
  if (cachedDiamondPlateTextures && seedOffset === 853) return cachedDiamondPlateTextures;
  const size = 256;
  const totalPixels = size * size;
  const albedoData = new Uint8Array(totalPixels * 4);
  const roughData = new Uint8Array(totalPixels * 4);
  const bumpData = new Uint8Array(totalPixels * 4);

  const grimeNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 17, 16);
  const scratchNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 67, 48);
  const cells = 4; // 4x4 alternating orthogonal diamond tread cells per tile

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const gx = u * cells;
      const gy = v * cells;
      const cx = Math.floor(gx);
      const cy = Math.floor(gy);
      const lx = gx - cx - 0.5;
      const ly = gy - cy - 0.5;

      // Alternate 45° / -45° orientation across checkerboard cells (classic industrial checker-plate tread!)
      const diagFlip = ((cx + cy) & 1) === 0 ? 1 : -1;
      const cos45 = 0.70710678;
      const rx = (lx + diagFlip * ly) * cos45;
      const ry = (-diagFlip * lx + ly) * cos45;

      // Sculpted tapered diamond/teardrop lug height profile (sharp central ridge + beveled flanks)
      const normX = Math.abs(rx) / 0.34;
      const normY = Math.abs(ry) / 0.115;
      const lozengeDist = Math.pow(normX, 1.45) + Math.pow(normY, 1.45);
      const lugMask = _max(0, _min(1, (1.0 - lozengeDist) * 2.8));
      const lugRidge = lugMask > 0 ? Math.pow(lugMask, 0.65) : 0;
      const crestGlint = lugRidge > 0.55 ? (lugRidge - 0.55) / 0.45 : 0;
      // Subtle ambient occlusion dark halo hugging the base of each raised diamond lug
      const valleyAO = lozengeDist >= 0.92 && lozengeDist < 1.38 ? (1.0 - Math.abs(lozengeDist - 1.08) / 0.30) : 0;

      const grime = grimeNoise(u * 2.4, v * 2.4);
      const micro = scratchNoise(u * 6.0, v * 6.0);
      const isSeam = x <= 1 || y <= 1;

      // Dark weathered gunmetal steel base, scuffed brighter wet-glinting steel along worn raised lug crests
      const rustAmt = _max(0, (grime - 0.64) * 2.4) * (1.0 - lugRidge * 0.85);
      let lum = 68 + (micro - 0.5) * 18 - (grime - 0.45) * 22 - valleyAO * 20 + lugRidge * 72 + crestGlint * 16;
      if (isSeam) lum -= 34;

      const r = lum + rustAmt * 42;
      const g = lum + 5 + rustAmt * 14;
      const b = lum + 11 - rustAmt * 12;

      albedoData[idx] = _max(14, _min(228, Math.round(r)));
      albedoData[idx + 1] = _max(16, _min(232, Math.round(g)));
      albedoData[idx + 2] = _max(18, _min(238, Math.round(b)));
      albedoData[idx + 3] = 255;

      // Wet raised steel tread ribs catch crisp rain-night micro-specular glint (~0.18..0.28), valleys stay damp-rough (~0.80)
      const rough = _max(
        0.18,
        _min(0.94, 0.78 + (grime - 0.5) * 0.14 + rustAmt * 0.14 - lugRidge * 0.48 - crestGlint * 0.08)
      );
      const rByte = Math.round(rough * 255);
      roughData[idx] = rByte;
      roughData[idx + 1] = rByte;
      roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;

      let bump = 90 + (micro - 0.5) * 22 - valleyAO * 20 + lugRidge * 150 + crestGlint * 10;
      if (isSeam) bump = 22;
      const bByte = _max(0, _min(255, Math.round(bump)));
      bumpData[idx] = bByte;
      bumpData[idx + 1] = bByte;
      bumpData[idx + 2] = bByte;
      bumpData[idx + 3] = 255;
    }
  }

  const result = {
    width: size,
    height: size,
    map: configureDataRepeatTexture(albedoData, size, size, true, 1, 1),
    roughnessMap: configureDataRepeatTexture(roughData, size, size, false, 1, 1),
    bumpMap: configureDataRepeatTexture(bumpData, size, size, false, 1, 1),
  };
  if (seedOffset === 853) cachedDiamondPlateTextures = result;
  return result;
}

// High-DPI 1986 Hydroelectric Control Room Backlit Annunciator Alarm Grid Texture (光字牌, 512x192):
// Rectangular grid of engraved translucent alarm tiles in heavy dark bezel frames with vintage tungsten glow!
let cachedAnnunciatorTex = null;
export function createAnnunciatorPanelTexture() {
  if (cachedAnnunciatorTex) return cachedAnnunciatorTex;
  const w = 512;
  const h = 192;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Heavy dark anodized steel bezel backing
  _fr(ctx, '#12171d', 0, 0, w, h);
  ctx.strokeStyle = '#313c47';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  // Subtle brushed header nameplate strip
  _fr(ctx, '#1c242d', 6, 6, w - 12, 22);
  ctx.fillStyle = '#9aaab8';
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('HELIOS-07 // ANNUNCIATOR ALARM MATRIX — 1986', 14, 17);

  const tiles = [
    { l1: 'TURBINE', l2: 'TRIP', state: 'red' },
    { l1: 'OIL PRESS', l2: 'LOW', state: 'amber' },
    { l1: 'BUS-A', l2: 'FAULT', state: 'red' },
    { l1: 'GATE', l2: 'LOCK', state: 'amber' },
    { l1: 'BUS-B', l2: 'PUMP', state: 'amber' },
    { l1: 'BEARING', l2: 'TEMP HI', state: 'off' },
    { l1: 'EXCITER', l2: 'ONLINE', state: 'white' },
    { l1: 'SYNC', l2: 'READY', state: 'white' },
    { l1: 'DC 110V', l2: 'NORM', state: 'white' },
    { l1: 'SPILLWAY', l2: 'OPEN', state: 'amber' },
    { l1: 'GOV', l2: 'LOCKOUT', state: 'off' },
    { l1: 'E-STOP', l2: 'ARMED', state: 'red' },
  ];

  const cols = 4;
  const rows = 3;
  const padX = 10;
  const padTop = 34;
  const gap = 6;
  const cellW = (w - padX * 2 - gap * (cols - 1)) / cols;
  const cellH = (h - padTop - 10 - gap * (rows - 1)) / rows;

  const palettes = {
    red: { inner: '#f26249', outer: '#8f1e18', text: '#1d0504', border: '#c43e2d' },
    amber: { inner: '#f2bd52', outer: '#996712', text: '#1f1302', border: '#c78c24' },
    white: { inner: '#d4ddd8', outer: '#7e8a88', text: '#141c20', border: '#9ba8a4' },
    off: { inner: '#272f37', outer: '#181e24', text: '#4e5964', border: '#2e3842' },
  };

  for (let i = 0; i < tiles.length; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    const tx = padX + col * (cellW + gap);
    const ty = padTop + row * (cellH + gap);
    const tile = tiles[i];
    const pal = palettes[tile.state];

    // Recessed bezel shadow
    _fr(ctx, '#080b0f', tx - 2, ty - 2, cellW + 4, cellH + 4);

    // Vintage tungsten incandescent bulb radial glow inside translucent acrylic window
    const cx = tx + cellW * 0.5;
    const cy = ty + cellH * 0.5;
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, cellW * 0.68);
    grad.addColorStop(0, pal.inner);
    grad.addColorStop(1, pal.outer);
    _fr(ctx, grad, tx, ty, cellW, cellH);

    // Inner lens edge bevel & aged translucent patina
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(tx + 1, ty + 1, cellW - 2, cellH - 2);

    // Crisp engraved industrial stencil lettering
    ctx.fillStyle = pal.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(tile.l1, cx, cy - 8);
    ctx.font = '800 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(tile.l2, cx, cy + 9);
  }

  // Subtle vertical lens dust/age streaks across panel face
  ctx.fillStyle = 'rgba(10, 14, 18, 0.14)';
  for (let gx = 28; gx < w; gx += 47) {
    ctx.fillRect(gx, 30, 2, h - 36);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedAnnunciatorTex = tex;
  return tex;
}

// High-DPI laser-etched M-01A left receiver selector markings (SAFE / SEMI / AUTO + HELIOS-M01A serial plate)
let cachedRifleDecalTex = null;
export const PICATINNY_TSLOT_LABELS = ['T2', 'T4', 'T6', 'T8', 'T10', 'T12', 'T14'];

export function createRifleReceiverDecalTexture() {
  if (cachedRifleDecalTex) return cachedRifleDecalTex;
  const w = 256;
  const h = 160;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Subtle dark anodized backing panel (top 128px: receiver serial & fire-selector arc)
  _fr(ctx, 'rgba(26, 33, 42, 0.88)', 0, 0, w, 128);
  ctx.strokeStyle = 'rgba(130, 148, 168, 0.24)';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, 3, w - 6, 122);

  // Left half: HELIOS-M01A serial stamp & caliber engraving
  ctx.fillStyle = 'rgba(202, 214, 226, 0.78)';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 17px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('HELIOS-M01A', 12, 34);
  ctx.fillStyle = 'rgba(164, 178, 192, 0.65)';
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('CAL. 5.56x45 NATO', 12, 58);
  ctx.fillText('SN 86-0417 // SEC-07', 12, 78);
  // R50 Pillar 3: Forged 7075-T6 CNC serial rollmark micro-band + recessed border & proof-mark crest for lower-receiver magwell flanks
  ctx.strokeStyle = 'rgba(138, 152, 166, 0.42)';
  ctx.lineWidth = 1;
  ctx.strokeRect(7, 92, 142, 30);
  ctx.fillStyle = 'rgba(196, 208, 220, 0.86)';
  ctx.font = '800 8px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('HELIOS-07 // M-01A · SER. 07-1986', 10, 102);
  ctx.fillStyle = 'rgba(148, 162, 176, 0.66)';
  ctx.font = '700 7px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('◆ 7075-T6 FORGED · TYPE-III', 10, 114);

  // Right half: Fire-selector radial arc markings (SAFE / SEMI / AUTO) + crisp etched bullet pictograms
  const sx = 196;
  const sy = 76;
  ctx.strokeStyle = 'rgba(202, 214, 226, 0.52)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, 28, _PI * 0.92, _PI * 2.08);
  ctx.stroke();

  // Crisp 45-degree engaged SEMI witness tick & etched bullet pictograms (SAFE X / SEMI 1-rd / AUTO 3-rd)
  ctx.strokeStyle = 'rgba(232, 240, 248, 0.90)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sx - 18, sy - 18);
  ctx.lineTo(sx - 26, sy - 26);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = 'rgba(222, 232, 242, 0.90)';
  ctx.fillText('SAFE', sx - 36, sy - 6);
  ctx.fillStyle = 'rgba(240, 246, 252, 0.96)';
  ctx.fillText('SEMI', sx, sy - 38);
  ctx.fillStyle = 'rgba(224, 96, 78, 0.94)';
  ctx.fillText('AUTO', sx + 36, sy - 6);
  // Crisp micro bullet-pictogram bars under SAFE / SEMI / AUTO
  _fr(ctx, 'rgba(228, 236, 244, 0.85)', sx - 1.5, sy - 29, 3, 6);
  ctx.fillStyle = 'rgba(224, 96, 78, 0.90)';
  for (const bx of [-4, 0, 4]) ctx.fillRect(sx + 29 + bx, sy - 1, 2, 5);

  // Etched selector detent index dots
  for (const [dx, dy, col] of [
    [-25, -4, 'rgba(218,228,238,0.85)'],
    [0, -27, 'rgba(240,246,252,0.95)'],
    [25, -4, 'rgba(224,96,78,0.92)'],
  ]) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(sx + dx, sy + dy, 2.5, 0, _PI * 2);
    ctx.fill();
  }

  // R23 Pillar 3: Bottom transparent 32px strip (y=128..160, UV v=0..0.20) for MIL-STD-1913 laser-etched T-slot numbers!
  const cellW = w / PICATINNY_TSLOT_LABELS.length;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  for (let ti = 0; ti < PICATINNY_TSLOT_LABELS.length; ti += 1) {
    const cx = (ti + 0.5) * cellW;
    ctx.fillStyle = 'rgba(200, 210, 220, 0.78)';
    ctx.fillText(PICATINNY_TSLOT_LABELS[ti], cx, 144);
    _fr(ctx, 'rgba(182, 194, 206, 0.45)', cx - 7, 154, 14, 1.5);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedRifleDecalTex = tex;
  return tex;
}

// Procedural 128x128 diamond anti-slip checkering texture for M-01A polymer pistol grip & foregrip!
let cachedDiamondGripTex = null;
export function createDiamondGripTextures() {
  if (cachedDiamondGripTex) return cachedDiamondGripTex;
  const size = 128;
  const albedo = new Uint8Array(size * size * 4);
  const rough = new Uint8Array(size * size * 4);
  const bump = new Uint8Array(size * size * 4);
  const pitch = 8.0; // crisp fine tactical diamond checkering

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const idx = (y * size + x) * 4;
      const d1 = Math.abs((((x + y) % pitch) / pitch) - 0.5) * 2.0;
      const d2 = Math.abs(((((x - y) % pitch) + pitch) % pitch) / pitch - 0.5) * 2.0;
      const pyramid = _min(d1, d2); // 0 in deep V-grooves, 1 on raised diamond peaks
      const peak = Math.pow(pyramid, 0.72);

      const lum = Math.round(22 + peak * 28);
      albedo[idx] = lum;
      albedo[idx + 1] = lum + 3;
      albedo[idx + 2] = lum + 7;
      albedo[idx + 3] = 255;

      const rByte = Math.round((0.88 - peak * 0.24) * 255);
      rough[idx] = rByte;
      rough[idx + 1] = rByte;
      rough[idx + 2] = rByte;
      rough[idx + 3] = 255;

      const bByte = Math.round(32 + peak * 210);
      bump[idx] = bByte;
      bump[idx + 1] = bByte;
      bump[idx + 2] = bByte;
      bump[idx + 3] = 255;
    }
  }

  cachedDiamondGripTex = {
    width: size,
    height: size,
    map: configureDataRepeatTexture(albedo, size, size, true, 3, 5),
    roughnessMap: configureDataRepeatTexture(rough, size, size, false, 3, 5),
    bumpMap: configureDataRepeatTexture(bump, size, size, false, 3, 5),
  };
  return cachedDiamondGripTex;
}

// Low-visibility subdued Velcro shoulder callsign arm patch texture (e.g. 'H-07') for enemy rain parkas!
const cachedCallsignPatches = new Map();
export function createCallsignPatchTexture(callsign = 'H-07') {
  if (cachedCallsignPatches.has(callsign)) return cachedCallsignPatches.get(callsign);
  const w = 128;
  const h = 96;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Subdued olive-charcoal matte Velcro backing
  _fr(ctx, '#252b26', 0, 0, w, h);

  // Subtle fabric crossweave
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let y = 0; y < h; y += 3) {
    ctx.fillRect(0, y, w, 1);
  }

  // Merrowed stitched outer border
  ctx.strokeStyle = '#4e5549';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.strokeStyle = '#141815';
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(9, 9, w - 18, h - 18);
  ctx.setLineDash([]);

  // Low-vis subdued callsign typography + subdued IR/IFF corner reflective square tab
  _fr(ctx, '#3d453a', w - 28, 12, 16, 14);
  _fr(ctx, '#6c7766', w - 26, 14, 6, 5);
  ctx.fillRect(w - 19, 19, 5, 5);
  ctx.fillStyle = '#9aa38e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 34px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(callsign, w * 0.48, 44);
  ctx.fillStyle = '#6f7868';
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('IR / IFF · SEC', w * 0.5, 74);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedCallsignPatches.set(callsign, tex);
  return tex;
}

// Live animated SCADA telemetry monitor texture reacting to mission A/B power, alarm state,
// AND real ballistic destruction (shatter -> RGB static glitch -> cracked dead black LCD panel!).
export function createLiveScadaDisplay(variant = 0) {
  const c = makeCanvas(320, 200);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  let lastDraw = -1;
  let lastCamLost = null;
  let broken = false;
  let brokenAt = -1;
  let drewDeadStatic = false;
  let impactU = 0.5;
  let impactV = 0.5;

  function drawCrackedOverlay(cx, cy, deadMode) {
    // Broken LCD bleeding ink blotch + radial spiderweb fracture lines
    const blotch = ctx.createRadialGradient(cx, cy, 4, cx, cy, 56);
    blotch.addColorStop(0, '#020306');
    blotch.addColorStop(0.35, deadMode ? 'rgba(18, 28, 42, 0.96)' : 'rgba(65, 22, 95, 0.85)');
    blotch.addColorStop(0.65, deadMode ? 'rgba(6, 10, 16, 0.8)' : 'rgba(32, 165, 210, 0.45)');
    blotch.addColorStop(1, 'rgba(0, 0, 0, 0)');
    _fr(ctx, blotch, 0, 0, 320, 200);

    // Crisp jagged radial glass cracks
    ctx.strokeStyle = deadMode ? 'rgba(165, 195, 225, 0.48)' : 'rgba(220, 244, 255, 0.85)';
    ctx.lineWidth = 1.3;
    const rays = 14;
    for (let i = 0; i < rays; i += 1) {
      const ang = (i / rays) * _PI * 2 + (i % 3) * 0.14;
      let px = cx;
      let py = cy;
      ctx.beginPath();
      ctx.moveTo(px, py);
      for (let seg = 1; seg <= 5; seg += 1) {
        const step = 22 + (seg * 13);
        const jitter = ((i * 7 + seg * 11) % 9 - 4) * 0.06;
        px += Math.cos(ang + jitter) * step;
        py += Math.sin(ang + jitter) * step;
        ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    // Concentric shock rings around bullet hole
    for (const r of [14, 30, 52]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, _PI * 2);
      ctx.strokeStyle = deadMode ? 'rgba(140, 170, 200, 0.25)' : 'rgba(200, 235, 255, 0.45)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }
    // Dark charred bullet entry pit
    ctx.fillStyle = '#010204';
    ctx.beginPath();
    ctx.arc(cx, cy, 7.5, 0, _PI * 2);
    ctx.fill();
  }

  function draw(timeSeconds, mission, cctvStatus = null) {
    if (broken) {
      const elapsed = brokenAt >= 0 ? timeSeconds - brokenAt : 99;
      if (elapsed < 0.42) {
        // Violent short-circuit RGB static tear glitch immediately upon bullet impact!
        if (timeSeconds - lastDraw < 0.045 && lastDraw >= 0) return;
        lastDraw = timeSeconds;
        _fr(ctx, '#070a0f', 0, 0, 320, 200);
        for (let y = 0; y < 200; y += 6) {
          const band = Math.sin(y * 0.37 + timeSeconds * 70);
          _fr(ctx, band > 0.35 ? 'rgba(72, 224, 255, 0.55)' : band < -0.35 ? 'rgba(255, 78, 92, 0.5)' : 'rgba(210, 235, 255, 0.14)', (band * 40) % 60, y, 280, 4);
        }
        drawCrackedOverlay(impactU * 320, impactV * 200, false);
        tex.needsUpdate = true;
      } else if (!drewDeadStatic) {
        // Permanently extinguished dead cracked LCD glass
        drewDeadStatic = true;
        const grad = ctx.createLinearGradient(0, 0, 320, 200);
        grad.addColorStop(0, '#0a0f15');
        grad.addColorStop(0.5, '#05080c');
        grad.addColorStop(1, '#0c131c');
        _fr(ctx, grad, 0, 0, 320, 200);
        drawCrackedOverlay(impactU * 320, impactV * 200, true);
        tex.needsUpdate = true;
      }
      return;
    }

    const camSignalLost = Boolean(cctvStatus?.signalLost);
    // Update at ~12 Hz for ultra-lightweight live waveforms (or immediately when CCTV feed status flips!)
    if (timeSeconds - lastDraw < 0.08 && lastDraw >= 0 && lastCamLost === camSignalLost) return;
    lastDraw = timeSeconds;
    lastCamLost = camSignalLost;

    const alarm = Boolean(mission?.alarmActive);
    const cutA = Boolean(mission?.breakers?.A);
    const cutB = Boolean(mission?.breakers?.B);

    _fr(ctx, alarm ? '#1b070a' : variant === 1 && camSignalLost ? '#16090d' : '#061522', 0, 0, 320, 200);

    // Subtle telemetry grid
    ctx.strokeStyle = alarm || (variant === 1 && camSignalLost) ? 'rgba(255, 76, 86, 0.22)' : 'rgba(54, 178, 224, 0.2)';
    ctx.lineWidth = 1;
    for (let x = 16; x < 320; x += 26) {
      ctx.beginPath();
      ctx.moveTo(x, 34);
      ctx.lineTo(x, 152);
      ctx.stroke();
    }
    for (let y = 34; y <= 152; y += 24) {
      ctx.beginPath();
      ctx.moveTo(14, y);
      ctx.lineTo(306, y);
      ctx.stroke();
    }

    // Header bar
    const pulse = alarm && Math.sin(timeSeconds * 10) > 0;
    ctx.fillStyle = alarm
      ? (pulse ? '#7c1620' : '#4a0d14')
      : variant === 1 && camSignalLost
        ? '#581218'
        : variant === 1
          ? '#143347'
          : '#102b3d';
    ctx.fillRect(10, 10, 300, 22);
    ctx.fillStyle = alarm || (variant === 1 && camSignalLost) ? '#ffb3b8' : '#7eeaff';
    ctx.font = '700 10.5px monospace';
    const header = alarm
      ? '!! HELIOS-07 BREACH // LOCKDOWN !!'
      : variant === 0
        ? 'HELIOS-07 SCADA // EL.1472M BUS A/B'
        : camSignalLost
          ? 'HELIOS-07 // CAM-03: SIGNAL LOST'
          : 'HELIOS-07 // CAM-03: ONLINE [LIVE]';
    ctx.fillText(header, 14, 25);

    // R11 Pillar 1: Dynamic CCTV surveillance feed coupling on right-hand SCADA monitor!
    if (!alarm && variant === 1) {
      if (camSignalLost) {
        // Red static snow interference bars + bold NO CARRIER error banner when any outdoor CCTV is destroyed!
        for (let sy = 40; sy < 148; sy += 7) {
          const wv = Math.sin(sy * 0.43 + timeSeconds * 34);
          _fr(ctx, wv > 0.2 ? 'rgba(235, 68, 72, 0.24)' : 'rgba(215, 228, 240, 0.09)', 16 + ((wv * 18) % 24), sy, 272, 3);
        }
        const blink = Math.sin(timeSeconds * 5.2) > -0.2;
        _fr(ctx, blink ? 'rgba(195, 36, 40, 0.86)' : 'rgba(135, 24, 28, 0.65)', 28, 72, 264, 48);
        ctx.strokeStyle = '#ff6b6b';
        ctx.lineWidth = 1.6;
        ctx.strokeRect(28, 72, 264, 48);
        ctx.fillStyle = '#ffe2e2';
        ctx.font = '700 12px monospace';
        ctx.fillText('CAM-03: SIGNAL LOST // NO CARRIER', 38, 93);
        ctx.fillStyle = '#ffaba8';
        ctx.font = '700 10px monospace';
        const onC = cctvStatus?.onlineCount ?? 0;
        const totC = cctvStatus?.totalCount ?? 3;
        ctx.fillText(`EXTERIOR FEED DROP · ${onC}/${totC} ONLINE`, 56, 111);
      } else {
        _fr(ctx, 'rgba(43, 214, 123, 0.16)', 184, 38, 120, 22);
        ctx.strokeStyle = '#38d688';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(184, 38, 120, 22);
        ctx.fillStyle = '#7bf5b8';
        ctx.font = '700 10px monospace';
        ctx.fillText('CAM-03 LIVE [3/3]', 192, 52);
      }
    }

    // Live scrolling dual oscilloscope waveforms
    const amp = cutA && cutB ? 4 : 22;
    ctx.strokeStyle = alarm ? '#ff5460' : variant === 0 ? '#4af2b0' : '#ffc145';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let x = 16; x <= 304; x += 6) {
      const ph = (x / 304) * _PI * 5 + timeSeconds * 3.8 + variant * 1.4;
      const y = 94 + Math.sin(ph) * amp + Math.cos(ph * 2.1 - timeSeconds * 2.2) * (amp * 0.35);
      if (x === 16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Secondary reference wave
    ctx.strokeStyle = alarm ? 'rgba(255,150,120,0.45)' : 'rgba(92,216,255,0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = 16; x <= 304; x += 8) {
      const ph = (x / 304) * _PI * 3.5 - timeSeconds * 2.4;
      const y = 96 + Math.cos(ph) * 14;
      if (x === 16) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // Live circuit breaker status footer blocks
    const blocks = [
      { label: cutA ? 'BUS A: OFF' : 'BUS A: 110kV', col: cutA ? '#2bd67b' : '#f2b426' },
      { label: cutB ? 'BUS B: OFF' : 'BUS B: PUMP', col: cutB ? '#2bd67b' : '#42c8f5' },
      { label: mission?.doorOpen ? 'DOOR: OPEN' : 'DOOR: LOCK', col: mission?.doorOpen ? '#2bd67b' : '#ff5a64' },
    ];
    blocks.forEach((b, i) => {
      const bx = 14 + i * 98;
      _fr(ctx, 'rgba(10, 22, 34, 0.85)', bx, 162, 92, 26);
      ctx.strokeStyle = b.col;
      ctx.lineWidth = 1.6;
      ctx.strokeRect(bx, 162, 92, 26);
      ctx.fillStyle = b.col;
      ctx.font = '700 10.5px monospace';
      ctx.fillText(b.label, bx + 7, 179);
    });

    tex.needsUpdate = true;
  }

  function shatter(timeSeconds = 0, u = 0.5, v = 0.5) {
    if (broken) return false;
    broken = true;
    brokenAt = timeSeconds;
    drewDeadStatic = false;
    impactU = _max(0.18, _min(0.82, u));
    impactV = _max(0.22, _min(0.78, v));
    lastDraw = -1;
    draw(timeSeconds, null);
    return true;
  }

  function reset() {
    broken = false;
    brokenAt = -1;
    drewDeadStatic = false;
    lastDraw = -1;
    lastCamLost = null;
    draw(0, null, null);
  }

  draw(0, null);
  return {
    texture: tex,
    update: draw,
    shatter,
    reset,
    isBroken: () => broken,
    getGlitchFactor: (t) => (!broken ? 1.0 : t - brokenAt < 0.42 ? 0.55 : 0.0),
  };
}

// High-DPI live industrial analog voltmeter / ammeter / pressure gauge texture (zero flat octagon circles!).
export function createLiveAnalogGauge({
  label = 'VOLT',
  unit = 'kV',
  maxVal = 120,
  accent = '#eab547',
  dangerStart = 0.8,
  draw2DNeedle = true,
} = {}) {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  let lastBucket = -999;

  function draw(ratio = 0.72, powered = true) {
    const clamped = _max(0, _min(1, ratio));
    const bucket = draw2DNeedle
      ? Math.round(clamped * 60) + (powered ? 1000 : 0)
      : powered ? 2001 : 2000;
    if (bucket === lastBucket) return;
    lastBucket = bucket;

    const cx = size * 0.5;
    const cy = size * 0.5;
    const r = size * 0.46;

    // Deep obsidian dial recess + subtle inner vignette
    ctx.clearRect(0, 0, size, size);
    const bg = ctx.createRadialGradient(cx, cy - 12, 10, cx, cy, r);
    bg.addColorStop(0, powered ? '#18222c' : '#0f141a');
    bg.addColorStop(0.84, '#0c1117');
    bg.addColorStop(1, '#05080c');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, _PI * 2);
    ctx.fill();

    // Scale sweep from 135 deg to 405 deg (270 deg industrial arc)
    const startAng = _PI * 0.75;
    const sweep = _PI * 1.5;

    // Subtle colored operational & danger arcs
    ctx.lineWidth = 7;
    ctx.strokeStyle = powered ? accent : '#3a4652';
    ctx.globalAlpha = powered ? 0.55 : 0.25;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, startAng, startAng + sweep * dangerStart);
    ctx.stroke();

    ctx.strokeStyle = '#d94b45';
    ctx.globalAlpha = powered ? 0.78 : 0.3;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, startAng + sweep * dangerStart, startAng + sweep);
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    // Crisp radial major & minor graduation ticks + numeric labels
    const majorCount = 6;
    const totalTicks = majorCount * 4;
    for (let i = 0; i <= totalTicks; i += 1) {
      const f = i / totalTicks;
      const a = startAng + f * sweep;
      const isMajor = i % 4 === 0;
      const rIn = r * (isMajor ? 0.67 : 0.74);
      const rOut = r * 0.84;
      ctx.strokeStyle = f >= dangerStart ? '#e86862' : isMajor ? '#e6e9ec' : '#7b8b9c';
      ctx.lineWidth = isMajor ? 3 : 1.6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * rIn, cy + Math.sin(a) * rIn);
      ctx.lineTo(cx + Math.cos(a) * rOut, cy + Math.sin(a) * rOut);
      ctx.stroke();

      if (isMajor) {
        const val = Math.round(f * maxVal);
        const tr = r * 0.52;
        ctx.fillStyle = '#c8d2dc';
        ctx.font = '700 17px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(val), cx + Math.cos(a) * tr, cy + Math.sin(a) * tr);
      }
    }

    // Label, unit & HELIOS-07 micro-mark
    ctx.fillStyle = '#84919e';
    ctx.font = '700 14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, cy - 26);
    ctx.fillStyle = powered ? accent : '#606d7a';
    ctx.font = '800 20px monospace';
    ctx.fillText(unit, cx, cy + 54);
    ctx.fillStyle = 'rgba(132,145,158,0.55)';
    ctx.font = '600 10px monospace';
    ctx.fillText('HELIOS-07', cx, cy + 78);

    // Physical zero-stop pin dot at start of 270 deg industrial arc
    const stopX = cx + Math.cos(startAng - 0.05) * r * 0.60;
    const stopY = cy + Math.sin(startAng - 0.05) * r * 0.60;
    ctx.fillStyle = '#8b99a8';
    ctx.beginPath();
    ctx.arc(stopX, stopY, 3.2, 0, _PI * 2);
    ctx.fill();

    if (draw2DNeedle) {
      // Tapered high-contrast indicator needle + drop shadow (skipped when physical 3D metallic needle is mounted!)
      const needleAng = startAng + clamped * sweep;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(needleAng);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.lineTo(r * 0.74, 3);
      ctx.lineTo(-18, -1);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#e85242';
      ctx.beginPath();
      ctx.moveTo(-20, 4.5);
      ctx.lineTo(r * 0.76, 0);
      ctx.lineTo(-20, -4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Brushed metallic pivot cap
      ctx.fillStyle = '#384452';
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, _PI * 2);
      ctx.fill();
      ctx.fillStyle = '#9aaab8';
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, _PI * 2);
      ctx.fill();
    } else {
      // Recessed pivot shaft collar beneath 3D physical indicator needle
      ctx.fillStyle = '#202933';
      ctx.beginPath();
      ctx.arc(cx, cy, 14, 0, _PI * 2);
      ctx.fill();
    }

    // Curved diagonal glass cover reflection highlight
    const glare = ctx.createLinearGradient(cx - r, cy - r, cx + r * 0.4, cy + r * 0.2);
    glare.addColorStop(0, 'rgba(218, 238, 255, 0.22)');
    glare.addColorStop(0.45, 'rgba(218, 238, 255, 0.05)');
    glare.addColorStop(0.5, 'rgba(218, 238, 255, 0)');
    ctx.fillStyle = glare;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.94, 0, _PI * 2);
    ctx.fill();

    tex.needsUpdate = true;
  }

  draw(0.74, true);
  return { texture: tex, update: draw };
}

// Backwards-compatible static snapshot wrapper used by Winch console
export function createScadaScreenTexture(variant = 0) {
  return createLiveScadaDisplay(variant).texture;
}

// Precision procedural holographic reflex sight reticle texture (crisp 2 MOA ring + cardinal micro-ticks + center dot).
export function createHoloReticleTexture() {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = '#5effa8';
  ctx.fillStyle = '#7affba';
  ctx.shadowColor = '#3dff94';
  ctx.shadowBlur = 10;
  ctx.lineWidth = 4;

  // Segmented outer ring (4 crisp arcs)
  const r = 64;
  const gap = 0.24;
  for (let i = 0; i < 4; i += 1) {
    const a0 = i * (_PI / 2) + gap;
    const a1 = (i + 1) * (_PI / 2) - gap;
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a1);
    ctx.stroke();
  }

  // 4 cardinal stadia micro-ticks
  ctx.lineWidth = 3.5;
  const tickIn = 52;
  const tickOut = 80;
  for (let i = 0; i < 4; i += 1) {
    const ang = i * (_PI / 2);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * tickIn, cy + Math.sin(ang) * tickIn);
    ctx.lineTo(cx + Math.cos(ang) * tickOut, cy + Math.sin(ang) * tickOut);
    ctx.stroke();
  }

  // Crisp center 1-MOA dot
  ctx.beginPath();
  ctx.arc(cx, cy, 5.5, 0, _PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Feathered radial starburst muzzle flash texture for player rifle & enemy carbine.
export function createMuzzleFlashTexture() {
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Soft outer orange-amber plasma bloom
  const bloom = ctx.createRadialGradient(cx, cy, 4, cx, cy, 58);
  bloom.addColorStop(0, 'rgba(255, 252, 232, 1)');
  bloom.addColorStop(0.24, 'rgba(255, 214, 108, 0.92)');
  bloom.addColorStop(0.55, 'rgba(255, 130, 32, 0.42)');
  bloom.addColorStop(1, 'rgba(255, 90, 12, 0)');
  _fr(ctx, bloom, 0, 0, size, size);

  // Crisp directional muzzle brake gas spikes
  ctx.save();
  ctx.translate(cx, cy);
  for (let i = 0; i < 6; i += 1) {
    ctx.rotate(_PI / 3);
    const spikeGrad = ctx.createLinearGradient(0, 0, 56, 0);
    spikeGrad.addColorStop(0, 'rgba(255, 252, 224, 0.95)');
    spikeGrad.addColorStop(0.5, 'rgba(255, 174, 62, 0.55)');
    spikeGrad.addColorStop(1, 'rgba(255, 120, 20, 0)');
    ctx.fillStyle = spikeGrad;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(58, 0);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Ultra-soft radial Gaussian puff texture for rising barrel smoke wisps (zero square quad edges!).
export function createSmokePuffTexture() {
  const size = 96;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * 0.46);
  g.addColorStop(0, 'rgba(205, 224, 242, 0.72)');
  g.addColorStop(0.45, 'rgba(176, 200, 224, 0.28)');
  g.addColorStop(1, 'rgba(160, 186, 212, 0)');
  _fr(ctx, g, 0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Diegetic micro-OLED ammo readout screen mounted directly on the M-01 assault rifle receiver!
export function createWeaponOledDisplay() {
  const c = makeCanvas(128, 64);
  const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;

  let lastKey = '';
  function update(mag, isReloading) {
    const key = `${mag}_${isReloading ? 1 : 0}`;
    if (key === lastKey) return;
    lastKey = key;

    _fr(ctx, '#050c14', 0, 0, 128, 64);

    const accent = isReloading ? '#ffc845' : mag <= 6 ? '#ff4a54' : '#52ebff';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, 122, 58);

    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = accent;
    ctx.shadowBlur = 8;
    ctx.font = '800 36px monospace';
    ctx.fillText(isReloading ? 'RLD' : String(mag).padStart(2, '0'), 64, 34);
    ctx.shadowBlur = 0;

    tex.needsUpdate = true;
  }

  update(30, false);
  return { texture: tex, update };
}

// Procedural scorched bullet-hole impact decal texture for concrete walls & covers.
export function createBulletHoleTexture() {
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Outer spall dust ring
  const grad = ctx.createRadialGradient(cx, cy, 6, cx, cy, 48);
  grad.addColorStop(0, 'rgba(12, 14, 18, 0.96)');
  grad.addColorStop(0.28, 'rgba(26, 30, 36, 0.85)');
  grad.addColorStop(0.55, 'rgba(130, 142, 156, 0.34)');
  grad.addColorStop(1, 'rgba(130, 142, 156, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 48, 0, _PI * 2);
  ctx.fill();

  // Crisp micro-cracks radiating out
  ctx.strokeStyle = 'rgba(14, 18, 24, 0.72)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * _PI * 2 + 0.3;
    const len = 24 + (i % 3) * 11;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 8, cy + Math.sin(a) * 8);
    ctx.lineTo(cx + Math.cos(a + 0.1) * len, cy + Math.sin(a + 0.1) * len);
    ctx.stroke();
  }

  // Deep black entry crater
  ctx.fillStyle = '#06080b';
  ctx.beginPath();
  ctx.arc(cx, cy, 12, 0, _PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Spiderweb cracked glass impact decal texture for shattered windows!
export function createGlassCrackTexture() {
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(218, 244, 255, 0.88)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 11; i += 1) {
    const a = (i / 11) * _PI * 2 + (i % 2) * 0.12;
    const len = 34 + (i % 3) * 14;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5);
    ctx.lineTo(cx + Math.cos(a + 0.08) * len * 0.5, cy + Math.sin(a + 0.08) * len * 0.5);
    ctx.lineTo(cx + Math.cos(a - 0.05) * len, cy + Math.sin(a - 0.05) * len);
    ctx.stroke();
  }
  ctx.lineWidth = 1.2;
  for (const r of [14, 26, 40]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, _PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(18, 28, 38, 0.78)';
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, _PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Weathered gunmetal texture with machined brush grain, edge wear, oil sheen, hex screws & HELIOS-07 serial stamp!
export function createGunMetalTextures() {
  const size = 512;
  const albedoC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);
  const aCtx = albedoC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rng = _rng(GAME_CONFIG.seed + 511);

  aCtx.fillStyle = '#3c4856';
  aCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#5e5e5e';
  rCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine machined horizontal anodizing & CNC mill grain + R08 Type-III hardcoat eggshell micro-grain
  for (let i = 0; i < 820; i += 1) {
    const y = Math.floor(rng() * size);
    aCtx.fillStyle = rng() > 0.5 ? 'rgba(225,238,252,0.055)' : 'rgba(10,16,22,0.085)';
    aCtx.fillRect(0, y, size, 1);
  }
  // Eggshell Type-III hardcoat anodized stipple micro-grain (subtle tactile bead-blast matte texture)
  for (let i = 0; i < 1600; i += 1) {
    const gx = Math.floor(rng() * size);
    const gy = Math.floor(rng() * size);
    const bright = rng() > 0.5;
    aCtx.fillStyle = bright ? 'rgba(210,224,238,0.045)' : 'rgba(8,12,18,0.06)';
    aCtx.fillRect(gx, gy, 2, 2);
    bCtx.fillStyle = bright ? 'rgba(164,164,164,0.34)' : 'rgba(98,98,98,0.34)';
    bCtx.fillRect(gx, gy, 2, 2);
  }
  // Faint handling-oil satin sheen flats across receiver gripping/contact zones
  for (let i = 0; i < 14; i += 1) {
    const ox = rng() * size;
    const oy = rng() * size;
    const orad = 28 + rng() * 54;
    const og = rCtx.createRadialGradient(ox, oy, 4, ox, oy, orad);
    og.addColorStop(0, 'rgba(34,34,34,0.36)');
    og.addColorStop(1, 'rgba(94,94,94,0)');
    rCtx.fillStyle = og;
    rCtx.fillRect(ox - orad, oy - orad, orad * 2, orad * 2);
  }
  // Micro metallic edge wear scratches & raindrop oil-sheen beads on receiver
  for (let i = 0; i < 42; i += 1) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 3 + rng() * 8;
    rCtx.fillStyle = 'rgba(16, 16, 16, 0.72)';
    rCtx.beginPath();
    rCtx.arc(x, y, rad, 0, _PI * 2);
    rCtx.fill();
    bCtx.fillStyle = 'rgba(228, 228, 228, 0.48)';
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.7, 0, _PI * 2);
    bCtx.fill();
  }
  // Razor-sharp milled receiver serial engraving & recessed Torx screw sockets
  aCtx.fillStyle = 'rgba(212, 226, 240, 0.48)';
  aCtx.font = '700 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  aCtx.fillText('M-01A // HELIOS-07', 42, 260);
  aCtx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  aCtx.fillText('5.56x45 NATO  SN-8604', 42, 292);
  for (const [sx, sy] of [[44, 44], [468, 44], [44, 468], [468, 468], [256, 44]]) {
    aCtx.fillStyle = '#1e2630';
    aCtx.beginPath();
    aCtx.arc(sx, sy, 9, 0, _PI * 2);
    aCtx.fill();
    aCtx.strokeStyle = 'rgba(180,200,220,0.35)';
    aCtx.lineWidth = 1.5;
    aCtx.stroke();
    bCtx.fillStyle = '#202020';
    bCtx.beginPath();
    bCtx.arc(sx, sy, 9, 0, _PI * 2);
    bCtx.fill();
  }

  return {
    map: configureRepeatTexture(albedoC, true, 1, 1),
    roughnessMap: configureRepeatTexture(roughC, false, 1, 1),
    bumpMap: configureRepeatTexture(bumpC, false, 1, 1),
  };
}

// High-definition 512x512 ripstop combat garment & folded tactical cloth texture with stitching & rain dampening!
export function createTacticalFabricTexture() {
  const size = 512;
  const c = makeCanvas(size);
  const b = makeCanvas(size);
  const ctx = c.getContext('2d');
  const bCtx = b.getContext('2d');
  const rng = _rng(GAME_CONFIG.seed + 613);
  const foldNoise = createValueNoise2D(GAME_CONFIG.seed + 641, 10);

  _fr(ctx, '#a4aeb4', 0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Soft natural diagonal fabric drape folds & garment creases
  const img = ctx.getImageData(0, 0, size, size);
  const bImg = bCtx.getImageData(0, 0, size, size);
  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const fold = foldNoise(u * 1.8 + v * 0.6, v * 2.4 - u * 0.4);
      const fineWeave = ((x & 1) ^ (y & 1)) ? 5 : -5;
      const ripX = (x % 12) === 0 ? 11 : 0;
      const ripY = (y % 12) === 0 ? 11 : 0;
      const crease = Math.sin(u * 12.56 + v * 18.84 + fold * 4.5) * 10;
      const lum = _max(88, _min(235, 166 + (fold - 0.5) * 42 + crease + fineWeave + (ripX + ripY) * 0.45));
      img.data[idx] = lum;
      img.data[idx + 1] = lum;
      img.data[idx + 2] = _min(240, lum + 3);
      img.data[idx + 3] = 255;

      const bv = _max(20, _min(240, 128 + (fold - 0.5) * 55 + crease * 1.8 + ripX + ripY + fineWeave));
      bImg.data[idx] = bv;
      bImg.data[idx + 1] = bv;
      bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  // Double-stitched flat-felled garment seams & tactical dirt/rain scuff marks
  ctx.strokeStyle = 'rgba(18, 22, 26, 0.45)';
  ctx.setLineDash([6, 4]);
  ctx.lineWidth = 2;
  for (const sy of [size * 0.25, size * 0.75]) {
    ctx.beginPath();
    ctx.moveTo(0, sy);
    ctx.lineTo(size, sy);
    ctx.moveTo(0, sy + 7);
    ctx.lineTo(size, sy + 7);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for (let i = 0; i < 18; i += 1) {
    const gx = rng() * size;
    const gy = rng() * size;
    const gr = 14 + rng() * 34;
    const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, gr);
    g.addColorStop(0, 'rgba(30, 34, 30, 0.16)');
    g.addColorStop(1, 'rgba(30, 34, 30, 0)');
    _fr(ctx, g, gx - gr, gy - gr, gr * 2, gr * 2);
  }

  return {
    map: configureRepeatTexture(c, true, 2, 2),
    bumpMap: configureRepeatTexture(b, false, 2, 2),
  };
}

// High-definition 512x512 low-visibility matte Gore-Tex waterproof tactical sleeve texture set:
// Deep charcoal/tactical-navy woven ripstop nylon, dark heat-welded Gore-Seam tape, deep cuff/forearm micro-creases,
// and restrained matte DWR roughness with only tiny isolated water-bead micro-highlights (ZERO silvery metallic glow!).
export function createTacticalSleeveTextures(seedOffset = 719) {
  const size = 512;
  const albedoC = makeCanvas(size);
  const roughC = makeCanvas(size);
  const bumpC = makeCanvas(size);

  const aCtx = albedoC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const bCtx = bumpC.getContext('2d');

  const rng = _rng(GAME_CONFIG.seed + seedOffset);
  const foldNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 23, 12);
  const wetNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 61, 18);

  const aImg = aCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;

      const fold = foldNoise(u * 2.2 + v * 0.5, v * 3.0 - u * 0.35);
      const wet = wetNoise(u * 3.0, v * 2.4);

      // Authentic tight matte 3-layer Gore-Tex micro-ripstop nylon crosshatch
      const microWeave = ((x & 1) ^ (y & 1)) ? 4 : -4;
      const ripX = (x % 7) === 0 ? 8 : (x % 7) === 1 ? -4 : 0;
      const ripY = (y % 7) === 0 ? 8 : (y % 7) === 1 ? -4 : 0;

      // Deep realistic wrist/forearm fabric gathering wrinkles (dark shadowed creases, muted matte crests)
      const primaryCrease = Math.sin(v * 25.13 + u * 6.28 + fold * 5.4);
      const cuffMicroFold = Math.sin(v * 56.55 - u * 9.42 + fold * 3.4) * 0.42;
      const creaseVal = (primaryCrease * 0.68 + cuffMicroFold * 0.32) * 20;
      const valleyShadow = _max(0, -primaryCrease) * 18;

      // Subtle rain-damp darkening (never silvery bright!)
      const dampPatch = _max(0, _min(1, (wet - 0.50) * 2.1));

      const lum = _max(
        34,
        _min(156, 108 + (fold - 0.5) * 30 + creaseVal - valleyShadow + microWeave + (ripX + ripY) * 0.42 - dampPatch * 16)
      );
      aImg.data[idx] = _max(26, _min(148, lum - 6));
      aImg.data[idx + 1] = _max(30, _min(154, lum - 1));
      aImg.data[idx + 2] = _max(38, _min(168, lum + 8));
      aImg.data[idx + 3] = 255;

      // Strictly matte waterproof nylon shell (0.74..0.94 roughness — kills specular silver sheen!)
      const rough = _max(0.68, _min(0.95, 0.86 - dampPatch * 0.14 + (valleyShadow > 6 ? 0.05 : 0) + (microWeave > 0 ? 0.02 : -0.01)));
      const rByte = Math.round(rough * 255);
      rImg.data[idx] = rByte;
      rImg.data[idx + 1] = rByte;
      rImg.data[idx + 2] = rByte;
      rImg.data[idx + 3] = 255;

      const bump = _max(12, _min(246, 128 + (fold - 0.5) * 52 + creaseVal * 2.6 + (ripX + ripY) * 1.4 + microWeave * 1.1));
      bImg.data[idx] = bump;
      bImg.data[idx + 1] = bump;
      bImg.data[idx + 2] = bump;
      bImg.data[idx + 3] = 255;
    }
  }

  aCtx.putImageData(aImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);

  // Dark matte heat-welded waterproof Gore-Seam tape bands + tonal dark flat-felled seam stitching
  const drawGoreSeamTape = (isHorizontal, pos) => {
    const tapeHalf = 9;
    aCtx.fillStyle = 'rgba(12, 16, 22, 0.72)';
    rCtx.fillStyle = 'rgba(176, 176, 176, 0.85)'; // slightly smoother matte PU seam tape (~0.69)
    bCtx.fillStyle = '#9e9e9e';
    if (isHorizontal) {
      aCtx.fillRect(0, pos - tapeHalf, size, tapeHalf * 2);
      rCtx.fillRect(0, pos - tapeHalf, size, tapeHalf * 2);
      bCtx.fillRect(0, pos - tapeHalf, size, tapeHalf * 2);
      aCtx.fillStyle = 'rgba(6, 9, 13, 0.85)';
      aCtx.fillRect(0, pos - 2, size, 4);
      bCtx.fillStyle = '#222222';
      bCtx.fillRect(0, pos - 2, size, 4);
    } else {
      aCtx.fillRect(pos - tapeHalf, 0, tapeHalf * 2, size);
      rCtx.fillRect(pos - tapeHalf, 0, tapeHalf * 2, size);
      bCtx.fillRect(pos - tapeHalf, 0, tapeHalf * 2, size);
      aCtx.fillStyle = 'rgba(6, 9, 13, 0.85)';
      aCtx.fillRect(pos - 2, 0, 4, size);
      bCtx.fillStyle = '#222222';
      bCtx.fillRect(pos - 2, 0, 4, size);
    }
    // Subtle dark-slate tonal stitch lines flanking the taped seam (no bright white dashes!)
    aCtx.strokeStyle = 'rgba(54, 66, 80, 0.55)';
    aCtx.lineWidth = 1.4;
    aCtx.setLineDash([6, 4]);
    bCtx.strokeStyle = '#c4c4c4';
    bCtx.lineWidth = 1.4;
    bCtx.setLineDash([6, 4]);
    for (const off of [-6, 6]) {
      aCtx.beginPath();
      bCtx.beginPath();
      if (isHorizontal) {
        aCtx.moveTo(0, pos + off);
        aCtx.lineTo(size, pos + off);
        bCtx.moveTo(0, pos + off);
        bCtx.lineTo(size, pos + off);
      } else {
        aCtx.moveTo(pos + off, 0);
        aCtx.lineTo(pos + off, size);
        bCtx.moveTo(pos + off, 0);
        bCtx.lineTo(pos + off, size);
      }
      aCtx.stroke();
      bCtx.stroke();
    }
    aCtx.setLineDash([]);
    bCtx.setLineDash([]);
  };

  drawGoreSeamTape(false, Math.round(size * 0.25));
  drawGoreSeamTape(false, Math.round(size * 0.75));
  drawGoreSeamTape(true, Math.round(size * 0.16));
  drawGoreSeamTape(true, Math.round(size * 0.84));

  // Sparse tiny micro rain-beads on dark DWR shell (subtle tactile beading without washing out matte look)
  for (let i = 0; i < 40; i += 1) {
    const rx = rng() * size;
    const ry = rng() * size;
    const rr = 1.1 + rng() * 1.9;
    rCtx.fillStyle = 'rgba(110, 110, 110, 0.65)';
    rCtx.beginPath();
    rCtx.arc(rx, ry, rr, 0, _PI * 2);
    rCtx.fill();
    bCtx.fillStyle = 'rgba(210, 210, 210, 0.38)';
    bCtx.beginPath();
    bCtx.arc(rx, ry, rr * 0.85, 0, _PI * 2);
    bCtx.fill();
  }

  return {
    map: configureRepeatTexture(albedoC, true, 1.5, 2.0),
    roughnessMap: configureRepeatTexture(roughC, false, 1.5, 2.0),
    bumpMap: configureRepeatTexture(bumpC, false, 1.5, 2.0),
  };
}

export const createGoreTexSleeveTexture = createTacticalSleeveTextures;

// High-definition 512x512 Cordura JPC Plate Carrier texture with horizontal MOLLE PALS webbing, bar-tack stitches & Velcro ID!
export function createPlateCarrierTexture() {
  const size = 512;
  const c = makeCanvas(size);
  const b = makeCanvas(size);
  const ctx = c.getContext('2d');
  const bCtx = b.getContext('2d');

  _fr(ctx, '#9c8f78', 0, 0, size, size);
  bCtx.fillStyle = '#707070';
  bCtx.fillRect(0, 0, size, size);

  // Coarse 1000D Cordura fabric micro-stipple
  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const n = (((x * 13 + y * 29) ^ (x * y)) & 15) - 7;
      _fr(ctx, n > 0 ? `rgba(255,255,255,${n * 0.008})` : `rgba(0,0,0,${-n * 0.01})`, x, y, 2, 2);
    }
  }

  // Top Velcro loop panel with subdued HELIOS SEC tactical identification patch
  _fr(ctx, '#4e473c', 46, 34, size - 92, 108);
  ctx.strokeStyle = '#2d2922';
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 34, size - 92, 108);
  ctx.fillStyle = '#c8beaa';
  ctx.font = '800 32px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('HELIOS SEC · 07', size * 0.5, 88);

  // 6 horizontal stitched MOLLE/PALS webbing straps with vertical bar-tack columns
  for (let row = 0; row < 6; row += 1) {
    const ry = 172 + row * 52;
    _fr(ctx, '#857862', 28, ry, size - 56, 34);
    _fr(ctx, 'rgba(0,0,0,0.34)', 28, ry + 34, size - 56, 6);
    ctx.strokeStyle = 'rgba(235, 224, 200, 0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, ry + 2, size - 56, 30);

    bCtx.fillStyle = '#d4d4d4';
    bCtx.fillRect(28, ry, size - 56, 34);
    bCtx.fillStyle = '#303030';
    bCtx.fillRect(28, ry + 34, size - 56, 6);

    // Bar-tack vertical stitches dividing MOLLE loops
    ctx.strokeStyle = '#3a3329';
    ctx.lineWidth = 4;
    for (let col = 72; col < size - 60; col += 62) {
      ctx.beginPath();
      ctx.moveTo(col, ry + 2);
      ctx.lineTo(col, ry + 32);
      ctx.stroke();
      bCtx.fillStyle = '#383838';
      bCtx.fillRect(col - 2, ry, 4, 34);
    }
  }

  return {
    map: configureRepeatTexture(c, true, 1, 1),
    bumpMap: configureRepeatTexture(b, false, 1, 1),
  };
}

// High-definition 512x512 painted realistic human face + knitted balaclava texture mapped for SphereGeometry (+Z centered at u=0.5)!
// Deepened brow-ridge/orbital AO shadows, skin pores, subtle stubble & damp rainy-night roughness map!
export function createRealisticHumanFaceTexture() {
  const size = 512;
  const c = makeCanvas(size);
  const b = makeCanvas(size);
  const r = makeCanvas(size);
  const ctx = c.getContext('2d');
  const bCtx = b.getContext('2d');
  const rCtx = r.getContext('2d');
  const rng = _rng(GAME_CONFIG.seed + 733);

  // Dark knitted tactical balaclava base covering crown, sides, neck & lower face (matte high roughness!)
  _fr(ctx, '#1b2026', 0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e8e8e8'; // ~0.91 matte knitted fabric
  rCtx.fillRect(0, 0, size, size);

  // Rib-knit balaclava fabric micro-texture
  for (let x = 0; x < size; x += 3) {
    _fr(ctx, (x & 1) ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.11)', x, 0, 2, size);
    bCtx.fillStyle = (x & 1) ? '#969696' : '#626262';
    bCtx.fillRect(x, 0, 2, size);
  }

  // Realistic human eye-opening skin region centered around u=0.5 (x=256), equator v=0.47 (y=240)
  const cx = size * 0.5;
  const eyeY = size * 0.47;

  // Rain-damp skin roughness mask inside opening (lower roughness ~0.34-0.52 on brow/nose/cheeks -> wet rain sheen!)
  rCtx.save();
  rCtx.beginPath();
  rCtx.ellipse(cx, eyeY + 4, 72, 34, 0, 0, _PI * 2);
  rCtx.clip();
  const rGrad = rCtx.createRadialGradient(cx, eyeY + 6, 6, cx, eyeY + 4, 74);
  rGrad.addColorStop(0, '#5a5a5a'); // damp specular sheen on nose bridge & brow ridge
  rGrad.addColorStop(0.58, '#7c7c7c');
  rGrad.addColorStop(1, '#c8c8c8');
  rCtx.fillStyle = rGrad;
  rCtx.fillRect(cx - 80, eyeY - 40, 160, 88);
  rCtx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, eyeY + 4, 72, 34, 0, 0, _PI * 2);
  ctx.clip();

  // Grounded weathered night-lit human skin tone (eliminates flat pale/overbright look!)
  const skinGrad = ctx.createRadialGradient(cx, eyeY + 10, 6, cx, eyeY + 4, 78);
  skinGrad.addColorStop(0, '#ba8a6e');
  skinGrad.addColorStop(0.48, '#a4755b');
  skinGrad.addColorStop(0.78, '#7a5442');
  skinGrad.addColorStop(1, '#3b2820');
  _fr(ctx, skinGrad, cx - 80, eyeY - 40, 160, 88);

  // Heavy helmet-brim & supraorbital brow-ridge ambient occlusion shadow across top of eye opening
  const browAO = ctx.createLinearGradient(cx, eyeY - 32, cx, eyeY + 12);
  browAO.addColorStop(0, 'rgba(22, 13, 10, 0.78)');
  browAO.addColorStop(0.45, 'rgba(42, 24, 18, 0.42)');
  browAO.addColorStop(1, 'rgba(42, 24, 18, 0.0)');
  _fr(ctx, browAO, cx - 80, eyeY - 34, 160, 48);

  // Deep shadow rim along lower balaclava cheek opening + fine dark masculine stubble stipple
  const lowerAO = ctx.createLinearGradient(cx, eyeY + 16, cx, eyeY + 40);
  lowerAO.addColorStop(0, 'rgba(26, 16, 13, 0.0)');
  lowerAO.addColorStop(1, 'rgba(20, 12, 10, 0.68)');
  _fr(ctx, lowerAO, cx - 80, eyeY + 16, 160, 26);

  // Micro skin pores, subtle rosacea/weathering, rain-damp oil flecks & fine lower cheek/temple stubble!
  for (let i = 0; i < 680; i += 1) {
    const px = cx + (rng() - 0.5) * 144;
    const py = eyeY + (rng() - 0.5) * 66;
    const isLowerCheek = py > eyeY + 16 && Math.abs(px - cx) > 16;
    if (isLowerCheek && rng() > 0.48) {
      // Fine weathered stubble dots along lower cheek/temple edge
      _fr(ctx, 'rgba(28, 20, 16, 0.34)', px, py, 1.5, 1.5);
    } else {
      _fr(ctx, rng() > 0.56 ? 'rgba(68, 36, 26, 0.18)' : 'rgba(224, 184, 158, 0.11)', px, py, 1.8, 1.8);
    }
    bCtx.fillStyle = rng() > 0.5 ? '#8e8e8e' : '#6c6c6c';
    bCtx.fillRect(px, py, 1.6, 1.6);
  }

  // Subtle wet raindrop specular beads on brow & cheekbones in roughnessMap
  for (let i = 0; i < 28; i += 1) {
    const rx = cx + (rng() - 0.5) * 118;
    const ry = eyeY + (rng() - 0.5) * 46;
    rCtx.fillStyle = 'rgba(30, 30, 30, 0.72)';
    rCtx.beginPath();
    rCtx.arc(rx, ry, 1.4 + rng() * 2.2, 0, _PI * 2);
    rCtx.fill();
  }

  // Sculpted nose bridge highlight, lateral nose-shadow & glabella frown furrow between brows
  const noseGrad = ctx.createLinearGradient(cx - 14, eyeY, cx + 14, eyeY);
  noseGrad.addColorStop(0, 'rgba(46, 26, 19, 0.52)');
  noseGrad.addColorStop(0.32, 'rgba(68, 40, 30, 0.22)');
  noseGrad.addColorStop(0.5, 'rgba(218, 178, 152, 0.34)');
  noseGrad.addColorStop(0.68, 'rgba(68, 40, 30, 0.22)');
  noseGrad.addColorStop(1, 'rgba(46, 26, 19, 0.52)');
  _fr(ctx, noseGrad, cx - 14, eyeY - 12, 28, 48);

  // Twin vertical glabella frown creases between eyebrows
  ctx.strokeStyle = 'rgba(46, 24, 18, 0.52)';
  ctx.lineWidth = 1.4;
  for (const gx of [-3.5, 3.5]) {
    ctx.beginPath();
    ctx.moveTo(cx + gx, eyeY - 18);
    ctx.lineTo(cx + gx * 0.8, eyeY - 4);
    ctx.stroke();
  }

  // Realistic human eyes (left & right): deep recessed orbital socket AO, eyelid crease, shaded sclera, hazel iris & wet catchlight!
  for (const sx of [-1, 1]) {
    const ex = cx + sx * 27;
    const ey = eyeY + 2;

    // Deep recessed orbital eye-socket ambient occlusion & tear-trough fatigue shadow
    const orb = ctx.createRadialGradient(ex - sx * 2, ey - 2, 4, ex, ey, 26);
    orb.addColorStop(0, 'rgba(32, 17, 13, 0.74)');
    orb.addColorStop(0.58, 'rgba(54, 30, 22, 0.44)');
    orb.addColorStop(1, 'rgba(54, 30, 22, 0)');
    _fr(ctx, orb, ex - 28, ey - 24, 56, 48);

    // Subtle crow's-feet weathering creases at outer eye corners
    ctx.strokeStyle = 'rgba(56, 30, 22, 0.38)';
    ctx.lineWidth = 1.1;
    for (let cLine = -1; cLine <= 1; cLine += 1) {
      ctx.beginPath();
      ctx.moveTo(ex + sx * 14, ey + 1 + cLine * 3);
      ctx.lineTo(ex + sx * 22, ey + cLine * 5.5);
      ctx.stroke();
    }

    // Almond eye sclera (naturally shaded under upper lid shadow — never bright glowing white!)
    const scleraGrad = ctx.createLinearGradient(ex, ey - 8, ex, ey + 7);
    scleraGrad.addColorStop(0, '#8d8078');
    scleraGrad.addColorStop(0.45, '#c4b8b0');
    scleraGrad.addColorStop(1, '#a99c94');
    ctx.fillStyle = scleraGrad;
    ctx.beginPath();
    ctx.moveTo(ex - 13, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 7.5, ex + 13, ey + 1);
    ctx.quadraticCurveTo(ex, ey + 6.5, ex - 13, ey + 1);
    ctx.closePath();
    ctx.fill();

    // Iris + dark limbal ring + crisp pupil + tiny wet corneal catchlight specular dot
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#2c2017';
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, 5.4, 0, _PI * 2);
    ctx.fill();
    ctx.fillStyle = '#523b28';
    ctx.beginPath();
    ctx.arc(ex, ey + 1, 3.7, 0, _PI * 2);
    ctx.fill();
    ctx.fillStyle = '#090808';
    ctx.beginPath();
    ctx.arc(ex, ey + 0.5, 2.3, 0, _PI * 2);
    ctx.fill();
    // Upper eyelid cast shadow across top of iris
    _fr(ctx, 'rgba(18, 12, 10, 0.45)', ex - 14, ey - 8, 28, 6);
    ctx.fillStyle = 'rgba(225, 238, 250, 0.78)';
    ctx.beginPath();
    ctx.arc(ex - 1.4, ey - 0.9, 1.05, 0, _PI * 2);
    ctx.fill();
    ctx.restore();

    // Upper lash line & deepened upper eyelid crease fold
    ctx.strokeStyle = '#150f0c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(ex - 14, ey + 1);
    ctx.quadraticCurveTo(ex, ey - 8.2, ex + 14, ey + 1);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(42, 22, 16, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ex - 13, ey - 6.5);
    ctx.quadraticCurveTo(ex, ey - 12.2, ex + 13, ey - 6);
    ctx.stroke();

    // Under-eye lower lid crease
    ctx.strokeStyle = 'rgba(58, 32, 24, 0.48)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(ex - 11, ey + 7);
    ctx.quadraticCurveTo(ex, ey + 11.5, ex + 11, ey + 6.5);
    ctx.stroke();

    // Textured multi-stroke natural eyebrows (focused tactical furrow + brow shadow underneath)
    ctx.strokeStyle = 'rgba(26, 17, 13, 0.42)';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(ex - sx * 15, ey - 11);
    ctx.quadraticCurveTo(ex, ey - 15.5, ex + sx * 16, ey - 12);
    ctx.stroke();

    ctx.strokeStyle = '#1e1611';
    ctx.lineWidth = 1.7;
    for (let h = 0; h < 20; h += 1) {
      const t = h / 19;
      const bx0 = ex - sx * 16 + sx * t * 34;
      const by0 = ey - 12.5 - Math.sin(t * _PI) * 3.5 + (1 - t) * 2.5;
      ctx.beginPath();
      ctx.moveTo(bx0, by0 + 2.2);
      ctx.lineTo(bx0 + sx * 3.6, by0 - 2.6);
      ctx.stroke();
    }
  }
  ctx.restore();

  // Stitched balaclava hem framing the eye opening cleanly with inner contact shadow
  ctx.strokeStyle = '#0e1115';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(cx, eyeY + 4, 72, 34, 0, 0, _PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(145, 160, 175, 0.14)';
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(cx, eyeY + 4, 76, 38, 0, 0, _PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Subtle vertical center nose-seam & breath-vent micro-mesh on lower balaclava
  ctx.strokeStyle = 'rgba(8, 10, 14, 0.58)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, eyeY + 40);
  ctx.lineTo(cx, eyeY + 115);
  ctx.stroke();

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.anisotropy = 8;
  const roughnessMap = new THREE.CanvasTexture(r);
  roughnessMap.anisotropy = 8;
  return { map, bumpMap, roughnessMap };
}

// Layered gunshot entry wound + soaked dark-crimson fabric stain decal attached directly to struck enemy body parts!
export function createBodyWoundDecalTexture() {
  const size = 128;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const cx = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  // Outer wet crimson blood-soaked fabric bleed halo
  const halo = ctx.createRadialGradient(cx, cx, 5, cx, cx, 56);
  halo.addColorStop(0, 'rgba(32, 3, 5, 0.98)');
  halo.addColorStop(0.28, 'rgba(98, 8, 12, 0.92)');
  halo.addColorStop(0.62, 'rgba(128, 12, 16, 0.58)');
  halo.addColorStop(1, 'rgba(90, 6, 8, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cx, 56, 0, _PI * 2);
  ctx.fill();

  // Organic irregular blood seep lobes + gravity drip streak running downward (+Y)
  ctx.fillStyle = 'rgba(112, 10, 14, 0.72)';
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * _PI * 2 + 0.3;
    const r = 18 + (i % 3) * 8;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r, cx + Math.sin(a) * r, 11, 7, a, 0, _PI * 2);
    ctx.fill();
  }
  // Downward dark crimson blood trickle from bullet wound
  const drip = ctx.createLinearGradient(cx, cx + 6, cx, size - 4);
  drip.addColorStop(0, 'rgba(105, 8, 12, 0.85)');
  drip.addColorStop(0.65, 'rgba(85, 6, 10, 0.55)');
  drip.addColorStop(1, 'rgba(70, 5, 8, 0)');
  ctx.fillStyle = drip;
  ctx.beginPath();
  ctx.moveTo(cx - 5, cx + 6);
  ctx.quadraticCurveTo(cx - 2, cx + 38, cx - 3, size - 6);
  ctx.lineTo(cx + 3, size - 6);
  ctx.quadraticCurveTo(cx + 4, cx + 36, cx + 6, cx + 6);
  ctx.closePath();
  ctx.fill();

  // Torn dark bullet puncture core + charred ring
  ctx.fillStyle = '#090203';
  ctx.beginPath();
  ctx.arc(cx, cx, 10, 0, _PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(185, 22, 26, 0.75)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cx, 12.5, 0, _PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// High-velocity directional arterial blood splatter projected onto concrete walls & floors behind shot enemies!
export function createBloodSplatterTexture() {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const rng = _rng(GAME_CONFIG.seed + 881);
  const cx = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  const core = ctx.createRadialGradient(cx, cx, 6, cx, cx, 78);
  core.addColorStop(0, 'rgba(64, 5, 8, 0.94)');
  core.addColorStop(0.45, 'rgba(116, 10, 14, 0.82)');
  core.addColorStop(0.85, 'rgba(95, 8, 12, 0.35)');
  core.addColorStop(1, 'rgba(80, 6, 8, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cx, 78, 0, _PI * 2);
  ctx.fill();

  // High-velocity radiating splatter streaks & satellite droplets
  for (let i = 0; i < 34; i += 1) {
    const ang = rng() * _PI * 2;
    const dist = 22 + rng() * 88;
    const sx = cx + Math.cos(ang) * dist;
    const sy = cx + Math.sin(ang) * dist;
    const rx = 4 + rng() * 14;
    const ry = 2 + rng() * 5;
    ctx.fillStyle = `rgba(${78 + Math.floor(rng() * 52)}, 7, 11, ${0.48 + rng() * 0.44})`;
    ctx.beginPath();
    ctx.ellipse(sx, sy, rx, ry, ang, 0, _PI * 2);
    ctx.fill();
  }
  // Gravity drips running down vertical concrete wall
  for (let d = 0; d < 5; d += 1) {
    const dx = cx - 42 + d * 21 + (rng() - 0.5) * 10;
    const dy0 = cx + (rng() - 0.3) * 28;
    const len = 36 + rng() * 68;
    _fr(ctx, 'rgba(88, 7, 11, 0.72)', dx, dy0, 2.5 + rng() * 2.5, len);
    ctx.beginPath();
    ctx.arc(dx + 1.5, dy0 + len, 3.2, 0, _PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Organic glossy dark-crimson arterial blood pool slowly expanding beneath a fallen guard!
export function createBloodPoolTexture() {
  const size = 256;
  const c = makeCanvas(size);
  const ctx = c.getContext('2d');
  const rng = _rng(GAME_CONFIG.seed + 997);
  const cx = size * 0.5;
  ctx.clearRect(0, 0, size, size);

  // Overlapping organic liquid lobes forming natural surface-tension pool edges
  for (let i = 0; i < 14; i += 1) {
    const a = (i / 14) * _PI * 2 + rng() * 0.3;
    const dist = 14 + rng() * 34;
    const r = 34 + rng() * 32;
    const lx = cx + Math.cos(a) * dist;
    const ly = cx + Math.sin(a) * dist;
    const g = ctx.createRadialGradient(lx, ly, r * 0.22, lx, ly, r);
    g.addColorStop(0, 'rgba(26, 2, 3, 0.96)');
    g.addColorStop(0.68, 'rgba(48, 4, 6, 0.90)');
    g.addColorStop(0.90, 'rgba(64, 6, 9, 0.52)');
    g.addColorStop(1, 'rgba(46, 4, 6, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, _PI * 2);
    ctx.fill();
  }
  const center = ctx.createRadialGradient(cx, cx, 8, cx, cx, 64);
  center.addColorStop(0, 'rgba(16, 1, 2, 0.98)');
  center.addColorStop(1, 'rgba(38, 3, 5, 0)');
  ctx.fillStyle = center;
  ctx.beginPath();
  ctx.arc(cx, cx, 64, 0, _PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Draws crisp industrial pictograms onto facility signage for bespoke graphic polish!
function drawSignPictogram(ctx, kind, cx, cy, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = _max(3, size * 0.08);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'bolt') {
    // High-voltage lightning bolt
    ctx.beginPath();
    ctx.moveTo(cx + size * 0.12, cy - size * 0.48);
    ctx.lineTo(cx - size * 0.32, cy + size * 0.05);
    ctx.lineTo(cx + size * 0.02, cy + size * 0.05);
    ctx.lineTo(cx - size * 0.14, cy + size * 0.48);
    ctx.lineTo(cx + size * 0.34, cy - size * 0.06);
    ctx.lineTo(cx - size * 0.02, cy - size * 0.06);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'water') {
    // Hydro turbine waves
    for (const dy of [-size * 0.22, 0, size * 0.22]) {
      ctx.beginPath();
      ctx.moveTo(cx - size * 0.42, cy + dy);
      ctx.quadraticCurveTo(cx - size * 0.2, cy + dy - size * 0.16, cx, cy + dy);
      ctx.quadraticCurveTo(cx + size * 0.2, cy + dy + size * 0.16, cx + size * 0.42, cy + dy);
      ctx.stroke();
    }
  } else if (kind === 'control') {
    // Command reticle hexagon
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * _PI * 2 - _PI / 6;
      const px = cx + Math.cos(a) * size * 0.44;
      const py = cy + Math.sin(a) * size * 0.44;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, size * 0.14, 0, _PI * 2);
    ctx.fill();
  } else if (kind === 'cablecar') {
    // Gondola hanging from overhead cable
    ctx.beginPath();
    ctx.moveTo(cx - size * 0.46, cy - size * 0.32);
    ctx.lineTo(cx + size * 0.46, cy - size * 0.44);
    ctx.moveTo(cx, cy - size * 0.38);
    ctx.lineTo(cx, cy - size * 0.08);
    ctx.stroke();
    ctx.strokeRect(cx - size * 0.32, cy - size * 0.08, size * 0.64, size * 0.44);
  } else if (kind === 'warn') {
    // Hazard triangle
    ctx.beginPath();
    ctx.moveTo(cx, cy - size * 0.44);
    ctx.lineTo(cx + size * 0.44, cy + size * 0.38);
    ctx.lineTo(cx - size * 0.44, cy + size * 0.38);
    ctx.closePath();
    ctx.stroke();
    ctx.fillRect(cx - size * 0.05, cy - size * 0.12, size * 0.1, size * 0.28);
    ctx.fillRect(cx - size * 0.05, cy + size * 0.22, size * 0.1, size * 0.09);
  }
  ctx.restore();
}

function inferSignMetadata(signDef) {
  const id = signDef.id || '';
  const text = signDef.text || '';
  if (id.includes('_A') || id === 'sign_dir_west' || text.includes('A 区') || text.includes('A 变压器') || text.includes('ZONE A')) {
    return { code: 'HELIOS-07 // 110kV SUBSTATION', icon: 'bolt' };
  }
  if (id.includes('_B') || id === 'sign_dir_east' || text.includes('B 区') || text.includes('B 排水') || text.includes('ZONE B')) {
    return { code: 'HELIOS-07 // DRAINAGE PUMP B', icon: 'water' };
  }
  if (id.includes('ctrl') || text.includes('控制室') || text.includes('应急门') || text.includes('CENTRAL CONTROL') || text.includes('BLAST DOOR')) {
    return { code: 'HELIOS-07 // CENTRAL CONTROL', icon: 'control' };
  }
  if (id.includes('cable') || text.includes('缆车') || text.includes('CABLE CAR')) {
    return { code: 'HELIOS-07 // CREST GONDOLA', icon: 'cablecar' };
  }
  if (id.includes('low_pipe') || text.includes('低顶') || text.includes('LOW CLEARANCE')) {
    return { code: 'CLEARANCE 1.42M // CAUTION', icon: 'warn' };
  }
  return { code: 'HELIOS HYDRO // SECTOR 07', icon: null };
}

function estimateVisualTextUnits(str) {
  let units = 0;
  for (const ch of String(str || '')) {
    units += /[\u3000-\u9fff\uff00-\uffef]/.test(ch) ? 0.96 : 0.60;
  }
  return _max(1.5, units);
}

function fitSignFontSize(ctx, text, initialPx, availW, weight, minPx = 12) {
  let size = _max(minPx, Math.round(initialPx));
  const fam = '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.font = `${weight} ${size}px ${fam}`;
  if (typeof ctx.measureText === 'function') {
    const measured = ctx.measureText(text)?.width || 0;
    if (measured > availW && measured > 0) {
      size = _max(minPx, Math.floor(size * (availW / measured) * 0.96));
      ctx.font = `${weight} ${size}px ${fam}`;
    }
  }
  return size;
}

// High-DPI artisanal industrial signage renderer with technical serial headers, pictograms, glass sheen, and corner rivets.
export function drawIndustrialSignToCanvas(canvas, signDef) {
  const { text, subtext, bg, fg, border } = signDef;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const meta = inferSignMetadata(signDef);

  // Deep radial metallic gradient background
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, h * 0.06, w * 0.5, h * 0.5, _max(w, h) * 0.72);
  grad.addColorStop(0, bg || '#182b42');
  grad.addColorStop(1, '#070f1a');
  _fr(ctx, grad, 0, 0, w, h);

  // Subtle horizontal industrial micro-scan lines
  ctx.fillStyle = 'rgba(255, 255, 255, 0.028)';
  for (let y = 0; y < h; y += 6) {
    ctx.fillRect(0, y, w, 2);
  }

  // Diagonal frosted glass reflection sheen across upper-left quadrant
  const sheen = ctx.createLinearGradient(0, 0, w * 0.65, h * 0.75);
  sheen.addColorStop(0, 'rgba(210, 236, 255, 0.10)');
  sheen.addColorStop(0.42, 'rgba(210, 236, 255, 0.03)');
  sheen.addColorStop(0.45, 'rgba(210, 236, 255, 0)');
  _fr(ctx, sheen, 0, 0, w, h);

  // Outer industrial border + crisp inner hairline frame
  const bw = _max(7, Math.round(_min(w, h) * 0.036));
  ctx.strokeStyle = border || '#f2b705';
  ctx.lineWidth = bw;
  ctx.strokeRect(bw * 0.5, bw * 0.5, w - bw, h - bw);

  const innerPad = bw + 8;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.strokeRect(innerPad, innerPad, w - innerPad * 2, h - innerPad * 2);

  // Top technical serial strip (for wide/tall non-tiny signs)
  const isSingleBigChar = text.length <= 2;
  const headerH = Math.round(h * (isSingleBigChar ? 0.13 : 0.19));
  _fr(ctx, 'rgba(0, 0, 0, 0.34)', innerPad + 1, innerPad + 1, w - (innerPad + 1) * 2, headerH);
  _fr(ctx, border || '#f2b705', innerPad + 1, innerPad + headerH, w - (innerPad + 1) * 2, 2);

  // Serial header text
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(216, 236, 252, 0.78)';
  const codeFont = _max(12, Math.round(headerH * 0.52));
  ctx.font = `700 ${codeFont}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(meta.code, innerPad + 18, innerPad + headerH * 0.52);

  // Corner weathered 6-sided hex bolts with recessed shadow washers
  const boltOff = innerPad + 9;
  for (const [bx, by] of [
    [boltOff, innerPad + headerH * 0.52],
    [w - boltOff, innerPad + headerH * 0.52],
    [boltOff, h - boltOff],
    [w - boltOff, h - boltOff],
  ]) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.arc(bx, by + 1, 6.2, 0, _PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5f7082';
    ctx.beginPath();
    for (let side = 0; side < 6; side += 1) {
      const a = (side / 6) * _PI * 2 + _PI / 6;
      const vx = bx + Math.cos(a) * 4.8;
      const vy = by + Math.sin(a) * 4.8;
      if (side === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220, 236, 250, 0.45)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Pictogram emblem on wide signs (left side) or subtle watermark above single giant A/B letter
  let textCenterX = w * 0.5;
  let availW = w * 0.84;
  if (!isSingleBigChar && meta.icon && w / h > 1.7) {
    const iconSize = Math.round(h * 0.34);
    const iconX = innerPad + Math.round(iconSize * 0.78);
    const iconY = innerPad + headerH + (h - innerPad * 2 - headerH) * 0.5;
    drawSignPictogram(ctx, meta.icon, iconX, iconY, iconSize, border || fg || '#ffd24c');
    const textLeft = iconX + Math.round(iconSize * 0.56) + 16;
    const textRight = w - innerPad - 18;
    availW = _max(120, textRight - textLeft);
    textCenterX = (textLeft + textRight) * 0.5;
  } else if (isSingleBigChar && meta.icon) {
    drawSignPictogram(ctx, meta.icon, w - innerPad - 46, innerPad + headerH + 46, 46, border || fg);
  }

  // Crisp industrial typography with tight dark drop-shadow (eliminates harsh white bloom halo on CJK lettering!)
  const bodyTop = innerPad + headerH;
  const bodyH = h - bodyTop - innerPad;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2;
  const softenedFg = (fg || '#ffffff').toLowerCase() === '#ffffff' ? '#e4edf5' : (fg || '#e4edf5');
  ctx.fillStyle = softenedFg;

  const estMainSize = isSingleBigChar
    ? Math.round(bodyH * 0.62)
    : _min(Math.round(bodyH * 0.46), Math.round(availW / _max(3, estimateVisualTextUnits(text))));
  fitSignFontSize(ctx, text, estMainSize, availW, 900, 16);
  ctx.fillText(text, textCenterX, subtext ? bodyTop + bodyH * 0.41 : bodyTop + bodyH * 0.52);

  if (subtext) {
    ctx.shadowBlur = 2;
    ctx.shadowOffsetY = 1.5;
    const estSubSize = _min(Math.round(bodyH * 0.22), Math.round(availW / _max(6, estimateVisualTextUnits(subtext) * 0.92)));
    fitSignFontSize(ctx, subtext, estSubSize, availW, 600, 12);
    ctx.fillStyle = 'rgba(210, 226, 240, 0.88)';
    ctx.fillText(subtext, textCenterX, bodyTop + bodyH * 0.79);
  }
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // R06: Subtle deterministic downward rainwater grime & water-film streaks from top bezel and corner bolts
  const seedStr = `${signDef.id || ''}_${text}`;
  let sHash = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    sHash = Math.imul(sHash ^ seedStr.charCodeAt(i), 16777619) >>> 0;
  }
  const nextRand = () => {
    sHash = (Math.imul(sHash, 1664525) + 1013904223) >>> 0;
    return sHash / 4294967296;
  };
  const topGrime = ctx.createLinearGradient(0, innerPad, 0, innerPad + h * 0.22);
  topGrime.addColorStop(0, 'rgba(6, 12, 18, 0.26)');
  topGrime.addColorStop(1, 'rgba(6, 12, 18, 0)');
  _fr(ctx, topGrime, innerPad, innerPad, w - innerPad * 2, h * 0.22);

  const streakCount = _max(10, Math.round(w / 46));
  for (let si = 0; si < streakCount; si += 1) {
    const sx = innerPad + 12 + nextRand() * _max(10, w - innerPad * 2 - 24);
    const sy = innerPad + nextRand() * h * 0.14;
    const slen = h * (0.24 + nextRand() * 0.56);
    const sw = 1.5 + nextRand() * 3.8;
    const sGrad = ctx.createLinearGradient(sx, sy, sx, sy + slen);
    const isLightDrip = si % 3 === 0;
    sGrad.addColorStop(0, isLightDrip ? 'rgba(170, 206, 232, 0.09)' : 'rgba(5, 10, 16, 0.22)');
    sGrad.addColorStop(0.65, isLightDrip ? 'rgba(170, 206, 232, 0.04)' : 'rgba(5, 10, 16, 0.10)');
    sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    _fr(ctx, sGrad, sx, sy, sw, slen);
  }
}

// Builds a procedural rainy-night PMREM environment texture once at startup!
export function createNightEnvironmentMap(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();

  const skyGeo = new THREE.SphereGeometry(20, 24, 16);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {},
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, -1.0, 1.0);
        vec3 zenith = vec3(0.05, 0.11, 0.21);
        vec3 horizon = vec3(0.18, 0.30, 0.46);
        vec3 ground = vec3(0.06, 0.09, 0.14);
        vec3 col = h >= 0.0
          ? mix(horizon, zenith, pow(h, 0.58))
          : mix(horizon * 0.65, ground, pow(-h, 0.5));
        vec3 moonDir = normalize(vec3(-0.35, 0.55, 0.45));
        float moon = pow(max(dot(normalize(vDir), moonDir), 0.0), 18.0);
        col += vec3(0.65, 0.82, 1.0) * moon * 0.75;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  const lampAccents = [
    [0, 6, -10, 4.5, 2.2, 0xffc66e],
    [-10, 5, -4, 3.8, 2.0, 0xffbd59],
    [10, 5, -4, 3.8, 2.0, 0x52dcff],
    [0, 5, 11, 5.0, 1.8, 0xffbe66],
    [-8, 3, 8, 3.0, 1.6, 0xffca72],
    [8, 3, 8, 3.0, 1.6, 0xffca72],
  ];
  for (const [x, y, z, w, h, hex] of lampAccents) {
    const card = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide })
    );
    card.position.set(x, y, z);
    card.lookAt(0, 0, 0);
    envScene.add(card);
  }

  const rt = pmrem.fromScene(envScene, 0.035);
  skyGeo.dispose();
  skyMat.dispose();
  pmrem.dispose();
  return rt;
}

// =========================================================================
// R04: INDUSTRIAL HYDROELECTRIC INFRASTRUCTURE PROCEDURAL TEXTURES
// =========================================================================

// Heavy-duty 256x256 ductile cast-iron slotted floor drainage trench grate PBR texture set:
// dark matte cast iron perimeter ribs, counterbored corner hex-bolt recesses, narrow longitudinal
// drainage slots exposing dark damp trench cavity underneath, subtle foot-scuffed top polish & damp rust patina!
let cachedDrainGrateTextures = null;
export function createDrainageGrateTextures(seedOffset = 907) {
  if (cachedDrainGrateTextures && seedOffset === 907) return cachedDrainGrateTextures;
  const size = 256;
  const totalPixels = size * size;
  const albedo = new Uint8Array(totalPixels * 4);
  const rough = new Uint8Array(totalPixels * 4);
  const bump = new Uint8Array(totalPixels * 4);

  const rustNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 13, 18);
  const grainNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 47, 48);

  const boltCenters = [
    [20, 20],
    [size - 20, 20],
    [20, size - 20],
    [size - 20, size - 20],
  ];

  for (let y = 0; y < size; y += 1) {
    const v = y / size;
    for (let x = 0; x < size; x += 1) {
      const u = x / size;
      const idx = (y * size + x) * 4;
      const grain = grainNoise(u * 4.5, v * 4.5);
      const rust = rustNoise(u * 2.8, v * 2.8);

      // Solid outer frame rail (x margins) + horizontal end/center bridge bars + 7 narrow longitudinal slots
      const inFrameX = x < 24 || x >= size - 24;
      const inEndBar = y < 18 || y >= size - 18 || (y >= 121 && y <= 135);
      const isSeam = y <= 1 || y >= size - 2;

      // 7 evenly spaced longitudinal drainage slots across interior span (x = 24..232)
      const innerX = x - 24;
      const slotPitch = (size - 48) / 7;
      const slotPos = ((innerX % slotPitch) + slotPitch) % slotPitch;
      const isSlot = !inFrameX && !inEndBar && slotPos > 5.5 && slotPos < slotPitch - 5.5;
      const isSlotRim = !isSlot && !inFrameX && !inEndBar && (slotPos <= 8.0 || slotPos >= slotPitch - 8.0);

      // Counterbored corner hex-bolt lock recesses
      let inBoltRecess = false;
      let isBoltHead = false;
      for (let b = 0; b < boltCenters.length; b += 1) {
        const d = Math.hypot(x - boltCenters[b][0], y - boltCenters[b][1]);
        if (d < 8.5) {
          inBoltRecess = true;
          if (d < 4.5) isBoltHead = true;
        }
      }

      let r;
      let g;
      let b;
      let rgh;
      let bmp;

      if (isSlot) {
        // Deep dark wet sump void beneath cast-iron grate bars
        r = 7;
        g = 11;
        b = 16;
        rgh = 0.22;
        bmp = 8;
      } else {
        const rustAmt = _max(0, (rust - 0.56) * 2.5) * (isSlotRim ? 1.45 : 0.85);
        const topPolish = !isSlotRim && !inBoltRecess ? (grain - 0.35) * 18 : 0;
        let lum = 46 + (grain - 0.5) * 20 + topPolish;
        if (isSlotRim) lum -= 10;
        if (inBoltRecess) lum = isBoltHead ? 72 : 18;
        if (isSeam) lum -= 24;

        r = lum + rustAmt * 52;
        g = lum + 4 + rustAmt * 18;
        b = lum + 9 - rustAmt * 12;

        // Damp cast-iron patina: oxidized rust rougher, worn top bars catch cool tunnel specular
        rgh = _max(0.28, _min(0.92, 0.64 + rustAmt * 0.24 - (topPolish > 4 ? 0.18 : 0) + (grain - 0.5) * 0.12));
        bmp = isSeam ? 28 : inBoltRecess ? (isBoltHead ? 156 : 42) : isSlotRim ? 176 : 212 + (grain - 0.5) * 24;
      }

      albedo[idx] = _max(4, _min(220, Math.round(r)));
      albedo[idx + 1] = _max(6, _min(220, Math.round(g)));
      albedo[idx + 2] = _max(8, _min(225, Math.round(b)));
      albedo[idx + 3] = 255;

      const rByte = Math.round(rgh * 255);
      rough[idx] = rByte;
      rough[idx + 1] = rByte;
      rough[idx + 2] = rByte;
      rough[idx + 3] = 255;

      const bByte = _max(0, _min(255, Math.round(bmp)));
      bump[idx] = bByte;
      bump[idx + 1] = bByte;
      bump[idx + 2] = bByte;
      bump[idx + 3] = 255;
    }
  }

  const out = {
    width: size,
    height: size,
    map: configureDataRepeatTexture(albedo, size, size, true, 1, 1),
    roughnessMap: configureDataRepeatTexture(rough, size, size, false, 1, 1),
    bumpMap: configureDataRepeatTexture(bump, size, size, false, 1, 1),
  };
  if (seedOffset === 907) cachedDrainGrateTextures = out;
  return out;
}

// Weatherproof powder-coated red Manual Fire-Alarm Pull Station front stencil plate (128x160).
let cachedFireAlarmTex = null;
export function createFireAlarmLabelTexture() {
  if (cachedFireAlarmTex) return cachedFireAlarmTex;
  const w = 128;
  const h = 160;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  _fr(ctx, '#9e1f1c', 0, 0, w, h);
  // Subtle industrial enamel vignette & corner mounting bolts
  ctx.strokeStyle = '#5a100e';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(9, 9, w - 18, h - 18);

  // Header stencil: FIRE
  ctx.fillStyle = '#eef2f5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 28px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('FIRE', w * 0.5, 34);

  // Recessed T-bar pull pocket graphics
  _fr(ctx, '#240b0a', 24, 54, 80, 56);
  _fr(ctx, '#d4dbe0', 32, 66, 64, 16);
  ctx.fillStyle = '#9e1f1c';
  ctx.font = '800 11px ui-monospace, monospace';
  ctx.fillText('PULL', w * 0.5, 74);

  // Bottom PULL DOWN instruction
  ctx.fillStyle = '#eef2f5';
  ctx.font = '800 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('▼ PULL ▼', w * 0.5, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedFireAlarmTex = tex;
  return tex;
}

// Hydrological Metric E-Pattern Concrete Dam Elevation Staff Gauge (128x512):
// Classic porcelain-enamel black-and-white alternating 10cm/50cm E-pattern graduations,
// elevation numbers (EL. 1472M / 1470M / 1468M / 1466M), bolt rivets & lower waterline algae/rust stains!
let cachedStaffGaugeTex = null;
export function createStaffGaugeTexture() {
  if (cachedStaffGaugeTex) return cachedStaffGaugeTex;
  const w = 128;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Aged weathered porcelain-enamel off-white plate (muted so moonlight doesn't overexpose it)
  _fr(ctx, '#c8cfd4', 0, 0, w, h);

  // Dark steel border frame
  ctx.strokeStyle = '#1b222a';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  // Header band: EL. METERS
  _fr(ctx, '#151d26', 6, 6, w - 12, 34);
  ctx.fillStyle = '#eab547';
  ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EL. METRIC (M)', w * 0.5, 23);

  // Classic metric E-pattern hydrological graduations along left & right columns
  const startY = 48;
  const usableH = h - 56;
  const totalTicks = 40; // 4.0m span -> 10cm per tick
  const tickH = usableH / totalTicks;
  for (let i = 0; i < totalTicks; i += 1) {
    const ty = startY + i * tickH;
    const isMajor50 = i % 5 === 0;
    const isMeter = i % 10 === 0;
    // Left E-bar spine & alternating 10cm teeth
    if (i % 2 === 0) {
      _fr(ctx, '#141a20', 8, ty, isMajor50 ? 40 : 28, tickH * 0.92);
    }
    // Connecting vertical E-spine on odd 50cm blocks
    if (Math.floor(i / 5) % 2 === 0) {
      _fr(ctx, '#141a20', 8, ty, 10, tickH + 1);
    }
    // Right fine 10cm hairline tick
    _fr(ctx, isMeter ? '#9c2622' : '#1b222a', w - (isMajor50 ? 22 : 14), ty, isMajor50 ? 14 : 6, isMeter ? 3 : 1.5);

    if (isMeter) {
      const elev = 1472 - Math.floor(i / 10) * 2;
      ctx.fillStyle = i === 0 ? '#9c2622' : '#141a20';
      ctx.font = '900 20px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(String(elev), w - 24, ty + 14);
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.fillText('M', w - 10, ty + 15);
    }
  }

  // Waterline damp mineral rust & dark algae/moss patina staining lower 28% of gauge plate
  const algae = ctx.createLinearGradient(0, h * 0.68, 0, h);
  algae.addColorStop(0, 'rgba(32, 46, 30, 0)');
  algae.addColorStop(0.55, 'rgba(34, 48, 30, 0.34)');
  algae.addColorStop(1, 'rgba(26, 34, 24, 0.62)');
  _fr(ctx, algae, 0, h * 0.68, w, h * 0.32);

  // Subtle vertical rust weep streaks from mounting screws
  ctx.fillStyle = 'rgba(116, 66, 32, 0.30)';
  for (const [bx, by] of [[16, 52], [w - 16, 52], [16, 260], [w - 16, 260], [16, 468], [w - 16, 468]]) {
    ctx.fillRect(bx - 2, by, 4, 26);
    ctx.fillStyle = '#5c6a76';
    ctx.beginPath();
    ctx.arc(bx, by, 3, 0, _PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(116, 66, 32, 0.30)';
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedStaffGaugeTex = tex;
  return tex;
}

// =========================================================================
// R05: WEATHERED BRUSHED-ALUMINUM INDUSTRIAL EQUIPMENT SPEC PLACARDS (256x128)
// Lean cached CanvasTexture helper reused across Zone A Transformer & Zone B Pump spec plates!
// =========================================================================
const equipmentPlacardCache = new Map();
export function createEquipmentPlacardTexture({
  header = 'HELIOS-07 // SPEC PLATE',
  line1 = '110kV BUS-A // OIL-COOLED',
  line2 = 'TX-A1 · 45 MVA · 50Hz · IP65',
  accentHex = '#eab547',
  seedOffset = 971,
  width = 256,
  height = 128,
} = {}) {
  const w = _max(128, Math.round(width));
  const h = _max(64, Math.round(height));
  const key = `${header}|${line1}|${line2}|${accentHex}|${w}x${h}`;
  if (equipmentPlacardCache.has(key)) return equipmentPlacardCache.get(key);

  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = _rng(GAME_CONFIG.seed + seedOffset);
  const sx = w / 256;
  const sy = h / 128;

  // High-contrast matte etched weathered brushed-aluminum body
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#b2bcc4');
  bg.addColorStop(0.5, '#c2ccd4');
  bg.addColorStop(1, '#9ba6b0');
  _fr(ctx, bg, 0, 0, w, h);

  // Fine horizontal brushed-aluminum streaks + faint oil grime vignette
  for (let y = 0; y < h; y += 2) {
    _fr(ctx, rng() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(16,22,28,0.06)', 0, y, w, 1);
  }
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, _min(w, h) * 0.2, w * 0.5, h * 0.5, w * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(14,20,26,0.24)');
  _fr(ctx, vig, 0, 0, w, h);

  // Dark anodized stamped perimeter border & top manufacturer header bar
  const pad = Math.round(5 * _min(sx, sy));
  const hdrH = Math.round(32 * sy);
  ctx.strokeStyle = '#10171f';
  ctx.lineWidth = _max(4, Math.round(4 * _min(sx, sy)));
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  _fr(ctx, '#0f161e', pad + 2, pad + 2, w - (pad + 2) * 2, hdrH);
  _fr(ctx, accentHex, pad + 2, pad + hdrH + 1, w - (pad + 2) * 2, _max(3, Math.round(3 * sy)));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = accentHex;
  const hdrFont = Math.round(13.5 * _min(sx, sy * 1.25));
  ctx.font = `900 ${hdrFont}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(header, w * 0.5, pad + 2 + hdrH * 0.52);

  // Primary bold high-contrast dark engraved equipment title
  ctx.fillStyle = '#090e14';
  ctx.textAlign = 'center';
  const l1Font = _min(
    Math.round(24 * sy),
    Math.round(((w - pad * 8) / _max(12, line1.length)) * 1.62)
  );
  ctx.font = `900 ${l1Font}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(line1, w * 0.5, pad + hdrH + (h - pad * 2 - hdrH) * 0.42);

  // Technical voltage / phase / rating spec footer
  ctx.fillStyle = '#18222c';
  const l2Font = _min(
    Math.round(14 * sy),
    Math.round(((w - pad * 8) / _max(16, line2.length)) * 1.55)
  );
  ctx.font = `800 ${l2Font}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillText(line2, w * 0.5, pad + hdrH + (h - pad * 2 - hdrH) * 0.78);

  // Subtle corner rivet bolts + faint metallic scratch lines
  const rOff = Math.round(13 * _min(sx, sy));
  const rRad = _max(3.5, 3.8 * _min(sx, sy));
  for (const [rx, ry] of [[rOff, rOff], [w - rOff, rOff], [rOff, h - rOff], [w - rOff, h - rOff]]) {
    ctx.fillStyle = '#2d3742';
    ctx.beginPath();
    ctx.arc(rx, ry, rRad, 0, _PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d2dce4';
    ctx.beginPath();
    ctx.arc(rx - 1, ry - 1, rRad * 0.36, 0, _PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(20, 26, 32, 0.20)';
  ctx.lineWidth = 1;
  for (let s = 0; s < 6; s += 1) {
    const sx0 = 18 * sx + rng() * (w - 36 * sx);
    const sy0 = 44 * sy + rng() * (h - 58 * sy);
    ctx.beginPath();
    ctx.moveTo(sx0, sy0);
    ctx.lineTo(sx0 + (14 + rng() * 22) * sx, sy0 + (rng() - 0.5) * 6 * sy);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  equipmentPlacardCache.set(key, tex);
  return tex;
}

// =========================================================================
// R06: OSHA/ISO LOCKOUT/TAGOUT (LOTO) LAMINATED WARNING TAG TEXTURE (256x384)
// Shared across Zone A & Zone B high-voltage switchgear cabinets!
// =========================================================================
let cachedLotoTagTex = null;
export function createLotoTagTexture() {
  if (cachedLotoTagTex) return cachedLotoTagTex;
  const w = 256;
  const h = 384;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Laminated off-white weather-worn PVC tag body
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#eef1f3');
  bg.addColorStop(0.7, '#dfe4e8');
  bg.addColorStop(1, '#c8d0d6');
  _fr(ctx, bg, 0, 0, w, h);

  // Red & black diagonal hazard corner trims at top
  ctx.strokeStyle = '#181e24';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Top brass eyelet grommet
  ctx.fillStyle = '#9c7834';
  ctx.beginPath();
  ctx.arc(w * 0.5, 34, 15, 0, _PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14191e';
  ctx.beginPath();
  ctx.arc(w * 0.5, 34, 8.5, 0, _PI * 2);
  ctx.fill();

  // OSHA DANGER black header box + crimson oval emblem
  _fr(ctx, '#14181d', 18, 62, w - 36, 76);
  ctx.fillStyle = '#c82822';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, 100, 96, 30, 0, 0, _PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f2f5f7';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 34px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('DANGER', w * 0.5, 102);

  // High-contrast warning copy
  ctx.fillStyle = '#141920';
  ctx.font = '900 30px -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText('DO NOT', w * 0.5, 174);
  ctx.fillText('OPERATE', w * 0.5, 210);

  // Red LOCKED OUT band
  _fr(ctx, '#b82420', 22, 236, w - 44, 34);
  ctx.fillStyle = '#f4f6f8';
  ctx.font = '800 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('LOCKED OUT', w * 0.5, 254);

  // Facility maintenance sign-off block
  ctx.fillStyle = '#26323d';
  ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('HELIOS-07 // HV-LOTO', w * 0.5, 294);
  ctx.strokeStyle = '#485664';
  ctx.lineWidth = 1.8;
  for (const ly of [322, 348]) {
    ctx.beginPath();
    ctx.moveTo(28, ly);
    ctx.lineTo(w - 28, ly);
    ctx.stroke();
  }
  ctx.textAlign = 'left';
  ctx.fillStyle = '#465462';
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('AUTH: ENG-042', 30, 316);
  ctx.fillText('DATE: 12-24 // 02:10', 30, 342);

  // Subtle damp rain grime near bottom edge
  const grime = ctx.createLinearGradient(0, h * 0.72, 0, h);
  grime.addColorStop(0, 'rgba(18, 26, 34, 0)');
  grime.addColorStop(1, 'rgba(18, 26, 34, 0.24)');
  _fr(ctx, grime, 0, h * 0.72, w, h * 0.28);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedLotoTagTex = tex;
  return tex;
}

// =========================================================================
// R06: SOLAS EMERGENCY LIFEBUOY CABINET HEADER STENCIL (256x64)
// =========================================================================
let cachedLifebuoyLabelTex = null;
export function createLifebuoyCabinetLabelTexture() {
  if (cachedLifebuoyLabelTex) return cachedLifebuoyLabelTex;
  const w = 256;
  const h = 64;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  _fr(ctx, '#b42c18', 0, 0, w, h);
  ctx.strokeStyle = 'rgba(242, 246, 250, 0.85)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.fillStyle = '#f2f6fa';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 20px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('LIFEBUOY · 救生圈', w * 0.5, 25);
  ctx.fillStyle = 'rgba(235, 244, 252, 0.82)';
  ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('SOLAS EMERGENCY RING // 30M LINE', w * 0.5, 48);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedLifebuoyLabelTex = tex;
  return tex;
}

// =========================================================================
// R06: WEATHERED DAM CREST MONOLITH BAY MARKER ATLAS (BAY 01 / BAY 02 / BAY 03)
// Single 512x384 vertical 3-row atlas -> all 3 Dam Crest bay stencils share 1 Draw Call!
// =========================================================================
let cachedDamBayAtlasTex = null;
export function createDamBayMarkerAtlasTexture() {
  if (cachedDamBayAtlasTex) return cachedDamBayAtlasTex;
  const w = 512;
  const rowH = 128;
  const h = rowH * 3;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = _rng(GAME_CONFIG.seed + 1606);
  ctx.clearRect(0, 0, w, h);

  const rows = [
    { main: 'BAY 01', sub: 'MONOLITH W // EL. +1,472M' },
    { main: 'BAY 02', sub: 'CENTRAL DOCK // EL. +1,472M' },
    { main: 'BAY 03', sub: 'MONOLITH E // EL. +1,472M' },
  ];

  rows.forEach((row, idx) => {
    const y0 = idx * rowH;
    // Faded industrial stencil framing rules
    _fr(ctx, 'rgba(218, 228, 238, 0.72)', 26, y0 + 16, w - 52, 4);
    ctx.fillRect(26, y0 + rowH - 18, w - 52, 3);
    _fr(ctx, 'rgba(234, 181, 71, 0.74)', 26, y0 + 16, 42, 4);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(224, 234, 244, 0.80)';
    ctx.font = '900 54px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(row.main, w * 0.5, y0 + 58);

    ctx.fillStyle = 'rgba(192, 208, 222, 0.70)';
    ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(row.sub, w * 0.5, y0 + 96);
  });

  // Concrete pore & rainwater weathering chips knocking out tiny stencil flakes
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 420; i += 1) {
    _fr(ctx, `rgba(0,0,0,${0.12 + rng() * 0.42})`, rng() * w, rng() * h, 1 + rng() * 4.5, 1 + rng() * 3.5);
  }
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedDamBayAtlasTex = tex;
  return tex;
}

// =========================================================================
// R07 PILLAR 1: HERO ORANGE FLIGHT DATA RECORDER TOP-LID STENCIL PLATE (512x256)
// High-DPI Pelican/FDR aviation identification plate: "HELIOS-07 DATA RECORDER // DO NOT OPEN · 切勿拆封 // S/N: H07-1986-04B"
// =========================================================================
let cachedRecorderPlateTex = null;
export function createRecorderLidPlateTexture() {
  if (cachedRecorderPlateTex) return cachedRecorderPlateTex;
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = _rng(GAME_CONFIG.seed + 1701);

  // Dark matte anodized aluminum nameplate substrate with subtle brushed texture
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#171d24');
  bg.addColorStop(0.5, '#1e2630');
  bg.addColorStop(1, '#12181f');
  _fr(ctx, bg, 0, 0, w, h);
  for (let y = 0; y < h; y += 2) {
    _fr(ctx, rng() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.06)', 0, y, w, 1);
  }

  // Aviation safety-orange & metallic perimeter frame
  ctx.strokeStyle = '#d95816';
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  ctx.strokeStyle = 'rgba(230, 236, 242, 0.38)';
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, w - 36, h - 36);

  // Top orange aviation header band
  _fr(ctx, '#d95816', 20, 20, w - 40, 46);
  ctx.fillStyle = '#0d1218';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 24px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('HELIOS-07 DATA RECORDER', w * 0.5, 44);

  // Crisp bilingual high-contrast warning stencil
  ctx.fillStyle = '#eef3f7';
  ctx.font = '900 32px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  ctx.fillText('DO NOT OPEN · 切勿拆封', w * 0.5, 118);

  // Thin engraved separator rule
  _fr(ctx, 'rgba(234, 181, 71, 0.72)', 42, 152, w - 84, 3);

  // Serial number & ruggedized MIL-SPEC telemetry metadata footer
  ctx.fillStyle = '#eab547';
  ctx.font = '800 21px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('S/N: H07-1986-04B', w * 0.5, 186);

  ctx.fillStyle = '#9aa8b6';
  ctx.font = '700 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('SOLID-STATE FDR // IP68 · CRASH-SURVIVABLE', w * 0.5, 220);

  // 4 stainless corner rivets
  for (const [rx, ry] of [[30, 30], [w - 30, 30], [30, h - 30], [w - 30, h - 30]]) {
    ctx.fillStyle = '#8b99a8';
    ctx.beginPath();
    ctx.arc(rx, ry, 5.5, 0, _PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dce4ec';
    ctx.beginPath();
    ctx.arc(rx - 1.5, ry - 1.5, 2, 0, _PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedRecorderPlateTex = tex;
  return tex;
}

// =========================================================================
// R07 PILLAR 3: SERRATED HOT-DIP GALVANIZED STEEL BAR-GRATING PBR TEXTURE (256x256)
// Parallel load-bearing bars, resistance-welded twisted crossbars, edge banding & damp zinc spangle!
// =========================================================================
let cachedGalvGratingSet = null;
export function createGalvanizedGratingTextures(seedOffset = 1709) {
  if (cachedGalvGratingSet) return cachedGalvGratingSet;
  const size = 256;
  const rng = _rng(GAME_CONFIG.seed + seedOffset);
  const cMap = makeCanvas(size, size);
  const cRough = makeCanvas(size, size);
  const cBump = makeCanvas(size, size);
  const ctxM = cMap.getContext('2d');
  const ctxR = cRough.getContext('2d');
  const ctxB = cBump.getContext('2d');

  // Deep recessed inter-bar void dark steel cavity
  ctxM.fillStyle = '#0e141a';
  ctxM.fillRect(0, 0, size, size);
  ctxR.fillStyle = '#e8e8e8';
  ctxR.fillRect(0, 0, size, size);
  ctxB.fillStyle = '#101010';
  ctxB.fillRect(0, 0, size, size);

  // Subtle recessed dark steel sub-stringer depth lines visible through grating apertures
  for (let i = 0; i < 4; i += 1) {
    const sy = i * 64 + 28;
    ctxM.fillStyle = 'rgba(28, 38, 48, 0.42)';
    ctxM.fillRect(0, sy, size, 12);
  }

  // Resistance-welded twisted crossbars (horizontal, every 64px)
  for (let y = 16; y < size; y += 64) {
    ctxM.fillStyle = '#5d6b78';
    ctxM.fillRect(0, y, size, 7);
    ctxM.fillStyle = '#7f8f9e';
    ctxM.fillRect(0, y + 1, size, 3);
    ctxR.fillStyle = '#626262';
    ctxR.fillRect(0, y, size, 7);
    ctxB.fillStyle = '#b4b4b4';
    ctxB.fillRect(0, y, size, 7);
    // Twisted bar facets
    for (let x = 0; x < size; x += 8) {
      ctxM.fillStyle = (x / 8) % 2 === 0 ? 'rgba(220,234,246,0.22)' : 'rgba(18,26,34,0.28)';
      ctxM.fillRect(x, y, 4, 7);
      ctxB.fillStyle = (x / 8) % 2 === 0 ? '#d8d8d8' : '#888888';
      ctxB.fillRect(x, y, 4, 7);
    }
  }

  // Parallel serrated hot-dip galvanized load-bearing steel bars (vertical, every 16px)
  for (let x = 0; x < size; x += 16) {
    const shade = 0.90 + rng() * 0.20;
    const baseR = Math.round(104 * shade);
    const baseG = Math.round(118 * shade);
    const baseB = Math.round(132 * shade);
    ctxM.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    ctxM.fillRect(x + 2, 0, 6, size);
    // Crisp top metallic specular crown + side shadow bevel
    ctxM.fillStyle = `rgb(${_min(255, baseR + 34)},${_min(255, baseG + 36)},${_min(255, baseB + 38)})`;
    ctxM.fillRect(x + 3, 0, 3, size);
    ctxM.fillStyle = '#33404c';
    ctxM.fillRect(x + 7, 0, 1, size);

    // Damp zinc spangle roughness modulation (0.24..0.52)
    const rVal = Math.round(62 + rng() * 58);
    ctxR.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    ctxR.fillRect(x + 2, 0, 6, size);
    ctxB.fillStyle = '#e4e4e4';
    ctxB.fillRect(x + 2, 0, 6, size);

    // Serrated anti-slip top notches & crystalline hot-dip zinc spangle patches along every bearing bar
    for (let y = 0; y < size; y += 12) {
      ctxM.fillStyle = 'rgba(24, 32, 40, 0.34)';
      ctxM.fillRect(x + 2, y, 6, 3);
      ctxB.fillStyle = '#7a7a7a';
      ctxB.fillRect(x + 2, y, 6, 3);
      if (rng() > 0.45) {
        const sp = Math.round(150 + rng() * 55);
        ctxM.fillStyle = `rgba(${sp},${sp + 10},${sp + 18},0.22)`;
        ctxM.fillRect(x + 2, y + 4, 5, 6);
        const rSp = Math.round(38 + rng() * 44);
        ctxR.fillStyle = `rgb(${rSp},${rSp},${rSp})`;
        ctxR.fillRect(x + 2, y + 4, 5, 6);
      }
    }
  }

  // Welded heavy perimeter edge banding bars along top/bottom panel seams
  for (const by of [0, size - 8]) {
    ctxM.fillStyle = '#6c7c8c';
    ctxM.fillRect(0, by, size, 8);
    ctxM.fillStyle = '#9aaaba';
    ctxM.fillRect(0, by + 1, size, 2);
    ctxR.fillStyle = '#545454';
    ctxR.fillRect(0, by, size, 8);
    ctxB.fillStyle = '#f0f0f0';
    ctxB.fillRect(0, by, size, 8);
  }

  const map = new THREE.CanvasTexture(cMap);
  map.colorSpace = THREE.SRGBColorSpace;
  const roughnessMap = new THREE.CanvasTexture(cRough);
  const bumpMap = new THREE.CanvasTexture(cBump);
  for (const t of [map, roughnessMap, bumpMap]) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8;
  }
  cachedGalvGratingSet = { map, roughnessMap, bumpMap };
  return cachedGalvGratingSet;
}

// Shared compact RGBA PBR pixel writer for R08 DataTexture generators
function writePbrPx(alb, rgh, bmp, i, r, g, b, rv, bv) {
  const cl = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v | 0);
  alb[i] = cl(r, 10, 242);
  alb[i + 1] = cl(g, 10, 244);
  alb[i + 2] = cl(b, 12, 248);
  alb[i + 3] = 255;
  rgh[i] = rgh[i + 1] = rgh[i + 2] = cl(rv * 255, 20, 245);
  rgh[i + 3] = 255;
  bmp[i] = bmp[i + 1] = bmp[i + 2] = cl(bv, 8, 252);
  bmp[i + 3] = 255;
}

// R08 Pillar 2: ASTM stucco-embossed aluminum pipe insulation cladding PBR (256x256)
// Hammered aluminum embossing, longitudinal weather-lap seam, ~0.9m stainless wing-seal banding straps & CUI stains!
let cachedPipeCladdingSet = null;
export function createPipeCladdingTextures(seedOffset = 1811) {
  if (cachedPipeCladdingSet && seedOffset === 1811) return cachedPipeCladdingSet;
  const s = 256;
  const alb = new Uint8Array(s * s * 4);
  const rgh = new Uint8Array(s * s * 4);
  const bmp = new Uint8Array(s * s * 4);
  const nHi = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 7, 48);
  const nLo = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 23, 20);
  const nCui = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 61, 14);

  for (let y = 0; y < s; y += 1) {
    const v = y / s;
    const bd = _min(Math.abs(y - 64), Math.abs(y - 192));
    const isBand = bd <= 4;
    const nearBand = !isBand && bd <= 9;
    for (let x = 0; x < s; x += 1) {
      const u = x / s;
      const dmp = nHi(u * 4.5, v * 4.5) * 0.65 + nLo(u * 2.2, v * 2.2) * 0.35;
      const cui = _max(0, (nCui(u * 2.4, v * 1.8) - 0.44) * 2.1) *
        _max(_max(0, 1 - Math.abs(x - 129) / 26) * 0.9, _max(0, 1 - bd / 22) * 0.72);
      const lum = 166 + (dmp - 0.5) * 34;
      let r = lum * 0.94;
      let g = lum * 0.98;
      let b = lum * 1.03;
      let rv = 0.34 + (dmp - 0.5) * 0.16;
      let bv = 128 + (dmp - 0.5) * 76;

      if (cui > 0.02) {
        r = r * (1 - cui * 0.34) + 54 * cui;
        g = g * (1 - cui * 0.48) + 24 * cui;
        b = b * (1 - cui * 0.58) + 9 * cui;
        rv = _min(0.86, rv + cui * 0.42);
      }
      if (x >= 127 && x <= 129) {
        r *= 0.36; g *= 0.38; b *= 0.42; rv = 0.72; bv = 34;
      } else if (x >= 130 && x <= 132) {
        r += 22; g += 24; b += 26; bv = 198;
      }
      if (nearBand) { r *= 0.82; g *= 0.83; b *= 0.85; bv -= 24; }
      if (isBand) {
        const ws = Math.abs(x - 134) <= 9;
        const sc = ws ? 206 : 190;
        r = sc * 0.96; g = sc * 0.99; b = sc * 1.04;
        rv = ws ? 0.22 : 0.25;
        bv = ws ? 248 : 226;
      } else if (Math.hypot(x - 137, ((y + 16) % 64) - 32) < 2.6) {
        r = 188; g = 194; b = 200; rv = 0.26; bv = 236;
      }
      writePbrPx(alb, rgh, bmp, (y * s + x) * 4, r, g, b, rv, bv);
    }
  }
  const out = {
    width: s,
    height: s,
    map: configureDataRepeatTexture(alb, s, s, true, 1, 1),
    roughnessMap: configureDataRepeatTexture(rgh, s, s, false, 1, 1),
    bumpMap: configureDataRepeatTexture(bmp, s, s, false, 1, 1),
  };
  if (seedOffset === 1811) cachedPipeCladdingSet = out;
  return out;
}

// R08 Pillar 3: M-01A suppressor axial thermal patina & carbon fouling PBR (128x256)
// y=0 (rear QD mount) -> amber-bronze & heat-blued core -> carbon soot -> worn bare-steel muzzle crown (y=255)
let cachedSuppressorThermalSet = null;
export function createSuppressorThermalTextures(seedOffset = 1847) {
  if (cachedSuppressorThermalSet && seedOffset === 1847) return cachedSuppressorThermalSet;
  const w = 128;
  const h = 256;
  const alb = new Uint8Array(w * h * 4);
  const rgh = new Uint8Array(w * h * 4);
  const bmp = new Uint8Array(w * h * 4);
  const nH = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 11, 16);
  const nS = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 41, 32);
  const sm = (a, b, x) => { const t = _max(0, _min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  for (let y = 0; y < h; y += 1) {
    const ax = y / (h - 1);
    const crown = sm(0.935, 0.975, ax);
    for (let x = 0; x < w; x += 1) {
      const u = x / w;
      const hN = nH(u * 2.5, ax * 2.5);
      const sN = nS(u * 5, ax * 5);
      const axJ = ax + (hN - 0.5) * 0.05;
      let r = 44 + (sN - 0.5) * 10;
      let g = 48 + (sN - 0.5) * 10;
      let b = 55 + (sN - 0.5) * 10;
      let rv = 0.58 + (sN - 0.5) * 0.08;
      let bv = 128 + (sN - 0.5) * 20;

      if (ax > 0.02 && ax < 0.15) {
        const fl = Math.sin(u * _PI * 36) > 0.15 ? 1 : -1;
        bv = fl > 0 ? 186 : 72;
        r += fl * 9; g += fl * 9; b += fl * 10;
      }
      const br = sm(0.16, 0.30, axJ) * (1 - sm(0.58, 0.78, axJ)) * (0.72 + hN * 0.28);
      if (br > 0.01) {
        r += (148 - r) * br; g += (98 - g) * br; b += (56 - b) * br;
        rv += (0.34 - rv) * br * 0.45;
      }
      const bl = sm(0.34, 0.44, axJ) * (1 - sm(0.47, 0.58, axJ)) * (0.48 + hN * 0.25);
      if (bl > 0.01) {
        r += (74 - r) * bl; g += (76 - g) * bl; b += (114 - b) * bl; rv -= bl * 0.08;
      }
      for (let wi = 0; wi < 5; wi += 1) {
        const wd = Math.abs(ax - (0.22 + wi * 0.125));
        if (wd < 0.011) { const wt = 1 - wd / 0.011; bv += wt * 54; r += wt * 18; g += wt * 14; b += wt * 10; rv -= wt * 0.1; }
      }
      const st = sm(0.66, 0.84, axJ) * (1 - sm(0.93, 0.965, ax)) * (0.72 + sN * 0.28);
      if (st > 0.01) {
        r += (22 - r) * st; g += (23 - g) * st; b += (26 - b) * st;
        rv += (0.86 - rv) * st; bv += (sN - 0.5) * 32 * st;
      }
      // R10 Pillar 3: Precision circumferential TIG "stack-of-dimes" weld beads + narrow straw/violet HAZ bands
      // at rear QD mount housing seam (ax=0.165) & front baffle end-cap seam (ax=0.910)!
      for (const seamAx of [0.165, 0.910]) {
        const sd = Math.abs(ax - seamAx);
        if (sd < 0.028) {
          const haz = Math.exp(-Math.pow((sd - 0.015) / 0.0085, 2));
          if (haz > 0.04) {
            const violet = sm(0.012, 0.022, sd);
            r += (132 - violet * 48 - r) * haz * 0.46;
            g += (96 - violet * 24 - g) * haz * 0.44;
            b += (54 + violet * 58 - b) * haz * 0.46;
            rv -= haz * 0.14;
          }
          if (sd < 0.011) {
            const wt = 1 - sd / 0.011;
            const dime = 0.55 + 0.45 * Math.sin(u * _PI * 44 + (ax - seamAx) * 180);
            bv += wt * (44 + dime * 48);
            r += wt * (26 + dime * 22);
            g += wt * (22 + dime * 18);
            b += wt * (18 + dime * 16);
            rv -= wt * 0.22;
          }
        }
      }
      if (crown > 0.01) {
        r += (186 - r) * crown; g += (194 - g) * crown; b += (206 - b) * crown;
        rv += (0.24 - rv) * crown; bv += (168 - bv) * crown;
      }
      writePbrPx(alb, rgh, bmp, (y * w + x) * 4, r, g, b, _max(0.15, _min(0.94, rv)), bv);
    }
  }
  const out = {
    width: w,
    height: h,
    map: configureDataRepeatTexture(alb, w, h, true, 1, 1),
    roughnessMap: configureDataRepeatTexture(rgh, w, h, false, 1, 1),
    bumpMap: configureDataRepeatTexture(bmp, w, h, false, 1, 1),
  };
  if (seedOffset === 1847) cachedSuppressorThermalSet = out;
  return out;
}

// R08 Pillar 1: 1986 Control Room Illuminated Mosaic-Tile Mimic Bus Schematic Board (768x300)
export function createMimicBusBoardDisplay() {
  const w = 768;
  const h = 300;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  let lastKey = '';

  function draw(st) {
    const aOn = st ? Boolean(st.busAEnergized) : true;
    const bOn = st ? Boolean(st.busBEnergized) : true;
    const open = st ? st.doorInterlock === 'OPEN' : false;
    const lang = getLang();
    const key = `${aOn}_${bOn}_${open}_${lang}`;
    if (key === lastKey) return;
    lastKey = key;

    // 24x24mm dark matte-charcoal mosaic tile grid
    _fr(ctx, '#181e24', 0, 0, w, h);
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h); }
    for (let y = 0; y <= h; y += 16) { ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5); }
    ctx.stroke();

    const box = (x, y, bw, bh, fill, stroke, lw = 2) => {
      _fr(ctx, fill, x, y, bw, bh);
      ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, bw, bh);
    };
    const ln = (x1, y1, x2, y2, col, lw = 4, dash = false) => {
      ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw;
      if (dash) ctx.setLineDash([8, 6]);
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.restore();
    };

    // Header bar
    box(10, 8, w - 20, 30, '#0e141a', '#4e5d6c', 1.5);
    ctx.textBaseline = 'middle';
    ctx.font = `700 15px ${_MF}`;
    ctx.textAlign = 'left'; ctx.fillStyle = '#d8e4f0';
    ctx.fillText(lang === 'en' ? 'HELIOS-07 // 110kV MIMIC BUS · MAIN GRID' : 'HELIOS-07 // 110kV MIMIC BUS · 主接线模拟屏', 22, 23);
    ctx.textAlign = 'right'; ctx.fillStyle = open ? '#4be296' : '#eab547';
    ctx.fillText(open ? 'INTERLOCK: OPEN' : 'INTERLOCK: LOCKED', w - 22, 23);

    // Reservoir block
    box(24, 96, 86, 116, '#13283c', '#4c88b8', 2.5);
    ctx.textAlign = 'center'; ctx.fillStyle = '#9ad4ff'; ctx.font = `700 11px ${_MF}`;
    ctx.fillText('RESERVOIR', 67, 138); ctx.fillText('EL.1472M', 67, 158);

    // Bus A & Bus B rows (Turbine G1/G2 -> Transformer -> ISO Breaker -> Bus -> Interlock)
    const rows = [
      [118, 'G1', aOn, aOn ? '#f2b705' : '#962822', aOn ? '#ffd452' : '#ff6b63', `110kV BUS-A [${aOn ? 'LIVE' : 'TRIP'}]`],
      [198, 'G2', bOn, bOn ? '#38d2f2' : '#962822', bOn ? '#6ee6ff' : '#ff6b63', `480V BUS-B  [${bOn ? 'LIVE' : 'TRIP'}]`],
    ];
    for (const [ry, gLbl, on, col, txtCol, busLbl] of rows) {
      ln(110, ry, 166, ry, '#4c88b8', 3.5);
      // ISO Generator symbol
      ctx.fillStyle = '#0f161d'; ctx.beginPath(); ctx.arc(186, ry, 20, 0, _PI * 2); ctx.fill();
      ctx.strokeStyle = on ? col : '#6e3230'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = on ? '#eef6ff' : '#8a5250'; ctx.textAlign = 'center'; ctx.font = `700 12px ${_MF}`;
      ctx.fillText(gLbl, 186, ry - 4); ctx.fillText('~', 186, ry + 10);
      // Transformer double-circle & breaker semaphore
      ln(206, ry, 250, ry, col, 3.5, !on);
      ctx.strokeStyle = col; ctx.lineWidth = 2.4;
      for (const ox of [-7, 7]) { ctx.beginPath(); ctx.arc(268 + ox, ry, 11, 0, _PI * 2); ctx.stroke(); }
      ln(286, ry, 336, ry, col, 3.5, !on);
      box(336, ry - 11, 22, 22, '#0e1318', col, 2);
      if (on) { _fr(ctx, col, 342, ry - 5, 10, 10); }
      else { ln(340, ry - 7, 354, ry + 7, '#d9382e', 2); ln(354, ry - 7, 340, ry + 7, '#d9382e', 2); }
      ln(358, ry, 550, ry, col, 5, !on);
      ln(550, ry, 594, 158, col, 3, !on);
      ctx.textAlign = 'left'; ctx.fillStyle = txtCol; ctx.font = `700 13px ${_MF}`;
      ctx.fillText(busLbl, 376, ry - 20);
    }

    // Edgewise analog bar-meter windows
    const meters = [
      [226, aOn ? 'BUS-A 110kV' : 'BUS-A   0kV', aOn ? 0.82 : 0, aOn ? '#f2b705' : '#962822'],
      [346, bOn ? 'BUS-B 480V' : 'BUS-B   0V', bOn ? 0.78 : 0, bOn ? '#38d2f2' : '#962822'],
      [466, aOn || bOn ? 'GRID 50.0Hz' : 'GRID  0.0Hz', aOn || bOn ? 0.65 : 0, '#5be09e'],
    ];
    for (const [mx, ml, mf, mc] of meters) {
      box(mx, 244, 108, 34, '#0a0f14', '#536270', 1.5);
      _fr(ctx, mc, mx + 4, 266, Math.round(100 * mf), 7);
      ctx.textAlign = 'left'; ctx.fillStyle = '#c4d4e2'; ctx.font = `700 10px ${_MF}`;
      ctx.fillText(ml, mx + 5, 253);
    }

    // Blast Door Interlock status tile
    box(594, 112, 150, 96, open ? '#0e2b1d' : '#2a1214', open ? '#4be296' : '#e0483e', 3);
    ctx.textAlign = 'center'; ctx.fillStyle = '#c8d6e4'; ctx.font = `700 12px ${_MF}`;
    ctx.fillText('BLAST DOOR', 669, 134); ctx.fillText('INTERLOCK', 669, 150);
    ctx.fillStyle = open ? '#5ef2a8' : '#ff6a64'; ctx.font = `900 22px ${_MF}`;
    ctx.fillText(open ? 'OPEN' : 'LOCKED', 669, 184);
    texture.needsUpdate = true;
  }

  draw({ busAEnergized: true, busBEnergized: true, doorInterlock: 'LOCKED' });
  return { texture, update: draw };
}

// R08 Pillar 1: 1986 Industrial 24-Hour Analog Wall Station Clock Dial (256x256)
let cachedClockDialTex = null;
export function createStationClockDialTexture() {
  if (cachedClockDialTex) return cachedClockDialTex;
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const cx = 128;
  const g = ctx.createRadialGradient(cx, 116, 14, cx, cx, 124);
  g.addColorStop(0, '#e3dcc8'); g.addColorStop(0.82, '#cfc5ac'); g.addColorStop(1, '#9d927a');
  _fr(ctx, g, 0, 0, s, s);
  ctx.strokeStyle = '#1b2026'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cx, 116, 0, _PI * 2); ctx.stroke();
  for (let i = 0; i < 60; i += 1) {
    const a = (i / 60) * _PI * 2 - _PI / 2;
    const m = i % 5 === 0;
    ctx.lineWidth = m ? 3.5 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (m ? 96 : 104), cx + Math.sin(a) * (m ? 96 : 104));
    ctx.lineTo(cx + Math.cos(a) * 112, cx + Math.sin(a) * 112);
    ctx.stroke();
  }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let h = 1; h <= 12; h += 1) {
    const a = (h / 12) * _PI * 2 - _PI / 2;
    ctx.fillStyle = '#181e24'; ctx.font = `800 18px ${_MF}`;
    ctx.fillText(String(h), cx + Math.cos(a) * 80, cx + Math.sin(a) * 80);
    ctx.fillStyle = '#7c2b26'; ctx.font = `700 10px ${_MF}`;
    ctx.fillText(String(h === 12 ? 24 : h + 12), cx + Math.cos(a) * 58, cx + Math.sin(a) * 58);
  }
  ctx.fillStyle = '#26323e'; ctx.font = `700 11px ${_MF}`;
  ctx.fillText('HELIOS-07', cx, 100);
  ctx.font = `600 9px ${_MF}`;
  ctx.fillText('24H · 1986', cx, 160);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedClockDialTex = tex;
  return tex;
}

// R10 Pillar 1: Black CO2 high-pressure cylinder ID band ("CO2 // CARBON DIOXIDE") (256x96)
let cachedCo2LabelTex = null;
export function createCo2ExtinguisherLabelTexture() {
  if (cachedCo2LabelTex) return cachedCo2LabelTex;
  const w = 256;
  const h = 96;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  _fr(ctx, '#14171c', 0, 0, w, h);
  _fr(ctx, '#d4dde6', 0, 6, w, 4);
  ctx.fillRect(0, h - 10, w, 4);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#eef4f8';
  ctx.font = `900 32px ${_MF}`;
  ctx.fillText('CO2', w * 0.5, 36);
  ctx.fillStyle = '#cfd8e2';
  ctx.font = `700 13px ${_MF}`;
  ctx.fillText('CARBON DIOXIDE · 5KG', w * 0.5, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedCo2LabelTex = tex;
  return tex;
}

// R10 Pillar 2: ANSI Z358.1 Green-and-White Emergency Safety Shower & Eyewash Placard (256x192)
let cachedShowerPlacardTex = null;
export function createEmergencyShowerPlacardTexture() {
  if (cachedShowerPlacardTex) return cachedShowerPlacardTex;
  const w = 256;
  const h = 192;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  _fr(ctx, '#146b3a', 0, 0, w, h);
  ctx.strokeStyle = '#dce4e8';
  ctx.lineWidth = 7;
  ctx.strokeRect(8, 8, w - 16, h - 16);
  // Crisp white safety cross & drench spray icon on top left
  _fr(ctx, '#dce4e8', 28, 34, 34, 12);
  ctx.fillRect(39, 23, 12, 34);
  // Overhead shower spray fan strokes
  ctx.strokeStyle = '#dce4e8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(192, 24); ctx.lineTo(178, 38); ctx.lineTo(206, 38); ctx.closePath();
  ctx.stroke();
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(192 + i * 5, 42);
    ctx.lineTo(192 + i * 8, 58);
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e4ecf0';
  ctx.font = `900 18px ${_MF}`;
  ctx.fillText('EMERGENCY SHOWER', w * 0.5, 86);
  _fr(ctx, '#dce4e8', 24, 98, w - 48, 2);
  ctx.font = '800 22px sans-serif';
  ctx.fillText('紧急冲淋洗眼器', w * 0.5, 130);
  ctx.fillStyle = '#b8e6c8';
  ctx.font = `700 12px ${_MF}`;
  ctx.fillText('ANSI Z358.1 · PULL / PUSH', w * 0.5, 164);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cachedShowerPlacardTex = tex;
  return tex;
}

// R11 Pillar 3: Oakley SI / Mechanix M-Pact Tactical Combat Glove 4-Zone PBR Atlas (256x256):
// - (u:0..0.5, v:0..0.5): Ballistic ripstop shell + precision double-stitched seams
// - (u:0.5..1, v:0..0.5): Woven 2x2 matte carbon-fiber hard knuckle guard twill
// - (u:0..0.5, v:0.5..1): Tacky embossed micro-diamond palm & finger grip pads
// - (u:0.5..1, v:0.5..1): Reinforced pebble-grain thumb-crotch leather & molded TPR Velcro wrist cinch ribs
export function createTacticalGloveTextures(seedOffset = 1913) {
  const width = 256;
  const height = 256;
  const total = width * height;
  const albedo = new Uint8Array(total * 4);
  const rough = new Uint8Array(total * 4);
  const bump = new Uint8Array(total * 4);
  const grainNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset, 32);
  const microNoise = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 37, 64);

  for (let y = 0; y < height; y += 1) {
    const qy = y < 128 ? 0 : 1;
    const ly = y & 127;
    for (let x = 0; x < width; x += 1) {
      const qx = x < 128 ? 0 : 1;
      const lx = x & 127;
      const g = grainNoise(x / 6, y / 6);
      const m = microNoise(x / 2.5, y / 2.5);
      let r = 34;
      let gr = 38;
      let b = 44;
      let rg = 212;
      let bp = 128;

      if (qx === 0 && qy === 0) {
        // Ballistic nylon micro-weave + precision double-stitched articulated seam bands
        const weave = ((lx & 1) ^ (ly & 1)) ? 1 : -1;
        const seamBand =
          Math.abs(ly - 22) <= 1 || Math.abs(ly - 28) <= 1 ||
          Math.abs(ly - 100) <= 1 || Math.abs(ly - 106) <= 1;
        const stitchDash = seamBand && (lx % 6) < 4;
        const base = 34 + weave * 3 + (g - 0.5) * 10 + (m - 0.5) * 6;
        if (stitchDash) {
          r = 68; gr = 73; b = 80; rg = 195; bp = 216;
        } else if (seamBand) {
          r = 22; gr = 25; b = 29; rg = 232; bp = 72;
        } else {
          r = base; gr = base + 3; b = base + 7;
          rg = 204 + weave * 10 + (g - 0.5) * 16;
          bp = 124 + weave * 18 + (m - 0.5) * 24;
        }
      } else if (qx === 1 && qy === 0) {
        // Authentic 2x2 diagonal matte carbon-fiber twill hard knuckle guard armor
        const cellX = lx >> 2;
        const cellY = ly >> 2;
        const subX = lx & 3;
        const subY = ly & 3;
        const phase = (cellX + cellY) & 3;
        const isWarp = phase < 2;
        const fiberPos = isWarp ? subY : subX;
        const crest = Math.sin(((fiberPos + 0.5) / 4) * _PI);
        const shade = isWarp ? 30 + crest * 40 : 20 + crest * 22;
        const edgeGap = (isWarp && subX === 0) || (!isWarp && subY === 0) ? -8 : 0;
        r = shade + edgeGap + (m - 0.5) * 5;
        gr = r + 3;
        b = r + 7;
        rg = isWarp ? 112 + (1 - crest) * 54 : 158 + (1 - crest) * 44;
        bp = 102 + crest * 116 + edgeGap * 4;
      } else if (qx === 0 && qy === 1) {
        // Tacky embossed micro-diamond / hex elastomer palm & finger grip pads
        const rowShift = ((ly >> 3) & 1) * 4;
        const gx = ((lx + rowShift) & 7) - 3.5;
        const gy = (ly & 7) - 3.5;
        const manhattan = Math.abs(gx) + Math.abs(gy);
        const stud = _max(0, 1 - manhattan / 3.4);
        const v = 22 + stud * 24 + (m - 0.5) * 5;
        r = v; gr = v + 2; b = v + 4;
        rg = 198 - stud * 46;
        bp = 72 + stud * 162;
      } else {
        // Reinforced pebble-grain suede thumb-crotch leather & molded TPR Velcro wrist cinch traction ribs
        const ribMask = ly >= 82 && ly <= 116;
        const ribWave = ribMask ? Math.sin((lx / 8) * _PI * 2) * 0.5 + 0.5 : 0;
        if (ribMask) {
          const v = 28 + ribWave * 28;
          r = v; gr = v + 2; b = v + 5;
          rg = 178 - ribWave * 36;
          bp = 82 + ribWave * 158;
        } else {
          const pebble = g * 0.65 + m * 0.35;
          r = 44 + pebble * 20;
          gr = 41 + pebble * 18;
          b = 38 + pebble * 15;
          rg = 210 + (pebble - 0.5) * 26;
          bp = 102 + pebble * 84;
        }
      }

      const idx = (y * width + x) * 4;
      albedo[idx] = _max(0, _min(255, Math.round(r)));
      albedo[idx + 1] = _max(0, _min(255, Math.round(gr)));
      albedo[idx + 2] = _max(0, _min(255, Math.round(b)));
      albedo[idx + 3] = 255;
      const rv = _max(0, _min(255, Math.round(rg)));
      rough[idx] = rv; rough[idx + 1] = rv; rough[idx + 2] = rv; rough[idx + 3] = 255;
      const bv = _max(0, _min(255, Math.round(bp)));
      bump[idx] = bv; bump[idx + 1] = bv; bump[idx + 2] = bv; bump[idx + 3] = 255;
    }
  }

  const mkTex = (arr, isSRGB) => _mkDataTex(arr, width, height, isSRGB, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, true);

  return {
    map: mkTex(albedo, true),
    roughnessMap: mkTex(rough, false),
    bumpMap: mkTex(bump, false),
    width,
    height,
  };
}

// R20 Priority #0: Compact shared CanvasTexture / headless DataTexture builders for R12-R20 procedural surfaces!
function _mkDataTex(arr, w, h, srgb = false, wrapS = THREE.ClampToEdgeWrapping, wrapT = THREE.ClampToEdgeWrapping, mip = false) {
  const t = new THREE.DataTexture(arr, w, h, THREE.RGBAFormat);
  t.wrapS = wrapS; t.wrapT = wrapT;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  if (mip) { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; }
  t.needsUpdate = true;
  return t;
}
function _mkCanvasOrData(w, h, drawFn, fallbackFn, aniso = 0, wrap = THREE.ClampToEdgeWrapping) {
  let map;
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = makeCanvas(w, h); drawFn(c.getContext('2d'), w, h); map = new THREE.CanvasTexture(c);
    if (aniso) map.anisotropy = aniso;
  } else {
    const d = new Uint8Array(w * h * 4);
    if (typeof fallbackFn === 'number') d.fill(fallbackFn); else fallbackFn(d, w, h);
    map = new THREE.DataTexture(d, w, h, THREE.RGBAFormat); map.needsUpdate = true;
  }
  map.wrapS = map.wrapT = wrap;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

// R12 PILLAR 2: WEATHERED 55-GALLON HYDRAULIC OIL DRUM DUAL-SKIN PBR STENCIL ATLAS (512x256)
export const OIL_DRUM_STENCIL_TEXT = 'HELIOS-07 // HYDRAULIC OIL ISO-46';

export function createOilDrumTexture(seedOffset = 1951) {
  const width = 512, height = 256, pbrW = 256, pbrH = 256;
  const rng = _rng(GAME_CONFIG.seed + seedOffset);
  const grimeN = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 19, 24);
  const rustN = createValueNoise2D(GAME_CONFIG.seed + seedOffset + 53, 48);
  const rough = new Uint8Array(pbrW * pbrH * 4), bump = new Uint8Array(pbrW * pbrH * 4);
  for (let y = 0; y < pbrH; y += 1) {
    const h1 = Math.abs(y - 84), h2 = Math.abs(y - 172), onH = h1 < 11 || h2 < 11;
    const hp = h1 < 11 ? Math.cos((h1 / 11) * 1.5708) : h2 < 11 ? Math.cos((h2 / 11) * 1.5708) : 0;
    const topOil = y < 44 ? 1 - y / 44 : 0;
    for (let x = 0; x < pbrW; x += 1) {
      const gn = grimeN(x / 10, y / 10), rn = rustN(x / 5, y / 5);
      const oil = topOil > 0 && Math.sin(x * 0.22 + gn * 4.5) > 0.35 ? topOil : 0;
      const rc = onH && rn > 0.54 ? (rn - 0.54) / 0.46 : 0;
      const rv = _max(24, _min(252, Math.round(oil > 0.15 ? 48 + (1 - oil) * 45 : rc > 0.1 ? 216 + rc * 34 : 152 + (gn - 0.5) * 40)));
      const bv = _max(12, _min(250, Math.round(122 + hp * 92 + (rn - 0.5) * 28 - rc * 24)));
      const i = (y * pbrW + x) * 4;
      rough[i] = rough[i + 1] = rough[i + 2] = rv; rough[i + 3] = 255;
      bump[i] = bump[i + 1] = bump[i + 2] = bv; bump[i + 3] = 255;
    }
  }
  const map = _mkCanvasOrData(width, height, (ctx, w, h) => {
    for (const sk of [
      { x0: 0, top: '#2b4a66', mid: '#345878', bot: '#243c52', band: '#233b52' },
      { x0: 256, top: '#394d38', mid: '#455c44', bot: '#2c3d2c', band: '#2e3e2d' },
    ]) {
      const g = ctx.createLinearGradient(sk.x0, 0, sk.x0, h);
      g.addColorStop(0, sk.top); g.addColorStop(0.52, sk.mid); g.addColorStop(1, sk.bot);
      _fr(ctx, g, sk.x0, 0, 256, h);
      ctx.fillStyle = sk.band; ctx.globalAlpha = 0.42; ctx.fillRect(sk.x0, 92, 256, 72); ctx.globalAlpha = 1;
      for (let i = 0; i < 42; i += 1) { _fr(ctx, i % 3 === 0 ? 'rgba(10,14,18,0.24)' : 'rgba(20,24,28,0.12)', sk.x0 + rng() * 250, 0, 2 + rng() * 4, 24 + rng() * 96); }
      for (const hy of [84, 172]) {
        _fr(ctx, 'rgba(18,22,26,0.34)', sk.x0, hy - 10, 256, 20);
        for (let r = 0; r < 28; r += 1) { _fr(ctx, r % 4 === 0 ? 'rgba(165,174,182,0.45)' : 'rgba(128,62,28,0.72)', sk.x0 + rng() * 246, hy - 9 + rng() * 16, 4 + rng() * 14, 2 + rng() * 5); }
      }
      _fr(ctx, 'rgba(12,15,18,0.62)', sk.x0, 0, 256, 14);
      for (let d = 0; d < 9; d += 1) { _fr(ctx, 'rgba(14,17,20,0.52)', sk.x0 + 18 + rng() * 220, 10, 3 + rng() * 6, 16 + rng() * 52); }
      const cx = sk.x0 + 128;
      ctx.strokeStyle = 'rgba(232,238,242,0.72)'; ctx.lineWidth = 2; ctx.strokeRect(sk.x0 + 16, 98, 224, 58);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#e8eff4'; ctx.font = `800 18px ${_MF}`; ctx.fillText('HELIOS-07', cx, 114);
      ctx.fillStyle = '#e5be54'; ctx.font = `800 13px ${_MF}`; ctx.fillText('HYDRAULIC OIL ISO-46', cx, 134);
      ctx.fillStyle = 'rgba(220,230,238,0.76)'; ctx.font = `700 10px ${_MF}`; ctx.fillText('55 GAL / 208L · HEAVY DUTY', cx, 148);
    }
  }, (alb, w, h) => {
    for (let y = 0; y < h; y += 1) {
      const onH = Math.abs(y - 84) < 10 || Math.abs(y - 172) < 10, inSt = y >= 104 && y <= 148;
      for (let x = 0; x < w; x += 1) {
        const ol = x >= 256, lx = x & 255, rn = rustN(lx / 5, y / 5), i = (y * w + x) * 4;
        let r = ol ? 64 : 48, g = ol ? 84 : 80, b = ol ? 62 : 112;
        if (y < 14) { r = 16; g = 18; b = 22; } else if (onH && rn > 0.56) { r = 128; g = 64; b = 30; }
        else if (inSt && lx >= 24 && lx <= 232 && (y % 14) < 6 && (lx % 12) < 8) { r = 228; g = 216; b = 172; }
        alb[i] = r; alb[i + 1] = g; alb[i + 2] = b; alb[i + 3] = 255;
      }
    }
  }, 4);
  return {
    map,
    roughnessMap: _mkDataTex(rough, pbrW, pbrH, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, true),
    bumpMap: _mkDataTex(bump, pbrW, pbrH, false, THREE.RepeatWrapping, THREE.ClampToEdgeWrapping, true),
    width, height, stencilText: OIL_DRUM_STENCIL_TEXT,
  };
}

// R13 PILLAR 2: INDUSTRIAL WEATHERED PINE/TIMBER HV ARMORED CABLE REEL FLANGE PBR TEXTURE
export const CABLE_REEL_STENCIL_TEXT = 'HELIOS-07 // 110kV XLPE ARMORED';

export function createCableReelTexture(seedOffset = 1973) {
  const size = 256, pbrS = 128, rng = _rng(seedOffset), grainN = createValueNoise2D(seedOffset + 19, 32);
  const rough = new Uint8Array(pbrS * pbrS * 4), bump = new Uint8Array(pbrS * pbrS * 4);
  for (let y = 0; y < pbrS; y += 1) {
    const seam = (y % 16) < 2;
    for (let x = 0; x < pbrS; x += 1) {
      const gn = grainN(x / 18, y / 4), rad = Math.hypot((x - 64) / 64, (y - 64) / 64), wet = rad > 0.84 ? (rad - 0.84) / 0.16 : 0;
      const rv = _max(48, _min(250, Math.round((seam ? 236 : 196 + (gn - 0.5) * 44) - wet * 46)));
      const bv = _max(12, _min(248, Math.round(seam ? 34 : 138 + (gn - 0.5) * 58)));
      const i = (y * pbrS + x) * 4;
      rough[i] = rough[i + 1] = rough[i + 2] = rv; rough[i + 3] = 255;
      bump[i] = bump[i + 1] = bump[i + 2] = bv; bump[i + 3] = 255;
    }
  }
  const map = _mkCanvasOrData(size, size, (ctx) => {
    for (let p = 0; p < 8; p += 1) {
      const sh = 0.88 + rng() * 0.22;
      _fr(ctx, `rgb(${Math.round(132 * sh)},${Math.round(104 * sh)},${Math.round(70 * sh)})`, 0, p * 32, size, 32);
      for (let s = 0; s < 7; s += 1) { _fr(ctx, s % 2 ? 'rgba(195,168,128,0.12)' : 'rgba(42,28,16,0.16)', 0, p * 32 + 3 + rng() * 26, size, 1.5 + rng() * 2.5); }
      _fr(ctx, 'rgba(24,18,12,0.58)', 0, p * 32, size, 2.5);
    }
    const rg = ctx.createRadialGradient(128, 128, 36, 128, 128, 130);
    rg.addColorStop(0, 'rgba(18,14,10,0.28)'); rg.addColorStop(0.55, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(18,22,20,0.48)');
    _fr(ctx, rg, 0, 0, size, size);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(20,24,28,0.86)';
    ctx.font = `800 18px ${_MF}`; ctx.fillText('HELIOS-07', 128, 60);
    ctx.font = `800 12px ${_MF}`; ctx.fillText('110kV XLPE ARMORED', 128, 198);
    ctx.strokeStyle = 'rgba(20,24,28,0.52)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(128, 128, 108, 0, 6.283); ctx.stroke();
  }, (alb) => {
    for (let y = 0; y < size; y += 1) {
      const seam = (y % 32) < 3, pb = ((y >> 5) & 1) ? 10 : -8, inSt = (y >= 50 && y <= 70) || (y >= 188 && y <= 208);
      for (let x = 0; x < size; x += 1) {
        const gn = grainN(x / 20, y / 5), i = (y * size + x) * 4;
        let r = 128 + pb + (gn - 0.5) * 28, g = 100 + pb * 0.8 + (gn - 0.5) * 22, b = 68 + pb * 0.5 + (gn - 0.5) * 16;
        if (seam) { r *= 0.35; g *= 0.35; b *= 0.35; } else if (inSt && x >= 44 && x <= 212 && (x % 10) < 6) { r = 24; g = 28; b = 32; }
        alb[i] = _max(0, _min(255, Math.round(r))); alb[i + 1] = _max(0, _min(255, Math.round(g))); alb[i + 2] = _max(0, _min(255, Math.round(b))); alb[i + 3] = 255;
      }
    }
  }, 4);
  return {
    map,
    roughnessMap: _mkDataTex(rough, pbrS, pbrS, false, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, true),
    bumpMap: _mkDataTex(bump, pbrS, pbrS, false, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, true),
    width: size, height: size, stencilText: CABLE_REEL_STENCIL_TEXT,
  };
}

// R14 PILLAR 2B: Hot-dip galvanized diamond chain-link security fence texture (256x256, alphaTest 0.45)
export function createChainLinkTexture(seed = 1979) {
  const s = 256, p = 64, rng = _rng(seed);
  const map = _mkCanvasOrData(s, s, (ctx) => {
    ctx.clearRect(0, 0, s, s); ctx.lineCap = 'square';
    for (const [col, w, ox, oy] of [['rgba(72,82,92,1)', 6, 0.6, 0.9], ['rgba(148,160,170,1)', 4.2, 0, 0], ['rgba(202,214,224,0.92)', 1.6, -0.7, -0.7]]) {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      for (let k = -s; k <= s * 2; k += p) { ctx.beginPath(); ctx.moveTo(k + ox, oy); ctx.lineTo(k + s + ox, s + oy); ctx.moveTo(k + ox, oy); ctx.lineTo(k - s + ox, s + oy); ctx.stroke(); }
    }
    for (let y = 0; y < s; y += 32) for (let x = ((y >> 5) & 1) * 32; x < s; x += p) {
      const z = 128 + Math.round((rng() - 0.5) * 44);
      _fr(ctx, `rgba(${z},${z + 8},${z + 16},0.96)`, x - 3, y - 3, 6, 6);
      _fr(ctx, 'rgba(215,226,236,0.75)', x - 1.5, y - 2, 2.5, 2.5);
    }
  }, (rgba) => {
    for (let y = 0; y < s; y += 1) for (let x = 0; x < s; x += 1) {
      const m1 = (x + y) % p, m2 = ((x - y) % p + p) % p, d1 = _min(m1, p - m1), d2 = _min(m2, p - m2), dMin = _min(d1, d2);
      if (dMin <= 2.8) {
        const i = (y * s + x) * 4, v = _max(70, _min(228, Math.round(126 + (1 - dMin / 2.8) * 68 + (d1 <= 2.8 && d2 <= 2.8 ? 18 : 0) + (rng() - 0.5) * 20)));
        rgba[i] = v; rgba[i + 1] = _min(238, v + 8); rgba[i + 2] = _min(246, v + 16); rgba[i + 3] = 255;
      }
    }
  }, 4, THREE.RepeatWrapping);
  return { map, width: s, height: s, alphaTest: 0.45 };
}

// R17 PILLAR 1: Concrete parapet weep-hole iron-oxide rust & mineral efflorescence vertical bleed decal (128x256 RGBA)
export function createWeepStreakTexture(seed = 2017) {
  const w = 128, h = 256, rng = _rng(seed);
  const map = _mkCanvasOrData(w, h, (ctx) => {
    ctx.clearRect(0, 0, w, h);
    const halo = ctx.createRadialGradient(64, 18, 4, 64, 22, 34);
    halo.addColorStop(0, 'rgba(54,32,20,0.72)'); halo.addColorStop(0.55, 'rgba(98,54,28,0.34)'); halo.addColorStop(1, 'rgba(98,54,28,0)');
    _fr(ctx, halo, 0, 0, w, 72);
    for (let i = 0; i < 14; i += 1) {
      const sx = 64 + (rng() - 0.5) * (i < 6 ? 22 : 44), sw = 4 + rng() * 11, sh = 70 + rng() * 165, mn = i % 3 === 0;
      const g = ctx.createLinearGradient(sx, 14, sx, 14 + sh);
      g.addColorStop(0, mn ? 'rgba(164,174,176,0.34)' : 'rgba(116,58,28,0.56)');
      g.addColorStop(0.45, mn ? 'rgba(148,158,162,0.22)' : 'rgba(128,66,32,0.30)');
      g.addColorStop(1, 'rgba(110,58,30,0)');
      _fr(ctx, g, sx - sw * 0.5, 14, sw, sh);
    }
  }, (d) => {
    for (let y = 0; y < h; y += 1) {
      const vy = y / h, fY = _max(0, 1 - vy * 1.04) * _min(1, y / 14);
      for (let x = 0; x < w; x += 1) {
        const dx = Math.abs(x - 64) / 43.52; if (dx >= 1) continue;
        const idx = (y * w + x) * 4, lm = (x & 7) < 2;
        d[idx] = lm ? 156 : 118; d[idx + 1] = lm ? 164 : 62; d[idx + 2] = lm ? 168 : 32;
        d[idx + 3] = Math.round(_max(0, (1 - dx * dx) * fY * (0.55 + 0.45 * Math.sin(x * 0.55 + vy * 3.0)) * 150));
      }
    }
  });
  return { map, width: w, height: h };
}

// R17 PILLAR 2B: OSHA / NFPA-30 Justrite Yellow Flammable-Liquid Safety Cabinet twin-door fascia (256x256)
export const FLAMMABLE_CABINET_STENCIL_TEXT = 'FLAMMABLE · KEEP FIRE AWAY / 严禁烟火';

export function createFlammableCabinetTexture(seed = 2029) {
  const s = 256, rng = _rng(seed);
  const map = _mkCanvasOrData(s, s, (ctx) => {
    const bg = ctx.createLinearGradient(0, 0, 0, s);
    bg.addColorStop(0, '#dfb024'); bg.addColorStop(0.76, '#c8981a'); bg.addColorStop(1, '#8c6a18');
    _fr(ctx, bg, 0, 0, s, s);
    ctx.strokeStyle = 'rgba(26,22,16,0.52)'; ctx.lineWidth = 5; ctx.strokeRect(4, 4, s - 8, s - 8);
    _fr(ctx, 'rgba(20,22,26,0.68)', 126, 6, 4, s - 12);
    _fr(ctx, '#b91e1a', 16, 44, s - 32, 74);
    ctx.strokeStyle = '#f2d054'; ctx.lineWidth = 3; ctx.strokeRect(20, 48, s - 40, 66);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f7e186'; ctx.font = `900 28px ${_MF}`; ctx.fillText('FLAMMABLE', 128, 68);
    ctx.fillStyle = '#f8f4e8'; ctx.font = `800 13px ${_MF}`; ctx.fillText('KEEP FIRE AWAY', 128, 92);
    ctx.fillStyle = '#a81c18'; ctx.font = '900 20px sans-serif'; ctx.fillText('严禁烟火', 128, 144);
    ctx.fillStyle = '#221d14'; ctx.font = `700 11px ${_MF}`; ctx.fillText('NFPA-30 // OSHA 1910.106', 128, 174);
    for (let i = 0; i < 24; i += 1) { const rh = 12 + rng() * 34; _fr(ctx, i % 3 === 0 ? 'rgba(64,34,18,0.48)' : 'rgba(104,50,24,0.34)', 6 + rng() * 242, s - rh, 3 + rng() * 8, rh); }
  }, (d) => {
    for (let y = 0; y < s; y += 1) for (let x = 0; x < s; x += 1) {
      const i = (y * s + x) * 4, seam = Math.abs(x - 128) < 2, red = y >= 44 && y <= 118 && x >= 16 && x <= 240, rust = y > 224 && ((x * 7) % 13) < 5;
      d[i] = seam ? 24 : red ? 185 : rust ? 104 : 212; d[i + 1] = seam ? 24 : red ? 30 : rust ? 52 : 164; d[i + 2] = seam ? 28 : red ? 26 : rust ? 24 : 28; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: s, height: s, stencilText: FLAMMABLE_CABINET_STENCIL_TEXT };
}

// R19 Pillar 1 & 2B: 1986 Control Room Strip-Chart Paper & Zone B Spill-Kit Salvage Drum Label Textures
export const STRIP_CHART_LABEL_TEXT = 'TURBINE MW / HEAD M';
export const SPILL_KIT_LABEL_TEXT = 'SPILL KIT · 油污应急桶';

export function createStripChartTexture(seed = 2039) {
  const map = _mkCanvasOrData(256, 192, (x, w, h) => {
    x.fillStyle = '#ddd2b6'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#182028'; x.fillRect(0, 0, w, 28);
    x.fillStyle = '#e8c474'; x.font = '800 13px monospace'; x.textAlign = 'center'; x.fillText(STRIP_CHART_LABEL_TEXT, 128, 19);
    x.strokeStyle = 'rgba(138,102,68,0.28)'; x.lineWidth = 1;
    for (let u = 20; u < 240; u += 14) { x.beginPath(); x.moveTo(u, 30); x.lineTo(u, 184); x.stroke(); }
    for (let v = 36; v < 184; v += 16) { x.beginPath(); x.moveTo(16, v); x.lineTo(240, v); x.stroke(); }
    for (const [col, y0, a, ph, fr] of [['#b82420', 76, 15, 0.3, 0.08], ['#1e569c', 114, 14, 1.7, 0.06], ['#1f7a44', 152, 11, 3.1, 0.09]]) {
      x.strokeStyle = col; x.lineWidth = 2.4; x.beginPath();
      for (let u = 18; u <= 238; u += 8) { const v = y0 + Math.sin(u * fr + ph) * a + Math.cos(u * fr * 2 + seed) * a * 0.3; u === 18 ? x.moveTo(u, v) : x.lineTo(u, v); }
      x.stroke();
    }
    x.fillStyle = 'rgba(30,36,44,0.68)'; x.fillRect(16, 46, 224, 3);
  }, 210);
  return { map, width: 256, height: 192, labelText: STRIP_CHART_LABEL_TEXT };
}

export function createSpillKitLabelTexture(seed = 2053) {
  const rng = _rng(seed);
  const map = _mkCanvasOrData(256, 128, (x, w, h) => {
    x.fillStyle = '#d6a418'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#181d22'; x.fillRect(0, 0, w, 14); x.fillRect(0, 114, w, 14);
    x.strokeStyle = '#181d22'; x.lineWidth = 4; x.strokeRect(8, 18, 240, 92);
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#15191e'; x.font = '900 32px monospace'; x.fillText('SPILL KIT', 128, 48);
    x.fillStyle = '#b4221c'; x.font = '900 22px sans-serif'; x.fillText('油污应急桶', 128, 84);
    x.fillStyle = 'rgba(34,28,20,0.22)'; for (let i = 0; i < 12; i += 1) x.fillRect(rng() * w, rng() * h, 10, 4);
  }, 180);
  return { map, width: 256, height: 128, labelText: SPILL_KIT_LABEL_TEXT };
}

// R20 PILLAR 2B & 2C: Dam Crest Stoplog Bulkhead Stencil & ANSI Z308.1 Matte-White Steel First-Aid Cabinet Fascia!
export const STOPLOG_STENCIL_TEXT = 'BAY-01 STOPLOG';
export const FIRST_AID_CABINET_LABEL_TEXT = 'FIRST AID / 急救箱';

export function createStoplogStencilTexture() {
  const map = _mkCanvasOrData(256, 64, (c, w, h) => {
    _fr(c, '#2d3742', 0, 0, w, h);
    _fr(c, 'rgba(104,54,28,0.24)', 0, 0, w, 10); c.fillRect(0, h - 10, w, 10);
    c.strokeStyle = 'rgba(220,210,184,0.45)'; c.lineWidth = 2; c.strokeRect(8, 8, w - 16, h - 16);
    c.fillStyle = '#dcd4be'; c.font = `900 24px ${_MF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(STOPLOG_STENCIL_TEXT, w * 0.5, h * 0.52);
  }, (d, w, h) => {
    for (let i = 0; i < w * h * 4; i += 4) { d[i] = 48; d[i + 1] = 58; d[i + 2] = 68; d[i + 3] = 255; }
  }, 4);
  return { map, width: 256, height: 64, stencilText: STOPLOG_STENCIL_TEXT };
}

export function createFirstAidCabinetTexture(seed = 2069) {
  const rng = _rng(seed);
  // Restrained weathered matte-white (#c2cbd2 -> #aeb8c0) with crisp ANSI green cross (zero white bloom!)
  const map = _mkCanvasOrData(256, 320, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#c6cfd6'); g.addColorStop(0.75, '#b6c0c8'); g.addColorStop(1, '#9ea9b2');
    _fr(c, g, 0, 0, w, h);
    c.strokeStyle = 'rgba(42,50,58,0.42)'; c.lineWidth = 6; c.strokeRect(5, 5, w - 10, h - 10);
    _fr(c, '#1f7a44', 102, 54, 52, 134); c.fillRect(61, 95, 134, 52);
    c.strokeStyle = '#165831'; c.lineWidth = 2; c.strokeRect(102, 54, 52, 134); c.strokeRect(61, 95, 134, 52);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#186336'; c.font = `900 28px ${_MF}`; c.fillText('FIRST AID', 128, 224);
    c.fillStyle = '#1b262e'; c.font = '900 26px sans-serif'; c.fillText('急救箱', 128, 260);
    c.fillStyle = '#4c5a66'; c.font = `700 11px ${_MF}`; c.fillText('ANSI Z308.1 · HELIOS-07', 128, 294);
    for (let i = 0; i < 16; i += 1) { _fr(c, 'rgba(54,60,66,0.14)', 8 + rng() * 236, 8 + rng() * 300, 4 + rng() * 14, 2 + rng() * 4); }
  }, (d, w, h) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      const cross = (x >= 102 && x <= 154 && y >= 54 && y <= 188) || (x >= 61 && x <= 195 && y >= 95 && y <= 147);
      d[i] = cross ? 31 : 186; d[i + 1] = cross ? 122 : 196; d[i + 2] = cross ? 68 : 204; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: 256, height: 320, labelText: FIRST_AID_CABINET_LABEL_TEXT };
}

// R21 PILLAR 2A: OSHA 29 CFR 1910.147 Wall Shadow-Board LOTO Padlock Station Texture (256x224)
export const LOTO_STATION_HEADER_TEXT = 'LOCKOUT / TAGOUT · 挂牌上锁站';

export function createLotoStationTexture(seed = 2081) {
  const rng = _rng(seed);
  const map = _mkCanvasOrData(256, 224, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#dcb022'); g.addColorStop(0.8, '#c89a1a'); g.addColorStop(1, '#a67d16');
    _fr(c, g, 0, 0, w, h);
    c.strokeStyle = '#181e24'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
    _fr(c, '#161c22', 10, 10, w - 20, 40);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#e8c448'; c.font = `900 17px ${_MF}`; c.fillText('LOCKOUT / TAGOUT', 128, 23);
    c.fillStyle = '#e4ebf0'; c.font = '800 12px sans-serif'; c.fillText('挂牌上锁站 · OSHA 1910.147', 128, 41);
    // Painted dark padlock & scissor-hasp shadow silhouettes
    c.fillStyle = 'rgba(20,24,28,0.62)'; c.strokeStyle = 'rgba(20,24,28,0.66)'; c.lineWidth = 3;
    for (let i = 0; i < 4; i += 1) {
      const px = 42 + i * 42;
      c.beginPath(); c.arc(px, 82, 8, _PI, 0); c.stroke();
      c.fillRect(px - 10, 82, 20, 25);
    }
    for (let j = 0; j < 2; j += 1) {
      const hx = 204 + j * 24;
      c.beginPath(); c.arc(hx, 82, 7, 0, _PI * 2); c.stroke();
      c.fillRect(hx - 6, 89, 12, 24);
    }
    c.fillStyle = '#181e24'; c.font = `800 10px ${_MF}`;
    c.fillText('PADLOCKS', 105, 122); c.fillText('HASPS', 216, 122);
    // Lower DANGER tag pocket graphic
    _fr(c, '#1c232b', 68, 138, 120, 70);
    _fr(c, '#dce2e8', 82, 144, 92, 56);
    _fr(c, '#c4221c', 82, 144, 92, 20);
    c.fillStyle = '#f4f6f8'; c.font = `900 13px ${_MF}`; c.fillText('DANGER', 128, 155);
    c.fillStyle = '#181e24'; c.font = `800 9px ${_MF}`; c.fillText('DO NOT OPERATE', 128, 178);
    c.fillStyle = 'rgba(34,26,16,0.16)';
    for (let k = 0; k < 14; k += 1) c.fillRect(8 + rng() * 236, 8 + rng() * 204, 6 + rng() * 14, 2 + rng() * 4);
  }, (d, w, h) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, hdr = y >= 10 && y <= 50, tag = y >= 144 && y <= 164 && x >= 82 && x <= 174;
      d[i] = hdr ? 24 : tag ? 196 : 212; d[i + 1] = hdr ? 28 : tag ? 34 : 164; d[i + 2] = hdr ? 34 : tag ? 28 : 28; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: 256, height: 224, headerText: LOTO_STATION_HEADER_TEXT };
}

// R22 PILLAR 1 & 2: ASTM D178 Corrugated Dielectric Switchboard Rubber Mat PBR Maps (256x128) & NEMA 3R Relay Decal (256x96)
export const DIELECTRIC_MAT_MATERIAL_SPEC = { baseHex: '#191c20', roughness: 0.68, metalness: 0.05 };
export const RELAY_CABINET_DECAL_TEXT = 'BAT / RELAY 125V DC';

export function createDielectricMatTextures(seed = 2099) {
  const w = 256, h = 128, rng = _rng(seed);
  const bump = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y += 1) {
    const borderY = y < 5 || y >= h - 5;
    for (let x = 0; x < w; x += 1) {
      const borderX = x < 9 || x >= w - 9;
      const rib = borderX || borderY ? 0.55 : 0.5 + 0.5 * Math.sin((x / 4) * _PI * 2);
      const scuff = Math.sin(x * 0.11 + y * 0.19) * Math.cos(x * 0.07 - y * 0.13);
      const bVal = _max(16, _min(248, Math.round(64 + rib * 156 + scuff * 14)));
      const i = (y * w + x) * 4;
      bump[i] = bump[i + 1] = bump[i + 2] = bVal; bump[i + 3] = 255;
    }
  }
  const map = _mkCanvasOrData(w, h, (c) => {
    _fr(c, DIELECTRIC_MAT_MATERIAL_SPEC.baseHex, 0, 0, w, h);
    // Crisp parallel ASTM D178 anti-slip vulcanized rubber micro-ribs
    for (let rx = 10; rx < w - 10; rx += 4) {
      _fr(c, 'rgba(46,52,60,0.62)', rx, 6, 2, h - 12);
      _fr(c, 'rgba(10,12,15,0.72)', rx + 2, 6, 2, h - 12);
    }
    // Subtle wet work-boot scuff sheen patches across central operator standing zone
    for (let s = 0; s < 14; s += 1) {
      const sx = 34 + rng() * (w - 68), sy = 20 + rng() * (h - 40);
      const g = c.createRadialGradient(sx, sy, 2, sx, sy, 14 + rng() * 18);
      g.addColorStop(0, 'rgba(110,124,138,0.18)'); g.addColorStop(1, 'rgba(25,28,32,0)');
      _fr(c, g, sx - 32, sy - 32, 64, 64);
    }
    // Weathered safety-yellow beveled perimeter edge stripe (ASTM D178 Class 2 safety trim)
    c.strokeStyle = '#cda022'; c.lineWidth = 6; c.strokeRect(4, 3, w - 8, h - 6);
    c.strokeStyle = 'rgba(20,24,28,0.65)'; c.lineWidth = 1.5; c.strokeRect(8, 6, w - 16, h - 12);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, brd = x < 7 || x >= w - 7 || y < 5 || y >= h - 5, rib = (x & 3) < 2;
      d[i] = brd ? 205 : rib ? 34 : 21; d[i + 1] = brd ? 160 : rib ? 38 : 24; d[i + 2] = brd ? 34 : rib ? 44 : 28; d[i + 3] = 255;
    }
  }, 4);
  return {
    map,
    bumpMap: _mkDataTex(bump, w, h, false, THREE.ClampToEdgeWrapping, THREE.ClampToEdgeWrapping, true),
    width: w, height: h, materialSpec: DIELECTRIC_MAT_MATERIAL_SPEC,
  };
}

export function createRelayCabinetDecalTexture(seed = 2111) {
  const rng = _rng(seed);
  const map = _mkCanvasOrData(256, 96, (c, w, h) => {
    _fr(c, '#d4a31e', 0, 0, w, h);
    _fr(c, '#14191f', 6, 6, w - 12, 28);
    c.strokeStyle = '#14191f'; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#f2c130'; c.font = `900 16px ${_MF}`; c.fillText('CAUTION · NEMA 3R', w * 0.5, 20);
    c.fillStyle = '#14181e'; c.font = `900 20px ${_MF}`; c.fillText(RELAY_CABINET_DECAL_TEXT, w * 0.5, 56);
    c.font = `700 11px ${_MF}`; c.fillText('SUBSTATION AUXILIARY', w * 0.5, 80);
    c.fillStyle = 'rgba(34,26,18,0.16)';
    for (let k = 0; k < 8; k += 1) c.fillRect(6 + rng() * 240, 6 + rng() * 80, 10, 3);
  }, (d, w, h) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, hdr = y >= 6 && y <= 34;
      d[i] = hdr ? 20 : 212; d[i + 1] = hdr ? 25 : 163; d[i + 2] = hdr ? 31 : 30; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: 256, height: 96, decalText: RELAY_CABINET_DECAL_TEXT };
}

// R23 PILLAR 1: 1980s Green-Bar Tractor-Feed Continuous Alarm Log Paper Texture (256x256, matte uncoated r=0.86, m=0.0, zero bloom!)
export const GREEN_BAR_PAPER_MATERIAL_SPEC = {
  greenBarHex: '#d8ead9',
  creamBarHex: '#eef0ea',
  roughness: 0.86,
  metalness: 0.0,
  emissiveIntensity: 0.0,
};
export const GREEN_BAR_ALARM_ROWS = [
  '02:11:04  HELIOS-07 ALARM LOG',
  '02:14:08  BUS-A TRIP [110KV]',
  '02:15:19  PUMP-B2 SEAL WARN',
  '02:16:41  GATE-02 PRESS HI',
  '02:17:02  CAM-03 NO CARRIER',
  '02:17:15  LOCKDOWN ENGAGED',
];

export function createGreenBarPaperTexture(seed = 2129) {
  const w = 256, h = 256, rng = _rng(seed);
  const map = _mkCanvasOrData(w, h, (c) => {
    // 1. Alternating pale green-bar (#d8ead9) & off-white (#eef0ea) continuous form bands (subtle matte aged tone, zero bloom!)
    const bandH = 32;
    for (let y = 0; y < h; y += bandH) {
      const isGreen = ((y / bandH) & 1) === 0;
      _fr(c, isGreen ? GREEN_BAR_PAPER_MATERIAL_SPEC.greenBarHex : GREEN_BAR_PAPER_MATERIAL_SPEC.creamBarHex, 0, y, w, bandH);
      _fr(c, 'rgba(92,118,96,0.22)', 22, y + bandH - 1, w - 44, 1);
    }
    // 2. Vertical tractor-feed perforation margin lines & crisp circular pin-feed sprocket holes on both edges!
    c.strokeStyle = 'rgba(110,124,114,0.45)'; c.lineWidth = 1; c.setLineDash([4, 4]);
    for (const px of [20, w - 20]) { c.beginPath(); c.moveTo(px, 0); c.lineTo(px, h); c.stroke(); }
    c.setLineDash([]);
    for (let hy = 12; hy < h; hy += 24) {
      for (const hx of [10, w - 10]) {
        c.fillStyle = '#252c32'; c.beginPath(); c.arc(hx, hy, 3.6, 0, 6.283); c.fill();
        c.strokeStyle = 'rgba(96,108,100,0.6)'; c.lineWidth = 1; c.stroke();
      }
    }
    // 3. Monospaced dot-matrix timestamped hydroelectric alarm log rows
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.font = '700 10.5px ui-monospace,SFMono-Regular,Menlo,monospace';
    for (let i = 0; i < GREEN_BAR_ALARM_ROWS.length; i += 1) {
      const ry = 22 + i * 38;
      c.fillStyle = i === 1 || i === 5 ? '#3a2224' : '#242c30';
      c.fillText(GREEN_BAR_ALARM_ROWS[i], 28, ry);
      _fr(c, 'rgba(38,46,50,0.38)', 28, ry + 11, 148 + (i % 3) * 18, 1.5);
    }
    // Subtle aged paper fold crease & dry dust speckling
    _fr(c, 'rgba(60,70,64,0.08)', 20, 126, w - 40, 3);
    for (let k = 0; k < 14; k += 1) c.fillRect(22 + rng() * (w - 44), rng() * h, 4, 2);
  }, (d) => {
    for (let y = 0; y < h; y += 1) {
      const gr = ((y >> 5) & 1) === 0;
      const holeY = Math.abs((y % 24) - 12);
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        const hole = holeY < 3 && (Math.abs(x - 10) < 3 || Math.abs(x - (w - 10)) < 3);
        const txt = x >= 28 && x <= 216 && (y % 38) >= 18 && (y % 38) <= 24 && (x % 7) < 4;
        d[i] = hole ? 37 : txt ? 40 : gr ? 216 : 238;
        d[i + 1] = hole ? 44 : txt ? 46 : gr ? 234 : 240;
        d[i + 2] = hole ? 50 : txt ? 50 : gr ? 217 : 234;
        d[i + 3] = 255;
      }
    }
  }, 4);
  return {
    map,
    width: w,
    height: h,
    materialSpec: GREEN_BAR_PAPER_MATERIAL_SPEC,
    alarmRows: GREEN_BAR_ALARM_ROWS,
  };
}

// R24 PILLAR 1: Wet Glazed Brown Electrical Porcelain (115kV SF6 Breaker Columns) & Tunnel Blast-Vent Louver Contrast Specs
export const GLAZED_PORCELAIN_MATERIAL_SPEC = {
  baseHex: '#5c3423',
  color: 0x5c3423,
  roughness: 0.18,
  metalness: 0.14,
};
export const BLAST_VENT_LOUVER_MATERIAL_SPEC = {
  frameHex: '#6c7782',
  bladeHex: '#55606b',
  plenumHex: '#101419',
  frameRoughness: 0.44,
  frameMetalness: 0.76,
  bladeRoughness: 0.50,
  bladeMetalness: 0.72,
  plenumRoughness: 0.88,
  plenumMetalness: 0.06,
};
export const FLOOD_SIREN_PLAQUE_TEXT = 'FLOOD WARNING · 泄洪警报';
export const PMAG_RACK_NUMBER_TEXT = '07';

export function createFloodSirenPlaqueTexture(seed = 2153) {
  const w = 256, h = 128, rng = _rng(seed);
  const map = _mkCanvasOrData(w, h, (c) => {
    _fr(c, '#d49e1c', 0, 0, w, h);
    _fr(c, '#14191f', 8, 8, w - 16, 36);
    c.strokeStyle = '#14191f'; c.lineWidth = 5; c.strokeRect(3, 3, w - 6, h - 6);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#f2c130'; c.font = `900 18px ${_MF}`; c.fillText('FLOOD WARNING', w * 0.5, 26);
    c.fillStyle = '#12161c'; c.font = '900 32px "PingFang SC","Microsoft YaHei",sans-serif'; c.fillText('泄洪警报', w * 0.5, 74);
    c.font = `700 11px ${_MF}`; c.fillText('HELIOS-07 SPILLWAY SIREN', w * 0.5, 108);
    c.fillStyle = 'rgba(28,24,18,0.16)';
    for (let k = 0; k < 10; k += 1) c.fillRect(8 + rng() * 236, 8 + rng() * 110, 10, 3);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, hdr = y >= 8 && y <= 44;
      d[i] = hdr ? 20 : 212; d[i + 1] = hdr ? 25 : 158; d[i + 2] = hdr ? 31 : 28; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: w, height: h, plaqueText: FLOOD_SIREN_PLAQUE_TEXT };
}

// R24 + R39 PILLAR 3: Split-UV PMAG Gen M3 Polymer + Witness-Window 10/20/30 Capacity Markings + 5x5 Dot-Matrix Rack "07" Texture (256x128, +0 DC!)
// u=[0,0.375]: neutral stipple base; u=[0.375,0.50]: etched 10/20/30 witness scale; u=[0.50,1.0]: dark Gen M3 5x5 dot-matrix rack "07".
export function createPmagDotMatrixRackTexture(rackNumber = PMAG_RACK_NUMBER_TEXT, seed = 2161) {
  const w = 256, h = 128, rng = _rng(seed);
  const map = _mkCanvasOrData(w, h, (c) => {
    _fr(c, '#eaedf0', 0, 0, 96, h);
    for (let k = 0; k < 180; k += 1) {
      _fr(c, k % 2 ? 'rgba(205,212,218,0.28)' : 'rgba(255,255,255,0.22)', rng() * 92, rng() * 124, 3, 2);
    }
    // R39 Pillar 3: Etched Magpul PMAG Gen M3 translucent witness-window 10 / 20 / 30 capacity tick bars & markings
    _fr(c, '#161b22', 96, 0, 32, h);
    c.strokeStyle = '#2c3540'; c.lineWidth = 1.5; c.strokeRect(98, 4, 28, 120);
    c.textAlign = 'right'; c.textBaseline = 'middle';
    c.font = `800 10px ${_MF}`;
    for (const [lbl, ty] of [['10', 98], ['20', 64], ['30', 30]]) {
      _fr(c, '#c4ccd4', 99, ty - 1, 9, 2);
      c.fillStyle = '#cfd6de';
      c.fillText(lbl, 124, ty);
    }
    _fr(c, '#181e26', 128, 0, 128, h);
    c.strokeStyle = '#2a333e'; c.lineWidth = 3; c.strokeRect(136, 10, 112, 108);
    for (let r = 0; r < 5; r += 1) {
      for (let col = 0; col < 5; col += 1) {
        const cx = 152 + col * 20, cy = 24 + r * 20;
        c.fillStyle = '#0e1318'; c.beginPath(); c.arc(cx, cy, 4.4, 0, 6.283); c.fill();
        c.strokeStyle = 'rgba(72,84,96,0.45)'; c.lineWidth = 1; c.stroke();
      }
    }
    c.save();
    c.translate(192, 66);
    c.rotate(-0.06);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = 'rgba(222,226,222,0.86)';
    c.font = '800 58px ui-monospace,SFMono-Regular,Menlo,monospace';
    c.fillText(rackNumber, 0, 0);
    c.fillStyle = 'rgba(24,30,38,0.34)';
    for (let s = 0; s < 14; s += 1) c.fillRect(-44 + rng() * 88, -28 + rng() * 56, 6 + rng() * 8, 2);
    c.restore();
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      if (x < 96) { d[i] = 236; d[i + 1] = 239; d[i + 2] = 242; d[i + 3] = 255; }
      else if (x < 128) {
        const tk = (Math.abs(y - 30) < 3 || Math.abs(y - 64) < 3 || Math.abs(y - 98) < 3) && x >= 99 && x <= 122;
        d[i] = tk ? 204 : 22; d[i + 1] = tk ? 212 : 27; d[i + 2] = tk ? 220 : 34; d[i + 3] = 255;
      } else {
        const digit = x >= 156 && x <= 228 && y >= 34 && y <= 94 && (((x + y) & 7) < 4);
        d[i] = digit ? 218 : 24; d[i + 1] = digit ? 222 : 30; d[i + 2] = digit ? 218 : 38; d[i + 3] = 255;
      }
    }
  }, 4);
  return { map, width: w, height: h, rackNumber, capacityMarkings: ['10', '20', '30'] };
}

// R25 PILLAR 1: Simpson 260 Vintage Analog Multimeter Faceplate + Warm Incandescent Task-Lamp Swatch Atlas (<= +1 ctrl_indoor DC!)
export const SIMPSON_260_SPEC = { label: 'SIMPSON 260', bakeliteHex: '#15181d', bakeliteRoughness: 0.44, bakeliteMetalness: 0.10 };
export const TASK_LAMP_BULB_MATERIAL_SPEC = { roughness: 0.35, metalness: 0.08, emissive: 0xffcf87, emissiveHex: '#ffcf87', emissiveIntensity: 0.56 };

export function createSimpson260MultimeterTexture(seed = 2179) {
  const w = 256, h = 256, rng = _rng(seed);
  const map = _mkCanvasOrData(w, h, (c) => {
    const arc = (x, y, r, a, b, s, lw) => { c.strokeStyle = s; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, a, b); c.stroke(); };
    _fr(c, '#14181d', 0, 0, w, 220);
    c.strokeStyle = '#2d343d'; c.lineWidth = 4; c.strokeRect(8, 8, w - 16, 204);
    _fr(c, '#e4e7df', 20, 18, w - 40, 86);
    c.strokeStyle = '#0e1115'; c.lineWidth = 3; c.strokeRect(20, 18, w - 40, 86);
    arc(128, 114, 66, 3.71, 5.72, '#9ea8b2', 6);
    arc(128, 114, 78, 3.64, 5.78, '#181e24', 2);
    arc(128, 114, 54, 3.77, 5.65, '#a82b26', 1.8);
    for (let t = 0; t <= 12; t += 1) {
      const a = 3.64 + (t / 12) * 2.14;
      c.strokeStyle = t % 3 ? '#4a535e' : '#12161b'; c.lineWidth = t % 3 ? 1 : 2;
      c.beginPath(); c.moveTo(128 + Math.cos(a) * 70, 114 + Math.sin(a) * 70); c.lineTo(128 + Math.cos(a) * 82, 114 + Math.sin(a) * 82); c.stroke();
    }
    c.strokeStyle = '#121518'; c.lineWidth = 2; c.beginPath(); c.moveTo(128, 104); c.lineTo(106, 36); c.stroke();
    c.fillStyle = '#181e24'; c.font = `700 10px ${_MF}`; c.textAlign = 'center'; c.fillText('SIMPSON 260', 128, 96);
    arc(128, 152, 34, 0, 6.283, '#cfd6dc', 1.6);
    for (let k = 0; k < 12; k += 1) {
      const a = k * 0.5236;
      c.beginPath(); c.moveTo(128 + Math.cos(a) * 30, 152 + Math.sin(a) * 30); c.lineTo(128 + Math.cos(a) * 38, 152 + Math.sin(a) * 38); c.stroke();
    }
    c.fillStyle = '#d4dbe0'; c.font = `700 9px ${_MF}`;
    for (const [t, x, y] of [['DC V', 64, 144], ['AC V', 192, 144], ['OHMS', 64, 166], ['mA', 192, 166]]) c.fillText(t, x, y);
    for (const [jx, col] of [[46, '#c4322b'], [92, '#1a2026'], [164, '#1a2026'], [210, '#c4322b']]) {
      c.fillStyle = col; c.beginPath(); c.arc(jx, 196, 9, 0, 6.283); c.fill();
      c.fillStyle = '#07090b'; c.beginPath(); c.arc(jx, 196, 4.2, 0, 6.283); c.fill();
    }
    c.fillStyle = 'rgba(220,226,232,0.06)';
    for (let s = 0; s < 14; s += 1) c.fillRect(14 + rng() * 224, 110 + rng() * 100, 7, 2);
    const g = c.createLinearGradient(0, 220, 0, 256);
    g.addColorStop(0, '#f3d49b'); g.addColorStop(1, '#ffefc8');
    _fr(c, g, 0, 220, w, 36);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, hot = y >= 220, win = !hot && x >= 20 && x <= 236 && y >= 18 && y <= 104;
      d[i] = hot ? 250 : win ? 228 : 21; d[i + 1] = hot ? 224 : win ? 231 : 24; d[i + 2] = hot ? 176 : win ? 223 : 29; d[i + 3] = 255;
    }
  }, 4);
  const emArr = new Uint8Array(1024);
  for (let i = 0; i < 1024; i += 4) { const lit = i < 128 ? 255 : 0; emArr[i] = emArr[i + 1] = emArr[i + 2] = lit; emArr[i + 3] = 255; }
  return { map, emissiveMap: _mkDataTex(emArr, 16, 16, true), width: w, height: h, modelLabel: SIMPSON_260_SPEC.label };
}

// R27 PILLAR 1: NFPA 14 Fire Hose-Reel Cabinet ANSI Z97.1 Safety Glazing, Header Label & 316 Stainless Stilling-Well Specs
export const FIRE_HOSE_CABINET_LABEL_TEXT = 'FIRE HOSE · 消防水带';
export const FIRE_HOSE_GLAZING_MATERIAL_SPEC = { color: 0xd8eaf6, roughness: 0.18, metalness: 0.14, opacity: 0.34, emissiveIntensity: 0.0 };
export const STILLING_WELL_STAINLESS_MATERIAL_SPEC = { color: 0xb6c2ce, roughness: 0.30, metalness: 0.88 };

export function createFireHoseCabinetLabelTexture(seed = 2197) {
  const w = 256, h = 64, rng = _rng(seed);
  const map = _mkCanvasOrData(w, h, (c) => {
    _fr(c, '#9e1c17', 0, 0, w, h);
    c.strokeStyle = '#e8ecf0'; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#f2f5f7'; c.font = '900 18px ui-monospace,"PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText(FIRE_HOSE_CABINET_LABEL_TEXT, w * 0.5, 26);
    c.fillStyle = '#e6c8c6'; c.font = `700 10px ${_MF}`;
    c.fillText('NFPA 14 · CLASS II STANDPIPE', w * 0.5, 48);
    c.fillStyle = 'rgba(20,10,10,0.16)';
    for (let k = 0; k < 8; k += 1) c.fillRect(6 + rng() * 240, 6 + rng() * 50, 9, 2);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, brd = x < 6 || x >= w - 6 || y < 6 || y >= h - 6;
      d[i] = brd ? 232 : 158; d[i + 1] = brd ? 236 : 28; d[i + 2] = brd ? 240 : 23; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: w, height: h, labelText: FIRE_HOSE_CABINET_LABEL_TEXT };
}

// R28 PILLAR 1: 115kV CT/CVT Cast-Aluminum Oil-Expansion Head, Hammered Industrial Steel Enamel & Shared Timeclock/KeyBox Atlas
export const CT_CVT_HEAD_MATERIAL_SPEC = { color: 0xa8b4c0, roughness: 0.34, metalness: 0.84 };
export const HAMMERED_ENAMEL_MATERIAL_SPEC = { timeclockColor: 0x4c5d57, keyBoxColor: 0x546068, roughness: 0.48, metalness: 0.20 };
export const TIMECLOCK_KEYBOX_LABEL_SPEC = { timeDisplay: '02:17', keyBoxText: 'KEYS · 钥匙箱' };

export function createShiftTimeclockKeyBoxTexture(seed = 2213) {
  const w = 256, h = 128, rng = _rng(seed);
  const map = _mkCanvasOrData(w, h, (c) => {
    // Left half (0..128): 1986 Simplex/Acroprint circular analog shift-punch clock dial reading 02:17 (non-blooming!)
    _fr(c, '#d8d2be', 0, 0, 128, h);
    c.strokeStyle = '#1b2026'; c.lineWidth = 3;
    c.beginPath(); c.arc(64, 64, 56, 0, 6.283); c.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * 6.283 - 1.5708;
      c.lineWidth = i % 3 ? 1.5 : 2.8;
      c.beginPath();
      c.moveTo(64 + Math.cos(a) * 44, 64 + Math.sin(a) * 44);
      c.lineTo(64 + Math.cos(a) * 53, 64 + Math.sin(a) * 53);
      c.stroke();
    }
    c.fillStyle = '#242b33'; c.font = `700 8px ${_MF}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('HELIOS 1986', 64, 46); c.fillText('02:17', 64, 86);
    // Hour hand (02:17 -> ~68.5 deg CW from 12) & Minute hand (17 min -> 102 deg CW from 12)
    c.strokeStyle = '#14181e'; c.lineCap = 'round';
    c.lineWidth = 3.2; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.cos(-0.375) * 28, 64 + Math.sin(-0.375) * 28); c.stroke();
    c.lineWidth = 2.0; c.beginPath(); c.moveTo(64, 64); c.lineTo(64 + Math.cos(0.209) * 40, 64 + Math.sin(0.209) * 40); c.stroke();
    c.fillStyle = '#14181e'; c.beginPath(); c.arc(64, 64, 3.4, 0, 6.283); c.fill();
    // Right half (128..256): Stamped industrial nameplate "KEYS · 钥匙箱"
    _fr(c, '#232b32', 128, 0, 128, h);
    c.strokeStyle = '#9aa6b2'; c.lineWidth = 3; c.strokeRect(134, 14, 116, 100);
    c.fillStyle = '#dce2e8'; c.font = '900 16px ui-monospace,"PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText(TIMECLOCK_KEYBOX_LABEL_SPEC.keyBoxText, 192, 52);
    c.fillStyle = '#9aa8b4'; c.font = `700 9px ${_MF}`;
    c.fillText('MASTER KEY CONTROL', 192, 82);
    c.fillStyle = 'rgba(20,24,28,0.14)';
    for (let k = 0; k < 8; k += 1) c.fillRect(136 + rng() * 108, 18 + rng() * 90, 7, 2);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, left = x < 128;
      d[i] = left ? 216 : 35; d[i + 1] = left ? 210 : 43; d[i + 2] = left ? 190 : 50; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: w, height: h, ...TIMECLOCK_KEYBOX_LABEL_SPEC };
}

// R29 PILLAR 1: Industrial Blue-Slate Cast-Iron Machine Enamel & Shared ANSI B77.1 Tactile Strip / Tunnel Chainage Plaque Atlas
export const DUPLEX_STRAINER_MATERIAL_SPEC = {
  color: 0x3b5064,
  hex: '#3b5064',
  roughness: 0.46,
  metalness: 0.62,
  dialEmissiveIntensity: 0.0,
  dialLabel: 'ΔP BAR',
};
export const TACTILE_CHAINAGE_ATLAS_SPEC = {
  tactileHex: '#ddb01c',
  chainageText: 'CH 0+045 · EL +1,458M',
  roughness: 0.56,
  metalness: 0.14,
};

export function createTactileAndChainageAtlasTexture(seed = 2231) {
  const w = 256, h = 128, rng = _rng(seed);
  const map = _mkCanvasOrData(w, h, (c) => {
    // Left half (0..128): ANSI B77.1 safety-yellow truncated-dome tactile warning strip (weathered grip bumps, zero bloom!)
    _fr(c, TACTILE_CHAINAGE_ATLAS_SPEC.tactileHex, 0, 0, 128, h);
    c.strokeStyle = '#9c7810'; c.lineWidth = 4; c.strokeRect(2, 2, 124, h - 4);
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 5; col += 1) {
        const cx = 14 + col * 25, cy = 17 + row * 31;
        c.fillStyle = 'rgba(42,32,8,0.46)'; c.beginPath(); c.arc(cx + 1.4, cy + 2.0, 6.2, 0, 6.283); c.fill();
        c.fillStyle = '#c89c14'; c.beginPath(); c.arc(cx, cy, 5.8, 0, 6.283); c.fill();
        c.fillStyle = '#f2cc4a'; c.beginPath(); c.arc(cx - 1.0, cy - 1.2, 3.6, 0, 6.283); c.fill();
      }
    }
    c.fillStyle = 'rgba(30,26,18,0.16)';
    for (let k = 0; k < 14; k += 1) c.fillRect(4 + rng() * 116, 4 + rng() * 118, 6 + rng() * 8, 2);
    // Right half (128..256): Molded cast-iron tunnel chainage & elevation marker plaque ("CH 0+045 · EL +1,458M")
    _fr(c, '#1e252c', 128, 0, 128, h);
    c.strokeStyle = '#6e7a86'; c.lineWidth = 4; c.strokeRect(133, 8, 118, 112);
    c.strokeStyle = '#3a444e'; c.lineWidth = 1.5; c.strokeRect(138, 13, 108, 102);
    for (const [bx, by] of [[143, 19], [241, 19], [143, 109], [241, 109]]) {
      c.fillStyle = '#5a6672'; c.beginPath(); c.arc(bx, by, 3.2, 0, 6.283); c.fill();
    }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#8d99a6'; c.font = `700 8.5px ${_MF}`;
    c.fillText('HELIOS-07 · TUNNEL', 192, 32);
    c.fillStyle = '#d8dfe6'; c.font = `900 10px ${_MF}`;
    c.fillText(TACTILE_CHAINAGE_ATLAS_SPEC.chainageText, 192, 64);
    c.fillStyle = '#9aa6b2'; c.font = `700 8px ${_MF}`;
    c.fillText('CHAINAGE · ELEVATION', 192, 96);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, left = x < 128;
      d[i] = left ? 221 : 30; d[i + 1] = left ? 176 : 37; d[i + 2] = left ? 28 : 44; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: w, height: h, ...TACTILE_CHAINAGE_ATLAS_SPEC };
}

// =========================================================================
// R30 PILLAR 1: 1986 SMOKED-ACRYLIC RED 7-SEGMENT LED GRID TELEMETRY DISPLAY
// & WEATHERED CAST-BRONZE SURVEY BENCHMARK / SAFETY-TAG SPLIT ATLAS!
// =========================================================================
export const CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC = {
  headerText: 'HELIOS-07 · GRID TELEMETRY · 电网遥测',
  color: 0x0a0d12,
  roughness: 0.96,
  metalness: 0.0,
  envMapIntensity: 0.05,
  maxEmissiveIntensity: 0.62,
  onlineEmissiveIntensity: 0.60,
  degradedEmissiveIntensity: 0.56,
  standbyEmissiveIntensity: 0.52,
};

const _SEG7 = {
  '0': 0x3f, '1': 0x06, '2': 0x5b, '3': 0x4f, '4': 0x66,
  '5': 0x6d, '6': 0x7d, '7': 0x07, '8': 0x7f, '9': 0x6f,
};

function _draw7SegStr(ctx, str, x, y, dw, dh, litCol, dimCol) {
  const t = _max(2, Math.round(dw * 0.20)), hh = dh * 0.5;
  let cx = x;
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (ch === '.') {
      _fr(ctx, litCol, cx + 1, y + dh - t, t + 1, t);
      cx += t + 5;
      continue;
    }
    const mask = _SEG7[ch] || 0;
    const segs = [
      [cx + t, y, dw - t * 2, t],
      [cx + dw - t, y + t, t, hh - t * 1.4],
      [cx + dw - t, y + hh + t * 0.4, t, hh - t * 1.4],
      [cx + t, y + dh - t, dw - t * 2, t],
      [cx, y + hh + t * 0.4, t, hh - t * 1.4],
      [cx, y + t, t, hh - t * 1.4],
      [cx + t, y + hh - t * 0.5, dw - t * 2, t],
    ];
    for (let b = 0; b < 7; b += 1) {
      ctx.fillStyle = (mask & (1 << b)) ? litCol : dimCol;
      const s = segs[b];
      ctx.fillRect(s[0], s[1], s[2], s[3]);
    }
    cx += dw + 6;
  }
}

export function createControlGridScoreboardDisplay(seed = 2243) {
  const w = 512, h = 96, rng = _rng(seed);
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  let lastKey = '';
  let lastState = null;

  function update(status, bArg) {
    let aCut = false, bCut = false;
    if (typeof status === 'boolean') {
      aCut = status; bCut = Boolean(bArg);
    } else if (status && typeof status === 'object') {
      aCut = 'busAEnergized' in status ? !status.busAEnergized : Boolean(status.powerACut ?? status.aCut ?? status.A);
      bCut = 'busBEnergized' in status ? !status.busBEnergized : Boolean(status.powerBCut ?? status.bCut ?? status.B);
    }
    const aOn = !aCut, bOn = !bCut;
    const onlineCnt = (aOn ? 1 : 0) + (bOn ? 1 : 0);
    const key = `${aOn}_${bOn}`;
    if (key === lastKey && lastState) return lastState;
    lastKey = key;

    const freq = onlineCnt === 2 ? '50.00 Hz' : onlineCnt === 1 ? '49.84 Hz' : '00.00 Hz';
    const voltage = onlineCnt === 2 ? '114.8 kV' : onlineCnt === 1 ? '57.4 kV' : '00.0 kV';
    const power = onlineCnt === 2 ? '42.6 MW' : onlineCnt === 1 ? '21.3 MW' : '00.0 MW';
    const busA = aOn ? 'ONLINE' : onlineCnt === 0 ? 'OFFLINE' : 'TRIP';
    const busB = bOn ? 'ONLINE' : onlineCnt === 0 ? 'OFFLINE' : 'TRIP';
    const mode = onlineCnt === 2 ? 'ONLINE' : onlineCnt === 1 ? 'DEGRADED' : 'AUX BATTERY';
    const emissiveIntensity = onlineCnt === 2
      ? CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC.onlineEmissiveIntensity
      : onlineCnt === 1
        ? CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC.degradedEmissiveIntensity
        : CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC.standbyEmissiveIntensity;
    lastState = { freq, voltage, power, busA, busB, mode, aOnline: aOn, bOnline: bOn, onlineCount: onlineCnt, emissiveIntensity };

    // 1. Deep smoked anti-glare acrylic fascia + matte dark brushed-aluminum 1986 header strip (zero white washout!)
    _fr(ctx, '#080a0d', 0, 0, w, h);
    const hg = ctx.createLinearGradient(0, 0, 0, 22);
    hg.addColorStop(0, '#3a434d'); hg.addColorStop(0.5, '#2b323b'); hg.addColorStop(1, '#20262d');
    _fr(ctx, hg, 4, 3, w - 8, 19);
    ctx.strokeStyle = '#4e5a66'; ctx.lineWidth = 1.2; ctx.strokeRect(4, 3, w - 8, 19);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = '#cfd8e2'; ctx.font = '900 10.5px ui-monospace,"PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC.headerText, 12, 13);
    ctx.textAlign = 'right';
    ctx.fillStyle = onlineCnt === 0 ? '#e6584e' : '#9eb2c4';
    ctx.font = `800 9.5px ${_MF}`;
    ctx.fillText(onlineCnt === 0 ? 'AUX BATTERY' : 'SCADA-86', w - 12, 13);

    // 2. Three recessed smoked-acrylic numeric LED wells with high-contrast deep-red 7-segment digits!
    const litRed = onlineCnt === 0 ? '#d83228' : '#f22c22';
    const dimRed = '#1c0708';
    const wells = [
      [10, 136, freq.split(' ')[0], 'Hz', 'FREQ'],
      [154, 136, voltage.split(' ')[0], 'kV', 'BUS-V'],
      [298, 118, power.split(' ')[0], 'MW', 'LOAD'],
    ];
    for (const [wx, ww, numStr, unit, lbl] of wells) {
      _fr(ctx, '#040507', wx, 28, ww, 60);
      ctx.strokeStyle = '#2a323b'; ctx.lineWidth = 1.5; ctx.strokeRect(wx, 28, ww, 60);
      ctx.textAlign = 'left'; ctx.fillStyle = '#8b98a6'; ctx.font = `700 8.5px ${_MF}`;
      ctx.fillText(lbl, wx + 6, 37);
      _draw7SegStr(ctx, numStr, wx + 7, 45, 16, 34, litRed, dimRed);
      ctx.textAlign = 'right'; ctx.fillStyle = onlineCnt === 0 ? '#c44c44' : '#e25a50';
      ctx.font = `800 11px ${_MF}`;
      ctx.fillText(unit, wx + ww - 5, 72);
    }

    // 3. Right-side BUS-A / BUS-B status indicator pills (amber-green ONLINE vs crisp standby red TRIP / OFFLINE)
    const pills = [
      [424, 28, 'BUS-A', busA, aOn],
      [424, 60, 'BUS-B', busB, bOn],
    ];
    for (const [px, py, code, stLbl, on] of pills) {
      _fr(ctx, on ? '#142618' : '#1e0b0d', px, py, 80, 27);
      ctx.strokeStyle = on ? '#82b862' : '#962e28'; ctx.lineWidth = 1.5; ctx.strokeRect(px, py, 80, 27);
      ctx.fillStyle = on ? '#c6d85a' : '#d63a30';
      ctx.beginPath(); ctx.arc(px + 10, py + 13.5, 4, 0, 6.283); ctx.fill();
      ctx.textAlign = 'left'; ctx.fillStyle = on ? '#dce8bc' : '#e07a72';
      ctx.font = `800 9px ${_MF}`; ctx.fillText(code, px + 18, py + 9);
      ctx.fillStyle = on ? '#9cd278' : '#d44c44';
      ctx.font = `700 8.5px ${_MF}`; ctx.fillText(stLbl, px + 18, py + 20);
    }
    // Subtle smoked-acrylic dust micro-streaks (zero bloom, matte reflection sheen)
    ctx.fillStyle = 'rgba(200,214,228,0.03)';
    for (let s = 0; s < 10; s += 1) ctx.fillRect(8 + rng() * (w - 16), 24 + rng() * 64, 18, 1.5);

    texture.needsUpdate = true;
    return lastState;
  }

  update(false, false);
  return {
    texture,
    update,
    getState: () => lastState,
    width: w,
    height: h,
    headerText: CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC.headerText,
    materialSpec: CONTROL_GRID_SCOREBOARD_MATERIAL_SPEC,
  };
}

export const DAM_SURVEY_BENCHMARK_MATERIAL_SPEC = {
  roughness: 0.36,
  metalness: 0.84,
  emissiveIntensity: 0.0,
  elevationText: 'EL +1,472.00M',
  benchmarkCode: 'BM-07',
  medallionTitle: 'HELIOS HYDROELECTRIC · BM-07',
  nameplateText: 'BM-07 · EL +1,472.00M',
  safetyTagText: 'SPILLWAY EDGE · 注意临水',
};

export function createDamSurveyBenchmarkTexture(seed = 2251) {
  const w = 256, h = 128, rng = _rng(seed);
  const map = _mkCanvasOrData(w, h, (c) => {
    // Left half (0..128, 0..128): Weathered patinated cast-bronze circular elevation survey medallion!
    const bg = c.createRadialGradient(64, 64, 8, 64, 64, 62);
    bg.addColorStop(0, '#9e7c44'); bg.addColorStop(0.68, '#7d6134'); bg.addColorStop(1, '#4c3e26');
    _fr(c, bg, 0, 0, 128, h);
    // Verdigris patina ring nestled inside engraved medallion groove & outer bevel
    c.strokeStyle = 'rgba(72,126,108,0.58)'; c.lineWidth = 5;
    c.beginPath(); c.arc(64, 64, 56, 0, 6.283); c.stroke();
    c.strokeStyle = '#c4a058'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(64, 64, 59, 0, 6.283); c.stroke();
    c.strokeStyle = '#3a2d1b'; c.lineWidth = 2;
    c.beginPath(); c.arc(64, 64, 49, 0, 6.283); c.stroke();
    // 3 perimeter anchor notches at 120 deg intervals
    for (let ni = 0; ni < 3; ni += 1) {
      const a = ni * 2.0944 - 1.5708;
      c.fillStyle = '#344c42';
      c.beginPath(); c.arc(64 + Math.cos(a) * 55, 64 + Math.sin(a) * 55, 3.8, 0, 6.283); c.fill();
    }
    // Centered precision survey benchmark triangle-in-circle crosshair!
    c.strokeStyle = '#2d2214'; c.lineWidth = 2;
    c.beginPath(); c.arc(64, 64, 15, 0, 6.283); c.stroke();
    c.beginPath(); c.moveTo(64, 52); c.lineTo(75, 72); c.lineTo(53, 72); c.closePath(); c.stroke();
    c.strokeStyle = '#d4b46c'; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(42, 64); c.lineTo(86, 64); c.moveTo(64, 42); c.lineTo(64, 86); c.stroke();
    c.fillStyle = '#4e7e6c'; c.beginPath(); c.arc(64, 64, 2.2, 0, 6.283); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#e2c57e'; c.font = `900 7.6px ${_MF}`;
    c.fillText('HELIOS HYDROELECTRIC', 64, 26);
    c.fillStyle = '#d4b26a'; c.font = `900 9.5px ${_MF}`;
    c.fillText('BM-07', 64, 37);
    c.fillStyle = '#ecd08c'; c.font = `900 9.5px ${_MF}`;
    c.fillText(DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.elevationText, 64, 96);
    c.fillStyle = 'rgba(72,126,108,0.28)';
    for (let p = 0; p < 16; p += 1) c.fillRect(14 + rng() * 100, 14 + rng() * 100, 3 + rng() * 4, 2);

    // Right-top (128..256, 0..64): Etched brass vertical monument nameplate ("BM-07 · EL +1,472.00M")
    _fr(c, '#5c4828', 128, 0, 128, 64);
    _fr(c, '#9e7d44', 133, 5, 118, 54);
    c.strokeStyle = '#364d44'; c.lineWidth = 2.5; c.strokeRect(133, 5, 118, 54);
    c.fillStyle = '#1f180e'; c.font = `900 8.5px ${_MF}`;
    c.fillText('SURVEY BENCHMARK', 192, 19);
    c.fillStyle = '#120e08'; c.font = `900 10.5px ${_MF}`;
    c.fillText(DAM_SURVEY_BENCHMARK_MATERIAL_SPEC.nameplateText, 192, 36);
    c.fillStyle = '#31443a'; c.font = `700 7.5px ${_MF}`;
    c.fillText('HELIOS-07 DAM CREST', 192, 50);

    // Right-bottom (128..256, 64..128): High-contrast yellow/black aluminum hanging tag ("SPILLWAY EDGE · 注意临水")
    _fr(c, '#d8aa1e', 128, 64, 128, 64);
    _fr(c, '#14191f', 132, 68, 120, 20);
    c.strokeStyle = '#14191f'; c.lineWidth = 3; c.strokeRect(130, 66, 124, 60);
    c.fillStyle = '#f0c438'; c.font = `900 9.5px ${_MF}`;
    c.fillText('SPILLWAY EDGE', 192, 78);
    c.fillStyle = '#12161c'; c.font = '900 18px "PingFang SC","Microsoft YaHei",sans-serif';
    c.fillText('注意临水', 192, 105);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      if (x < 128) { d[i] = 148; d[i + 1] = 118; d[i + 2] = 64; d[i + 3] = 255; }
      else if (y < 64) { d[i] = 158; d[i + 1] = 125; d[i + 2] = 68; d[i + 3] = 255; }
      else { d[i] = 216; d[i + 1] = 170; d[i + 2] = 30; d[i + 3] = 255; }
    }
  }, 4);
  return { map, width: w, height: h, ...DAM_SURVEY_BENCHMARK_MATERIAL_SPEC, materialSpec: DAM_SURVEY_BENCHMARK_MATERIAL_SPEC };
}

// =========================================================================
// R31 PILLAR 1: NFPA 15 DELUGE PIPE / BRASS HVWS NOZZLE PBR SPEC & ASME SEC VIII
// PRESSURE VESSEL NAMEPLATE + 0–200 PSI GAUGE FACE ATLAS (emissiveIntensity: 0!)
// =========================================================================
export const DELUGE_RING_MATERIAL_SPEC = {
  galvColor: 0x7c8a96,
  galvRoughness: 0.44,
  galvMetalness: 0.78,
  brassColor: 0xb89242,
  brassRoughness: 0.34,
  brassMetalness: 0.86,
  redValveColor: 0xb8241e,
  redValveRoughness: 0.44,
  redValveMetalness: 0.22,
};

export const AIR_RECEIVER_PLATE_MATERIAL_SPEC = {
  titleText: 'HELIOS-07 · ASME SEC VIII',
  mawpText: 'MAWP 175 PSI · 12 BAR',
  vesselText: 'AIR RECEIVER · 储气罐',
  asmeStamp: 'U',
  gaugeRangeText: '0–200 PSI',
  gaugeNominalPsi: 125,
  gaugeRedArcStartPsi: 160,
  vesselColor: 0x2b556b,
  vesselRoughness: 0.42,
  vesselMetalness: 0.32,
  roughness: 0.44,
  metalness: 0.34,
  emissiveIntensity: 0.0,
};

export function createAirReceiverPlateTexture(seed = 2261) {
  const w = 256, h = 256, rng = _rng(seed), MS = AIR_RECEIVER_PLATE_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const ac = (x, y, r, f, s, lw = 2, a0 = 0, a1 = 6.283) => {
      c.beginPath(); c.arc(x, y, r, a0, a1);
      if (f) { c.fillStyle = f; c.fill(); }
      if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); }
    };
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    // Top half (0..256, 0..128): Brushed-metal ASME Section VIII "U" Code Vessel Nameplate (emissiveIntensity: 0)
    const pg = c.createLinearGradient(0, 0, 0, 128);
    pg.addColorStop(0, '#a6b2be'); pg.addColorStop(0.5, '#8c99a6'); pg.addColorStop(1, '#7a8794');
    _fr(c, pg, 0, 0, w, 128);
    c.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 4; y < 124; y += 3) c.fillRect(6, y, w - 12, 1);
    c.fillStyle = 'rgba(18,24,30,0.08)';
    for (let s = 0; s < 14; s += 1) c.fillRect(8 + rng() * 220, 8 + rng() * 110, 16 + rng() * 24, 1.5);
    c.strokeStyle = '#242d36'; c.lineWidth = 4; c.strokeRect(5, 5, w - 10, 118);
    c.strokeStyle = '#d4dde6'; c.lineWidth = 1.2; c.strokeRect(9, 9, w - 18, 110);
    for (const [rx, ry] of [[15, 15], [241, 15], [15, 113], [241, 113]]) {
      ac(rx, ry, 3.6, '#36414c'); ac(rx - 0.8, ry - 0.8, 1.6, '#c4cfd9');
    }
    for (const [ox, oy] of [[38, 52], [30, 64], [46, 64], [38, 74]]) ac(ox, oy, 9, 0, '#182028', 2.2);
    ac(38, 63, 12, '#9aa6b2');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    tx(MS.asmeStamp, 38, 64, '#141a20', `900 17px ${_MF}`);
    tx(MS.titleText, 148, 32, '#12181f', `900 12px ${_MF}`);
    _fr(c, '#2c3742', 64, 45, 174, 1.5);
    tx(MS.mawpText, 148, 66, '#141b22', `900 13px ${_MF}`);
    tx(MS.vesselText, 148, 96, '#1e2730', '900 13.5px ui-monospace,"PingFang SC","Microsoft YaHei",sans-serif');
    // Bottom half (0..256, 128..256): Matte white-dial 0–200 PSI gauge + red 160–200 arc + 125 PSI needle!
    _fr(c, '#1c232b', 0, 128, w, 128);
    const gx = 128, gy = 192, gr = 58, p2a = (p) => 2.3562 + (p / 200) * 4.7124;
    ac(gx, gy, gr + 4, '#2d3742'); ac(gx, gy, gr, '#e6eaee', '#36414c', 2);
    ac(gx, gy, gr - 9, 0, '#c62822', 6.5, p2a(160), p2a(200));
    for (let p = 0; p <= 200; p += 10) {
      const a = p2a(p), mj = p % 40 === 0, r0 = gr - (mj ? 15 : 10), ca = Math.cos(a), sa = Math.sin(a);
      c.strokeStyle = p >= 160 ? '#b2201c' : '#1b222a'; c.lineWidth = mj ? 2.2 : 1.1;
      c.beginPath(); c.moveTo(gx + ca * r0, gy + sa * r0); c.lineTo(gx + ca * 54, gy + sa * 54); c.stroke();
      if (mj) tx(String(p), gx + ca * 34, gy + sa * 34, p >= 160 ? '#a81e1a' : '#182028', `800 9px ${_MF}`);
    }
    tx('PSI', gx, gy + 22, '#25303b', `900 9.5px ${_MF}`);
    tx('0–200 · ASME', gx, gy + 34, '#5a6672', `700 7.5px ${_MF}`);
    const na = p2a(MS.gaugeNominalPsi), nca = Math.cos(na), nsa = Math.sin(na);
    c.strokeStyle = '#14191f'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(gx - nca * 11, gy - nsa * 11); c.lineTo(gx + nca * 45, gy + nsa * 45); c.stroke();
    ac(gx, gy, 5.2, '#b89242'); ac(gx, gy, 2.2, '#1a2128');
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, top = y >= 128;
      d[i] = top ? 150 : 230; d[i + 1] = top ? 162 : 234; d[i + 2] = top ? 174 : 238; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: w, height: h, ...MS, materialSpec: MS };
}

// =========================================================================
// R32 PILLAR 1: INDUSTRIAL ALARM GONG ENAMEL, BRUSHED 316SS DAVIT, MATTE
// GREEN-BAR PRINTOUT & M-01A BUFFER-TUBE NUMBERED INDEX PBR SPECS (0 bloom!)
// =========================================================================
export const ALARM_BELL_WASTEBASKET_MATERIAL_SPEC = {
  bellEnamelColor: 0xb8241e,
  bellEnamelRoughness: 0.44,
  bellEnamelMetalness: 0.24,
  emtSteelColor: 0x7c8a96,
  emtSteelRoughness: 0.44,
  emtSteelMetalness: 0.78,
  wastebasketColor: 0x262d36,
  wastebasketRoughness: 0.56,
  wastebasketMetalness: 0.52,
  greenBarPaperColor: 0xd8ead9,
  greenBarPaperRoughness: 0.88,
  greenBarPaperMetalness: 0.0,
  greenBarPaperEmissiveIntensity: 0.0,
};

export const DAM_DAVIT_MATERIAL_SPEC = {
  ss316Color: 0xb6c0c8,
  ss316Roughness: 0.30,
  ss316Metalness: 0.88,
  darkSteelColor: 0x262d36,
  darkSteelRoughness: 0.46,
  darkSteelMetalness: 0.74,
  wireRopeColor: 0x1c2229,
  wireRopeRoughness: 0.52,
  wireRopeMetalness: 0.68,
  brassPinColor: 0xb89242,
  brassPinRoughness: 0.34,
  brassPinMetalness: 0.86,
};

export const BUFFER_TUBE_INDEX_MATERIAL_SPEC = {
  markColor: 0xbec7d0,
  roughness: 0.76,
  metalness: 0.08,
  emissiveIntensity: 0.0,
  indexMarks: ['1', '2', '3', '4', '5'],
};

export const WINDSOCK_STRIPE_MATERIAL_SPEC = {
  bandCount: 5, bandColors: ['#d6561e', '#d8dce0', '#d6561e', '#d8dce0', '#d6561e'],
  orangeHex: '#d6561e', whiteHex: '#d8dce0', roughness: 0.72, metalness: 0.04, emissiveIntensity: 0,
};

export function createWindsockStripeTexture(seed = 2273) {
  const w = 256, h = 128, rng = _rng(seed), MS = WINDSOCK_STRIPE_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const bh = h / 5, ln = (y, st, lw, ds) => {
      c.strokeStyle = st; c.lineWidth = lw; if (ds) c.setLineDash(ds);
      c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); if (ds) c.setLineDash([]);
    };
    for (let bi = 0; bi < 5; bi += 1) {
      const y0 = bi * bh;
      _fr(c, MS.bandColors[bi], 0, y0, w, Math.ceil(bh) + 1);
      c.fillStyle = bi & 1 ? 'rgba(30,42,54,.08)' : 'rgba(64,20,6,.09)';
      for (let s = 0; s < 16; s += 1) c.fillRect(rng() * w, y0 + rng() * bh, 8 + rng() * 24, 1.5);
      if (bi) { ln(y0, 'rgba(22,26,32,.48)', 1.6); ln(y0 + 2, 'rgba(230,236,242,.28)', 1, [4, 3]); }
    }
    const dg = c.createLinearGradient(0, 0, w, 0);
    dg.addColorStop(0, 'rgba(10,16,22,.24)'); dg.addColorStop(0.5, 'rgba(10,16,22,.04)'); dg.addColorStop(1, 'rgba(10,16,22,.24)');
    _fr(c, dg, 0, 0, w, h); ln(h - 5, 'rgba(20,24,30,.55)', 2.5);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0, o = Math.min(4, (y * 5 / h) | 0) & 1; x < w; x += 1) {
      const i = (y * w + x) * 4; d[i] = o ? 216 : 214; d[i + 1] = o ? 220 : 86; d[i + 2] = o ? 224 : 30; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: w, height: h, ...MS, materialSpec: MS };
}

export const DIVER_WATCH_BEZEL_SPEC = {
  minuteScaleTicks: 60, firstFifteenMinuteTicks: 15, hasTwelveOClockLumePip: true,
  lumePipColor: '#9ff8cf', bezelBgHex: '#151c24', bloomFree: true,
};

export function createDiverWatchDialTexture() {
  const sz = 256, h = 128, P2 = Math.PI * 2, HP = Math.PI * 0.5;
  const map = _mkCanvasOrData(sz, sz, (c) => {
    const dc = (x, y, r, f, s, lw = 2) => {
      c.beginPath(); c.arc(x, y, r, 0, P2);
      if (f) { c.fillStyle = f; c.fill(); }
      if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); }
    };
    const tk = (a, r0, r1, st, lw) => {
      c.strokeStyle = st; c.lineWidth = lw; c.beginPath();
      c.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0); c.lineTo(h + Math.cos(a) * r1, h + Math.sin(a) * r1); c.stroke();
    };
    dc(h, h, 126, '#151c24', '#364452');
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let m = 1; m < 60; m += 1) {
      const a = (m / 60) * P2 - HP, i15 = m <= 15, i5 = !(m % 5);
      if (!(m % 10)) { c.fillStyle = i15 ? '#d8e4ec' : '#9aa8b6'; c.font = `800 13px ${_MF}`; c.fillText(m, h + Math.cos(a) * 112, h + Math.sin(a) * 112); }
      else tk(a, i5 ? 104 : i15 ? 106 : 111, 121, i15 ? (i5 ? '#e4b856' : '#c8d4de') : (i5 ? '#b4c2ce' : '#647280'), i15 ? (i5 ? 3.2 : 2) : (i5 ? 2.4 : 1.1));
    }
    c.fillStyle = '#c4d0da'; c.beginPath(); c.moveTo(h, 25); c.lineTo(119, 6); c.lineTo(137, 6); c.fill();
    dc(h, 13, 4.2, '#9ff8cf'); dc(h, h, 98, '#0b1117', '#2c3844', 2.4);
    for (let t = 0; t < 12; t += 1) tk((t / 12) * P2 - HP, t % 3 ? 78 : 68, 90, t % 3 ? '#c6d6e0' : '#9ff8cf', t % 3 ? 3.4 : 7.5);
    c.fillStyle = '#8498aa'; c.font = `700 17px ${_MF}`; c.fillText('HELIOS', h, 88);
    c.fillStyle = '#eab547'; c.font = `700 14px ${_MF}`; c.fillText('02:17', h, 166);
    c.save(); c.lineCap = 'round'; c.shadowColor = 'rgba(130,248,196,.48)'; c.shadowBlur = 5;
    tk(-HP + 2.28 * (Math.PI / 6), 0, 46, '#9ff8cf', 8); tk(-HP + 17 * (Math.PI / 30), 0, 68, '#c8ffe6', 5.5);
    c.restore();
    const sg = c.createLinearGradient(30, 30, 186, 178);
    sg.addColorStop(0, 'rgba(206,232,255,.26)'); sg.addColorStop(0.32, 'rgba(182,218,252,.12)'); sg.addColorStop(0.46, 'rgba(255,255,255,0)');
    dc(h, h, 96, sg);
  }, (d) => { for (let i = 0; i < sz * sz * 4; i += 4) { d[i] = 16; d[i + 1] = 24; d[i + 2] = 32; d[i + 3] = 255; } }, 4);
  return { map, width: sz, height: sz, ...DIVER_WATCH_BEZEL_SPEC };
}

export const HOT_STICK_RACK_MATERIAL_SPEC = {
  frpColor: 0xddb01c, frpRoughness: 0.42, frpMetalness: 0.12,
  clampColor: 0xb2bcc4, clampRoughness: 0.34, clampMetalness: 0.84,
  copperColor: 0xb86b3a, copperRoughness: 0.36, copperMetalness: 0.82,
  galvColor: 0x7c8a96, galvRoughness: 0.46, galvMetalness: 0.78,
  gripColor: 0x161b22, gripRoughness: 0.86, gripMetalness: 0.06,
  emissiveIntensity: 0,
};

export const WORKLIGHT_TRIPOD_MATERIAL_SPEC = {
  yellowColor: 0xd8a81a, yellowRoughness: 0.48, yellowMetalness: 0.24,
  cageColor: 0x1b2028, cageRoughness: 0.62, cageMetalness: 0.48,
  rubberColor: 0x161b21, rubberRoughness: 0.86, rubberMetalness: 0.06,
  lensColor: 0x262420, lensLiveColor: 0xffe4b8, lensEmissive: 0xffd18c,
  lensLiveEmissiveIntensity: 0.56, lensCutEmissiveIntensity: 0.0,
  lensRoughness: 0.18, lensMetalness: 0.10,
};

export const CORNERSTONE_SAFETY_CAN_MATERIAL_SPEC = {
  plaqueTitle: 'HELIOS HYDROELECTRIC FACILITY',
  plaqueSubtitle: 'SECTOR 07 · EST. 1986',
  plaqueElevation: 'ELEVATION +1,472M · ALPINE HYDRO',
  plaqueFieldHex: '#2a2219',
  bronzeColor: 0x9c783f, roughness: 0.36, metalness: 0.84, emissiveIntensity: 0,
  safetyLabelTitle: 'OILY WASTE · 含油废棉纱',
  safetyLabelSubtitle: 'KEEP LID CLOSED / 自闭防火盖',
  canRedColor: 0xa8221c, canRedRoughness: 0.46, canRedMetalness: 0.30,
  galvColor: 0x7c8a96, darkSteelColor: 0x262d36,
};

export function createCornerstoneAndSafetyCanTexture(seed = 2281) {
  const w = 256, h = 256, rng = _rng(seed), MS = CORNERSTONE_SAFETY_CAN_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    // Top (0..128): 1986 Cast-Bronze Dedication Cornerstone Plaque (emissiveIntensity: 0)
    _fr(c, MS.plaqueFieldHex, 0, 0, w, 128);
    for (let i = 0; i < 160; i += 1) {
      c.fillStyle = i & 1 ? 'rgba(206,172,108,.09)' : 'rgba(12,9,5,.18)';
      c.fillRect(6 + rng() * (w - 12), 6 + rng() * 116, 2, 2);
    }
    const pg = c.createRadialGradient(128, 64, 34, 128, 64, 150);
    pg.addColorStop(0, 'rgba(0,0,0,0)'); pg.addColorStop(1, 'rgba(14,18,14,.38)');
    _fr(c, pg, 0, 0, w, 128);
    c.strokeStyle = '#c49d58'; c.lineWidth = 5; c.strokeRect(4, 4, w - 8, 120);
    c.strokeStyle = '#755624'; c.lineWidth = 1.5; c.strokeRect(9, 9, w - 18, 110);
    c.strokeStyle = '#d4b16c'; c.lineWidth = 1.6; c.strokeRect(12, 12, w - 24, 104);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const sf = 'Georgia,"Times New Roman",serif';
    tx(MS.plaqueTitle, 128, 35, '#15100a', `700 11.5px ${sf}`);
    tx(MS.plaqueTitle, 128, 34, '#d8b672', `700 11.5px ${sf}`);
    _fr(c, '#b9934f', 32, 49, w - 64, 1.5);
    tx(MS.plaqueSubtitle, 128, 68, '#15100a', `700 12.5px ${sf}`);
    tx(MS.plaqueSubtitle, 128, 67, '#e2c482', `700 12.5px ${sf}`);
    tx(MS.plaqueElevation, 128, 97, '#15100a', `600 9.5px ${sf}`);
    tx(MS.plaqueElevation, 128, 96, '#c7a460', `600 9.5px ${sf}`);
    // Bottom (128..256): OSHA Safety Label for Zone B Oily-Waste Rag Can (emissiveIntensity: 0)
    _fr(c, '#9c1e18', 0, 128, w, 128);
    c.fillStyle = 'rgba(20,8,6,.12)';
    for (let i = 0; i < 14; i += 1) c.fillRect(8 + rng() * 210, 162 + rng() * 62, 16 + rng() * 24, 1.5);
    for (const by of [134, 228]) {
      _fr(c, '#e0b224', 8, by, w - 16, 20);
      c.fillStyle = '#14181e';
      for (let sx = 12; sx < w - 12; sx += 24) {
        c.beginPath(); c.moveTo(sx, by + 20); c.lineTo(sx + 10, by); c.lineTo(sx + 19, by); c.lineTo(sx + 9, by + 20); c.fill();
      }
      c.strokeStyle = '#14181e'; c.lineWidth = 2; c.strokeRect(8, by, w - 16, 20);
    }
    const cf = 'ui-monospace,"PingFang SC","Microsoft YaHei",sans-serif';
    tx(MS.safetyLabelTitle, 128, 179, '#f6efe0', `900 14.5px ${cf}`);
    tx(MS.safetyLabelSubtitle, 128, 208, '#f0cc5c', `800 11px ${cf}`);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, top = y >= 128;
      d[i] = top ? 42 : 168; d[i + 1] = top ? 34 : 34; d[i + 2] = top ? 25 : 28; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: w, height: h, ...MS, materialSpec: MS };
}

export const GROUND_PIT_LOGBOOK_MATERIAL_SPEC = {
  pitTitle: 'GROUND · 接地井', hasEarthSymbol: true,
  roughness: 0.62, metalness: 0.72, emissiveIntensity: 0,
  logbookTitle: 'HELIOS-07 · SHIFT LOG', logbookSubtitle: '1986 · SECTOR 07 OPS',
  logbookRoughness: 0.88, logbookMetalness: 0, logbookEmissiveIntensity: 0,
  ironColor: 0x323a42, concreteColor: 0x6e767e, copperColor: 0xb86b3a,
  bakeliteColor: 0x262d36, clothRedColor: 0x7c201e, brassColor: 0xb89242,
};

export function createGroundPitAndLogbookTexture(seed = 2291) {
  const w = 256, h = 256, rng = _rng(seed), MS = GROUND_PIT_LOGBOOK_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    _fr(c, '#2d343c', 0, 0, w, 128);
    const rg = c.createRadialGradient(128, 64, 42, 128, 64, 148);
    rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, 'rgba(138,144,132,.22)');
    _fr(c, rg, 0, 0, w, 128);
    c.strokeStyle = 'rgba(168,180,192,.18)'; c.lineWidth = 1.6;
    for (let gy = 14; gy <= 114; gy += 16) for (let gx = 16; gx <= 240; gx += 18) {
      if (gx > 52 && gx < 204 && gy > 24 && gy < 106) continue;
      c.beginPath(); c.moveTo(gx - 5, gy); c.lineTo(gx, gy - 3); c.lineTo(gx + 5, gy); c.lineTo(gx, gy + 3); c.closePath(); c.stroke();
    }
    for (let i = 0; i < 90; i += 1) { c.fillStyle = i & 1 ? 'rgba(182,190,196,.09)' : 'rgba(10,14,18,.22)'; c.fillRect(6 + rng() * 244, 6 + rng() * 116, 2, 2); }
    c.strokeStyle = '#4c5662'; c.lineWidth = 4; c.strokeRect(4, 4, 248, 120);
    c.strokeStyle = '#181e24'; c.lineWidth = 2; c.strokeRect(9, 9, 238, 110);
    for (const sx of [16, 232]) _fr(c, '#10151b', sx, 50, 8, 28);
    c.strokeStyle = '#aeb8c2'; c.lineWidth = 3.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(128, 22); c.lineTo(128, 45); c.moveTo(106, 45); c.lineTo(150, 45); c.moveTo(114, 53); c.lineTo(142, 53); c.moveTo(122, 61); c.lineTo(134, 61); c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const cf = 'ui-monospace,"PingFang SC","Microsoft YaHei",sans-serif';
    tx(MS.pitTitle, 128, 92, '#14191f', `900 17px ${cf}`);
    tx(MS.pitTitle, 128, 90.5, '#bcc6d0', `900 17px ${cf}`);
    _fr(c, '#1c2128', 0, 128, w, 128); _fr(c, '#7a1e1c', 0, 128, 30, 128);
    c.strokeStyle = '#381010'; c.lineWidth = 1.5; c.setLineDash([4, 3]);
    c.beginPath(); c.moveTo(27, 132); c.lineTo(27, 252); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#7a1e1c';
    for (const [cx, cy, dx, dy] of [[w, 128, -28, 28], [w, 256, -28, -28]]) { c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + dx, cy); c.lineTo(cx, cy + dy); c.closePath(); c.fill(); }
    _fr(c, '#d6d1c4', 44, 144, 184, 96); c.strokeStyle = '#2c3540'; c.lineWidth = 1.5; c.strokeRect(46, 146, 180, 92);
    c.strokeStyle = 'rgba(72,102,138,.28)'; c.lineWidth = 1;
    for (let ly = 186; ly <= 232; ly += 10) { c.beginPath(); c.moveTo(50, ly); c.lineTo(222, ly); c.stroke(); }
    c.strokeStyle = 'rgba(154,48,44,.38)'; c.beginPath(); c.moveTo(64, 178); c.lineTo(64, 236); c.stroke();
    tx(MS.logbookTitle, 136, 160, '#182028', `900 12.5px ${_MF}`);
    tx(MS.logbookSubtitle, 136, 174, '#7a1e1c', `800 8.5px ${_MF}`);
    c.strokeStyle = 'rgba(28,54,104,.55)'; c.lineWidth = 1.2;
    for (let r = 0; r < 4; r += 1) {
      const y0 = 191 + r * 10; c.beginPath(); c.moveTo(70, y0);
      for (let x0 = 76; x0 < 208 - (r % 2) * 24; x0 += 8) c.lineTo(x0, y0 + (rng() - 0.5) * 3.2);
      c.stroke();
    }
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, t = y >= 128;
      d[i] = t ? 50 : 28; d[i + 1] = t ? 58 : 33; d[i + 2] = t ? 66 : 40; d[i + 3] = 255;
    }
  }, 4);
  return { map, width: w, height: h, ...MS, materialSpec: MS };
}

export const FDC_CAUTION_SIGN_MATERIAL_SPEC = {
  fdcTopArcText: 'AUTO SPKR', fdcBottomArcText: 'STANDPIPE', fdcCenterText: 'FDC · HELIOS-07',
  brassColor: 0xb28e42, darkBronzeColor: 0x3a2e1e, brassRoughness: 0.48, brassMetalness: 0.78, emissiveIntensity: 0,
  cautionHeader: 'CAUTION', cautionEn: 'WET DECK', cautionZh: '小心地滑',
  signYellowColor: 0xd8a91a, signYellowHex: '#d8a91a', signRoughness: 0.68, signMetalness: 0, signEmissiveIntensity: 0,
  darkPolymerColor: 0x1e242c, rubberFootColor: 0x14181e, steelColor: 0x9aa6b2, tetherColor: 0x2a313a,
};

const _fdcCautionTexCache = new Map();
export function createFdcAndCautionSignTexture(seed = 3701) {
  if (_fdcCautionTexCache.has(seed)) return _fdcCautionTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = FDC_CAUTION_SIGN_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const cx = 256, cy = 128, M = Math, P = M.PI, P2 = P * 2, F = (n) => `900 ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const ac = (x, y, r, f, s, lw = 2) => {
      c.beginPath(); c.arc(x, y, r, 0, P2);
      if (f) { c.fillStyle = f; c.fill(); }
      if (s) { c.strokeStyle = s; c.lineWidth = lw; c.stroke(); }
    };
    const arcTx = (s, r, a0, a1, fl, fn) => {
      c.font = fn; c.textAlign = 'center'; c.textBaseline = 'middle';
      for (let i = 0, n = M.max(1, s.length - 1); i < s.length; i += 1) {
        const a = a0 + (a1 - a0) * (i / n);
        c.save(); c.translate(cx + M.cos(a) * r, cy + M.sin(a) * r); c.rotate(a + (fl ? -P * 0.5 : P * 0.5));
        c.fillStyle = '#120d07'; c.fillText(s[i], 0, 1.5); c.fillStyle = '#dfbe70'; c.fillText(s[i], 0, 0); c.restore();
      }
    };
    _fr(c, '#231b12', 0, 0, w, 256);
    const rg = c.createRadialGradient(234, 106, 18, cx, cy, 124);
    rg.addColorStop(0, '#cfa95c'); rg.addColorStop(0.8, '#a68238'); rg.addColorStop(1, '#584119');
    ac(cx, cy, 122, rg); ac(cx, cy, 102, '#261e15', '#c8a65a', 3); ac(cx, cy, 62, 0, '#9b7934', 2.5);
    for (let i = 0; i < 200; i += 1) {
      const a = rng() * P2, rr = rng() * 116;
      c.fillStyle = i % 5 ? (i & 1 ? 'rgba(218,186,112,.09)' : 'rgba(12,9,5,.2)') : 'rgba(66,102,84,.22)';
      c.fillRect(cx + M.cos(a) * rr, cy + M.sin(a) * rr, 2.2, 2.2);
    }
    for (let i = 0; i < 4; i += 1) {
      const a = P * (0.25 + i * 0.5), hx = cx + M.cos(a) * 111, hy = cy + M.sin(a) * 111;
      ac(hx, hy, 11, 'rgba(58,92,74,.26)'); ac(hx, hy, 5.5, '#14100b');
    }
    arcTx(MS.fdcTopArcText, 83, -P * 0.78, -P * 0.22, 0, F(18));
    arcTx(MS.fdcBottomArcText, 84, P * 0.78, P * 0.22, 1, F(17));
    _fr(c, '#2d2318', 184, 111, 144, 34); c.strokeStyle = '#b99648'; c.lineWidth = 1.6; c.strokeRect(184, 111, 144, 34);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    tx(MS.fdcCenterText, cx, 129.5, '#120d07', F(15)); tx(MS.fdcCenterText, cx, cy, '#e6ca80', F(15));

    _fr(c, MS.signYellowHex, 0, 256, w, 256);
    for (let i = 0; i < 55; i += 1) {
      c.fillStyle = i & 1 ? 'rgba(32,26,12,.06)' : 'rgba(255,246,196,.06)';
      c.fillRect(10 + rng() * 492, 262 + rng() * 240, 2.5, 14 + rng() * 26);
    }
    c.strokeStyle = '#15181d'; c.lineWidth = 6; c.strokeRect(18, 266, 476, 236);
    _fr(c, '#15181d', 24, 272, 464, 48); tx(MS.cautionHeader, cx, 297, '#e4b722', F(32));
    c.beginPath(); c.moveTo(cx, 330); c.lineTo(322, 424); c.lineTo(190, 424); c.closePath();
    c.fillStyle = '#e0b220'; c.fill(); c.lineWidth = 8; c.lineJoin = 'round'; c.stroke();
    ac(268, 358, 7.5, '#15181d'); c.lineCap = 'round'; c.lineWidth = 6.5; c.beginPath();
    for (const [x0, y0, x1, y1] of [[264, 368, 252, 392], [260, 375, 280, 381], [260, 375, 240, 374], [252, 392, 232, 405], [252, 392, 272, 408]]) {
      c.moveTo(x0, y0); c.lineTo(x1, y1);
    }
    c.stroke(); c.lineWidth = 3.5; c.beginPath(); c.moveTo(216, 414); c.lineTo(296, 414); c.stroke();
    tx(MS.cautionEn, cx, 450, '#14171c', F(28));
    tx(MS.cautionZh, cx, 482, '#14171c', '900 24px ui-monospace,"PingFang SC","Microsoft YaHei",sans-serif');
    const gr = c.createLinearGradient(0, 466, 0, 512); gr.addColorStop(0, 'rgba(24,26,28,0)'); gr.addColorStop(1, 'rgba(24,26,28,.34)');
    _fr(c, gr, 0, 466, w, 46);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, t = y >= 256;
      d[i] = t ? 178 : 216; d[i + 1] = t ? 142 : 169; d[i + 2] = t ? 66 : 26; d[i + 3] = 255;
    }
  }, 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _fdcCautionTexCache.set(seed, res);
  return res;
}

export const STAIR_SIGN_OIL_WEIR_MATERIAL_SPEC = {
  stairIdText: 'STAIR W-01', stairElevText: 'EL +4M → +10M',
  stairAccessText: 'DAM CREST ACCESS ↑', stairFacilityText: 'HELIOS-07 · SEC 07',
  chevronEnText: '↑ DAM CREST', chevronZhText: '坝顶撤离',
  weirTitleText: 'OIL CONTAINMENT DRAIN', weirSubtitleText: 'KEEP LOCKED · 含油排水阀井',
  lumeColorHex: '#c4d6b0', lumeEmissiveColor: 0x8ea878, lumeEmissiveIntensity: 0.14,
  lumeRoughness: 0.58, lumeMetalness: 0.08,
  steelColor: 0x9aa6b2, aluminumColor: 0x8b97a4,
  concreteColor: 0x6b737b, ironColor: 0x2d353d, brassColor: 0xb08b40,
  weirRoughness: 0.64, weirMetalness: 0.72, emissiveIntensity: 0,
};

const _stairOilWeirTexCache = new Map();
export function createStairSignAndOilWeirTexture(seed = 3801) {
  if (_stairOilWeirTexCache.has(seed)) return _stairOilWeirTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = STAIR_SIGN_OIL_WEIR_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const P2 = Math.PI * 2, cf = 'ui-monospace,"PingFang SC","Microsoft YaHei",sans-serif', F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    const dot = (x, y, r, f, s) => { c.beginPath(); c.arc(x, y, r, 0, P2); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = 1.2; c.stroke(); } };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    _fr(c, '#95a2ae', 0, 0, 256, 256);
    for (let i = 0; i < 90; i += 1) _fr(c, i & 1 ? 'rgba(235,244,252,.11)' : 'rgba(28,36,44,.1)', 0, rng() * 256, 256, 1.4);
    sr('#38424d', 4, 3, 3, 250, 250); _fr(c, MS.lumeColorHex, 20, 20, 216, 216); sr('#2c3540', 2.5, 20, 20, 216, 216);
    for (const sx of [11, 245]) for (const sy of [11, 245]) dot(sx, sy, 5, '#525d69', '#222830');
    _fr(c, '#151c24', 28, 30, 200, 38);
    tx(MS.stairIdText, 128, 50, MS.lumeColorHex, F(25));
    tx(MS.stairElevText, 128, 96, '#12181f', F(21, 800));
    _fr(c, '#2e3a32', 42, 118, 172, 2);
    tx(MS.stairAccessText, 128, 146, '#12181f', F(16));
    tx(MS.stairFacilityText, 128, 178, '#26322b', F(13, 700));
    for (let bx = 56; bx <= 200; bx += 12) for (const by of [204, 212]) if ((bx + by) % 5) dot(bx, by, 2.2, '#243028');
    _fr(c, '#8b97a4', 256, 0, 256, 256); sr('#2c3540', 4, 259, 3, 250, 250);
    _fr(c, MS.lumeColorHex, 272, 16, 224, 224); sr('#182028', 2.5, 272, 16, 224, 224);
    c.strokeStyle = '#12181f'; c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
    for (const cy of [72, 114]) { c.beginPath(); c.moveTo(324, cy + 28); c.lineTo(384, cy - 16); c.lineTo(444, cy + 28); c.stroke(); }
    tx(MS.chevronEnText, 384, 176, '#12181f', F(24)); tx(MS.chevronZhText, 384, 212, '#1a232b', `900 22px ${cf}`);
    _fr(c, '#2a3138', 0, 256, w, 256); c.strokeStyle = 'rgba(156,168,180,.18)'; c.lineWidth = 2;
    for (let gy = 274; gy <= 496; gy += 22) for (let gx = 20; gx <= 492; gx += 26) {
      if (gx > 78 && gx < 434 && gy > 322 && gy < 454) continue;
      c.beginPath(); c.moveTo(gx - 7, gy); c.lineTo(gx, gy - 4.5); c.lineTo(gx + 7, gy); c.lineTo(gx, gy + 4.5); c.closePath(); c.stroke();
    }
    for (let i = 0; i < 160; i += 1) _fr(c, i % 3 ? (i & 1 ? 'rgba(176,184,192,.09)' : 'rgba(10,14,18,.24)') : 'rgba(116,66,34,.24)', 8 + rng() * 496, 264 + rng() * 240, 2.5 + rng() * 4, 2.2);
    sr('#4c5660', 6, 8, 264, 496, 240); sr('#14191f', 3, 18, 274, 476, 220);
    _fr(c, '#222830', 76, 326, 360, 118); sr('#48525c', 2, 76, 326, 360, 118);
    tx(MS.weirTitleText, 256, 366, '#10141a', F(24)); tx(MS.weirTitleText, 256, 364, '#c8b66c', F(24));
    tx(MS.weirSubtitleText, 256, 412, '#10141a', `800 20px ${cf}`); tx(MS.weirSubtitleText, 256, 410, '#aeb6be', `800 20px ${cf}`);
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4, t = y >= 256;
      d[i] = t ? 196 : 45; d[i + 1] = t ? 214 : 53; d[i + 2] = t ? 176 : 61; d[i + 3] = 255;
    }
  }, 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _stairOilWeirTexCache.set(seed, res);
  return res;
}

export const KNOX_BOX_SPILLWAY_TAG_MATERIAL_SPEC = {
  knoxTitleText: 'KNOX-BOX', knoxSubText: 'FIRE DEPT. RAPID ENTRY', knoxFacilityText: 'HELIOS-07 · MASTER KEYS',
  bayTitleText: 'SPILLWAY BAY 01-02', baySpecsText: '40T SLUICE GATE HOIST · EL +1,472M', bayAssetText: 'HELIOS HYDRO · ASSET #HD-07-SB1',
  charcoalColor: 0x1d2228, stainlessColor: 0xa6b2be, galvColor: 0x82909e, copperColor: 0xb86f3e, slateColor: 0x24313d,
  knoxRoughness: 0.52, knoxMetalness: 0.62, bayRoughness: 0.62, bayMetalness: 0.72, emissiveIntensity: 0,
};

const _fillSplitRgba = (d, w, h, sy, t, b) => {
  for (let y = 0; y < h; y += 1) {
    const c = y >= sy ? t : b;
    for (let x = 0; x < w; x += 1) { const i = (y * w + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
  }
};

const _knoxSpillwayTexCache = new Map();
export function createKnoxBoxAndSpillwayTagTexture(seed = 3901) {
  if (_knoxSpillwayTexCache.has(seed)) return _knoxSpillwayTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = KNOX_BOX_SPILLWAY_TAG_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Top half (v in [0.50,1.00]): Knox-Box 3200 charcoal powder-coat steel face
    _fr(c, '#1d2228', 0, 0, w, 256);
    for (let i = 0; i < 160; i += 1) _fr(c, i & 1 ? 'rgba(205,214,224,.06)' : 'rgba(6,8,12,.22)', rng() * w, rng() * 250, 2.4, 2.4);
    sr('#0d1014', 10, 6, 6, 500, 244); sr('#3b444e', 3, 18, 18, 476, 220);
    _fr(c, '#7e2220', 34, 34, 444, 54); sr('#9eaab6', 2.5, 34, 34, 444, 54);
    tx(MS.knoxTitleText, 256, 61, '#dde3ea', F(34));
    tx(MS.knoxSubText, 256, 114, '#c4ccd6', F(19, 800));
    _fr(c, '#14191f', 42, 140, 232, 76); sr('#5a6572', 2, 42, 140, 232, 76);
    tx('UL LISTED · 3200', 158, 166, '#aeb8c2', F(16, 800));
    tx(MS.knoxFacilityText, 158, 196, '#8b96a2', F(13, 700));
    _fr(c, '#8d98a4', 302, 134, 162, 88); sr('#2b323a', 3, 302, 134, 162, 88);
    _fr(c, '#20262e', 368, 162, 30, 32);
    for (let i = 0; i < 24; i += 1) _fr(c, 'rgba(18,24,30,.12)', 20 + rng() * 472, 12 + rng() * 190, 2, 22 + rng() * 34);
    // Bottom half (v in [0.00,0.50]): Riveted Dam Spillway Bay Asset Plaque
    _fr(c, '#24313d', 0, 256, w, 256);
    for (let i = 0; i < 160; i += 1) _fr(c, i % 3 ? (i & 1 ? 'rgba(180,196,210,.07)' : 'rgba(12,16,22,.18)') : 'rgba(128,74,38,.18)', rng() * w, 260 + rng() * 246, 2.5, 16 + rng() * 28);
    sr('#909ea8', 5, 10, 266, 492, 236); sr('#131a22', 2.5, 20, 276, 472, 216);
    _fr(c, '#1b2630', 34, 308, 444, 62); sr('#6a7a88', 2, 34, 308, 444, 62);
    tx(MS.bayTitleText, 256, 339, '#dce4ec', F(34));
    tx(MS.baySpecsText, 256, 404, '#c8b674', F(19, 800));
    _fr(c, '#566674', 64, 428, 384, 2);
    tx(MS.bayAssetText, 256, 456, '#b4c0cc', F(17, 700));
    for (const rx of [36, 256, 476]) for (const ry of [284, 484]) {
      const rg = c.createRadialGradient(rx, ry, 4, rx, ry, 22);
      rg.addColorStop(0, 'rgba(124,62,28,.45)'); rg.addColorStop(1, 'rgba(124,62,28,0)');
      _fr(c, rg, rx - 22, ry - 22, 44, 44);
      c.fillStyle = '#6e7a86'; c.beginPath(); c.arc(rx, ry, 7, 0, Math.PI * 2); c.fill();
    }
  }, (d) => _fillSplitRgba(d, w, h, 256, [29, 34, 40], [36, 49, 61]), 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _knoxSpillwayTexCache.set(seed, res);
  return res;
}

export const SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC = {
  panalarmBadgeText: 'HELIOS-07 · PANALARM 90',
  alarmTiles: ['TURBINE TRIP', 'BUS-A FAULT', 'BUS-B FAULT', 'GATE LOCK'],
  legendLabels: ['ALARM SILENCE', 'LAMP TEST', 'RESET'],
  bezelHex: '#0e1318',
  panalarmRoughness: 0.92,
  panalarmMetalness: 0.0,
  panalarmEnvMapIntensity: 0.08,
  panalarmLiveEmissive: 0.42,
  panalarmHalfEmissive: 0.26,
  panalarmOffEmissive: 0.12,
  plateHeaderText: '115kV LINE-01',
  platePhaseText: 'ØA · ØB · ØC · HIGH VOLTAGE',
  plateShieldText: 'LIGHTNING SHIELD GROUNDED',
  plateRoughness: 0.66,
  plateMetalness: 0.14,
  plateEmissiveIntensity: 0,
  enclosureColor: 0x1e252d,
  galvColor: 0x82909e,
  copperColor: 0xb86f3e,
  porcelainColor: 0x6f5140,
  emissiveIntensity: 0,
};

const _r40AtlasTexCache = new Map();
export function createSubstationFinialAndPanalarmTexture(seed = 4001) {
  if (_r40AtlasTexCache.has(seed)) return _r40AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Top half (v in [0.50,1.00]): 1986 AMF Panalarm 90 smoked acrylic desktop alarm faceplate
    _fr(c, MS.bezelHex, 0, 0, w, 256);
    sr('#2c3540', 6, 4, 4, 504, 248); sr('#182028', 2, 14, 14, 484, 228);
    _fr(c, '#151c24', 24, 20, 464, 30);
    tx(MS.panalarmBadgeText, 256, 35, '#aab6c2', F(15, 800));
    const tiles = [
      [28, 60, '#5a1c1a', '#d86646', '#f2c8b0', MS.alarmTiles[0]],
      [264, 60, '#563c12', '#c88c28', '#f2dda8', MS.alarmTiles[1]],
      [28, 128, '#563c12', '#c88c28', '#f2dda8', MS.alarmTiles[2]],
      [264, 128, '#143c32', '#3a8670', '#b8e0d2', MS.alarmTiles[3]],
    ];
    for (const [x, y, bg, bd, fg, lbl] of tiles) {
      _fr(c, bg, x, y, 220, 56); sr(bd, 2.5, x + 2, y + 2, 216, 52);
      sr('#090d11', 2, x - 1, y - 1, 222, 58);
      tx(lbl, x + 110, y + 29, fg, F(21));
    }
    _fr(c, '#131920', 26, 198, 460, 40); sr('#333e4a', 1.5, 26, 198, 460, 40);
    MS.legendLabels.forEach((lbl, i) => {
      const lx = 104 + i * 152;
      sr('#4c5a68', 1.5, lx - 64, 205, 128, 26);
      tx(lbl, lx, 218, i === 0 ? '#d8a642' : i === 2 ? '#6ab696' : '#aeb8c2', F(12, 800));
    });
    // Bottom half (v in [0.00,0.50]): 115kV Substation portal phase-ID warning plate (strictly non-blooming!)
    _fr(c, '#cfa320', 0, 256, w, 256);
    for (let i = 0; i < 120; i += 1) _fr(c, i & 1 ? 'rgba(28,24,14,.09)' : 'rgba(248,236,184,.07)', rng() * w, 260 + rng() * 246, 2.5, 12 + rng() * 24);
    sr('#14171c', 10, 8, 264, 496, 240); sr('#14171c', 3, 22, 278, 468, 212);
    _fr(c, '#14171c', 30, 286, 452, 62);
    tx(MS.plateHeaderText, 256, 317, '#e2b628', F(38));
    tx(MS.platePhaseText, 256, 392, '#14171c', F(26));
    _fr(c, '#14171c', 56, 424, 400, 3);
    tx(MS.plateShieldText, 256, 456, '#14171c', F(22, 800));
  }, (d) => _fillSplitRgba(d, w, h, 256, [14, 19, 24], [207, 163, 32]), 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r40AtlasTexCache.set(seed, res);
  return res;
}

export const PUMP_STENCIL_BLUEPRINT_ROSTER_MATERIAL_SPEC = {
  stencilLine1: 'KEEP CLEAR · PUMP BAY B',
  stencilLine2: '安全通道 · 严禁堆放',
  stencilRoughness: 0.86,
  stencilMetalness: 0.04,
  stencilEmissiveIntensity: 0,
  rosterHeaderText: 'SHIFT B · ON DUTY',
  rosterOperators: ['SUPV · CHEN', 'OP-1 · ZHOU', 'ENG · LIN', 'TECH · WU'],
  rosterBgHex: '#ccd4dc',
  rosterRoughness: 0.78,
  rosterMetalness: 0.08,
  rosterEmissiveIntensity: 0,
  bronzeColor: 0x9b793e,
  brassColor: 0xc29848,
  amberOilColor: 0xb87624,
  galvColor: 0x82909e,
  rackSteelColor: 0x4b5662,
  scrollPaperColor: 0xd6e0e6,
  emissiveIntensity: 0,
};

const _r41AtlasTexCache = new Map();
export function createPumpStencilAndBlueprintRosterTexture(seed = 4101) {
  if (_r41AtlasTexCache.has(seed)) return _r41AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = PUMP_STENCIL_BLUEPRINT_ROSTER_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Top half (v in [0.50,1.00]): OSHA 1910.22 weathered floor safety-lane stencil (transparent wet concrete alpha)
    c.clearRect(0, 0, w, 256);
    _fr(c, 'rgba(14,18,24,.18)', 8, 8, w - 16, 240);
    _fr(c, 'rgba(210,164,34,.84)', 10, 12, w - 20, 22);
    _fr(c, 'rgba(210,164,34,.84)', 10, 222, w - 20, 22);
    for (let x = 22; x < w - 22; x += 44) {
      _fr(c, 'rgba(18,22,28,.72)', x, 12, 16, 22);
      _fr(c, 'rgba(18,22,28,.72)', x + 12, 222, 16, 22);
    }
    sr('rgba(210,164,34,.55)', 3, 14, 42, w - 28, 172);
    tx(MS.stencilLine1, 256, 102, 'rgba(216,170,38,.88)', F(32));
    tx(MS.stencilLine2, 256, 166, 'rgba(210,164,36,.82)', F(26, 800));
    // Worn boot scuffs, oil smears & chipped epoxy paint breakup
    for (let i = 0; i < 95; i += 1) {
      const gx = 10 + rng() * (w - 20), gy = 10 + rng() * 236;
      if (i % 3 === 0) c.clearRect(gx, gy, 4 + rng() * 14, 2 + rng() * 6);
      else _fr(c, i & 1 ? 'rgba(12,16,20,.30)' : 'rgba(28,32,36,.22)', gx, gy, 8 + rng() * 24, 3 + rng() * 7);
    }
    // Bottom half (v in [0.00,0.50]): 1986 Control Room porcelain magnetic shift-roster name-tile board
    _fr(c, MS.rosterBgHex, 0, 256, w, 256);
    for (let i = 0; i < 90; i += 1) _fr(c, i & 1 ? 'rgba(30,40,50,.05)' : 'rgba(245,250,255,.06)', rng() * w, 260 + rng() * 246, 3, 10 + rng() * 20);
    sr('#52606e', 8, 4, 260, w - 8, 248);
    _fr(c, '#1f2933', 18, 270, w - 36, 46);
    tx(MS.rosterHeaderText, 256, 293, '#dce4ec', F(24));
    const dotCols = ['#48946e', '#48946e', '#cfa034', '#b84a42'];
    MS.rosterOperators.forEach((op, idx) => {
      const ry = 330 + idx * 42;
      _fr(c, '#b4bec8', 22, ry + 34, w - 44, 2);
      _fr(c, '#28333e', 30, ry + 2, 344, 28);
      sr('#5a6876', 1.5, 30, ry + 2, 344, 28);
      c.textAlign = 'left';
      tx(op, 44, ry + 16, '#e2e8ee', F(18, 800));
      c.textAlign = 'center';
      c.fillStyle = dotCols[idx];
      c.beginPath(); c.arc(432, ry + 16, 11, 0, Math.PI * 2); c.fill();
      c.strokeStyle = '#1e262e'; c.lineWidth = 2; c.stroke();
    });
  }, (d) => {
    for (let y = 0; y < h; y += 1) {
      const top = y < 256;
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        d[i] = top ? 210 : 204; d[i + 1] = top ? 164 : 212; d[i + 2] = top ? 34 : 220; d[i + 3] = top ? 185 : 255;
      }
    }
  }, 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r41AtlasTexCache.set(seed, res);
  return res;
}

export const PLAZA_MARKER_TRAM_PLATE_MATERIAL_SPEC = {
  plaqueTitle: 'SECTOR 07',
  plaqueFacility: 'HELIOS HYDROELECTRIC',
  plaqueElev: 'EL +1,458M · EST. 1986',
  manholeLine1: 'STORM DRAIN',
  manholeLine2: 'HELIOS-07',
  tramTitle: 'HELIOS-07 AERIAL TRAMWAY',
  tramCapacity: 'MAX 4 PERSONS / 320 KG',
  tramStandard: 'EMERGENCY BRAKE · ANSI B77.1',
  concreteColor: 0x76808a,
  amberBandColor: 0xd8961c,
  castIronColor: 0x3b4249,
  stainlessColor: 0xb0bcc8,
  brakeRedColor: 0xc22b26,
  housingSteelColor: 0x262e36,
  plazaRoughness: 0.72,
  plazaMetalness: 0.16,
  tramPlateRoughness: 0.58,
  tramPlateMetalness: 0.42,
  emissiveIntensity: 0,
};

const _r42AtlasTexCache = new Map();
export function createPlazaMarkerAndTramPlateTexture(seed = 4201) {
  if (_r42AtlasTexCache.has(seed)) return _r42AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = PLAZA_MARKER_TRAM_PLATE_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const P2 = Math.PI * 2, F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Top-left (u in [0,0.5], v in [0.5,1]): Brushed anodized aluminum Sector 07 monument plaque
    _fr(c, '#8c98a4', 0, 0, 256, 256);
    for (let i = 0; i < 85; i += 1) _fr(c, i & 1 ? 'rgba(232,240,248,.11)' : 'rgba(20,26,32,.11)', 0, rng() * 254, 256, 1.4);
    sr('#2c343d', 5, 4, 4, 248, 248); sr('#cbd4dc', 2, 12, 12, 232, 232);
    _fr(c, '#1c242c', 22, 24, 212, 54); sr('#d8961c', 2.5, 22, 24, 212, 54);
    tx(MS.plaqueTitle, 128, 51, '#e6ecf2', F(30));
    tx(MS.plaqueFacility, 128, 122, '#141a20', F(15, 800));
    _fr(c, '#323c46', 36, 148, 184, 2);
    tx(MS.plaqueElev, 128, 182, '#222b34', F(14, 800));
    for (let i = 0; i < 20; i += 1) _fr(c, 'rgba(20,26,34,.14)', 18 + rng() * 220, 14 + rng() * 190, 2, 24 + rng() * 38);
    for (const rx of [20, 236]) for (const ry of [20, 236]) {
      c.fillStyle = '#4c5662'; c.beginPath(); c.arc(rx, ry, 5, 0, P2); c.fill();
      c.strokeStyle = '#181e24'; c.lineWidth = 1.4; c.stroke();
    }
    // Top-right (u in [0.5,1], v in [0.5,1]): ASTM A48 circular gray cast-iron storm-drain manhole cover
    _fr(c, '#2d333a', 256, 0, 256, 256);
    const cx = 384, cy = 128;
    c.fillStyle = '#3c434b'; c.beginPath(); c.arc(cx, cy, 122, 0, P2); c.fill();
    c.strokeStyle = '#5a636d'; c.lineWidth = 5; c.stroke();
    c.strokeStyle = '#1d2228'; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, 108, 0, P2); c.stroke();
    c.strokeStyle = 'rgba(136,148,158,.24)'; c.lineWidth = 1.8;
    for (let a = 0; a < 24; a += 1) {
      const ang = (a / 24) * P2;
      c.beginPath(); c.moveTo(cx + Math.cos(ang) * 96, cy + Math.sin(ang) * 96);
      c.lineTo(cx + Math.cos(ang) * 116, cy + Math.sin(ang) * 116); c.stroke();
    }
    for (let gy = 48; gy <= 208; gy += 16) for (let gx = 304; gx <= 464; gx += 18) {
      if (Math.hypot(gx - cx, gy - cy) > 92 || (Math.abs(gy - cy) < 34 && Math.abs(gx - cx) < 74)) continue;
      c.beginPath(); c.moveTo(gx - 5, gy); c.lineTo(gx, gy - 4); c.lineTo(gx + 5, gy); c.lineTo(gx, gy + 4); c.closePath(); c.stroke();
    }
    for (let i = 0; i < 110; i += 1) {
      const a = rng() * P2, rr = Math.sqrt(rng()) * 116;
      _fr(c, i % 3 ? 'rgba(14,18,22,.26)' : 'rgba(122,68,34,.28)', cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3, 2.5);
    }
    _fr(c, '#252b32', cx - 68, cy - 30, 136, 60); sr('#5a646e', 2, cx - 68, cy - 30, 136, 60);
    tx(MS.manholeLine1, cx, cy - 11, '#b6c0ca', F(16));
    tx(MS.manholeLine2, cx, cy + 13, '#9aa6b2', F(15, 800));
    for (const px of [cx - 82, cx + 68]) { _fr(c, '#12161a', px, cy - 7, 14, 14); sr('#58626c', 1.4, px, cy - 7, 14, 14); }
    // Bottom half (u in [0,1], v in [0,0.5]): ANSI B77.1 riveted anodized aluminum cable-car capacity plate
    _fr(c, '#1c242d', 0, 256, w, 256);
    for (let i = 0; i < 100; i += 1) _fr(c, i & 1 ? 'rgba(200,214,228,.06)' : 'rgba(8,12,16,.18)', rng() * w, 260 + rng() * 246, 3, 12 + rng() * 20);
    sr('#9eaab6', 8, 6, 262, w - 12, 244); sr('#3e4a56', 2.5, 18, 274, w - 36, 220);
    _fr(c, '#9a2420', 30, 286, w - 60, 48); sr('#c6d0da', 2, 30, 286, w - 60, 48);
    tx(MS.tramTitle, 256, 310, '#eef3f8', F(24));
    tx(MS.tramCapacity, 256, 382, '#e4b838', F(29));
    _fr(c, '#606e7c', 58, 418, w - 116, 2);
    tx(MS.tramStandard, 256, 454, '#c4ced8', F(20, 800));
    for (const rx of [28, w - 28]) for (const ry of [284, 484]) {
      c.fillStyle = '#808e9c'; c.beginPath(); c.arc(rx, ry, 7, 0, P2); c.fill();
      c.strokeStyle = '#121820'; c.lineWidth = 2; c.stroke();
    }
  }, (d) => _fillSplitRgba(d, w, h, 256, [120, 128, 136], [28, 36, 45]), 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r42AtlasTexCache.set(seed, res);
  return res;
}

export const BULKHEAD_SEEPAGE_CABLE_MARKER_MATERIAL_SPEC = {
  hatchHeader: 'PENSTOCK SUMP', hatchLine1: 'WATERTIGHT · PENSTOCK ACCESS', hatchLine2: 'DOGGED CLOSED · KEEP CLEAR',
  markerDanger: 'DANGER', markerLine1: 'BURIED 115kV CABLE', markerLine2: 'HELIOS-07 · CKT-03 · DO NOT DIG', markerFooter: 'CALL CONTROL',
  steelFrameColor: 0x3b4652, gasketColor: 0x181d22, leverColor: 0x5c6874, concreteColor: 0x7a838c, boltColor: 0xaab6c2,
  hatchRoughness: 0.58, hatchMetalness: 0.44, seepageRoughness: 0.90, seepageMetalness: 0.02, seepageOpacity: 0.76, markerRoughness: 0.62, markerMetalness: 0.24, emissiveIntensity: 0,
};

const _r43AtlasTexCache = new Map();
export function createBulkheadSeepageAndCableMarkerTexture(seed = 4301) {
  if (_r43AtlasTexCache.has(seed)) return _r43AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = BULKHEAD_SEEPAGE_CABLE_MARKER_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const P2 = Math.PI * 2, F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    const dot = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    _fr(c, '#4c5864', 0, 0, 256, 256);
    for (let i = 0; i < 80; i += 1) _fr(c, i % 3 ? 'rgba(22,28,34,.14)' : 'rgba(138,76,38,.18)', 8 + rng() * 240, 8 + rng() * 210, 2 + rng() * 3, 18 + rng() * 44);
    sr('#27303a', 6, 4, 4, 248, 248); sr('#6d7a88', 2, 14, 14, 228, 228);
    for (let k = 18; k <= 238; k += 36) { dot(12, k, 3.2, '#242d36'); dot(244, k, 3.2, '#242d36'); if (k > 20 && k < 230) { dot(k, 12, 3.2, '#242d36'); dot(k, 244, 3.2, '#242d36'); } }
    _fr(c, '#232c35', 24, 30, 208, 36); sr('#cfa034', 2, 24, 30, 208, 36);
    tx(MS.hatchHeader, 128, 48, '#e2e8ee', F(17)); tx('WATERTIGHT', 128, 102, '#dde4ec', F(20));
    tx('PENSTOCK ACCESS', 128, 128, '#cfd8e0', F(14, 800)); _fr(c, '#7a8794', 44, 152, 168, 2);
    tx('DOGGED CLOSED', 128, 180, '#d8b24c', F(14, 800)); tx('KEEP CLEAR', 128, 204, '#c4ced8', F(13, 800));
    // Top-right (u in [0.5,1], v in [0.5,1]): Soft feathered damp-concrete seepage halo & muted chalk/umber weeping washes
    c.clearRect(256, 0, 256, 256);
    c.save(); c.beginPath(); c.rect(256, 0, 256, 256); c.clip();
    for (const [hx, hy, hr, ha] of [[384, 62, 92, 0.22], [338, 52, 66, 0.18], [430, 56, 68, 0.18]]) {
      const rg = c.createRadialGradient(hx, hy, 4, hx, hy, hr);
      rg.addColorStop(0, `rgba(36,44,52,${ha})`); rg.addColorStop(0.55, `rgba(36,44,52,${(ha * 0.42).toFixed(2)})`); rg.addColorStop(1, 'rgba(36,44,52,0)');
      _fr(c, rg, hx - hr, hy - hr, hr * 2, hr * 2);
    }
    for (let s = 0; s < 10; s += 1) {
      const sx = 294 + s * 19 + (rng() - 0.5) * 12, sy = 10 + rng() * 24, len = 84 + rng() * 122, wid = 8 + rng() * 12, umb = s % 3 === 1;
      const rgb = umb ? '88,72,56' : '154,162,168', pk = umb ? 0.24 : 0.26;
      const g = c.createLinearGradient(sx, sy, sx, sy + len);
      g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.24, `rgba(${rgb},${pk})`);
      g.addColorStop(0.62, `rgba(${rgb},${(pk * 0.45).toFixed(2)})`); g.addColorStop(1, `rgba(${rgb},0)`);
      _fr(c, g, sx - wid * 0.5, sy, wid, len);
      for (let d = 0; d < 5; d += 1) dot(sx + (rng() - 0.5) * wid * 0.9, sy + 14 + rng() * len * 0.72, 1.6 + rng() * 3.2, `rgba(${rgb},${(0.11 + rng() * 0.08).toFixed(2)})`);
    }
    c.globalCompositeOperation = 'destination-out';
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of [
      [256, 0, 256, 26, 256, 0, 256, 26], [256, 0, 288, 0, 256, 0, 32, 256],
      [512, 0, 480, 0, 480, 0, 32, 256], [256, 256, 256, 166, 256, 166, 256, 90],
    ]) {
      const fg = c.createLinearGradient(x0, y0, x1, y1);
      fg.addColorStop(0, 'rgba(0,0,0,1)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
      _fr(c, fg, rx, ry, rw, rh);
    }
    c.restore();
    _fr(c, '#d8d4c8', 0, 256, w, 256); sr('#181d22', 8, 6, 262, w - 12, 244);
    _fr(c, '#b52620', 16, 272, w - 32, 66); sr('#f0ece4', 2.5, 22, 278, w - 44, 54);
    tx(MS.markerDanger, 256, 305, '#f2eee6', F(38));
    _fr(c, '#d8a62c', 22, 348, w - 44, 58); sr('#1b2026', 2.5, 22, 348, w - 44, 58);
    tx(MS.markerLine1, 256, 377, '#14191f', F(30)); tx(MS.markerLine2, 256, 434, '#1b222a', F(20, 800)); tx(MS.markerFooter, 256, 472, '#8c221c', F(19, 800));
    for (let i = 0; i < 65; i += 1) _fr(c, i % 3 ? 'rgba(24,28,32,.11)' : 'rgba(128,70,32,.16)', 12 + rng() * 488, 268 + rng() * 232, 3 + rng() * 6, 5 + rng() * 14);
    for (const bx of [32, w - 32]) for (const by of [286, 482]) { dot(bx, by, 13, 'rgba(126,64,28,.45)'); dot(bx, by, 6, '#788490'); }
  }, (d) => {
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      const i = (y * w + x) * 4;
      if (y >= 256) { d[i] = 216; d[i + 1] = 204; d[i + 2] = 186; d[i + 3] = 255; }
      else if (x < 256) { d[i] = 76; d[i + 1] = 88; d[i + 2] = 100; d[i + 3] = 255; }
      else {
        const ux = (x - 256) / 255, uy = y / 255, env = Math.min(1, ux / 0.14, (1 - ux) / 0.14) * Math.min(1, uy / 0.12, Math.max(0, (1 - uy) / 0.36));
        d[i] = 116; d[i + 1] = 120; d[i + 2] = 118; d[i + 3] = Math.round(env * (0.45 + 0.55 * Math.sin(ux * 28) * Math.sin(ux * 28)) * 78);
      }
    }
  }, 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r43AtlasTexCache.set(seed, res);
  return res;
}

export const DIELECTRIC_RUNNER_RESCUE_STATION_MATERIAL_SPEC = {
  emissiveIntensity: 0,
  matRoughness: 0.86, matMetalness: 0.04,
  plaqueRoughness: 0.56, plaqueMetalness: 0.28,
  poleColor: 0xd2a424, poleRoughness: 0.44, poleMetalness: 0.08,
  hookColor: 0x5c6874, stanchionColor: 0x62707d,
  matBaseColor: 0x1c2229, concreteColor: 0x767f88, gripColor: 0x181d22,
  matStencil: 'ASTM D178 · CLASS 2 · 17kV',
  rescueHeader: 'EMERGENCY · 115kV',
  rescueTitle: 'HV RESCUE HOOK',
  rescueSub: 'INSULATED FIBERGLASS · SECTOR 07',
};

const _r44AtlasTexCache = new Map();
export function createDielectricRunnerAndRescueStationTexture(seed = 4401) {
  if (_r44AtlasTexCache.has(seed)) return _r44AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = DIELECTRIC_RUNNER_RESCUE_STATION_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const P2 = Math.PI * 2, F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    const dot = (x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Top half (y: 0..255): ASTM D178 Class 2 corrugated black vulcanized dielectric rubber switchboard runner mat
    _fr(c, '#181e25', 0, 0, w, 256);
    _fr(c, '#cca028', 0, 0, 34, 256); _fr(c, '#cca028', 478, 0, 34, 256);
    _fr(c, '#10151b', 0, 0, 4, 256); _fr(c, '#10151b', 32, 0, 4, 256);
    _fr(c, '#10151b', 476, 0, 4, 256); _fr(c, '#10151b', 508, 0, 4, 256);
    const ribX0 = 38, ribW = (474 - ribX0) / 26;
    for (let r = 0; r < 26; r += 1) {
      const rx = ribX0 + r * ribW;
      _fr(c, '#0d1217', rx, 0, ribW * 0.34, 256);
      _fr(c, '#2d3640', rx + ribW * 0.34, 0, ribW * 0.28, 256);
      _fr(c, '#1e252d', rx + ribW * 0.62, 0, ribW * 0.38, 256);
    }
    for (let i = 0; i < 120; i += 1) {
      const sx = 46 + rng() * 420, sy = rng() * 256;
      _fr(c, i % 3 ? 'rgba(90,102,114,.09)' : 'rgba(10,14,18,.16)', sx, sy, 8 + rng() * 26, 3 + rng() * 14);
    }
    _fr(c, 'rgba(18,24,30,.72)', 38, 224, 436, 24);
    tx(`${MS.matStencil} · HELIOS-07`, 256, 236, '#d8b44c', F(14, 800));
    c.save(); c.translate(18, 128); c.rotate(-Math.PI * 0.5);
    tx(MS.matStencil, 0, 0, '#161b20', F(11, 800)); c.restore();
    c.save(); c.translate(494, 128); c.rotate(Math.PI * 0.5);
    tx(MS.matStencil, 0, 0, '#161b20', F(11, 800)); c.restore();
    // Bottom half (y: 256..511): Weathered enamel 115kV HV Emergency Shock Rescue Station plaque
    _fr(c, '#181e25', 0, 256, w, 256);
    sr('#cfa028', 12, 10, 266, w - 20, 236);
    _fr(c, '#dcd8cb', 18, 274, w - 36, 220);
    sr('#202830', 3, 24, 280, w - 48, 208);
    _fr(c, '#b32620', 32, 288, w - 64, 54); sr('#f2efe8', 2, 36, 292, w - 72, 46);
    tx(MS.rescueHeader, 256, 315, '#f4f0e8', F(28));
    // Shepherd's-crook rescue hook silhouette icon (left panel)
    _fr(c, '#d2a424', 76, 408, 10, 62); _fr(c, '#1a2026', 74, 444, 14, 26); _fr(c, '#1a2026', 69, 438, 24, 6);
    c.strokeStyle = '#242d36'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); c.moveTo(81, 408); c.lineTo(81, 378); c.arc(99, 378, 18, Math.PI, 0.18 * Math.PI, false); c.stroke();
    tx(MS.rescueTitle, 298, 386, '#151b22', F(33));
    _fr(c, '#424e5a', 146, 418, 308, 3);
    tx(MS.rescueSub, 298, 450, '#242e38', F(17, 800));
    for (let i = 0; i < 65; i += 1) _fr(c, i % 3 ? 'rgba(24,30,36,.10)' : 'rgba(130,72,34,.14)', 20 + rng() * 472, 276 + rng() * 214, 2 + rng() * 4, 8 + rng() * 22);
    for (const rx of [34, w - 34]) for (const ry of [290, 476]) { dot(rx, ry, 7, '#6c7884'); c.strokeStyle = '#181e24'; c.lineWidth = 1.6; c.stroke(); }
  }, (d) => _fillSplitRgba(d, w, h, 256, [28, 34, 41], [220, 216, 203]), 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r44AtlasTexCache.set(seed, res);
  return res;
}

export const CATWALK_SIGN_PENDANT_MATERIAL_SPEC = {
  emissiveIntensity: 0, plaqueRoughness: 0.54, plaqueMetalness: 0.34,
  pendantColor: 0xd6a422, pendantRoughness: 0.44, pendantMetalness: 0.12,
  galvColor: 0x76838f, cableColor: 0x1a2027, estopRedColor: 0xc22b26,
  catwalkHeader: 'WEST TRESTLE CATWALK', catwalkLoad: 'MAX LOAD 250 KG/M2',
  catwalkSub: 'MAX 4 PERSONS · OSHA 1910.23', pendantHeader: 'HOIST PENDANT · 5T',
};

const _r45AtlasTexCache = new Map();
export function createCatwalkSignAndCranePendantTexture(seed = 4501) {
  if (_r45AtlasTexCache.has(seed)) return _r45AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = CATWALK_SIGN_PENDANT_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const P2 = Math.PI * 2, F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    const dot = (x, y, r, f, sc, lw) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); if (sc) { c.strokeStyle = sc; c.lineWidth = lw || 2; c.stroke(); } };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    _fr(c, '#b4bec8', 0, 0, w, 256);
    for (let i = 0; i < 96; i += 1) _fr(c, i & 1 ? 'rgba(240,246,252,.1)' : 'rgba(20,26,34,.09)', 0, rng() * 254, w, 1.4);
    sr('#232b34', 10, 5, 5, w - 10, 246); sr('#5a6672', 2.5, 16, 16, w - 32, 224);
    _fr(c, '#d4a220', 22, 22, w - 44, 54); sr('#181e24', 3, 22, 22, w - 44, 54);
    tx(MS.catwalkHeader, 256, 49, '#12181e', F(30));
    _fr(c, '#1c242d', 26, 86, w - 52, 58); sr('#d4a220', 2.5, 26, 86, w - 52, 58);
    tx(MS.catwalkLoad, 256, 115, '#e8bc3c', F(33));
    tx(MS.catwalkSub, 256, 174, '#182028', F(21, 800));
    _fr(c, '#46525e', 56, 198, w - 112, 2);
    tx('HELIOS-07 · SECTOR 07', 256, 220, '#2a343e', F(16, 800));
    for (let i = 0; i < 36; i += 1) _fr(c, i % 3 ? 'rgba(22,28,34,.11)' : 'rgba(116,68,32,.14)', 18 + rng() * 476, 16 + rng() * 190, 2.5, 14 + rng() * 42);
    for (const rx of [28, w - 28]) for (const ry of [28, 228]) { dot(rx + 2, ry + 3, 8, 'rgba(14,18,24,.38)'); dot(rx, ry, 6.5, '#6a7682', '#181e24', 1.6); }
    _fr(c, '#d6a422', 0, 256, w, 256);
    for (let i = 0; i < 60; i += 1) _fr(c, i & 1 ? 'rgba(20,24,28,.07)' : 'rgba(255,244,200,.06)', rng() * w, 258 + rng() * 250, 6, 6);
    sr('#1b2128', 12, 6, 262, w - 12, 244); sr('#7a5c14', 2.5, 18, 274, w - 36, 220);
    _fr(c, '#181e24', 28, 282, w - 56, 36); tx(MS.pendantHeader, 256, 300, '#e8c448', F(20));
    dot(256, 344, 24, '#181e24'); dot(256, 344, 18, '#c22b26', '#e8c448', 2); tx('E-STOP', 256, 344, '#f4f0e8', F(9));
    ['▲ UP', '▼ DN', '◄ W', '► E', 'RUN', 'AUX'].forEach((lbl, i) => {
      const bx = i & 1 ? 360 : 152, by = 392 + (i >> 1) * 42;
      dot(bx, by, 18, '#10151b', '#4c5662', 2.2); dot(bx, by, 13, '#222a33'); tx(lbl, bx, by, '#edf2f7', F(10, 800));
    });
  }, (d) => _fillSplitRgba(d, w, h, 256, [180, 190, 200], [214, 164, 34]), 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r45AtlasTexCache.set(seed, res);
  return res;
}

export const FLOOD_BENCHMARK_MEGGER_MATERIAL_SPEC = {
  emissiveIntensity: 0,
  bronzeColor: 0x7b603c, bronzeRoughness: 0.50, bronzeMetalness: 0.74,
  brassColor: 0x9b7e48, brassRoughness: 0.44, brassMetalness: 0.80,
  meggerColor: 0xd4a226, meggerRoughness: 0.46, meggerMetalness: 0.10,
  meggerFaceRoughness: 0.56, meggerFaceMetalness: 0.14,
  floodTitle: '1994 FLOOD MARK', floodElev: 'EL +1,462.4M',
  surveyCode: 'HELIOS BM-07', meggerTitle: 'MEGGER · 500V/1000V',
};

const _r46AtlasTexCache = new Map();
export function createFloodBenchmarkAndMeggerTexture(seed = 4601) {
  if (_r46AtlasTexCache.has(seed)) return _r46AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = FLOOD_BENCHMARK_MEGGER_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const P = Math.PI, P2 = P * 2, F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    const arc = (x, y, r, a0, a1, sc, lw) => { c.strokeStyle = sc; c.lineWidth = lw; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke(); };
    const dot = (x, y, r, f, sc, lw) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); if (sc) { c.strokeStyle = sc; c.lineWidth = lw || 2; c.stroke(); } };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Top-left: Cast-bronze historical flood-level benchmark plaque
    _fr(c, '#564126', 0, 0, 256, 256);
    for (let i = 0; i < 84; i += 1) _fr(c, i % 4 === 0 ? 'rgba(62,126,104,.16)' : i & 1 ? 'rgba(196,162,98,.08)' : 'rgba(20,14,8,.14)', 4 + rng() * 248, 4 + rng() * 248, 3 + rng() * 5, 3 + rng() * 5);
    sr('#a8874e', 7, 5, 5, 246, 246); sr('#3b6e5c', 3, 12, 12, 232, 232); sr('#c5a466', 2, 16, 16, 224, 224);
    tx(MS.floodTitle, 128, 62, '#dcc082', F(20));
    _fr(c, '#281d10', 28, 102, 200, 14); _fr(c, '#d8b774', 28, 98, 200, 10);
    tx(MS.floodElev, 128, 152, '#e2c78c', F(24)); _fr(c, '#9a7d48', 46, 184, 164, 2);
    tx('HELIOS HYDRO · SECTOR 07', 128, 212, '#cbb078', F(12, 800));
    for (const rx of [26, 230]) for (const ry of [26, 230]) { dot(rx, ry, 9, 'rgba(54,116,96,.42)'); dot(rx, ry, 5.5, '#b69558', '#2a1f12', 1.5); }
    // Top-right: Circular cast-brass geodetic elevation survey medallion
    _fr(c, '#5e4b2a', 256, 0, 256, 256);
    const cx = 384, cy = 128;
    dot(cx, cy, 120, '#9b7e48', '#c6aa6c', 6);
    for (let r = 18; r <= 112; r += 10) arc(cx, cy, r, 0, P2, r % 20 ? 'rgba(235,212,150,.12)' : 'rgba(34,26,12,.14)', 2);
    for (let i = 0; i < 56; i += 1) { const a = rng() * P2, rr = Math.sqrt(rng()) * 112; _fr(c, i % 3 ? 'rgba(42,32,14,.16)' : 'rgba(66,124,100,.18)', cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3, 2.5); }
    arc(cx, cy, 98, 0, P2, '#3a2d16', 2.5);
    c.beginPath(); c.moveTo(cx, cy - 18); c.lineTo(cx + 16, cy + 12); c.lineTo(cx - 16, cy + 12); c.closePath();
    c.moveTo(cx - 26, cy); c.lineTo(cx + 26, cy); c.moveTo(cx, cy - 26); c.lineTo(cx, cy + 26); c.stroke();
    tx(MS.surveyCode, cx, cy - 58, '#281e0e', F(19));
    tx('EL +1,462M · EST. 1986', cx, cy + 48, '#2c2210', F(12, 800));
    tx('DO NOT DISTURB', cx, cy + 74, '#322612', F(14));
    // Bottom half: 1980s MEGGER 500V/1000V analog insulation tester faceplate
    _fr(c, '#d4a226', 0, 256, w, 256); sr('#181d23', 10, 6, 262, w - 12, 244);
    _fr(c, '#dad6c8', 22, 272, w - 44, 114); sr('#1a2028', 4, 22, 272, w - 44, 114);
    const mx = 256, my = 408;
    arc(mx, my, 108, -P * 0.8, -P * 0.2, '#161b22', 2.4);
    arc(mx, my, 100, -P * 0.8, -P * 0.54, '#b43028', 6);
    arc(mx, my, 100, -P * 0.44, -P * 0.2, '#2c7e54', 6);
    for (const [lb, f] of [['0.1', -0.78], ['1', -0.64], ['10', -0.5], ['100', -0.35], ['∞', -0.22]]) {
      const a = P * f, ca = Math.cos(a), sa = Math.sin(a);
      c.strokeStyle = '#161b22'; c.lineWidth = 2; c.beginPath(); c.moveTo(mx + ca * 102, my + sa * 102); c.lineTo(mx + ca * 116, my + sa * 116); c.stroke();
      tx(lb, mx + ca * 126, my + sa * 126, '#14191f', F(14, 800));
    }
    tx('MΩ', mx, 354, '#181e24', F(18));
    const na = -P * 0.455;
    c.strokeStyle = '#161b22'; c.lineWidth = 3; c.beginPath(); c.moveTo(mx, my - 22); c.lineTo(mx + Math.cos(na) * 106, my + Math.sin(na) * 106); c.stroke();
    _fr(c, '#181d23', 22, 392, w - 44, 106); sr('#5a646e', 2, 22, 392, w - 44, 106);
    tx(MS.meggerTitle, 256, 412, '#e4b838', F(20));
    for (const [lb, lx] of [['OFF', 148], ['500V', 216], ['1000V', 292], ['BATT', 364]]) tx(lb, lx, 446, '#dce2e8', F(14, 800));
    dot(84, 474, 10, '#b82e28', '#e4e8ec', 2); tx('LINE', 124, 474, '#e6b834', F(13, 800));
    dot(428, 474, 10, '#2a323b', '#e4e8ec', 2); tx('EARTH', 382, 474, '#cfd6de', F(13, 800));
  }, (d) => _fillSplitRgba(d, w, h, 256, [123, 96, 60], [212, 162, 38]), 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r46AtlasTexCache.set(seed, res);
  return res;
}

export const EXIT_SIGN_CREST_JBOX_MATERIAL_SPEC = {
  exitEmissiveIntensity: 0.24,
  lampEmissiveIntensity: 0.18,
  jboxEmissiveIntensity: 0,
  housingColor: 0x26313c,
  jboxSteelColor: 0x8a97a4,
  cleatIronColor: 0x242e38,
  ropeColor: 0x9b8e72,
  exitText: 'EXIT · 安全出口',
  jboxHeader: 'CREST POWER DIST · 480V',
  jboxSub: 'J-BOX 07 · CABLE CAR / FLOOD',
};

const _r47AtlasTexCache = new Map();
export function createExitSignAndCrestJBoxTexture(seed = 4701) {
  if (_r47AtlasTexCache.has(seed)) return _r47AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = EXIT_SIGN_CREST_JBOX_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const P2 = Math.PI * 2, F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    const dot = (x, y, r, f, sc) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); if (sc) { c.strokeStyle = sc; c.lineWidth = 1.6; c.stroke(); } };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Top half (y: 0..255): UL 924 green-LED emergency EXIT faceplate
    _fr(c, '#1c242c', 0, 0, w, 256); sr('#0e141a', 8, 4, 4, w - 8, 248);
    _fr(c, '#05110a', 18, 18, w - 36, 220); sr('#143522', 3, 22, 22, w - 44, 212);
    for (let i = 0; i < 96; i += 1) _fr(c, i & 1 ? 'rgba(34,204,104,.025)' : 'rgba(2,8,4,.22)', 22 + rng() * 468, 22 + rng() * 212, 3 + rng() * 7, 2);
    tx('◄', 58, 128, '#22cc68', F(50)); tx('►', w - 58, 128, '#22cc68', F(50));
    tx('EXIT', 256, 98, '#22cc68', F(78));
    _fr(c, '#1a7a42', 112, 146, 288, 3);
    tx('安全出口', 256, 188, '#22cc68', `900 36px "PingFang SC","Microsoft YaHei",${_MF}`);
    for (const rx of [28, w - 28]) for (const ry of [28, 228]) dot(rx, ry, 4.5, '#3c4854', '#0e141a');
    // Bottom half (y: 256..511): Weathered brushed-316SS NEMA 4X Dam Crest J-Box nameplate
    _fr(c, '#8a97a4', 0, 256, w, 256);
    for (let i = 0; i < 100; i += 1) _fr(c, i & 1 ? 'rgba(235,244,252,.10)' : 'rgba(20,28,36,.09)', 0, 258 + rng() * 252, w, 1.4);
    sr('#25303b', 10, 5, 261, w - 10, 246); sr('#5a6774', 2, 16, 272, w - 32, 224);
    _fr(c, '#1c242d', 24, 280, w - 48, 44); tx(MS.jboxHeader, 256, 302, '#e2e8ee', F(22));
    tx(MS.jboxSub, 256, 344, '#182028', F(17, 800));
    // OSHA yellow high-voltage lightning warning triangle
    c.fillStyle = '#e0b024'; c.strokeStyle = '#141a20'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(100, 366); c.lineTo(144, 434); c.lineTo(56, 434); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#141a20'; c.beginPath(); c.moveTo(103, 382); c.lineTo(90, 408); c.lineTo(101, 408); c.lineTo(95, 428); c.lineTo(114, 400); c.lineTo(102, 400); c.closePath(); c.fill();
    tx('480V · 3-PHASE', 310, 386, '#1a222b', F(24));
    tx('NEMA 4X · 316SS · IP66', 310, 418, '#2c3844', F(16, 800));
    _fr(c, '#c9991c', 24, 448, w - 48, 38); sr('#161c22', 2.5, 24, 448, w - 48, 38);
    tx('DISCONNECT BEFORE OPENING', 256, 467, '#12181e', F(19));
    for (let i = 0; i < 40; i += 1) _fr(c, i % 3 ? 'rgba(22,28,36,.12)' : 'rgba(104,64,34,.14)', 18 + rng() * 476, 274 + rng() * 180, 2.2, 16 + rng() * 46);
    for (const rx of [28, w - 28]) for (const ry of [284, 484]) { dot(rx + 1.5, ry + 2, 7, 'rgba(14,18,24,.36)'); dot(rx, ry, 5.8, '#626f7c', '#181e24'); }
  }, (d) => _fillSplitRgba(d, w, h, 256, [5, 17, 10], [138, 151, 164]), 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r47AtlasTexCache.set(seed, res);
  return res;
}

export const SF6_NAMEPLATE_INTERCOM_MATERIAL_SPEC = {
  emissiveIntensity: 0,
  plateRoughness: 0.46,
  plateMetalness: 0.68,
  intercomColor: 0x52606e,
  intercomRoughness: 0.50,
  intercomMetalness: 0.62,
  copperColor: 0xb67242,
  brassColor: 0xc49c48,
  sf6Header: 'SF6 BREAKER · 115kV · 40kA',
  sf6Std: 'IEEE C37.04 · 0.65 MPa',
  intercomHeader: 'TUNNEL INTERCOM',
  intercomSub: 'PRESS TO CALL CTRL',
};

const _r48AtlasTexCache = new Map();
export function createSf6NameplateAndTunnelIntercomTexture(seed = 4801) {
  if (_r48AtlasTexCache.has(seed)) return _r48AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = SF6_NAMEPLATE_INTERCOM_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const P2 = Math.PI * 2, F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    const dot = (x, y, r, f, sc) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); if (sc) { c.strokeStyle = sc; c.lineWidth = 1.8; c.stroke(); } };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Top half (y: 0..255): Brushed-steel IEEE C37.04 115kV SF6 Circuit-Breaker Nameplate
    _fr(c, '#909ca8', 0, 0, w, 256);
    for (let i = 0; i < 96; i += 1) _fr(c, i & 1 ? 'rgba(236,244,252,.11)' : 'rgba(18,24,32,.09)', 0, rng() * 254, w, 1.4);
    sr('#1e262f', 9, 5, 5, w - 10, 246); sr('#5a6774', 2, 16, 16, w - 32, 224);
    _fr(c, '#1c242d', 24, 24, w - 48, 42); tx('HELIOS-07 // SF6 BREAKER', 256, 45, '#e2e8ee', F(22));
    tx('115 kV · 1200 A · 40 kA', 256, 90, '#141c24', F(26));
    _fr(c, '#3e4a56', 44, 114, w - 88, 2);
    tx('IEEE C37.04 · FILL 0.65 MPa', 256, 138, '#1c252e', F(20, 800));
    // Color-coded GREEN OK · AMBER WARN · RED LOCKOUT SF6 pressure-zone legend bar
    _fr(c, '#287e4c', 36, 166, 156, 34); _fr(c, '#c89220', 192, 166, 144, 34); _fr(c, '#a82a24', 336, 166, 140, 34);
    sr('#141a20', 2.5, 36, 166, 440, 34);
    tx('GREEN OK', 114, 183, '#eef4f0', F(15)); tx('AMBER WARN', 264, 183, '#161a1e', F(14)); tx('RED LOCKOUT', 406, 183, '#f2e8e8', F(14));
    tx('SF6 DENSITY MONITOR · DILO SERVICE PORTS', 256, 220, '#26323e', F(13, 800));
    for (const rx of [28, w - 28]) for (const ry of [28, 228]) dot(rx, ry, 5.5, '#687684', '#161c22');
    // Bottom half (y: 256..511): IP66 Cast-Aluminum Tunnel Emergency Intercom Call Box Faceplate
    _fr(c, '#52606e', 0, 256, w, 256);
    for (let i = 0; i < 80; i += 1) _fr(c, i & 1 ? 'rgba(216,226,236,.07)' : 'rgba(12,16,22,.14)', rng() * w, 258 + rng() * 250, 3 + rng() * 4, 2.2);
    sr('#1e262f', 10, 5, 261, w - 10, 246); sr('#7a8896', 2, 16, 272, w - 32, 224);
    _fr(c, '#d09c24', 26, 280, w - 52, 42); sr('#181f26', 2.5, 26, 280, w - 52, 42);
    tx(MS.intercomHeader, 256, 301, '#141a20', F(24));
    // Perforated circular speaker grille matrix (left) + bold red CALL bezel target (right)
    dot(156, 392, 54, '#242e38', '#8a98a6');
    for (let gx = -3; gx <= 3; gx += 1) for (let gy = -3; gy <= 3; gy += 1) if (gx * gx + gy * gy <= 10) dot(156 + gx * 13, 392 + gy * 13, 3.6, '#0d1218');
    _fr(c, '#1c242d', 246, 336, 226, 30); tx(MS.intercomSub, 359, 351, '#e6b83a', F(15));
    dot(359, 412, 36, '#1a2028', '#98a6b4'); dot(359, 412, 28, '#b62420', '#e8ecee');
    tx('CALL', 359, 412, '#f2f5f8', F(19));
    _fr(c, '#202830', 36, 462, w - 72, 24); tx('UNIT T-01 · HELIOS TUNNEL', 256, 474, '#cfd8e0', F(14, 800));
    for (const rx of [30, w - 30]) for (const ry of [284, 484]) { dot(rx, ry, 6.2, '#3a4652', '#141a20'); dot(rx, ry, 2.2, '#141a20'); }
  }, (d) => _fillSplitRgba(d, w, h, 256, [144, 156, 168], [82, 96, 110]), 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r48AtlasTexCache.set(seed, res);
  return res;
}

export const SPRINKLER_RISER_SUMP_FLOW_MATERIAL_SPEC = {
  emissiveIntensity: 0,
  riserRedColor: 0xa4241e,
  riserRoughness: 0.44,
  riserMetalness: 0.56,
  brassColor: 0xc29844,
  brassRoughness: 0.36,
  brassMetalness: 0.84,
  signRoughness: 0.54,
  signMetalness: 0.24,
  stencilRoughness: 0.88,
  stencilOpacity: 0.82,
  riserHeader: 'WET PIPE SPRINKLER',
  riserPsi: '85 PSI · NFPA 13',
  sumpFlowText: 'SUMP DRAIN FLOW',
  checkTagText: 'CV-B01 · 150 LB',
};

const _r49AtlasTexCache = new Map();
export function createSprinklerRiserAndSumpFlowTexture(seed = 4901) {
  if (_r49AtlasTexCache.has(seed)) return _r49AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = SPRINKLER_RISER_SUMP_FLOW_MATERIAL_SPEC;
  const map = _mkCanvasOrData(w, h, (c) => {
    const P2 = Math.PI * 2, F = (n, wt = 900) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn) => { c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    const dot = (x, y, r, f, sc) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); if (sc) { c.strokeStyle = sc; c.lineWidth = 1.6; c.stroke(); } };
    c.textAlign = 'center'; c.textBaseline = 'middle';
    // Top-left (x:0..255, y:0..255): NFPA 13 red-and-white enameled steel fire-sprinkler riser sign
    _fr(c, '#a4241e', 0, 0, 256, 256); sr('#e8eaec', 6, 8, 8, 240, 240); sr('#5a1410', 2, 14, 14, 228, 228);
    _fr(c, '#ebeef0', 18, 18, 220, 62);
    tx('WET PIPE', 128, 37, '#9e1e18', F(20)); tx('SPRINKLER', 128, 62, '#9e1e18', F(21));
    tx('MAIN RISER · 85 PSI', 128, 114, '#f2f4f6', F(17));
    _fr(c, '#e8eaec', 30, 134, 196, 2.5);
    tx('ALARM CHECK VALVE', 128, 162, '#f2f4f6', F(16, 800));
    _fr(c, '#ebeef0', 28, 192, 200, 34); tx(MS.riserPsi, 128, 209, '#1b2026', F(15));
    for (let i = 0; i < 36; i += 1) _fr(c, i & 1 ? 'rgba(20,10,10,.14)' : 'rgba(240,232,220,.08)', 14 + rng() * 228, 14 + rng() * 228, 2 + rng() * 6, 2 + rng() * 4);
    for (const rx of [22, 234]) for (const ry of [22, 234]) dot(rx, ry, 4.5, '#76808a', '#1c2026');
    // Top-right (x:256..511, y:0..255): 0-200 PSI analog brass pressure gauge dial (85 PSI) + CV-B01 brass P&ID tag strip
    _fr(c, '#c29844', 256, 0, 256, 256);
    const gx = 384, gy = 104, gr = 92;
    dot(gx, gy, gr, '#b28632', '#3c2e14'); dot(gx, gy, gr - 8, '#f0ede4', '#262a2e');
    for (let k = 0; k <= 20; k += 1) {
      const ang = (0.75 + (k / 20) * 1.5) * Math.PI, maj = k % 5 === 0;
      c.strokeStyle = k >= 16 ? '#a8241e' : '#181e24'; c.lineWidth = maj ? 3 : 1.5;
      c.beginPath(); c.moveTo(gx + Math.cos(ang) * (gr - (maj ? 26 : 19)), gy + Math.sin(ang) * (gr - (maj ? 26 : 19)));
      c.lineTo(gx + Math.cos(ang) * (gr - 11), gy + Math.sin(ang) * (gr - 11)); c.stroke();
    }
    tx('0', 336, 152, '#181e24', F(14)); tx('100', gx, 44, '#181e24', F(14)); tx('200', 432, 152, '#a8241e', F(14));
    tx('UL/FM · PSI', gx, 144, '#242c34', F(13, 800)); tx('85', gx, 162, '#9e1e18', F(14));
    const nAng = (0.75 + (85 / 200) * 1.5) * Math.PI;
    c.strokeStyle = '#14181e'; c.lineWidth = 4.2; c.beginPath();
    c.moveTo(gx - Math.cos(nAng) * 18, gy - Math.sin(nAng) * 18); c.lineTo(gx + Math.cos(nAng) * (gr - 24), gy + Math.sin(nAng) * (gr - 24)); c.stroke();
    dot(gx, gy, 7.5, '#1e242a', '#c29844');
    // Lower top-right strip (x:262..506, y:204..252): Brushed-brass CV-B01 · 150 LB P&ID check-valve tag
    _fr(c, '#c49b46', 262, 204, 244, 48); sr('#2a2214', 3, 265, 207, 238, 42);
    for (let i = 0; i < 22; i += 1) _fr(c, i & 1 ? 'rgba(255,244,210,.14)' : 'rgba(40,30,14,.10)', 266, 208 + rng() * 40, 236, 1.2);
    tx(MS.checkTagText, 384, 228, '#181612', F(20));
    // Bottom half (x:0..511, y:256..511): Transparent weathered concrete floor drainage flow stencil (clearRect alpha!)
    c.clearRect(0, 256, w, 256);
    _fr(c, 'rgba(218,176,44,.86)', 18, 278, w - 36, 14); _fr(c, 'rgba(218,176,44,.86)', 18, 476, w - 36, 14);
    // Bold distressed directional chevron arrow pointing left (◄) toward Zone B sump manway
    c.fillStyle = 'rgba(226,184,48,.90)';
    c.beginPath(); c.moveTo(24, 384); c.lineTo(94, 330); c.lineTo(94, 360); c.lineTo(136, 360); c.lineTo(136, 408); c.lineTo(94, 408); c.lineTo(94, 438); c.closePath(); c.fill();
    tx('SUMP DRAIN FLOW', 316, 360, 'rgba(224,234,238,.90)', F(32));
    tx('BAY B · GRAVITY TRENCH', 316, 412, 'rgba(218,176,44,.86)', F(21, 800));
    // Realistic worn-concrete paint flaking breaks so stencil integrates onto wet concrete without a harsh rectangle
    for (let i = 0; i < 120; i += 1) {
      const gx2 = 12 + rng() * (w - 24), gy2 = 266 + rng() * 236;
      if (i % 3 !== 2) c.clearRect(gx2, gy2, 4 + rng() * 14, 2 + rng() * 6);
      else _fr(c, 'rgba(16,22,28,.24)', gx2, gy2, 6 + rng() * 16, 2 + rng() * 5);
    }
  }, (d) => {
    for (let y = 0; y < h; y += 1) {
      const top = y < 256;
      for (let x = 0; x < w; x += 1) {
        const i = (y * w + x) * 4;
        if (top) {
          const left = x < 256;
          d[i] = left ? 164 : 194; d[i + 1] = left ? 36 : 152; d[i + 2] = left ? 30 : 68; d[i + 3] = 255;
        } else {
          const inBand = y > 280 && y < 488 && x > 20 && x < 492;
          d[i] = 220; d[i + 1] = 178; d[i + 2] = 48; d[i + 3] = inBand ? 204 : 0;
        }
      }
    }
  }, 4);
  const res = { map, width: w, height: h, ...MS, materialSpec: MS };
  _r49AtlasTexCache.set(seed, res);
  return res;
}

export const COMMISSIONING_PLAQUE_ROLLMARK_MATERIAL_SPEC = {
  emissiveIntensity: 0, blueprintRoughness: 0.62, blueprintMetalness: 0.08,
  frameColor: 0x2c2620, frameRoughness: 0.56, frameMetalness: 0.70,
  studColor: 0xa8874e, studRoughness: 0.44, studMetalness: 0.78,
  plaqueBronzeColor: 0x221b13, plaqueTrimColor: 0xa8874e, plaqueRoughness: 0.52, plaqueMetalness: 0.74,
  rollmarkSteelColor: 0x1c222a, rollmarkRoughness: 0.50, rollmarkMetalness: 0.76,
  schematicTitle: 'HELIOS HYDRO · SEC. 07 · 1986', plaqueHeading: 'HELIOS HYDROELECTRIC DAM',
  plaqueSub: 'SECTOR 07 · COMPLETED 1986', plaqueElev: 'CREST EL. +1,472.00M · 115kV GRID',
  plaqueAuth: 'ALPINE GENERATION AUTHORITY', rollmarkText: 'HELIOS-07 // M-01A · 5.56 · SER 07-1986',
};

const _r50AtlasTexCache = new Map();
export function createCommissioningPlaquesAndRollmarkTexture(seed = 5001) {
  if (_r50AtlasTexCache.has(seed)) return _r50AtlasTexCache.get(seed);
  const w = 512, h = 512, rng = _rng(seed), MS = COMMISSIONING_PLAQUE_ROLLMARK_MATERIAL_SPEC;
  const tex = _mkCanvasOrData(w, h, (c) => {
    const P2 = Math.PI * 2, F = (n, wt = 800) => `${wt} ${n}px ${_MF}`;
    const tx = (s, x, y, f, fn, al = 'center') => { c.textAlign = al; c.fillStyle = f; c.font = fn; c.fillText(s, x, y); };
    const sr = (col, lw, x, y, ww, hh) => { c.strokeStyle = col; c.lineWidth = lw; c.strokeRect(x, y, ww, hh); };
    const ln = (x0, y0, x1, y1, col, lw = 1.6) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); };
    const dot = (x, y, r, f, sc) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, P2); c.fill(); if (sc) { c.strokeStyle = sc; c.lineWidth = 1.4; c.stroke(); } };
    c.textBaseline = 'middle';
    const bg = c.createLinearGradient(0, 0, 0, 252);
    bg.addColorStop(0, '#16334f'); bg.addColorStop(1, '#0f243a');
    _fr(c, bg, 0, 0, w, 254);
    for (let g = 16; g < w; g += 16) {
      const col = g % 64 ? 'rgba(155,196,220,.07)' : 'rgba(155,196,220,.16)';
      ln(g, 6, g, 246, col, 1); if (g < 248) ln(8, g, w - 8, g, col, 1);
    }
    sr('#9bc4dc', 2.2, 8, 8, w - 16, 236); sr('rgba(220,233,242,.55)', 1, 13, 13, w - 26, 226);
    tx('TURBINE HALL CROSS-SECTION · UNIT 01', 22, 24, '#dce9f2', F(11, 900), 'left');
    c.setLineDash([5, 4]);
    for (const [ey, el] of [[56, '+1472M'], [122, '+1460M'], [196, '+1448M']]) { ln(54, ey, w - 22, ey, 'rgba(155,196,220,.3)', 1); tx(el, 16, ey, '#9bc4dc', F(9, 700), 'left'); }
    c.setLineDash([]);
    _fr(c, 'rgba(155,196,220,.1)', 56, 56, 78, 88); ln(56, 56, 134, 56, '#dce9f2', 1.8);
    for (let wy = 66; wy <= 130; wy += 16) ln(62, wy, 126, wy, 'rgba(155,196,220,.38)', 1);
    c.strokeStyle = '#dce9f2'; c.lineWidth = 2.2;
    c.beginPath(); c.moveTo(134, 42); c.lineTo(176, 42); c.lineTo(222, 146); c.lineTo(222, 212); c.lineTo(134, 212); c.closePath();
    c.moveTo(134, 102); c.lineTo(268, 166); c.moveTo(134, 118); c.lineTo(268, 182);
    c.moveTo(288, 196); c.lineTo(288, 212); c.lineTo(444, 212); c.moveTo(308, 196); c.lineTo(318, 198); c.lineTo(444, 198); c.stroke();
    for (let rx = 122; rx <= 132; rx += 5) ln(rx, 88, rx, 126, '#9bc4dc', 1.4);
    c.setLineDash([6, 3]); ln(130, 110, 294, 174, '#9bc4dc', 1.2); c.setLineDash([]);
    sr('#dce9f2', 2, 232, 68, 138, 144); ln(232, 136, 370, 136, '#9bc4dc', 1.5);
    c.strokeStyle = '#dce9f2'; c.lineWidth = 2;
    for (const r of [22, 11]) { c.beginPath(); c.arc(298, 174, r, 0, P2); c.stroke(); }
    sr('#dce9f2', 2, 272, 92, 52, 34); sr('#9bc4dc', 1.2, 282, 98, 32, 22); ln(298, 80, 298, 198, '#dce9f2', 2.4);
    for (const [s, x, y, col, sz] of [['INTAKE', 94, 102, '#9bc4dc', 8], ['PENSTOCK', 194, 152, '#dce9f2', 8], ['GEN 01', 298, 84, '#dce9f2', 9], ['TAILRACE', 410, 188, '#9bc4dc', 8]]) tx(s, x, y, col, F(sz, 700));
    _fr(c, 'rgba(12,28,46,.82)', 322, 206, 174, 32); sr('#dce9f2', 1.6, 322, 206, 174, 32);
    tx(MS.schematicTitle, 409, 217, '#dce9f2', F(9.2, 800)); tx('SCALE 1:250 · DWG H07-A1', 409, 230, '#9bc4dc', F(7.8, 700));
    ln(0, 126, w, 128, 'rgba(220,233,242,.08)', 2);
    for (let i = 0; i < 42; i += 1) _fr(c, i & 1 ? 'rgba(220,233,242,.05)' : 'rgba(8,18,30,.12)', 12 + rng() * 488, 12 + rng() * 230, 2 + rng() * 5, 2 + rng() * 3);
    _fr(c, '#221b13', 0, 256, 334, 256);
    for (let i = 0; i < 84; i += 1) _fr(c, i % 5 === 0 ? 'rgba(52,102,86,.13)' : i & 1 ? 'rgba(168,135,78,.07)' : 'rgba(10,7,4,.18)', 4 + rng() * 322, 260 + rng() * 246, 2 + rng() * 4, i % 5 === 0 ? 12 + rng() * 26 : 3 + rng() * 4);
    sr('#a8874e', 7, 7, 263, 316, 240); sr('#7d6134', 3, 15, 271, 300, 224); sr('#c6a464', 1.5, 20, 276, 290, 214);
    for (const rx of [30, 300]) for (const ry of [286, 480]) { dot(rx, ry, 7, '#a8874e', '#4c381c'); dot(rx, ry, 2.8, '#d4b576'); }
    const btx = (s, y, sz, col) => { tx(s, 166, y + 1.5, '#100b06', F(sz, 900)); tx(s, 165, y, col, F(sz, 900)); };
    btx(MS.plaqueHeading, 318, 17, '#dfb972'); _fr(c, '#8d6f3c', 56, 342, 218, 2);
    btx(MS.plaqueSub, 368, 13.5, '#cfa964'); btx(MS.plaqueElev, 404, 12.2, '#c8a35e');
    _fr(c, '#8d6f3c', 74, 428, 182, 2); btx(MS.plaqueAuth, 456, 12, '#b89454');
    _fr(c, '#1c222a', 336, 256, 176, 256);
    for (let i = 0; i < 56; i += 1) _fr(c, i & 1 ? 'rgba(210,222,236,.06)' : 'rgba(8,12,16,.14)', 338, 260 + rng() * 248, 172, 1.4);
    sr('#526070', 3, 344, 266, 160, 236); sr('#2c3642', 1.5, 350, 272, 148, 224);
    tx('HELIOS-07 // M-01A', 424, 336, '#cfd9e3', F(12.5, 900)); _fr(c, '#607080', 362, 356, 124, 1.5);
    tx('5.56 · SER 07-1986', 424, 378, '#b4c2d0', F(12, 800)); tx('7075-T6 FORGED', 424, 412, '#8fa0b2', F(10.5, 700));
    tx('TYPE-III HARDCOAT', 424, 434, '#7d8e9e', F(9.5, 700)); dot(424, 470, 12, '#242c36', '#98a8b8'); tx('07', 424, 470, '#cfd9e3', F(10, 900));
  }, (d) => _fillSplitRgba(d, w, h, 256, [22, 51, 79], [34, 27, 19]), 4);
  tex.anisotropy = 4; tex.width = w; tex.height = h; tex.emissiveIntensity = MS.emissiveIntensity; tex.materialSpec = MS;
  _r50AtlasTexCache.set(seed, tex);
  return tex;
}
