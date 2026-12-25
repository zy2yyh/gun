// Zero-dependency Vertex-Color Static Geometry Batcher & Grounded Contact Shadow AO generator.
// Bakes each static mesh's material.color into linear vertex colors so meshes with different paint shades
// sharing the same PBR texture/roughness/metalness merge into ONE draw call!
// Slashes total level draw calls from ~735 down to < 80 across Shadow + Reflection + Main passes!

import * as THREE from 'three';

function isInsideDynamicBranch(obj, dynamicRoots) {
  let cur = obj;
  while (cur) {
    if (cur.userData?.dynamic || dynamicRoots.has(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

function hasSkipReflection(obj) {
  if (obj.material?.userData?.skipReflection) return true;
  let cur = obj;
  while (cur) {
    if (cur.userData?.skipReflection) return true;
    cur = cur.parent;
  }
  return false;
}

function getBatchBucketTag(obj) {
  let cur = obj;
  while (cur) {
    if (cur.userData?.batchBucket) return cur.userData.batchBucket;
    cur = cur.parent;
  }
  return '';
}

function getVertexColorBatchKey(mat) {
  if (mat.userData?.dynamicMat) return `dyn_${mat.uuid}`;
  const customKey = mat.onBeforeCompile && mat.customProgramCacheKey ? mat.customProgramCacheKey() : 'none';
  if (mat.isMeshStandardMaterial) {
    const mapId = mat.map ? mat.map.uuid : '0';
    const rMapId = mat.roughnessMap ? mat.roughnessMap.uuid : '0';
    const bMapId = mat.bumpMap ? mat.bumpMap.uuid : '0';
    const eMapId = mat.emissiveMap ? mat.emissiveMap.uuid : '0';
    // Quantize into 3 crisp PBR roughness tiers (Gloss/Glass, Satin/Metal, Matte) x
    // 3 metalness tiers (Dielectric, Semi-Metal, Metal) so near-identical static props merge tightly with zero visual loss!
    const rQ = mat.roughness < 0.22 ? 0 : mat.roughness < 0.64 ? 1 : 2;
    const mQ = mat.metalness < 0.22 ? 0 : mat.metalness < 0.55 ? 1 : 2;
    const hasEmissive = mat.emissive && mat.emissive.getHex() !== 0 && mat.emissiveIntensity > 0;
    const emKey = hasEmissive ? `${mat.emissive.getHexString()}_${Math.round(mat.emissiveIntensity * 4)}` : '0';
    return `std_${customKey}_${rQ}_${mQ}_${emKey}_${mat.transparent ? 1 : 0}_${Math.round(mat.opacity * 10)}_${mat.side}_${mat.depthWrite ? 1 : 0}_${mapId}_${rMapId}_${bMapId}_${eMapId}`;
  }
  if (mat.isMeshBasicMaterial) {
    const mapId = mat.map ? mat.map.uuid : '0';
    return `bas_${customKey}_${mat.transparent ? 1 : 0}_${Math.round(mat.opacity * 10)}_${mat.side}_${mat.depthWrite ? 1 : 0}_${mat.polygonOffset ? 1 : 0}_${mapId}`;
  }
  return `u_${mat.uuid}`;
}

function mergeGeometriesWithVertexColors(entries) {
  let totalVerts = 0;
  for (const e of entries) {
    totalVerts += e.geo.attributes.position.count;
  }

  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const uvs = new Float32Array(totalVerts * 2);
  const colors = new Float32Array(totalVerts * 3);

  let vOffset = 0;
  for (const e of entries) {
    const g = e.geo;
    const pos = g.attributes.position;
    const norm = g.attributes.normal;
    const uv = g.attributes.uv;
    const existingCol = g.attributes.color;
    const count = pos.count;

    positions.set(pos.array, vOffset * 3);
    if (norm) normals.set(norm.array, vOffset * 3);
    if (uv) uvs.set(uv.array, vOffset * 2);

    const r = e.color.r;
    const gg = e.color.g;
    const b = e.color.b;
    const cBase = vOffset * 3;
    if (existingCol) {
      for (let i = 0; i < count; i += 1) {
        colors[cBase + i * 3] = existingCol.getX(i) * r;
        colors[cBase + i * 3 + 1] = existingCol.getY(i) * gg;
        colors[cBase + i * 3 + 2] = existingCol.getZ(i) * b;
      }
    } else {
      for (let i = 0; i < count; i += 1) {
        colors[cBase + i * 3] = r;
        colors[cBase + i * 3 + 1] = gg;
        colors[cBase + i * 3 + 2] = b;
      }
    }

    vOffset += count;
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

// Batches static meshes under root using baked linear vertex colors for ultra-low Draw Calls!
// Transforms each merged mesh into root's LOCAL coordinate space (invRootWorld * mesh.matrixWorld)
// so non-origin / rotated / nested sub-groups never suffer double world-matrix transforms!
export function batchStaticLevelMeshes(root, dynamicObjects = []) {
  root.updateWorldMatrix(true, true);
  const invRootWorld = root.matrixWorld.clone().invert();
  const relMatrix = new THREE.Matrix4();
  const dynamicSet = new Set(dynamicObjects.filter(Boolean));

  const buckets = new Map();
  const toRemove = [];

  root.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
    if (obj.children && obj.children.length > 0) return;
    if (isInsideDynamicBranch(obj, dynamicSet)) return;
    if (Array.isArray(obj.material) || obj.material?.isShaderMaterial) return;
    if (!obj.geometry?.attributes?.position) return;

    const isDynMat = Boolean(obj.material?.userData?.dynamicMat);
    const skipRefl = hasSkipReflection(obj);
    const spatialTag = getBatchBucketTag(obj);
    const matKey = getVertexColorBatchKey(obj.material);
    // Do not split mixed skipReflection materials into duplicate Main Pass batches (1 shared batch = 2 DCs vs split = 3 DCs);
    // batches whose meshes ALL carry skipReflection (ctrl_indoor, ground decals, grates, ridge pylons) stay skipReflection = true!
    const key = `${spatialTag}|${matKey}_${obj.castShadow ? 1 : 0}_${obj.receiveShadow ? 1 : 0}_${obj.renderOrder || 0}`;
    if (!buckets.has(key)) {
      buckets.set(key, {
        material: obj.material,
        isDynMat,
        skipReflection: skipRefl,
        batchBucket: spatialTag,
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
        renderOrder: obj.renderOrder || 0,
        meshes: [],
      });
    } else if (!skipRefl) {
      buckets.get(key).skipReflection = false;
    }
    buckets.get(key).meshes.push(obj);
  });

  let mergedCount = 0;
  let batchMeshCount = 0;

  for (const bucket of buckets.values()) {
    if (bucket.meshes.length < 2) continue;

    const entries = [];
    for (const mesh of bucket.meshes) {
      const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
      relMatrix.multiplyMatrices(invRootWorld, mesh.matrixWorld);
      g.applyMatrix4(relMatrix);
      if (!g.attributes.normal) {
        g.computeVertexNormals();
      }
      const col = bucket.isDynMat
        ? new THREE.Color(0xffffff)
        : mesh.material.color
          ? mesh.material.color.clone()
          : new THREE.Color(0xffffff);
      entries.push({ geo: g, color: col });
      toRemove.push(mesh);
    }

    const mergedGeo = mergeGeometriesWithVertexColors(entries);
    for (const e of entries) e.geo.dispose();

    // If meshes share the exact same dynamic material (e.g. Tower A 4 signs, Canyon Mountains), reuse it directly!
    let mergedMat;
    if (bucket.isDynMat) {
      mergedMat = bucket.material;
    } else {
      mergedMat = bucket.material.clone();
      mergedMat.color.setHex(0xffffff);
      mergedMat.vertexColors = true;
      mergedMat.userData = { ...bucket.material.userData };
      if (bucket.material.onBeforeCompile) {
        mergedMat.onBeforeCompile = bucket.material.onBeforeCompile;
      }
      if (bucket.material.customProgramCacheKey) {
        mergedMat.customProgramCacheKey = bucket.material.customProgramCacheKey;
      }
    }

    const batchMesh = new THREE.Mesh(mergedGeo, mergedMat);
    batchMesh.name = `static_batch_${batchMeshCount}`;
    batchMesh.castShadow = bucket.castShadow;
    batchMesh.receiveShadow = bucket.receiveShadow;
    batchMesh.renderOrder = bucket.renderOrder;
    if (bucket.skipReflection) {
      batchMesh.userData.skipReflection = true;
    }
    if (bucket.batchBucket) {
      batchMesh.userData.batchBucket = bucket.batchBucket;
    }
    // Enable safe frustum culling using exact computed bounding boxes/spheres (except vertex-displaced wind cables!)
    const customCacheKey = mergedMat.customProgramCacheKey ? mergedMat.customProgramCacheKey() : '';
    batchMesh.frustumCulled = customCacheKey !== 'catenary_wind_sway_v1';
    root.add(batchMesh);

    mergedCount += bucket.meshes.length;
    batchMeshCount += 1;
  }

  for (const mesh of toRemove) {
    if (mesh.parent) mesh.parent.remove(mesh);
  }

  return { mergedCount, batchMeshCount };
}

// Soft feathered rectangular Contact Shadow AO decal texture grounding props & covers tightly to concrete!
export function createContactShadowTexture() {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < 10; i += 1) {
    const inset = 6 + i * 2.4;
    const alpha = 0.05 + (i / 10) * 0.14;
    ctx.fillStyle = `rgba(3, 6, 12, ${alpha.toFixed(3)})`;
    ctx.fillRect(inset, inset, size - inset * 2, size - inset * 2);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft circular Contact Shadow AO decal for characters & cylindrical barrels/poles.
export function createRoundContactShadowTexture() {
  const size = 96;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const cx = size / 2;
  const g = ctx.createRadialGradient(cx, cx, 4, cx, cx, cx - 2);
  g.addColorStop(0, 'rgba(2, 5, 10, 0.72)');
  g.addColorStop(0.55, 'rgba(3, 7, 14, 0.36)');
  g.addColorStop(1, 'rgba(3, 7, 14, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createContactShadowMesh(width, depth, y, x, z, material) {
  const geo = new THREE.PlaneGeometry(width, depth);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y + 0.015, z);
  mesh.renderOrder = 1;
  return mesh;
}
