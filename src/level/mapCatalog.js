// Multi-Map Tactical Operations Catalog & Pure-Data Blueprints
// Zero Three.js imports so all maps run headless in Node unit tests for collision, LOS & route validation.
// Includes:
// 1. helios_dam   — HELIOS-07 Hydroelectric Dam (original 50-pass alpine storm facility)
// 2. harbor_docks — North Harbor Container Docks (foggy coastal CQB container maze & gantry piers)
// 3. arctic_relay — Arctic Relay Outpost (moonlit polar snow ridge, radar domes & summit helipad)
// 4. foundry_core — Ironworks Foundry (ember-lit multi-tier steel smelting plant & molten slag pit)

import { createLevelData } from './levelData.js';

export const DEFAULT_MAP_ID = 'helios_dam';
export const MAP_STORAGE_KEY = 'gun_selected_map_v1';

export const MAP_CATALOG = [
  {
    id: 'helios_dam',
    code: 'OP-01 · SECTOR 07',
    nameKey: 'map.helios.name',
    tagKey: 'map.helios.tag',
    descKey: 'map.helios.desc',
    weatherKey: 'map.helios.weather',
    elevationText: 'EL. 1,472M',
    guardCount: 1,
    accentHex: '#EAB547',
    atmosphere: {
      skyColor: 0x091423,
      fogColor: 0x0a1626,
      fogDensityScale: 1.0,
      fogNear: [0.036, 0.074, 0.128],
      fogFar: [0.115, 0.198, 0.302],
      skyHorizon: [0.095, 0.175, 0.275],
      skyZenith: [0.022, 0.048, 0.098],
      skyWarmGlow: [0.45, 0.32, 0.16],
      rainVisible: true,
      splashVisible: true,
      lightningEnabled: true,
    },
  },
  {
    id: 'harbor_docks',
    code: 'OP-02 · PIER 09',
    nameKey: 'map.harbor.name',
    tagKey: 'map.harbor.tag',
    descKey: 'map.harbor.desc',
    weatherKey: 'map.harbor.weather',
    elevationText: 'EL. +4M',
    guardCount: 4,
    accentHex: '#4FD1C5',
    atmosphere: {
      skyColor: 0x091820,
      fogColor: 0x0c2028,
      fogDensityScale: 1.18,
      fogNear: [0.034, 0.088, 0.112],
      fogFar: [0.105, 0.205, 0.245],
      skyHorizon: [0.085, 0.195, 0.235],
      skyZenith: [0.018, 0.052, 0.076],
      skyWarmGlow: [0.52, 0.34, 0.14],
      rainVisible: true,
      splashVisible: true,
      lightningEnabled: false,
    },
  },
  {
    id: 'arctic_relay',
    code: 'OP-03 · RIDGE 14',
    nameKey: 'map.arctic.name',
    tagKey: 'map.arctic.tag',
    descKey: 'map.arctic.desc',
    weatherKey: 'map.arctic.weather',
    elevationText: 'EL. 2,840M',
    guardCount: 4,
    accentHex: '#7CC6FF',
    atmosphere: {
      skyColor: 0x132438,
      fogColor: 0x1b334d,
      fogDensityScale: 1.12,
      fogNear: [0.095, 0.165, 0.245],
      fogFar: [0.225, 0.335, 0.455],
      skyHorizon: [0.195, 0.305, 0.435],
      skyZenith: [0.045, 0.092, 0.168],
      skyWarmGlow: [0.24, 0.34, 0.46],
      rainVisible: true,
      splashVisible: false,
      lightningEnabled: false,
    },
  },
  {
    id: 'foundry_core',
    code: 'OP-04 · FURNACE 04',
    nameKey: 'map.foundry.name',
    tagKey: 'map.foundry.tag',
    descKey: 'map.foundry.desc',
    weatherKey: 'map.foundry.weather',
    elevationText: 'EL. 310M',
    guardCount: 5,
    accentHex: '#F06A3E',
    atmosphere: {
      skyColor: 0x1b0e0c,
      fogColor: 0x24130f,
      fogDensityScale: 0.92,
      fogNear: [0.115, 0.048, 0.032],
      fogFar: [0.285, 0.125, 0.072],
      skyHorizon: [0.295, 0.128, 0.078],
      skyZenith: [0.072, 0.032, 0.028],
      skyWarmGlow: [0.72, 0.28, 0.10],
      rainVisible: false,
      splashVisible: false,
      lightningEnabled: false,
    },
  },
];

export function getMapMeta(mapId = DEFAULT_MAP_ID) {
  return MAP_CATALOG.find((m) => m.id === mapId) || MAP_CATALOG[0];
}

export function isValidMapId(mapId) {
  return MAP_CATALOG.some((m) => m.id === mapId);
}

export function parseMapQueryParam(search = '') {
  try {
    const raw = new URLSearchParams(String(search || '')).get('map');
    if (raw && isValidMapId(raw)) return raw;
  } catch {
    // ignore malformed search
  }
  return null;
}

function createBlueprintBuilder() {
  const boxes = [];
  const ramps = [];
  const visualStairs = [];
  const guideLines = [];
  const signs = [];
  const lights = [];
  const surfaceVolumes = [];
  const indoorZones = [];

  function addBox(def) {
    boxes.push({
      id: def.id || `box_${boxes.length}`,
      minX: def.minX,
      maxX: def.maxX,
      minY: def.minY,
      maxY: def.maxY,
      minZ: def.minZ,
      maxZ: def.maxZ,
      color: def.color ?? 0x3b4859,
      tag: def.tag || 'structure',
      active: def.active !== false,
      blocksMovement: def.blocksMovement !== false,
      blocksBullets: def.blocksBullets !== false,
      blocksSight: def.blocksSight !== false,
      visualOnly: Boolean(def.visualOnly),
      emissive: def.emissive ?? 0x000000,
      emissiveIntensity: def.emissiveIntensity ?? 0,
      zone: def.zone || 'general',
    });
  }

  function addFloor(id, minX, maxX, minZ, maxZ, topY, color = 0x2c3644, thickness = 1.2, zone = 'general') {
    addBox({ id, minX, maxX, minY: topY - thickness, maxY: topY, minZ, maxZ, color, tag: 'floor', zone });
  }

  function addWall(id, minX, maxX, minY, maxY, minZ, maxZ, color = 0x3f4c5e, zone = 'general', tag = 'wall') {
    addBox({ id, minX, maxX, minY, maxY, minZ, maxZ, color, tag, zone });
  }

  function addCover(id, cx, cz, width, depth, baseY, height = 1.32, color = 0x566475, zone = 'general') {
    addBox({
      id,
      minX: cx - width / 2,
      maxX: cx + width / 2,
      minY: baseY,
      maxY: baseY + height,
      minZ: cz - depth / 2,
      maxZ: cz + depth / 2,
      color,
      tag: 'cover',
      zone,
    });
  }

  function addRamp(def) {
    ramps.push({
      id: def.id || `ramp_${ramps.length}`,
      minX: def.minX,
      maxX: def.maxX,
      minZ: def.minZ,
      maxZ: def.maxZ,
      yStart: def.yStart,
      yEnd: def.yEnd,
      thickness: def.thickness ?? 0.8,
      axis: def.axis,
      dir: def.dir,
      color: def.color ?? 0x384556,
      tag: def.tag || 'ramp',
      zone: def.zone || 'general',
    });
  }

  function addGuideLine(x1, z1, x2, z2, y, width = 0.28) {
    guideLines.push({ x1, z1, x2, z2, y: y + 0.025, width });
  }

  return {
    boxes,
    ramps,
    visualStairs,
    guideLines,
    signs,
    lights,
    surfaceVolumes,
    indoorZones,
    addBox,
    addFloor,
    addWall,
    addCover,
    addRamp,
    addGuideLine,
  };
}

// ============================================================================
// MAP 2: NORTH HARBOR CONTAINER DOCKS (CQB Container Maze & Gantry Piers)
// ============================================================================
function createHarborDocksData() {
  const b = createBlueprintBuilder();

  // Main continuous wet asphalt pier apron (Y = 0)
  b.addFloor('harbor_apron', -48, 48, -32, 44, 0, 0x26313b, 2.0, 'apron');
  // North extraction jetty protruding into harbor basin (Z = -44..-32)
  b.addFloor('harbor_jetty', -12, 12, -44, -31.8, 0, 0x2e3b46, 2.0, 'pier');
  // Harbor water basin perimeter below Y=0
  b.addFloor('harbor_sea_floor', -64, 64, -52, -32, -2.6, 0x0c1e2a, 0.8, 'water');
  b.surfaceVolumes.push({
    id: 'harbor_water_n',
    minX: -62, maxX: 62, minY: -1.7, maxY: -1.4, minZ: -52, maxZ: -32.2,
    surface: 'water',
  });

  // South Security Gatehouse (Safe Zone Spawn, Z = 36..44)
  b.addWall('gate_w', -8.0, -7.2, 0, 4.4, 36.0, 44.0, 0x3a4856, 'spawn');
  b.addWall('gate_e', 7.2, 8.0, 0, 4.4, 36.0, 44.0, 0x3a4856, 'spawn');
  b.addWall('gate_s', -8.0, 8.0, 0, 4.4, 43.2, 44.2, 0x34424f, 'spawn');
  b.addWall('gate_roof', -8.2, 8.2, 4.2, 4.8, 36.0, 44.2, 0x2a3642, 'spawn');
  b.indoorZones.push({ minX: -8.0, maxX: 8.0, minY: 0, maxY: 4.5, minZ: 36.0, maxZ: 44.2 });

  // Perimeter seawalls & port fences
  b.addWall('port_bound_s_w', -49, -7.8, 0, 5.2, 43.2, 44.4, 0x2c3844, 'perimeter');
  b.addWall('port_bound_s_e', 7.8, 49, 0, 5.2, 43.2, 44.4, 0x2c3844, 'perimeter');
  b.addWall('port_bound_w', -49.2, -48.0, 0, 6.0, -33, 44.4, 0x2c3844, 'perimeter');
  b.addWall('port_bound_e', 48.0, 49.2, 0, 6.0, -33, 44.4, 0x2c3844, 'perimeter');
  b.addWall('seawall_n_w', -48.5, -12.0, 0, 1.35, -32.6, -31.8, 0x4b5c6a, 'pier', 'railing');
  b.addWall('seawall_n_e', 12.0, 48.5, 0, 1.35, -32.6, -31.8, 0x4b5c6a, 'pier', 'railing');
  b.addWall('jetty_rail_w', -12.4, -11.8, 0, 1.25, -44.2, -32.0, 0x4b5c6a, 'pier', 'railing');
  b.addWall('jetty_rail_e', 11.8, 12.4, 0, 1.25, -44.2, -32.0, 0x4b5c6a, 'pier', 'railing');
  b.addWall('jetty_stop_n', -12.4, 12.4, 0, 1.25, -44.6, -43.9, 0x4b5c6a, 'pier', 'railing');

  // South Apron jersey barriers
  b.addCover('apron_cov_c', 0, 30.5, 4.4, 0.95, 0, 1.28, 0x5d6b78, 'apron');
  b.addCover('apron_cov_w', -15, 31.5, 3.6, 0.95, 0, 1.28, 0x5d6b78, 'apron');
  b.addCover('apron_cov_e', 15, 31.5, 3.6, 0.95, 0, 1.28, 0x5d6b78, 'apron');

  // ZONE A (West Container Yard, X=-44..-13, Z=-4..+26): Staggered colorful ISO shipping containers!
  b.addBox({ id: 'cont_a1', minX: -34, maxX: -24, minY: 0, maxY: 2.9, minZ: 20, maxZ: 23.2, color: 0x8f332c, tag: 'cover', zone: 'zoneA' });
  b.addBox({ id: 'cont_a1_top', minX: -34, maxX: -24, minY: 2.9, maxY: 5.8, minZ: 20, maxZ: 23.2, color: 0x2b5578, tag: 'structure', zone: 'zoneA' });
  b.addBox({ id: 'cont_a2', minX: -21, maxX: -14, minY: 0, maxY: 2.9, minZ: 12, maxZ: 15.2, color: 0x9b7128, tag: 'cover', zone: 'zoneA' });
  b.addBox({ id: 'cont_a3', minX: -43, maxX: -39.8, minY: 0, maxY: 2.9, minZ: 12, maxZ: 22, color: 0x2f5e56, tag: 'cover', zone: 'zoneA' });
  b.addBox({ id: 'cont_a4', minX: -34, maxX: -24, minY: 0, maxY: 2.9, minZ: 3.5, maxZ: 6.7, color: 0x3a4d60, tag: 'cover', zone: 'zoneA' });
  b.addBox({ id: 'cont_a5', minX: -43, maxX: -39.8, minY: 0, maxY: 5.8, minZ: -6, maxZ: 2, color: 0x8f332c, tag: 'structure', zone: 'zoneA' });
  b.addCover('yard_a_cov1', -28, 13.5, 2.8, 1.1, 0, 1.28, 0x586875, 'zoneA');
  b.addCover('yard_a_cov2', -18, 2.0, 2.8, 1.1, 0, 1.28, 0x586875, 'zoneA');

  // West Elevated Crane Catwalk (Y=0 -> +3.2) overlooking container alleys!
  b.addRamp({ id: 'harbor_ramp_w', minX: -47.2, maxX: -43.5, minZ: 14, maxZ: 24, yStart: 0, yEnd: 3.2, axis: 'z', dir: -1, color: 0x3b4c5c, zone: 'zoneA' });
  b.addFloor('harbor_catwalk_w', -47.4, -43.4, -4, 14.2, 3.2, 0x3b4c5c, 0.5, 'zoneA');
  b.addRamp({ id: 'harbor_ramp_w_n', minX: -47.2, maxX: -43.5, minZ: -14, maxZ: -4, yStart: 3.2, yEnd: 0, axis: 'z', dir: -1, color: 0x3b4c5c, zone: 'zoneA' });

  // Breaker Cabinet A (West Crane Substation, facing +X at X=-44.8, Z=7.0, Y=3.2 on catwalk? Put on ground pier at X=-46.5? Better: ground level X=-37.5, Z=8.5 open bay!)
  b.addBox({
    id: 'breaker_cabinet_A',
    minX: -39.2, maxX: -37.8, minY: 0.0, maxY: 2.1, minZ: 7.6, maxZ: 9.4,
    color: 0x2c4457, tag: 'interactable_A', zone: 'zoneA',
  });

  // ZONE B (East Reefer & Customs Yard, X=+13..+44, Z=-4..+26)
  b.addBox({ id: 'cont_b1', minX: 24, maxX: 34, minY: 0, maxY: 2.9, minZ: 20, maxZ: 23.2, color: 0x2b5578, tag: 'cover', zone: 'zoneB' });
  b.addBox({ id: 'cont_b1_top', minX: 24, maxX: 34, minY: 2.9, maxY: 5.8, minZ: 20, maxZ: 23.2, color: 0x8f332c, tag: 'structure', zone: 'zoneB' });
  b.addBox({ id: 'cont_b2', minX: 14, maxX: 21, minY: 0, maxY: 2.9, minZ: 11, maxZ: 14.2, color: 0x3d5c66, tag: 'cover', zone: 'zoneB' });
  b.addBox({ id: 'cont_b3', minX: 39.8, maxX: 43.0, minY: 0, maxY: 2.9, minZ: 12, maxZ: 22, color: 0x9b7128, tag: 'cover', zone: 'zoneB' });
  b.addBox({ id: 'cont_b4', minX: 24, maxX: 34, minY: 0, maxY: 2.9, minZ: 2.5, maxZ: 5.7, color: 0x2f5e56, tag: 'cover', zone: 'zoneB' });
  // East Customs Roof Shed over Breaker B
  b.addWall('customs_roof_b', 33.5, 47.8, 5.4, 6.0, 2.0, 14.0, 0x263540, 'zoneB');
  b.indoorZones.push({ minX: 33.5, maxX: 47.8, minY: 0, maxY: 5.5, minZ: 2.0, maxZ: 14.0 });
  b.addCover('yard_b_cov1', 28, 13.0, 2.8, 1.1, 0, 1.28, 0x586875, 'zoneB');
  b.addCover('yard_b_cov2', 18, 2.0, 2.8, 1.1, 0, 1.28, 0x586875, 'zoneB');

  // Breaker Cabinet B (East Shore-Power Switchgear, facing -X at X=45.6, Z=8.0)
  b.addBox({
    id: 'breaker_cabinet_B',
    minX: 45.6, maxX: 47.0, minY: 0.0, maxY: 2.1, minZ: 7.1, maxZ: 8.9,
    color: 0x264652, tag: 'interactable_B', zone: 'zoneB',
  });

  // Central Plaza Covers & Port Dispatch Control Building (X=-9..+9, Z=-18..-6, Y=0..+4.8)
  b.addCover('harbor_mid_c1', 0, 8.5, 4.2, 1.0, 0, 1.32, 0x5d6e7d, 'courtyard');
  b.addCover('harbor_mid_w', -12, -2.5, 3.2, 1.0, 0, 1.32, 0x5d6e7d, 'courtyard');
  b.addCover('harbor_mid_e', 12, -2.5, 3.2, 1.0, 0, 1.32, 0x5d6e7d, 'courtyard');
  b.addCover('harbor_mid_s', 0, -0.5, 3.6, 0.95, 0, 1.28, 0x5d6e7d, 'courtyard');

  b.addWall('disp_w', -9.6, -8.8, 0, 4.8, -18.2, -5.8, 0x415262, 'control');
  b.addWall('disp_e', 8.8, 9.6, 0, 4.8, -18.2, -5.8, 0x415262, 'control');
  b.addWall('disp_n', -9.6, 9.6, 0, 4.8, -18.4, -17.6, 0x415262, 'control');
  b.addWall('disp_s_l', -9.6, -1.6, 0, 4.8, -6.4, -5.6, 0x485b6d, 'control');
  b.addWall('disp_s_r', 1.6, 9.6, 0, 4.8, -6.4, -5.6, 0x485b6d, 'control');
  b.addWall('disp_s_lintel', -1.6, 1.6, 2.9, 4.8, -6.4, -5.6, 0x485b6d, 'control');
  b.addWall('disp_roof', -9.9, 9.9, 4.6, 5.2, -18.6, -5.4, 0x2f3e4d, 'control');
  b.indoorZones.push({ minX: -9.6, maxX: 9.6, minY: 0, maxY: 4.8, minZ: -18.4, maxZ: -5.6 });

  b.addBox({
    id: 'control_door',
    minX: -1.56, maxX: 1.56, minY: 0.0, maxY: 2.86, minZ: -5.62, maxZ: -5.40,
    color: 0x7c3b2b, tag: 'control_door', zone: 'control', active: true,
  });
  b.addBox({ id: 'disp_desk', minX: -3.0, maxX: 3.0, minY: 0, maxY: 1.0, minZ: -15.2, maxZ: -13.8, color: 0x344656, tag: 'cover', zone: 'control' });

  // North Pier Covers flanking Extraction Jetty
  b.addBox({ id: 'cont_n_w', minX: -24, maxX: -15, minY: 0, maxY: 2.9, minZ: -25.5, maxZ: -22.3, color: 0x2b5578, tag: 'cover', zone: 'pier' });
  b.addBox({ id: 'cont_n_e', minX: 15, maxX: 24, minY: 0, maxY: 2.9, minZ: -25.5, maxZ: -22.3, color: 0x8f332c, tag: 'cover', zone: 'pier' });
  b.addCover('pier_cov_w', -5.8, -28.0, 3.0, 1.0, 0, 1.28, 0x627382, 'pier');
  b.addCover('pier_cov_e', 5.8, -28.0, 3.0, 1.0, 0, 1.28, 0x627382, 'pier');
  // Boarding cover flanking Extraction Boat dock
  b.addCover('boat_dock_cov_w', -3.6, -35.8, 2.2, 0.7, 0, 1.22, 0xc79222, 'pier');
  b.addCover('boat_dock_cov_e', 3.6, -35.8, 2.2, 0.7, 0, 1.22, 0xc79222, 'pier');

  // Yellow Safety Guide Lines
  b.addGuideLine(0, 36, 0, 27, 0, 0.34);
  b.addGuideLine(-36, 27, 36, 27, 0, 0.32);
  b.addGuideLine(-36, 27, -36, 8.5, 0, 0.30);
  b.addGuideLine(36, 27, 36, 8.0, 0, 0.30);
  b.addGuideLine(36, 8.0, 44.5, 8.0, 0, 0.30);
  b.addGuideLine(-36, -2.0, 36, -2.0, 0, 0.30);
  b.addGuideLine(0, -2.0, 0, -13.5, 0, 0.34);
  b.addGuideLine(-12.5, -2.0, -12.5, -28.0, 0, 0.28);
  b.addGuideLine(12.5, -2.0, 12.5, -28.0, 0, 0.28);
  b.addGuideLine(-12.5, -28.0, 12.5, -28.0, 0, 0.30);
  b.addGuideLine(0, -28.0, 0, -37.0, 0, 0.36);

  // Bilingual 3D Signs
  b.signs.push(
    { id: 'h_dir_a', text: '← A 西侧货柜区', subtext: '集装箱巷战 · 吊装栈道', enText: '← ZONE A CONTAINERS', enSubtext: 'CQB ALLEYS · CRANE CATWALK', x: -12, y: 2.3, z: 27.2, rotY: 0, width: 6.0, height: 1.9, bg: '#0f202c', fg: '#ffd24c', border: '#eab547', postBaseY: 0 },
    { id: 'h_dir_b', text: 'B 东侧冷链区 →', subtext: '岸电开关 · 海关雨棚', enText: 'ZONE B REEFER YARD →', enSubtext: 'SHORE POWER · CUSTOMS SHED', x: 12, y: 2.3, z: 27.2, rotY: 0, width: 6.0, height: 1.9, bg: '#0f202c', fg: '#6be6ff', border: '#4fd1c5', postBaseY: 0 },
    { id: 'h_ctrl', text: '港口调度控制室', subtext: 'PIER 09 · HARBOR DISPATCH', enText: 'HARBOR DISPATCH', enSubtext: 'PIER 09 · CENTRAL CONTROL', x: 0, y: 6.8, z: -5.5, rotY: 0, width: 10.6, height: 2.4, bg: '#122430', fg: '#ffffff', border: '#4fd1c5', postBaseY: 5.1 },
    { id: 'h_door', text: '应急门已锁定', subtext: '缺少 A、B 供电切断', x: 3.6, y: 2.1, z: -5.52, rotY: 0, width: 3.3, height: 1.4, bg: '#2c1215', fg: '#ff8a8a', border: '#ff5252', dynamic: 'doorStatus' },
    { id: 'h_brk_a', text: 'A 区岸电总闸', subtext: '长按 E 1.5秒 断电', x: -37.7, y: 3.0, z: 8.5, rotY: Math.PI / 2, width: 3.2, height: 1.25, bg: '#1c2530', fg: '#ffd24c', border: '#f2b705', dynamic: 'breakerA' },
    { id: 'h_brk_b', text: 'B 区岸电总闸', subtext: '长按 E 1.5秒 断电', x: 45.5, y: 3.0, z: 8.0, rotY: -Math.PI / 2, width: 3.2, height: 1.25, bg: '#182730', fg: '#6be6ff', border: '#38c8e8', dynamic: 'breakerB' },
    { id: 'h_pier', text: '北泊位快艇撤离点', subtext: 'PIER 09 · EXTRACTION LAUNCH', enText: 'NORTH PIER EXTRACTION', enSubtext: 'PIER 09 · PATROL LAUNCH', x: 0, y: 4.8, z: -33.0, rotY: 0, width: 6.8, height: 1.65, bg: '#102430', fg: '#ffffff', border: '#eab547', postBaseY: 0 }
  );

  // Zone Lights
  b.lights.push(
    { id: 'hl_spawn', x: 0, y: 3.9, z: 39.5, color: 0xffd088, intensity: 36, distance: 26, group: 'always', mount: { type: 'ceiling', ceilingY: 4.2 } },
    { id: 'hl_apron_w', x: -16, y: 6.8, z: 28, color: 0xffc472, intensity: 52, distance: 38, group: 'always', mount: { type: 'pole', poleX: -16, poleZ: 28, baseY: 0 } },
    { id: 'hl_apron_e', x: 16, y: 6.8, z: 28, color: 0xffc472, intensity: 52, distance: 38, group: 'always', mount: { type: 'pole', poleX: 16, poleZ: 28, baseY: 0 } },
    { id: 'hl_zoneA', x: -31, y: 8.6, z: 9.5, color: 0xffc660, intensity: 74, distance: 42, group: 'powerA', mount: { type: 'pole', poleX: -31, poleZ: 9.5, baseY: 0 } },
    { id: 'hl_zoneB', x: 39, y: 5.1, z: 8.0, color: 0x70f0df, intensity: 66, distance: 38, group: 'powerB', mount: { type: 'ceiling', ceilingY: 5.4 } },
    { id: 'hl_ctrl_out', x: 0, y: 6.4, z: -1.5, color: 0xffe0a0, intensity: 54, distance: 38, group: 'always', mount: { type: 'pole', poleX: -9.8, poleZ: -4.8, baseY: 0 } },
    { id: 'hl_ctrl_in', x: 0, y: 4.3, z: -12.5, color: 0xcff4ff, intensity: 44, distance: 24, group: 'always', mount: { type: 'ceiling', ceilingY: 4.6 }, noCone: true },
    { id: 'hl_pier_w', x: -10, y: 6.8, z: -32.5, color: 0x7ef2e2, intensity: 58, distance: 38, group: 'always', mount: { type: 'pole', poleX: -11.5, poleZ: -32.5, baseY: 0 } },
    { id: 'hl_pier_e', x: 10, y: 6.8, z: -32.5, color: 0xffd27a, intensity: 58, distance: 38, group: 'always', mount: { type: 'pole', poleX: 11.5, poleZ: -32.5, baseY: 0 } }
  );

  return {
    mapId: 'harbor_docks',
    isCustomMap: true,
    themeKind: 'harbor',
    fallbackZoneName: '北港集装箱码头',
    playerSpawn: { position: { x: 0, y: 0, z: 39.2 }, yaw: 0, pitch: 0 },
    menuCamera: { pos: [-22, 11.5, 35], lookAt: [2, 3.2, -16] },
    boxes: b.boxes,
    ramps: b.ramps,
    visualStairs: b.visualStairs,
    guideLines: b.guideLines,
    signs: b.signs,
    lights: b.lights,
    surfaceVolumes: b.surfaceVolumes,
    indoorZones: b.indoorZones,
    interactables: {
      breaker_A: { id: 'breaker_A', type: 'breaker', breakerKey: 'A', label: 'A 区岸电总闸', position: { x: -37.75, y: 1.3, z: 8.5 }, colliderId: 'breaker_cabinet_A', markerPosition: { x: -38.5, y: 3.1, z: 8.5 }, range: 2.4 },
      breaker_B: { id: 'breaker_B', type: 'breaker', breakerKey: 'B', label: 'B 区岸电总闸', position: { x: 45.55, y: 1.3, z: 8.0 }, colliderId: 'breaker_cabinet_B', markerPosition: { x: 46.3, y: 3.1, z: 8.0 }, range: 2.4 },
      recorder: { id: 'recorder', type: 'recorder', label: '橙色记录器', position: { x: 0, y: 1.25, z: -14.2 }, colliderId: null, markerPosition: { x: 0, y: 2.5, z: -14.2 }, range: 3.2 },
      winch: { id: 'winch', type: 'winch', label: '撤离快艇启动台', position: { x: 1.6, y: 1.2, z: -38.5 }, colliderId: null, markerPosition: { x: 0, y: 2.8, z: -38.5 }, range: 3.2 },
    },
    extractionZone: { minX: -4.2, maxX: 4.2, minY: -0.4, maxY: 3.8, minZ: -42.5, maxZ: -35.8 },
    doorTriggerZone: { minX: -4.5, maxX: 4.5, minY: -0.2, maxY: 3.6, minZ: -6.5, maxZ: -2.2 },
    enemies: [
      {
        id: 'harbor_guard_w',
        spawn: { x: -29.0, y: 0, z: 10.0 },
        yaw: 0.4,
        patrolWaypoints: [{ x: -36.0, y: 0, z: 14.0 }, { x: -21.0, y: 0, z: 8.0 }],
        alarmDestination: { x: -6.0, y: 0, z: -30.0 },
        alarmWaypoints: [{ x: -13.0, y: 0, z: -12.0 }, { x: -6.0, y: 0, z: -30.0 }],
      },
      {
        id: 'harbor_guard_e',
        spawn: { x: 29.0, y: 0, z: 9.0 },
        yaw: -0.5,
        patrolWaypoints: [{ x: 36.0, y: 0, z: 14.0 }, { x: 22.0, y: 0, z: 7.5 }],
        alarmDestination: { x: 6.0, y: 0, z: -30.0 },
        alarmWaypoints: [{ x: 13.0, y: 0, z: -12.0 }, { x: 6.0, y: 0, z: -30.0 }],
      },
      {
        id: 'harbor_guard_mid',
        spawn: { x: -4.5, y: 0, z: 2.0 },
        yaw: 0,
        patrolWaypoints: [{ x: -8.5, y: 0, z: 2.0 }, { x: 8.5, y: 0, z: 2.0 }],
        alarmDestination: { x: 0, y: 0, z: -26.0 },
        alarmWaypoints: [{ x: -12.5, y: 0, z: -12.0 }, { x: 0, y: 0, z: -26.0 }],
      },
      {
        id: 'harbor_guard_pier',
        spawn: { x: 0, y: 0, z: -29.5 },
        yaw: 0,
        patrolWaypoints: [{ x: -9.5, y: 0, z: -29.5 }, { x: 9.5, y: 0, z: -29.5 }],
        alarmDestination: { x: 0, y: 0, z: -33.5 },
        alarmWaypoints: [{ x: 0, y: 0, z: -33.5 }],
      },
    ],
    zones: [
      { name: '南门安检哨（安全区）', minX: -9, maxX: 9, minZ: 35, maxZ: 45 },
      { name: '南侧港务广场', minX: -48, maxX: 48, minZ: 24, maxZ: 36 },
      { name: 'A 区 · 西侧货柜区', minX: -48, maxX: -12, minZ: -6, maxZ: 24 },
      { name: 'B 区 · 东侧冷链区', minX: 12, maxX: 48, minZ: -6, maxZ: 24 },
      { name: '港口调度控制室', minX: -10, maxX: 10, minZ: -18.5, maxZ: -5.5 },
      { name: '中央集疏运广场', minX: -14, maxX: 14, minZ: -20, maxZ: 24 },
      { name: '北泊位快艇码头', minX: -48, maxX: 48, minZ: -45, maxZ: -20 },
    ],
  };
}

// ============================================================================
// MAP 3: ARCTIC RELAY OUTPOST (Moonlit Snow Ridge, Radar Array & Helipad)
// ============================================================================
function createArcticRelayData() {
  const b = createBlueprintBuilder();

  // South Frozen Valley Floor (Y = 0)
  b.addFloor('arctic_south_floor', -44, 44, 22, 44, 0, 0x9ab0c4, 2.0, 'south');
  // South Snow Bunker Spawn (Z = 36..44)
  b.addWall('abunk_w', -7.5, -6.7, 0, 4.4, 36, 44, 0x7d92a8, 'spawn');
  b.addWall('abunk_e', 6.7, 7.5, 0, 4.4, 36, 44, 0x7d92a8, 'spawn');
  b.addWall('abunk_s', -7.5, 7.5, 0, 4.4, 43.2, 44.2, 0x6f849a, 'spawn');
  b.addWall('abunk_roof', -7.8, 7.8, 4.2, 4.8, 36, 44.2, 0x5c7187, 'spawn');
  b.indoorZones.push({ minX: -7.5, maxX: 7.5, minY: 0, maxY: 4.5, minZ: 36, maxZ: 44.2 });

  // Snowbank & ice-trench covers on South Valley
  b.addCover('snow_cov_c', 0, 31.0, 4.8, 1.2, 0, 1.28, 0xb8cade, 'south');
  b.addCover('snow_cov_w', -17, 29.0, 4.0, 1.2, 0, 1.28, 0xb8cade, 'south');
  b.addCover('snow_cov_e', 17, 29.0, 4.0, 1.2, 0, 1.28, 0xb8cade, 'south');

  // West & East Snow Ramps climbing to Mid Ridge Plateau (Y = 0 -> +4)
  b.addRamp({ id: 'arctic_ramp_w', minX: -40, maxX: -26, minZ: 10, maxZ: 22.5, yStart: 0, yEnd: 4, axis: 'z', dir: -1, color: 0xa6bcd0, zone: 'zoneA' });
  b.addRamp({ id: 'arctic_ramp_e', minX: 26, maxX: 40, minZ: 10, maxZ: 22.5, yStart: 0, yEnd: 4, axis: 'z', dir: -1, color: 0xa6bcd0, zone: 'zoneB' });
  // Central Low Valley Retaining Wall (forces using West or East ridge ramps!)
  b.addWall('arctic_valley_wall', -26.0, 26.0, 0, 4.4, 10.0, 22.2, 0x73889e, 'south');

  // Mid Ridge Terrace spanning West Radar (A) <-> Central Telemetry Bunker <-> East Geothermal (B) at Y = +4
  b.addFloor('arctic_mid_terrace', -46, 46, -20, 10.5, 4, 0xa8bdd0, 4.8, 'courtyard');

  // ZONE A: West Phased-Array Radar Terrace (X=-45..-18, Y=+4)
  b.addBox({ id: 'radar_pedestal_1', minX: -41, maxX: -35, minY: 4, maxY: 8.6, minZ: -12, maxZ: -6, color: 0xd0dde8, tag: 'landmark', zone: 'zoneA' });
  b.addBox({ id: 'arctic_hut_a', minX: -30, maxX: -22, minY: 4, maxY: 7.4, minZ: 1.5, maxZ: 6.5, color: 0xc85822, tag: 'cover', zone: 'zoneA' });
  b.addCover('arctic_cov_a1', -34, 3.0, 3.2, 1.1, 4, 1.3, 0xc0d0df, 'zoneA');
  b.addCover('arctic_cov_a2', -24, -8.5, 3.4, 1.1, 4, 1.3, 0xc0d0df, 'zoneA');
  b.addBox({
    id: 'breaker_cabinet_A',
    minX: -44.2, maxX: -42.8, minY: 4.0, maxY: 6.1, minZ: -1.4, maxZ: 0.4,
    color: 0xc85822, tag: 'interactable_A', zone: 'zoneA',
  });

  // ZONE B: East Geothermal Generator Station (X=+18..+45, Y=+4)
  b.addBox({ id: 'geo_tank_1', minX: 35, maxX: 41, minY: 4, maxY: 7.8, minZ: -12, maxZ: -6, color: 0xc85822, tag: 'landmark', zone: 'zoneB' });
  b.addBox({ id: 'arctic_hut_b', minX: 22, maxX: 30, minY: 4, maxY: 7.4, minZ: 1.5, maxZ: 6.5, color: 0x3b5870, tag: 'cover', zone: 'zoneB' });
  b.addCover('arctic_cov_b1', 34, 3.0, 3.2, 1.1, 4, 1.3, 0xc0d0df, 'zoneB');
  b.addCover('arctic_cov_b2', 24, -8.5, 3.4, 1.1, 4, 1.3, 0xc0d0df, 'zoneB');
  b.addBox({
    id: 'breaker_cabinet_B',
    minX: 42.8, maxX: 44.2, minY: 4.0, maxY: 6.1, minZ: -1.4, maxZ: 0.4,
    color: 0x2a5670, tag: 'interactable_B', zone: 'zoneB',
  });

  // Central Telemetry Bunker (X=-9.5..+9.5, Z=-18..-6, Y=+4..+8.6)
  b.addCover('arctic_mid_c1', 0, 2.5, 4.4, 1.0, 4, 1.3, 0xbdd0e2, 'courtyard');
  b.addCover('arctic_mid_w', -13.5, -3.5, 3.0, 1.0, 4, 1.3, 0xbdd0e2, 'courtyard');
  b.addCover('arctic_mid_e', 13.5, -3.5, 3.0, 1.0, 4, 1.3, 0xbdd0e2, 'courtyard');
  b.addWall('tele_w', -9.8, -9.0, 4, 8.6, -18.2, -5.8, 0x5c7288, 'control');
  b.addWall('tele_e', 9.0, 9.8, 4, 8.6, -18.2, -5.8, 0x5c7288, 'control');
  b.addWall('tele_n', -9.8, 9.8, 4, 8.6, -18.4, -17.6, 0x5c7288, 'control');
  b.addWall('tele_s_l', -9.8, -1.6, 4, 8.6, -6.4, -5.6, 0x677e94, 'control');
  b.addWall('tele_s_r', 1.6, 9.8, 4, 8.6, -6.4, -5.6, 0x677e94, 'control');
  b.addWall('tele_s_lintel', -1.6, 1.6, 6.9, 8.6, -6.4, -5.6, 0x677e94, 'control');
  b.addWall('tele_roof', -10.2, 10.2, 8.4, 9.0, -18.6, -5.4, 0xc4d4e2, 'control');
  b.indoorZones.push({ minX: -9.8, maxX: 9.8, minY: 4, maxY: 8.6, minZ: -18.4, maxZ: -5.6 });

  b.addBox({
    id: 'control_door',
    minX: -1.56, maxX: 1.56, minY: 4.0, maxY: 6.86, minZ: -5.62, maxZ: -5.40,
    color: 0xc85822, tag: 'control_door', zone: 'control', active: true,
  });
  b.addBox({ id: 'tele_desk', minX: -3.0, maxX: 3.0, minY: 4, maxY: 5.0, minZ: -15.2, maxZ: -13.8, color: 0x3b4f64, tag: 'cover', zone: 'control' });

  // Twin Summit Ascent Ramps (Y = +4 -> +9) + North Summit Helipad (Z = -46..-32, Y = +9)
  b.addRamp({ id: 'arctic_summit_w', minX: -25, maxX: -17, minZ: -32.2, maxZ: -19.8, yStart: 4, yEnd: 9, axis: 'z', dir: -1, color: 0x9eb4c8, zone: 'summit' });
  b.addRamp({ id: 'arctic_summit_e', minX: 17, maxX: 25, minZ: -32.2, maxZ: -19.8, yStart: 4, yEnd: 9, axis: 'z', dir: -1, color: 0x9eb4c8, zone: 'summit' });
  b.addWall('summit_retaining', -17.0, 17.0, 4, 9.5, -32.2, -19.8, 0x6e8398, 'summit');
  b.addFloor('arctic_helipad_deck', -28, 28, -46, -32.0, 9, 0x6f8294, 5.4, 'summit');
  b.addWall('helipad_rail_n', -28.5, 28.5, 9, 10.35, -46.6, -45.8, 0x8ea3b8, 'summit', 'railing');
  b.addWall('helipad_rail_w', -28.6, -27.8, 9, 10.35, -46.4, -32.0, 0x8ea3b8, 'summit', 'railing');
  b.addWall('helipad_rail_e', 27.8, 28.6, 9, 10.35, -46.4, -32.0, 0x8ea3b8, 'summit', 'railing');
  b.addCover('heli_blast_w', -10.5, -36.5, 3.6, 1.0, 9, 1.35, 0xc85822, 'summit');
  b.addCover('heli_blast_e', 10.5, -36.5, 3.6, 1.0, 9, 1.35, 0xc85822, 'summit');
  b.addCover('heli_blast_s', 0, -34.2, 4.0, 0.9, 9, 1.25, 0x8ea3b8, 'summit');

  // Perimeter cliffs/snow walls
  b.addWall('arctic_bound_w', -47.0, -45.8, 0, 10.5, -21, 44.2, 0x607488, 'perimeter');
  b.addWall('arctic_bound_e', 45.8, 47.0, 0, 10.5, -21, 44.2, 0x607488, 'perimeter');
  b.addWall('arctic_bound_s_w', -46.5, -7.2, 0, 6.5, 43.4, 44.6, 0x607488, 'perimeter');
  b.addWall('arctic_bound_s_e', 7.2, 46.5, 0, 6.5, 43.4, 44.6, 0x607488, 'perimeter');

  // Guide Lines
  b.addGuideLine(0, 36, 0, 26, 0, 0.34);
  b.addGuideLine(-33, 26, 33, 26, 0, 0.32);
  b.addGuideLine(-33, 26, -33, 22, 0, 0.32);
  b.addGuideLine(33, 26, 33, 22, 0, 0.32);
  b.addGuideLine(-42, -0.5, 42, -0.5, 4, 0.32);
  b.addGuideLine(0, -0.5, 0, -13.5, 4, 0.34);
  b.addGuideLine(-21, -0.5, -21, -20.0, 4, 0.30);
  b.addGuideLine(21, -0.5, 21, -20.0, 4, 0.30);
  b.addGuideLine(-21, -32.2, -21, -39.5, 9, 0.30);
  b.addGuideLine(21, -32.2, 21, -39.5, 9, 0.30);
  b.addGuideLine(-21, -39.5, 21, -39.5, 9, 0.32);

  // Bilingual Signs
  b.signs.push(
    { id: 'a_dir_w', text: '← A 西翼雷达台', subtext: '高地斜坡 · 远程视野', enText: '← ZONE A RADAR ARRAY', enSubtext: 'RIDGE RAMP · LONG SIGHTLINES', x: -13, y: 2.3, z: 22.8, rotY: 0, width: 6.2, height: 1.9, bg: '#142638', fg: '#ffd24c', border: '#e87a38', postBaseY: 0 },
    { id: 'a_dir_e', text: 'B 东翼地热站 →', subtext: '储热罐群 · 侧翼高坡', enText: 'ZONE B GEOTHERMAL →', enSubtext: 'THERMAL TANKS · EAST FLANK', x: 13, y: 2.3, z: 22.8, rotY: 0, width: 6.2, height: 1.9, bg: '#142638', fg: '#80dcff', border: '#7cc6ff', postBaseY: 0 },
    { id: 'a_ctrl', text: '中央遥测掩体', subtext: 'RIDGE 14 · TELEMETRY BUNKER', enText: 'TELEMETRY BUNKER', enSubtext: 'RIDGE 14 · CENTRAL CONTROL', x: 0, y: 10.6, z: -5.5, rotY: 0, width: 10.6, height: 2.4, bg: '#182b3e', fg: '#ffffff', border: '#7cc6ff', postBaseY: 8.9 },
    { id: 'a_door', text: '应急门已锁定', subtext: '缺少 A、B 供电切断', x: 3.6, y: 6.1, z: -5.52, rotY: 0, width: 3.3, height: 1.4, bg: '#2c1215', fg: '#ff8a8a', border: '#ff5252', dynamic: 'doorStatus' },
    { id: 'a_brk_a', text: 'A 区雷达供电柜', subtext: '长按 E 1.5秒 断电', x: -42.7, y: 7.0, z: -0.5, rotY: Math.PI / 2, width: 3.2, height: 1.25, bg: '#2a1c14', fg: '#ffd24c', border: '#f2b705', dynamic: 'breakerA' },
    { id: 'a_brk_b', text: 'B 区地热供电柜', subtext: '长按 E 1.5秒 断电', x: 42.7, y: 7.0, z: -0.5, rotY: -Math.PI / 2, width: 3.2, height: 1.25, bg: '#142736', fg: '#6be6ff', border: '#38c8e8', dynamic: 'breakerB' },
    { id: 'a_heli', text: '山顶停机坪撤离点', subtext: 'RIDGE 14 · EL. 2,840M HELIPAD', enText: 'SUMMIT HELIPAD', enSubtext: 'RIDGE 14 · EL. 2,840M EVAC', x: 0, y: 13.8, z: -45.5, rotY: 0, width: 7.4, height: 1.7, bg: '#16283a', fg: '#ffffff', border: '#e87a38', postBaseY: 9.0 }
  );

  // Lights
  b.lights.push(
    { id: 'al_spawn', x: 0, y: 3.9, z: 39.5, color: 0xffd080, intensity: 36, distance: 26, group: 'always', mount: { type: 'ceiling', ceilingY: 4.2 } },
    { id: 'al_south_w', x: -18, y: 6.5, z: 24, color: 0x9ed4ff, intensity: 52, distance: 40, group: 'always', mount: { type: 'pole', poleX: -18, poleZ: 24, baseY: 0 } },
    { id: 'al_south_e', x: 18, y: 6.5, z: 24, color: 0x9ed4ff, intensity: 52, distance: 40, group: 'always', mount: { type: 'pole', poleX: 18, poleZ: 24, baseY: 0 } },
    { id: 'al_zoneA', x: -37, y: 11.2, z: -0.5, color: 0xffae52, intensity: 76, distance: 44, group: 'powerA', mount: { type: 'pole', poleX: -37, poleZ: -0.5, baseY: 4 } },
    { id: 'al_zoneB', x: 37, y: 11.2, z: -0.5, color: 0x86dcff, intensity: 76, distance: 44, group: 'powerB', mount: { type: 'pole', poleX: 37, poleZ: -0.5, baseY: 4 } },
    { id: 'al_ctrl_in', x: 0, y: 8.1, z: -12.5, color: 0xdff5ff, intensity: 46, distance: 24, group: 'always', mount: { type: 'ceiling', ceilingY: 8.4 }, noCone: true },
    { id: 'al_heli_w', x: -12, y: 15.2, z: -39.5, color: 0xffb862, intensity: 64, distance: 42, group: 'always', mount: { type: 'pole', poleX: -14, poleZ: -39.5, baseY: 9 } },
    { id: 'al_heli_e', x: 12, y: 15.2, z: -39.5, color: 0x96d8ff, intensity: 64, distance: 42, group: 'always', mount: { type: 'pole', poleX: 14, poleZ: -39.5, baseY: 9 } }
  );

  return {
    mapId: 'arctic_relay',
    isCustomMap: true,
    themeKind: 'arctic',
    fallbackZoneName: '雪岭雷达中继站',
    playerSpawn: { position: { x: 0, y: 0, z: 39.2 }, yaw: 0, pitch: 0 },
    menuCamera: { pos: [-25, 16.5, 34], lookAt: [2, 6.5, -18] },
    boxes: b.boxes,
    ramps: b.ramps,
    visualStairs: b.visualStairs,
    guideLines: b.guideLines,
    signs: b.signs,
    lights: b.lights,
    surfaceVolumes: b.surfaceVolumes,
    indoorZones: b.indoorZones,
    interactables: {
      breaker_A: { id: 'breaker_A', type: 'breaker', breakerKey: 'A', label: 'A 区雷达供电柜', position: { x: -42.75, y: 5.3, z: -0.5 }, colliderId: 'breaker_cabinet_A', markerPosition: { x: -43.5, y: 7.1, z: -0.5 }, range: 2.4 },
      breaker_B: { id: 'breaker_B', type: 'breaker', breakerKey: 'B', label: 'B 区地热供电柜', position: { x: 42.75, y: 5.3, z: -0.5 }, colliderId: 'breaker_cabinet_B', markerPosition: { x: 43.5, y: 7.1, z: -0.5 }, range: 2.4 },
      recorder: { id: 'recorder', type: 'recorder', label: '橙色记录器', position: { x: 0, y: 5.25, z: -14.2 }, colliderId: null, markerPosition: { x: 0, y: 6.5, z: -14.2 }, range: 3.2 },
      winch: { id: 'winch', type: 'winch', label: '直升机撤离信标', position: { x: 2.2, y: 10.2, z: -39.5 }, colliderId: null, markerPosition: { x: 0, y: 11.8, z: -39.5 }, range: 3.2 },
    },
    extractionZone: { minX: -5.2, maxX: 5.2, minY: 8.6, maxY: 13.0, minZ: -43.5, maxZ: -35.5 },
    doorTriggerZone: { minX: -4.5, maxX: 4.5, minY: 3.8, maxY: 7.6, minZ: -6.5, maxZ: -2.2 },
    enemies: [
      {
        id: 'arctic_guard_w',
        spawn: { x: -30.0, y: 4.0, z: -4.5 },
        yaw: 0.3,
        patrolWaypoints: [{ x: -37.0, y: 4.0, z: -2.0 }, { x: -21.0, y: 4.0, z: -5.0 }],
        alarmDestination: { x: -9.0, y: 9.0, z: -36.0 },
        alarmWaypoints: [{ x: -21.0, y: 4.0, z: -16.0 }, { x: -21.0, y: 9.0, z: -34.0 }, { x: -9.0, y: 9.0, z: -36.0 }],
      },
      {
        id: 'arctic_guard_e',
        spawn: { x: 30.0, y: 4.0, z: -4.5 },
        yaw: -0.3,
        patrolWaypoints: [{ x: 37.0, y: 4.0, z: -2.0 }, { x: 21.0, y: 4.0, z: -5.0 }],
        alarmDestination: { x: 9.0, y: 9.0, z: -36.0 },
        alarmWaypoints: [{ x: 21.0, y: 4.0, z: -16.0 }, { x: 21.0, y: 9.0, z: -34.0 }, { x: 9.0, y: 9.0, z: -36.0 }],
      },
      {
        id: 'arctic_guard_mid',
        spawn: { x: -5.0, y: 4.0, z: -2.0 },
        yaw: 0,
        patrolWaypoints: [{ x: -9.0, y: 4.0, z: -2.0 }, { x: 9.0, y: 4.0, z: -2.0 }],
        alarmDestination: { x: 0, y: 9.0, z: -34.5 },
        alarmWaypoints: [{ x: -21.0, y: 4.0, z: -18.0 }, { x: -21.0, y: 9.0, z: -34.0 }, { x: 0, y: 9.0, z: -34.5 }],
      },
      {
        id: 'arctic_guard_heli',
        spawn: { x: 0, y: 9.0, z: -38.0 },
        yaw: 0,
        patrolWaypoints: [{ x: -12.0, y: 9.0, z: -38.0 }, { x: 12.0, y: 9.0, z: -38.0 }],
        alarmDestination: { x: 0, y: 9.0, z: -35.0 },
        alarmWaypoints: [{ x: 0, y: 9.0, z: -35.0 }],
      },
    ],
    zones: [
      { name: '南翼防雪掩体（安全区）', minX: -8, maxX: 8, minZ: 35, maxZ: 45 },
      { name: '南侧冰谷坡底', minX: -46, maxX: 46, minZ: 21, maxZ: 36 },
      { name: 'A 区 · 西翼相控阵雷达台', minX: -46, maxX: -14, minZ: -20, maxZ: 21 },
      { name: 'B 区 · 东翼地热发电站', minX: 14, maxX: 46, minZ: -20, maxZ: 21 },
      { name: '中央遥测掩体', minX: -10, maxX: 10, minZ: -18.5, maxZ: -5.5 },
      { name: '中脊高地平台', minX: -14, maxX: 14, minZ: -20, maxZ: 11 },
      { name: '北坡山顶停机坪', minX: -30, maxX: 30, minZ: -47, maxZ: -20 },
    ],
  };
}

// ============================================================================
// MAP 4: IRONWORKS FOUNDRY (Ember-Lit Multi-Tier Smelting Plant & Slag Pit)
// ============================================================================
function createFoundryCoreData() {
  const b = createBlueprintBuilder();

  // Main Ground Foundry Floor (West Wing, East Wing, South Loading Hall, Y = 0)
  b.addFloor('foundry_south', -42, 42, 24, 42, 0, 0x26282e, 2.0, 'south');
  b.addFloor('foundry_wing_w', -42, -12, -18, 24.5, 0, 0x2a2c33, 2.0, 'zoneA');
  b.addFloor('foundry_wing_e', 12, 42, -18, 24.5, 0, 0x2a2c33, 2.0, 'zoneB');
  // Central Glowing Molten Slag Pit (visual hazard below Y = 0, surrounded by guardrails!)
  b.addFloor('slag_pit_floor', -12.5, 12.5, 4, 24.5, -2.4, 0x3b1208, 0.8, 'slag');
  b.addWall('slag_rail_s', -12.5, 12.5, 0, 1.25, 23.8, 24.5, 0x5c4a3e, 'slag', 'railing');
  b.addWall('slag_rail_w', -12.5, -11.8, 0, 1.25, 4.0, 24.5, 0x5c4a3e, 'slag', 'railing');
  b.addWall('slag_rail_e', 11.8, 12.5, 0, 1.25, 4.0, 24.5, 0x5c4a3e, 'slag', 'railing');

  // South Loading Bay Spawn (Z = 34..42)
  b.addWall('fspawn_w', -7.6, -6.8, 0, 4.6, 34, 42, 0x383a42, 'spawn');
  b.addWall('fspawn_e', 6.8, 7.6, 0, 4.6, 34, 42, 0x383a42, 'spawn');
  b.addWall('fspawn_s', -7.6, 7.6, 0, 4.6, 41.2, 42.2, 0x30323a, 'spawn');
  b.addWall('fspawn_roof', -8.0, 8.0, 4.4, 5.0, 34, 42.2, 0x24262c, 'spawn');
  b.indoorZones.push({ minX: -42, maxX: 42, minY: 0, maxY: 14, minZ: -38, maxZ: 42 });

  // Outer Heavy Steel Mill Walls
  b.addWall('mill_w', -43.0, -41.8, 0, 14.0, -39, 42.2, 0x2d3038, 'perimeter');
  b.addWall('mill_e', 41.8, 43.0, 0, 14.0, -39, 42.2, 0x2d3038, 'perimeter');
  b.addWall('mill_s_w', -42.5, -7.2, 0, 12.0, 41.4, 42.6, 0x2a2d34, 'perimeter');
  b.addWall('mill_s_e', 7.2, 42.5, 0, 12.0, 41.4, 42.6, 0x2a2d34, 'perimeter');
  b.addWall('mill_n', -43.0, 43.0, 0, 15.0, -39.5, -38.2, 0x2a2d34, 'perimeter');

  // South Hall Covers
  b.addCover('f_cov_s0', 0, 29.0, 4.8, 1.0, 0, 1.32, 0x4e525c, 'south');
  b.addCover('f_cov_sw', -16, 28.5, 3.6, 1.0, 0, 1.32, 0x4e525c, 'south');
  b.addCover('f_cov_se', 16, 28.5, 3.6, 1.0, 0, 1.32, 0x4e525c, 'south');

  // ZONE A: West Blast Furnace Floor (X=-41..-13, Y=0)
  b.addBox({ id: 'furnace_col_1', minX: -32, maxX: -25, minY: 0, maxY: 11.5, minZ: 12, maxZ: 18, color: 0x3b3432, tag: 'landmark', zone: 'zoneA' });
  b.addBox({ id: 'furnace_col_2', minX: -32, maxX: -25, minY: 0, maxY: 11.5, minZ: -2, maxZ: 4, color: 0x3b3432, tag: 'landmark', zone: 'zoneA' });
  b.addCover('f_cov_a1', -18.5, 14.0, 3.2, 1.1, 0, 1.32, 0x59514d, 'zoneA');
  b.addCover('f_cov_a2', -18.5, 4.0, 3.2, 1.1, 0, 1.32, 0x59514d, 'zoneA');
  b.addBox({
    id: 'breaker_cabinet_A',
    minX: -41.4, maxX: -40.0, minY: 0.0, maxY: 2.1, minZ: 6.1, maxZ: 7.9,
    color: 0x5c3424, tag: 'interactable_A', zone: 'zoneA',
  });

  // ZONE B: East Rolling Mill & Steel Ingot Stacks (X=+13..+41, Y=0)
  b.addBox({ id: 'mill_press_1', minX: 25, maxX: 32, minY: 0, maxY: 6.2, minZ: 12, maxZ: 18, color: 0x39414a, tag: 'cover', zone: 'zoneB' });
  b.addBox({ id: 'mill_press_2', minX: 25, maxX: 32, minY: 0, maxY: 6.2, minZ: -2, maxZ: 4, color: 0x39414a, tag: 'cover', zone: 'zoneB' });
  b.addCover('f_cov_b1', 18.5, 14.0, 3.2, 1.1, 0, 1.32, 0x595d64, 'zoneB');
  b.addCover('f_cov_b2', 18.5, 4.0, 3.2, 1.1, 0, 1.32, 0x595d64, 'zoneB');
  b.addBox({
    id: 'breaker_cabinet_B',
    minX: 40.0, maxX: 41.4, minY: 0.0, maxY: 2.1, minZ: 6.1, maxZ: 7.9,
    color: 0x2d4a58, tag: 'interactable_B', zone: 'zoneB',
  });

  // Twin Steel Ramps climbing from Foundry Floor (Y=0) to Upper Catwalk & Smelter Control Deck (Y=+4.5)
  b.addRamp({ id: 'foundry_ramp_w', minX: -22, maxX: -14, minZ: -16, maxZ: -4, yStart: 0, yEnd: 4.5, axis: 'z', dir: -1, color: 0x41454f, zone: 'catwalk' });
  b.addRamp({ id: 'foundry_ramp_e', minX: 14, maxX: 22, minZ: -16, maxZ: -4, yStart: 0, yEnd: 4.5, axis: 'z', dir: -1, color: 0x41454f, zone: 'catwalk' });

  // Upper Central Overseer Deck (Y = +4.5, Z = -22..+4) + Overhead Skybridge across Slag Pit (Z = +10..+15, Y = +4.5)!
  b.addFloor('foundry_upper_deck', -14.2, 14.2, -22, 4.5, 4.5, 0x363942, 0.7, 'control');
  b.addFloor('foundry_side_cat_w', -22.2, -14.0, -22, -15.8, 4.5, 0x363942, 0.7, 'catwalk');
  b.addFloor('foundry_side_cat_e', 14.0, 22.2, -22, -15.8, 4.5, 0x363942, 0.7, 'catwalk');
  b.addWall('upper_deck_rail_s', -12.0, 12.0, 4.5, 5.75, 3.9, 4.5, 0x625042, 'control', 'railing');
  b.addCover('f_cov_up_c', 0, -1.5, 3.8, 0.95, 4.5, 1.28, 0x5c5752, 'control');

  // Elevated Smelter Control Room (X=-9.2..+9.2, Z=-18.5..-7.0, Y=+4.5..+9.0)
  b.addWall('smelt_w', -9.4, -8.6, 4.5, 9.0, -18.5, -6.8, 0x444852, 'control');
  b.addWall('smelt_e', 8.6, 9.4, 4.5, 9.0, -18.5, -6.8, 0x444852, 'control');
  b.addWall('smelt_n', -9.4, 9.4, 4.5, 9.0, -18.7, -17.9, 0x444852, 'control');
  b.addWall('smelt_s_l', -9.4, -1.6, 4.5, 9.0, -7.4, -6.6, 0x4c505b, 'control');
  b.addWall('smelt_s_r', 1.6, 9.4, 4.5, 9.0, -7.4, -6.6, 0x4c505b, 'control');
  b.addWall('smelt_s_lintel', -1.6, 1.6, 7.4, 9.0, -7.4, -6.6, 0x4c505b, 'control');
  b.addWall('smelt_roof', -9.8, 9.8, 8.8, 9.4, -18.9, -6.4, 0x2f323a, 'control');

  b.addBox({
    id: 'control_door',
    minX: -1.56, maxX: 1.56, minY: 4.5, maxY: 7.36, minZ: -6.62, maxZ: -6.40,
    color: 0x9c3d1e, tag: 'control_door', zone: 'control', active: true,
  });
  b.addBox({ id: 'smelt_desk', minX: -3.0, maxX: 3.0, minY: 4.5, maxY: 5.5, minZ: -15.6, maxZ: -14.2, color: 0x353840, tag: 'cover', zone: 'control' });

  // Twin North Catwalk Ramps (Y = +4.5 -> +8.0) up to Freight Lift Extraction Deck (Z = -38..-29, Y = +8.0)
  b.addRamp({ id: 'foundry_lift_ramp_w', minX: -22, maxX: -14, minZ: -29.2, maxZ: -21.8, yStart: 4.5, yEnd: 8.0, axis: 'z', dir: -1, color: 0x464a54, zone: 'lift' });
  b.addRamp({ id: 'foundry_lift_ramp_e', minX: 14, maxX: 22, minZ: -29.2, maxZ: -21.8, yStart: 4.5, yEnd: 8.0, axis: 'z', dir: -1, color: 0x464a54, zone: 'lift' });
  b.addFloor('foundry_lift_deck', -26, 26, -38.2, -29.0, 8.0, 0x3d414a, 0.9, 'lift');
  b.addWall('lift_rail_s', -14.0, 14.0, 8.0, 9.25, -29.5, -28.9, 0x6a5442, 'lift', 'railing');
  b.addCover('lift_cov_w', -9.0, -32.2, 3.2, 0.95, 8.0, 1.28, 0x5c534a, 'lift');
  b.addCover('lift_cov_e', 9.0, -32.2, 3.2, 0.95, 8.0, 1.28, 0x5c534a, 'lift');
  // Freight Lift Cage Side Walls (X=-3.2..+3.2, Z=-37.4..-32.8, Y=8..11.4)
  b.addWall('lift_cage_w', -3.5, -3.1, 8.0, 11.4, -37.6, -32.8, 0x5c4e3e, 'lift');
  b.addWall('lift_cage_e', 3.1, 3.5, 8.0, 11.4, -37.6, -32.8, 0x5c4e3e, 'lift');
  b.addWall('lift_cage_n', -3.5, 3.5, 8.0, 11.4, -37.8, -37.3, 0x5c4e3e, 'lift');

  // Guide Lines
  b.addGuideLine(0, 34, 0, 26.5, 0, 0.34);
  b.addGuideLine(-36, 26.5, 36, 26.5, 0, 0.32);
  b.addGuideLine(-36, 26.5, -36, 7.0, 0, 0.30);
  b.addGuideLine(36, 26.5, 36, 7.0, 0, 0.30);
  b.addGuideLine(-36, 7.0, -39.5, 7.0, 0, 0.28);
  b.addGuideLine(36, 7.0, 39.5, 7.0, 0, 0.28);
  b.addGuideLine(-18, 26.5, -18, -4.0, 0, 0.28);
  b.addGuideLine(18, 26.5, 18, -4.0, 0, 0.28);
  b.addGuideLine(-14, -2.0, 14, -2.0, 4.5, 0.32);
  b.addGuideLine(0, -2.0, 0, -14.0, 4.5, 0.34);
  b.addGuideLine(-18, -29.2, -18, -33.5, 8.0, 0.30);
  b.addGuideLine(18, -29.2, 18, -33.5, 8.0, 0.30);
  b.addGuideLine(-18, -33.5, 18, -33.5, 8.0, 0.32);

  // Bilingual Signs
  b.signs.push(
    { id: 'f_dir_w', text: '← A 西侧高炉区', subtext: '高炉总闸 · 炽热炉道', enText: '← ZONE A BLAST FURNACE', enSubtext: 'FURNACE BREAKER · HOT AISLE', x: -13.5, y: 2.3, z: 24.5, rotY: 0, width: 6.0, height: 1.9, bg: '#261410', fg: '#ffba66', border: '#f06a3e', postBaseY: 0 },
    { id: 'f_dir_e', text: 'B 东侧轧钢区 →', subtext: '轧机总闸 · 钢锭掩体', enText: 'ZONE B ROLLING MILL →', enSubtext: 'MILL BREAKER · INGOT COVER', x: 13.5, y: 2.3, z: 24.5, rotY: 0, width: 6.0, height: 1.9, bg: '#161e26', fg: '#80dcff', border: '#4fb8d8', postBaseY: 0 },
    { id: 'f_ctrl', text: '熔炼主控室', subtext: 'FURNACE 04 · SMELTER CONTROL', enText: 'SMELTER CONTROL', enSubtext: 'FURNACE 04 · OVERSEER DECK', x: 0, y: 11.0, z: -6.5, rotY: 0, width: 10.6, height: 2.4, bg: '#241410', fg: '#ffffff', border: '#f06a3e', postBaseY: 9.3 },
    { id: 'f_door', text: '应急门已锁定', subtext: '缺少 A、B 供电切断', x: 3.6, y: 6.6, z: -6.52, rotY: 0, width: 3.3, height: 1.4, bg: '#2c1215', fg: '#ff8a8a', border: '#ff5252', dynamic: 'doorStatus' },
    { id: 'f_brk_a', text: 'A 区高炉高压总闸', subtext: '长按 E 1.5秒 断电', x: -39.9, y: 3.0, z: 7.0, rotY: Math.PI / 2, width: 3.4, height: 1.25, bg: '#2c1810', fg: '#ffd24c', border: '#f06a3e', dynamic: 'breakerA' },
    { id: 'f_brk_b', text: 'B 区轧机动力总闸', subtext: '长按 E 1.5秒 断电', x: 39.9, y: 3.0, z: 7.0, rotY: -Math.PI / 2, width: 3.4, height: 1.25, bg: '#142430', fg: '#6be6ff', border: '#38c8e8', dynamic: 'breakerB' },
    { id: 'f_lift', text: '北翼重载升降梯撤离', subtext: 'FURNACE 04 · FREIGHT LIFT', enText: 'FREIGHT LIFT EVAC', enSubtext: 'FURNACE 04 · NORTH DECK', x: 0, y: 12.8, z: -33.0, rotY: 0, width: 7.2, height: 1.7, bg: '#241510', fg: '#ffffff', border: '#eab547', postBaseY: 8.0 }
  );

  // Lights (Ember orange molten pit glow + warm factory sodium high-bays)
  b.lights.push(
    { id: 'fl_spawn', x: 0, y: 4.1, z: 37.5, color: 0xffc670, intensity: 38, distance: 26, group: 'always', mount: { type: 'ceiling', ceilingY: 4.4 } },
    { id: 'fl_slag_glow', x: 0, y: 1.8, z: 14.0, color: 0xff5a1f, intensity: 95, distance: 42, group: 'always', mount: { type: 'none' }, noCone: true },
    { id: 'fl_zoneA', x: -29, y: 8.6, z: 7.0, color: 0xff9248, intensity: 76, distance: 42, group: 'powerA', mount: { type: 'pole', poleX: -36, poleZ: 7.0, baseY: 0 } },
    { id: 'fl_zoneB', x: 29, y: 8.6, z: 7.0, color: 0xffc878, intensity: 76, distance: 42, group: 'powerB', mount: { type: 'pole', poleX: 36, poleZ: 7.0, baseY: 0 } },
    { id: 'fl_ctrl_out', x: 0, y: 9.8, z: -2.0, color: 0xffa858, intensity: 58, distance: 38, group: 'always', mount: { type: 'pole', poleX: -10.5, poleZ: -5.0, baseY: 4.5 } },
    { id: 'fl_ctrl_in', x: 0, y: 8.5, z: -13.0, color: 0xd8f0ff, intensity: 46, distance: 24, group: 'always', mount: { type: 'ceiling', ceilingY: 8.8 }, noCone: true },
    { id: 'fl_lift_w', x: -11, y: 13.8, z: -33.5, color: 0xffb860, intensity: 64, distance: 40, group: 'always', mount: { type: 'pole', poleX: -12.5, poleZ: -33.5, baseY: 8.0 } },
    { id: 'fl_lift_e', x: 11, y: 13.8, z: -33.5, color: 0xff8244, intensity: 64, distance: 40, group: 'always', mount: { type: 'pole', poleX: 12.5, poleZ: -33.5, baseY: 8.0 } }
  );

  return {
    mapId: 'foundry_core',
    isCustomMap: true,
    themeKind: 'foundry',
    fallbackZoneName: '黑铁熔炉精炼厂',
    playerSpawn: { position: { x: 0, y: 0, z: 37.6 }, yaw: 0, pitch: 0 },
    menuCamera: { pos: [-21, 10.5, 31], lookAt: [2, 4.2, -16] },
    boxes: b.boxes,
    ramps: b.ramps,
    visualStairs: b.visualStairs,
    guideLines: b.guideLines,
    signs: b.signs,
    lights: b.lights,
    surfaceVolumes: b.surfaceVolumes,
    indoorZones: b.indoorZones,
    interactables: {
      breaker_A: { id: 'breaker_A', type: 'breaker', breakerKey: 'A', label: 'A 区高炉高压总闸', position: { x: -39.95, y: 1.3, z: 7.0 }, colliderId: 'breaker_cabinet_A', markerPosition: { x: -40.7, y: 3.1, z: 7.0 }, range: 2.4 },
      breaker_B: { id: 'breaker_B', type: 'breaker', breakerKey: 'B', label: 'B 区轧机动力总闸', position: { x: 39.95, y: 1.3, z: 7.0 }, colliderId: 'breaker_cabinet_B', markerPosition: { x: 40.7, y: 3.1, z: 7.0 }, range: 2.4 },
      recorder: { id: 'recorder', type: 'recorder', label: '橙色记录器', position: { x: 0, y: 5.75, z: -14.6 }, colliderId: null, markerPosition: { x: 0, y: 7.0, z: -14.6 }, range: 3.2 },
      winch: { id: 'winch', type: 'winch', label: '重载升降梯控制箱', position: { x: 2.2, y: 9.2, z: -35.2 }, colliderId: null, markerPosition: { x: 0, y: 10.8, z: -35.2 }, range: 3.2 },
    },
    extractionZone: { minX: -3.2, maxX: 3.2, minY: 7.8, maxY: 11.6, minZ: -37.5, maxZ: -32.6 },
    doorTriggerZone: { minX: -4.5, maxX: 4.5, minY: 4.3, maxY: 8.0, minZ: -7.5, maxZ: -3.0 },
    enemies: [
      {
        id: 'foundry_guard_w',
        spawn: { x: -20.0, y: 0, z: 9.0 },
        yaw: 0.2,
        patrolWaypoints: [{ x: -22.0, y: 0, z: 17.0 }, { x: -18.0, y: 0, z: 0.0 }],
        alarmDestination: { x: -8.0, y: 8.0, z: -31.5 },
        alarmWaypoints: [{ x: -18.0, y: 0, z: -4.0 }, { x: -18.0, y: 4.5, z: -19.0 }, { x: -18.0, y: 8.0, z: -31.5 }, { x: -8.0, y: 8.0, z: -31.5 }],
      },
      {
        id: 'foundry_guard_e',
        spawn: { x: 20.0, y: 0, z: 9.0 },
        yaw: -0.2,
        patrolWaypoints: [{ x: 22.0, y: 0, z: 17.0 }, { x: 18.0, y: 0, z: 0.0 }],
        alarmDestination: { x: 8.0, y: 8.0, z: -31.5 },
        alarmWaypoints: [{ x: 18.0, y: 0, z: -4.0 }, { x: 18.0, y: 4.5, z: -19.0 }, { x: 18.0, y: 8.0, z: -31.5 }, { x: 8.0, y: 8.0, z: -31.5 }],
      },
      {
        id: 'foundry_guard_deck_w',
        spawn: { x: -6.0, y: 4.5, z: -3.0 },
        yaw: 0,
        patrolWaypoints: [{ x: -10.5, y: 4.5, z: -3.0 }, { x: -2.0, y: 4.5, z: 1.5 }],
        alarmDestination: { x: -5.0, y: 8.0, z: -31.0 },
        alarmWaypoints: [{ x: -18.0, y: 4.5, z: -20.0 }, { x: -18.0, y: 8.0, z: -31.0 }, { x: -5.0, y: 8.0, z: -31.0 }],
      },
      {
        id: 'foundry_guard_deck_e',
        spawn: { x: 6.0, y: 4.5, z: -3.0 },
        yaw: 0,
        patrolWaypoints: [{ x: 10.5, y: 4.5, z: -3.0 }, { x: 2.0, y: 4.5, z: 1.5 }],
        alarmDestination: { x: 5.0, y: 8.0, z: -31.0 },
        alarmWaypoints: [{ x: 18.0, y: 4.5, z: -20.0 }, { x: 18.0, y: 8.0, z: -31.0 }, { x: 5.0, y: 8.0, z: -31.0 }],
      },
      {
        id: 'foundry_guard_lift',
        spawn: { x: 0, y: 8.0, z: -31.2 },
        yaw: 0,
        patrolWaypoints: [{ x: -11.0, y: 8.0, z: -31.2 }, { x: 11.0, y: 8.0, z: -31.2 }],
        alarmDestination: { x: 0, y: 8.0, z: -31.8 },
        alarmWaypoints: [{ x: 0, y: 8.0, z: -31.8 }],
      },
    ],
    zones: [
      { name: '南侧装卸通道（安全区）', minX: -8, maxX: 8, minZ: 34, maxZ: 43 },
      { name: '南侧冶炼主厅', minX: -42, maxX: 42, minZ: 24, maxZ: 34 },
      { name: 'A 区 · 西侧高炉区', minX: -42, maxX: -12, minZ: -18, maxZ: 24 },
      { name: 'B 区 · 东侧轧钢区', minX: 12, maxX: 42, minZ: -18, maxZ: 24 },
      { name: '熔炼主控室', minX: -9.5, maxX: 9.5, minZ: -19, maxZ: -6.5 },
      { name: '高架监造天桥', minX: -23, maxX: 23, minZ: -22, maxZ: 4.5 },
      { name: '北翼重载升降梯平台', minX: -28, maxX: 28, minZ: -39, maxZ: -22 },
    ],
  };
}

export function createLevelDataForMap(mapId = DEFAULT_MAP_ID) {
  if (mapId === 'harbor_docks') return createHarborDocksData();
  if (mapId === 'arctic_relay') return createArcticRelayData();
  if (mapId === 'foundry_core') return createFoundryCoreData();
  const dam = createLevelData();
  dam.mapId = 'helios_dam';
  dam.isCustomMap = false;
  dam.fallbackZoneName = '山间水电站';
  dam.menuCamera = { pos: [-13.5, 6.2, 39.2], lookAt: [-12.0, 9.2, -32.0] };
  return dam;
}
