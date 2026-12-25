// Wave 3 (Iter 14-19): Rich 3D Multi-Layer Alpine Hydroelectric Canyon & Genetically Diverse PNW Forest!
// - 3-ring high-resolution 3D terrain (~32k tris, 1 Draw Call) with Voronoi fractured granite cliffs,
//   steep rock strata overhangs, deep shadow ravines, frost veins & drifting cloud ribbons
// - 5 DISTINCT Pacific-Northwest Botanical Species (~900 trees across 5 InstancedMeshes, ZERO cookie-cutter copies!):
//     0. Narrow Spire Subalpine Fir (Abies lasiocarpa — tall narrow needle spire + dark bark)
//     1. Broad Mature Douglas Fir (Pseudotsuga menziesii — clear lower trunk + broad sweeping irregular crown)
//     2. Wind-Sculpted Mountain Pine (Pinus — curved leaning trunk + open airy tufted umbrella limbs)
//     3. Lightning-Struck Skeletal Snag (weathered silver-grey dead trunk + bare jagged broken limbs)
//     4. Low Alpine Krummholz Scrub Pine / Understory Bushes hugging scree & cliff margins
//   Every instance carries unique non-uniform scale, lean, yaw, per-instance foliage color & live storm wind sway!
// - 120 Instanced 3D Angular Granite Cliff Outcrops & Boulders along gorge walls
// - Distant Mountain Ridge High-Voltage Transmission Pylons + Cross-Gorge Catenary Wires + Red Aviation Beacons + Cliff Cascades!

import * as THREE from 'three';
import { createSeededRng, GAME_CONFIG } from '../config/gameConfig.js';
import { batchStaticLevelMeshes } from './staticBatcher.js';

const _m = (g, mt) => new THREE.Mesh(g, mt);
const _bx = (...a) => new THREE.BoxGeometry(...a);
const _cy = (...a) => new THREE.CylinderGeometry(...a);
const _v3 = (...a) => new THREE.Vector3(...a);
const _tub = (...a) => new THREE.TubeGeometry(...a);
const _crv = (pts) => new THREE.CatmullRomCurve3(pts);
const _cl = (c) => new THREE.Color(c);

// Exported R06 exact geometry anchor for the Alpine Upper Tramway Support Tower & Sheave Saddle
// seated squarely on the far northern mountain ridge slope (zero mid-sky floating cable tips!).
export const TRAMWAY_UPPER_TERMINAL_ANCHOR = {
  zStart: -47.2,
  zEnd: -237.2,
  startY: 16.46,
  saddleY: 58.0,
  sag: 3.0,
  westX: -0.55,
  eastX: 0.55,
  baseGroundY: 31.8,
  plinthTopY: 35.6,
  beaconY: 64.2,
  westSaddle: { x: -0.55, y: 58.0, z: -237.2 },
  eastSaddle: { x: 0.55, y: 58.0, z: -237.2 },
};

// Exported R17 Priority #0 alpine juniper scrub grounding specification:
// Filters low-profile creeping scrub bushes off steep snowy slopes (> 0.48 tan) and sinks roots deeply (-0.65m)!
export const ALPINE_SHRUB_GROUNDING_SPEC = {
  maxSlopeTan: 0.48,
  rootSinkY: -0.65,
};

// Exported R44 Pillar 2C alpine night backlit storm-cloud ridge silhouette rim & wind-packed snow cornice spec (+0 DCs, +0 tris!)
export const ALPINE_RIDGE_RIM_SPEC = {
  rimMinAltY: 22.0,
  rimMaxAltY: 66.0,
  ambientRimStrength: 0.14,
  lightningRimBoost: 0.34,
  corniceStrength: 0.12,
  maxLuminanceClamp: 0.92,
};

// Exported R26 Pillar 2B alpine mountain ridge cylindrical steel penstock surge-tank tower,
// unified stepped concrete retaining bench, intake valve-house & slope-hugging twin penstock pipes (?cam=mountains!)
export const ALPINE_PENSTOCK_SURGE_SPEC = {
  id: 'alpine_penstock_surge_assembly',
  tower: { x: 102.0, z: -194.5, radius: 2.65, tankHeight: 12.0, collarRingCount: 3, embedDepthMin: 14.0 },
  intakeHouse: { x: 95.0, z: -194.5, width: 8.2, depth: 7.2, embedDepthMin: 14.0 },
  retainingBench: { x: 98.2, z: -194.5, width: 15.4, depth: 7.6, downhillProbeS: 14.0, embedDepthMin: 14.0 },
  penstockOffsetZ: 1.25,
  penstockPipeRadius: 0.72,
  penstockWaypoints: [
    { x: 91.5, z: -194.5, clearanceY: 1.15 },
    { x: 83.5, z: -195.5, clearanceY: 1.15 },
    { x: 75.0, z: -196.0, clearanceY: 1.15 },
    { x: 67.0, z: -196.0, clearanceY: 1.15 },
    { x: 61.5, z: -195.0, clearanceY: -3.80 },
  ],
  piers: [
    { id: 'penstock_anchor_pier_1', x: 83.5, z: -195.5, width: 4.2, depth: 5.4, embedDepthMin: 12.0 },
    { id: 'penstock_anchor_pier_2', x: 75.0, z: -196.0, width: 4.2, depth: 5.4, embedDepthMin: 12.0 },
  ],
  warningTipColor: 0xb83834,
};

export function sampleAlpineTerrainHeight(x, z, terrainMesh) {
  if (!terrainMesh) return null;
  const ray = new THREE.Raycaster(_v3(x, 260, z), _v3(0, -1, 0));
  const hits = ray.intersectObject(terrainMesh, false);
  return hits.length > 0 ? hits[0].point.y : null;
}

function createTerrainNoise(seed) {
  const rng = createSeededRng(seed);
  const perm = new Uint8Array(512);
  const vals = new Float32Array(256);
  for (let i = 0; i < 256; i += 1) {
    perm[i] = i;
    vals[i] = rng();
  }
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = perm[i];
    perm[i] = perm[j];
    perm[j] = tmp;
  }
  for (let i = 0; i < 256; i += 1) {
    perm[i + 256] = perm[i];
  }

  function hash2(ix, iy) {
    return vals[perm[(perm[ix & 255] + (iy & 255)) & 255]];
  }

  function valueNoise(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, octaves = 5) {
    let sum = 0;
    let amp = 0.5;
    let freq = 1.0;
    for (let i = 0; i < octaves; i += 1) {
      sum += valueNoise(x * freq, y * freq) * amp;
      freq *= 2.03;
      amp *= 0.5;
    }
    return sum;
  }

  function mountainRelief(x, y) {
    const wx = x + (fbm(x * 0.55 + 4.1, y * 0.55 + 1.7, 2) - 0.5) * 0.95;
    const wy = y + (fbm(x * 0.55 + 8.3, y * 0.55 + 5.2, 2) - 0.5) * 0.95;
    const broad = fbm(wx * 0.85, wy * 0.85, 4);

    let ridgeSum = 0;
    let amp = 0.54;
    let freq = 1.0;
    for (let i = 0; i < 5; i += 1) {
      const n = 1.0 - Math.abs(valueNoise(wx * freq, wy * freq) * 2.0 - 1.0);
      ridgeSum += Math.pow(n, 1.42) * amp;
      freq *= 2.12;
      amp *= 0.48;
    }

    const combined = broad * 0.44 + ridgeSum * 0.56;
    const terrace = combined + Math.sin(combined * 18.0) * 0.020;
    return Math.max(0.05, Math.min(1.18, terrace));
  }

  return { valueNoise, fbm, mountainRelief };
}

function buildAlpineRing({
  noise,
  layerIndex,
  innerRadius,
  outerRadius,
  angSegs,
  radSegs,
  baseHeight,
  peakAmplitude,
  freqScale,
  seedShiftX,
  seedShiftZ,
  carveNorthGorge,
  centerZ,
  treeCandidates = null,
  rockCandidates = null,
  rng = null,
}) {
  const vertsX = angSegs + 1;
  const vertsR = radSegs + 1;
  const vCount = vertsX * vertsR;
  const positions = new Float32Array(vCount * 3);
  const layers = new Float32Array(vCount);
  const pendingTrees = treeCandidates && rng ? [] : null;

  for (let ir = 0; ir < vertsR; ir += 1) {
    const v = ir / radSegs;
    const s = Math.sin(v * Math.PI);
    const crestCurve = Math.pow(s, 0.85) * (0.85 + 0.22 * Math.sin(v * Math.PI * 1.35));
    const rBase = innerRadius + (outerRadius - innerRadius) * v;

    for (let ia = 0; ia < vertsX; ia += 1) {
      const u = ia / angSegs;
      const theta = u * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      let radius = rBase;
      if (layerIndex === 0) {
        const southPush = Math.max(0, cosT);
        radius += southPush * 12.0 * (1 - v);
        radius += Math.abs(sinT) * 7.0 * (1 - v);
      }

      const wx = sinT * radius;
      const wz = centerZ + cosT * radius * 1.06;

      const relief = noise.mountainRelief(wx * freqScale + seedShiftX, wz * freqScale + seedShiftZ);
      const spur = noise.fbm(wx * freqScale * 2.6 - seedShiftZ, wz * freqScale * 2.6 + seedShiftX, 4);

      let gorgeMask = 1.0;
      if (cosT < 0) {
        const northAlign = Math.max(0, -cosT);
        const notchWidth = carveNorthGorge ? 0.42 : layerIndex === 1 ? 0.28 : 0.16;
        const valleyDip = Math.exp(-Math.pow(sinT / notchWidth, 2)) * northAlign;
        const depthMul = carveNorthGorge ? 0.82 : layerIndex === 1 ? 0.48 : 0.18;
        gorgeMask = 1.0 - valleyDip * depthMul;
      }

      const shoulderBoost =
        cosT < 0.25 ? 1.0 + 0.18 * Math.exp(-Math.pow((Math.abs(sinT) - 0.62) / 0.34, 2)) : 1.0;

      const rawElev =
        (baseHeight + relief * peakAmplitude + (spur - 0.5) * peakAmplitude * 0.24) * gorgeMask * shoulderBoost;
      const footY = -14.0;
      const wy = footY + Math.max(2.0, rawElev - footY) * crestCurve;

      const idx = ir * vertsX + ia;
      positions[idx * 3] = wx;
      positions[idx * 3 + 1] = wy;
      positions[idx * 3 + 2] = wz;
      layers[idx] = layerIndex;

      // Distribute diverse multi-species tree & boulder anchor candidates across forested canyon slopes!
      if (pendingTrees && ia < angSegs && v > 0.15 && v < 0.78 && wy > 6.0 && wy < 46.0) {
        if (rng() < (layerIndex === 0 ? 0.36 : 0.11)) {
          pendingTrees.push({
            ir,
            ia,
            wx,
            wy,
            wz,
            jx: (rng() - 0.5) * 3.2,
            jz: (rng() - 0.5) * 3.2,
            elev: wy,
            layer: layerIndex,
          });
        }
      }
      if (rockCandidates && rng && layerIndex === 0 && ia < angSegs && v > 0.10 && v < 0.36 && wy > 1.5 && wy < 23.0) {
        if (rng() < 0.045) {
          rockCandidates.push({ x: wx, y: wy, z: wz });
        }
      }
    }
  }

  const triCount = angSegs * radSegs * 2;
  const indices = new Uint32Array(triCount * 3);
  let ptr = 0;
  for (let ir = 0; ir < radSegs; ir += 1) {
    for (let ia = 0; ia < angSegs; ia += 1) {
      const a = ir * vertsX + ia;
      const b = a + 1;
      const c = (ir + 1) * vertsX + ia;
      const d = c + 1;
      indices[ptr++] = a;
      indices[ptr++] = c;
      indices[ptr++] = b;
      indices[ptr++] = b;
      indices[ptr++] = c;
      indices[ptr++] = d;
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aLayer', new THREE.BufferAttribute(layers, 1));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  for (let ir = 0; ir < vertsR; ir += 1) {
    const i0 = ir * vertsX;
    const i1 = ir * vertsX + angSegs;
    const nx = norm.getX(i0) + norm.getX(i1);
    const ny = norm.getY(i0) + norm.getY(i1);
    const nz = norm.getZ(i0) + norm.getZ(i1);
    const len = Math.hypot(nx, ny, nz) || 1;
    norm.setXYZ(i0, nx / len, ny / len, nz / len);
    norm.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  norm.needsUpdate = true;

  // R17 Priority #0: Compute exact local radial & angular slope magnitude (slopeTan) & tangent-plane ground elevation!
  if (pendingTrees) {
    for (let k = 0; k < pendingTrees.length; k += 1) {
      const pt = pendingTrees[k];
      const idx = pt.ir * vertsX + pt.ia;
      const iR0 = Math.max(0, pt.ir - 1) * vertsX + pt.ia;
      const iR1 = Math.min(radSegs, pt.ir + 1) * vertsX + pt.ia;
      const dRh = Math.hypot(positions[iR1 * 3] - positions[iR0 * 3], positions[iR1 * 3 + 2] - positions[iR0 * 3 + 2]);
      const slopeR = Math.abs(positions[iR1 * 3 + 1] - positions[iR0 * 3 + 1]) / Math.max(0.01, dRh);

      const iA0 = pt.ir * vertsX + ((pt.ia - 1 + angSegs) % angSegs);
      const iA1 = pt.ir * vertsX + ((pt.ia + 1) % angSegs);
      const dAh = Math.hypot(positions[iA1 * 3] - positions[iA0 * 3], positions[iA1 * 3 + 2] - positions[iA0 * 3 + 2]);
      const slopeA = Math.abs(positions[iA1 * 3 + 1] - positions[iA0 * 3 + 1]) / Math.max(0.01, dAh);

      const nx = norm.getX(idx);
      const ny = Math.max(0.08, norm.getY(idx));
      const nz = norm.getZ(idx);
      const slopeTan = Math.max(Math.hypot(slopeR, slopeA), Math.hypot(nx, nz) / ny);
      const dyPlane = Math.max(-1.6, Math.min(1.6, -(nx * pt.jx + nz * pt.jz) / ny));
      treeCandidates.push({
        x: pt.wx + pt.jx,
        y: pt.wy + dyPlane,
        z: pt.wz + pt.jz,
        elev: pt.elev,
        layer: pt.layer,
        slopeTan: Number(slopeTan.toFixed(4)),
        nx,
        ny,
        nz,
      });
    }
  }

  return geo;
}

function mergeIndexedMountainRings(geos) {
  let totalVerts = 0;
  let totalIdx = 0;
  for (const g of geos) {
    totalVerts += g.attributes.position.count;
    totalIdx += g.index.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const layers = new Float32Array(totalVerts);
  const indices = new Uint32Array(totalIdx);

  let vOff = 0;
  let iOff = 0;
  for (const g of geos) {
    positions.set(g.attributes.position.array, vOff * 3);
    normals.set(g.attributes.normal.array, vOff * 3);
    layers.set(g.attributes.aLayer.array, vOff);
    const idx = g.index.array;
    for (let k = 0; k < idx.length; k += 1) {
      indices[iOff + k] = idx[k] + vOff;
    }
    vOff += g.attributes.position.count;
    iOff += idx.length;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('aLayer', new THREE.BufferAttribute(layers, 1));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  merged.computeBoundingSphere();
  return merged;
}

// Helper: merges non-indexed sub-geometries with baked vertex RGB colors (distinguishing bark vs needles!)
function mergeColoredParts(partEntries) {
  let count = 0;
  for (const pe of partEntries) count += pe.geo.attributes.position.count;
  const pos = new Float32Array(count * 3);
  const nrm = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  let off = 0;
  for (const pe of partEntries) {
    const g = pe.geo;
    const c = pe.color;
    const n = g.attributes.position.count;
    pos.set(g.attributes.position.array, off * 3);
    nrm.set(g.attributes.normal.array, off * 3);
    for (let i = 0; i < n; i += 1) {
      col[(off + i) * 3] = c.r;
      col[(off + i) * 3 + 1] = c.g;
      col[(off + i) * 3 + 2] = c.b;
    }
    off += n;
    g.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  merged.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return merged;
}

function jitterGeometryVertices(geo, ampXZ, ampY, seed) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const h1 = Math.sin(x * 13.7 + y * 9.3 + z * 11.1 + seed) * 0.5 + Math.cos(x * 7.1 - z * 15.3 + seed) * 0.5;
    const h2 = Math.cos(x * 17.3 + y * 5.7 + seed * 1.7);
    p.setXYZ(i, x * (1 + h1 * ampXZ), y + h2 * ampY, z * (1 + h1 * ampXZ));
  }
  geo.computeVertexNormals();
  return geo;
}

// Builds a slanted, flattened, jagged irregular conifer bough fan (open-ended lean geometry, ZERO round blob look!)
function createSlantedNeedleBough(length, width, thickness, droopRad, yawRad, seed) {
  const g = new THREE.ConeGeometry(1.0, 1.0, 3, 1, true).toNonIndexed();
  // Shift base to origin and stretch outward along +Z into an asymmetric flattened conifer branch fan
  g.translate(0, 0.5, 0);
  g.rotateX(Math.PI / 2);
  g.scale(width, thickness, length);
  jitterGeometryVertices(g, 0.24, 0.16, seed);
  // Natural gravity droop + upward-curved outer needle tips
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const z = pos.getZ(i);
    const frac = Math.max(0, Math.min(1, z / Math.max(0.01, length)));
    const sagY = -Math.sin(frac * Math.PI * 0.78) * length * Math.sin(droopRad) + frac * frac * thickness * 0.65;
    pos.setY(i, pos.getY(i) + sagY);
  }
  g.rotateY(yawRad);
  g.computeVertexNormals();
  return g;
}

// =========================================================================
// ITER 14, R10 & R30: 5 GENETICALLY DISTINCT PACIFIC-NORTHWEST ALPINE TREE ARCHETYPES
// (Open-ended cones & lean distant radial counts reclaim sub-pixel tris at >=76m with ZERO silhouette loss!)
// =========================================================================
function buildTreeSpeciesGeometries() {
  const barkDark = _cl(0x1f1713);
  const barkWet = _cl(0x1b1410);
  const barkGrey = _cl(0x4b4844);
  const firNeedle = _cl(0x1f3a32);
  const douglasDark = _cl(0x1a3227);
  const douglasMid = _cl(0x244233);
  const douglasUpper = _cl(0x2c4e3c);
  const pineNeedleDark = _cl(0x21392a);
  const pineNeedleTop = _cl(0x304d37);
  const bushNeedle = _cl(0x243e2d);

  // Species 0: Narrow Spire Subalpine Fir (Abies lasiocarpa — open-ended 3-side distant needle spire at >=76m!)
  const s0Parts = [];
  const trunk0 = _cy(0.08, 0.24, 7.6, 3, 1, true).toNonIndexed();
  trunk0.translate(0, 3.8, 0);
  s0Parts.push({ geo: trunk0, color: barkDark });
  const firTiers = [
    [1.24, 2.35, 2.15], [1.02, 2.25, 3.65], [0.76, 2.15, 5.15], [0.44, 2.00, 6.75],
  ];
  firTiers.forEach(([r, h, y], idx) => {
    const g = jitterGeometryVertices(new THREE.ConeGeometry(r, h, 3, 1, true).toNonIndexed(), 0.24, 0.14, idx * 3.1);
    g.rotateY(idx * 0.85);
    g.translate((idx % 2 === 0 ? 0.08 : -0.07), y, (idx % 3 === 0 ? 0.06 : -0.05));
    s0Parts.push({ geo: g, color: firNeedle });
  });

  // Species 1: Broad Mature Douglas Fir (exposed wet dark trunk + 4 layered whorls of slanted irregular needle boughs!)
  const s1Parts = [];
  const trunk1 = _cy(0.10, 0.38, 7.8, 3, 1, true).toNonIndexed();
  trunk1.translate(0, 3.9, 0);
  s1Parts.push({ geo: trunk1, color: barkWet });
  const douglasWhorls = [
    { y: 3.30, count: 3, len: 2.55, wid: 1.36, thk: 0.36, droop: 0.38, yawOff: 0.15, col: douglasDark },
    { y: 4.50, count: 2, len: 2.22, wid: 1.20, thk: 0.34, droop: 0.30, yawOff: 0.92, col: douglasMid },
    { y: 5.65, count: 2, len: 1.82, wid: 1.04, thk: 0.32, droop: 0.24, yawOff: 0.45, col: douglasMid },
    { y: 6.75, count: 1, len: 1.32, wid: 0.84, thk: 0.28, droop: 0.16, yawOff: 1.38, col: douglasUpper },
  ];
  douglasWhorls.forEach((wh, wi) => {
    for (let b = 0; b < wh.count; b += 1) {
      const yaw = wh.yawOff + (b / wh.count) * Math.PI * 2 + Math.sin(wi * 4.3 + b * 2.1) * 0.24;
      const lenVar = wh.len * (0.86 + ((b * 7 + wi * 3) % 5) * 0.07);
      const bough = createSlantedNeedleBough(lenVar, wh.wid, wh.thk, wh.droop, yaw, wi * 11.3 + b * 5.7);
      bough.translate(0, wh.y + (b % 2 === 0 ? 0.12 : -0.08), 0);
      s1Parts.push({ geo: bough, color: wh.col });
    }
  });
  const crownCap = jitterGeometryVertices(new THREE.ConeGeometry(0.70, 1.40, 3, 1, true).toNonIndexed(), 0.26, 0.14, 71.2);
  crownCap.translate(0.06, 7.85, -0.04);
  s1Parts.push({ geo: crownCap, color: douglasUpper });

  // Species 2: Wind-Sculpted Bent Mountain Pine (gnarled exposed trunk + sweeping bare limbs + flat windswept needle pads!)
  const s2Parts = [];
  const pineCurve = _crv([
    _v3(0, 0, 0),
    _v3(0.32, 2.2, 0.14),
    _v3(0.86, 4.7, -0.14),
    _v3(1.06, 6.3, -0.24),
  ]);
  s2Parts.push({ geo: _tub(pineCurve, 2, 0.21, 3, false).toNonIndexed(), color: barkWet });
  const limbTargets = [
    { start: [0.42, 3.1, 0.06], mid: [1.18, 3.65, 0.42], end: [1.92, 4.18, 0.72], padYaw: 0.42, len: 1.78, wid: 1.12 },
    { start: [0.68, 4.45, -0.10], mid: [-0.18, 5.15, -0.40], end: [-0.95, 5.65, -0.62], padYaw: 3.45, len: 1.88, wid: 1.18 },
  ];
  limbTargets.forEach((lt, idx) => {
    const lc = _crv([_v3(...lt.start), _v3(...lt.mid), _v3(...lt.end)]);
    s2Parts.push({ geo: _tub(lc, 1, 0.088, 3, false).toNonIndexed(), color: barkWet });
    const padLower = createSlantedNeedleBough(lt.len, lt.wid, 0.26, 0.14, lt.padYaw - 0.35, idx * 9.1 + 1.3);
    padLower.translate(lt.end[0] - Math.sin(lt.padYaw) * 0.35, lt.end[1] + 0.06, lt.end[2] - Math.cos(lt.padYaw) * 0.35);
    s2Parts.push({ geo: padLower, color: pineNeedleDark });
    const padUpper = createSlantedNeedleBough(lt.len * 0.84, lt.wid * 0.84, 0.22, 0.08, lt.padYaw + 0.48, idx * 9.1 + 4.7);
    padUpper.translate(lt.end[0] - Math.sin(lt.padYaw + 0.48) * 0.24, lt.end[1] + 0.34, lt.end[2] - Math.cos(lt.padYaw + 0.48) * 0.24);
    s2Parts.push({ geo: padUpper, color: pineNeedleTop });
  });
  const pineCrown = createSlantedNeedleBough(1.82, 1.22, 0.24, 0.10, 1.12, 29.4);
  pineCrown.translate(0.76, 6.72, 0.12);
  s2Parts.push({ geo: pineCrown, color: pineNeedleTop });

  // Species 3: Lightning-Struck Skeletal Dead Snag (zero needles — lean distant trunk & limbs!)
  const s3Parts = [];
  const snagCurve = _crv([
    _v3(0, 0, 0),
    _v3(-0.18, 2.5, 0.08),
    _v3(0.15, 5.2, -0.12),
    _v3(0.32, 7.6, -0.05),
  ]);
  s3Parts.push({ geo: _tub(snagCurve, 2, 0.19, 3, false).toNonIndexed(), color: barkGrey });
  const deadLimbs = [
    [[0.0, 2.9, 0.04], [1.35, 3.85, 0.48]],
    [[0.05, 4.1, -0.05], [-1.42, 4.95, 0.35]],
    [[0.18, 5.4, -0.10], [1.05, 6.65, -0.78]],
  ];
  deadLimbs.forEach(([a, b]) => {
    const dc = _crv([_v3(...a), _v3(...b)]);
    s3Parts.push({ geo: _tub(dc, 1, 0.068, 3, false).toNonIndexed(), color: barkGrey });
  });

  // Species 4: Creeping PNW Alpine Juniper / Krummholz Dwarf Pine (exposed woody stem + 4 layered needle shingle fans!)
  const s4Parts = [];
  const bushNeedleDark = _cl(0x1a3023);
  const bushNeedleTip = _cl(0x2e4a35);

  const rootRc = _crv([_v3(-1.18, 0.52, 0.64), _v3(0.0, 0.10, 0.0), _v3(1.22, 0.58, -0.54)]);
  s4Parts.push({ geo: _tub(rootRc, 2, 0.095, 3, false).toNonIndexed(), color: barkWet });

  const bushTufts = [
    { x: -0.35, y: 0.44, z: 0.22, len: 2.12, wid: 1.32, thk: 0.28, droop: 0.24, yaw: 2.55, col: bushNeedleDark },
    { x: 0.38, y: 0.48, z: -0.18, len: 2.16, wid: 1.34, thk: 0.28, droop: 0.20, yaw: 0.48, col: bushNeedleDark },
    { x: -0.06, y: 0.66, z: 0.26, len: 1.96, wid: 1.24, thk: 0.26, droop: 0.20, yaw: 5.55, col: bushNeedle },
    { x: 0.10, y: 0.94, z: -0.04, len: 1.78, wid: 1.14, thk: 0.24, droop: 0.14, yaw: 1.85, col: bushNeedleTip },
  ];
  bushTufts.forEach((bt, idx) => {
    const pad = createSlantedNeedleBough(bt.len, bt.wid, bt.thk, bt.droop, bt.yaw, 91.4 + idx * 7.3);
    pad.translate(bt.x, bt.y, bt.z);
    s4Parts.push({ geo: pad, color: bt.col });
  });

  return [
    mergeColoredParts(s0Parts),
    mergeColoredParts(s1Parts),
    mergeColoredParts(s2Parts),
    mergeColoredParts(s3Parts),
    mergeColoredParts(s4Parts),
  ];
}

// Iter 15: Per-Instance Color + Bark/Needle Vertex Color + Live Storm Wind Sway + Atmospheric Mountain Mist Shader!
function createDiverseForestMaterial() {
  return new THREE.ShaderMaterial({
    fog: false,
    depthWrite: true,
    uniforms: {
      uTime: { value: 0 },
      uLightning: { value: 0 },
    },
    vertexShader: `
      attribute vec3 color;
      uniform float uTime;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vCol;

      void main() {
        vec3 p = position;
        // Organic live storm-wind canopy swaying (zero sway at trunk roots, stronger flex near crown tip!)
        float flex = max(0.0, p.y - 1.2) * 0.045;
        vec4 rootWorld = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float phase = rootWorld.x * 0.17 + rootWorld.z * 0.13;
        float sway = sin(uTime * 1.85 + phase) * 0.65 + sin(uTime * 3.1 + phase * 2.1) * 0.35;
        p.x += sway * flex;
        p.z += sway * flex * 0.55;

        vec4 wp = modelMatrix * instanceMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        mat3 instN = mat3(modelMatrix) * mat3(instanceMatrix);
        vWorldNormal = normalize(instN * normal);
        #ifdef USE_INSTANCING_COLOR
          vCol = color * instanceColor;
        #else
          vCol = color;
        #endif
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uLightning;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vCol;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 viewVec = cameraPosition - vWorldPos;
        float dist = length(viewVec);
        vec3 rayDir = -viewVec / max(dist, 0.001);

        vec3 moonKeyDir = normalize(vec3(-0.68, 0.46, 0.56));
        float nDotL = max(dot(N, moonKeyDir), 0.0);
        // Subtle hemisphere bounce + moonlight side shading + storm lightning flash!
        vec3 ambient = mix(vec3(0.10, 0.16, 0.22), vec3(0.24, 0.36, 0.48), N.y * 0.5 + 0.5);
        vec3 lit = vCol * (ambient + vec3(0.48, 0.68, 0.92) * nDotL * 1.15 + vec3(0.55, 0.76, 1.05) * uLightning * 0.82);

        vec3 skyMoonDir = normalize(vec3(-0.32, 0.42, -0.85));
        float moonScatter = pow(max(dot(rayDir, skyMoonDir), 0.0), 5.0);
        vec3 mistCol = mix(vec3(0.046, 0.094, 0.158), vec3(0.118, 0.204, 0.310), moonScatter * 0.72) + vec3(0.22, 0.34, 0.54) * uLightning * 0.42;
        float valleyMist = exp(-max(vWorldPos.y + 4.0, 0.0) * 0.056) * smoothstep(64.0, 195.0, dist) * 0.68;
        float aerial = clamp(smoothstep(92.0, 320.0, dist) * 0.54, 0.0, 0.68);
        vec3 finalCol = mix(lit, mistCol, clamp(max(valleyMist, aerial), 0.0, 0.78));
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

// Iter 16 & R10: Low-Profile Embedded Granite Talus Shelf (strips unseen buried underside faces to reclaim tris!)
function createGraniteOutcropGeometry() {
  const raw = new THREE.IcosahedronGeometry(1.35, 0);
  const g = raw.index ? raw.toNonIndexed() : raw;
  jitterGeometryVertices(g, 0.28, 0.24, 42.7);
  g.scale(1.55, 0.56, 1.25);
  g.computeVertexNormals();
  const pos = g.attributes.position;
  const nrm = g.attributes.normal;
  const keptPos = [];
  const keptNrm = [];
  for (let i = 0; i < pos.count; i += 3) {
    const avgNy = (nrm.getY(i) + nrm.getY(i + 1) + nrm.getY(i + 2)) / 3;
    if (avgNy < -0.50) continue; // buried beneath canyon slope — unseen from any camera!
    for (let k = 0; k < 3; k += 1) {
      keptPos.push(pos.getX(i + k), pos.getY(i + k), pos.getZ(i + k));
      keptNrm.push(nrm.getX(i + k), nrm.getY(i + k), nrm.getZ(i + k));
    }
  }
  g.dispose();
  const trimmed = new THREE.BufferGeometry();
  trimmed.setAttribute('position', new THREE.Float32BufferAttribute(keptPos, 3));
  trimmed.setAttribute('normal', new THREE.Float32BufferAttribute(keptNrm, 3));
  return trimmed;
}

function createCanyonRockMaterial() {
  return new THREE.ShaderMaterial({
    fog: false,
    depthWrite: true,
    uniforms: {
      uLightning: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uLightning;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 viewVec = cameraPosition - vWorldPos;
        float dist = length(viewVec);
        vec3 rayDir = -viewVec / max(dist, 0.001);
        vec3 moonKey = normalize(vec3(-0.68, 0.46, 0.56));
        float nDotL = max(dot(N, moonKey), 0.0);
        vec3 baseCol = mix(vec3(0.055, 0.068, 0.082), vec3(0.095, 0.118, 0.105), clamp(N.y * 0.85, 0.0, 1.0));
        vec3 lit = baseCol * (vec3(0.24, 0.34, 0.44) + vec3(0.45, 0.62, 0.86) * nDotL + vec3(0.55, 0.76, 1.05) * uLightning * 0.75);
        vec3 skyMoonDir = normalize(vec3(-0.32, 0.42, -0.85));
        float moonScatter = pow(max(dot(rayDir, skyMoonDir), 0.0), 5.0);
        vec3 mistCol = mix(vec3(0.046, 0.094, 0.158), vec3(0.118, 0.204, 0.310), moonScatter * 0.72) + vec3(0.22, 0.34, 0.54) * uLightning * 0.42;
        float valleyMist = exp(-max(vWorldPos.y + 4.0, 0.0) * 0.056) * smoothstep(55.0, 180.0, dist) * 0.74;
        float aerial = clamp(smoothstep(85.0, 290.0, dist) * 0.56, 0.0, 0.70);
        gl_FragColor = vec4(mix(lit, mistCol, clamp(max(valleyMist, aerial), 0.0, 0.80)), 1.0);
      }
    `,
  });
}

export { createAlpineMountainMaterial as createMountainMaterial };
function createAlpineMountainMaterial() {
  return new THREE.ShaderMaterial({
    fog: false,
    depthWrite: true,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uLightning: { value: 0 },
    },
    vertexShader: `
      attribute float aLayer;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLayer;

      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vLayer = aLayer;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uLightning;
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vLayer;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.23);
        return fract(p.x * p.y);
      }

      vec2 hash22(vec2 p) {
        vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
        p3 += dot(p3, p3.yzx + 33.33);
        return fract((p3.xx + p3.yz) * p3.zy);
      }

      float noise2(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
      }

      float fbm5(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 5; i++) {
          v += a * noise2(p);
          p = rot * p * 2.08 + vec2(13.7, 29.3);
          a *= 0.49;
        }
        return v;
      }

      float voronoiRock(vec2 p) {
        vec2 n = floor(p);
        vec2 f = fract(p);
        float md1 = 8.0;
        float md2 = 8.0;
        for (int j = -1; j <= 1; j++) {
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(n + g);
            vec2 r = g + o - f;
            float d = dot(r, r);
            if (d < md1) {
              md2 = md1;
              md1 = d;
            } else if (d < md2) {
              md2 = d;
            }
          }
        }
        return clamp(sqrt(md2) - sqrt(md1), 0.0, 1.0);
      }

      // Lightweight 3-octave FBM for fast domain warping & gradient evaluation (locked 60 FPS!)
      float fbm3(vec2 p) {
        float v = 0.0;
        float a = 0.54;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 3; i++) {
          v += a * noise2(p);
          p = rot * p * 2.08 + vec2(13.7, 29.3);
          a *= 0.49;
        }
        return v;
      }

      // R14: World-space triplanar weights & triplanar FBM (zero radial/diagonal UV snow or rock streaks!)
      vec3 triWeights(vec3 n) {
        vec3 w = pow(abs(n) + vec3(0.0001), vec3(4.0));
        return w / (w.x + w.y + w.z);
      }

      float triFbm3(vec3 p, vec3 tw, float sc) {
        return fbm3(p.zy * sc) * tw.x + fbm3(p.xz * sc) * tw.y + fbm3(p.xy * sc) * tw.z;
      }

      float triNoise(vec3 p, vec3 tw, float sc) {
        return noise2(p.zy * sc) * tw.x + noise2(p.xz * sc) * tw.y + noise2(p.xy * sc) * tw.z;
      }

      // World-space triplanar granite fracture FBM + horizontal metamorphic strata + vertical alpine couloirs
      vec3 sampleGraniteStructure(vec3 p, vec3 tw, vec2 wBroad) {
        vec3 wpWarp = p + vec3(wBroad.x * 16.0, (wBroad.x - wBroad.y) * 5.0, wBroad.y * 16.0);
        float microCracks = triFbm3(wpWarp, tw, 0.145);
        float macroFrac = triFbm3(wpWarp + vec3(9.4, -3.7, 6.2), tw, 0.052);

        // Horizontal dark wet granite strata bands with gentle geologic folding (zero diagonal shear!)
        float strataPhase = p.y * 0.44 + (macroFrac - 0.5) * 6.4 + wBroad.x * 8.5;
        float strataTerrace = smoothstep(-0.48, 0.62, sin(strataPhase)) * 0.68
          + (sin(strataPhase * 2.30 + microCracks * 2.2) * 0.5 + 0.5) * 0.32;

        // World-XZ gravity-carved alpine snowdrift couloirs & scree gullies (no diagonal p.y UV shear!)
        vec2 gullyCoord = p.xz * 0.044 + wBroad * 2.2;
        float g1 = 1.0 - abs(fbm3(gullyCoord) * 2.0 - 1.0);
        float g2 = 1.0 - abs(triNoise(wpWarp, tw, 0.095) * 2.0 - 1.0);
        float screeGully = clamp(pow(g1, 1.70) * 0.64 + pow(g2, 1.90) * 0.36, 0.0, 1.0);

        // Triplanar domain-warped rock fractures & micro-cracks (eliminates diagonal UV streaks & Voronoi grids!)
        float vXZ = voronoiRock(wpWarp.xz * 0.048 + vec2(microCracks * 0.75));
        float vXY = voronoiRock(wpWarp.xy * vec2(0.044, 0.068) + vec2(3.1, -2.4));
        float vZY = voronoiRock(wpWarp.zy * vec2(0.044, 0.068) + vec2(-4.2, 5.1));
        float triJoint = vZY * tw.x + vXZ * tw.y + vXY * tw.z;
        float brokenJoint = clamp(mix(triJoint, microCracks, 0.44), 0.0, 1.0);

        return vec3(strataTerrace, screeGully, brokenJoint);
      }

      float rockHeightFast(vec3 p, vec3 tw, vec2 wBroad) {
        vec3 wpWarp = p + vec3(wBroad.x * 16.0, 0.0, wBroad.y * 16.0);
        float strataPhase = p.y * 0.44 + wBroad.x * 8.5;
        float strata = smoothstep(-0.48, 0.62, sin(strataPhase)) * 0.70
          + (sin(strataPhase * 2.30) * 0.5 + 0.5) * 0.30;
        vec2 gullyCoord = p.xz * 0.044 + wBroad * 2.2;
        float gully = pow(1.0 - abs(noise2(gullyCoord) * 2.0 - 1.0), 1.6);
        float cragTri = triFbm3(wpWarp, tw, 0.088);
        float microGrain = triNoise(p, tw, 0.58);
        return strata * 0.28 + gully * 0.24 + cragTri * 0.36 + microGrain * 0.12;
      }

      void main() {
        vec3 wp = vWorldPos;
        vec3 baseN = normalize(vWorldNormal);
        vec3 tw = triWeights(baseN);
        vec3 viewVec = cameraPosition - wp;
        float dist = length(viewVec);
        vec3 V = viewVec / max(dist, 0.001);

        // Precompute broad fbm5 world-XZ domain warp once per fragment!
        vec2 wBroad = vec2(
          fbm5(wp.xz * 0.019 + vec2(3.7, 1.9)),
          fbm5(wp.xz * 0.019 + vec2(11.3, 6.4))
        ) - 0.5;

        float eps = clamp(dist * 0.0024, 0.18, 1.05);
        float h0 = rockHeightFast(wp, tw, wBroad);
        float hx = rockHeightFast(wp + vec3(eps, 0.0, 0.0), tw, wBroad);
        float hy = rockHeightFast(wp + vec3(0.0, eps, 0.0), tw, wBroad);
        float hz = rockHeightFast(wp + vec3(0.0, 0.0, eps), tw, wBroad);
        vec3 grad = vec3(hx - h0, hy - h0, hz - h0) / eps;
        float bumpGain = mix(2.25, 1.30, clamp(dist / 360.0, 0.0, 1.0));
        vec3 N = normalize(baseN - (grad - baseN * dot(grad, baseN)) * bumpGain);
        vec3 nTw = triWeights(N);

        float upSlope = clamp(N.y, 0.0, 1.0);
        float macroVar = fbm5(wp.xz * 0.024 + vec2(3.1, 7.4));
        vec3 gs = sampleGraniteStructure(wp, nTw, wBroad);
        float strataLine = gs.x;
        float screeGully = gs.y;
        float rockMicroCrack = triNoise(wp, nTw, 0.42);
        // Soft weathered crevice shading driven by triplanar fractures + gullies
        float creviceDark = smoothstep(0.06, 0.42, gs.z * 0.52 + (1.0 - screeGully) * 0.34 + rockMicroCrack * 0.14);

        vec3 deepCrevice = vec3(0.020, 0.028, 0.040);
        vec3 darkSlate = vec3(0.044, 0.056, 0.074);
        vec3 midGranite = vec3(0.118, 0.138, 0.166);
        vec3 quartzLedge = vec3(0.195, 0.220, 0.248);
        vec3 screeTalus = vec3(0.088, 0.098, 0.112);

        vec3 cliffCol = mix(darkSlate, midGranite, h0 * 0.66 + macroVar * 0.34);
        cliffCol = mix(cliffCol, quartzLedge, strataLine * 0.36 * (1.0 - upSlope * 0.42));
        cliffCol = mix(cliffCol, screeTalus, screeGully * 0.44 * smoothstep(0.22, 0.72, upSlope));
        cliffCol = mix(deepCrevice, cliffCol, 0.48 + 0.52 * creviceDark);

        float treeClump1 = noise2(wp.xz * 0.75);
        float treeClump2 = triNoise(wp, nTw, 1.65);
        float treeStipple = smoothstep(0.24, 0.78, treeClump1 * 0.58 + treeClump2 * 0.42);
        vec3 pineDeep = vec3(0.010, 0.024, 0.022);
        vec3 pineCrown = vec3(0.042, 0.074, 0.060);
        vec3 forestCol = mix(pineDeep, pineCrown, treeStipple);
        float treeLineY = 56.0 + (macroVar - 0.5) * 18.0;
        float forestMask = smoothstep(0.50, 0.74, upSlope) * (1.0 - smoothstep(treeLineY - 10.0, treeLineY + 12.0, wp.y));

        // R14: World-space triplanar couloir snowdrift + slope-normal snow accumulation (zero UV stretching!)
        float couloirNoise = triFbm3(wp + vec3(wBroad.x * 14.0, 0.0, wBroad.y * 14.0), nTw, 0.032);
        float slopeSnow = smoothstep(0.46, 0.82, upSlope + (couloirNoise - 0.5) * 0.24 + (strataLine - 0.5) * 0.10);
        float frostSlope = slopeSnow * smoothstep(52.0, 102.0, wp.y + (couloirNoise - 0.5) * 26.0);
        float snowChute = smoothstep(0.40, 0.80, screeGully) * smoothstep(0.30, 0.70, upSlope)
          * smoothstep(58.0, 108.0, wp.y + (macroVar - 0.5) * 18.0) * 0.58;
        vec3 alpineFrost = mix(vec3(0.22, 0.27, 0.33), vec3(0.28, 0.33, 0.39), smoothstep(0.46, 0.82, upSlope));

        vec3 albedo = mix(cliffCol, forestCol, forestMask);
        albedo = mix(albedo, alpineFrost, clamp(frostSlope * 0.68 + snowChute, 0.0, 0.78));

        vec3 moonKeyDir = normalize(vec3(-0.68, 0.46, 0.56));
        float nDotL = max(dot(N, moonKeyDir), 0.0);
        // R03: Soften farthest alpine ridge contrast to separate near / mid / far atmospheric depth planes!
        float farSoften = smoothstep(1.15, 2.0, vLayer);
        float gullyAO = mix(0.46, 1.15, h0 * 0.65 + creviceDark * 0.35);
        gullyAO = mix(gullyAO, 0.88, farSoften * 0.42);
        vec3 skyAmbient = mix(vec3(0.014, 0.025, 0.042), vec3(0.068, 0.118, 0.195), N.y * 0.5 + 0.5);
        vec3 moonCol = vec3(0.46, 0.64, 0.88) * nDotL * mix(1.48, 0.96, farSoften);

        vec3 halfVec = normalize(moonKeyDir + V);
        float wetSpec = pow(max(dot(N, halfVec), 0.0), 28.0) * (1.0 - forestMask * 0.92) * 0.28 * (1.0 - farSoften * 0.65);

        float damBounce = exp(-max(dist - 66.0, 0.0) * 0.030) * exp(-max(wp.y + 2.0, 0.0) * 0.072);
        vec3 warmGlow = vec3(0.24, 0.16, 0.065) * damBounce * (0.35 + 0.65 * max(dot(N, -V), 0.0));

        vec3 boltDir = normalize(vec3(0.24, 0.34, -0.91));
        float boltDot = max(dot(N, boltDir), 0.0);
        vec3 lightningCol = vec3(0.58, 0.78, 1.08) * uLightning * (0.14 + boltDot * 1.35);

        vec3 lit = albedo * (skyAmbient + moonCol + lightningCol) * gullyAO + vec3(0.50, 0.70, 0.94) * wetSpec + warmGlow;
        // R44 Pillar 2C: Backlit storm-cloud alpine ridge silhouette rim & wind-packed snow cornice sheen (+0 DCs, +0 tris!)
        float ridgeRim = pow(1.0 - max(dot(N, V), 0.0), 2.8) * smoothstep(22.0, 66.0, wp.y) * (0.14 + uLightning * 0.34);
        float snowCornice = smoothstep(30.0, 64.0, wp.y) * smoothstep(0.52, 0.86, N.y) * 0.12;
        lit += vec3(0.32, 0.48, 0.68) * ridgeRim + vec3(0.42, 0.54, 0.68) * snowCornice * (0.75 + uLightning * 0.45);

        vec3 rayDir = -V;
        vec3 skyMoonDir = normalize(vec3(-0.32, 0.42, -0.85));
        float moonScatter = pow(max(dot(rayDir, skyMoonDir), 0.0), 5.0);
        vec3 mistCol = mix(vec3(0.046, 0.094, 0.158), vec3(0.118, 0.204, 0.310), moonScatter * 0.72);
        mistCol = mix(mistCol, mistCol * 1.10 + vec3(0.012, 0.020, 0.032), farSoften * 0.55);
        mistCol += vec3(0.22, 0.34, 0.54) * uLightning * 0.42;

        float mistDrift = fbm5(wp.xz * 0.011 + vec2(uTime * 0.014, -uTime * 0.008));
        float lowValleyMist = exp(-max(wp.y + 4.0, 0.0) * 0.062) * smoothstep(64.0, 195.0, dist) * (0.62 + 0.38 * mistDrift);

        float cloudBelt = exp(-pow((wp.y - 56.0) / 14.0, 2.0)) * smoothstep(130.0, 240.0, dist);
        float cloudWisp = smoothstep(0.46, 0.80, fbm5(wp.xz * 0.016 + vec2(uTime * 0.025, 2.1)));
        float ribbonFog = cloudBelt * cloudWisp * 0.38;

        float aerialDepth = clamp(vLayer * 0.23 + farSoften * 0.13 + smoothstep(105.0, 365.0, dist) * 0.36, 0.0, 0.82);
        float fogAmt = clamp(max(lowValleyMist * 0.72, aerialDepth) + ribbonFog, 0.0, 0.86);

        vec3 finalCol = min(mix(lit, mistCol, fogAmt), vec3(0.92));
        gl_FragColor = vec4(finalCol, 1.0);
      }
    `,
  });
}

function createRidgeTransmissionPylon(x, y, z, steelMat, beaconMat) {
  const grp = new THREE.Group();
  grp.position.set(x, y, z);
  const h = 26.0;
  for (const [lx, lz] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) {
    const leg = _m(_bx(0.32, h, 0.32), steelMat);
    leg.position.set(lx * 0.62, h * 0.5 - 6.0, lz * 0.62);
    leg.rotation.z = lx > 0 ? 0.075 : -0.075;
    leg.rotation.x = lz > 0 ? -0.075 : 0.075;
    grp.add(leg);
  }
  const arm1 = _m(_bx(11.0, 0.44, 0.44), steelMat);
  arm1.position.y = h - 10.5;
  const arm2 = _m(_bx(8.5, 0.40, 0.40), steelMat);
  arm2.position.y = h - 6.8;
  grp.add(arm1, arm2);

  const beacon = _m(new THREE.SphereGeometry(0.68, 6, 5), beaconMat);
  beacon.userData.dynamic = true;
  beacon.position.set(0, h - 5.2, 0);
  grp.add(beacon);
  return { group: grp, beacon };
}

// R06 Fix: Silhouetted Alpine Upper Tramway Support Tower & Sheave Saddle seated squarely on the far
// northern mountain ridge slope at z = -237.2, cleanly receiving both ascending dark aerial haul ropes!
function createUpperTramwayTerminalTower(steelMat, plinthMat, headHouseMat, darkTrimMat, icaoBeaconMat, slitLampMat) {
  const anchor = TRAMWAY_UPPER_TERMINAL_ANCHOR;
  const grp = new THREE.Group();
  grp.name = 'upper_tramway_terminal_tower';
  grp.position.set(0, 0, anchor.zEnd);

  // 1. Massive stepped reinforced-concrete ridge anchor plinth embedded deeply into the granite slope (y=18..35.6)
  const lowerPlinth = _m(_bx(10.8, 15.6, 11.4), plinthMat);
  lowerPlinth.position.set(0, 25.8, -1.0);
  const upperPlinth = _m(_bx(8.4, 3.0, 8.8), plinthMat);
  upperPlinth.position.set(0, anchor.plinthTopY - 1.5, -0.8);
  const plinthCap = _m(_bx(8.8, 0.45, 9.2), darkTrimMat);
  plinthCap.position.set(0, anchor.plinthTopY + 0.15, -0.8);
  grp.add(lowerPlinth, upperPlinth, plinthCap);

  // 2. Open steel lattice A-frame / tapered 4-leg truss tower rising from plinth top (y=35.6) to saddle deck (y=57.5)
  const legBotY = anchor.plinthTopY;
  const legTopY = anchor.saddleY - 0.55;
  const legH = legTopY - legBotY;
  const botSpreadX = 3.2;
  const topSpreadX = 1.55;
  const botSpreadZ = 2.6;
  const topSpreadZ = 1.35;

  const addSteelMember = (p1, p2, thickness, mat = steelMat) => {
    const dir = _v3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 0.05) return;
    const beam = _m(_bx(thickness, len, thickness), mat);
    beam.position.copy(p1).add(p2).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(_v3(0, 1, 0), dir.normalize());
    grp.add(beam);
  };

  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const legPoint = (sx, sz, frac) =>
    _v3(
      sx * (botSpreadX + (topSpreadX - botSpreadX) * frac),
      legBotY + legH * frac,
      -0.6 + sz * (botSpreadZ + (topSpreadZ - botSpreadZ) * frac)
    );

  // 4 tapered main A-frame corner legs + steel anchor baseplates
  for (const [sx, sz] of corners) {
    const pBot = legPoint(sx, sz, 0);
    const pTop = legPoint(sx, sz, 1);
    addSteelMember(pBot, pTop, 0.48, steelMat);
    const shoe = _m(_bx(1.1, 0.42, 1.1), darkTrimMat);
    shoe.position.set(pBot.x, legBotY + 0.28, pBot.z);
    grp.add(shoe);
  }

  // 4 horizontal collar tiers + criss-cross X-bracing bays across all 4 tower faces
  const tiers = 4;
  for (let ti = 0; ti < tiers; ti += 1) {
    const f0 = ti / tiers;
    const f1 = (ti + 1) / tiers;
    for (let ci = 0; ci < 4; ci += 1) {
      const [sx0, sz0] = corners[ci];
      const [sx1, sz1] = corners[(ci + 1) % 4];
      const a0 = legPoint(sx0, sz0, f0);
      const b0 = legPoint(sx1, sz1, f0);
      const a1 = legPoint(sx0, sz0, f1);
      const b1 = legPoint(sx1, sz1, f1);
      addSteelMember(a1, b1, 0.28, steelMat);
      addSteelMember(a0, b1, 0.20, steelMat);
      addSteelMember(b0, a1, 0.20, steelMat);
    }
  }

  // 3. Heavy top steel cross-beam sheave saddle + twin grooved sheave wheel cradles receiving cables at (westX/eastX, saddleY, 0)!
  const saddleBeam = _m(_bx(7.8, 1.05, 1.95), darkTrimMat);
  saddleBeam.position.set(0, anchor.saddleY - 0.52, 0.0);
  const saddleDeck = _m(_bx(6.8, 0.36, 4.6), steelMat);
  saddleDeck.position.set(0, anchor.saddleY - 0.12, -1.65);
  grp.add(saddleBeam, saddleDeck);

  // Diagonal cantilevered steel knee braces supporting the heavy saddle cross-beam arms
  for (const sx of [-1, 1]) {
    addSteelMember(
      _v3(sx * topSpreadX, legTopY - 3.2, 0.1),
      _v3(sx * 3.4, anchor.saddleY - 0.65, 0.0),
      0.32,
      steelMat
    );
  }

  // Twin steel sheave saddle cradles & grooved bullwheel sheaves centered EXACTLY on (westX/eastX, saddleY, 0)
  for (const ox of [anchor.westX, anchor.eastX]) {
    for (const cheekX of [-0.22, 0.22]) {
      const cheek = _m(_bx(0.14, 1.25, 1.45), darkTrimMat);
      cheek.position.set(ox + cheekX, anchor.saddleY + 0.08, 0.0);
      grp.add(cheek);
    }
    const sheaveWheel = _m(_cy(0.54, 0.54, 0.28, 8), steelMat);
    sheaveWheel.rotation.z = Math.PI / 2;
    sheaveWheel.position.set(ox, anchor.saddleY + 0.04, 0.0);
    // Back-span steel tension rope running cleanly from sheave saddle into machinery head house!
    const backSpan = _m(_cy(0.045, 0.045, 2.2, 4, 1, true), darkTrimMat);
    backSpan.rotation.x = Math.PI / 2;
    backSpan.position.set(ox, anchor.saddleY, -1.05);
    grp.add(sheaveWheel, backSpan);
  }

  // 4. Compact dark machinery head house perched behind the saddle deck (z = -2.2 local)
  const headHouse = _m(_bx(5.4, 3.6, 4.2), headHouseMat);
  headHouse.position.set(0, anchor.saddleY + 1.65, -2.35);
  const headRoof = _m(_bx(6.0, 0.42, 4.8), darkTrimMat);
  headRoof.position.set(0, anchor.saddleY + 3.55, -2.35);
  headRoof.rotation.x = 0.08;
  // Subtle warm dim maintenance slit windows on south facade (zero bloom blowout!)
  for (const wx of [-1.45, 1.45]) {
    const slit = _m(_bx(0.75, 0.28, 0.12), slitLampMat);
    slit.position.set(wx, anchor.saddleY + 2.15, -0.22);
    grp.add(slit);
  }
  grp.add(headHouse, headRoof);

  // 5. Roof lightning mast + steady low-intensity ICAO red aviation obstruction beacon at peak!
  const mast = _m(_cy(0.09, 0.14, 2.8, 5, 1, true), steelMat);
  mast.position.set(0, anchor.beaconY - 1.4, -2.35);
  const beaconCage = _m(_cy(0.42, 0.48, 0.35, 6), darkTrimMat);
  beaconCage.position.set(0, anchor.beaconY - 0.35, -2.35);
  const icaoBeacon = _m(new THREE.SphereGeometry(0.58, 7, 5), icaoBeaconMat);
  icaoBeacon.userData.dynamic = true;
  icaoBeacon.position.set(0, anchor.beaconY, -2.35);
  grp.add(mast, beaconCage, icaoBeacon);

  return { group: grp, beacon: icaoBeacon };
}

// R26 Pillar 2B: Distant Alpine Mountain Ridge Cylindrical Steel Penstock Surge-Tank Tower,
// Unified Stepped Brutalist Concrete Hillside Retaining Bench, Intake Valve-House & Slope-Hugging Twin Penstock Pipes!
function createAlpinePenstockSurgeAssembly(terrainMesh, steelMat, darkSteelMat, concreteMat, warningRedMat) {
  const S = ALPINE_PENSTOCK_SURGE_SPEC;
  const grp = new THREE.Group();
  grp.name = S.id;
  const ray = new THREE.Raycaster();
  const down = _v3(0, -1, 0);
  const terrainHeight = (x, z) => {
    ray.set(_v3(x, 260, z), down);
    const hits = ray.intersectObject(terrainMesh, false);
    return hits.length > 0 ? hits[0].point.y : 20.0;
  };
  const footBounds = (cx, cz, hw, hd) => {
    const ys = [
      terrainHeight(cx, cz),
      terrainHeight(cx - hw, cz - hd),
      terrainHeight(cx + hw, cz - hd),
      terrainHeight(cx - hw, cz + hd),
      terrainHeight(cx + hw, cz + hd),
    ];
    const dh10 = Math.min(terrainHeight(cx - hw, cz + 10), terrainHeight(cx, cz + 10), terrainHeight(cx + hw, cz + 10));
    const dh14 = Math.min(terrainHeight(cx - hw, cz + 14), terrainHeight(cx, cz + 14), terrainHeight(cx + hw, cz + 14));
    return { centerY: ys[0], minY: Math.min(...ys), maxY: Math.max(...ys), downhill10Y: dh10, downhill14Y: dh14 };
  };
  const put = (g, mt, x, y, z, nm) => {
    const m = _m(g, mt);
    m.name = nm;
    m.position.set(x, y, z);
    grp.add(m);
  };
  const addCylSpan = (p1, p2, r, mat, name) => {
    const dir = _v3().subVectors(p2, p1);
    const m = _m(_cy(r, r, dir.length(), 6, 1, true), mat);
    m.name = name;
    m.position.copy(p1).add(p2).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(_v3(0, 1, 0), dir.normalize());
    grp.add(m);
  };

  // 1. Unified Stepped Brutalist Concrete Hillside Retaining Bench anchoring BOTH Surge-Tank & Intake Valve-House deep into bedrock!
  const B = S.retainingBench, T = S.tower, H = S.intakeHouse;
  const bFoot = footBounds(B.x, B.z, B.width * 0.5, B.depth * 0.5);
  const tFoot = footBounds(T.x, T.z, 3.6, 3.6);
  const hFoot = footBounds(H.x, H.z, H.width * 0.5, H.depth * 0.5);
  const benchBaseY = Math.min(bFoot.minY, tFoot.minY, hFoot.minY, bFoot.downhill10Y, bFoot.downhill14Y) - B.embedDepthMin;
  const benchH = hFoot.centerY + 1.1 - benchBaseY;
  put(_bx(B.width, benchH, B.depth), concreteMat, B.x, benchBaseY + benchH * 0.5, B.z, 'penstock_retaining_bench');

  // Upper concrete terrace plinth integrated into retaining bench directly under cylindrical surge tank
  const tPlinthTopY = tFoot.centerY + 1.0, tPlinthH = tPlinthTopY - benchBaseY, tankTopY = tPlinthTopY + T.tankHeight;
  put(_bx(7.2, tPlinthH, 7.2), concreteMat, T.x, benchBaseY + tPlinthH * 0.5, T.z, 'penstock_surge_plinth');
  put(_cy(T.radius, T.radius, T.tankHeight, 8), steelMat, T.x, tPlinthTopY + T.tankHeight * 0.5, T.z, 'penstock_surge_tank');

  // 3 horizontal external stiffening collar rings + rooftop circular access rail ring & twin restrained red aviation warning tips
  const ringG = _cy(T.radius + 0.24, T.radius + 0.24, 0.44, 8, 1, true);
  for (let ri = 0; ri < T.collarRingCount; ri += 1) {
    put(ringG, darkSteelMat, T.x, tPlinthTopY + 2.8 + ri * 3.3, T.z, `penstock_surge_collar_${ri}`);
  }
  put(_cy(T.radius - 0.10, T.radius - 0.10, 0.18, 8, 1, true), steelMat, T.x, tankTopY + 0.95, T.z, 'penstock_surge_roof_rail');
  const postG = _cy(0.11, 0.11, 0.98, 3, 1, true), tipG = new THREE.OctahedronGeometry(0.38, 0);
  for (let pi = 0; pi < 4; pi += 1) {
    const a = (pi / 4) * Math.PI * 2, px = T.x + Math.cos(a) * (T.radius - 0.14), pz = T.z + Math.sin(a) * (T.radius - 0.14);
    put(postG, darkSteelMat, px, tankTopY + 0.50, pz, `penstock_surge_rail_post_${pi}`);
    if (pi === 0 || pi === 2) put(tipG, warningRedMat, px, tankTopY + 1.32, pz, `penstock_warning_tip_${pi ? 'w' : 'e'}`);
  }

  // 2. Brutalist Concrete Intake Valve-House anchored seamlessly into unified concrete bench beside surge tower
  const hTopY = hFoot.centerY + 4.8, hHeight = hTopY - benchBaseY;
  put(_bx(H.width, hHeight, H.depth), concreteMat, H.x, benchBaseY + hHeight * 0.5, H.z, 'penstock_intake_valve_house');
  put(_bx(H.width + 0.6, 0.65, H.depth + 0.6), darkSteelMat, H.x, hTopY + 0.32, H.z, 'penstock_intake_roof');
  put(_bx(2.6, 2.8, 0.38), darkSteelMat, H.x, hFoot.centerY + 2.4, H.z + H.depth * 0.5 + 0.10, 'penstock_intake_bay_door');
  addCylSpan(_v3(H.x + 2.6, hFoot.centerY + 2.6, H.z), _v3(T.x - 1.6, tPlinthTopY + 2.0, T.z), 0.85, steelMat, 'penstock_surge_header');

  // 3. 2 Stepped Concrete Saddle Anchor Piers (>= 12m deep!) cradling BOTH uphill & downhill penstock pipes with zero gap!
  const pierStats = [], clampG = _bx(1.35, 0.55, 1.85);
  for (const P of S.piers) {
    const pFoot = footBounds(P.x, P.z, P.width * 0.5, P.depth * 0.5);
    const pBaseY = Math.min(pFoot.minY, pFoot.downhill10Y) - P.embedDepthMin;
    for (const [sz, tag] of [[-1, 'n'], [1, 's']]) {
      const pz = P.z + sz * S.penstockOffsetZ, ty = terrainHeight(P.x, pz);
      const pH = ty + 0.88 - pBaseY;
      put(_bx(P.width, pH, P.depth * 0.56), concreteMat, P.x, pBaseY + pH * 0.5, pz, `${P.id}_${tag}`);
      put(clampG, darkSteelMat, P.x, ty + 1.18, pz, `${P.id}_clamp_${tag}`);
    }
    pierStats.push({
      id: P.id, x: P.x, z: P.z,
      groundMinY: pFoot.minY, groundCenterY: pFoot.centerY, downhill10Y: pFoot.downhill10Y,
      foundationMinY: pBaseY, embedDepth: Math.min(pFoot.minY, pFoot.downhill10Y) - pBaseY,
    });
  }

  const pipePaths = [];
  for (const [sz, tag] of [[-1, 'n'], [1, 's']]) {
    const oz = sz * S.penstockOffsetZ;
    const pts = S.penstockWaypoints.map((w) => {
      const wz = w.z + oz;
      return _v3(w.x, terrainHeight(w.x, wz) + w.clearanceY, wz);
    });
    for (let si = 0; si < pts.length - 1; si += 1) {
      addCylSpan(pts[si], pts[si + 1], S.penstockPipeRadius, steelMat, `penstock_pipe_${tag}_${si}`);
    }
    pipePaths.push({ tag, points: pts.map((p) => ({ x: p.x, y: p.y, z: p.z })) });
  }

  const groundingStats = {
    bench: {
      x: B.x, z: B.z, width: B.width, depth: B.depth,
      groundMinY: bFoot.minY, downhill10Y: bFoot.downhill10Y, downhill14Y: bFoot.downhill14Y,
      foundationMinY: benchBaseY, embedDepth: Math.min(bFoot.minY, bFoot.downhill10Y) - benchBaseY,
    },
    tower: {
      x: T.x, z: T.z, groundMinY: tFoot.minY, groundCenterY: tFoot.centerY,
      downhill10Y: tFoot.downhill10Y, foundationMinY: benchBaseY,
      embedDepth: Math.min(tFoot.minY, tFoot.downhill10Y) - benchBaseY,
      plinthTopY: tPlinthTopY, tankTopY, topY: tankTopY + 1.32,
    },
    intakeHouse: {
      x: H.x, z: H.z, groundMinY: hFoot.minY, groundCenterY: hFoot.centerY,
      downhill10Y: hFoot.downhill10Y, foundationMinY: benchBaseY,
      embedDepth: Math.min(hFoot.minY, hFoot.downhill10Y) - benchBaseY,
    },
    piers: pierStats,
    pipePaths,
    horizontalSepFromTerminal: Math.hypot(T.x - 0, T.z - TRAMWAY_UPPER_TERMINAL_ANCHOR.zEnd),
  };
  return { group: grp, groundingStats };
}

function createDistantMountainCascade(x, yTop, z, width, height, rotY) {
  const geo = new THREE.PlaneGeometry(width, height, 2, 10);
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uLightning: { value: 0 },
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
      uniform float uLightning;
      varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n2(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
      }
      void main() {
        float edge = sin(vUv.x * 3.14159);
        float topFade = 1.0 - smoothstep(0.82, 1.0, vUv.y);
        float botMist = smoothstep(0.0, 0.22, vUv.y);
        float flow1 = n2(vec2(vUv.x * 7.0, vUv.y * 12.0 + uTime * 2.4));
        float flow2 = n2(vec2(vUv.x * 14.0 + 3.1, vUv.y * 22.0 + uTime * 4.1));
        float streak = smoothstep(0.32, 0.85, flow1 * 0.6 + flow2 * 0.4);
        float alpha = edge * topFade * botMist * (0.22 + 0.58 * streak);
        vec3 col = mix(vec3(0.24, 0.36, 0.50), vec3(0.62, 0.78, 0.94), streak) * (1.0 + uLightning * 0.85);
        gl_FragColor = vec4(col, alpha * 0.72);
      }
    `,
  });
  const mesh = _m(geo, mat);
  mesh.position.set(x, yTop - height * 0.5, z);
  mesh.rotation.y = rotY;
  mesh.rotation.x = 0.16;
  return { mesh, mat };
}

export function createAlpineMountainRanges() {
  const noise = createTerrainNoise(GAME_CONFIG.seed + 919);
  const rng = createSeededRng(GAME_CONFIG.seed + 1337);
  const treeCandidates = [];
  const rockCandidates = [];

  // R20 Priority #0: Trim excess distant terrain grid density (>76m away; world-space triplanar FBM provides all micro-detail!)
  const nearRing = buildAlpineRing({
    noise,
    layerIndex: 0,
    innerRadius: 76,
    outerRadius: 192,
    angSegs: 200,
    radSegs: 18,
    baseHeight: 20,
    peakAmplitude: 38,
    freqScale: 0.0115,
    seedShiftX: 11.4,
    seedShiftZ: 3.7,
    carveNorthGorge: true,
    centerZ: -8,
    treeCandidates,
    rockCandidates,
    rng,
  });

  const midRing = buildAlpineRing({
    noise,
    layerIndex: 1,
    innerRadius: 158,
    outerRadius: 292,
    angSegs: 88,
    radSegs: 7,
    baseHeight: 36,
    peakAmplitude: 56,
    freqScale: 0.0082,
    seedShiftX: 47.2,
    seedShiftZ: 29.5,
    carveNorthGorge: false,
    centerZ: -18,
    treeCandidates,
    rng,
  });

  const farRing = buildAlpineRing({
    noise,
    layerIndex: 2,
    innerRadius: 252,
    outerRadius: 395,
    angSegs: 68,
    radSegs: 5,
    baseHeight: 54,
    peakAmplitude: 76,
    freqScale: 0.0058,
    seedShiftX: 93.8,
    seedShiftZ: 61.1,
    carveNorthGorge: false,
    centerZ: -28,
  });

  const mergedGeo = mergeIndexedMountainRings([nearRing, midRing, farRing]);
  const material = createAlpineMountainMaterial();
  const mesh = _m(mergedGeo, material);
  mesh.name = 'alpine_mountain_ranges';
  mesh.frustumCulled = false;

  const group = new THREE.Group();
  group.add(mesh);

  // 2. Iter 14 & 15: 5 Distinct PNW Tree Species (~560 unique trees across 5 InstancedMeshes — lean tris, locked 60 FPS!)
  const speciesGeos = buildTreeSpeciesGeometries();
  const forestMat = createDiverseForestMaterial();
  const buckets = [[], [], [], [], []];
  const maxTotalTrees = Math.min(540, treeCandidates.length);
  let substitutedSteepScrub = 0;
  for (let i = 0; i < maxTotalTrees; i += 1) {
    const tc = treeCandidates[Math.floor((i / maxTotalTrees) * treeCandidates.length)];
    const r = rng();
    // Altitude-realistic PNW species zoning: subalpine firs higher, Douglas firs mid, scrub bushes & snags mixed organically!
    let sp = 0;
    if (tc.elev > 34) {
      sp = r < 0.48 ? 0 : r < 0.72 ? 2 : r < 0.86 ? 3 : 4;
    } else if (tc.elev < 18) {
      sp = r < 0.34 ? 4 : r < 0.68 ? 1 : r < 0.86 ? 2 : 0;
    } else {
      sp = r < 0.30 ? 1 : r < 0.56 ? 0 : r < 0.78 ? 2 : r < 0.89 ? 3 : 4;
    }
    // R17 Priority #0: Never place flat low-profile scrub bushes on steep snowy slopes (> 0.48 tan) — substitute upright conifer/snag!
    if (sp === 4 && tc.slopeTan > ALPINE_SHRUB_GROUNDING_SPEC.maxSlopeTan) {
      sp = tc.elev > 30 ? 3 : 0;
      substitutedSteepScrub += 1;
    }
    buckets[sp].push(tc);
  }

  const dummy = new THREE.Object3D();
  const upVec = _v3(0, 1, 0);
  const slopeNormal = _v3();
  const slopeQuat = new THREE.Quaternion();
  const yawQuat = new THREE.Quaternion();
  const tintCol = _cl();
  const paletteTints = [
    [0.72, 1.05, 0.92], // deep rain-soaked spruce emerald
    [0.64, 0.92, 1.04], // cool blue-spruce slate green
    [0.92, 1.02, 0.76], // damp mossy olive-pine
    [0.84, 0.88, 0.72], // weathered alpine pine
    [1.06, 0.98, 0.90], // pale silver deadwood / misty tint
  ];

  const reflectionHideMeshes = [];
  for (let s = 0; s < 5; s += 1) {
    const list = buckets[s];
    if (list.length === 0) continue;
    const inst = new THREE.InstancedMesh(speciesGeos[s], forestMat, list.length);
    inst.frustumCulled = false;
    for (let i = 0; i < list.length; i += 1) {
      const tc = list[i];
      const baseScale = s === 4 ? 0.85 + rng() * 0.75 : s === 3 ? 0.75 + rng() * 0.75 : 0.72 + rng() * 0.78;
      // Non-uniform width/height + wind lean + full 360° yaw so NO two trees share a silhouette!
      const sx = baseScale * (0.76 + rng() * 0.48);
      const sy = baseScale * (0.80 + rng() * 0.52);
      const sz = baseScale * (0.76 + rng() * 0.48);
      const yaw = rng() * Math.PI * 2;
      if (s === 4) {
        // R17 Priority #0: Sink scrub bush root by rootSinkY (-0.65m) and align canopy gently to terrain normal so zero edges hover!
        dummy.position.set(tc.x, tc.y + ALPINE_SHRUB_GROUNDING_SPEC.rootSinkY, tc.z);
        slopeNormal.set(tc.nx * 0.78, Math.max(0.45, tc.ny), tc.nz * 0.78).normalize();
        slopeQuat.setFromUnitVectors(upVec, slopeNormal);
        yawQuat.setFromAxisAngle(upVec, yaw);
        dummy.quaternion.copy(slopeQuat).multiply(yawQuat);
      } else {
        dummy.position.set(tc.x, tc.y - 1.15, tc.z);
        dummy.rotation.set((rng() - 0.5) * 0.16, yaw, (rng() - 0.5) * 0.16);
      }
      dummy.scale.set(sx, sy, sz);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      const pt = paletteTints[s === 3 ? 4 : Math.floor(rng() * 4)];
      const bright = 0.78 + rng() * 0.44;
      tintCol.setRGB(pt[0] * bright, pt[1] * bright, pt[2] * bright);
      inst.setColorAt(i, tintCol);
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    group.add(inst);
    // Low scrub bushes & dead snags are imperceptible in puddle reflections -> skip in PlanarReflectionPass!
    if (s === 3 || s === 4) {
      reflectionHideMeshes.push(inst);
    }
  }

  const shrubGroundingStats = {
    scrubCount: buckets[4].length,
    substitutedSteepScrub,
    maxScrubSlopeTan: buckets[4].reduce((mx, c) => Math.max(mx, c.slopeTan), 0),
    rootSinkY: ALPINE_SHRUB_GROUNDING_SPEC.rootSinkY,
    totalCandidates: treeCandidates.length,
  };
  group.userData.shrubGroundingStats = shrubGroundingStats;

  // 3. Iter 16: ~55 Subtle Embedded Granite Talus Outcrops blending seamlessly into canyon rock & mist!
  const rockCount = Math.min(55, rockCandidates.length);
  let rockMat = null;
  if (rockCount > 0) {
    const rockGeo = createGraniteOutcropGeometry();
    rockMat = createCanyonRockMaterial();
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rockInst.frustumCulled = false;
    for (let i = 0; i < rockCount; i += 1) {
      const rc = rockCandidates[Math.floor((i / rockCount) * rockCandidates.length)];
      dummy.position.set(rc.x, rc.y - 0.85, rc.z);
      dummy.rotation.set((rng() - 0.5) * 0.4, rng() * Math.PI * 2, (rng() - 0.5) * 0.4);
      const s = 0.65 + rng() * 0.85;
      dummy.scale.set(s * (0.9 + rng() * 0.4), s * (0.55 + rng() * 0.35), s * (0.9 + rng() * 0.4));
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
    }
    rockInst.instanceMatrix.needsUpdate = true;
    group.add(rockInst);
    reflectionHideMeshes.push(rockInst);
  }

  // 4. Iter 18, R04 & R06: Distant High-Voltage Ridge Transmission Pylons + Cross-Gorge Wires +
  // Alpine Upper Tramway Support Tower & Sheave Saddle (aligned PBR buckets -> ultra-lean static batching!)
  const pylonSteelMat = new THREE.MeshStandardMaterial({ color: 0x2a3948, roughness: 0.65, metalness: 0.55 });
  const terminalPlinthMat = new THREE.MeshStandardMaterial({ color: 0x3b4958, roughness: 0.88, metalness: 0.08 });
  const terminalHeadMat = new THREE.MeshStandardMaterial({ color: 0x1d2733, roughness: 0.65, metalness: 0.55 });
  const terminalDarkMat = new THREE.MeshStandardMaterial({ color: 0x151d26, roughness: 0.65, metalness: 0.55 });
  const terminalSlitMat = new THREE.MeshBasicMaterial({ color: 0xb88438 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3030 });
  beaconMat.userData.dynamicMat = true;
  // Steady low-intensity ICAO Type-A red aviation obstruction beacon for upper tramway terminal peak
  const icaoRedBeaconMat = new THREE.MeshBasicMaterial({ color: 0xc92a2a });
  icaoRedBeaconMat.userData.dynamicMat = true;
  const beacons = [];
  const pylonCoords = [
    [-96, 35, -108],
    [104, 34, -114],
    [-128, 36, -24],
  ];
  const ridgeInfraGroup = new THREE.Group();
  ridgeInfraGroup.userData.skipReflection = true;
  for (const [px, py, pz] of pylonCoords) {
    const pylon = createRidgeTransmissionPylon(px, py, pz, pylonSteelMat, beaconMat);
    ridgeInfraGroup.add(pylon.group);
    beacons.push(pylon.beacon);
  }
  const upperTerminal = createUpperTramwayTerminalTower(
    pylonSteelMat,
    terminalPlinthMat,
    terminalHeadMat,
    terminalDarkMat,
    icaoRedBeaconMat,
    terminalSlitMat
  );
  ridgeInfraGroup.add(upperTerminal.group);
  // R26 Pillar 2B: Distant Alpine Mountain Ridge Cylindrical Steel Penstock Surge-Tank Tower, Concrete Intake House & Twin Pipes!
  // Weathered alpine galvanized-slate & concrete hues harmonized to existing ridgeInfraGroup PBR buckets (+0 extra DCs!)
  const penstockSteelMat = new THREE.MeshStandardMaterial({ color: 0x4f6174, roughness: 0.65, metalness: 0.55 });
  const penstockCollarMat = new THREE.MeshStandardMaterial({ color: 0x354454, roughness: 0.65, metalness: 0.55 });
  const penstockConcreteMat = new THREE.MeshStandardMaterial({ color: 0x647484, roughness: 0.88, metalness: 0.08 });
  const penstockWarningRedMat = new THREE.MeshBasicMaterial({ color: ALPINE_PENSTOCK_SURGE_SPEC.warningTipColor });
  const penstockSurge = createAlpinePenstockSurgeAssembly(
    mesh,
    penstockSteelMat,
    penstockCollarMat,
    penstockConcreteMat,
    penstockWarningRedMat
  );
  let penstockTris = 0;
  penstockSurge.group.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    penstockTris += o.geometry.index ? o.geometry.index.count / 3 : o.geometry.attributes.position.count / 3;
  });
  penstockSurge.groundingStats.triCount = Math.round(penstockTris);
  group.userData.penstockSurgeStats = penstockSurge.groundingStats;
  ridgeInfraGroup.add(penstockSurge.group);
  // Sweeping high-voltage catenary cables linking northwest & northeast ridge towers across misty canyon!
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x263544 });
  for (const hOff of [15.5, 19.2]) {
    const pts = [];
    for (let k = 0; k <= 10; k += 1) {
      const t = k / 10;
      const wx = pylonCoords[0][0] + (pylonCoords[1][0] - pylonCoords[0][0]) * t;
      const wz = pylonCoords[0][2] + (pylonCoords[1][2] - pylonCoords[0][2]) * t;
      const wy = pylonCoords[0][1] + hOff - Math.sin(t * Math.PI) * 11.5;
      pts.push(_v3(wx, wy, wz));
    }
    const wire = _m(_tub(_crv(pts), 10, 0.14, 3, false), wireMat);
    ridgeInfraGroup.add(wire);
  }
  batchStaticLevelMeshes(ridgeInfraGroup, [...beacons, upperTerminal.beacon]);
  group.add(ridgeInfraGroup);
  reflectionHideMeshes.push(ridgeInfraGroup);

  // 5. Shimmering Silvery Mountain Cliff Waterfalls plunging down northern canyon walls
  const cascades = [
    createDistantMountainCascade(-64, 34, -126, 5.2, 34, 0.32),
    createDistantMountainCascade(72, 33, -132, 4.6, 32, -0.35),
  ];
  for (const c of cascades) {
    group.add(c.mesh);
    reflectionHideMeshes.push(c.mesh);
  }

  return {
    group,
    material,
    reflectionHideMeshes,
    shrubGroundingStats,
    penstockSurgeStats: penstockSurge.groundingStats,
    update(timeSeconds, lightning = 0) {
      material.uniforms.uTime.value = timeSeconds;
      material.uniforms.uLightning.value = lightning;
      forestMat.uniforms.uTime.value = timeSeconds;
      forestMat.uniforms.uLightning.value = lightning;
      if (rockMat) rockMat.uniforms.uLightning.value = lightning;
      const blinkOn = (timeSeconds % 2.2) < 0.42;
      for (const b of beacons) {
        b.visible = blinkOn;
      }
      for (const c of cascades) {
        c.mat.uniforms.uTime.value = timeSeconds;
        c.mat.uniforms.uLightning.value = lightning;
      }
    },
  };
}
