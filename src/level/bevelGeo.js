// Lightweight 26-face Chamfered Bevel Box Geometry generator (only 44 triangles per box!).
// Eliminates razor-sharp 90-degree synthetic WebGL edges so close-up concrete covers, steel tanks,
// breaker cabinets, desks, and hero props catch realistic wet specular rim highlights!

import * as THREE from 'three';

export function createBeveledBoxGeometry(w, h, d, bevel = 0.045, tileMeters = 3.2) {
  const hx = w * 0.5;
  const hy = h * 0.5;
  const hz = d * 0.5;
  const b = Math.max(0.004, Math.min(bevel, hx * 0.36, hy * 0.36, hz * 0.36));
  const ix = hx - b;
  const iy = hy - b;
  const iz = hz - b;

  const positions = [];
  const normals = [];
  const uvs = [];

  function pushVertex(p, n) {
    positions.push(p[0], p[1], p[2]);
    normals.push(n[0], n[1], n[2]);
    // Triplanar world-meter UV mapping prevents texture stretching across any bevel or face!
    const ax = Math.abs(n[0]);
    const ay = Math.abs(n[1]);
    const az = Math.abs(n[2]);
    if (ay >= ax && ay >= az) {
      uvs.push((p[0] + hx) / tileMeters, (p[2] + hz) / tileMeters);
    } else if (ax >= ay && ax >= az) {
      uvs.push((p[2] + hz) / tileMeters, (p[1] + hy) / tileMeters);
    } else {
      uvs.push((p[0] + hx) / tileMeters, (p[1] + hy) / tileMeters);
    }
  }

  function pushTri(a, bPt, c) {
    const ux = bPt[0] - a[0];
    const uy = bPt[1] - a[1];
    const uz = bPt[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    // Ensure outward normal pointing away from box center (0,0,0)
    const cx = (a[0] + bPt[0] + c[0]) / 3;
    const cy = (a[1] + bPt[1] + c[1]) / 3;
    const cz = (a[2] + bPt[2] + c[2]) / 3;
    if (nx * cx + ny * cy + nz * cz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
      const tmp = bPt;
      bPt = c;
      c = tmp;
    }

    const n = [nx, ny, nz];
    pushVertex(a, n);
    pushVertex(bPt, n);
    pushVertex(c, n);
  }

  function pushQuad(a, bPt, c, dPt) {
    pushTri(a, bPt, c);
    pushTri(a, c, dPt);
  }

  // 6 Main Faces
  // +Y & -Y
  pushQuad([-ix, hy, -iz], [-ix, hy, iz], [ix, hy, iz], [ix, hy, -iz]);
  pushQuad([-ix, -hy, -iz], [ix, -hy, -iz], [ix, -hy, iz], [-ix, -hy, iz]);
  // +X & -X
  pushQuad([hx, -iy, -iz], [hx, iy, -iz], [hx, iy, iz], [hx, -iy, iz]);
  pushQuad([-hx, -iy, -iz], [-hx, -iy, iz], [-hx, iy, iz], [-hx, iy, -iz]);
  // +Z & -Z
  pushQuad([-ix, -iy, hz], [ix, -iy, hz], [ix, iy, hz], [-ix, iy, hz]);
  pushQuad([-ix, -iy, -hz], [-ix, iy, -hz], [ix, iy, -hz], [ix, -iy, -hz]);

  // 12 Chamfered Edge Strips (45-degree specular rim catchers!)
  // 4 top edges (+Y to ±X, ±Z)
  pushQuad([-ix, hy, iz], [-ix, iy, hz], [ix, iy, hz], [ix, hy, iz]);
  pushQuad([ix, hy, -iz], [ix, iy, -hz], [-ix, iy, -hz], [-ix, hy, -iz]);
  pushQuad([ix, hy, -iz], [ix, hy, iz], [hx, iy, iz], [hx, iy, -iz]);
  pushQuad([-ix, hy, iz], [-ix, hy, -iz], [-hx, iy, -iz], [-hx, iy, iz]);

  // 4 bottom edges (-Y to ±X, ±Z)
  pushQuad([-ix, -hy, iz], [ix, -hy, iz], [ix, -iy, hz], [-ix, -iy, hz]);
  pushQuad([ix, -hy, -iz], [-ix, -hy, -iz], [-ix, -iy, -hz], [ix, -iy, -hz]);
  pushQuad([ix, -hy, -iz], [hx, -iy, -iz], [hx, -iy, iz], [ix, -hy, iz]);
  pushQuad([-ix, -hy, iz], [-hx, -iy, iz], [-hx, -iy, -iz], [-ix, -hy, -iz]);

  // 4 vertical edges (±X to ±Z)
  pushQuad([hx, -iy, iz], [hx, iy, iz], [ix, iy, hz], [ix, -iy, hz]);
  pushQuad([-ix, -iy, hz], [-ix, iy, hz], [-hx, iy, iz], [-hx, -iy, iz]);
  pushQuad([ix, -iy, -hz], [ix, iy, -hz], [hx, iy, -iz], [hx, -iy, -iz]);
  pushQuad([-hx, -iy, -iz], [-hx, iy, -iz], [-ix, iy, -hz], [-ix, -iy, -hz]);

  // 8 Triangular Corner Chamfers
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pX = [sx * hx, sy * iy, sz * iz];
        const pY = [sx * ix, sy * hy, sz * iz];
        const pZ = [sx * ix, sy * iy, sz * hz];
        pushTri(pX, pY, pZ);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeBoundingSphere();
  return geo;
}
