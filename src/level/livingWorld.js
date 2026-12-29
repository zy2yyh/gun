// Living Rain & Hydroelectric Facility Micro-Dynamics System:
// - Synchronized storm wind gusts driving rain streaks, overhead cables & fluttering warning tape
// - Continuous roof eaves drip curtains & leaking corridor pipe flange drips
// - Rotating caged exhaust fans (Pump House fan spins down on Power B cut!)
// - Vibrating Zone B water pumps (smoothly decelerate & stop when Power B is cut!)
// - Intermittent pressurized steam vent plumes
// - Aged flickering fluorescent ceiling strip in Maintenance Corridor
// - Moths orbiting warm sodium streetlamps
// - Player puddle footstep splash rings & fading wet boot footprints when entering dry indoors!

import * as THREE from 'three';
import { createSeededRng, GAME_CONFIG } from '../config/gameConfig.js';
import { createSmokePuffTexture } from '../render/proceduralTextures.js';
import { batchStaticLevelMeshes } from './staticBatcher.js';

// Exported R14 warning-tape placements (Zone A tape relocated to west perimeter guard-rail gap, >= 2.0m clear of reel_zone_a & safety cones!)
export const WARNING_TAPE_PLACEMENTS = [
  // Warning tape fluttering cleanly along Zone A west perimeter guard-rail gap (north-west of trestle approach)
  { id: 'tape_zone_a', pos: [-49.65, 5.15, 16.5], rotY: 1.52, w: 3.1, h: 0.14 },
  // Warning tape fluttering near Control Room west flank
  { id: 'tape_ctrl_west', pos: [-11.8, 5.05, -6.2], rotY: -0.25, w: 3.0, h: 0.14 },
  // Warning tape near Zone B entrance (strictly clear of zone_b_wall_s2 Z=12.6..13.6)
  { id: 'tape_zone_b', pos: [35.85, 1.35, 10.95], rotY: 1.1, w: 3.0, h: 0.14 },
  // Torn yellow-stripe safety ribbon west of Dam Crest west cover (strictly clear of dam_cover_w X=-16.8..-13.2)
  { id: 'tape_dam_west', pos: [-18.35, 11.1, -43.0], rotY: 0.18, w: 2.4, h: 0.13 },
];

// Cohesive ~18s slow storm-wind gust breathing vector shared across rain streaks, canyon mist, cables, and warning tape!
// Strictly deterministic function of timeSeconds so ?freeze=1 holds an exact reproducible storm instant.
export function getWindGust(timeSeconds) {
  const omega = (Math.PI * 2) / 18.0; // ~18s natural alpine storm gust period
  const breath = 0.5 + 0.5 * Math.sin(timeSeconds * omega - 0.6);
  const ripple = 0.5 + 0.5 * Math.sin(timeSeconds * 0.82 + 1.1) * Math.cos(timeSeconds * 0.31);
  const strength = 0.25 + 0.75 * (breath * 0.76 + ripple * 0.24);
  const swirl = Math.sin(timeSeconds * 0.52) * (0.28 + strength * 0.48);
  return {
    x: 0.95 + strength * 2.35,
    z: -0.30 + swirl,
    strength,
    gustFactor: 0.65 + strength * 0.85,
  };
}

// Pure deterministic R12 Dam Crest meteorological 3-cup anemometer & wind-direction vane pose solver:
// - 3-cup anemometer rotates monotonically with storm wind speed and elapsed time (frozen cleanly under ?freeze=1!)
// - Wind-direction vane aligns deterministically with wind heading atan2(windVec.x, windVec.z)
// - RTU amber telemetry LED blinks deterministically on a crisp 1.6s duty cycle
export function computeAnemometerPose(windVec, timeSeconds = 0) {
  const t = Math.max(0, Number.isFinite(Number(timeSeconds)) ? Number(timeSeconds) : 0);
  const w = windVec && typeof windVec === 'object' ? windVec : getWindGust(t);
  const wx = Number.isFinite(Number(w.x)) ? Number(w.x) : 0;
  const wz = Number.isFinite(Number(w.z)) ? Number(w.z) : 0;
  const windSpeed = Math.hypot(wx, wz);
  const radPerSec = windSpeed * 3.8;
  const cupAngleRad = t * radPerSec;
  const rpm = (radPerSec * 60) / (Math.PI * 2);
  const vaneYawRad = windSpeed > 1e-4 ? Math.atan2(wx, wz) : 0;
  const ledBlinkOn = (t % 1.6) < 0.26;
  return {
    windSpeed: Number(windSpeed.toFixed(4)),
    radPerSec: Number(radPerSec.toFixed(4)),
    rpm: Number(rpm.toFixed(2)),
    cupAngleRad: Number(cupAngleRad.toFixed(4)),
    vaneYawRad: Number(vaneYawRad.toFixed(4)),
    ledBlinkOn,
  };
}

// Detects when the player stands directly beneath outdoor sheet-metal roof overhangs
// (Zone B pump shelter canopy or Dam Crest cable-car roof) for metallic rain-tapping acoustics!
export function isUnderMetalCanopy(pos) {
  if (!pos) return false;
  const underPumpCanopy =
    pos.x > 35.0 && pos.x < 58.6 && pos.z > -1.5 && pos.z < 12.6 && pos.y >= -0.4 && pos.y < 6.8;
  const underCableCarRoof =
    pos.x > -2.8 && pos.x < 2.8 && pos.z > -50.2 && pos.z < -45.0 && pos.y >= 9.6 && pos.y < 13.4;
  return underPumpCanopy || underCableCarRoof;
}

// Pure deterministic R09 Control Room recessed fluorescent troffer & aged magnetic-ballast solver:
// - Powered (A & B online): crisp glare-controlled steady tubes (0.92), 1 outer troffer runs a deterministic ~7.4s
//   aged magnetic-ballast stutter window, and quiet 120Hz ballast hum is active indoors.
// - Single bank cut: partial bus sag (~0.67x intensity & ballast hum).
// - Both A & B cut: main AC magnetic ballast shuts off cleanly (powered=false, flickerIntensity=0, ballastHumGain=0),
//   while primary troffers drop to dim emergency battery standby (0.22)!
export function computeTrofferBallastState(powerACut = false, powerBCut = false, timeSeconds = 0) {
  const cutA = Boolean(powerACut);
  const cutB = Boolean(powerBCut);
  const t = Math.max(0, Number(timeSeconds) || 0);
  if (cutA && cutB) {
    return {
      powered: false,
      powerScale: 0.0,
      steadyIntensity: 0.22,
      flickerIntensity: 0.0,
      isFlickering: false,
      ballastHumGain: 0.0,
    };
  }
  const powerScale = cutA || cutB ? 0.67 : 1.0;
  const phase = t % 7.4;
  let flickerFactor = 1.0;
  let isFlickering = false;
  if (phase >= 5.55 && phase <= 6.55) {
    const wave = Math.sin(t * 47.0) * Math.cos(t * 19.3);
    const dip = wave > 0.12 ? 0.18 + Math.max(0, 0.34 - wave * 0.28) : 0.88;
    flickerFactor = dip;
    isFlickering = dip < 0.7;
  }
  const steadyIntensity = Number((0.92 * powerScale).toFixed(4));
  const flickerIntensity = Number((steadyIntensity * flickerFactor).toFixed(4));
  const ballastHumGain = Number((0.020 * powerScale * (0.76 + 0.24 * flickerFactor)).toFixed(4));
  return {
    powered: true,
    powerScale,
    steadyIntensity,
    flickerIntensity,
    isFlickering,
    ballastHumGain,
  };
}

// R24 Pillar 2B: Smooth restrained non-blooming Dam Crest flood-warning amber strobe beacon solver (0.34..0.84, steady 0.62 when frozen!)
export function computeFloodSirenBeaconIntensity(timeSeconds = 0, dt = 0.016) {
  if (dt <= 0) return 0.62;
  const t = Math.max(0, Number.isFinite(Number(timeSeconds)) ? Number(timeSeconds) : 0);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.6);
  const shaped = Math.pow(pulse, 1.45);
  return Number((0.34 + 0.50 * shaped).toFixed(4));
}

function createFootprintTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 64, 128);
  ctx.fillStyle = 'rgba(8, 12, 18, 0.72)';
  // Boot sole front pad + heel
  ctx.beginPath();
  ctx.ellipse(32, 36, 18, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(32, 92, 15, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tread grooves
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  for (let y = 18; y <= 104; y += 11) {
    ctx.fillRect(14, y, 36, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSplashRingTexture() {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  const cx = 48;
  ctx.clearRect(0, 0, 96, 96);
  ctx.strokeStyle = 'rgba(182, 224, 255, 0.88)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cx, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(150, 205, 245, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cx, 22, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function isPositionInControlRoom(pos) {
  if (!pos) return false;
  return pos.x > -10.2 && pos.x < 10.2 && pos.z > -22.2 && pos.z < -9.8 && pos.y >= 3.5 && pos.y < 8.6;
}

export function isPositionInPumpHouse(pos) {
  if (!pos) return false;
  return pos.x > 34.5 && pos.x < 59.0 && pos.z > -9.5 && pos.z < 13.0 && pos.y < 6.8;
}

export function isPositionIndoors(pos) {
  if (!pos) return false;
  const inTunnel = pos.x > -7.2 && pos.x < 7.2 && pos.z >= 45.0 && pos.z < 54.0 && pos.y < 4.5;
  const inControl = isPositionInControlRoom(pos);
  const inPumpRoof = pos.x > 35.0 && pos.x < 58.6 && pos.z > -1.4 && pos.z < 12.4 && pos.y < 6.8;
  const inCorridorWest = pos.x > -32.2 && pos.x < -14.0 && pos.z > 2.3 && pos.z < 12.0 && pos.y >= 3.5 && pos.y < 7.2;
  const inCorridorEast = pos.x > 14.0 && pos.x < 32.2 && pos.z > 2.3 && pos.z < 12.0 && pos.y >= -0.5 && pos.y < 4.2;
  const inCableCar = pos.x > -2.5 && pos.x < 2.5 && pos.z > -50.0 && pos.z < -45.3 && pos.y >= 9.6 && pos.y < 13.4;
  return inTunnel || inControl || inPumpRoof || inCorridorWest || inCorridorEast || inCableCar;
}

export function createLivingWorldSystems(root, handles, hazardTex) {
  const rng = createSeededRng(GAME_CONFIG.seed + 1472);
  const dynamicGroup = new THREE.Group();
  dynamicGroup.name = 'living_world_dynamic';
  dynamicGroup.userData.dynamic = true;
  root.add(dynamicGroup);

  const windUniform = { value: new THREE.Vector2(1.4, -0.3) };
  const timeUniform = { value: 0 };

  // -------------------------------------------------------------------------
  // 1. Roof Eaves Drip Curtains & Leaking Pipe Joint Drips (Single GPU Points Draw Call!)
  // -------------------------------------------------------------------------
  const dripSpecs = [];
  // Spawn tunnel mouth roof eaves (z=45.0, y=4.4 -> 0.0)
  for (let i = 0; i < 28; i += 1) {
    dripSpecs.push({ x: -5.8 + (i / 27) * 11.6, topY: 4.35, botY: 0.05, z: 44.95 });
  }
  // Control room south eaves (z=-9.52, y=8.65 -> 4.05)
  for (let i = 0; i < 36; i += 1) {
    dripSpecs.push({ x: -10.2 + (i / 35) * 20.4, topY: 8.65, botY: 4.05, z: -9.52 });
  }
  // Pump House west canopy eaves (x=34.9, y=6.8 -> 0.05)
  for (let i = 0; i < 20; i += 1) {
    dripSpecs.push({ x: 34.9, topY: 6.8, botY: 0.05, z: -1.0 + (i / 19) * 12.8 });
  }
  // Leaking pipe joints in Maintenance Corridor (x=-19.2 & x=-22.4, y=5.55 -> 4.05)
  for (let k = 0; k < 10; k += 1) {
    dripSpecs.push({ x: k < 5 ? -19.2 : -22.4, topY: 5.52, botY: 4.05, z: 9.2 + (k % 5) * 0.08 });
  }

  const dripCount = dripSpecs.length * 2;
  const dripPos = new Float32Array(dripCount * 3);
  const dripMeta = new Float32Array(dripCount * 3); // x: fallHeight, y: speed, z: phase
  for (let i = 0; i < dripCount; i += 1) {
    const sp = dripSpecs[i % dripSpecs.length];
    dripPos[i * 3] = sp.x + (rng() - 0.5) * 0.14;
    dripPos[i * 3 + 1] = sp.topY;
    dripPos[i * 3 + 2] = sp.z + (rng() - 0.5) * 0.08;
    dripMeta[i * 3] = sp.topY - sp.botY;
    dripMeta[i * 3 + 1] = 0.85 + rng() * 0.65;
    dripMeta[i * 3 + 2] = rng();
  }
  const dripGeo = new THREE.BufferGeometry();
  dripGeo.setAttribute('position', new THREE.BufferAttribute(dripPos, 3));
  dripGeo.setAttribute('aMeta', new THREE.BufferAttribute(dripMeta, 3));

  const dripMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: timeUniform, uWind: windUniform },
    vertexShader: `
      attribute vec3 aMeta;
      uniform float uTime;
      uniform vec2 uWind;
      varying float vFade;
      void main() {
        float h = aMeta.x;
        float cyc = fract(uTime * aMeta.y + aMeta.z);
        float dropDist = cyc * cyc * h; // gravity acceleration!
        vec3 wp = position + vec3(uWind.x * cyc * 0.14, -dropDist, uWind.y * cyc * 0.14);
        vFade = smoothstep(0.0, 0.08, cyc) * (1.0 - smoothstep(0.92, 1.0, cyc));
        vec4 mv = modelViewMatrix * vec4(wp, 1.0);
        gl_PointSize = clamp(24.0 / max(1.0, -mv.z), 1.8, 7.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vFade;
      void main() {
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(vec2(uv.x * 1.9, uv.y));
        if (d > 0.5) discard;
        float a = (1.0 - smoothstep(0.05, 0.5, d)) * vFade * 0.58;
        gl_FragColor = vec4(0.68, 0.86, 1.0, a);
      }
    `,
  });
  const dripPoints = new THREE.Points(dripGeo, dripMat);
  dripPoints.frustumCulled = false;
  dynamicGroup.add(dripPoints);

  // -------------------------------------------------------------------------
  // 2. Wind-Fluttering Warning Tape Strips & Torn Maintenance Plastic Film
  // -------------------------------------------------------------------------
  const tapeMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: timeUniform,
      uWind: windUniform,
      uMap: { value: hazardTex },
    },
    vertexShader: `
      uniform float uTime;
      uniform vec2 uWind;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        // Pin left & right ends (or top edge for hanging plastic), flutter middle in wind gusts!
        float sag = sin(uv.x * 3.14159);
        float wave = sin(uv.x * 9.0 - uTime * (4.2 + length(uWind) * 1.6) + position.y * 2.0);
        float gust = 0.08 + length(uWind) * 0.045;
        p.z += wave * sag * gust;
        p.y -= sag * 0.12 + abs(wave) * sag * 0.03;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D uMap;
      varying vec2 vUv;
      void main() {
        vec3 col = texture2D(uMap, vec2(vUv.x * 4.5, vUv.y)).rgb * 0.82;
        gl_FragColor = vec4(col, 0.92);
      }
    `,
  });

  for (const tp of WARNING_TAPE_PLACEMENTS) {
    const geo = new THREE.PlaneGeometry(tp.w, tp.h, 12, 1);
    const m = new THREE.Mesh(geo, tapeMat);
    m.name = tp.id || 'warning_tape';
    m.position.set(tp.pos[0], tp.pos[1], tp.pos[2]);
    m.rotation.y = tp.rotY;
    dynamicGroup.add(m);
  }

  // Translucent torn plastic weather tarp hanging on Zone A fence frame
  const tarpMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: { uTime: timeUniform, uWind: windUniform },
    vertexShader: `
      uniform float uTime;
      uniform vec2 uWind;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 p = position;
        float hang = 1.0 - uv.y; // pinned at top (uv.y = 1), free bottom edge flaps strongly
        float flap = sin(uv.x * 5.0 - uTime * 5.2) * 0.18 + cos(uv.y * 4.0 + uTime * 3.8) * 0.08;
        p.z += hang * hang * (0.12 + length(uWind) * 0.11 + flap);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float grit = 0.24 + 0.12 * sin(vUv.x * 18.0) * cos(vUv.y * 14.0);
        vec3 col = vec3(0.42, 0.52, 0.62) * (0.75 + grit);
        gl_FragColor = vec4(col, 0.34);
      }
    `,
  });
  // Hanging cleanly along Zone A west security fence frame (zero clipping into transformer_a2!)
  const tarp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.65, 10, 6), tarpMat);
  tarp.position.set(-56.26, 5.25, 11.8);
  tarp.rotation.y = Math.PI * 0.5;
  dynamicGroup.add(tarp);

  // -------------------------------------------------------------------------
  // 3. Iter 38 & R10 Fix: Spinning Caged Industrial Exhaust Fans (28-seg deep shroud, wire grille & 5 pitched blades!)
  // Zone B fan relocated flush onto concrete north wall (zone_b_wall_n, z=-8.88) — eliminates floating dark back in ?cam=pumpClose!
  // -------------------------------------------------------------------------
  const fanHousingMat = new THREE.MeshStandardMaterial({ color: 0x263340, roughness: 0.52, metalness: 0.70 });
  const fanBladeMat = new THREE.MeshStandardMaterial({ color: 0x5c6e7e, roughness: 0.40, metalness: 0.80 });
  const fanWireMat = new THREE.MeshStandardMaterial({ color: 0x455668, roughness: 0.40, metalness: 0.80 });
  const fans = [];

  const fanSpecs = [
    { pos: [-10.58, 7.2, -14.2], rotY: -Math.PI / 2, powerGroup: 'always' },
    { pos: [10.58, 7.2, -14.2], rotY: Math.PI / 2, powerGroup: 'always' },
    { pos: [39.2, 4.8, -8.88], rotY: 0, powerGroup: 'powerB' },
  ];
  for (const fs of fanSpecs) {
    // Mount static housing + protective safety grille under root so staticBatcher merges into 0 extra draw calls!
    const housingGrp = new THREE.Group();
    housingGrp.position.set(fs.pos[0], fs.pos[1], fs.pos[2]);
    housingGrp.rotation.y = fs.rotY;
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.38, 0.24), fanHousingMat);
    const shroud = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.075, 8, 20), fanHousingMat);
    shroud.position.z = 0.13;
    // Protective concentric wire fan guard rings + crossbars
    const grilleOuter = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.014, 5, 16), fanWireMat);
    grilleOuter.position.z = 0.20;
    const grilleInner = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 5, 12), fanWireMat);
    grilleInner.position.z = 0.20;
    const barH = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.02, 0.02), fanWireMat);
    barH.position.z = 0.20;
    const barV = new THREE.Mesh(new THREE.BoxGeometry(0.02, 1.06, 0.02), fanWireMat);
    barV.position.z = 0.20;
    housingGrp.add(frame, shroud, grilleOuter, grilleInner, barH, barV);
    root.add(housingGrp);

    const rotorHolder = new THREE.Group();
    rotorHolder.position.set(fs.pos[0], fs.pos[1], fs.pos[2]);
    rotorHolder.rotation.y = fs.rotY;
    const rotor = new THREE.Group();
    rotor.position.z = 0.10;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.14, 18), fanBladeMat);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);
    for (let b = 0; b < 5; b += 1) {
      const pivot = new THREE.Group();
      const ang = (b / 5) * Math.PI * 2;
      pivot.rotation.z = ang;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.44, 0.024), fanBladeMat);
      blade.position.set(0, 0.28, 0);
      blade.rotation.y = 0.42; // Realistic aerodynamic blade pitch!
      pivot.add(blade);
      rotor.add(pivot);
    }
    batchStaticLevelMeshes(rotor, []);
    rotorHolder.add(rotor);
    dynamicGroup.add(rotorHolder);
    fans.push({ rotor, powerGroup: fs.powerGroup, speed: 6.5 });
  }

  // -------------------------------------------------------------------------
  // 4. Intermittent Pressurized Steam Vent Plumes (1 SINGLE GPU Points Draw Call!)
  // -------------------------------------------------------------------------
  const steamVents = [
    { x: 46.8, y: 2.35, z: 7.4, dx: -0.4, dy: 1.6, dz: 0.2, powerB: 1.0 },
    // Seated cleanly below low_ceiling_pipe_duct (minY=5.42) flange so vapor vents out into corridor, not inside duct!
    { x: -16.5, y: 5.36, z: 8.15, dx: 0.2, dy: -0.7, dz: -0.9, powerB: 0.0 },
  ];
  const steamCount = 24;
  const steamPos = new Float32Array(steamCount * 3);
  const steamDir = new Float32Array(steamCount * 3);
  const steamMeta = new Float32Array(steamCount * 3);
  for (let i = 0; i < steamCount; i += 1) {
    const v = steamVents[i % steamVents.length];
    steamPos[i * 3] = v.x;
    steamPos[i * 3 + 1] = v.y;
    steamPos[i * 3 + 2] = v.z;
    steamDir[i * 3] = v.dx + (rng() - 0.5) * 0.3;
    steamDir[i * 3 + 1] = v.dy + (rng() - 0.5) * 0.25;
    steamDir[i * 3 + 2] = v.dz + (rng() - 0.5) * 0.3;
    steamMeta[i * 3] = i / steamCount;
    steamMeta[i * 3 + 1] = v.powerB;
    steamMeta[i * 3 + 2] = 0.75 + rng() * 0.6;
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPos, 3));
  steamGeo.setAttribute('aDir', new THREE.BufferAttribute(steamDir, 3));
  steamGeo.setAttribute('aMeta', new THREE.BufferAttribute(steamMeta, 3));
  const steamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: timeUniform,
      uWind: windUniform,
      uPowerB: { value: 1.0 },
    },
    vertexShader: `
      attribute vec3 aDir;
      attribute vec3 aMeta;
      uniform float uTime;
      uniform vec2 uWind;
      uniform float uPowerB;
      varying float vAlpha;
      varying float vSeed;
      varying float vCycle;
      varying float vViewDist;
      void main() {
        float cyc = fract(uTime * 0.78 + aMeta.x);
        float burstMask = smoothstep(0.0, 0.1, sin(uTime * 0.95) * 0.5 + 0.5);
        float ventActive = mix(1.0, uPowerB, aMeta.y) * burstMask;
        float curl = sin(cyc * 5.4 + aMeta.x * 18.84) * 0.18 * cyc;
        vec3 drift = (aDir + vec3(uWind.x * 0.22 + curl, 0.28, uWind.y * 0.22 - curl * 0.7)) * cyc * 1.72;
        vec4 mv = modelViewMatrix * vec4(position + drift, 1.0);
        float viewDist = max(0.5, -mv.z);
        gl_PointSize = clamp((155.0 + cyc * 245.0) * aMeta.z / max(1.6, viewDist), 6.0, 66.0);
        float nearFade = smoothstep(0.95, 2.85, viewDist);
        vAlpha = sin(cyc * 3.14159) * 0.18 * ventActive * nearFade;
        vSeed = aMeta.x;
        vCycle = cyc;
        vViewDist = viewDist;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      varying float vSeed;
      varying float vCycle;
      varying float vViewDist;

      float vHash(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }
      float vNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(vHash(i), vHash(i + vec2(1.0, 0.0)), u.x),
          mix(vHash(i + vec2(0.0, 1.0)), vHash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float vFbm(vec2 p) {
        float v = 0.0;
        float a = 0.54;
        mat2 r = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 3; i++) {
          v += a * vNoise(p);
          p = r * p * 2.08 + vec2(9.1, 4.7);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        if (vAlpha < 0.004) discard;
        vec2 p = gl_PointCoord - 0.5;
        float r = length(p);
        if (r >= 0.49) discard;

        // Multi-lobe swirling turbulent vapor warping gl_PointCoord (eliminates circular bokeh dot look!)
        float spin = vSeed * 6.28318 + vCycle * (1.7 + fract(vSeed * 13.7) * 1.4);
        float cs = cos(spin);
        float sn = sin(spin);
        vec2 rp = mat2(cs, -sn, sn, cs) * p;
        vec2 seedOff = vec2(vSeed * 17.3, vSeed * 29.1);
        vec2 warp = vec2(
          vFbm(rp * 3.8 + seedOff + vec2(vCycle * 1.3, -vCycle * 0.8)),
          vFbm(rp * 3.8 + seedOff.yx + vec2(-vCycle * 1.1, vCycle * 1.5))
        ) - 0.5;
        vec2 wp = rp + warp * 0.28;

        // 3 asymmetric organic vapor lobes + fine FBM wisp carving
        float l1 = 1.0 - smoothstep(0.06, 0.34, length(wp - vec2(-0.10, -0.06)));
        float l2 = 1.0 - smoothstep(0.05, 0.31, length(wp - vec2(0.12, 0.05)));
        float l3 = 1.0 - smoothstep(0.04, 0.28, length(wp - vec2(-0.02, 0.13)));
        float lobes = clamp(l1 * 0.62 + l2 * 0.58 + l3 * 0.52, 0.0, 1.0);
        float wisp = smoothstep(0.24, 0.84, vFbm(wp * 5.2 + seedOff * 1.4));
        // Soft widened radial edge dissolution strictly reaching 0 before r = 0.5 (silky nocturnal vapor)
        float outerEnv = 1.0 - smoothstep(0.10, 0.48, r);
        float density = lobes * (0.40 + 0.60 * wisp) * outerEnv * outerEnv;
        if (density < 0.006) discard;

        vec3 vaporCol = mix(vec3(0.48, 0.58, 0.68), vec3(0.66, 0.76, 0.86), wisp * 0.60);
        gl_FragColor = vec4(vaporCol, density * vAlpha);
      }
    `,
  });
  const steamPoints = new THREE.Points(steamGeo, steamMat);
  steamPoints.frustumCulled = false;
  dynamicGroup.add(steamPoints);

  // -------------------------------------------------------------------------
  // 5. Iter 38b: Aged Flickering Industrial Twin-Tube T8 Fluorescent Fixture w/ Aluminum Reflector Troffer & Tombstones
  // -------------------------------------------------------------------------
  const trofferMat = new THREE.MeshStandardMaterial({ color: 0x526476, roughness: 0.42, metalness: 0.72 });
  const fluorBase = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.06, 0.26), trofferMat);
  fluorBase.position.set(-21.0, 5.44, 9.6);
  root.add(fluorBase);
  for (const sz of [-0.14, 0.14]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.025, 0.12), trofferMat);
    wing.position.set(-21.0, 5.39, 9.6 + sz);
    wing.rotation.x = sz > 0 ? 0.52 : -0.52;
    root.add(wing);
  }
  for (const ex of [-22.12, -19.88]) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.22), fanHousingMat);
    cap.position.set(ex, 5.38, 9.6);
    root.add(cap);
  }
  const fluorMat = new THREE.MeshBasicMaterial({ color: 0xd4f0ff });
  const tubeGeo = new THREE.CylinderGeometry(0.024, 0.024, 2.18, 16);
  tubeGeo.rotateZ(Math.PI / 2);
  const fluorTube1 = new THREE.Mesh(tubeGeo, fluorMat);
  fluorTube1.position.set(-21.0, 5.37, 9.54);
  const fluorTube2 = new THREE.Mesh(tubeGeo, fluorMat);
  fluorTube2.position.set(-21.0, 5.37, 9.66);
  dynamicGroup.add(fluorTube1, fluorTube2);

  // -------------------------------------------------------------------------
  // 6. Moths Orbiting 3 Warm Sodium Lamps (Single GPU Points Draw Call!)
  // -------------------------------------------------------------------------
  const mothCenters = [
    [-16.5, 5.7, 35.5],
    [-11.8, 9.4, -8.2],
    [-42.5, 10.2, 5.0],
  ];
  const mothsPerLamp = 7;
  const mothCount = mothCenters.length * mothsPerLamp;
  const mothPos = new Float32Array(mothCount * 3);
  const mothSeed = new Float32Array(mothCount * 3); // radius, speed, phase
  for (let i = 0; i < mothCount; i += 1) {
    const c = mothCenters[Math.floor(i / mothsPerLamp)];
    mothPos[i * 3] = c[0];
    mothPos[i * 3 + 1] = c[1];
    mothPos[i * 3 + 2] = c[2];
    mothSeed[i * 3] = 0.25 + rng() * 0.55;
    mothSeed[i * 3 + 1] = 1.8 + rng() * 2.4;
    mothSeed[i * 3 + 2] = rng() * Math.PI * 2;
  }
  const mothGeo = new THREE.BufferGeometry();
  mothGeo.setAttribute('position', new THREE.BufferAttribute(mothPos, 3));
  mothGeo.setAttribute('aSeed', new THREE.BufferAttribute(mothSeed, 3));
  const mothMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: timeUniform },
    vertexShader: `
      attribute vec3 aSeed;
      uniform float uTime;
      void main() {
        float r = aSeed.x;
        float a = uTime * aSeed.y + aSeed.z;
        vec3 off = vec3(
          cos(a) * r + sin(a * 2.3) * 0.12,
          sin(a * 1.7 + aSeed.z) * 0.24,
          sin(a) * r + cos(a * 1.9) * 0.12
        );
        vec4 mv = modelViewMatrix * vec4(position + off, 1.0);
        gl_PointSize = clamp(18.0 / max(1.0, -mv.z), 1.5, 5.5);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        gl_FragColor = vec4(1.0, 0.88, 0.58, (1.0 - smoothstep(0.1, 0.5, d)) * 0.72);
      }
    `,
  });
  const moths = new THREE.Points(mothGeo, mothMat);
  moths.frustumCulled = false;
  dynamicGroup.add(moths);

  // -------------------------------------------------------------------------
  // 7. Player Puddle Footstep Splash Ripples & Fading Wet Indoor Footprints
  // -------------------------------------------------------------------------
  const footprintTex = createFootprintTexture();
  const footprintGeo = new THREE.PlaneGeometry(0.24, 0.44);
  footprintGeo.rotateX(-Math.PI / 2);
  const wetFootprints = [];
  for (let i = 0; i < 10; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      map: footprintTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const m = new THREE.Mesh(footprintGeo, mat);
    m.visible = false;
    m.renderOrder = 3;
    dynamicGroup.add(m);
    wetFootprints.push({ mesh: m, mat, life: 0, maxLife: 9.5 });
  }
  let nextFootprintIdx = 0;
  let footSide = 1;
  let playerWetness = 0.8;

  const ringTex = createSplashRingTexture();
  const ringGeo = new THREE.PlaneGeometry(0.85, 0.85);
  ringGeo.rotateX(-Math.PI / 2);
  const footSplashes = [];
  for (let i = 0; i < 6; i += 1) {
    const mat = new THREE.MeshBasicMaterial({
      map: ringTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const m = new THREE.Mesh(ringGeo, mat);
    m.visible = false;
    m.renderOrder = 3;
    dynamicGroup.add(m);
    footSplashes.push({ mesh: m, mat, life: 0, maxLife: 0.55 });
  }
  let nextSplashIdx = 0;

  let pumpVibLevel = 1.0;

  function onPlayerFootstep(pos, yaw) {
    if (!pos) return;
    const indoors = isPositionIndoors(pos);
    footSide *= -1;
    const rightX = Math.cos(yaw) * 0.14 * footSide;
    const rightZ = -Math.sin(yaw) * 0.14 * footSide;

    if (!indoors) {
      playerWetness = 1.0;
      const slot = footSplashes[nextSplashIdx];
      nextSplashIdx = (nextSplashIdx + 1) % footSplashes.length;
      slot.mesh.position.set(pos.x + rightX, pos.y + 0.03, pos.z + rightZ);
      slot.mesh.scale.setScalar(0.35);
      slot.life = slot.maxLife;
      slot.mat.opacity = 0.65;
      slot.mesh.visible = true;
    } else if (playerWetness > 0.12) {
      // Stamp fading wet boot print on dry indoor floor!
      const slot = wetFootprints[nextFootprintIdx];
      nextFootprintIdx = (nextFootprintIdx + 1) % wetFootprints.length;
      slot.mesh.position.set(pos.x + rightX, pos.y + 0.032, pos.z + rightZ);
      slot.mesh.rotation.y = yaw;
      slot.life = slot.maxLife * playerWetness;
      slot.mat.opacity = 0.62 * playerWetness;
      slot.mesh.visible = true;
      playerWetness = Math.max(0, playerWetness - 0.13);
    }
  }

  function update(dt, timeSeconds, mission, cameraPos, lightning = 0) {
    const wind = getWindGust(timeSeconds);
    timeUniform.value = timeSeconds;
    windUniform.value.set(wind.x, wind.z);

    // Update exhaust fans
    const powerBCut = Boolean(mission?.breakers?.B);
    for (const f of fans) {
      const targetSpeed = f.powerGroup === 'powerB' && powerBCut ? 0.0 : 6.2;
      f.speed += (targetSpeed - f.speed) * Math.min(1, dt * 1.8);
      f.rotor.rotation.z += f.speed * dt;
    }

    // Mechanical vibration on Zone B water pumps (smoothly stops when Power B cut!)
    const targetVib = powerBCut ? 0.0 : 1.0;
    pumpVibLevel += (targetVib - pumpVibLevel) * Math.min(1, dt * 2.2);
    if (handles.pumpGroups) {
      for (let i = 0; i < handles.pumpGroups.length; i += 1) {
        const pg = handles.pumpGroups[i];
        const amp = 0.008 * pumpVibLevel;
        pg.position.x = pg.userData.baseX + Math.sin(timeSeconds * 58 + i * 2.1) * amp;
        pg.position.y = pg.userData.baseY + Math.cos(timeSeconds * 74 + i) * amp * 0.6;
      }
    }

    // Update GPU pressurized steam vent power state (stops cleanly when Power B cut!)
    steamMat.uniforms.uPowerB.value = powerBCut ? 0.0 : 1.0;

    // Subtle aged fluorescent flicker in maintenance alcove
    const fl = Math.sin(timeSeconds * 31.0) * Math.sin(timeSeconds * 7.3);
    const flickerOff = (timeSeconds % 9.2) > 8.65 && fl > 0.25;
    fluorMat.color.setHex(flickerOff ? 0x26323d : 0xd4f0ff);

    // R24 Pillar 2B: Smoothly pulse Dam Crest flood-warning amber strobe beacon at restrained non-blooming intensity!
    if (handles.damSirenBeaconMat) {
      handles.damSirenBeaconMat.emissiveIntensity = computeFloodSirenBeaconIntensity(timeSeconds, dt);
    }

    // Distant alpine mountains handle directional lightning relief directly via handles.mountains.update()!
    if (handles.mountainMat?.emissive) {
      handles.mountainMat.emissive.setHex(0x284870);
      handles.mountainMat.emissiveIntensity = 0.04 + lightning * 0.72;
    }

    // Update fading wet indoor footprints & expanding puddle footstep ripples
    for (const fp of wetFootprints) {
      if (fp.life > 0) {
        fp.life -= dt;
        fp.mat.opacity = Math.max(0, (fp.life / fp.maxLife) * 0.62);
        if (fp.life <= 0) fp.mesh.visible = false;
      }
    }
    for (const sr of footSplashes) {
      if (sr.life > 0) {
        sr.life -= dt;
        const p = 1 - Math.max(0, sr.life / sr.maxLife);
        sr.mesh.scale.setScalar(0.35 + p * 1.25);
        sr.mat.opacity = (1 - p) * 0.62;
        if (sr.life <= 0) sr.mesh.visible = false;
      }
    }
  }

  function reset() {
    playerWetness = 0.8;
    for (const fp of wetFootprints) {
      fp.life = 0;
      fp.mesh.visible = false;
    }
    for (const sr of footSplashes) {
      sr.life = 0;
      sr.mesh.visible = false;
    }
  }

  return {
    windUniform,
    timeUniform,
    onPlayerFootstep,
    update,
    reset,
    dynamicGroup,
  };
}
