// Data-driven level blueprint for the hydroelectric dam facility (~136m x 108m x 12m height diff).
// Pure data (no Three.js imports) so collision and mission logic can run headless in Node tests.
// Coordinate system: 1 unit = 1m, Y-up, North = -Z, South = +Z, East = +X, West = -X.

export function createLevelData() {
  const boxes = [];
  const ramps = [];
  const visualStairs = [];
  const guideLines = [];
  const signs = [];
  const lights = [];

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

  function addFloor(id, minX, maxX, minZ, maxZ, topY, color = 0x2c3644, thickness = 1.0, zone = 'general') {
    addBox({
      id,
      minX,
      maxX,
      minY: topY - thickness,
      maxY: topY,
      minZ,
      maxZ,
      color,
      tag: 'floor',
      zone,
    });
  }

  function addWall(id, minX, maxX, minY, maxY, minZ, maxZ, color = 0x3f4c5e, zone = 'general', tag = 'wall') {
    addBox({
      id,
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      color,
      tag,
      zone,
    });
  }

  function addCover(id, cx, cz, width, depth, baseY, height = 1.28, color = 0x566475, zone = 'general') {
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

  // =========================================================================
  // 1. SOUTH TUNNEL EXIT & SOUTH ENTRY PLAZA (Y = 0)
  // =========================================================================
  // Tunnel interior floor, walls, roof (Safe Zone)
  addFloor('tunnel_floor', -7, 7, 45, 54, 0, 0x3b4858, 1.5, 'tunnel');
  addWall('tunnel_wall_w', -7.6, -6.2, 0, 4.8, 45, 54, 0x4b5a6d, 'tunnel');
  addWall('tunnel_wall_e', 6.2, 7.6, 0, 4.8, 45, 54, 0x4b5a6d, 'tunnel');
  addWall('tunnel_wall_s', -7.6, 7.6, 0, 4.8, 52.8, 54, 0x3f4e60, 'tunnel');
  addWall('tunnel_roof', -7.6, 7.6, 4.5, 5.2, 45, 54, 0x344152, 'tunnel');

  // South Plaza floor spanning West Trestle entry to East Drainage entry
  addFloor('south_plaza', -52, 52, 34, 46, 0, 0x2f3a48, 1.5, 'south');
  // First cover ~5m out from tunnel exit (Z=45 -> Z=40)
  addCover('cover_exit_1', 0, 40.0, 4.4, 0.9, 0, 1.25, 0x5c6b7c, 'south');
  addCover('cover_south_w1', -16, 39.5, 3.4, 1.0, 0, 1.25, 0x546273, 'south');
  addCover('cover_south_w2', -30, 41.0, 3.2, 1.0, 0, 1.25, 0x546273, 'south');
  addCover('cover_south_e1', 16, 39.5, 3.4, 1.0, 0, 1.25, 0x546273, 'south');
  addCover('cover_south_e2', 30, 41.0, 3.2, 1.0, 0, 1.25, 0x546273, 'south');

  // South plaza northern parapet overlooking central wet spillway (blocks walking into basin, keeps sightline open!)
  addWall('south_plaza_parapet', -38.5, 38.5, 0, 1.2, 33.6, 34.4, 0x4b596a, 'south', 'railing');
  // Visual spillway basin floor below
  addFloor('spillway_basin', -38.5, 38.5, 11.4, 34, -2.8, 0x132234, 0.8, 'spillway');

  // South boundary wall behind south plaza
  addWall('south_bound_w', -62, -7.2, 0, 7.0, 45.8, 47.0, 0x2e3946, 'perimeter');
  addWall('south_bound_e', 7.2, 62, 0, 7.0, 45.8, 47.0, 0x2e3946, 'perimeter');

  // =========================================================================
  // 2. WEST ROUTE: HIGH TRESTLE (Y = 0 -> +4, open sightlines toward courtyard)
  // =========================================================================
  addRamp({
    id: 'west_trestle_ramp',
    minX: -50,
    maxX: -38.5,
    minZ: 20,
    maxZ: 34,
    yStart: 0,
    yEnd: 4,
    axis: 'z',
    dir: -1,
    color: 0x3b495b,
    zone: 'trestle',
  });
  addFloor('west_trestle_deck', -50.5, -38.5, 15.5, 20.2, 4, 0x3b495b, 4.6, 'trestle');
  // Outer west safety wall along trestle
  addWall('trestle_wall_w', -51.2, -50.0, 0, 6.2, 16, 46, 0x313d4c, 'trestle');
  // Inner east low rail along trestle (extends below spillway water to avoid gaps, keeps sightline open!)
  addWall('trestle_rail_e_low', -38.6, -37.9, -3.2, 5.05, 16, 34, 0x455466, 'trestle', 'railing');
  // Covers along trestle every ~7m
  addCover('trestle_cover_1', -46.8, 29.0, 2.2, 1.1, 1.4, 1.35, 0x5c6d80, 'trestle');
  addCover('trestle_cover_2', -41.5, 23.0, 2.2, 1.1, 3.1, 1.35, 0x5c6d80, 'trestle');
  addCover('trestle_cover_3', -46.5, 17.8, 2.6, 1.0, 4.0, 1.25, 0x5c6d80, 'trestle');

  // =========================================================================
  // 3. EAST ROUTE: LOW DRAINAGE CHANNEL (Y = 0 -> -2 -> 0, continuous cover)
  // =========================================================================
  addRamp({
    id: 'east_drainage_entry',
    minX: 38.5,
    maxX: 50,
    minZ: 28,
    maxZ: 34,
    yStart: 0,
    yEnd: -2,
    axis: 'z',
    dir: -1,
    color: 0x2b3a47,
    zone: 'drainage',
  });
  addFloor('east_drainage_floor', 38.5, 50.5, 18.5, 28.2, -2, 0x24313d, 1.0, 'drainage');
  addRamp({
    id: 'east_drainage_exit',
    minX: 38.5,
    maxX: 50,
    minZ: 12.5,
    maxZ: 18.5,
    yStart: -2,
    yEnd: 0,
    axis: 'z',
    dir: -1,
    color: 0x2b3a47,
    zone: 'drainage',
  });
  // High concrete channel walls (extends cleanly below spillway water level)
  addWall('drainage_wall_w', 37.6, 38.6, -3.2, 2.6, 12.5, 34, 0x344352, 'drainage');
  addWall('drainage_wall_e', 50.0, 51.2, -3.2, 4.8, 12.5, 46, 0x313f4d, 'drainage');
  // Staggered CQB concrete baffles inside channel (min opening ~4.5m wide)
  addCover('drainage_baffle_1', 42.0, 26.2, 5.2, 0.9, -2, 2.1, 0x4b5b6b, 'drainage');
  addCover('drainage_baffle_2', 46.8, 21.5, 5.2, 0.9, -2, 2.1, 0x4b5b6b, 'drainage');

  // =========================================================================
  // 4. ZONE A: OPEN-AIR TRANSFORMER YARD (West, Y = +4)
  // =========================================================================
  addFloor('zone_a_floor', -58, -32, -9, 16, 4, 0x334152, 5.0, 'zoneA');
  // Perimeter walls around Zone A
  addWall('zone_a_wall_w', -59.0, -58.0, 0, 10.5, -10, 17, 0x2e3a48, 'zoneA');
  addWall('zone_a_wall_n', -59.0, -31.5, 4, 9.5, -10.0, -9.0, 0x354354, 'zoneA');
  addWall('zone_a_wall_s1', -59.0, -50.2, 4, 8.5, 15.8, 16.8, 0x354354, 'zoneA');
  addWall('zone_a_wall_s2', -38.4, -31.8, 4, 8.5, 15.8, 16.8, 0x354354, 'zoneA');

  // Transformer equipment blocks (cover + landmarks)
  addBox({
    id: 'transformer_a1',
    minX: -54.5, maxX: -50.5, minY: 4, maxY: 7.4, minZ: 9.0, maxZ: 12.5,
    color: 0x4c5f73, tag: 'cover', zone: 'zoneA',
  });
  addBox({
    id: 'transformer_a2',
    minX: -43.5, maxX: -39.5, minY: 4, maxY: 7.2, minZ: 9.5, maxZ: 13.0,
    color: 0x4c5f73, tag: 'cover', zone: 'zoneA',
  });
  addBox({
    id: 'transformer_a3',
    minX: -54.0, maxX: -50.0, minY: 4, maxY: 7.4, minZ: -5.5, maxZ: -2.0,
    color: 0x4c5f73, tag: 'cover', zone: 'zoneA',
  });
  addCover('zone_a_cover_mid', -42.0, 1.5, 3.0, 1.1, 4, 1.3, 0x5c6d80, 'zoneA');
  addCover('zone_a_cover_ne', -36.5, -5.0, 2.8, 1.1, 4, 1.3, 0x5c6d80, 'zoneA');

  // Tall Electrical Tower A positioned north-center of Zone A (8m clear of Breaker A, visible from spawn!)
  addBox({
    id: 'tower_a_base',
    minX: -48.5, maxX: -44.5, minY: 4, maxY: 18.5, minZ: -6.5, maxZ: -2.5,
    color: 0x52647a, tag: 'landmark', zone: 'zoneA',
  });

  // Breaker Cabinet A (target position at x=-49.6, z=3.5, facing +X)
  addBox({
    id: 'breaker_cabinet_A',
    minX: -50.6, maxX: -49.2, minY: 4.0, maxY: 6.1, minZ: 2.6, maxZ: 4.4,
    color: 0x2f4358, tag: 'interactable_A', zone: 'zoneA',
  });

  // =========================================================================
  // 5. ZONE B: DRAINAGE PUMP HOUSE (East, Y = 0)
  // =========================================================================
  addFloor('zone_b_floor', 32, 58, -9, 13, 0, 0x2c3b46, 1.5, 'zoneB');
  // Pump house walls & covered south-bay roof (north pad open-air so Tower B never pierces roof!)
  addWall('zone_b_wall_e', 58.0, 59.0, 0, 8.5, -10, 14, 0x2c3944, 'zoneB');
  addWall('zone_b_wall_n', 31.5, 59.0, 0, 8.5, -10.0, -9.0, 0x32414e, 'zoneB');
  addWall('zone_b_wall_s1', 50.2, 59.0, 0, 7.5, 12.6, 13.6, 0x32414e, 'zoneB');
  addWall('zone_b_wall_s2', 32.0, 38.4, 0, 7.5, 12.6, 13.6, 0x32414e, 'zoneB');
  addWall('zone_b_roof', 35.0, 58.5, 6.8, 7.4, -1.5, 12.5, 0x25323d, 'zoneB');

  // Pump units (cover)
  addBox({
    id: 'pump_b1',
    minX: 40.5, maxX: 44.5, minY: 0, maxY: 2.6, minZ: 6.5, maxZ: 9.5,
    color: 0x3d5c66, tag: 'cover', zone: 'zoneB',
  });
  addBox({
    id: 'pump_b2',
    minX: 52.0, maxX: 56.0, minY: 0, maxY: 2.6, minZ: -7.5, maxZ: -4.0,
    color: 0x3d5c66, tag: 'cover', zone: 'zoneB',
  });
  addCover('zone_b_cover_mid', 41.5, 0.5, 2.8, 1.1, 0, 1.28, 0x4d6570, 'zoneB');
  addCover('zone_b_cover_nw', 36.5, -5.5, 2.8, 1.1, 0, 1.28, 0x4d6570, 'zoneB');

  // Tall Tower B positioned on open north pad (9m clear of Breaker B & clear of roof, visible from spawn!)
  addBox({
    id: 'tower_b_base',
    minX: 44.5, maxX: 48.5, minY: 0, maxY: 17.8, minZ: -7.5, maxZ: -3.5,
    color: 0x486272, tag: 'landmark', zone: 'zoneB',
  });

  // Breaker Cabinet B (facing -X)
  addBox({
    id: 'breaker_cabinet_B',
    minX: 49.2, maxX: 50.6, minY: 0.0, maxY: 2.1, minZ: 2.6, maxZ: 4.4,
    color: 0x294452, tag: 'interactable_B', zone: 'zoneB',
  });

  // =========================================================================
  // 6. MAINTENANCE CORRIDOR (Horizontal link A <-> B, X=-32..+32, Z=+3..+11)
  // =========================================================================
  addFloor('corridor_floor_w', -32.2, -8, 3, 11.4, 4, 0x394452, 5.0, 'corridor');
  addRamp({
    id: 'corridor_ramp',
    minX: -8,
    maxX: 12,
    minZ: 3,
    maxZ: 11.4,
    yStart: 4,
    yEnd: 0,
    axis: 'x',
    dir: 1,
    color: 0x394452,
    zone: 'corridor',
  });
  addFloor('corridor_floor_e', 12, 32.2, 3, 11.4, 0, 0x32404d, 1.5, 'corridor');

  // Corridor south outer barrier: enclosed on outer wings, open-top bridge parapet across center (-14..+14)
  // so Central Control Room and Dam Crest stay clearly visible from the Tunnel Exit!
  addWall('corridor_wall_s_w', -32.2, -14.0, -2.5, 7.4, 11.2, 12.0, 0x4a5b6e, 'corridor');
  addWall('corridor_wall_s_mid', -14.0, 14.0, -2.5, 5.2, 11.2, 12.0, 0x4f6175, 'corridor', 'railing');
  addWall('corridor_wall_s_e', 14.0, 32.2, -2.5, 4.4, 11.2, 12.0, 0x4a5b6e, 'corridor');
  // Corridor north wall with doorways and cover pillars
  addWall('corridor_wall_n1', -32.2, -16, 4.0, 7.4, 2.3, 3.0, 0x4e6073, 'corridor');
  addWall('corridor_wall_n2', -10, 14, 0.0, 5.2, 2.3, 3.0, 0x4e6073, 'corridor', 'railing');
  addWall('corridor_wall_n3', 20, 32.2, 0.0, 4.4, 2.3, 3.0, 0x4e6073, 'corridor');
  // Corridor roof on outer wings only (keeps central sightline open!)
  addWall('corridor_roof_w', -32.2, -14.0, 7.2, 7.8, 2.3, 12.0, 0x374657, 'corridor');
  addWall('corridor_roof_e', 14.0, 32.2, 4.2, 4.8, 2.3, 12.0, 0x374657, 'corridor');
  // Covers inside corridor
  addCover('corridor_cover_1', -18, 5.4, 2.4, 1.0, 4.0, 1.25, 0x67798d, 'corridor');
  addCover('corridor_cover_2', 22, 7.2, 2.4, 1.0, 0.0, 1.25, 0x67798d, 'corridor');

  // Low-ceiling overhead maintenance pipe alcove (1.42m clearance: Y = 4.0 -> 5.42)
  // Main walkway (Z=3.0..8.2, 5.2m wide) stays fully upright; south alcove (Z=8.2..11.2) requires crouch & tests anti-standup!
  addBox({
    id: 'low_ceiling_pipe_duct',
    minX: -28.0, maxX: -14.0, minY: 5.42, maxY: 7.2, minZ: 8.2, maxZ: 11.2,
    color: 0x8c7048, tag: 'low_ceiling', zone: 'corridor',
  });

  // =========================================================================
  // 7. CENTRAL COURTYARD & CENTRAL CONTROL ROOM (Y = +4)
  // =========================================================================
  addFloor('courtyard_floor', -32.2, 18.2, -23, 2.5, 4, 0x354252, 5.0, 'courtyard');
  // East connector ramp from B (X=+32, Y=0) up to Courtyard (X=+18, Y=+4)
  addRamp({
    id: 'east_to_courtyard_ramp',
    minX: 18,
    maxX: 32.2,
    minZ: -8.5,
    maxZ: 2.4,
    yStart: 0,
    yEnd: 4,
    axis: 'x',
    dir: -1,
    color: 0x344353,
    zone: 'courtyard',
  });
  // North-East terrace at Y=+4 connecting Courtyard to East Dam Ramp
  addFloor('ne_terrace_floor', 18, 32.2, -23, -8.5, 4, 0x354252, 5.0, 'courtyard');
  // Guardrail along southern edge of NE terrace overlooking east connector ramp
  addWall('ne_terrace_rail', 18.5, 32.2, 4.0, 5.25, -8.9, -8.4, 0x4b5b6c, 'courtyard', 'railing');

  // Outer flanks of courtyard/terraces
  addWall('courtyard_bound_w', -32.6, -31.8, 4.0, 9.5, -23, -8.8, 0x334150, 'courtyard');
  addWall('courtyard_bound_e', 31.8, 32.8, 0.0, 9.5, -23, -8.8, 0x334150, 'courtyard');

  // Courtyard firefight cover blocks (spaced 6-9m apart, >=2m clear aisles)
  addCover('court_cover_c1', 0, -2.2, 3.8, 0.9, 4, 1.28, 0x5c6c7e, 'courtyard');
  addCover('court_cover_w1', -12.5, -3.5, 3.2, 1.0, 4, 1.32, 0x5c6c7e, 'courtyard');
  addCover('court_cover_w2', -23.0, -4.0, 3.0, 1.0, 4, 1.32, 0x5c6c7e, 'courtyard');
  addCover('court_cover_e1', 12.5, -3.5, 3.2, 1.0, 4, 1.32, 0x5c6c7e, 'courtyard');
  addCover('court_cover_nw', -16.5, -14.5, 3.4, 1.1, 4, 1.35, 0x5c6c7e, 'courtyard');
  addCover('court_cover_ne', 16.5, -14.5, 3.4, 1.1, 4, 1.35, 0x5c6c7e, 'courtyard');

  // Central Control Room Bunker (X=-10..+10, Z=-22..-10, Y=+4..+8.8)
  addWall('ctrl_wall_w', -10.5, -9.7, 4.0, 8.8, -22.2, -9.8, 0x455568, 'control');
  addWall('ctrl_wall_e', 9.7, 10.5, 4.0, 8.8, -22.2, -9.8, 0x455568, 'control');
  addWall('ctrl_wall_n', -10.5, 10.5, 4.0, 8.8, -22.4, -21.6, 0x455568, 'control');
  // South facade with central 3.2m wide x 2.9m tall doorway (X=-1.6..+1.6)
  addWall('ctrl_wall_s_left', -10.5, -1.6, 4.0, 8.8, -10.4, -9.7, 0x4b5d70, 'control');
  addWall('ctrl_wall_s_right', 1.6, 10.5, 4.0, 8.8, -10.4, -9.7, 0x4b5d70, 'control');
  addWall('ctrl_wall_s_lintel', -1.6, 1.6, 6.9, 8.8, -10.4, -9.7, 0x4b5d70, 'control');
  addWall('ctrl_roof', -10.8, 10.8, 8.6, 9.3, -22.6, -9.5, 0x354454, 'control');

  // Dynamic Emergency Door riding cleanly on exterior steel track (zero jamb/lintel z-fighting!)
  addBox({
    id: 'control_door',
    minX: -1.56, maxX: 1.56, minY: 4.0, maxY: 6.86, minZ: -9.66, maxZ: -9.44,
    color: 0x7c3b2b, tag: 'control_door', zone: 'control', active: true,
  });

  // Control Room Desk & Consoles inside
  addBox({
    id: 'ctrl_desk',
    minX: -3.2, maxX: 3.2, minY: 4.0, maxY: 5.0, minZ: -18.8, maxZ: -17.2,
    color: 0x374657, tag: 'cover', zone: 'control',
  });
  addBox({
    id: 'ctrl_console_w',
    minX: -8.6, maxX: -6.8, minY: 4.0, maxY: 5.6, minZ: -18.5, maxZ: -13.0,
    color: 0x324152, tag: 'cover', zone: 'control',
  });
  addBox({
    id: 'ctrl_console_e',
    minX: 6.8, maxX: 8.6, minY: 4.0, maxY: 5.6, minZ: -18.5, maxZ: -13.0,
    color: 0x324152, tag: 'cover', zone: 'control',
  });

  // Retaining wall between Courtyard north edge (Z=-22.5) and Dam Crest (except stairs/ramp portals)
  addWall('dam_mid_wall_c', -20.6, 20.6, 4.0, 10.6, -38.2, -22.6, 0x4e5d6e, 'dam');

  // =========================================================================
  // 8. NORTH ASCENTS: WEST STAIRS (Hidden Ramp) & EAST RAMP (Y=+4 -> +10)
  // =========================================================================
  // West Stairs (hidden smooth ramp collider + decorative stepped treads)
  addRamp({
    id: 'west_stairs_ramp',
    minX: -28.0,
    maxX: -20.8,
    minZ: -38.0,
    maxZ: -22.2,
    yStart: 4,
    yEnd: 10,
    axis: 'z',
    dir: -1,
    color: 0x415061,
    tag: 'stairs_ramp',
    zone: 'westStairs',
  });
  visualStairs.push({
    minX: -28.0,
    maxX: -20.8,
    minZ: -38.0,
    maxZ: -22.2,
    yStart: 4,
    yEnd: 10,
    steps: 24,
  });
  addWall('west_stairs_wall_w', -28.8, -28.0, 4.0, 11.4, -38.2, -22.0, 0x3d4c5d, 'westStairs');
  addWall('west_stairs_wall_e', -20.8, -20.2, 4.0, 11.4, -38.2, -22.0, 0x3d4c5d, 'westStairs');

  // East Ramp
  addRamp({
    id: 'east_dam_ramp',
    minX: 20.8,
    maxX: 28.0,
    minZ: -38.0,
    maxZ: -22.2,
    yStart: 4,
    yEnd: 10,
    axis: 'z',
    dir: -1,
    color: 0x415061,
    tag: 'ramp',
    zone: 'eastRamp',
  });
  addWall('east_ramp_wall_w', 20.2, 20.8, 4.0, 11.4, -38.2, -22.0, 0x3d4c5d, 'eastRamp');
  addWall('east_ramp_wall_e', 28.0, 28.8, 4.0, 11.4, -38.2, -22.0, 0x3d4c5d, 'eastRamp');

  // Seal gaps outside stairs/ramp on the Z=-22.5 line
  addWall('north_flank_seal_w', -32.8, -28.2, 4.0, 11.4, -23.0, -22.2, 0x364454, 'perimeter');
  addWall('north_flank_seal_e', 28.2, 32.8, 4.0, 11.4, -23.0, -22.2, 0x364454, 'perimeter');

  // =========================================================================
  // 9. DAM CREST CABLE CAR STATION (North, Y = +10, total height diff = 12m!)
  // =========================================================================
  addFloor('dam_crest_floor', -36, 36, -51.5, -37.8, 10, 0x627080, 6.2, 'damCrest');
  // Aged monumental rain-soaked concrete dam crest parapet overlooking northern canyon
  addWall('dam_parapet_n_left', -36.5, -3.2, 10.0, 11.5, -52.4, -51.2, 0x8999aa, 'damCrest');
  addWall('dam_parapet_n_right', 3.2, 36.5, 10.0, 11.5, -52.4, -51.2, 0x8999aa, 'damCrest');
  // Back stop barrier behind cable car dock
  addWall('dam_parapet_n_dock', -3.2, 3.2, 10.0, 11.5, -52.4, -51.6, 0x738496, 'damCrest');
  // South railing on dam crest between west stairs and east ramp
  addWall('dam_parapet_s_center', -20.5, 20.5, 10.0, 11.3, -38.3, -37.7, 0x7b8b9c, 'damCrest', 'railing');
  // West & East dam crest boundary walls
  addWall('dam_bound_w', -37.0, -35.8, 10.0, 14.5, -52.4, -37.7, 0x4e5d6e, 'damCrest');
  addWall('dam_bound_e', 35.8, 37.0, 10.0, 14.5, -52.4, -37.7, 0x4e5d6e, 'damCrest');
  addWall('dam_south_cap_w', -36.5, -28.0, 10.0, 13.5, -38.3, -37.7, 0x4e5d6e, 'damCrest');
  addWall('dam_south_cap_e', 28.0, 36.5, 10.0, 13.5, -38.3, -37.7, 0x4e5d6e, 'damCrest');

  // Massive weathered concrete dam backdrop (iconic landmark visible from spawn!)
  addBox({
    id: 'dam_backdrop_wall_w',
    minX: -66, maxX: -36, minY: -3, maxY: 17.5, minZ: -52.5, maxZ: -49.5,
    color: 0x92a4b6, tag: 'landmark', zone: 'damCrest',
  });
  addBox({
    id: 'dam_backdrop_wall_e',
    minX: 36, maxX: 66, minY: -3, maxY: 17.5, minZ: -52.5, maxZ: -49.5,
    color: 0x92a4b6, tag: 'landmark', zone: 'damCrest',
  });

  // Dam crest approach covers
  addCover('dam_cover_w', -15.0, -43.0, 3.6, 1.0, 10, 1.28, 0x798899, 'damCrest');
  addCover('dam_cover_e', 15.0, -43.0, 3.6, 1.0, 10, 1.28, 0x798899, 'damCrest');
  addCover('dam_cover_c', 0, -40.8, 3.8, 0.9, 10, 1.25, 0x798899, 'damCrest');

  // Cable Car Cabin Frame (interior X=-2.4..+2.4, Z=-49.8..-45.4, Y=10..13.2)
  // Static colliders around cabin sides/back + half-height cover beside cabin doorway!
  addWall('cabin_wall_w', -2.7, -2.4, 10.0, 13.2, -50.1, -45.4, 0x4e647a, 'cableCar');
  addWall('cabin_wall_e', 2.4, 2.7, 10.0, 13.2, -50.1, -45.4, 0x4e647a, 'cableCar');
  addWall('cabin_wall_n', -2.7, 2.7, 10.0, 13.2, -50.4, -49.8, 0x4e647a, 'cableCar');
  // Half-height tactical cover flanking the cable car entrance (wide 2.2m door opening in center)
  addCover('cabin_door_cover_w', -1.75, -45.55, 1.3, 0.45, 10, 1.18, 0xc79222, 'cableCar');
  addCover('cabin_door_cover_e', 1.75, -45.55, 1.3, 0.45, 10, 1.18, 0xc79222, 'cableCar');

  // =========================================================================
  // YELLOW SAFETY GUIDE LINES (Main routes on floor)
  // =========================================================================
  // South exit split West & East
  addGuideLine(0, 46, 0, 42.2, 0, 0.34);
  addGuideLine(-44, 42.2, 44, 42.2, 0, 0.32);
  addGuideLine(-44, 42.2, -44, 34.0, 0, 0.32);
  addGuideLine(44, 42.2, 44, 34.0, 0, 0.32);
  // Zone A floor lines
  addGuideLine(-44, 20.0, -44, 3.5, 4, 0.3);
  addGuideLine(-44, 3.5, -48.5, 3.5, 4, 0.3);
  addGuideLine(-44, 6.8, -32.0, 6.8, 4, 0.28);
  addGuideLine(-44, -2.5, -32.0, -2.5, 4, 0.28);
  // Zone B floor lines
  addGuideLine(44, 12.5, 44, 3.5, 0, 0.3);
  addGuideLine(44, 3.5, 48.5, 3.5, 0, 0.3);
  addGuideLine(44, 6.8, 32.0, 6.8, 0, 0.28);
  addGuideLine(44, -2.5, 32.0, -2.5, 0, 0.28);
  // Courtyard to Control Room & North Stairs/Ramp
  addGuideLine(-32, -2.5, 18, -2.5, 4, 0.3);
  addGuideLine(0, -2.5, 0, -16.5, 4, 0.34);
  addGuideLine(-24.4, -2.5, -24.4, -22.2, 4, 0.3);
  addGuideLine(24.4, -8.5, 24.4, -22.2, 4, 0.3);
  addGuideLine(14, -12, 24.4, -12, 4, 0.28);
  // Dam crest lines to Cable Car
  addGuideLine(-24.4, -38.0, -24.4, -44.2, 10, 0.3);
  addGuideLine(24.4, -38.0, 24.4, -44.2, 10, 0.3);
  addGuideLine(-24.4, -44.2, 24.4, -44.2, 10, 0.32);
  addGuideLine(0, -44.2, 0, -44.70, 10, 0.36);

  // =========================================================================
  // LARGE HIGH-CONTRAST SIGNS (CanvasTexture billboards/boards)
  // =========================================================================
  signs.push(
    // 4-sided non-intersecting light-box billboards atop Towers A & B (clean from every 360° angle!)
    { id: 'sign_tower_A_south', text: 'A', subtext: '变压器场', x: -46.5, y: 15.8, z: -1.74, rotY: 0, width: 5.4, height: 5.4, bg: '#132238', fg: '#ffd24c', border: '#ffd24c', emissive: true, zone: 'zoneA', mount: 'towerBox' },
    { id: 'sign_tower_A_east', text: 'A', subtext: '变压器场', x: -43.74, y: 15.8, z: -4.5, rotY: Math.PI / 2, width: 5.4, height: 5.4, bg: '#132238', fg: '#ffd24c', border: '#ffd24c', emissive: true, zone: 'zoneA', mount: 'towerBox' },
    { id: 'sign_tower_A_north', text: 'A', subtext: '变压器场', x: -46.5, y: 15.8, z: -7.26, rotY: Math.PI, width: 5.4, height: 5.4, bg: '#132238', fg: '#ffd24c', border: '#ffd24c', emissive: true, zone: 'zoneA', mount: 'towerBox' },
    { id: 'sign_tower_A_west', text: 'A', subtext: '变压器场', x: -49.26, y: 15.8, z: -4.5, rotY: -Math.PI / 2, width: 5.4, height: 5.4, bg: '#132238', fg: '#ffd24c', border: '#ffd24c', emissive: true, zone: 'zoneA', mount: 'towerBox' },

    { id: 'sign_tower_B_south', text: 'B', subtext: '排水泵房', x: 46.5, y: 15.0, z: -2.74, rotY: 0, width: 5.4, height: 5.4, bg: '#122936', fg: '#54e2ff', border: '#54e2ff', emissive: true, zone: 'zoneB', mount: 'towerBox' },
    { id: 'sign_tower_B_west', text: 'B', subtext: '排水泵房', x: 43.74, y: 15.0, z: -5.5, rotY: -Math.PI / 2, width: 5.4, height: 5.4, bg: '#122936', fg: '#54e2ff', border: '#54e2ff', emissive: true, zone: 'zoneB', mount: 'towerBox' },
    { id: 'sign_tower_B_north', text: 'B', subtext: '排水泵房', x: 46.5, y: 15.0, z: -8.26, rotY: Math.PI, width: 5.4, height: 5.4, bg: '#122936', fg: '#54e2ff', border: '#54e2ff', emissive: true, zone: 'zoneB', mount: 'towerBox' },
    { id: 'sign_tower_B_east', text: 'B', subtext: '排水泵房', x: 49.26, y: 15.0, z: -5.5, rotY: Math.PI / 2, width: 5.4, height: 5.4, bg: '#122936', fg: '#54e2ff', border: '#54e2ff', emissive: true, zone: 'zoneB', mount: 'towerBox' },

    // South split directional boards (grounded on steel posts mounted to South Plaza parapet)
    { id: 'sign_dir_west', text: '← A 变压器场', subtext: '高架栈桥（视野开阔）', x: -13.5, y: 2.35, z: 34.35, rotY: 0, width: 6.2, height: 2.1, bg: '#101d2e', fg: '#ffe073', border: '#f2b705', emissive: true, postBaseY: 0.0 },
    { id: 'sign_dir_east', text: 'B 排水泵房 →', subtext: '低位排水渠（掩体密集）', x: 13.5, y: 2.35, z: 34.35, rotY: 0, width: 6.2, height: 2.1, bg: '#101d2e', fg: '#80ecff', border: '#38c8e8', emissive: true, postBaseY: 0.0 },

    // Control Room large roof sign (visible cleanly from tunnel exit!)
    { id: 'sign_ctrl_roof', text: '中央控制室', subtext: 'HELIOS-07 · CENTRAL CONTROL', x: 0, y: 11.0, z: -9.6, rotY: 0, width: 11.8, height: 2.8, bg: '#162436', fg: '#ffffff', border: '#eab547', emissive: true, postBaseY: 9.2 },
    // Dynamic Door Status Board right next to the emergency door
    { id: 'sign_ctrl_door_status', text: '应急门已锁定', subtext: '缺少 A、B 供电切断', x: 3.8, y: 5.9, z: -9.58, rotY: 0, width: 3.4, height: 1.5, bg: '#2c1215', fg: '#ff8a8a', border: '#ff5252', emissive: true, dynamic: 'doorStatus' },

    // Breaker cabinet labels (lifted cleanly above wall-mounted emergency sconce)
    { id: 'sign_breaker_A', text: 'A 区供电开关柜', subtext: '长按 E 1.5秒 断电', x: -49.1, y: 7.25, z: 3.5, rotY: Math.PI / 2, width: 3.2, height: 1.3, bg: '#1c2530', fg: '#ffd24c', border: '#f2b705', emissive: true, dynamic: 'breakerA' },
    { id: 'sign_breaker_B', text: 'B 区供电开关柜', subtext: '长按 E 1.5秒 断电', x: 49.1, y: 3.25, z: 3.5, rotY: -Math.PI / 2, width: 3.2, height: 1.3, bg: '#182730', fg: '#6be6ff', border: '#38c8e8', emissive: true, dynamic: 'breakerB' },

    // Corridor & low-ceiling signs
    { id: 'sign_corridor_a', text: '维修廊道 → B', subtext: '横向通道', x: -31.6, y: 6.7, z: 7.0, rotY: -Math.PI / 2, width: 3.6, height: 1.2, bg: '#14202e', fg: '#eef5ff', border: '#90b4d4', emissive: true },
    { id: 'sign_corridor_b', text: '← 维修廊道 A', subtext: '横向通道', x: 31.6, y: 2.7, z: 7.0, rotY: Math.PI / 2, width: 3.6, height: 1.2, bg: '#14202e', fg: '#eef5ff', border: '#90b4d4', emissive: true },
    { id: 'sign_low_pipe', text: '低顶管道 1.4m', subtext: '按 C 蹲姿通过', x: -21.0, y: 6.45, z: 8.12, rotY: Math.PI, width: 3.8, height: 1.2, bg: '#302310', fg: '#ffd266', border: '#f2b705', emissive: true },

    // North climb signs (mounted on portal truss frames)
    { id: 'sign_west_stairs', text: '↑ 西侧楼梯', subtext: '通往坝顶缆车站', x: -24.4, y: 7.6, z: -22.0, rotY: 0, width: 4.8, height: 1.5, bg: '#142233', fg: '#ffffff', border: '#f2b705', emissive: true, gantrySpan: 7.6 },
    { id: 'sign_east_ramp', text: '↑ 东侧坡道', subtext: '通往坝顶缆车站', x: 24.4, y: 7.6, z: -22.0, rotY: 0, width: 4.8, height: 1.5, bg: '#142233', fg: '#ffffff', border: '#f2b705', emissive: true, gantrySpan: 7.6 },

    // Dam Crest Cable Car Station sign (bolted directly across the front A-frame struts — 100% unobstructed!)
    { id: 'sign_cable_station', text: '坝顶缆车站', subtext: 'HELIOS-07 · EL. 1,472M', x: 0, y: 15.1, z: -45.25, rotY: 0, width: 6.4, height: 1.65, bg: '#132436', fg: '#ffffff', border: '#eab547', emissive: true, gantrySpan: 8.8 }
  );

  // =========================================================================
  // ZONE LIGHTS (100% physically mounted on poles, ceilings, or walls — zero floating lamps!)
  // =========================================================================
  lights.push(
    { id: 'light_tunnel', x: 0, y: 4.3, z: 46.8, color: 0xffcd7a, intensity: 34, distance: 26, group: 'always', mount: { type: 'ceiling', ceilingY: 4.5 }, coneHeight: 4.0, coneRadius: 2.6, coneOpacity: 0.08 },
    // Flanking South Plaza gooseneck lamp posts bolted onto parapet (leaves center sightline to Control Room crystal clear!)
    { id: 'light_south_w_inner', x: -16.5, y: 6.1, z: 35.5, color: 0xffc66e, intensity: 44, distance: 34, group: 'always', mount: { type: 'pole', poleX: -16.5, poleZ: 34.0, baseY: 0 }, coneHeight: 5.9, coneRadius: 3.1, coneOpacity: 0.10 },
    { id: 'light_south_e_inner', x: 16.5, y: 6.1, z: 35.5, color: 0xffc66e, intensity: 44, distance: 34, group: 'always', mount: { type: 'pole', poleX: 16.5, poleZ: 34.0, baseY: 0 }, coneHeight: 5.9, coneRadius: 3.1, coneOpacity: 0.10 },
    { id: 'light_south_w', x: -31.0, y: 6.1, z: 35.5, color: 0xffc472, intensity: 40, distance: 34, group: 'always', mount: { type: 'pole', poleX: -31.0, poleZ: 34.0, baseY: 0 }, coneHeight: 5.9, coneRadius: 3.0, coneOpacity: 0.10 },
    { id: 'light_south_e', x: 31.0, y: 6.1, z: 35.5, color: 0xffc472, intensity: 40, distance: 34, group: 'always', mount: { type: 'pole', poleX: 31.0, poleZ: 34.0, baseY: 0 }, coneHeight: 5.9, coneRadius: 3.0, coneOpacity: 0.10 },
    // Zone A switchable floodlight poles + wall-mounted emergency light
    { id: 'light_zoneA_main1', x: -42.5, y: 10.6, z: 5.0, color: 0xffcc70, intensity: 74, distance: 44, group: 'powerA', mount: { type: 'pole', poleX: -40.8, poleZ: 5.0, baseY: 4.0 }, coneHeight: 6.4, coneRadius: 3.5, coneOpacity: 0.11 },
    { id: 'light_zoneA_main2', x: -47.8, y: 9.8, z: 20.0, color: 0xffc46b, intensity: 54, distance: 36, group: 'powerA', mount: { type: 'pole', poleX: -49.5, poleZ: 20.0, baseY: 4.0 }, coneHeight: 5.7, coneRadius: 3.2, coneOpacity: 0.10 },
    { id: 'light_zoneA_emerg', x: -48.9, y: 6.3, z: 3.5, color: 0x4ae0ff, intensity: 22, distance: 24, group: 'emergency', mount: { type: 'wall', wallX: -49.3, wallZ: 3.5 }, noCone: true },
    // Zone B ceiling high-bay lamp + drainage channel pole + emergency wall sconce
    { id: 'light_zoneB_main1', x: 45.0, y: 6.5, z: 4.0, color: 0xffcc70, intensity: 68, distance: 40, group: 'powerB', mount: { type: 'ceiling', ceilingY: 6.8 }, coneHeight: 6.1, coneRadius: 3.4, coneOpacity: 0.10 },
    { id: 'light_zoneB_main2', x: 48.4, y: 4.4, z: 23.0, color: 0xffbe62, intensity: 48, distance: 34, group: 'powerB', mount: { type: 'pole', poleX: 49.9, poleZ: 23.0, baseY: -2.0 }, coneHeight: 6.0, coneRadius: 2.9, coneOpacity: 0.10 },
    { id: 'light_zoneB_emerg', x: 48.9, y: 2.3, z: 3.5, color: 0x4ae0ff, intensity: 22, distance: 24, group: 'emergency', mount: { type: 'wall', wallX: 49.3, wallZ: 3.5 }, noCone: true },
    // Maintenance corridor parapet pole, flanking courtyard floodlight masts, interior ceiling lamp, north climb poles
    { id: 'light_corridor_mid', x: -2.0, y: 7.4, z: 9.9, color: 0xffc875, intensity: 48, distance: 34, group: 'always', mount: { type: 'pole', poleX: -2.0, poleZ: 11.4, baseY: 2.0 }, coneHeight: 5.4, coneRadius: 2.9, coneOpacity: 0.09 },
    { id: 'light_courtyard_w', x: -11.8, y: 9.8, z: -8.2, color: 0xffce80, intensity: 54, distance: 42, group: 'always', mount: { type: 'pole', poleX: -11.8, poleZ: -9.6, baseY: 4.0 }, coneHeight: 5.7, coneRadius: 3.3, coneOpacity: 0.09 },
    { id: 'light_courtyard_e', x: 11.8, y: 9.8, z: -8.2, color: 0xffce80, intensity: 54, distance: 42, group: 'always', mount: { type: 'pole', poleX: 11.8, poleZ: -9.6, baseY: 4.0 }, coneHeight: 5.7, coneRadius: 3.3, coneOpacity: 0.09 },
    { id: 'light_ctrl_inside', x: 0, y: 8.42, z: -15.5, color: 0xd8f0ff, intensity: 44, distance: 26, group: 'always', mount: { type: 'ceiling', ceilingY: 8.6 }, noCone: true },
    { id: 'light_west_stairs', x: -26.8, y: 12.6, z: -30.0, color: 0xffca7a, intensity: 46, distance: 30, group: 'always', mount: { type: 'pole', poleX: -28.2, poleZ: -30.0, baseY: 7.0 }, coneHeight: 5.4, coneRadius: 3.0, coneOpacity: 0.09 },
    { id: 'light_east_ramp', x: 26.8, y: 12.6, z: -30.0, color: 0xffca7a, intensity: 46, distance: 30, group: 'always', mount: { type: 'pole', poleX: 28.2, poleZ: -30.0, baseY: 7.0 }, coneHeight: 5.4, coneRadius: 3.0, coneOpacity: 0.09 },
    // Dam crest gooseneck poles & cable car interior panel light
    { id: 'light_dam_crest_w', x: -12.0, y: 16.0, z: -48.3, color: 0xffe4ad, intensity: 56, distance: 44, group: 'always', mount: { type: 'pole', poleX: -12.0, poleZ: -49.8, baseY: 10.0 }, coneHeight: 5.8, coneRadius: 3.4, coneOpacity: 0.10 },
    { id: 'light_dam_crest_e', x: 12.0, y: 16.0, z: -48.3, color: 0xffe4ad, intensity: 56, distance: 44, group: 'always', mount: { type: 'pole', poleX: 12.0, poleZ: -49.8, baseY: 10.0 }, coneHeight: 5.8, coneRadius: 3.4, coneOpacity: 0.10 },
    { id: 'light_cabin', x: 0, y: 12.95, z: -47.6, color: 0xa3e4ff, intensity: 28, distance: 18, group: 'always', mount: { type: 'none' }, noCone: true }
  );

  // =========================================================================
  // INTERACTABLES, ZONES, SPAWNS, AND EXTRACTION VOLUME
  // =========================================================================
  const interactables = {
    breaker_A: {
      id: 'breaker_A',
      type: 'breaker',
      breakerKey: 'A',
      label: 'A 区供电开关柜',
      position: { x: -49.15, y: 5.3, z: 3.5 },
      colliderId: 'breaker_cabinet_A',
      markerPosition: { x: -49.6, y: 7.0, z: 3.5 },
      range: 2.0,
    },
    breaker_B: {
      id: 'breaker_B',
      type: 'breaker',
      breakerKey: 'B',
      label: 'B 区供电开关柜',
      position: { x: 49.15, y: 1.3, z: 3.5 },
      colliderId: 'breaker_cabinet_B',
      markerPosition: { x: 49.6, y: 3.0, z: 3.5 },
      range: 2.0,
    },
    recorder: {
      id: 'recorder',
      type: 'recorder',
      label: '橙色记录器',
      position: { x: 0, y: 5.25, z: -17.35 },
      colliderId: null,
      markerPosition: { x: 0, y: 6.4, z: -17.35 },
      range: 3.2,
    },
    winch: {
      id: 'winch',
      type: 'winch',
      label: '缆车绞盘控制箱',
      position: { x: 1.75, y: 11.2, z: -47.6 },
      colliderId: null,
      markerPosition: { x: 0, y: 12.6, z: -47.6 },
      range: 3.0,
    },
  };

  const extractionZone = {
    minX: -2.4,
    maxX: 2.4,
    minY: 9.8,
    maxY: 13.4,
    minZ: -49.8,
    maxZ: -45.2,
  };

  const doorTriggerZone = {
    minX: -4.5,
    maxX: 4.5,
    minY: 3.8,
    maxY: 7.5,
    minZ: -10.5,
    maxZ: -6.2,
  };

  // M2 Full Patrol Roster: 8 initial guards (2 Courtyard, 2 Zone A, 2 Zone B, 2 Dam Crest).
  // Index 0 preserves exact Courtyard Guard 1 spawn & patrol for deterministic close-up camera & test compatibility.
  const enemies = [
    {
      id: 'guard_courtyard_1',
      zone: 'courtyard',
      spawn: { x: -5.5, y: 4.0, z: -5.5 },
      yaw: 0, // facing south (+Z) toward approach routes
      patrolWaypoints: [
        { x: -7.5, y: 4.0, z: -5.5 },
        { x: 7.5, y: 4.0, z: -5.5 },
      ],
      alarmDestination: { x: 0, y: 10.0, z: -41.5 },
      alarmWaypoints: [
        { x: -24.2, y: 4.0, z: -18.0 },
        { x: -24.2, y: 7.0, z: -30.0 },
        { x: -24.2, y: 10.0, z: -41.5 },
        { x: -8.0, y: 10.0, z: -42.5 },
      ],
    },
    {
      id: 'guard_courtyard_2',
      zone: 'courtyard',
      spawn: { x: 13.5, y: 4.0, z: -7.5 },
      yaw: -0.45,
      patrolWaypoints: [
        { x: 13.5, y: 4.0, z: -7.5 },
        { x: 13.5, y: 4.0, z: -18.5 },
        { x: 5.5, y: 4.0, z: -6.0 },
      ],
      alarmDestination: { x: 8.5, y: 10.0, z: -42.5 },
      alarmWaypoints: [
        { x: 24.4, y: 4.0, z: -18.0 },
        { x: 24.4, y: 7.0, z: -30.0 },
        { x: 24.4, y: 10.0, z: -41.5 },
        { x: 8.5, y: 10.0, z: -42.5 },
      ],
    },
    {
      id: 'guard_zoneA_1',
      zone: 'zoneA',
      spawn: { x: -46.5, y: 4.0, z: 7.2 },
      yaw: 0.25,
      patrolWaypoints: [
        { x: -46.5, y: 4.0, z: 7.2 },
        { x: -46.5, y: 4.0, z: 13.5 },
        { x: -36.0, y: 4.0, z: 7.2 },
      ],
      alarmDestination: { x: -11.0, y: 10.0, z: -42.5 },
      alarmWaypoints: [
        { x: -34.0, y: 4.0, z: -2.5 },
        { x: -24.4, y: 4.0, z: -18.0 },
        { x: -24.4, y: 7.0, z: -30.0 },
        { x: -24.4, y: 10.0, z: -41.5 },
        { x: -11.0, y: 10.0, z: -42.5 },
      ],
    },
    {
      id: 'guard_zoneA_2',
      zone: 'zoneA',
      spawn: { x: -37.5, y: 4.0, z: -1.5 },
      yaw: -1.1,
      patrolWaypoints: [
        { x: -37.5, y: 4.0, z: -1.5 },
        { x: -42.0, y: 4.0, z: -7.2 },
        { x: -35.0, y: 4.0, z: 4.5 },
      ],
      alarmDestination: { x: -5.5, y: 10.0, z: -42.8 },
      alarmWaypoints: [
        { x: -26.5, y: 4.0, z: -14.0 },
        { x: -24.4, y: 4.0, z: -21.0 },
        { x: -24.4, y: 7.0, z: -30.0 },
        { x: -24.4, y: 10.0, z: -41.5 },
        { x: -5.5, y: 10.0, z: -42.8 },
      ],
    },
    {
      id: 'guard_zoneB_1',
      zone: 'zoneB',
      spawn: { x: 46.5, y: 0.0, z: 6.2 },
      yaw: -0.3,
      patrolWaypoints: [
        { x: 46.5, y: 0.0, z: 6.2 },
        { x: 46.5, y: 0.0, z: 10.8 },
        { x: 37.5, y: 0.0, z: 5.0 },
      ],
      alarmDestination: { x: 10.5, y: 10.0, z: -42.5 },
      alarmWaypoints: [
        { x: 33.0, y: 0.0, z: -2.5 },
        { x: 18.0, y: 4.0, z: -2.5 },
        { x: 24.4, y: 4.0, z: -16.0 },
        { x: 24.4, y: 7.0, z: -30.0 },
        { x: 24.4, y: 10.0, z: -41.5 },
        { x: 10.5, y: 10.0, z: -42.5 },
      ],
    },
    {
      id: 'guard_zoneB_2',
      zone: 'zoneB',
      spawn: { x: 41.5, y: 0.0, z: -4.0 },
      yaw: 1.5,
      patrolWaypoints: [
        { x: 41.5, y: 0.0, z: -4.0 },
        { x: 35.5, y: 0.0, z: -1.0 },
        { x: 42.0, y: 0.0, z: -7.5 },
      ],
      alarmDestination: { x: 5.5, y: 10.0, z: -42.8 },
      alarmWaypoints: [
        { x: 30.0, y: 0.6, z: -2.5 },
        { x: 18.0, y: 4.0, z: -2.5 },
        { x: 24.4, y: 4.0, z: -18.0 },
        { x: 24.4, y: 7.0, z: -30.0 },
        { x: 24.4, y: 10.0, z: -41.5 },
        { x: 5.5, y: 10.0, z: -42.8 },
      ],
    },
    {
      id: 'guard_dam_1',
      zone: 'damCrest',
      spawn: { x: -18.5, y: 10.0, z: -46.2 },
      yaw: Math.PI / 2,
      patrolWaypoints: [
        { x: -18.5, y: 10.0, z: -46.2 },
        { x: -8.0, y: 10.0, z: -46.2 },
        { x: -18.5, y: 10.0, z: -40.8 },
      ],
      alarmDestination: { x: -6.5, y: 10.0, z: -43.5 },
      alarmWaypoints: [
        { x: -10.0, y: 10.0, z: -44.0 },
        { x: -5.2, y: 10.0, z: -42.5 },
      ],
    },
    {
      id: 'guard_dam_2',
      zone: 'damCrest',
      spawn: { x: 18.5, y: 10.0, z: -46.2 },
      yaw: -Math.PI / 2,
      patrolWaypoints: [
        { x: 18.5, y: 10.0, z: -46.2 },
        { x: 8.0, y: 10.0, z: -46.2 },
        { x: 18.5, y: 10.0, z: -40.8 },
      ],
      alarmDestination: { x: 6.5, y: 10.0, z: -43.5 },
      alarmWaypoints: [
        { x: 10.0, y: 10.0, z: -44.0 },
        { x: 5.2, y: 10.0, z: -42.5 },
      ],
    },
  ];

  // M2 Alarm Reinforcements (2 guards entering from far perimeter guardhouse roads after recorder pickup; never pop in front of player!)
  const reinforcementEnemies = [
    {
      id: 'reinf_west_1',
      zone: 'zoneA',
      isReinforcement: true,
      spawn: { x: -55.0, y: 4.0, z: -7.0 },
      yaw: Math.PI / 2,
      patrolWaypoints: [
        { x: -44.0, y: 4.0, z: -7.0 },
        { x: -34.0, y: 4.0, z: -2.5 },
        { x: -24.4, y: 4.0, z: -18.0 },
        { x: -24.4, y: 7.0, z: -30.0 },
        { x: -24.4, y: 10.0, z: -41.5 },
        { x: -9.0, y: 10.0, z: -43.0 },
      ],
      alarmWaypoints: [
        { x: -44.0, y: 4.0, z: -7.0 },
        { x: -34.0, y: 4.0, z: -2.5 },
        { x: -24.4, y: 4.0, z: -18.0 },
        { x: -24.4, y: 7.0, z: -30.0 },
        { x: -24.4, y: 10.0, z: -41.5 },
        { x: -9.0, y: 10.0, z: -43.0 },
      ],
    },
    {
      id: 'reinf_east_1',
      zone: 'zoneB',
      isReinforcement: true,
      spawn: { x: 55.5, y: 0.0, z: -1.5 },
      yaw: -Math.PI / 2,
      patrolWaypoints: [
        { x: 43.0, y: 0.0, z: -2.0 },
        { x: 32.0, y: 0.0, z: -2.5 },
        { x: 18.0, y: 4.0, z: -2.5 },
        { x: 24.4, y: 4.0, z: -18.0 },
        { x: 24.4, y: 7.0, z: -30.0 },
        { x: 24.4, y: 10.0, z: -41.5 },
        { x: 9.0, y: 10.0, z: -43.0 },
      ],
      alarmWaypoints: [
        { x: 43.0, y: 0.0, z: -2.0 },
        { x: 32.0, y: 0.0, z: -2.5 },
        { x: 18.0, y: 4.0, z: -2.5 },
        { x: 24.4, y: 4.0, z: -18.0 },
        { x: 24.4, y: 7.0, z: -30.0 },
        { x: 24.4, y: 10.0, z: -41.5 },
        { x: 9.0, y: 10.0, z: -43.0 },
      ],
    },
  ];

  // Tactical cover anchors used by EnemyAgent cover-seeking AI when taking fire (gun.md §5)
  const coverSpots = [
    // Courtyard covers (Y = 4)
    { id: 'cs_court_c1_n', x: 0.0, y: 4.0, z: -3.5, zone: 'courtyard' },
    { id: 'cs_court_w1_n', x: -12.5, y: 4.0, z: -5.0, zone: 'courtyard' },
    { id: 'cs_court_w2_n', x: -23.0, y: 4.0, z: -5.5, zone: 'courtyard' },
    { id: 'cs_court_e1_n', x: 12.5, y: 4.0, z: -5.0, zone: 'courtyard' },
    { id: 'cs_court_nw', x: -16.5, y: 4.0, z: -16.2, zone: 'courtyard' },
    { id: 'cs_court_ne', x: 16.5, y: 4.0, z: -16.2, zone: 'courtyard' },
    // Zone A covers (Y = 4)
    { id: 'cs_zoneA_mid_n', x: -42.0, y: 4.0, z: -0.2, zone: 'zoneA' },
    { id: 'cs_zoneA_mid_s', x: -42.0, y: 4.0, z: 3.2, zone: 'zoneA' },
    { id: 'cs_zoneA_ne', x: -36.5, y: 4.0, z: -6.7, zone: 'zoneA' },
    { id: 'cs_zoneA_tf1', x: -52.5, y: 4.0, z: 7.5, zone: 'zoneA' },
    // Zone B covers (Y = 0)
    { id: 'cs_zoneB_mid_n', x: 41.5, y: 0.0, z: -1.2, zone: 'zoneB' },
    { id: 'cs_zoneB_mid_s', x: 41.5, y: 0.0, z: 2.2, zone: 'zoneB' },
    { id: 'cs_zoneB_nw', x: 36.5, y: 0.0, z: -7.2, zone: 'zoneB' },
    { id: 'cs_zoneB_pump', x: 42.5, y: 0.0, z: 5.0, zone: 'zoneB' },
    // Dam Crest covers (Y = 10)
    { id: 'cs_dam_w', x: -15.0, y: 10.0, z: -44.6, zone: 'damCrest' },
    { id: 'cs_dam_e', x: 15.0, y: 10.0, z: -44.6, zone: 'damCrest' },
    { id: 'cs_dam_c', x: 0.0, y: 10.0, z: -42.4, zone: 'damCrest' },
  ];

  // Zone names for HUD top-right location readout
  const zones = [
    { name: '检修隧道（安全区）', minX: -8, maxX: 8, minZ: 44, maxZ: 55 },
    { name: '南侧入口广场', minX: -54, maxX: 54, minZ: 34, maxZ: 46 },
    { name: '西侧高架栈桥', minX: -52, maxX: -37, minZ: 16, maxZ: 34 },
    { name: '东侧低位排水渠', minX: 37, maxX: 52, minZ: 13, maxZ: 34 },
    { name: 'A 区 · 露天变压器场', minX: -60, maxX: -32, minZ: -10, maxZ: 16 },
    { name: 'B 区 · 排水泵房', minX: 32, maxX: 60, minZ: -10, maxZ: 13 },
    { name: '横向维修廊道', minX: -32, maxX: 32, minZ: 2.5, maxZ: 12 },
    { name: '中央控制室', minX: -10.5, maxX: 10.5, minZ: -22.5, maxZ: -9.8 },
    { name: '中央控制室广场', minX: -33, maxX: 33, minZ: -23, maxZ: 2.5 },
    { name: '西侧楼梯', minX: -29, maxX: -20, minZ: -38, maxZ: -22 },
    { name: '东侧坡道', minX: 20, maxX: 29, minZ: -38, maxZ: -22 },
    { name: '坝顶缆车站', minX: -38, maxX: 38, minZ: -53, maxZ: -37.5 },
  ];

  return {
    playerSpawn: {
      position: { x: 0, y: 0, z: 46.2 },
      yaw: 0, // 0 faces North (-Z)
      pitch: 0,
    },
    boxes,
    ramps,
    visualStairs,
    guideLines,
    signs,
    lights,
    interactables,
    extractionZone,
    doorTriggerZone,
    enemies,
    reinforcementEnemies,
    coverSpots,
    zones,
  };
}

export function populateCollisionWorld(collisionWorld, levelData) {
  collisionWorld.clear();
  for (const box of levelData.boxes) {
    if (box.visualOnly) continue;
    collisionWorld.addAABB(box);
  }
  for (const ramp of levelData.ramps) {
    collisionWorld.addRamp(ramp);
  }

  // Bullet-only material hit volumes for Glass Windows & Water Surfaces (distinct shattering & splash impacts!)
  const surfaceVolumes = [
    // Control Room south observation windows (Destructible Glass: 1st hit cracks, 2nd hit shatters!)
    {
      id: 'ctrl_glass_w',
      minX: -8.65,
      maxX: -5.15,
      minY: 6.85,
      maxY: 7.9,
      minZ: -9.68,
      maxZ: -9.5,
      surface: 'glass',
      meta: {
        destructible: 'window',
        windowId: 'ctrl_win_w',
        bounds: { minX: -8.65, maxX: -5.15, minY: 6.85, maxY: 7.9 },
      },
    },
    {
      id: 'ctrl_glass_e',
      minX: 5.15,
      maxX: 8.65,
      minY: 6.85,
      maxY: 7.9,
      minZ: -9.68,
      maxZ: -9.5,
      surface: 'glass',
      meta: {
        destructible: 'window',
        windowId: 'ctrl_win_e',
        bounds: { minX: 5.15, maxX: 8.65, minY: 6.85, maxY: 7.9 },
      },
    },
    // Cable Car cabin upper panoramic glass panes (Glass)
    { id: 'cabin_glass_w', minX: -2.62, maxX: -2.48, minY: 11.4, maxY: 13.1, minZ: -49.8, maxZ: -45.5, surface: 'glass' },
    { id: 'cabin_glass_e', minX: 2.48, maxX: 2.62, minY: 11.4, maxY: 13.1, minZ: -49.8, maxZ: -45.5, surface: 'glass' },
    { id: 'cabin_glass_n', minX: -2.4, maxX: 2.4, minY: 11.4, maxY: 13.1, minZ: -50.0, maxZ: -49.88, surface: 'glass' },
    // Spillway Basin & East Sunken Drainage Water Planes (Water)
    { id: 'water_spillway', minX: -38, maxX: 38, minY: -2.35, maxY: -2.06, minZ: 11.6, maxZ: 34.0, surface: 'water' },
    { id: 'water_drainage', minX: 38.6, maxX: 50.0, minY: -2.1, maxY: -1.9, minZ: 18.5, maxZ: 28.1, surface: 'water' },
  ];
  for (const sv of surfaceVolumes) {
    collisionWorld.addAABB({
      ...sv,
      tag: sv.surface,
      blocksMovement: false,
      blocksSight: false,
      blocksBullets: true,
    });
  }

  // Interactive shootable overhead/wall/pole lamp bulbs (bullet-only hitboxes — shooting shatters glass & darkens scene!)
  for (const lDef of levelData.lights) {
    if (!lDef.mount || lDef.mount.type === 'none') continue;
    const r = lDef.mount.type === 'wall' ? 0.28 : 0.42;
    collisionWorld.addAABB({
      id: `destruct_light_${lDef.id}`,
      minX: lDef.x - r,
      maxX: lDef.x + r,
      minY: lDef.y - 0.28,
      maxY: lDef.y + 0.30,
      minZ: lDef.z - r,
      maxZ: lDef.z + r,
      tag: 'bulb',
      surface: 'bulb',
      blocksMovement: false,
      blocksSight: false,
      blocksBullets: true,
      meta: { destructible: 'light', lightId: lDef.id },
    });
  }

  // Interactive shootable Control Room SCADA monitors & Cable Car winch screen (shooting glitches & extinguishes screen!)
  const scadaHitboxes = [
    { screenId: 'scada_desk_0', minX: -2.62, maxX: -1.38, minY: 5.06, maxY: 5.84, minZ: -18.36, maxZ: -18.02 },
    { screenId: 'scada_desk_1', minX: 1.38, maxX: 2.62, minY: 5.06, maxY: 5.84, minZ: -18.36, maxZ: -18.02 },
    { screenId: 'scada_w_0', minX: -7.32, maxX: -7.02, minY: 5.60, maxY: 6.50, minZ: -14.95, maxZ: -13.45 },
    { screenId: 'scada_w_1', minX: -7.32, maxX: -7.02, minY: 5.60, maxY: 6.50, minZ: -17.55, maxZ: -16.05 },
    { screenId: 'scada_e_0', minX: 7.02, maxX: 7.32, minY: 5.60, maxY: 6.50, minZ: -14.95, maxZ: -13.45 },
    { screenId: 'scada_e_1', minX: 7.02, maxX: 7.32, minY: 5.60, maxY: 6.50, minZ: -17.55, maxZ: -16.05 },
    { screenId: 'scada_winch', minX: 1.44, maxX: 2.06, minY: 11.06, maxY: 11.48, minZ: -47.72, maxZ: -47.24 },
  ];
  for (const sb of scadaHitboxes) {
    collisionWorld.addAABB({
      id: `destruct_screen_${sb.screenId}`,
      minX: sb.minX,
      maxX: sb.maxX,
      minY: sb.minY,
      maxY: sb.maxY,
      minZ: sb.minZ,
      maxZ: sb.maxZ,
      tag: 'screen',
      surface: 'screen',
      blocksMovement: false,
      blocksSight: false,
      blocksBullets: true,
      meta: { destructible: 'screen', screenId: sb.screenId, bounds: sb },
    });
  }

  // Interactive destructible Control Room enamel coffee mug at (1.12, 5.025, -17.48) — bullet-only collider!
  collisionWorld.addAABB({
    id: 'destruct_mug_ctrl_mug',
    minX: 1.02,
    maxX: 1.24,
    minY: 5.02,
    maxY: 5.19,
    minZ: -17.58,
    maxZ: -17.38,
    tag: 'ceramic',
    surface: 'ceramic',
    blocksMovement: false,
    blocksSight: false,
    blocksBullets: true,
    meta: { destructible: 'mug', mugId: 'ctrl_mug' },
  });

  // R04 Pillar 1: Bullet-only metallic enclosure hit volumes for NEMA 4X junction boxes, Fire-Alarm Pull Stations,
  // RMC conduits & cast-iron slotted floor drainage grates (triggers crisp sparks + hollow metallic enclosure acoustics!)
  const enclosureHitboxes = [
    // Spawn Tunnel West Wall Fire-Alarm Pull Station, NEMA 4X Junction Box & RMC Trunk
    { id: 'infra_tunnel_fire_w', minX: -6.20, maxX: -6.02, minY: 1.14, maxY: 1.38, minZ: 48.08, maxZ: 48.32 },
    { id: 'infra_tunnel_nema_w', minX: -6.20, maxX: -5.98, minY: 1.48, maxY: 1.86, minZ: 48.92, maxZ: 49.28 },
    { id: 'infra_tunnel_rmc_w', minX: -6.20, maxX: -6.08, minY: 1.58, maxY: 1.84, minZ: 45.55, maxZ: 51.75 },
    { id: 'infra_tunnel_nema_e', minX: 5.98, maxX: 6.20, minY: 1.48, maxY: 1.86, minZ: 48.20, maxZ: 48.60 },
    // Spawn Tunnel Cast-Iron Slotted Floor Drainage Grates (flush bullet-only volumes)
    { id: 'infra_tunnel_grate_w', minX: -3.05, maxX: -2.65, minY: -0.02, maxY: 0.03, minZ: 45.25, maxZ: 52.60 },
    { id: 'infra_tunnel_grate_e', minX: 2.65, maxX: 3.05, minY: -0.02, maxY: 0.03, minZ: 45.25, maxZ: 52.60 },
    // Control Room Exterior Wall Fire-Alarm & NEMA 4X Box
    { id: 'infra_ctrl_fire', minX: -3.38, maxX: -3.12, minY: 5.14, maxY: 5.38, minZ: -9.68, maxZ: -9.52 },
    { id: 'infra_ctrl_nema', minX: -4.64, maxX: -4.26, minY: 5.48, maxY: 5.86, minZ: -9.68, maxZ: -9.48 },
    // Pump House Entrance Wall Fire-Alarm & NEMA 4X Box
    { id: 'infra_pump_fire', minX: 52.02, maxX: 52.28, minY: 1.14, maxY: 1.38, minZ: 12.42, maxZ: 12.60 },
    { id: 'infra_pump_nema', minX: 53.08, maxX: 53.44, minY: 1.46, maxY: 1.84, minZ: 12.40, maxZ: 12.60 },
    // R12 Pillar 2: Paired 55-Gallon Steel Hydraulic Oil Drums on Yellow Spill Pallets (bullet-only resonant metal sparks!)
    { id: 'oil_drums_pump', minX: 45.15, maxX: 46.55, minY: 0.0, maxY: 1.08, minZ: 7.22, maxZ: 8.08 },
    { id: 'oil_drums_dam', minX: -6.45, maxX: -5.05, minY: 10.0, maxY: 11.08, minZ: -50.86, maxZ: -50.04 },
    // R17/R18 Priority #0: OSHA Justrite Yellow Flammable-Liquid Steel Cabinets (Zone B relocated to visible left bay beside safety shower!)
    { id: 'flam_cab_pump', minX: 34.93, maxX: 35.97, minY: 0.0, maxY: 1.60, minZ: 5.13, maxZ: 5.57 },
    { id: 'flam_cab_tunnel', minX: -5.27, maxX: -4.23, minY: 0.0, maxY: 1.60, minZ: 52.34, maxZ: 52.78 },
  ];
  for (const eb of enclosureHitboxes) {
    collisionWorld.addAABB({
      ...eb,
      tag: 'metal_enclosure',
      surface: 'metal_enclosure',
      blocksMovement: false,
      blocksSight: false,
      blocksBullets: true,
    });
  }

  // R10 Pillar 1: Bullet-only hit volumes for 3 wall/column-mounted industrial CO2 Fire Extinguishers
  // (zero movement/sight collision — shooting ruptures cylinder, vents cold CO2 plume for 3.2s!)
  const co2Hitboxes = [
    { co2Id: 'co2_tunnel', minX: -6.18, maxX: -5.90, minY: 0.80, maxY: 1.56, minZ: 46.70, maxZ: 47.00 },
    { co2Id: 'co2_control', minX: -5.30, maxX: -5.00, minY: 4.82, maxY: 5.58, minZ: -21.58, maxZ: -21.30 },
    { co2Id: 'co2_pump', minX: 46.12, maxX: 46.44, minY: 0.80, maxY: 1.56, minZ: 5.96, maxZ: 6.28 },
  ];
  for (const cb of co2Hitboxes) {
    collisionWorld.addAABB({
      id: `destruct_co2_${cb.co2Id}`,
      minX: cb.minX,
      maxX: cb.maxX,
      minY: cb.minY,
      maxY: cb.maxY,
      minZ: cb.minZ,
      maxZ: cb.maxZ,
      tag: 'co2_extinguisher',
      surface: 'co2_extinguisher',
      blocksMovement: false,
      blocksSight: false,
      blocksBullets: true,
      meta: { destructible: 'co2_extinguisher', co2Id: cb.co2Id },
    });
  }

  // R11 Pillar 1: Bullet-only hit volumes for 3 weatherproof IP66 outdoor box CCTV security cameras
  // (zero movement/sight collision — shooting shatters faceplate glass, drops head limply & drops Control Room SCADA CAM-03!)
  const cctvHitboxes = [
    { cctvId: 'cctv_ctrl', x: -4.18, y: 7.56, z: -9.28 },
    { cctvId: 'cctv_zone_a', x: -37.25, y: 6.56, z: 17.22 },
    { cctvId: 'cctv_dam', x: -23.60, y: 14.32, z: -50.78 },
  ];
  for (const cc of cctvHitboxes) {
    collisionWorld.addAABB({
      id: `destruct_cctv_${cc.cctvId}`,
      minX: cc.x - 0.24,
      maxX: cc.x + 0.24,
      minY: cc.y - 0.20,
      maxY: cc.y + 0.20,
      minZ: cc.z - 0.28,
      maxZ: cc.z + 0.28,
      tag: 'cctv_camera',
      surface: 'cctv_camera',
      blocksMovement: false,
      blocksSight: false,
      blocksBullets: true,
      meta: { destructible: 'cctv_camera', cctvId: cc.cctvId },
    });
  }

  // R13 Pillar 1: Bullet-only hit volumes for 3 outdoor IP66 spun-aluminum PA paging horn loudspeakers
  // (zero movement/sight collision — shooting tilts horn limply downward & attenuates outdoor PA alarm echo!)
  const paHornHitboxes = [
    { paId: 'pa_ctrl', x: -3.25, y: 8.08, z: -9.36 },
    { paId: 'pa_zone_a', x: -35.40, y: 6.85, z: 17.14 },
    { paId: 'pa_dam', x: -24.65, y: 15.15, z: -50.86 },
  ];
  for (const ph of paHornHitboxes) {
    collisionWorld.addAABB({
      id: `destruct_pa_${ph.paId}`,
      minX: ph.x - 0.28,
      maxX: ph.x + 0.28,
      minY: ph.y - 0.24,
      maxY: ph.y + 0.24,
      minZ: ph.z - 0.30,
      maxZ: ph.z + 0.30,
      tag: 'pa_horn',
      surface: 'pa_horn',
      blocksMovement: false,
      blocksSight: false,
      blocksBullets: true,
      meta: { destructible: 'pa_horn', paId: ph.paId },
    });
  }
}

export function isPointInBox(pos, box) {
  return (
    pos.x >= box.minX &&
    pos.x <= box.maxX &&
    pos.y >= box.minY &&
    pos.y <= box.maxY &&
    pos.z >= box.minZ &&
    pos.z <= box.maxZ
  );
}

export function getZoneNameAt(pos, zones) {
  for (let i = 0; i < zones.length; i += 1) {
    const z = zones[i];
    if (pos.x >= z.minX && pos.x <= z.maxX && pos.z >= z.minZ && pos.z <= z.maxZ) {
      return z.name;
    }
  }
  return '山间水电站';
}
