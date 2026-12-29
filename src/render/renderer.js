// Three.js WebGL 2 renderer with procedural PMREM reflections, stormy Sky Dome, GPU 3D rain streaks,
// high-detail WeaponViewmodel, pooled tracers/sparks/brass casings, and quality/dynamic-resolution scaling.

import * as THREE from 'three';
import { GAME_CONFIG } from '../config/gameConfig.js';
import { t } from '../i18n/i18n.js';
import {
  createNightEnvironmentMap,
  createBulletHoleTexture,
  createGlassCrackTexture,
  createSmokePuffTexture,
  createBloodSplatterTexture,
} from './proceduralTextures.js';
import {
  createRainNightSkyDome,
  createRainSystem,
  createRainSplashSystem,
  computeStormLightning,
} from './weatherFx.js';
import { getWindGust } from '../level/livingWorld.js';
import { clampDecalToColliderFace } from '../physics/collision.js';
import { WeaponViewmodel } from './weaponViewmodel.js';
import { PlanarReflectionPass } from './planarReflection.js';
import { CinemaPostProcess } from './postProcess.js';

export class WebGL2UnavailableError extends Error {
  constructor(message) {
    super(message);
    this.name = 'WebGL2UnavailableError';
  }
}

// Pure deterministic anti-clipping solver for player weapon-mounted flashlight SpotLight & volumetric beam cone:
// Pulls light origin behind wall clearance & shortens cone length so beams NEVER poke through walls/doors!
export function computeClampedFlashlightPose(targetDist = 18.0, beamBaseLen = 8.4) {
  const safeDist = Math.max(0.14, Number.isFinite(Number(targetDist)) ? Number(targetDist) : 18.0);
  const spotDist = Math.min(0.36, Math.max(0.06, safeDist - 0.12));
  const beamStartDist = Math.min(0.48, Math.max(0.08, safeDist - 0.14));
  const availLen = Math.max(0, safeDist - beamStartDist - 0.06);
  const beamScaleZ = availLen > 0.05 ? Math.min(1.0, availLen / Math.max(0.1, beamBaseLen)) : 0;
  return {
    spotZ: -Number(spotDist.toFixed(4)),
    beamStartZ: -Number(beamStartDist.toFixed(4)),
    beamScaleZ: Number(beamScaleZ.toFixed(4)),
    beamVisible: beamScaleZ > 0.01,
  };
}

export class GameRenderer {
  constructor(container, settings) {
    this.container = container;
    this.settings = { ...GAME_CONFIG.defaultSettings, ...settings };

    // Explicit WebGL 2 check required by gun.md §7
    const testCanvas = document.createElement('canvas');
    const gl2 = testCanvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' });
    if (!gl2) {
      throw new WebGL2UnavailableError(t('err.webglMissing'));
    }

    this.renderer = new THREE.WebGLRenderer({
      canvas: testCanvas,
      context: gl2,
      antialias: this.settings.quality !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.autoClear = false;
    this.renderer.shadowMap.enabled = this.settings.quality !== 'low';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(GAME_CONFIG.graphics.skyColor);
    // Keep subtle base exponential fog so CinemaPostProcess volumetric height fog carries the main atmospheric layers
    this.scene.fog = new THREE.FogExp2(GAME_CONFIG.graphics.fogColor, GAME_CONFIG.graphics.fogDensity * 0.36);

    // One-time procedural PMREM night-sky + warm-lamp environment map for wet concrete & metal reflections!
    this.envRenderTarget = createNightEnvironmentMap(this.renderer);
    this.scene.environment = this.envRenderTarget.texture;
    if ('environmentIntensity' in this.scene) {
      this.scene.environmentIntensity = 0.85;
    }

    this.camera = new THREE.PerspectiveCamera(
      GAME_CONFIG.player.baseFov,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.05,
      480
    );
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);

    // Stormy Rain-Night Sky Dome, GPU Camera-Local Rain Streaks & Ground Impact Splashes
    this.skyDome = createRainNightSkyDome();
    this.scene.add(this.skyDome.mesh);
    this.rainSystem = createRainSystem(1600);
    this.scene.add(this.rainSystem.mesh);
    this.splashSystem = createRainSplashSystem(240);
    this.scene.add(this.splashSystem.mesh);

    // Dynamic resolution state
    this.resScale = 1.0;
    this._resAdjustTimer = 0;

    // Dedicated depth-cleared viewmodel overlay scene (guarantees zero weapon-wall clipping!)
    this.viewmodelScene = new THREE.Scene();
    this.viewmodelScene.environment = this.envRenderTarget.texture;
    if ('environmentIntensity' in this.viewmodelScene) {
      this.viewmodelScene.environmentIntensity = 0.95;
    }
    this.viewmodelCamera = new THREE.PerspectiveCamera(
      58,
      window.innerWidth / Math.max(1, window.innerHeight),
      0.02,
      10
    );
    this.viewmodelScene.add(this.viewmodelCamera);

    // Balanced rainy-night key + warm facility side rim light for brushed gunmetal readability
    const vmHemi = new THREE.HemisphereLight(0x9bc8f8, 0x263445, 1.15);
    const vmKey = new THREE.DirectionalLight(0xd4e8ff, 1.55);
    vmKey.position.set(-1.5, 2.2, 1.2);
    const vmRim = new THREE.DirectionalLight(0xffcb78, 0.9);
    vmRim.position.set(1.8, 0.9, -1.6);
    this.viewmodelScene.add(vmHemi, vmKey, vmRim);

    // High-detail procedural M-01 assault rifle viewmodel
    this.weaponView = new WeaponViewmodel(this.viewmodelCamera);

    // High-impact world-space dynamic muzzle flash point light vividly illuminating dark rainy walls & puddles!
    this.worldMuzzleLight = new THREE.PointLight(0xffb448, 0, 18, 1.35);
    this.worldMuzzleLight.position.set(0, -0.04, -0.78);
    this.camera.add(this.worldMuzzleLight);

    // Toggleable weapon-mounted tactical flashlight (KeyT): calibrated SureFire-style SpotLight
    // with soft wide penumbra (0.72) & distance-adaptive intensity preventing 1.5m close-wall whiteout!
    this.flashlightSpot = new THREE.SpotLight(0xdff2ff, 0, 48, Math.PI * 0.215, 0.72, 1.42);
    this.flashlightSpot.castShadow = false;
    this.flashlightSpot.position.set(0.14, -0.09, -0.36);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0.0, -0.04, -18.0);
    this.camera.add(this.flashlightSpot, this.flashlightTarget);
    this.flashlightSpot.target = this.flashlightTarget;
    this._flashlightIntensityCur = 0;

    const beamLen = 8.4;
    const beamGeo = new THREE.CylinderGeometry(0.045, 1.85, beamLen, 20, 1, true);
    beamGeo.translate(0, -beamLen * 0.5, 0);
    beamGeo.rotateX(Math.PI / 2); // cone expands forward along -Z!
    this.flashlightBeamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uOpacity: { value: 0.068 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        void main() {
          vec3 N = normalize(vNormalV);
          vec3 V = normalize(vViewPos);
          float edgeSoft = pow(abs(dot(N, V)), 1.55);
          // vUv.y = 1 near flashlight lens, 0 at far cone end
          float nearFade = 1.0 - smoothstep(0.88, 1.0, vUv.y);
          float farFade = smoothstep(0.0, 0.72, vUv.y);
          float alpha = edgeSoft * nearFade * farFade * uOpacity;
          gl_FragColor = vec4(0.76, 0.88, 1.0, alpha);
        }
      `,
    });
    this.flashlightBeamMesh = new THREE.Mesh(beamGeo, this.flashlightBeamMat);
    this.flashlightBeamMesh.position.set(0.16, -0.10, -0.48);
    this.flashlightBeamMesh.visible = false;
    this.flashlightBeamMesh.frustumCulled = false;
    this.flashlightBeamMesh.renderOrder = 5;
    this.camera.add(this.flashlightBeamMesh);
    this._flashlightOn = false;

    // Group non-hero pooled combat FX (sparks, decals, casings, smoke, splash rings) to skip in PlanarReflectionPass!
    this.fxReflectionHideGroup = new THREE.Group();
    this.fxReflectionHideGroup.name = 'fx_reflection_hide';
    this.scene.add(this.fxReflectionHideGroup);

    // Dynamic world-space ballistic impact flash light (bright orange metal spark flash / blue-white electric bulb & screen arc!)
    this.impactFlashLight = new THREE.PointLight(0xffbe5c, 0, 11, 1.5);
    this.impactFlashLight.position.set(0, -100, 0);
    this.scene.add(this.impactFlashLight);
    this._impactFlashTimer = 0;

    // Pooled VFX (tracers, multi-material impact bursts, bouncing brass casings, muzzle smoke, decals & water splash rings)
    this.tracers = [];
    this.impacts = [];
    this.casings = [];
    this.smokeWisps = [];
    this.bulletDecals = [];
    this.glassDecals = [];
    this.bloodDecals = [];
    this.waterImpactRings = [];
    this._nextDecalIndex = 0;
    this._nextGlassDecalIndex = 0;
    this._nextBloodDecalIndex = 0;
    this._nextWaterRingIndex = 0;
    this.onShellBounce = null;
    this._initFxPools();

    // M1.1 Real-Time Planar Reflections & Cinema Post-Processing (SSAO, Contact Shadows, Volumetric Fog, Bloom, ACES, FXAA)
    const initW = this.container.clientWidth || window.innerWidth;
    const initH = this.container.clientHeight || window.innerHeight;
    this.planarReflection = new PlanarReflectionPass(initW, initH);
    this.postProcess = new CinemaPostProcess(this.renderer, initW, initH);
    this._moonDirVec = new THREE.Vector3(-42, 68, 36).normalize();

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);
    this.applySettings(this.settings);
    this._onResize();
  }

  get weaponRoot() {
    return this.weaponView.root;
  }

  getDomElement() {
    return this.renderer.domElement;
  }

  applySettings(settings) {
    this.settings = { ...this.settings, ...settings };
    const isLow = this.settings.quality === 'low';
    this.renderer.shadowMap.enabled = !isLow;
    this.renderer.shadowMap.needsUpdate = true;
    this.rainSystem.setQuality(this.settings.quality);
    this.splashSystem.setQuality(this.settings.quality);

    if (isLow) {
      this.resScale = Math.min(this.resScale, 0.82);
      this.scene.fog.density = GAME_CONFIG.graphics.fogDensity * 0.65;
    } else {
      this.resScale = 1.0;
      this.scene.fog.density = GAME_CONFIG.graphics.fogDensity * 0.36;
    }
    this.planarReflection?.setEnabled(!isLow);
    this.postProcess?.setQuality(this.settings.quality);
    this._updatePixelRatio();
  }

  updateDynamicResolution(dt, currentFps) {
    if (!this.settings.dynamicResolution) return;
    this._resAdjustTimer += dt;
    if (this._resAdjustTimer < 1.2) return;
    this._resAdjustTimer = 0;

    const maxScale = this.settings.quality === 'low' ? 0.85 : GAME_CONFIG.graphics.dynamicResolutionMax;
    const minScale = GAME_CONFIG.graphics.dynamicResolutionMin;

    let nextScale = this.resScale;
    if (currentFps < GAME_CONFIG.graphics.targetFpsLow) {
      nextScale = Math.max(minScale, this.resScale - 0.08);
    } else if (currentFps > GAME_CONFIG.graphics.targetFpsHigh) {
      nextScale = Math.min(maxScale, this.resScale + 0.05);
    }
    if (Math.abs(nextScale - this.resScale) > 0.01) {
      this.resScale = nextScale;
      this._updatePixelRatio();
    }
  }

  _updatePixelRatio() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const dpr = window.devicePixelRatio || 1;
    // Cap effective render buffer at native 1920x1080 max so macOS Retina never wastes 2.25x fill-rate (2880x1620)!
    const maxCapDpr = w >= 1600 ? 1.0 : Math.min(dpr, 1.25);
    const baseDpr = this.settings.quality === 'low' ? Math.min(1.0, maxCapDpr) : maxCapDpr;
    const appliedDpr = Math.max(0.6, baseDpr * this.resScale);
    this.renderer.setPixelRatio(appliedDpr);
    const bufW = Math.max(2, Math.round(w * appliedDpr));
    const bufH = Math.max(2, Math.round(h * appliedDpr));
    this.planarReflection?.setSize(bufW, bufH);
    this.postProcess?.setSize(bufW, bufH);
  }

  _onResize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.viewmodelCamera.aspect = aspect;
    this.viewmodelCamera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this._updatePixelRatio();
  }

  _initFxPools() {
    // Pooled tracers with additive glow
    const tracerGeo = new THREE.CylinderGeometry(0.013, 0.013, 1, 5);
    tracerGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 22; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffe699,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(tracerGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.tracers.push({ mesh, mat, life: 0, maxLife: 0.075 });
    }

    // Pooled directional ballistic sparks, electric arcs, glass shards & concrete debris chunks (64 slots!)
    const sparkGeo = new THREE.BoxGeometry(0.024, 0.024, 0.24);
    for (let i = 0; i < 64; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffd06e,
        transparent: true,
        opacity: 0.98,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      this.fxReflectionHideGroup.add(mesh);
      this.impacts.push({
        mesh,
        mat,
        life: 0,
        maxLife: 0.34,
        vx: 0,
        vy: 0,
        vz: 0,
        stretch: true,
        floorY: -10,
        sx: 1,
        sy: 1,
        sz: 1,
      });
    }

    // Pooled ejected brass shell casings with real floor bouncing & clink callback!
    const casingGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.036, 6);
    casingGeo.rotateZ(Math.PI / 2);
    const casingMat = new THREE.MeshStandardMaterial({
      color: 0xe3b852,
      roughness: 0.26,
      metalness: 0.92,
    });
    for (let i = 0; i < 16; i += 1) {
      const mesh = new THREE.Mesh(casingGeo, casingMat);
      mesh.visible = false;
      this.fxReflectionHideGroup.add(mesh);
      this.casings.push({ mesh, life: 0, maxLife: 1.35, vx: 0, vy: 0, vz: 0, floorY: 0, bounces: 0 });
    }

    // Pooled ultra-soft radial Gaussian muzzle smoke wisps (zero square borders!)
    const smokeTex = createSmokePuffTexture();
    const smokeGeo = new THREE.PlaneGeometry(0.24, 0.24);
    for (let i = 0; i < 16; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        map: smokeTex,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(smokeGeo, mat);
      mesh.visible = false;
      this.fxReflectionHideGroup.add(mesh);
      this.smokeWisps.push({ mesh, mat, life: 0, maxLife: 0.56, vx: 0, vy: 0, vz: 0 });
    }

    // Pooled persistent concrete/metal bullet-hole decals (32 recycled decals, zero GC!)
    const decalTex = createBulletHoleTexture();
    const decalGeo = new THREE.PlaneGeometry(0.19, 0.19);
    const decalMat = new THREE.MeshBasicMaterial({
      map: decalTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    for (let i = 0; i < 32; i += 1) {
      const mesh = new THREE.Mesh(decalGeo, decalMat);
      mesh.visible = false;
      this.fxReflectionHideGroup.add(mesh);
      this.bulletDecals.push(mesh);
    }

    // Pooled spiderweb glass-crack decals when shooting Control Room or Cable Car windows!
    const glassTex = createGlassCrackTexture();
    const glassGeo = new THREE.PlaneGeometry(0.32, 0.32);
    const glassMat = new THREE.MeshBasicMaterial({
      map: glassTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    for (let i = 0; i < 12; i += 1) {
      const mesh = new THREE.Mesh(glassGeo, glassMat);
      mesh.visible = false;
      this.fxReflectionHideGroup.add(mesh);
      this.glassDecals.push(mesh);
    }

    // Pooled wet crimson arterial blood-splatter decals projected onto walls & floors behind shot enemies!
    const bloodTex = createBloodSplatterTexture();
    const bloodGeo = new THREE.PlaneGeometry(0.68, 0.68);
    const bloodMat = new THREE.MeshStandardMaterial({
      map: bloodTex,
      transparent: true,
      roughness: 0.12,
      metalness: 0.10,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    });
    for (let i = 0; i < 24; i += 1) {
      const mesh = new THREE.Mesh(bloodGeo, bloodMat);
      mesh.visible = false;
      this.fxReflectionHideGroup.add(mesh);
      this.bloodDecals.push(mesh);
    }

    // Pooled expanding water-impact splash rings when bullets hit spillway/drainage water!
    const ringGeo = new THREE.RingGeometry(0.14, 0.24, 16);
    ringGeo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 8; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xaad8ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.visible = false;
      this.fxReflectionHideGroup.add(mesh);
      this.waterImpactRings.push({ mesh, mat, life: 0, maxLife: 0.72 });
    }

    // R10 Pillar 1: Zero-allocation pooled high-pressure swirling cold-CO2 vapor plume (42 slots, 1 GPU Points DC, hidden when idle!)
    const CO2_SLOTS = 42;
    this._co2Pos = new Float32Array(CO2_SLOTS * 3);
    this._co2Meta = new Float32Array(CO2_SLOTS * 3); // x: alpha, y: size, z: seed/spin
    this._co2Pool = [];
    for (let i = 0; i < CO2_SLOTS; i += 1) {
      this._co2Pool.push({ life: 0, maxLife: 0.85, vx: 0, vy: 0, vz: 0, swirl: (i % 2 === 0 ? 1 : -1) * (1.2 + (i % 5) * 0.22), seed: i * 1.73 });
    }
    this._co2Geo = new THREE.BufferGeometry();
    this._co2Geo.setAttribute('position', new THREE.BufferAttribute(this._co2Pos, 3));
    this._co2Geo.setAttribute('aMeta', new THREE.BufferAttribute(this._co2Meta, 3));
    this._co2Mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        attribute vec3 aMeta;
        varying float vAlpha;
        varying float vSeed;
        void main() {
          vAlpha = aMeta.x;
          vSeed = aMeta.z;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = clamp(aMeta.y * (340.0 / max(1.0, -mv.z)), 0.0, 148.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying float vAlpha;
        varying float vSeed;
        void main() {
          if (vAlpha <= 0.002) discard;
          vec2 uv = gl_PointCoord - 0.5;
          float ang = atan(uv.y, uv.x) + vSeed + uTime * 1.4;
          float r = length(uv);
          // Non-circular turbulent swirling cold-CO2 cloud lobes (zero circular disc artifact, zero bloom blowout!)
          float lobe = 0.34 + 0.09 * sin(ang * 3.0 + vSeed) + 0.06 * cos(ang * 5.0 - vSeed * 1.7);
          float cloud = smoothstep(lobe, 0.04, r) * (0.72 + 0.28 * sin(uv.x * 11.0 + vSeed) * cos(uv.y * 11.0 - vSeed));
          float alpha = clamp(cloud * vAlpha, 0.0, 0.32);
          if (alpha < 0.004) discard;
          gl_FragColor = vec4(vec3(0.74, 0.82, 0.88), alpha);
        }
      `,
    });
    this.co2PlumePoints = new THREE.Points(this._co2Geo, this._co2Mat);
    this.co2PlumePoints.frustumCulled = false;
    this.co2PlumePoints.visible = false;
    this.fxReflectionHideGroup.add(this.co2PlumePoints);
    this._co2EmitAccum = 0;
  }

  // Feeds zero-allocation swirling white cold-CO2 gas plume puffs while a ruptured extinguisher vents!
  emitCo2VentPuffs(origin, dir, intensity = 1.0, countOverride = null) {
    if (!origin || !this._co2Pool) return;
    const dx = dir?.x ?? 0;
    const dy = dir?.y ?? 0.2;
    const dz = dir?.z ?? 1;
    const emitN = countOverride ?? Math.max(1, Math.round(intensity * 2.5));
    let spawned = 0;
    for (let i = 0; i < this._co2Pool.length && spawned < emitN; i += 1) {
      const p = this._co2Pool[i];
      if (p.life > 0) continue;
      p.maxLife = 0.58 + Math.random() * 0.42;
      p.life = p.maxLife;
      const jetSpd = (1.85 + Math.random() * 1.35) * (0.45 + intensity * 0.65);
      p.vx = dx * jetSpd + (Math.random() - 0.5) * 0.72;
      p.vy = dy * jetSpd + (Math.random() - 0.38) * 0.52;
      p.vz = dz * jetSpd + (Math.random() - 0.5) * 0.72;
      const i3 = i * 3;
      this._co2Pos[i3] = origin.x + (Math.random() - 0.5) * 0.05;
      this._co2Pos[i3 + 1] = origin.y + (Math.random() - 0.5) * 0.05;
      this._co2Pos[i3 + 2] = origin.z + (Math.random() - 0.5) * 0.05;
      this._co2Meta[i3] = 0.28 * intensity;
      this._co2Meta[i3 + 1] = 0.36;
      this._co2Meta[i3 + 2] = p.seed;
      spawned += 1;
    }
    if (spawned > 0) {
      this.co2PlumePoints.visible = true;
    }
  }

  spawnTracer(start, end, isEnemy = false, floorY = 0) {
    const slot = this.tracers.find((t) => t.life <= 0) || this.tracers[0];
    const p1 = new THREE.Vector3(start.x, start.y, start.z);
    const p2 = new THREE.Vector3(end.x, end.y, end.z);
    const dist = p1.distanceTo(p2);
    if (dist < 0.1) return;

    slot.mesh.position.copy(p1).lerp(p2, 0.5);
    slot.mesh.lookAt(p2);
    slot.mesh.scale.set(1, 1, Math.min(dist, 46));
    slot.mat.color.setHex(isEnemy ? 0xff7652 : 0xffe89e);
    slot.mat.opacity = 0.9;
    slot.mesh.visible = true;
    slot.life = slot.maxLife;

    if (!isEnemy) {
      this._spawnEjectedCasing(floorY);
      this._spawnMuzzleSmoke(start);
    }
  }

  _spawnMuzzleSmoke(pos) {
    const slot = this.smokeWisps.find((s) => s.life <= 0) || this.smokeWisps[0];
    slot.mesh.position.set(pos.x, pos.y + 0.02, pos.z);
    slot.mesh.scale.setScalar(0.55);
    slot.mat.color.setHex(0xd4e2f0);
    slot.mat.opacity = 0.24;
    slot.vx = (Math.random() - 0.5) * 0.35;
    slot.vy = 0.55 + Math.random() * 0.35;
    slot.vz = (Math.random() - 0.5) * 0.35;
    slot.life = slot.maxLife;
    slot.mesh.visible = true;
  }

  // Reuses existing smokeWisps pool (zero extra Draw Call!) for brief pale-grey gunsmoke curling off enemy carbine bursts!
  spawnEnemyMuzzleSmoke(pos) {
    if (!pos) return;
    for (let i = 0; i < 2; i += 1) {
      const slot = this.smokeWisps.find((s) => s.life <= 0) || this.smokeWisps[0];
      slot.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.06,
        pos.y + 0.02 + i * 0.04,
        pos.z + (Math.random() - 0.5) * 0.06
      );
      slot.mesh.scale.setScalar(0.48 + i * 0.18);
      slot.mat.color.setHex(0xc4d0dc);
      slot.mat.opacity = 0.22 - i * 0.04;
      slot.vx = (Math.random() - 0.5) * 0.28;
      slot.vy = 0.38 + Math.random() * 0.26 + i * 0.12;
      slot.vz = (Math.random() - 0.5) * 0.28;
      slot.maxLife = 0.72;
      slot.life = 0.72 - i * 0.08;
      slot.mesh.visible = true;
    }
  }

  _spawnEjectedCasing(floorY = 0) {
    const slot = this.casings.find((c) => c.life <= 0) || this.casings[0];
    const portWorld = this.weaponView.getEjectionPortWorldPosition(this.camera);
    slot.mesh.position.copy(portWorld);
    slot.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);

    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const vel = right.multiplyScalar(1.75 + Math.random() * 0.75).add(up.multiplyScalar(1.05 + Math.random() * 0.45));
    slot.vx = vel.x;
    slot.vy = vel.y;
    slot.vz = vel.z;
    slot.floorY = floorY + 0.015;
    slot.bounces = 0;
    slot.life = slot.maxLife;
    slot.mesh.visible = true;
  }

  // R03: Reuses existing brass casing pool (zero extra Draw Call!) to eject spinning bouncing casings when enemies fire!
  spawnEnemyEjectedCasing(portPos, ejectDir, floorY = 0) {
    if (!portPos || !ejectDir) return;
    const slot = this.casings.find((c) => c.life <= 0) || this.casings[0];
    slot.mesh.position.set(portPos.x, portPos.y, portPos.z);
    slot.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    const speed = 2.05 + Math.random() * 0.75;
    slot.vx = ejectDir.x * speed + (Math.random() - 0.5) * 0.35;
    slot.vy = Math.max(0.85, ejectDir.y * speed) + Math.random() * 0.45;
    slot.vz = ejectDir.z * speed + (Math.random() - 0.5) * 0.35;
    slot.floorY = floorY + 0.018;
    slot.bounces = 0;
    slot.life = slot.maxLife;
    slot.mesh.visible = true;
  }

  // Multi-material physical ballistic impact VFX:
  // - metal: blazing velocity-stretched orange-white sparks bouncing off floor + warm impact flash + dent decal
  // - electric / bulb / screen: electric blue-white HV arcs + tumbling glass shards + electrical smoke + arc flash
  // - glass: glittering spinning glass shards + spiderweb shatter crack decal
  // - water: vertical water spray plume + droplets + concentric surface splash rings
  // - concrete: tumbling concrete debris chips + billowing dust cloud + crater decal
  spawnImpact(point, normal, isEnemyHit = false, surface = 'concrete', floorY = -10, collider = null) {
    const matType = isEnemyHit ? 'enemy' : surface || 'concrete';
    const nx = normal ? normal.x : 0;
    const ny = normal ? normal.y : 1;
    const nz = normal ? normal.z : 0;

    // Trigger bright localized dynamic flash light on metallic sparks, enclosures, transformers, bulbs & screens!
    if (
      matType === 'metal' ||
      matType === 'metal_enclosure' ||
      matType === 'co2_extinguisher' ||
      matType === 'cctv_camera' ||
      matType === 'electric' ||
      matType === 'bulb' ||
      matType === 'screen'
    ) {
      const isElectric = matType !== 'metal' && matType !== 'metal_enclosure' && matType !== 'co2_extinguisher';
      this.impactFlashLight.color.setHex(isElectric ? 0x7be6ff : 0xffbe55);
      this.impactFlashLight.position.set(point.x + nx * 0.14, point.y + ny * 0.14, point.z + nz * 0.14);
      this.impactFlashLight.intensity = isElectric ? 34.0 : 24.0;
      this._impactFlashTimer = isElectric ? 0.11 : 0.075;
    }

    const emitParticles = (count, opts) => {
      for (let k = 0; k < count; k += 1) {
        const slot = this.impacts.find((p) => p.life <= 0);
        if (!slot) break;
        slot.mesh.position.set(point.x, point.y, point.z);
        const col = Array.isArray(opts.colors)
          ? opts.colors[k % opts.colors.length]
          : opts.color;
        slot.mat.color.setHex(col);
        slot.mat.blending = opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending;
        slot.mat.opacity = opts.opacity ?? 0.98;
        slot.mat.needsUpdate = true;
        slot.stretch = Boolean(opts.stretch);
        slot.sx = opts.sx ?? 1;
        slot.sy = opts.sy ?? 1;
        slot.sz = opts.sz ?? 1;
        slot.floorY = floorY;
        slot.maxLife = opts.life * (0.72 + Math.random() * 0.56);
        slot.life = slot.maxLife;
        const sp = opts.speed * (0.65 + Math.random() * 0.7);
        slot.vx = (nx * (opts.normalBias ?? 0.85) + (Math.random() - 0.5) * 1.65) * sp;
        slot.vy = (ny * (opts.normalBias ?? 0.85) + (opts.upBias ?? 0.45) + (Math.random() - 0.35) * 1.1) * sp;
        slot.vz = (nz * (opts.normalBias ?? 0.85) + (Math.random() - 0.5) * 1.65) * sp;
        slot.mesh.visible = true;
      }
    };

    if (matType === 'metal' || matType === 'metal_enclosure' || matType === 'co2_extinguisher') {
      // Shower of blazing incandescent orange-white velocity-stretched metallic sparks + long glancing ricochet streaks!
      emitParticles(14, {
        colors: [0xfff4c2, 0xffc84a, 0xff8a2b],
        additive: true,
        stretch: true,
        sx: 0.75,
        sy: 0.75,
        sz: 1.55,
        speed: 6.5,
        life: 0.46,
        upBias: 0.52,
      });
      emitParticles(2, {
        colors: [0xffffff, 0xffe49e],
        additive: true,
        stretch: true,
        sx: 0.65,
        sy: 0.65,
        sz: 2.35,
        speed: 10.5,
        life: 0.30,
        normalBias: 0.55,
        upBias: 0.35,
      });
    } else if (matType === 'electric' || matType === 'pa_horn') {
      // Metal sparks + high-voltage electric cyan-white arc streaks (also for shot outdoor PA horns!)
      emitParticles(10, {
        colors: [0xffe07d, 0xff9830],
        additive: true,
        stretch: true,
        sx: 0.75,
        sy: 0.75,
        sz: 1.4,
        speed: 5.8,
        life: 0.44,
        upBias: 0.5,
      });
      emitParticles(10, {
        colors: [0xb8f4ff, 0x45d6ff, 0xffffff],
        additive: true,
        stretch: true,
        sx: 0.9,
        sy: 0.9,
        sz: 1.75,
        speed: 5.0,
        life: 0.34,
        upBias: 0.35,
      });
    } else if (matType === 'bulb' || matType === 'screen' || matType === 'cctv_camera') {
      // Cascading glowing electric filament/circuit sparks + glittering tumbling glass shards!
      emitParticles(12, {
        colors: matType === 'bulb' ? [0xffffff, 0x9ceeff, 0xffe699] : [0x76ebff, 0xffb84d, 0xffffff],
        additive: true,
        stretch: true,
        sx: 0.85,
        sy: 0.85,
        sz: 1.6,
        speed: 4.8,
        life: 0.52,
        normalBias: matType === 'bulb' ? 0.25 : 0.9,
        upBias: matType === 'bulb' ? -0.35 : 0.3,
      });
      emitParticles(12, {
        colors: [0xdcf6ff, 0xa8d8ee, 0xffffff],
        additive: false,
        stretch: false,
        sx: 2.1,
        sy: 1.8,
        sz: 0.14,
        speed: 3.8,
        life: 0.62,
        opacity: 0.88,
        normalBias: matType === 'bulb' ? 0.2 : 0.8,
        upBias: matType === 'bulb' ? -0.25 : 0.4,
      });
    } else if (matType === 'glass' || matType === 'glass_crack') {
      emitParticles(matType === 'glass_crack' ? 9 : 12, {
        colors: [0xd8f5ff, 0x9fd8f0, 0xffffff],
        additive: false,
        stretch: false,
        sx: matType === 'glass_crack' ? 1.5 : 2.2,
        sy: matType === 'glass_crack' ? 1.3 : 1.9,
        sz: 0.14,
        speed: 4.1,
        life: 0.56,
        opacity: 0.86,
        upBias: 0.45,
      });
    } else if (matType === 'glass_shatter') {
      // Dramatic full-pane blowout: dense volley of spinning reflective glass shards spraying & bouncing on concrete!
      emitParticles(26, {
        colors: [0xe6f8ff, 0xa8daf0, 0x7eb6ce, 0xffffff],
        additive: false,
        stretch: false,
        sx: 3.1,
        sy: 2.3,
        sz: 0.16,
        speed: 5.2,
        life: 0.88,
        opacity: 0.90,
        normalBias: 0.68,
        upBias: 0.32,
      });
    } else if (matType === 'ceramic') {
      // Shattered enamel/porcelain mug shards + splashing dark espresso droplets!
      emitParticles(14, {
        colors: [0xdde3e8, 0xc3ccd4, 0x203246, 0x45352d],
        additive: false,
        stretch: false,
        sx: 1.9,
        sy: 1.5,
        sz: 0.15,
        speed: 3.4,
        life: 0.64,
        opacity: 0.94,
        normalBias: 0.45,
        upBias: 0.72,
      });
      emitParticles(8, {
        colors: [0x2b1407, 0x1a0b04],
        additive: false,
        stretch: true,
        sx: 0.95,
        sy: 0.95,
        sz: 1.15,
        speed: 2.8,
        life: 0.42,
        opacity: 0.90,
        normalBias: 0.35,
        upBias: 0.85,
      });
    } else if (matType === 'water') {
      emitParticles(11, {
        colors: [0xe0f4ff, 0xb8dff5],
        additive: true,
        stretch: true,
        sx: 1.4,
        sy: 1.4,
        sz: 1.15,
        speed: 3.6,
        life: 0.42,
        normalBias: 0.4,
        upBias: 1.35,
      });
    } else if (matType === 'enemy' || matType === 'enemy_head') {
      // Rich high-velocity arterial blood spray droplets (velocity-stretched crimson arcs + dark mist!)
      emitParticles(16, {
        colors: [0x990b12, 0xc4121a, 0x5c060a],
        additive: false,
        stretch: true,
        sx: 1.05,
        sy: 1.05,
        sz: 1.35,
        speed: 4.8,
        life: 0.48,
        opacity: 0.94,
        normalBias: 0.65,
        upBias: 0.42,
      });
      // Helmet composite/Kevlar sparks on headshots!
      if (matType === 'enemy_head') {
        emitParticles(6, {
          colors: [0xfff0b8, 0xffb84d],
          additive: true,
          stretch: true,
          sx: 0.7,
          sy: 0.7,
          sz: 1.3,
          speed: 5.2,
          life: 0.28,
          upBias: 0.6,
        });
      }
      // Billowing dark-crimson arterial blood mist puffs at wound impact!
      for (let bm = 0; bm < 2; bm += 1) {
        const wisp = this.smokeWisps.find((s) => s.life <= 0) || this.smokeWisps[0];
        wisp.mesh.position.set(
          point.x + nx * 0.08 + (Math.random() - 0.5) * 0.10,
          point.y + (Math.random() - 0.5) * 0.08,
          point.z + nz * 0.08 + (Math.random() - 0.5) * 0.10
        );
        wisp.mesh.scale.setScalar(0.75 + bm * 0.25);
        wisp.mat.color.setHex(bm === 0 ? 0x8f0b12 : 0x520408);
        wisp.mat.opacity = 0.62;
        wisp.vx = nx * 0.75 + (Math.random() - 0.5) * 0.5;
        wisp.vy = 0.25 + Math.random() * 0.35;
        wisp.vz = nz * 0.75 + (Math.random() - 0.5) * 0.5;
        wisp.life = 0.46;
        wisp.mesh.visible = true;
      }
    } else {
      // Concrete / stone / wood / dirt debris chips
      emitParticles(9, {
        colors: matType === 'dirt' ? [0x6e5945, 0x524234] : [0x9aa6b2, 0x74808c, 0xc4cfd8],
        additive: false,
        stretch: false,
        sx: 1.7,
        sy: 1.5,
        sz: 0.22,
        speed: 3.4,
        life: 0.42,
        opacity: 0.92,
        upBias: 0.55,
      });
    }

    // Billowing dust puff for concrete/dirt, electrical smoke for bulb/screen/electric, or misty spray plume for water!
    if (
      matType === 'concrete' ||
      matType === 'dirt' ||
      matType === 'water' ||
      matType === 'bulb' ||
      matType === 'screen' ||
      matType === 'cctv_camera' ||
      matType === 'pa_horn' ||
      matType === 'electric'
    ) {
      const smokeCount = matType === 'water' || matType === 'bulb' || matType === 'screen' || matType === 'cctv_camera' || matType === 'pa_horn' ? 2 : 1;
      for (let sc = 0; sc < smokeCount; sc += 1) {
        const wisp = this.smokeWisps.find((s) => s.life <= 0) || this.smokeWisps[0];
        wisp.mesh.position.set(
          point.x + nx * 0.08 + (Math.random() - 0.5) * 0.12,
          point.y + (matType === 'water' ? 0.25 + sc * 0.22 : 0.04),
          point.z + nz * 0.08 + (Math.random() - 0.5) * 0.12
        );
        wisp.mesh.scale.setScalar(matType === 'water' ? 1.05 : matType === 'bulb' || matType === 'screen' ? 0.85 : 0.72);
        wisp.mat.color.setHex(
          matType === 'water'
            ? 0xd6f0ff
            : matType === 'bulb' || matType === 'screen' || matType === 'cctv_camera' || matType === 'pa_horn' || matType === 'electric'
              ? 0xc6d8e8
              : matType === 'dirt'
                ? 0x7a6a58
                : 0xb4c2d0
        );
        wisp.mat.opacity = matType === 'water' ? 0.52 : 0.42;
        wisp.vx = nx * 0.5 + (Math.random() - 0.5) * 0.35;
        wisp.vy = matType === 'water' ? 2.6 + sc * 0.8 : matType === 'bulb' ? 0.35 : 0.72;
        wisp.vz = nz * 0.5 + (Math.random() - 0.5) * 0.35;
        wisp.life = wisp.maxLife;
        wisp.mesh.visible = true;
      }
    }

    // Water expanding surface splash rings (double concentric ring!)
    if (matType === 'water') {
      for (let r = 0; r < 2; r += 1) {
        const ring = this.waterImpactRings[this._nextWaterRingIndex];
        this._nextWaterRingIndex = (this._nextWaterRingIndex + 1) % this.waterImpactRings.length;
        ring.mesh.position.set(point.x, point.y + 0.03 + r * 0.005, point.z);
        ring.mesh.scale.setScalar(0.30 + r * 0.24);
        ring.mat.opacity = 0.88 - r * 0.2;
        ring.life = ring.maxLife * (1 - r * 0.2);
        ring.mesh.visible = true;
      }
      return;
    }

    // No static flat decal on shattered bulbs, dead screens, ceramic mug, or destructible windows!
    if (
      matType === 'bulb' ||
      matType === 'screen' ||
      matType === 'ceramic' ||
      matType === 'co2_extinguisher' ||
      matType === 'cctv_camera' ||
      matType === 'pa_horn' ||
      matType === 'glass_crack' ||
      matType === 'glass_shatter'
    ) {
      return;
    }

    // Spiderweb glass-crack decal for glass windows (clamped inside pane bounds -> zero edge overhang!)
    if (matType === 'glass' && normal) {
      const decal = this.glassDecals[this._nextGlassDecalIndex];
      this._nextGlassDecalIndex = (this._nextGlassDecalIndex + 1) % this.glassDecals.length;
      const clamped = clampDecalToColliderFace(point, normal, collider, 0.16);
      const dp = clamped.point;
      decal.position.set(dp.x + nx * 0.018, dp.y + ny * 0.018, dp.z + nz * 0.018);
      decal.lookAt(dp.x + nx * 2, dp.y + ny * 2, dp.z + nz * 2);
      decal.rotateZ(Math.random() * Math.PI * 2);
      decal.scale.setScalar(clamped.scaleFactor);
      decal.visible = true;
      return;
    }

    // Scorched bullet-hole crater/dent decal on static concrete/metal/electric/wood surfaces
    // (clamped strictly inside hit collider face bounds -> zero floating corners!)
    if (!isEnemyHit && normal) {
      const decal = this.bulletDecals[this._nextDecalIndex];
      this._nextDecalIndex = (this._nextDecalIndex + 1) % this.bulletDecals.length;
      const baseScale =
        matType === 'metal' || matType === 'metal_enclosure' || matType === 'electric' ? 0.72 : 1.0;
      const clamped = clampDecalToColliderFace(point, normal, collider, 0.095 * baseScale);
      const dp = clamped.point;
      decal.position.set(dp.x + nx * 0.015, dp.y + ny * 0.015, dp.z + nz * 0.015);
      decal.lookAt(dp.x + nx * 2, dp.y + ny * 2, dp.z + nz * 2);
      decal.rotateZ(Math.random() * Math.PI * 2);
      decal.scale.setScalar(baseScale * clamped.scaleFactor);
      decal.visible = true;
    }
  }

  // Projects a realistic glossy crimson arterial blood splatter onto concrete walls or floors
  // (clamped inside surface face bounds -> zero floating blood hanging past wall corners!)
  spawnBloodSplatter(point, normal, scale = 1.0, collider = null) {
    if (!normal || this.bloodDecals.length === 0) return;
    const decal = this.bloodDecals[this._nextBloodDecalIndex];
    this._nextBloodDecalIndex = (this._nextBloodDecalIndex + 1) % this.bloodDecals.length;
    const rawScale = scale * (0.8 + Math.random() * 0.45);
    const clamped = clampDecalToColliderFace(point, normal, collider, 0.34 * rawScale);
    const dp = clamped.point;
    decal.position.set(
      dp.x + normal.x * 0.018,
      dp.y + normal.y * 0.018,
      dp.z + normal.z * 0.018
    );
    decal.lookAt(dp.x + normal.x * 2, dp.y + normal.y * 2, dp.z + normal.z * 2);
    // Keep wall splatters roughly vertical so gravity drips point DOWN, randomize floor splatters!
    if (Math.abs(normal.y) > 0.7) {
      decal.rotateZ(Math.random() * Math.PI * 2);
    } else {
      decal.rotateZ((Math.random() - 0.5) * 0.35);
    }
    decal.scale.setScalar(rawScale * clamped.scaleFactor);
    decal.visible = true;
  }

  clearEffects() {
    for (const t of this.tracers) {
      t.life = 0;
      t.mesh.visible = false;
    }
    for (const p of this.impacts) {
      p.life = 0;
      p.mesh.visible = false;
    }
    for (const c of this.casings) {
      c.life = 0;
      c.mesh.visible = false;
    }
    for (const s of this.smokeWisps) {
      s.life = 0;
      s.mesh.visible = false;
    }
    for (const d of this.bulletDecals) {
      d.visible = false;
    }
    for (const gd of this.glassDecals) {
      gd.visible = false;
    }
    for (const bd of this.bloodDecals) {
      bd.visible = false;
    }
    for (const wr of this.waterImpactRings) {
      wr.life = 0;
      wr.mesh.visible = false;
    }
    if (this._co2Pool) {
      for (let i = 0; i < this._co2Pool.length; i += 1) {
        this._co2Pool[i].life = 0;
        this._co2Meta[i * 3] = 0;
      }
      this._co2Geo.attributes.aMeta.needsUpdate = true;
      this.co2PlumePoints.visible = false;
    }
    this._nextDecalIndex = 0;
    this._nextGlassDecalIndex = 0;
    this._nextBloodDecalIndex = 0;
    this._nextWaterRingIndex = 0;
  }

  getMuzzleWorldPosition() {
    return this.weaponView.getMuzzleWorldPosition(this.camera);
  }

  setFlashlightState(isOn, isIndoors = false, targetDist = 18.0, dt = 0) {
    const on = Boolean(isOn);
    this._flashlightOn = on;
    const flPose = computeClampedFlashlightPose(targetDist, 8.4);
    if (this.flashlightSpot) {
      this.flashlightSpot.position.z = flPose.spotZ;
      if (!on) {
        this._flashlightIntensityCur = 0.0;
        this.flashlightSpot.intensity = 0.0;
      } else {
        // Distance-adaptive photometric curve: ~11.5 cd at <=1.5m close concrete (crisp hotspot + soft spill, zero whiteout!)
        // smoothly rising to ~40.0 cd at >=7.5m so distant tunnels, courtyards & enemies stay brightly illuminated!
        const dNorm = Math.max(0, Math.min(1, (targetDist - 1.35) / 6.15));
        const dSmooth = dNorm * dNorm * (3 - 2 * dNorm);
        const targetIntensity = 11.2 + dSmooth * 29.8;
        if (dt > 0 && this._flashlightIntensityCur > 0.1) {
          this._flashlightIntensityCur += (targetIntensity - this._flashlightIntensityCur) * Math.min(1, dt * 11.0);
        } else {
          this._flashlightIntensityCur = targetIntensity;
        }
        this.flashlightSpot.intensity = this._flashlightIntensityCur;
      }
    }
    if (this.flashlightBeamMesh) {
      this.flashlightBeamMesh.position.z = flPose.beamStartZ;
      this.flashlightBeamMesh.scale.z = Math.max(0.02, flPose.beamScaleZ);
      this.flashlightBeamMesh.visible = on && flPose.beamVisible;
    }
    if (this.flashlightBeamMat) {
      this.flashlightBeamMat.uniforms.uOpacity.value = isIndoors ? 0.028 : 0.056;
    }
    this.weaponView?.setFlashlightOn(on);
  }

  updateAtmosphere(timeSeconds, groundPos = null) {
    const lightning = computeStormLightning(timeSeconds);
    const wind = getWindGust(timeSeconds);
    this.skyDome.update(timeSeconds, this.camera.position, lightning);
    this.rainSystem.update(timeSeconds, this.camera.position, wind, lightning);
    const focus = groundPos
      ? new THREE.Vector3(groundPos.x, groundPos.y, groundPos.z)
      : new THREE.Vector3(this.camera.position.x, 0.0, this.camera.position.z - 8.0);
    this.splashSystem.update(timeSeconds, focus);
  }

  updateCameraAndWeapon(
    dt,
    player,
    weapon,
    departureState = null,
    wallProximity = 0,
    isIndoors = false,
    freezeCameraFx = false,
    elapsedTimeSeconds = null,
    collisionWorld = null,
    forwardWallDist = 18.0
  ) {
    // Update pooled tracers, sparks, bouncing brass casings, smoke wisps & water splash rings
    for (const t of this.tracers) {
      if (t.life > 0) {
        t.life -= dt;
        t.mat.opacity = Math.max(0, (t.life / t.maxLife) * 0.9);
        if (t.life <= 0) t.mesh.visible = false;
      }
    }
    // Decay dynamic impact flash light cleanly
    if (this._impactFlashTimer > 0) {
      this._impactFlashTimer = Math.max(0, this._impactFlashTimer - dt);
      this.impactFlashLight.intensity *= Math.max(0, this._impactFlashTimer / 0.08);
    } else {
      this.impactFlashLight.intensity = 0;
    }

    for (const p of this.impacts) {
      if (p.life > 0) {
        p.life -= dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        p.vy -= 11.8 * dt;
        // Sparks & glass shards bounce realistically off the floor!
        if (p.mesh.position.y <= p.floorY && p.vy < 0) {
          p.mesh.position.y = p.floorY;
          p.vy = -p.vy * 0.42;
          p.vx *= 0.64;
          p.vz *= 0.64;
        }
        const frac = Math.max(0, p.life / p.maxLife);
        p.mat.opacity = frac;
        if (p.stretch) {
          const spd = Math.hypot(p.vx, p.vy, p.vz);
          p.mesh.lookAt(
            p.mesh.position.x + p.vx,
            p.mesh.position.y + p.vy,
            p.mesh.position.z + p.vz
          );
          p.mesh.scale.set(p.sx, p.sy, p.sz * Math.max(0.45, Math.min(2.8, spd * 0.28)) * frac);
        } else {
          p.mesh.rotation.x += dt * 11;
          p.mesh.rotation.y += dt * 9;
          p.mesh.scale.set(p.sx * (0.4 + frac * 0.6), p.sy * (0.4 + frac * 0.6), p.sz);
        }
        if (p.life <= 0) p.mesh.visible = false;
      }
    }
    for (const c of this.casings) {
      if (c.life > 0) {
        c.life -= dt;
        c.mesh.position.x += c.vx * dt;
        c.mesh.position.y += c.vy * dt;
        c.mesh.position.z += c.vz * dt;
        c.vy -= 12.2 * dt;
        // Real floor bounce physics + brass clink sound trigger!
        if (c.mesh.position.y <= c.floorY && c.vy < 0) {
          c.mesh.position.y = c.floorY;
          if (c.bounces < 2 && Math.abs(c.vy) > 0.65) {
            c.vy = -c.vy * 0.42;
            c.vx *= 0.55;
            c.vz *= 0.55;
            c.bounces += 1;
            if (this.onShellBounce) this.onShellBounce(c.bounces);
          } else {
            c.vy = 0;
            c.vx *= 0.8;
            c.vz *= 0.8;
          }
        }
        const spinFactor = c.bounces >= 2 ? 0.15 : 1.0;
        c.mesh.rotation.x += dt * 14 * spinFactor;
        c.mesh.rotation.y += dt * 11 * spinFactor;
        if (c.life <= 0) c.mesh.visible = false;
      }
    }
    for (const s of this.smokeWisps) {
      if (s.life > 0) {
        s.life -= dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.lookAt(this.camera.position);
        const frac = Math.max(0, s.life / s.maxLife);
        s.mat.opacity = frac * 0.28;
        s.mesh.scale.setScalar(0.55 + (1 - frac) * 1.55);
        if (s.life <= 0) s.mesh.visible = false;
      }
    }
    for (const wr of this.waterImpactRings) {
      if (wr.life > 0) {
        wr.life -= dt;
        const p = 1 - Math.max(0, wr.life / wr.maxLife);
        wr.mesh.scale.setScalar(0.35 + p * 3.8);
        wr.mat.opacity = (1 - p) * 0.8;
        if (wr.life <= 0) wr.mesh.visible = false;
      }
    }
    // Update pooled swirling cold-CO2 gas plume (heavier-than-air cold vapor sinks softly while swirling outward!)
    if (this._co2Pool && this.co2PlumePoints.visible) {
      this._co2Mat.uniforms.uTime.value = elapsedTimeSeconds ?? 0;
      let anyAlive = false;
      for (let i = 0; i < this._co2Pool.length; i += 1) {
        const p = this._co2Pool[i];
        const i3 = i * 3;
        if (p.life > 0) {
          p.life -= dt;
          if (p.life <= 0) {
            this._co2Meta[i3] = 0;
            continue;
          }
          anyAlive = true;
          const frac = p.life / p.maxLife;
          const drag = Math.max(0, 1 - dt * 2.4);
          p.vx *= drag;
          p.vz *= drag;
          p.vy = p.vy * drag - 0.55 * dt; // cold CO2 gas settles softly downward!
          const sw = Math.sin((1 - frac) * 5.2 + p.seed) * 0.28 * p.swirl;
          this._co2Pos[i3] += (p.vx + sw * 0.35) * dt;
          this._co2Pos[i3 + 1] += p.vy * dt;
          this._co2Pos[i3 + 2] += (p.vz - sw * 0.35) * dt;
          this._co2Meta[i3] = Math.min(0.30, frac * (1 - frac) * 1.15);
          this._co2Meta[i3 + 1] = 0.42 + (1 - frac) * 1.25;
        }
      }
      this._co2Geo.attributes.position.needsUpdate = true;
      this._co2Geo.attributes.aMeta.needsUpdate = true;
      this.co2PlumePoints.visible = anyAlive;
    }

    // Departure cinematic shot when cable car leaves the dam
    if (departureState && departureState.active) {
      this.weaponView.setVisible(false);
      const t = departureState.progress;
      const carPos = departureState.carPosition;
      this.camera.fov = GAME_CONFIG.player.baseFov;
      this.camera.updateProjectionMatrix();
      this.camera.position.set(
        7.2 + t * 5.2,
        14.6 + t * 2.4,
        -41.2 - t * 6.5
      );
      this.camera.lookAt(carPos.x, carPos.y + 1.8, carPos.z);
      return;
    }

    this.weaponView.setVisible(true);

    // Smooth ADS FOV transition (70 -> 48 deg world, 58 -> 45 deg viewmodel)
    const targetFov =
      GAME_CONFIG.player.baseFov +
      (GAME_CONFIG.player.adsFov - GAME_CONFIG.player.baseFov) * weapon.adsBlend;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }
    const targetVmFov = 58 - 13 * weapon.adsBlend;
    if (Math.abs(this.viewmodelCamera.fov - targetVmFov) > 0.05) {
      this.viewmodelCamera.fov = targetVmFov;
      this.viewmodelCamera.updateProjectionMatrix();
    }

    // First-person eye position with camera-right movement bob, restrained strafe micro-roll,
    // damped heavy landing dip, and wall/ceiling near-plane anti-clipping clearance!
    // (completely suppressed when ?freeze=1 determinism is active!)
    const eye = player.getEyePosition();
    const camRoll = freezeCameraFx ? 0 : player.strafeRoll || 0;
    const camDip = freezeCameraFx ? 0 : player.landingDip || 0;
    const bobRight = freezeCameraFx ? 0 : player.bobOffsetX * 0.6;
    const rightX = Math.cos(player.yaw);
    const rightZ = -Math.sin(player.yaw);
    let camTarget = {
      x: eye.x + rightX * bobRight,
      y: eye.y + (freezeCameraFx ? 0 : player.bobOffsetY) + camDip,
      z: eye.z + rightZ * bobRight,
    };
    if (!freezeCameraFx && collisionWorld?.resolveCameraPosition) {
      camTarget = collisionWorld.resolveCameraPosition(eye, camTarget, 0.18);
    }
    this.camera.position.set(camTarget.x, camTarget.y, camTarget.z);
    this.camera.rotation.set(player.pitch + camDip * 0.22, player.yaw, camRoll, 'YXZ');

    // Update sculpted procedural rifle + gloved hands viewmodel + wall-clamped world muzzle flash lighting!
    this.weaponView.update(dt, player, weapon, wallProximity, isIndoors, elapsedTimeSeconds, freezeCameraFx);
    const safeMuzzleLightZ = Math.min(0.78, Math.max(0.10, (Number.isFinite(forwardWallDist) ? forwardWallDist : 18.0) - 0.14));
    this.worldMuzzleLight.position.z = -safeMuzzleLightZ;
    this.worldMuzzleLight.intensity = weapon.muzzleFlashTimer > 0 ? 24.0 : 0;
  }

  projectToScreen(worldPos) {
    const v = new THREE.Vector3(worldPos.x, worldPos.y, worldPos.z);
    v.project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const inFront = v.z < 1;
    let sx = (v.x * 0.5 + 0.5) * w;
    let sy = (-v.y * 0.5 + 0.5) * h;

    const padX = 58;
    const padTop = 94;
    const padBottom = 138;
    if (!inFront) {
      sx = w - sx;
      sy = h - padBottom;
    }

    const clampedX = Math.max(padX, Math.min(w - padX, sx));
    const clampedY = Math.max(padTop, Math.min(h - padBottom, sy));

    return {
      x: clampedX,
      y: clampedY,
      inFront,
    };
  }

  render(ctx = {}) {
    const phase = ctx.phase || 'playing';
    const playerPos = ctx.playerPos || null;
    const timeSeconds = ctx.timeSeconds || 0;
    const moonDir = ctx.moonLightDir || this._moonDirVec;

    let totalCalls = 0;
    let totalTris = 0;

    // 1. Local Real-Time Planar Reflection Pass (excludes wet floors, water, rain streaks & splashes to avoid GL feedback loops)
    if (this.planarReflection && this.planarReflection.enabled) {
      const planeY = this.planarReflection.chooseReflectionPlaneY(phase, playerPos);
      const hidden = [
        ...(ctx.reflectionHideList || []),
        this.fxReflectionHideGroup,
        this.flashlightBeamMesh,
        this.rainSystem.mesh,
        this.splashSystem.mesh,
      ];
      totalCalls += this.planarReflection.render(this.renderer, this.scene, this.camera, planeY, hidden);
    }

    // 2. Cinema Post-Processing Pipeline (World HDR -> SSAO + Contact Shadows -> Volumetric Height Fog -> Viewmodel HDR -> Bloom -> ACES -> FXAA + Vignette + Grain)
    this.viewmodelScene.userData.weaponVisible = Boolean(this.weaponView.root.visible);
    const ppStats = this.postProcess.render(
      this.scene,
      this.camera,
      this.viewmodelScene,
      this.viewmodelCamera,
      timeSeconds,
      moonDir
    );
    totalCalls += ppStats.drawCalls;
    totalTris += ppStats.triangles;

    this._lastDrawCalls = totalCalls;
    this._lastTriangles = totalTris;
  }

  getRenderStats() {
    const info = this.renderer.info;
    const size = new THREE.Vector2();
    this.renderer.getDrawingBufferSize(size);
    return {
      drawCalls: this._lastDrawCalls ?? info.render.calls,
      triangles: this._lastTriangles ?? info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      bufferW: Math.round(size.x),
      bufferH: Math.round(size.y),
      resScale: this.resScale,
    };
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.planarReflection?.dispose();
    this.postProcess?.dispose();
    this.skyDome.dispose();
    this.rainSystem.dispose();
    this.splashSystem.dispose();
    this.envRenderTarget.dispose();
    this.renderer.dispose();
  }
}
