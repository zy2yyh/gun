// Hyper-Detailed Environmental Storytelling & HELIOS HYDROELECTRIC FACILITY (EST. 1986) Narrative Props:
// Wave 1 (Iter 1-5) & Wave 4 (Iter 20-22) Physical Reference-Verified Sculpted Assets:
// - True hollow LatheGeometry industrial enamel coffee mug (rolled lip, concave coffee meniscus, stirrer spoon, flat strap handle, stained coaster)
// - Anatomically accurate overturned 5-star ergonomic swivel chair (curved lumbar backrest, armrests, tilt mechanism, pneumatic bellows, 5 dual-wheel casters)
// - Desktop industrial keyboards, sculpted optical mice, wall/desk intercom handset with coiled cord, printed 512px CAD dam blueprints & shift memos
// - Brushed-aluminum framed duty roster whiteboard with marker tray, dry-erase markers, felt eraser & handheld masonite clipboard
// - True hollow open mechanic toolboxes with inner dividers, sockets, shop rag, sculpted C-jaw spanners, fluted screwdrivers & Lathe ribbed work flashlights!

import * as THREE from 'three';
import { createBeveledBoxGeometry } from './bevelGeo.js';
import {
  createBulletHoleTexture,
  createTacticalFabricTexture,
  createIndustrialMetalTextures,
  createStripChartTexture,
  STRIP_CHART_LABEL_TEXT,
} from '../render/proceduralTextures.js';
import { createContactShadowMesh, batchStaticLevelMeshes } from './staticBatcher.js';
import { getLang, getStoryBoardContent } from '../i18n/i18n.js';

const _m = (g, mt) => new THREE.Mesh(g, mt);
const _g = () => new THREE.Group();
const _bx = (...a) => new THREE.BoxGeometry(...a);
const _cy = (...a) => new THREE.CylinderGeometry(...a);
const _sm = (o) => new THREE.MeshStandardMaterial(o);
const _v3 = (...a) => new THREE.Vector3(...a);
const _v2 = (...a) => new THREE.Vector2(...a);
const _pl = (...a) => new THREE.PlaneGeometry(...a);
const _tub = (...a) => new THREE.TubeGeometry(...a);
const _crv = (pts) => new THREE.CatmullRomCurve3(pts);
const _lth = (...a) => new THREE.LatheGeometry(...a);
const _bm = (o) => new THREE.MeshBasicMaterial(o);

// Exported overturned swivel chair world footprint in Central Control Room (verified clear of cable ramps!)
export const CONTROL_ROOM_OVERTURNED_CHAIR = { x: -4.1, y: 4.35, z: -16.25, footprintRadius: 0.62 };

// Exported R09 Control Room porcelain-on-steel duty roster whiteboard material calibration (zero bloom halo!)
export const DUTY_ROSTER_BOARD_MATERIAL_SPEC = {
  baseHex: '#c6cbd0',
  color: 0xd4d8dc,
  roughness: 0.58,
  metalness: 0.05,
  emissiveHex: 0xffffff,
  emissiveIntensity: 0.08,
};

// Exported R15 Control Room 1986 Simplex/Edwards Red Steel FACP cabinet & shift-desk prop placements
export const CONTROL_ROOM_FACP_SPEC = {
  x: -4.55,
  y: 6.24,
  z: -21.53,
  width: 0.56,
  height: 0.72,
  depth: 0.14,
  conduitTopY: 7.92,
  emissiveIntensity: 0.34,
};

// Exported R16 Control Room interior south blast-door lintel illuminated industrial EXIT / 安全出口 sign!
export const CONTROL_ROOM_EXIT_SIGN_SPEC = {
  x: 0.0,
  y: 7.36,
  z: -10.46,
  width: 0.78,
  height: 0.28,
  depth: 0.09,
  faceColorHex: '#4cb888',
  emissiveIntensity: 0.42,
};

export const CONTROL_ROOM_DESK_PROPS = {
  deskTopY: 5.00,
  laminateTopY: 5.022,
  thermos: { x: 2.76, y: 5.022, z: -18.22, radius: 0.052, height: 0.305 },
  binders: { x: -2.84, y: 5.022, z: -18.32, width: 0.25, depth: 0.31, height: 0.122 },
};

// Exported R19 Pillar 1 & 2B: Control Room flanking 1986 multi-pen strip-chart recorder panels (warm incandescent backlight <= 0.34!)
export const CONTROL_ROOM_STRIP_CHART_SPECS = [
  ['strip_chart_w_north', 'west', -6.76, -18.12, Math.PI / 2],
  ['strip_chart_e_north', 'east', 6.76, -18.12, -Math.PI / 2],
  ['strip_chart_w_mid', 'west', -6.76, -16.05, Math.PI / 2],
  ['strip_chart_e_mid', 'east', 6.76, -16.05, -Math.PI / 2],
].map(([id, side, x, z, rotY]) => ({ id, side, x, y: 5.06, z, rotY, width: 0.56, height: 0.38, emissiveIntensity: 0.3, labelText: STRIP_CHART_LABEL_TEXT }));

// Exported R19 Pillar 2B: Control Room north-wall right-flank galvanized 2-peg hardhat & earmuff PPE rack!
export const CONTROL_ROOM_PPE_RACK_SPEC = { id: 'ctrl_wall_ppe_rack', x: 6.1, y: 5.42, z: -21.58, width: 0.34, height: 0.68, depth: 0.26, hardhatPegY: 5.56, earmuffPegY: 5.26 };

// Exported R05 non-overlap geometry bounds for Spawn Tunnel wall stencil (Bay 2 between steel ribs z=47.6 & z=49.8,
// strictly below twin wall pipes y=2.40/2.85 and above RMC conduit & NEMA 4X box y<=1.83!) and Dam Crest stencil.
export const TUNNEL_WALL_STENCIL_BOUNDS = {
  x: -6.188,
  y: 2.075,
  z: 48.80,
  width: 1.38,
  height: 0.40,
  minY: 1.875,
  maxY: 2.275,
  minZ: 48.11,
  maxZ: 49.49,
};

export const DAM_CREST_STENCIL_BOUNDS = {
  x: -23.45,
  y: 12.40,
  z: -51.15,
  width: 2.45,
  height: 1.02,
  minX: -24.675,
  maxX: -22.225,
  minY: 11.89,
  maxY: 12.91,
};

function makeRedrawableCanvasTex(w, h, drawFn) {
  if (typeof document === 'undefined' || !document.createElement) {
    const tex = new THREE.DataTexture(new Uint8Array(w * h * 4), w, h, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return { tex, redraw() {} };
  }
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  const runDraw = (arg) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    drawFn(ctx, w, h, arg);
  };
  runDraw();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return {
    tex,
    redraw(arg) {
      runDraw(arg);
      tex.needsUpdate = true;
    },
  };
}

function makeCanvasTex(w, h, drawFn) {
  return makeRedrawableCanvasTex(w, h, drawFn).tex;
}

// R15 PILLAR 2A: 1986 SIMPLEX/EDWARDS FACP, STANLEY THERMOS & 3-RING O&M BINDERS
const r15M = (c, r, m) => _sm({ color: c, roughness: r, metalness: m });
const r15Box = (w, h, d) => _bx(w, h, d);
const r15Cyl = (r1, r2, h, s) => _cy(r1, r2, h, s);
const r15Add = (p, g, m, x, y, z, rx = 0, ry = 0, rz = 0) => {
  const o = _m(g, m);
  o.position.set(x, y, z);
  if (rx || ry || rz) o.rotation.set(rx, ry, rz);
  p.add(o);
  return o;
};

export function createControlRoomFacpPanel(darkMetal = null, wornSteel = null, chromeMat = null) {
  const S = CONTROL_ROOM_FACP_SPEC;
  const grp = _g();
  grp.name = 'ctrl_facp_panel';
  grp.position.set(S.x, S.y, S.z);
  grp.userData.skipReflection = true;
  grp.userData.batchBucket = 'ctrl_indoor';
  const dM = darkMetal || r15M(0x242e3a, 0.46, 0.74);
  const wM = wornSteel || r15M(0x627485, 0.42, 0.78);
  const cM = chromeMat || r15M(0xbac8d6, 0.22, 0.92);
  const redM = r15M(0xa6201c, 0.46, 0.74);
  const inM = r15M(0x181f27, 0.46, 0.74);
  const emtM = r15M(0x7b8894, 0.46, 0.74);

  r15Add(grp, createBeveledBoxGeometry(S.width, S.height, S.depth * 0.72, 0.01, 1), redM, 0, 0, -S.depth * 0.14);
  r15Add(grp, createBeveledBoxGeometry(S.width + 0.012, S.height + 0.012, S.depth * 0.34, 0.008, 1), redM, 0, 0, S.depth * 0.32);
  r15Add(grp, r15Box(0.01, S.height - 0.04, 0.01), inM, -S.width * 0.5 + 0.004, 0, S.depth * 0.46);
  r15Add(grp, r15Cyl(0.007, 0.007, S.height - 0.06, 8), wM, -S.width * 0.5 - 0.006, 0, S.depth * 0.36).name = 'facp_piano_hinge';
  const knGeo = r15Cyl(0.0105, 0.0105, 0.042, 8);
  for (let k = -2; k <= 2; k += 1) r15Add(grp, knGeo, k % 2 ? dM : cM, -S.width * 0.5 - 0.006, k * 0.135, S.depth * 0.36);

  r15Add(grp, createBeveledBoxGeometry(0.048, 0.095, 0.014, 0.003, 1), dM, S.width * 0.39, -0.02, S.depth * 0.49);
  r15Add(grp, r15Cyl(0.014, 0.016, 0.02, 10), cM, S.width * 0.39, -0.02, S.depth * 0.55, Math.PI / 2);
  r15Add(grp, r15Box(0.052, 0.012, 0.012), cM, S.width * 0.39, -0.02, S.depth * 0.62);
  r15Add(grp, createBeveledBoxGeometry(0.42, 0.28, 0.018, 0.004, 1), inM, -0.02, 0.15, S.depth * 0.48);

  const ledTex = makeCanvasTex(256, 160, (x, w, h) => {
    x.fillStyle = '#0d131a'; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#394654'; x.lineWidth = 3; x.strokeRect(4, 4, w - 8, h - 8);
    x.fillStyle = '#18222c'; x.fillRect(8, 8, w - 16, 26);
    x.fillStyle = '#dce4ec'; x.font = '800 13px monospace'; x.fillText('SIMPLEX // HELIOS FACP-01', 16, 25);
    for (const [l, c, on, sx] of [['POWER', '#38d87a', 1, 16], ['TROUBLE', '#e6a82e', 1, 86], ['ALARM', '#5a1e1c', 0, 162]]) {
      x.fillStyle = c; x.beginPath(); x.arc(sx + 6, 48, 4.5, 0, 6.28); x.fill();
      x.fillStyle = on ? '#cfd8e2' : '#586470'; x.font = '700 10px monospace'; x.fillText(l, sx + 15, 52);
    }
    const z = ['Z1 TUNNEL', 'Z2 SUB-A', 'Z3 PUMP-B', 'Z4 CTRL', 'Z5 CORR', 'Z6 TRESTLE', 'Z7 DAM', 'Z8 TRAM'];
    for (let i = 0; i < 8; i += 1) {
      const zx = 16 + (i >> 2) * 120; const zy = 74 + (i & 3) * 20;
      x.fillStyle = i === 1 ? '#d89b28' : '#2d7a4e'; x.beginPath(); x.arc(zx + 5, zy - 3, 3.5, 0, 6.28); x.fill();
      x.fillStyle = '#a8b6c4'; x.fillText(z[i], zx + 14, zy);
    }
  });
  const winM = _sm({ color: 0xd8e0e8, map: ledTex, emissive: 0xffffff, emissiveMap: ledTex, emissiveIntensity: S.emissiveIntensity, roughness: 0.24, metalness: 0.14 });
  winM.userData.skipReflection = true;
  r15Add(grp, _pl(0.39, 0.25), winM, -0.02, 0.15, S.depth * 0.56).name = 'facp_zone_led_window';

  r15Add(grp, r15Box(0.34, 0.12, 0.012), inM, -0.04, -0.14, S.depth * 0.49);
  const swB = r15Cyl(0.008, 0.009, 0.01, 8); const swT = r15Cyl(0.003, 0.0035, 0.026, 6);
  for (let i = 0; i < 4; i += 1) {
    r15Add(grp, swB, cM, -0.16 + i * 0.075, -0.13, S.depth * 0.54, Math.PI / 2);
    r15Add(grp, swT, cM, -0.16 + i * 0.075, -0.13, S.depth * 0.62, Math.PI / 2 + (i === 1 ? -0.35 : 0.35));
  }
  const lvG = r15Box(0.24, 0.008, 0.01);
  for (let lv = 0; lv < 4; lv += 1) r15Add(grp, lvG, dM, -0.04, -0.24 - lv * 0.022, S.depth * 0.5);

  const rLen = Math.max(0.4, S.conduitTopY - (S.y + S.height * 0.5));
  const pG = r15Cyl(0.015, 0.015, rLen, 8); const cG = r15Cyl(0.022, 0.022, 0.028, 8); const sG = r15Box(0.056, 0.024, 0.034);
  for (const cx of [-0.14, 0.14]) {
    r15Add(grp, pG, emtM, cx, S.height * 0.5 + rLen * 0.5, -0.036).name = 'facp_emt_conduit';
    r15Add(grp, cG, cM, cx, S.height * 0.5 + 0.014, -0.036);
    for (const cy of [0.45, 1.05]) r15Add(grp, sG, dM, cx, S.height * 0.5 + cy, -0.044);
  }
  return grp;
}

export function createControlRoomExitSign(darkMetal = null, wornSteel = null, chromeMat = null) {
  const S = CONTROL_ROOM_EXIT_SIGN_SPEC;
  const g = _g();
  g.name = 'ctrl_interior_exit_sign'; g.position.set(S.x, S.y, S.z); g.rotation.y = Math.PI;
  g.userData.skipReflection = true; g.userData.batchBucket = 'ctrl_indoor';
  const dM = darkMetal || r15M(0x242e3a, 0.46, 0.74), aM = wornSteel || r15M(0x8896a4, 0.42, 0.78), cM = chromeMat || r15M(0xbac8d6, 0.22, 0.92);
  r15Add(g, createBeveledBoxGeometry(S.width, S.height, S.depth, 0.01, 1), aM, 0, 0, 0);
  r15Add(g, createBeveledBoxGeometry(S.width + 0.02, S.height + 0.02, 0.018, 0.005, 1), dM, 0, 0, S.depth * 0.46);
  for (const sx of [-0.26, 0.26]) {
    r15Add(g, r15Cyl(0.011, 0.011, 1.08, 6), aM, sx, S.height * 0.5 + 0.54, -0.01);
    r15Add(g, r15Cyl(0.022, 0.022, 0.016, 8), cM, sx, S.height * 0.5 + 0.008, -0.01);
  }
  const tex = makeCanvasTex(384, 144, (x, w, h) => {
    x.fillStyle = '#0e281d'; x.fillRect(0, 0, w, h);
    x.strokeStyle = S.faceColorHex; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = S.faceColorHex; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '900 44px monospace'; x.fillText('EXIT', w * 0.3, h * 0.5);
    x.fillRect(w * 0.5, 26, 3, h - 52);
    x.font = '800 32px sans-serif'; x.fillText('安全出口', w * 0.74, h * 0.48);
    x.font = '700 13px monospace'; x.fillText('▼ BLAST DOOR', w * 0.74, h * 0.78);
  });
  const fM = _sm({ color: 0xd4ece0, map: tex, emissive: new THREE.Color(S.faceColorHex), emissiveMap: tex, emissiveIntensity: S.emissiveIntensity, roughness: 0.28, metalness: 0.06 });
  fM.userData.skipReflection = true;
  r15Add(g, _pl(S.width - 0.05, S.height - 0.05), fM, 0, 0, S.depth * 0.56).name = 'ctrl_exit_sign_face';
  g.userData.exitFaceMat = fM;
  return g;
}

function createControlRoomThermos(chromeMat) {
  const g = _g();
  g.name = 'ctrl_vacuum_thermos';
  const oM = r15M(0x3b4d38, 0.46, 0.74); const rM = r15M(0x161b22, 0.86, 0.04);
  const pts = [[0.002, 0], [0.047, 0], [0.05, 0.012], [0.05, 0.195], [0.047, 0.215], [0.039, 0.236], [0.039, 0.244]].map(([x, y]) => _v2(x, y));
  g.add(_m(_lth(pts, 18), oM));
  const ribG = new THREE.TorusGeometry(0.0505, 0.0024, 6, 18);
  for (const ry of [0.055, 0.105, 0.155]) r15Add(g, ribG, oM, 0, ry, 0, Math.PI / 2);
  r15Add(g, r15Cyl(0.044, 0.047, 0.016, 16), rM, 0, 0.236, 0);
  r15Add(g, r15Cyl(0.041, 0.044, 0.064, 18), chromeMat, 0, 0.273, 0);
  const bG = r15Box(0.03, 0.014, 0.018);
  r15Add(g, bG, rM, 0.058, 0.175, 0);
  r15Add(g, bG, rM, 0.058, 0.048, 0);
  r15Add(g, createBeveledBoxGeometry(0.016, 0.144, 0.018, 0.004, 1), rM, 0.072, 0.112, 0);
  return g;
}

function createControlRoomBinders(chromeMat) {
  const g = _g();
  g.name = 'ctrl_operating_binders';
  const sM = r15M(0x2f4358, 0.86, 0.04); const oM = r15M(0x3a4938, 0.86, 0.04); const pM = r15M(0xc2beb2, 0.86, 0.04);
  const spTex = makeCanvasTex(256, 128, (x, w) => {
    for (const [y0, t, s] of [[0, 'HELIOS-07 O&M VOL. I', 'TURBINE & SWITCHGEAR'], [64, 'BUS-A/B SCHEMATICS', '110kV INTERLOCK REV.4']]) {
      x.fillStyle = '#c8ccd0'; x.fillRect(0, y0, w, 64);
      x.strokeStyle = '#242c36'; x.lineWidth = 3; x.strokeRect(4, y0 + 4, w - 8, 56);
      x.fillStyle = '#18222e'; x.fillRect(6, y0 + 6, 36, 52);
      x.fillStyle = '#eab547'; x.font = '800 13px monospace'; x.fillText('H07', 10, y0 + 37);
      x.fillStyle = '#182028'; x.font = '800 16px monospace'; x.fillText(t, 50, y0 + 28);
      x.fillStyle = '#3c4856'; x.font = '600 12px monospace'; x.fillText(s, 50, y0 + 48);
    }
  });
  const spM = _sm({ map: spTex, roughness: 0.72, metalness: 0.04 });
  spM.userData.skipReflection = true;
  const rivG = r15Cyl(0.005, 0.005, 0.005, 8);
  for (const [y0, ry, ox, oz, h, cM, bot] of [[0, 0.06, 0, 0, 0.062, sM, 1], [0.062, -0.14, 0.012, -0.008, 0.058, oM, 0]]) {
    const b = _g();
    b.position.set(ox, y0 + h * 0.5, oz); b.rotation.y = ry;
    const covG = createBeveledBoxGeometry(0.25, 0.008, 0.31, 0.002, 1);
    r15Add(b, covG, cM, 0, h * 0.5 - 0.004, 0);
    r15Add(b, covG, cM, 0, -h * 0.5 + 0.004, 0);
    r15Add(b, createBeveledBoxGeometry(0.25, h, 0.014, 0.003, 1), cM, 0, 0, 0.148);
    r15Add(b, r15Box(0.236, h - 0.016, 0.292), pM, 0, 0, -0.004);
    const lG = _pl(0.18, h - 0.016);
    const uv = lG.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setY(i, uv.getY(i) > 0.5 ? (bot ? 0.98 : 0.48) : (bot ? 0.52 : 0.02));
    uv.needsUpdate = true;
    r15Add(b, lG, spM, 0, 0, 0.157);
    for (const rx of [-0.102, 0.102]) r15Add(b, rivG, chromeMat, rx, 0, 0.157, Math.PI / 2);
    g.add(b);
  }
  return g;
}

// R19 PILLAR 1 & 2B: 1986 CONTROL ROOM FLANKING MULTI-PEN STRIP-CHART RECORDERS & NORTH-WALL PPE RACK
export function createControlRoomStripChartRecorders(darkMetal = null, chromeMat = null) {
  const g = _g(); g.name = 'ctrl_strip_chart_recorders'; g.userData.skipReflection = true; g.userData.batchBucket = 'ctrl_indoor';
  const dM = darkMetal || r15M(0x242e3a, 0.46, 0.74), cM = chromeMat || r15M(0xbac8d6, 0.22, 0.92), ct = createStripChartTexture(2039);
  const pM = _sm({ color: 0xeae2ce, map: ct.map, emissive: 0xffe0ad, emissiveMap: ct.map, emissiveIntensity: 0.3, roughness: 0.32, metalness: 0.08 });
  pM.userData.skipReflection = true;
  const bzG = r15Box(0.56, 0.38, 0.05), fcG = _pl(0.47, 0.295), rlG = r15Box(0.46, 0.01, 0.014), knG = r15Box(0.022, 0.022, 0.02);
  for (const s of CONTROL_ROOM_STRIP_CHART_SPECS) {
    const rg = _g(); rg.name = s.id; rg.position.set(s.x, s.y, s.z); rg.rotation.y = s.rotY;
    r15Add(rg, bzG, dM, 0, 0, 0.022); r15Add(rg, fcG, pM, 0, 0.004, 0.049).name = `${s.id}_chart_face`;
    r15Add(rg, rlG, cM, 0, 0.085, 0.052); r15Add(rg, knG, cM, 0.21, -0.155, 0.05); g.add(rg);
  }
  return g;
}

export function createControlRoomPpeRack(darkMetal = null, wornSteel = null) {
  const S = CONTROL_ROOM_PPE_RACK_SPEC, g = _g();
  g.name = S.id; g.position.set(S.x, S.y, S.z); g.userData.skipReflection = true; g.userData.batchBucket = 'ctrl_indoor';
  const wM = wornSteel || r15M(0x7c8a96, 0.42, 0.78), yM = r15M(0xe4b21a, 0.42, 0.14), rM = r15M(0xc6241e, 0.42, 0.14), bM = r15M(0x181d24, 0.42, 0.14);
  r15Add(g, r15Box(0.14, 0.56, 0.016), wM, 0, 0, 0.008).name = 'ppe_rack_backplate';
  for (const [py, nm] of [[S.hardhatPegY - S.y, 'ppe_peg_upper'], [S.earmuffPegY - S.y, 'ppe_peg_lower']]) {
    r15Add(g, r15Box(0.018, 0.018, 0.12), wM, 0, py, 0.068).name = nm;
    r15Add(g, r15Box(0.018, 0.042, 0.018), wM, 0, py + 0.016, 0.128, -0.35);
  }
  const hat = _g(); hat.name = 'ppe_safety_hardhat';
  hat.position.set(0, S.hardhatPegY - S.y - 0.01, 0.125); hat.rotation.set(1.18, 0.12, 0.06);
  const dm = _m(new THREE.SphereGeometry(0.108, 7, 4, 0, Math.PI * 2, 0, Math.PI * 0.54), yM);
  dm.scale.set(0.92, 0.96, 1.08); hat.add(dm);
  r15Add(hat, r15Box(0.036, 0.024, 0.195), yM, 0, 0.095, 0);
  r15Add(hat, _cy(0.105, 0.112, 0.012, 7, 1, true), yM, 0, -0.003, 0);
  r15Add(hat, r15Box(0.155, 0.008, 0.075), yM, 0, -0.006, 0.088);
  r15Add(hat, r15Box(0.14, 0.014, 0.14), bM, 0, -0.012, 0);
  g.add(hat);
  const mf = _g(); mf.name = 'ppe_hearing_earmuffs';
  mf.position.set(0, S.earmuffPegY - S.y - 0.01, 0.102); mf.rotation.y = -0.14;
  r15Add(mf, r15Box(0.16, 0.018, 0.026), bM, 0, -0.002, 0);
  for (const sx of [-1, 1]) {
    r15Add(mf, r15Box(0.014, 0.135, 0.018), bM, sx * 0.082, -0.068, 0);
    r15Add(mf, r15Box(0.048, 0.086, 0.066), rM, sx * 0.08, -0.155, 0);
    r15Add(mf, r15Box(0.016, 0.072, 0.056), bM, sx * 0.054, -0.155, 0);
  }
  g.add(mf);
  return g;
}

// =========================================================================
// ITER 1 & R02: REALISTIC HOLLOW DESTRUCTIBLE INDUSTRIAL ENAMEL COFFEE MUG
// Intact: rolled enamel lip, concave coffee meniscus, stirrer spoon, flat strap handle, stained coaster.
// Shattered: glossy spilled dark espresso puddle on desk, scattered chipped enamel shards & fallen spoon!
// =========================================================================
function createRealisticCoffeeMug(chromeMat) {
  const grp = _g();

  // 256x256 glazed industrial enamel texture (vintage cream-slate enamel, HELIOS logo, rim chip, coffee drip)
  const enamelTex = makeCanvasTex(256, 256, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, '#cfd6dc');
    grad.addColorStop(0.5, '#dde3e8');
    grad.addColorStop(1, '#bcc5ce');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle vintage ceramic speckle / enamel pooling
    for (let i = 0; i < 420; i += 1) {
      const x = (i * 73) % w;
      const y = (i * 41) % h;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(40,52,64,0.08)' : 'rgba(255,255,255,0.12)';
      ctx.fillRect(x, y, 2, 2);
    }

    // Dark cobalt enamel rim band near top lip (v near top) + authentic chipped steel spot!
    ctx.fillStyle = '#203246';
    ctx.fillRect(0, 0, w, 26);
    ctx.fillStyle = '#3b2e28'; // chipped enamel exposing dark oxidized steel!
    ctx.beginPath();
    ctx.ellipse(164, 14, 11, 5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Printed vintage facility emblem on mug body
    ctx.fillStyle = '#1d3247';
    ctx.strokeStyle = '#1d3247';
    ctx.lineWidth = 3;
    ctx.strokeRect(84, 96, 88, 62);
    ctx.font = '800 18px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('HELIOS', 128, 122);
    ctx.font = '700 11px ui-monospace, monospace';
    ctx.fillText('HYDRO · 1986', 128, 144);

    // Subtle dried coffee drip stain trailing down outer lip!
    const drip = ctx.createLinearGradient(154, 24, 154, 112);
    drip.addColorStop(0, 'rgba(58, 34, 16, 0.65)');
    drip.addColorStop(0.6, 'rgba(66, 38, 18, 0.35)');
    drip.addColorStop(1, 'rgba(66, 38, 18, 0)');
    ctx.fillStyle = drip;
    ctx.fillRect(150, 24, 7, 88);
  });

  const enamelMat = _sm({
    map: enamelTex,
    roughness: 0.16,
    metalness: 0.08,
  });
  // R03: Calibrated matte ceramic bisque fracture surface (zero bright white overexposure under overhead light!)
  const shardEnamelMat = _sm({
    color: 0xb2b8bf,
    roughness: 0.74,
    metalness: 0.04,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });
  const shardRimMat = _sm({
    color: 0x263544,
    roughness: 0.64,
    metalness: 0.05,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
    side: THREE.DoubleSide,
  });
  const rimDarkMat = _sm({
    color: 0x1e3044,
    roughness: 0.14,
    metalness: 0.14,
  });

  // Cardboard coaster with dried circular coffee stain ring underneath mug (persists after mug shatters!)
  const coasterTex = makeCanvasTex(128, 128, (ctx) => {
    ctx.fillStyle = '#9e8b70';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(72, 42, 20, 0.62)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(68, 62, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(72, 42, 20, 0.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(60, 68, 39, 0.4, 4.8);
    ctx.stroke();
  });
  const coaster = _m(
    _cy(0.062, 0.062, 0.004, 28),
    _sm({ map: coasterTex, roughness: 0.92 })
  );
  coaster.position.y = 0.002;
  grp.add(coaster);

  // --- INTACT MUG SUB-GROUP (hidden on ballistic hit) ---
  const intactGroup = _g();
  intactGroup.name = 'ctrl_mug_intact';

  // TRUE HOLLOW LatheGeometry Industrial Mug Profile (36 smooth radial segments!)
  const mugProfile = [
    _v2(0.001, 0.006),
    _v2(0.033, 0.006),
    _v2(0.039, 0.004),
    _v2(0.043, 0.007),
    _v2(0.045, 0.018),
    _v2(0.047, 0.056),
    _v2(0.049, 0.094),
    _v2(0.052, 0.102),
    _v2(0.051, 0.108),
    _v2(0.047, 0.109),
    _v2(0.043, 0.105),
    _v2(0.041, 0.092),
    _v2(0.038, 0.022),
    _v2(0.032, 0.014),
    _v2(0.001, 0.014),
  ];
  const mugGeo = _lth(mugProfile, 36);
  mugGeo.computeVertexNormals();
  const mugMesh = _m(mugGeo, enamelMat);
  mugMesh.castShadow = false;
  intactGroup.add(mugMesh);

  // Separate glossy cobalt-enamel rolled top rim collar ring for crisp color break
  const rimTorus = _m(new THREE.TorusGeometry(0.0475, 0.0042, 12, 36), rimDarkMat);
  rimTorus.rotation.x = Math.PI / 2;
  rimTorus.position.y = 0.105;
  intactGroup.add(rimTorus);

  // Concave Dark Espresso Coffee Liquid Surface with realistic upward wall-hugging capillary meniscus!
  const coffeeProfile = [
    _v2(0.001, 0.089),
    _v2(0.024, 0.089),
    _v2(0.036, 0.0905),
    _v2(0.040, 0.093),
    _v2(0.0422, 0.0965),
  ];
  const coffeeGeo = _lth(coffeeProfile, 32);
  coffeeGeo.computeVertexNormals();
  const darkEspressoMat = _sm({
    color: 0x160903,
    roughness: 0.05,
    metalness: 0.14,
  });
  const coffeeMesh = _m(coffeeGeo, darkEspressoMat);
  intactGroup.add(coffeeMesh);

  // Stamped Flattened D-Strap Enamel Handle swept smoothly with TubeGeometry
  const handleCurve = _crv([
    _v3(0.046, 0.088, 0),
    _v3(0.072, 0.086, 0),
    _v3(0.082, 0.066, 0),
    _v3(0.078, 0.042, 0),
    _v3(0.064, 0.024, 0),
    _v3(0.043, 0.022, 0),
  ]);
  const handleGeo = _tub(handleCurve, 22, 0.0068, 10, false);
  handleGeo.scale(1.0, 1.0, 1.48);
  const handleMesh = _m(handleGeo, enamelMat);
  intactGroup.add(handleMesh);

  // Small stainless-steel teaspoon resting diagonally inside cold coffee mug!
  const spoonGrp = _g();
  spoonGrp.position.set(-0.012, 0.082, 0.008);
  spoonGrp.rotation.set(0.18, 0.35, 0.42);
  const spoonHandle = _m(_cy(0.0022, 0.0038, 0.135, 10), chromeMat);
  spoonHandle.position.y = 0.012;
  const spoonBowl = _m(new THREE.SphereGeometry(0.011, 10, 8), chromeMat);
  spoonBowl.scale.set(0.82, 1.35, 0.35);
  spoonBowl.position.y = -0.056;
  spoonGrp.add(spoonHandle, spoonBowl);
  intactGroup.add(spoonGrp);
  batchStaticLevelMeshes(intactGroup, []);
  intactGroup.userData.dynamic = true;
  grp.add(intactGroup);

  // --- SHATTERED MUG SUB-GROUP (revealed on bullet hit: glossy spilled coffee puddle + broken shards + fallen spoon!) ---
  const shatteredGroup = _g();
  shatteredGroup.name = 'ctrl_mug_shattered';
  shatteredGroup.visible = false;

  // Softly feathered dark espresso spill puddle spread organically across laminate desk around coaster
  const spillTex = makeCanvasTex(256, 256, (ctx) => {
    ctx.clearRect(0, 0, 256, 256);
    const lobes = [
      [126, 124, 76, 58, 0.2],
      [88, 148, 56, 40, -0.4],
      [172, 102, 50, 34, 0.5],
      [158, 162, 48, 32, -0.25],
      [74, 98, 38, 28, 0.6],
      [196, 134, 28, 20, 0.1],
      [54, 164, 20, 15, -0.3],
    ];
    for (const [lx, ly, rx, ry, rot] of lobes) {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      const g = ctx.createRadialGradient(0, 0, Math.min(rx, ry) * 0.18, 0, 0, Math.max(rx, ry));
      g.addColorStop(0, 'rgba(24, 10, 4, 0.88)');
      g.addColorStop(0.52, 'rgba(34, 15, 6, 0.74)');
      g.addColorStop(0.78, 'rgba(46, 22, 9, 0.36)');
      g.addColorStop(0.92, 'rgba(42, 20, 8, 0.10)');
      g.addColorStop(1, 'rgba(38, 18, 8, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Softly feathered satellite coffee splash droplets
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2 + 0.18;
      const dist = 76 + (i % 4) * 14;
      const dx = 128 + Math.cos(a) * dist;
      const dy = 128 + Math.sin(a) * dist;
      const rad = 5.5 + (i % 3) * 2.5;
      const dg = ctx.createRadialGradient(dx, dy, 0.5, dx, dy, rad);
      dg.addColorStop(0, 'rgba(32, 14, 6, 0.62)');
      dg.addColorStop(0.65, 'rgba(38, 18, 8, 0.24)');
      dg.addColorStop(1, 'rgba(38, 18, 8, 0)');
      ctx.fillStyle = dg;
      ctx.beginPath();
      ctx.arc(dx, dy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  const spillMat = _sm({
    map: spillTex,
    transparent: true,
    roughness: 0.12,
    metalness: 0.10,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const spillMesh = _m(_pl(0.46, 0.42), spillMat);
  spillMesh.rotation.x = -Math.PI / 2;
  spillMesh.position.set(0.02, 0.0055, 0.015);
  shatteredGroup.add(spillMesh);

  // Thin broken curved ceramic mug wall base + 7 wafer-thin curved matte porcelain shards!
  const shardStatic = _g();
  const brokenBaseWall = _m(
    _cy(0.044, 0.041, 0.022, 18, 1, true, 0.4, Math.PI * 1.12),
    shardEnamelMat
  );
  brokenBaseWall.position.set(-0.008, 0.013, 0.005);
  brokenBaseWall.rotation.y = 0.6;
  const brokenBaseDisk = _m(
    new THREE.CircleGeometry(0.040, 16, 0.4, Math.PI * 1.12),
    shardEnamelMat
  );
  brokenBaseDisk.rotation.x = -Math.PI / 2;
  brokenBaseDisk.position.set(-0.008, 0.005, 0.005);
  brokenBaseDisk.rotation.z = -0.6;
  shardStatic.add(brokenBaseWall, brokenBaseDisk);

  const shardSpecs = [
    { pos: [0.075, 0.007, 0.042], rot: [1.52, 0.4, 0.8], r: 0.044, h: 0.032, arc: 0.72, dark: false },
    { pos: [-0.088, 0.006, 0.054], rot: [1.56, -0.5, 1.9], r: 0.042, h: 0.026, arc: 0.62, dark: true },
    { pos: [0.052, 0.006, -0.078], rot: [1.50, 0.9, -0.6], r: 0.043, h: 0.028, arc: 0.58, dark: false },
    { pos: [-0.062, 0.005, -0.064], rot: [1.58, 0.2, 2.4], r: 0.041, h: 0.022, arc: 0.48, dark: true },
    { pos: [0.132, 0.005, -0.018], rot: [1.54, -0.3, 0.4], r: 0.042, h: 0.020, arc: 0.44, dark: false },
    { pos: [-0.118, 0.005, -0.012], rot: [1.55, 0.7, -1.3], r: 0.044, h: 0.024, arc: 0.52, dark: false },
    { pos: [0.018, 0.007, 0.112], rot: [1.46, -0.8, 0.3], r: 0.045, h: 0.026, arc: 0.56, dark: true },
  ];
  for (const sh of shardSpecs) {
    // Thin curved cylindrical shell segment (authentic thin broken mug wall curvature, zero chunky cones!)
    const shGeo = _cy(sh.r, sh.r * 0.96, sh.h, 6, 1, true, 0, sh.arc);
    shGeo.translate(-sh.r * 0.85, 0, 0);
    const shMesh = _m(shGeo, sh.dark ? shardRimMat : shardEnamelMat);
    shMesh.position.set(sh.pos[0], sh.pos[1], sh.pos[2]);
    shMesh.rotation.set(sh.rot[0], sh.rot[1], sh.rot[2]);
    shardStatic.add(shMesh);
  }
  // Detached curved mug handle piece lying beside spilled coffee
  const brokenHandleGeo = new THREE.TorusGeometry(0.028, 0.0052, 8, 14, Math.PI * 1.15);
  const brokenHandle = _m(brokenHandleGeo, shardEnamelMat);
  brokenHandle.rotation.x = Math.PI / 2;
  brokenHandle.rotation.z = 0.75;
  brokenHandle.position.set(0.098, 0.007, -0.055);
  shardStatic.add(brokenHandle);

  // Tipped-over stainless-steel teaspoon resting flat in the coffee spill!
  const fallenSpoonGrp = _g();
  fallenSpoonGrp.position.set(0.095, 0.010, 0.072);
  fallenSpoonGrp.rotation.set(Math.PI / 2, 0.0, -0.68);
  const fHandle = _m(_cy(0.0022, 0.0038, 0.135, 10), chromeMat);
  fHandle.position.y = 0.012;
  const fBowl = _m(new THREE.SphereGeometry(0.011, 12, 8), chromeMat);
  fBowl.scale.set(0.82, 1.35, 0.35);
  fBowl.position.y = -0.056;
  fallenSpoonGrp.add(fHandle, fBowl);
  shardStatic.add(fallenSpoonGrp);

  batchStaticLevelMeshes(shardStatic, []);
  shatteredGroup.add(shardStatic);
  shatteredGroup.userData.dynamic = true;
  grp.add(shatteredGroup);

  return { group: grp, intactGroup, shatteredGroup };
}

// =========================================================================
// ITER 2: REALISTIC OVERTURNED ERGONOMIC 5-STAR OFFICE SWIVEL CHAIR
// Reference: 5-star tapered base, 5 dual-wheel hooded casters, telescoping
// pneumatic gas-lift bellows, under-seat synchro-tilt gearbox + tension knob,
// contoured waterfall seat, dual T-armrests & curved lumbar backrest!
// =========================================================================
function createRealisticOfficeChair(fabricTex, darkMetal, chromeMat) {
  const chair = _g();

  const vinylMat = _sm({
    color: 0x222c36,
    map: fabricTex.map,
    bumpMap: fabricTex.bumpMap,
    bumpScale: 0.02,
    roughness: 0.72,
    metalness: 0.06,
  });
  const plasticMat = _sm({
    color: 0x202731,
    roughness: 0.38,
    metalness: 0.20,
  });
  const shellRibMat = _sm({
    color: 0x2a3340,
    roughness: 0.34,
    metalness: 0.26,
  });
  const rubberMat = _sm({
    color: 0x14171c,
    roughness: 0.88,
    metalness: 0.05,
  });

  // 1. Contoured Cushioned Seat Pan + Rounded Waterfall Front Bolster + Molded Bottom Shell
  const seatPan = _m(createBeveledBoxGeometry(0.50, 0.082, 0.46, 0.028, 1.0), vinylMat);
  const frontRoll = _m(_cy(0.041, 0.041, 0.46, 18), vinylMat);
  frontRoll.rotation.z = Math.PI / 2;
  frontRoll.position.set(0, -0.002, 0.22);
  const underShell = _m(createBeveledBoxGeometry(0.47, 0.028, 0.44, 0.012, 1.0), plasticMat);
  underShell.position.set(0, -0.048, -0.01);
  chair.add(seatPan, frontRoll, underShell);

  // 2. Under-Seat Synchro-Tilt Mechanism Box + Ribbed Tension Knob + Height Adjustment Paddle
  const tiltBox = _m(createBeveledBoxGeometry(0.18, 0.072, 0.24, 0.012, 1.0), darkMetal);
  tiltBox.position.set(0, -0.088, -0.02);
  const tensionKnob = _m(_cy(0.036, 0.032, 0.075, 16), plasticMat);
  tensionKnob.position.set(0, -0.145, 0.06);
  const leverRod = _m(_cy(0.007, 0.007, 0.18, 10), chromeMat);
  leverRod.rotation.z = Math.PI / 2;
  leverRod.position.set(0.14, -0.085, 0.02);
  const leverPaddle = _m(createBeveledBoxGeometry(0.07, 0.016, 0.045, 0.004, 1.0), plasticMat);
  leverPaddle.position.set(0.24, -0.085, 0.02);
  chair.add(tiltBox, tensionKnob, leverRod, leverPaddle);

  // 3. Curved Steel Backrest J-Spine + Ergonomic Curved Lumbar Backrest Cushion + Rear Shroud
  const spineCurve = _crv([
    _v3(0, -0.09, -0.12),
    _v3(0, -0.05, -0.27),
    _v3(0, 0.12, -0.30),
    _v3(0, 0.38, -0.29),
  ]);
  const spineBar = _m(_tub(spineCurve, 16, 0.026, 10, false), darkMetal);
  spineBar.scale.set(1.45, 1, 0.65);
  chair.add(spineBar);

  // Curved ergonomic backrest pad + wrap-around side wings + streamlined vertical structural rear shell ribs!
  const backGrp = _g();
  backGrp.position.set(0, 0.36, -0.26);
  backGrp.rotation.x = -0.14;
  // Contoured central backrest cushion + rounded top shoulder crown cylinder
  const backCushion = _m(createBeveledBoxGeometry(0.32, 0.52, 0.068, 0.028, 1.0), vinylMat);
  const backTopCrown = _m(_cy(0.034, 0.034, 0.32, 18), vinylMat);
  backTopCrown.rotation.z = Math.PI / 2;
  backTopCrown.position.set(0, 0.248, 0.0);
  const lumbarBolster = _m(_cy(0.038, 0.038, 0.38, 16), vinylMat);
  lumbarBolster.rotation.z = Math.PI / 2;
  lumbarBolster.position.set(0, -0.11, 0.028);
  // Sculpted wrap-around ergonomic side-wing bolsters curving forward around operator torso!
  for (const sx of [-1, 1]) {
    const wingCushion = _m(createBeveledBoxGeometry(0.115, 0.48, 0.064, 0.026, 1.0), vinylMat);
    wingCushion.position.set(sx * 0.192, -0.008, 0.026);
    wingCushion.rotation.y = -sx * 0.32;
    const wingShell = _m(createBeveledBoxGeometry(0.105, 0.46, 0.024, 0.012, 1.0), plasticMat);
    wingShell.position.set(sx * 0.198, -0.008, -0.006);
    wingShell.rotation.y = -sx * 0.32;
    // Streamlined tapered lateral contour rib flanking the rear polymer shell
    const sideRib = _m(createBeveledBoxGeometry(0.028, 0.40, 0.024, 0.009, 1.0), shellRibMat);
    sideRib.position.set(sx * 0.108, -0.012, -0.048);
    sideRib.rotation.y = -sx * 0.18;
    backGrp.add(wingCushion, wingShell, sideRib);
  }
  // Curved central molded rear shell + vertical aerodynamic spine rib + J-bracket mounting cradle & bolts
  const backShroud = _m(createBeveledBoxGeometry(0.32, 0.50, 0.026, 0.014, 1.0), plasticMat);
  backShroud.position.set(0, 0, -0.036);
  const shroudCrown = _m(_cy(0.022, 0.022, 0.30, 16), plasticMat);
  shroudCrown.rotation.z = Math.PI / 2;
  shroudCrown.position.set(0, 0.242, -0.026);
  const centerSpineRib = _m(createBeveledBoxGeometry(0.068, 0.43, 0.030, 0.012, 1.0), shellRibMat);
  centerSpineRib.position.set(0, -0.018, -0.052);
  const mountCradle = _m(createBeveledBoxGeometry(0.112, 0.15, 0.034, 0.008, 1.0), darkMetal);
  mountCradle.position.set(0, -0.145, -0.058);
  for (const bx of [-0.036, 0.036]) {
    for (const by of [-0.185, -0.105]) {
      const mBolt = _m(_cy(0.007, 0.007, 0.014, 8), chromeMat);
      mBolt.rotation.x = Math.PI / 2;
      mBolt.position.set(bx, by, -0.075);
      backGrp.add(mBolt);
    }
  }
  backGrp.add(backCushion, backTopCrown, lumbarBolster, backShroud, shroudCrown, centerSpineRib, mountCradle);
  chair.add(backGrp);

  // 4. Dual Ergonomic T-Armrests (Steel L-Brackets + Contoured Padded Forearm Pads)
  for (const sx of [-1, 1]) {
    const armHoriz = _m(_bx(0.11, 0.026, 0.048), darkMetal);
    armHoriz.position.set(sx * 0.24, -0.065, 0.0);
    const armPost = _m(_cy(0.018, 0.022, 0.24, 14), darkMetal);
    armPost.position.set(sx * 0.295, 0.055, 0.0);
    const armPad = _m(createBeveledBoxGeometry(0.078, 0.032, 0.26, 0.012, 1.0), rubberMat);
    armPad.position.set(sx * 0.295, 0.185, 0.02);
    chair.add(armHoriz, armPost, armPad);
  }

  // 5. Telescoping Pneumatic Gas-Lift Cylinder (3-Tier Ribbed Bellows + Chrome Piston!)
  const bellowsProfile = [
    _v2(0.038, -0.44),
    _v2(0.038, -0.34),
    _v2(0.032, -0.33),
    _v2(0.032, -0.23),
    _v2(0.026, -0.22),
    _v2(0.026, -0.12),
  ];
  const bellows = _m(_lth(bellowsProfile, 20), plasticMat);
  const piston = _m(_cy(0.016, 0.016, 0.16, 16), chromeMat);
  piston.position.y = -0.16;
  const hubCollar = _m(_cy(0.056, 0.062, 0.068, 20), darkMetal);
  hubCollar.position.y = -0.44;
  chair.add(bellows, piston, hubCollar);

  // 6. Tapered 5-Star Spider Base + 5 Real Dual-Wheel Hooded Swivel Casters!
  const wheelGeo = _cy(0.027, 0.027, 0.016, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const armGrp = _g();
    armGrp.rotation.y = a;

    // Tapered arched star-base leg + chrome scuff trim strip + chrome-plated caster fork yoke!
    const leg = _m(createBeveledBoxGeometry(0.044, 0.036, 0.30, 0.008, 1.0), darkMetal);
    leg.position.set(0, -0.452, 0.165);
    leg.rotation.x = 0.14;
    const legTrim = _m(_bx(0.018, 0.006, 0.22), chromeMat);
    legTrim.position.set(0, -0.432, 0.165);
    legTrim.rotation.x = 0.14;
    const socket = _m(_cy(0.022, 0.022, 0.045, 14), plasticMat);
    socket.position.set(0, -0.478, 0.305);
    const casterStem = _m(_cy(0.0085, 0.0085, 0.026, 10), chromeMat);
    casterStem.position.set(0, -0.498, 0.308);
    // Chrome-plated swivel caster fork cheeks embracing the dual caster wheels!
    const forkCrown = _m(createBeveledBoxGeometry(0.048, 0.010, 0.032, 0.003, 1.0), chromeMat);
    forkCrown.position.set(0, -0.506, 0.310);
    const forkL = _m(_bx(0.006, 0.028, 0.022), chromeMat);
    forkL.position.set(-0.027, -0.520, 0.312);
    const forkR = forkL.clone();
    forkR.position.x = 0.027;

    // Dual-wheel hooded swivel caster at tip of each star leg!
    const casterHood = _m(createBeveledBoxGeometry(0.048, 0.028, 0.052, 0.008, 1.0), plasticMat);
    casterHood.position.set(0, -0.514, 0.314);
    const wheelL = _m(wheelGeo, rubberMat);
    wheelL.position.set(-0.018, -0.528, 0.312);
    const wheelR = _m(wheelGeo, rubberMat);
    wheelR.position.set(0.018, -0.528, 0.312);
    const axle = _m(_cy(0.0055, 0.0055, 0.062, 8), chromeMat);
    axle.rotation.z = Math.PI / 2;
    axle.position.set(0, -0.528, 0.312);

    armGrp.add(leg, legTrim, socket, casterStem, forkCrown, forkL, forkR, casterHood, wheelL, wheelR, axle);
    chair.add(armGrp);
  }

  return chair;
}

// =========================================================================
// ITER 3: INDUSTRIAL DESKTOP KEYBOARD, OPTICAL MOUSE & DESK INTERCOM PHONE
// =========================================================================
function createDesktopWorkstationHardware(darkMetal, wornSteel) {
  const grp = _g();
  const keyPlastic = _sm({ color: 0x1d232b, roughness: 0.62, metalness: 0.12 });
  const keyCapMat = _sm({ color: 0x2c343f, roughness: 0.54, metalness: 0.10 });
  const padMat = _sm({ color: 0x141920, roughness: 0.90, metalness: 0.02 });
  const ledGreen = _bm({ color: 0x54e89b });

  // Industrial Keyboard deck (angled 6° toward operator) + sculpted raised key banks + status LEDs
  const kbGrp = _g();
  kbGrp.rotation.x = 0.09;
  const deck = _m(createBeveledBoxGeometry(0.45, 0.022, 0.165, 0.005, 1.0), keyPlastic);
  const qwertyBank = _m(createBeveledBoxGeometry(0.285, 0.014, 0.105, 0.003, 1.0), keyCapMat);
  qwertyBank.position.set(-0.068, 0.014, 0.014);
  const fnRow = _m(createBeveledBoxGeometry(0.285, 0.012, 0.020, 0.002, 1.0), keyCapMat);
  fnRow.position.set(-0.068, 0.013, -0.056);
  const numPad = _m(createBeveledBoxGeometry(0.088, 0.014, 0.105, 0.003, 1.0), keyCapMat);
  numPad.position.set(0.164, 0.014, 0.014);
  const navCluster = _m(createBeveledBoxGeometry(0.042, 0.014, 0.055, 0.002, 1.0), keyCapMat);
  navCluster.position.set(0.098, 0.014, 0.035);
  const statusLed = _m(_bx(0.008, 0.004, 0.006), ledGreen);
  statusLed.position.set(0.145, 0.013, -0.058);
  kbGrp.add(deck, qwertyBank, fnRow, numPad, navCluster, statusLed);
  grp.add(kbGrp);

  // Matte mousepad + sculpted optical mouse with scroll wheel!
  const mousePad = _m(_bx(0.23, 0.004, 0.19), padMat);
  mousePad.position.set(0.37, -0.006, 0.01);
  const mouseBody = _m(new THREE.SphereGeometry(0.052, 18, 12), keyPlastic);
  mouseBody.scale.set(0.66, 0.56, 1.18);
  mouseBody.position.set(0.36, 0.012, 0.01);
  const scrollWheel = _m(_cy(0.009, 0.009, 0.007, 14), wornSteel);
  scrollWheel.rotation.z = Math.PI / 2;
  scrollWheel.position.set(0.36, 0.036, -0.018);
  grp.add(mousePad, mouseBody, scrollWheel);

  return grp;
}

function createIndustrialIntercomPhone(darkMetal) {
  const grp = _g();
  const bodyMat = _sm({ color: 0x232c36, roughness: 0.48, metalness: 0.28 });
  const redBtnMat = _sm({ color: 0xc9352b, emissive: 0x450b08, emissiveIntensity: 0.4, roughness: 0.35 });

  // Angled heavy industrial desk intercom base + dial keypad + handset cradle
  const base = _m(createBeveledBoxGeometry(0.22, 0.085, 0.21, 0.014, 1.0), bodyMat);
  base.position.y = 0.042;
  const keypad = _m(createBeveledBoxGeometry(0.11, 0.014, 0.11, 0.003, 1.0), darkMetal);
  keypad.position.set(0.036, 0.088, 0.025);
  keypad.rotation.x = 0.22;
  const redCall = _m(createBeveledBoxGeometry(0.034, 0.016, 0.022, 0.003, 1.0), redBtnMat);
  redCall.position.set(0.036, 0.096, -0.056);

  // Sculpted ergonomic handset resting cleanly in cradle
  const handsetBar = _m(_cy(0.016, 0.016, 0.17, 16), bodyMat);
  handsetBar.rotation.x = Math.PI / 2;
  handsetBar.position.set(-0.064, 0.108, 0);
  const earCup = _m(_cy(0.028, 0.024, 0.038, 18), bodyMat);
  earCup.position.set(-0.064, 0.095, -0.082);
  const mouthCup = earCup.clone();
  mouthCup.position.z = 0.082;
  grp.add(base, keypad, redCall, handsetBar, earCup, mouthCup);

  // Helical coiled handset cord connecting handset to base!
  const coilPts = [];
  for (let i = 0; i <= 36; i += 1) {
    const t = i / 36;
    const ang = t * Math.PI * 10;
    coilPts.push(
      _v3(
        -0.11 + Math.cos(ang) * 0.014 - t * 0.03,
        0.025 + Math.sin(ang) * 0.014 + (1 - t) * 0.04,
        0.08 - t * 0.14
      )
    );
  }
  const cord = _m(_tub(_crv(coilPts), 36, 0.0045, 6, false), darkMetal);
  grp.add(cord);
  return grp;
}

// =========================================================================
// ITER 20, 21, 22: TRUE HOLLOW RED TOOLBOX + RIBBED WORK FLASHLIGHT + REAL WRENCH & SCREWDRIVER
// =========================================================================
let sharedToolboxBeamMat = null;

function createDetailedMechanicsToolbox(redMat, darkMetal, wornSteel, chromeMat, rustedHingeMat) {
  const tb = _g();
  const handleRubber = _sm({ color: 0x181c22, roughness: 0.85 });
  const ragMat = _sm({ color: 0x2d4862, roughness: 0.94, metalness: 0.02 });
  const driverAmberMat = _sm({ color: 0xc97b1e, roughness: 0.24, metalness: 0.12 });
  const brassMat = _sm({ color: 0xc99c4a, roughness: 0.30, metalness: 0.88 });

  // 1. TRUE HOLLOW 5-wall chamfered sheet-metal vintage red toolbox base (with stamped ribs & chipped edge trim!)
  const w = 0.58;
  const h = 0.22;
  const d = 0.29;
  const t = 0.018;
  const floor = _m(_bx(w, t, d), redMat);
  floor.position.y = t * 0.5;
  const wallF = _m(createBeveledBoxGeometry(w, h, t, 0.005, 0.75), redMat);
  wallF.position.set(0, h * 0.5, d * 0.5 - t * 0.5);
  const wallB = wallF.clone();
  wallB.position.z = -d * 0.5 + t * 0.5;
  const wallL = _m(createBeveledBoxGeometry(t, h, d - t * 2, 0.005, 0.75), redMat);
  wallL.position.set(-w * 0.5 + t * 0.5, h * 0.5, 0);
  const wallR = wallL.clone();
  wallR.position.x = w * 0.5 - t * 0.5;
  tb.add(floor, wallF, wallB, wallL, wallR);

  // Authentic parallel stamped sheet-metal stiffening ribs on front, rear & side walls!
  for (const ry of [0.056, 0.106, 0.156]) {
    const fRib = _m(_bx(w - 0.08, 0.014, 0.009), redMat);
    fRib.position.set(0, ry, d * 0.5 + 0.002);
    tb.add(fRib);
  }
  for (const ry of [0.072, 0.142]) {
    const bRib = _m(_bx(w - 0.08, 0.014, 0.009), redMat);
    bRib.position.set(0, ry, -d * 0.5 - 0.002);
    const lRib = _m(_bx(0.009, 0.014, d - 0.08), redMat);
    lRib.position.set(-w * 0.5 - 0.002, ry, 0);
    const rRib = lRib.clone();
    rRib.position.x = w * 0.5 + 0.002;
    tb.add(bRib, lRib, rRib);
  }
  // Subtle bare-steel worn corner edge brackets (paint chipped from decades of industrial workshop use)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const cornerGuard = _m(_bx(0.016, h * 0.94, 0.016), wornSteel);
      cornerGuard.position.set(sx * (w * 0.5 - 0.004), h * 0.5, sz * (d * 0.5 - 0.004));
      tb.add(cornerGuard);
    }
  }

  // Continuous rusted steel piano hinge running full width along rear lid seam (pin + 11 interlocking knuckles + leaves!)
  const hingeY = h + 0.001;
  const hingeZ = -d * 0.5 - 0.002;
  const hingePin = _m(_cy(0.0052, 0.0052, w - 0.036, 8), rustedHingeMat);
  hingePin.rotation.z = Math.PI / 2;
  hingePin.position.set(0, hingeY, hingeZ);
  const hingeLeafBot = _m(_bx(w - 0.044, 0.022, 0.005), rustedHingeMat);
  hingeLeafBot.position.set(0, hingeY - 0.014, hingeZ - 0.001);
  tb.add(hingePin, hingeLeafBot);
  const knuckleCount = 11;
  const knuckleSpan = w - 0.06;
  for (let k = 0; k < knuckleCount; k += 1) {
    const kx = -knuckleSpan * 0.5 + (k / (knuckleCount - 1)) * knuckleSpan;
    const knuckle = _m(
      _cy(0.0092, 0.0092, 0.034, 8),
      k % 2 === 0 ? rustedHingeMat : darkMetal
    );
    knuckle.rotation.z = Math.PI / 2;
    knuckle.position.set(kx, hingeY, hingeZ);
    tb.add(knuckle);
  }

  // Internal cantilevered tool tray + dividers + chrome sockets + brass hex nuts!
  const trayFloor = _m(_bx(w - 0.05, 0.012, d * 0.48), darkMetal);
  trayFloor.position.set(0, h - 0.05, -0.055);
  const trayRim = _m(_bx(w - 0.05, 0.042, 0.012), darkMetal);
  trayRim.position.set(0, h - 0.032, 0.015);
  tb.add(trayFloor, trayRim);
  for (let s = 0; s < 5; s += 1) {
    const socket = _m(_cy(0.014 + s * 0.002, 0.014 + s * 0.002, 0.036, 14), chromeMat);
    socket.position.set(-0.18 + s * 0.052, h - 0.025, -0.06);
    tb.add(socket);
  }
  for (const [nx, nz] of [[0.12, -0.04], [0.16, -0.08], [0.20, -0.05]]) {
    const nut = _m(_cy(0.014, 0.014, 0.012, 6), brassMat);
    nut.position.set(nx, h - 0.038, nz);
    tb.add(nut);
  }

  // Front chrome clasp catches + hinged open lid (with 3 parallel stamped top ribs!) + curved tubular handle
  for (const lx of [-0.18, 0.18]) {
    const clasp = _m(createBeveledBoxGeometry(0.044, 0.065, 0.018, 0.004, 1), chromeMat);
    clasp.position.set(lx, h - 0.045, d * 0.5 + 0.006);
    tb.add(clasp);
  }
  const lidGrp = _g();
  lidGrp.position.set(0, h, -d * 0.5 + t * 0.5);
  lidGrp.rotation.x = -1.78; // flipped wide open!
  const lidTop = _m(createBeveledBoxGeometry(w + 0.01, 0.055, d + 0.01, 0.012, 0.75), redMat);
  lidTop.position.set(0, 0.028, d * 0.5);
  // 3 parallel stamped reinforcing ribs embossed across outer lid top
  for (const lrz of [-0.082, 0.0, 0.082]) {
    const lidRib = _m(_bx(w - 0.09, 0.010, 0.018), redMat);
    lidRib.position.set(0, 0.058, d * 0.5 + lrz);
    lidGrp.add(lidRib);
  }
  const lidHingeLeaf = _m(_bx(w - 0.044, 0.005, 0.022), rustedHingeMat);
  lidHingeLeaf.position.set(0, 0.002, 0.008);
  const handleCurve = _crv([
    _v3(-0.11, 0.055, d * 0.5),
    _v3(-0.09, 0.115, d * 0.5),
    _v3(0.09, 0.115, d * 0.5),
    _v3(0.11, 0.055, d * 0.5),
  ]);
  const lidHandle = _m(_tub(handleCurve, 16, 0.011, 10, false), chromeMat);
  lidGrp.add(lidTop, lidHingeLeaf, lidHandle);
  tb.add(lidGrp);

  // Folded oily shop rag draped organically over front lip of toolbox (centered before scaling so zero wall clip!)
  const ragCurve = _crv([
    _v3(0.0, h - 0.04, 0.06),
    _v3(0.0, h + 0.012, d * 0.5),
    _v3(0.0, h - 0.08, d * 0.5 + 0.022),
  ]);
  const rag = _m(_tub(ragCurve, 10, 0.026, 6, false), ragMat);
  rag.scale.set(2.2, 1, 0.36);
  rag.position.set(0.06, 0, 0);
  tb.add(rag);

  // 2. Sculpted Double-Ended C-Jaw Steel Spanner Wrench resting cleanly in front-right of toolbox (ZERO clipping!)
  const wrenchGrp = _g();
  wrenchGrp.position.set(0.28, 0.014, 0.30);
  wrenchGrp.rotation.y = 0.52;
  const shank = _m(createBeveledBoxGeometry(0.24, 0.014, 0.024, 0.003, 1), chromeMat);
  wrenchGrp.add(shank);
  for (const sx of [-1, 1]) {
    const jawHub = _m(_cy(0.028, 0.028, 0.014, 18, 1, false, 0.45, Math.PI * 1.72), chromeMat);
    jawHub.position.set(sx * 0.135, 0, 0);
    jawHub.rotation.y = sx > 0 ? 0.35 : Math.PI + 0.35;
    wrenchGrp.add(jawHub);
  }
  tb.add(wrenchGrp);

  // 3. Fluted Amber Acetate Flathead Screwdriver resting neatly beside wrench!
  const driverGrp = _g();
  driverGrp.position.set(0.14, 0.018, 0.38);
  driverGrp.rotation.y = -0.22;
  const drvPts = [
    _v2(0.004, 0.0),
    _v2(0.014, 0.008),
    _v2(0.018, 0.045),
    _v2(0.013, 0.072),
    _v2(0.017, 0.095),
    _v2(0.010, 0.112),
    _v2(0.004, 0.116),
  ];
  const drvHandle = _m(_lth(drvPts, 10), driverAmberMat); // 10-sided fluted grip!
  drvHandle.rotation.z = -Math.PI / 2;
  const drvShaft = _m(_cy(0.0038, 0.0038, 0.155, 10), chromeMat);
  drvShaft.rotation.z = -Math.PI / 2;
  drvShaft.position.x = 0.19;
  const drvTip = _m(_bx(0.018, 0.003, 0.011), wornSteel);
  drvTip.position.x = 0.272;
  driverGrp.add(drvHandle, drvShaft, drvTip);
  tb.add(driverGrp);

  // 4. Sculpted LatheGeometry Ribbed Industrial Work Flashlight + Parabolic Mirror Reflector + Floor Beam Glow!
  const flashGrp = _g();
  flashGrp.position.set(-0.46, 0.036, 0.24);
  flashGrp.rotation.y = 0.42;
  const flashPts = [
    _v2(0.002, -0.14),
    _v2(0.025, -0.14), // rubber tail cap
    _v2(0.027, -0.115),
    _v2(0.024, -0.105),
    _v2(0.026, -0.02), // knurled grip barrel
    _v2(0.029, 0.02),
    _v2(0.038, 0.055), // flared cooling-ribbed bezel head!
    _v2(0.041, 0.072),
    _v2(0.036, 0.082),
    _v2(0.042, 0.092),
    _v2(0.042, 0.132), // lens hood crown
    _v2(0.036, 0.132),
    _v2(0.012, 0.095), // recessed parabolic reflector!
  ];
  const flashBody = _m(_lth(flashPts, 28), darkMetal);
  flashBody.rotation.z = -Math.PI / 2;
  const tailSwitch = _m(_cy(0.014, 0.015, 0.014, 16), handleRubber);
  tailSwitch.rotation.z = Math.PI / 2;
  tailSwitch.position.x = -0.145;
  const ledCore = _m(
    new THREE.CircleGeometry(0.034, 24),
    _bm({ color: 0xffe8a8 })
  );
  ledCore.rotation.y = Math.PI / 2;
  ledCore.position.x = 0.128;
  // Soft warm conical flashlight beam stretching forward ahead of lens (shared across all 3 toolboxes -> 1 DC!)
  if (!sharedToolboxBeamMat) {
    const beamTex = makeCanvasTex(128, 128, (ctx) => {
      const g = ctx.createRadialGradient(14, 64, 3, 58, 64, 60);
      g.addColorStop(0, 'rgba(255, 228, 158, 0.55)');
      g.addColorStop(0.42, 'rgba(255, 212, 122, 0.18)');
      g.addColorStop(1, 'rgba(255, 212, 122, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    });
    sharedToolboxBeamMat = _bm({
      map: beamTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    sharedToolboxBeamMat.userData.skipReflection = true;
  }
  const beamPatch = _m(
    _pl(0.95, 0.44),
    sharedToolboxBeamMat
  );
  beamPatch.rotation.x = -Math.PI / 2;
  beamPatch.position.set(0.62, -0.025, 0);
  flashGrp.add(flashBody, tailSwitch, ledCore, beamPatch);
  flashGrp.position.set(-0.36, 0.036, 0.34);
  flashGrp.rotation.y = -0.15;
  tb.add(flashGrp);

  return tb;
}

export function createEnvironmentalStoryProps(rectShadowMat, metalTex = null) {
  const group = _g();
  group.name = 'story_props';
  // Story props are indoor details, small floor toolboxes, or wall decals -> never needed in outdoor puddle reflections!
  group.userData.skipReflection = true;

  const indoorCtrlGroup = _g();
  indoorCtrlGroup.name = 'story_props_ctrl_indoor';
  indoorCtrlGroup.userData.skipReflection = true;
  indoorCtrlGroup.userData.batchBucket = 'ctrl_indoor';
  group.add(indoorCtrlGroup);

  const tunnelDecalGroup = _g();
  tunnelDecalGroup.name = 'story_props_tunnel';
  tunnelDecalGroup.userData.skipReflection = true;
  group.add(tunnelDecalGroup);

  const resolvedMetalTex = metalTex || createIndustrialMetalTextures(317);
  const fabricTex = createTacticalFabricTexture();
  const darkMetal = _sm({ color: 0x242e3a, roughness: 0.46, metalness: 0.74 });
  const wornSteel = _sm({ color: 0x627485, roughness: 0.42, metalness: 0.78 });
  const chromeMat = _sm({ color: 0xbac8d6, roughness: 0.22, metalness: 0.92 });
  // Vintage Craftsman weathered baked-red enamel steel toolbox material with scratches, primer chips & oil roughness variation!
  const redToolboxMat = _sm({
    color: 0xb23026,
    map: resolvedMetalTex.map,
    roughnessMap: resolvedMetalTex.roughnessMap,
    bumpMap: resolvedMetalTex.bumpMap,
    bumpScale: 0.022,
    roughness: 0.58,
    metalness: 0.46,
  });
  const rustedHingeMat = _sm({
    color: 0x5c3c2a,
    map: resolvedMetalTex.map,
    roughnessMap: resolvedMetalTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.62,
  });

  // =========================================================================
  // 1. CONTROL ROOM STORY: Realistic Breakable Enamel Mug, Workstations, CAD Blueprints,
  //    Overturned 5-Star Swivel Chair, Intercom Phone & Framed Duty Roster!
  // =========================================================================

  // Iter 1 & R02: Hyper-detailed hollow destructible industrial enamel coffee mug + coaster + spoon!
  const mugObj = createRealisticCoffeeMug(chromeMat);
  mugObj.group.position.set(1.12, 5.025, -17.48);
  mugObj.group.rotation.y = 0.14;
  mugObj.group.userData.ctrlInteriorDynamic = true;
  indoorCtrlGroup.add(mugObj.group);
  const mugEntries = [
    {
      id: 'ctrl_mug',
      broken: false,
      intactGroup: mugObj.intactGroup,
      shatteredGroup: mugObj.shatteredGroup,
    },
  ];
  const dynamicRoots = [mugObj.intactGroup, mugObj.shatteredGroup];

  // Iter 3: Two desktop industrial keyboards & sculpted optical mice in front of SCADA monitors + Intercom Phone!
  const wsLeft = createDesktopWorkstationHardware(darkMetal, wornSteel);
  wsLeft.position.set(-1.95, 5.04, -17.65);
  wsLeft.rotation.y = 0.22;
  const wsRight = createDesktopWorkstationHardware(darkMetal, wornSteel);
  wsRight.position.set(1.95, 5.04, -17.65);
  wsRight.rotation.y = -0.22;
  const intercom = createIndustrialIntercomPhone(darkMetal);
  intercom.position.set(-0.78, 5.025, -18.18);
  intercom.rotation.y = 0.28;
  // R15 Pillar 2A: Wall-mounted 1986 Simplex/Edwards Red Steel FACP, Stanley vacuum thermos & stacked 3-ring O&M binders!
  // R16 Pillar 2B: Brushed-aluminum backlit green EXIT / 安全出口 safety sign mounted cleanly above interior south blast-door lintel!
  // R19 Pillar 1 & 2B: Flanking 1986 multi-pen strip-chart recorder panels & north-wall hardhat/earmuff PPE rack!
  const facpPanel = createControlRoomFacpPanel(darkMetal, wornSteel, chromeMat);
  const exitSign = createControlRoomExitSign(darkMetal, wornSteel, chromeMat);
  const stripCharts = createControlRoomStripChartRecorders(darkMetal, chromeMat);
  const ppeRack = createControlRoomPpeRack(darkMetal, wornSteel);
  const thermos = createControlRoomThermos(chromeMat);
  thermos.position.set(
    CONTROL_ROOM_DESK_PROPS.thermos.x,
    CONTROL_ROOM_DESK_PROPS.thermos.y,
    CONTROL_ROOM_DESK_PROPS.thermos.z
  );
  thermos.rotation.y = -0.58;
  const binders = createControlRoomBinders(chromeMat);
  binders.position.set(
    CONTROL_ROOM_DESK_PROPS.binders.x,
    CONTROL_ROOM_DESK_PROPS.binders.y,
    CONTROL_ROOM_DESK_PROPS.binders.z
  );
  indoorCtrlGroup.add(wsLeft, wsRight, intercom, facpPanel, exitSign, stripCharts, ppeRack, thermos, binders);

  // Iter 3b: Printed 512px CAD Hydroelectric Blueprints & Incident Shift Memos (ZERO blank boxes!)
  const blueprintTex = makeCanvasTex(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#1b3e64';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(186, 224, 255, 0.22)';
    ctx.lineWidth = 1;
    for (let x = 24; x < w; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, h - 16); ctx.stroke();
    }
    for (let y = 24; y < h; y += 24) {
      ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke();
    }
    ctx.strokeStyle = '#d4eeff';
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    // Hydroelectric dam cross-section CAD drawing
    ctx.beginPath();
    ctx.moveTo(54, 285); ctx.lineTo(135, 285); ctx.lineTo(168, 92);
    ctx.lineTo(245, 92); ctx.lineTo(318, 285); ctx.lineTo(445, 285);
    ctx.stroke();
    // Penstock tunnel & turbine scroll circle
    ctx.beginPath();
    ctx.moveTo(154, 175); ctx.lineTo(295, 248);
    ctx.moveTo(152, 195); ctx.lineTo(290, 268);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(328, 256, 30, 0, Math.PI * 2);
    ctx.stroke();
    // Title block
    ctx.strokeRect(w - 196, h - 84, 180, 68);
    ctx.fillStyle = '#e6f5ff';
    ctx.font = '700 15px ui-monospace, monospace';
    ctx.fillText('HELIOS DAM SEC-07', w - 186, h - 56);
    ctx.font = '600 12px ui-monospace, monospace';
    ctx.fillText('SPILLWAY & TURBINE A/B', w - 186, h - 34);
  });

  // Matte aged shift memo paper (#adb3ba base + fold shadow creases -> prevents white Bloom washout under overhead lights!)
  const memoTex = makeCanvasTex(320, 420, (ctx, w, h) => {
    ctx.fillStyle = '#adb3ba';
    ctx.fillRect(0, 0, w, h);
    // Subtle aged paper fibers & edge darkening vignette
    const edgeShade = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.25, w * 0.5, h * 0.5, h * 0.72);
    edgeShade.addColorStop(0, 'rgba(255,255,255,0.03)');
    edgeShade.addColorStop(1, 'rgba(32,40,48,0.16)');
    ctx.fillStyle = edgeShade;
    ctx.fillRect(0, 0, w, h);
    // Realistic horizontal tri-fold crease shadows & diagonal corner bend
    const foldGrad = ctx.createLinearGradient(0, h * 0.46, 0, h * 0.54);
    foldGrad.addColorStop(0, 'rgba(22,30,38,0)');
    foldGrad.addColorStop(0.45, 'rgba(22,30,38,0.18)');
    foldGrad.addColorStop(0.55, 'rgba(235,240,245,0.10)');
    foldGrad.addColorStop(1, 'rgba(22,30,38,0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(0, h * 0.46, w, h * 0.08);
    ctx.strokeStyle = 'rgba(24,32,40,0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.26);
    ctx.lineTo(w, h * 0.28);
    ctx.stroke();

    ctx.fillStyle = '#18222e';
    ctx.fillRect(20, 22, w - 40, 32);
    ctx.fillStyle = '#d4a23e';
    ctx.font = '700 14px ui-monospace, monospace';
    ctx.fillText('HELIOS-07 // SHIFT LOG', 30, 43);
    ctx.fillStyle = '#242e38';
    ctx.font = '600 12px ui-monospace, monospace';
    for (let row = 0; row < 11; row += 1) {
      ctx.fillStyle = row === 8 ? '#8f221e' : '#323e4a';
      ctx.fillRect(24, 76 + row * 28, (row % 3 === 0 ? 0.65 : 0.84) * (w - 48), 5);
      ctx.fillStyle = 'rgba(40,52,64,0.35)';
      ctx.fillRect(24, 86 + row * 28, 0.52 * (w - 48), 3);
    }
    // Faint coffee mug stain on corner of memo!
    ctx.strokeStyle = 'rgba(88, 50, 22, 0.44)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(248, 342, 42, 0, Math.PI * 2);
    ctx.stroke();
  });

  const blueprintMat = _sm({ map: blueprintTex, roughness: 0.86, metalness: 0.02 });
  const paperMat = _sm({ map: memoTex, roughness: 0.94, metalness: 0.0 });

  const docSpecs = [
    { pos: [-1.12, 5.028, -17.46], rotY: 0.28, w: 0.46, d: 0.34, mat: blueprintMat },
    { pos: [-0.82, 5.032, -17.34], rotY: -0.18, w: 0.26, d: 0.34, mat: paperMat },
    { pos: [1.46, 5.028, -17.38], rotY: 0.48, w: 0.25, d: 0.33, mat: paperMat },
    // Fallen files scattered near overturned office chair
    { pos: [-2.6, 4.022, -16.1], rotY: 0.82, w: 0.30, d: 0.40, mat: paperMat },
    { pos: [-2.15, 4.024, -15.65], rotY: -0.44, w: 0.48, d: 0.35, mat: blueprintMat },
    { pos: [-3.1, 4.022, -15.4], rotY: 1.25, w: 0.28, d: 0.36, mat: paperMat },
  ];
  for (const ds of docSpecs) {
    const sheet = _m(_bx(ds.w, 0.004, ds.d), ds.mat);
    sheet.position.set(ds.pos[0], ds.pos[1], ds.pos[2]);
    sheet.rotation.y = ds.rotY;
    indoorCtrlGroup.add(sheet);
  }

  // Handheld Masonite Clipboard with Chrome Spring Clip resting on desk
  const clipGrp = _g();
  clipGrp.position.set(0.66, 5.03, -17.55);
  clipGrp.rotation.y = -0.32;
  const board = _m(
    createBeveledBoxGeometry(0.24, 0.008, 0.33, 0.003, 1),
    _sm({ color: 0x5c432c, roughness: 0.82 })
  );
  const clipPaper = _m(_bx(0.21, 0.004, 0.28), paperMat);
  clipPaper.position.set(0, 0.006, 0.012);
  const springClip = _m(createBeveledBoxGeometry(0.11, 0.018, 0.036, 0.004, 1), chromeMat);
  springClip.position.set(0, 0.014, -0.14);
  clipGrp.add(board, clipPaper, springClip);
  indoorCtrlGroup.add(clipGrp);

  // Iter 2: Anatomically realistic overturned 5-star ergonomic swivel chair!
  const chair = createRealisticOfficeChair(fabricTex, darkMetal, chromeMat);
  chair.position.set(
    CONTROL_ROOM_OVERTURNED_CHAIR.x,
    CONTROL_ROOM_OVERTURNED_CHAIR.y,
    CONTROL_ROOM_OVERTURNED_CHAIR.z
  );
  chair.rotation.set(0.14, 0.65, Math.PI * 0.49);
  indoorCtrlGroup.add(chair);
  if (rectShadowMat) {
    indoorCtrlGroup.add(
      createContactShadowMesh(
        1.45,
        1.15,
        4.02,
        CONTROL_ROOM_OVERTURNED_CHAIR.x,
        CONTROL_ROOM_OVERTURNED_CHAIR.z,
        rectShadowMat
      )
    );
  }

  // Iter 5 & R09 Fix: Low-Gloss Porcelain-on-Steel Magnetic Duty Roster Whiteboard (zero white bloom halo!),
  // mitered satin-anodized extruded aluminum frame, full-length bottom marker tray, markers, felt eraser & 3 magnetic pins!
  const localizedRefreshers = [];
  const rosterCanvasObj = makeRedrawableCanvasTex(512, 340, (ctx, w, h, langArg) => {
    const sb = getStoryBoardContent(langArg);
    ctx.fillStyle = DUTY_ROSTER_BOARD_MATERIAL_SPEC.baseHex;
    ctx.fillRect(0, 0, w, h);
    // Subtle porcelain-on-steel edge shading & dry-erase ghosting patina (eliminates uniform flat white glare!)
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.52, w * 0.22, w * 0.5, h * 0.52, w * 0.72);
    vig.addColorStop(0, 'rgba(255, 255, 255, 0.02)');
    vig.addColorStop(1, 'rgba(28, 36, 46, 0.14)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    for (let sm = 0; sm < 5; sm += 1) {
      ctx.fillStyle = 'rgba(42, 54, 66, 0.045)';
      ctx.fillRect(30 + sm * 86, 68 + (sm % 3) * 62, 68, 22);
    }
    ctx.fillStyle = '#131921';
    ctx.fillRect(0, 0, w, 52);
    ctx.fillStyle = '#d8a642';
    ctx.font = '800 22px ui-monospace, monospace';
    ctx.fillText(sb.rosterHeader, 22, 34);

    ctx.strokeStyle = '#96a1ac';
    ctx.lineWidth = 1.5;
    for (let y = 94; y < h - 18; y += 40) {
      ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke();
    }
    ctx.fillStyle = '#1f2832';
    ctx.font = '600 16px ui-monospace, monospace';
    const normalYs = [82, 122, 162, 202];
    for (let i = 0; i < sb.rosterNormal.length; i += 1) {
      ctx.fillText(sb.rosterNormal[i], 20, normalYs[i]);
    }
    ctx.fillStyle = '#9c241e';
    ctx.font = '700 17px ui-monospace, monospace';
    const alertYs = [248, 290];
    for (let i = 0; i < sb.rosterAlert.length; i += 1) {
      ctx.fillText(sb.rosterAlert[i], 20, alertYs[i]);
    }
  });
  const rosterTex = rosterCanvasObj.tex;
  localizedRefreshers.push((lang) => rosterCanvasObj.redraw(lang));
  const rosterFaceMat = _sm({
    color: DUTY_ROSTER_BOARD_MATERIAL_SPEC.color,
    map: rosterTex,
    emissive: DUTY_ROSTER_BOARD_MATERIAL_SPEC.emissiveHex,
    emissiveMap: rosterTex,
    emissiveIntensity: DUTY_ROSTER_BOARD_MATERIAL_SPEC.emissiveIntensity,
    roughness: DUTY_ROSTER_BOARD_MATERIAL_SPEC.roughness,
    metalness: DUTY_ROSTER_BOARD_MATERIAL_SPEC.metalness,
  });
  // Satin-anodized extruded aluminum trim & accessories (matches wornSteel PBR bucket r=0.42/m=0.78 -> 0 extra DCs!)
  const satinAlumMat = _sm({ color: 0x8a97a4, roughness: 0.42, metalness: 0.78 });
  const markerBarrelMat = _sm({ color: 0xb6bec6, roughness: 0.46, metalness: 0.74 });
  const pinRedMat = _sm({ color: 0xb43028, roughness: 0.42, metalness: 0.76 });
  const pinAmberMat = _sm({ color: 0xc99628, roughness: 0.42, metalness: 0.76 });
  const pinBlueMat = _sm({ color: 0x2f6ba8, roughness: 0.42, metalness: 0.76 });

  const rosterGrp = _g();
  rosterGrp.position.set(4.5, 6.25, -21.55);
  const rosterFace = _m(_bx(1.88, 1.24, 0.028), rosterFaceMat);
  const frameT = _m(createBeveledBoxGeometry(1.98, 0.052, 0.052, 0.008, 1), satinAlumMat);
  frameT.position.y = 0.638;
  const frameB = frameT.clone();
  frameB.position.y = -0.638;
  const frameL = _m(createBeveledBoxGeometry(0.052, 1.32, 0.052, 0.008, 1), satinAlumMat);
  frameL.position.x = -0.962;
  const frameR = frameL.clone();
  frameR.position.x = 0.962;
  // Mitered satin-anodized extruded corner cap blocks
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const miter = _m(_bx(0.058, 0.058, 0.056), darkMetal);
      miter.position.set(sx * 0.962, sy * 0.638, 0.002);
      rosterGrp.add(miter);
    }
  }
  // Full-length bottom satin-anodized aluminum marker tray + raised front lip + polymer end-caps
  const markerTray = _m(createBeveledBoxGeometry(1.88, 0.018, 0.088, 0.004, 1), satinAlumMat);
  markerTray.position.set(0.0, -0.662, 0.054);
  const trayLip = _m(_bx(1.88, 0.022, 0.010), satinAlumMat);
  trayLip.position.set(0.0, -0.654, 0.094);
  for (const ex of [-0.942, 0.942]) {
    const endCap = _m(_bx(0.014, 0.026, 0.094), darkMetal);
    endCap.position.set(ex, -0.656, 0.054);
    rosterGrp.add(endCap);
  }
  // Dry-erase black & red markers (distinct barrels + colored snap caps resting in tray)
  const addDryEraseMarker = (mx, mz, capMat) => {
    const barrel = _m(_cy(0.010, 0.010, 0.105, 10), markerBarrelMat);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(mx - 0.018, -0.642, mz);
    const cap = _m(_cy(0.011, 0.011, 0.042, 10), capMat);
    cap.rotation.z = Math.PI / 2;
    cap.position.set(mx + 0.052, -0.642, mz);
    rosterGrp.add(barrel, cap);
  };
  addDryEraseMarker(-0.56, 0.058, darkMetal);
  addDryEraseMarker(-0.32, 0.068, pinRedMat);
  // Felt block eraser (charcoal felt pad + satin-aluminum grip spine)
  const eraserFelt = _m(_bx(0.145, 0.016, 0.052), darkMetal);
  eraserFelt.position.set(0.14, -0.644, 0.056);
  const eraserGrip = _m(createBeveledBoxGeometry(0.148, 0.022, 0.054, 0.005, 1), satinAlumMat);
  eraserGrip.position.set(0.14, -0.628, 0.056);
  // 3 small colored magnetic pins holding inspection entries onto porcelain steel face
  const pinGeo = _cy(0.017, 0.019, 0.012, 10);
  pinGeo.rotateX(Math.PI / 2);
  for (const [px, py, pMat] of [
    [-0.84, 0.34, pinBlueMat],
    [0.82, -0.18, pinRedMat],
    [0.82, 0.14, pinAmberMat],
  ]) {
    const pin = _m(pinGeo, pMat);
    pin.position.set(px, py, 0.019);
    rosterGrp.add(pin);
  }
  rosterGrp.add(rosterFace, frameT, frameB, frameL, frameR, markerTray, trayLip, eraserFelt, eraserGrip);
  indoorCtrlGroup.add(rosterGrp);

  // =========================================================================
  // 2. DISTINCT HANDWRITTEN MAINTENANCE NOTICES CLEANLY MOUNTED ON CABINETS A & B
  // =========================================================================
  const makeNotice = (getLines) => {
    const obj = makeRedrawableCanvasTex(256, 288, (ctx, w, h, langArg) => {
      const [title, l1, l2, warn, sig] = getLines(langArg);
      ctx.fillStyle = '#e5d8a8';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(70,58,36,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(3, 3, w - 6, h - 6);
      ctx.fillStyle = '#c4962c';
      ctx.fillRect(w * 0.34, 0, w * 0.32, 18);
      ctx.fillStyle = '#1f2328';
      ctx.textAlign = 'center';
      ctx.font = '700 20px sans-serif';
      ctx.fillText(title, w * 0.5, 56);
      ctx.textAlign = 'left';
      ctx.font = '600 16px sans-serif';
      ctx.fillText(l1, 18, 104);
      ctx.fillText(l2, 18, 138);
      ctx.fillStyle = '#b52822';
      ctx.font = '700 17px sans-serif';
      ctx.fillText(warn, 18, 190);
      ctx.fillStyle = '#333b44';
      ctx.font = '600 15px monospace';
      ctx.fillText(sig, 18, 248);
    });
    localizedRefreshers.push((lang) => obj.redraw(lang));
    return obj.tex;
  };

  const noteMatA = _sm({
    map: makeNotice((lang) => getStoryBoardContent(lang).noteA),
    roughness: 0.85,
  });
  const noteMatB = _sm({
    map: makeNotice((lang) => getStoryBoardContent(lang).noteB),
    roughness: 0.85,
  });
  // R06 Rework: Seat yellow maintenance sticky notes 100% flush on the screen-left bezel margin of Switchgear A & B,
  // completely clear (> 1.15m separated!) of the screen-right T-handle latch, red LOTO padlock & hanging DANGER tag!
  const noteA = _m(_pl(0.24, 0.28), noteMatA);
  noteA.position.set(-49.142, 5.02, 4.08);
  noteA.rotation.y = Math.PI / 2;
  noteA.rotation.z = -0.05;
  const noteB = _m(_pl(0.24, 0.28), noteMatB);
  noteB.name = 'breaker_b_sticky_note';
  noteB.userData.skipReflection = true;
  noteB.position.set(49.142, 1.02, 2.92);
  noteB.rotation.y = -Math.PI / 2;
  noteB.rotation.z = 0.04;
  group.add(noteA, noteB);

  // =========================================================================
  // 3. ITER 20-22: OPEN HOLLOW MECHANIC TOOLBOXES, WRENCHES, SCREWDRIVERS & RIBBED FLASHLIGHTS
  // =========================================================================
  for (const [tx, ty, tz, rotY, isCtrlIndoor] of [
    [-47.8, 4.0, 5.25, 0.35, false],
    [47.6, 0.0, 5.35, -0.52, false],
    [2.4, 4.02, -16.2, 0.85, true],
  ]) {
    const tb = createDetailedMechanicsToolbox(redToolboxMat, darkMetal, wornSteel, chromeMat, rustedHingeMat);
    tb.position.set(tx, ty, tz);
    tb.rotation.y = rotY;
    const targetParent = isCtrlIndoor ? indoorCtrlGroup : group;
    targetParent.add(tb);
    if (rectShadowMat) {
      targetParent.add(createContactShadowMesh(1.05, 0.72, ty, tx, tz, rectShadowMat));
    }
  }

  // =========================================================================
  // 4. PATCHED FENCE REPAIR PLATES WITH CORNER BOLTS & OLD WALL BULLET SCARS
  // =========================================================================
  const patchMat = _sm({ color: 0x736355, roughness: 0.72, metalness: 0.55 });
  const patchSpecs = [
    { pos: [-18.2, 4.82, -8.36], w: 1.4, h: 0.78 },
    { pos: [24.6, 4.78, -8.36], w: 1.65, h: 0.72 },
    { pos: [-4.5, 0.95, 34.04], w: 1.5, h: 0.76 },
  ];
  for (const ps of patchSpecs) {
    const plate = _m(createBeveledBoxGeometry(ps.w, ps.h, 0.06, 0.01, 1), patchMat);
    plate.position.set(ps.pos[0], ps.pos[1], ps.pos[2]);
    plate.rotation.z = 0.04;
    const brace = _m(createBeveledBoxGeometry(ps.w * 1.08, 0.08, 0.09, 0.01, 1), darkMetal);
    brace.position.set(ps.pos[0], ps.pos[1], ps.pos[2] + 0.03);
    brace.rotation.z = -0.35;
    group.add(plate, brace);
  }

  const oldBulletTex = createBulletHoleTexture();
  const oldBulletMat = _bm({
    map: oldBulletTex,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  oldBulletMat.userData.skipReflection = true;
  const scarGeo = _pl(0.18, 0.18);
  const oldScars = [
    [-2.45, 5.42, -9.67], [-2.18, 5.18, -9.67], [-2.68, 5.71, -9.67],
    [2.12, 5.34, -9.67], [2.42, 4.98, -9.67],
    [-0.45, 4.86, -1.72], [0.12, 4.72, -1.72], [0.58, 4.95, -1.72],
  ];
  for (const [sx, sy, sz] of oldScars) {
    const scar = _m(scarGeo, oldBulletMat);
    scar.position.set(sx, sy, sz);
    scar.rotation.z = sx * 3.1;
    group.add(scar);
  }

  // =========================================================================
  // 5. FADED STENCILED WALL SLOGANS, SECTOR NUMBERS & PIPE FLOW LABELS
  // =========================================================================
  function addWallStencil(x, y, z, rotY, w, h, line1OrFn, line2, accent = '#d8e0e8', targetParent = group) {
    const aspect = w / Math.max(0.1, h);
    const texW = aspect > 3.0 ? 512 : 384;
    const texH = 160;
    const isDynamic = typeof line1OrFn === 'function';
    const stencilObj = makeRedrawableCanvasTex(texW, texH, (ctx, cw, ch, langArg) => {
      const [l1, l2] = isDynamic ? line1OrFn(langArg) : [line1OrFn, line2];
      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = 'rgba(18, 24, 32, 0.34)';
      ctx.fillRect(0, 0, cw, ch);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.58;
      ctx.lineWidth = 4;
      ctx.strokeRect(8, 8, cw - 16, ch - 16);
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.92;
      ctx.font = `800 ${aspect > 3.0 ? 40 : 34}px ui-monospace, monospace`;
      ctx.fillText(l1, 22, 68);
      let subPx = aspect > 3.0 ? 22 : 20;
      ctx.font = `700 ${subPx}px sans-serif`;
      if (typeof ctx.measureText === 'function') {
        const mw = ctx.measureText(l2)?.width || 0;
        const maxW = cw - 44;
        if (mw > maxW && mw > 0) {
          subPx = Math.max(13, Math.floor(subPx * (maxW / mw) * 0.96));
          ctx.font = `700 ${subPx}px sans-serif`;
        }
      }
      ctx.fillText(l2, 22, 118);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 0.22;
      for (let i = 0; i < 16; i += 1) {
        ctx.fillRect((i * 47) % cw, (i * 29) % ch, 16, 5);
      }
    });
    if (isDynamic) {
      localizedRefreshers.push((lang) => stencilObj.redraw(lang));
    }
    const m = _m(
      _pl(w, h),
      _bm({
        map: stencilObj.tex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      })
    );
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    targetParent.add(m);
  }

  // R05 Fix: Positioned flush on concrete wall inside unobstructed Bay 2 (between ribs z=47.6 & z=49.8),
  // cleanly below twin overhead pipes (y=2.40, 2.85) and cleanly above RMC conduit & NEMA 4X box (y<=1.83)!
  addWallStencil(
    TUNNEL_WALL_STENCIL_BOUNDS.x,
    TUNNEL_WALL_STENCIL_BOUNDS.y,
    TUNNEL_WALL_STENCIL_BOUNDS.z,
    Math.PI / 2,
    TUNNEL_WALL_STENCIL_BOUNDS.width,
    TUNNEL_WALL_STENCIL_BOUNDS.height,
    'HELIOS-07',
    'EST. 1986 · EL. 1,472M',
    '#eab547',
    tunnelDecalGroup
  );
  addWallStencil(
    -TUNNEL_WALL_STENCIL_BOUNDS.x,
    TUNNEL_WALL_STENCIL_BOUNDS.y,
    TUNNEL_WALL_STENCIL_BOUNDS.z,
    -Math.PI / 2,
    TUNNEL_WALL_STENCIL_BOUNDS.width,
    TUNNEL_WALL_STENCIL_BOUNDS.height,
    (lang) => getStoryBoardContent(lang).stencilTunnel,
    '',
    '#d8e2ec',
    tunnelDecalGroup
  );
  addWallStencil(-49.2, 6.2, -9.2, 0, 3.6, 1.45, (lang) => getStoryBoardContent(lang).stencilZoneA, '', '#eab547');
  addWallStencil(49.2, 2.4, -9.2, 0, 3.6, 1.45, (lang) => getStoryBoardContent(lang).stencilZoneB, '', '#68d6f0');
  // R05 Fix: Seated 100% cleanly on Pier -24 concrete face right of the relocated hydrological staff gauge (zero overlap!)
  addWallStencil(
    DAM_CREST_STENCIL_BOUNDS.x,
    DAM_CREST_STENCIL_BOUNDS.y,
    DAM_CREST_STENCIL_BOUNDS.z,
    0,
    DAM_CREST_STENCIL_BOUNDS.width,
    DAM_CREST_STENCIL_BOUNDS.height,
    'HELIOS DAM',
    'SECTOR 07 · CREST +1,472M',
    '#d6e2ee'
  );
  addWallStencil(-21.0, 6.08, 8.15, Math.PI, 2.4, 0.72, 'COOL-B2 →', 'H2O MAINLINE // 8.4 BAR', '#8ecae6');

  let lastStoryLang = getLang();
  const refreshStorySignLanguage = (langOverride = null) => {
    const lang = langOverride || getLang();
    if (lang === lastStoryLang) return false;
    lastStoryLang = lang;
    for (let i = 0; i < localizedRefreshers.length; i += 1) {
      localizedRefreshers[i](lang);
    }
    return true;
  };

  return { group, indoorCtrlGroup, mugEntries, dynamicRoots, rosterFaceMat, refreshStorySignLanguage };
}
