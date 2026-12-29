// Procedural Three.js level builder upgrading greybox blocks into a cohesive rainy-night hydroelectric facility.
// Preserves 100% of levelData collision bounds while applying world-scale PBR textures, wet puddles,
// industrial props, insulators, volumetric lamp cones, rain-rippled spillway water, and canyon mist.

import * as THREE from 'three';
import {
  createWetConcreteTextures,
  enhanceWetFloorShader,
  enhanceWaterlineConcreteShader,
  createConcreteWallTextures,
  createPrecastConcreteBarrierTextures,
  createIndustrialMetalTextures,
  createHazardStripeTexture,
  createWeatheredSafetyStripeTextures,
  createDiamondPlateTextures,
  WET_DIAMOND_PLATE_MATERIAL_SPEC,
  WORKLIGHT_TRIPOD_MATERIAL_SPEC,
  SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC,
  drawIndustrialSignToCanvas,
} from '../render/proceduralTextures.js';
import {
  getLang,
  getLocalizedSignContent,
  getDynamicBreakerSignStyle,
  getDynamicDoorSignStyle,
} from '../i18n/i18n.js';
import {
  createWetWaterSurface,
  createDamWaterfallSheets,
  createLightConeMesh,
  createCanyonMistLayers,
  computeStormLightning,
} from '../render/weatherFx.js';
import {
  createElectricalTower,
  createCatenaryCable,
  createTransformerProp,
  createPumpProp,
  createLowCeilingPipeBundle,
  createTunnelArchitecture,
  createDetailedBreakerCabinet,
  computeSwitchgearNeedleAngle,
  createControlRoomDetails,
  computeMimicBusStatus,
  createHeroOrangeRecorder,
  computeRecorderUmbilicalState,
  createFacilityArchitecturalDetails,
  createStaticBulkheadLuminaires,
  createWestTrestleCatwalkDetails,
  createCanyonMountainRanges,
  createHeroCableCar,
  createIndustrialLightFixture,
  addStreetLampPoleBase,
  addElevatedSignRearHardware,
  COURTYARD_SIGN_REAR_HARDWARE,
  CO2_EXTINGUISHER_PLACEMENTS,
  CO2_VENT_DURATION,
  updateCo2ExtinguisherState,
  createCo2ExtinguisherSystem,
  SAFETY_SHOWER_STATION_PLACEMENT,
  createEmergencySafetyShowerStation,
  CCTV_PAN_AMPLITUDE,
  CCTV_DROOP_PITCH,
  CCTV_HOUSING_MATERIAL_SPEC,
  CCTV_CAMERA_PLACEMENTS,
  computeCctvCameraState,
  getCctvFeedStatus,
  createCctvCameraSystem,
  WEATHER_STATION_PLACEMENTS,
  createWeatherStationSystem,
  OIL_DRUM_STATION_PLACEMENTS,
  createOilDrumPalletStations,
  PA_HORN_DROOP_PITCH,
  PA_HORN_PLACEMENTS,
  computePaHornState,
  computePaAlarmGain,
  createPaHornSystem,
  CABLE_REEL_PLACEMENTS,
  SAFETY_CONE_PLACEMENTS,
  createUtilityMaintenanceProps,
  DAM_GANTRY_CRANE_SPEC,
  createDamGantryCrane,
  SUBSTATION_SECURITY_FENCE_RUNS,
  createSubstationSecurityFence,
  OSHA_CAGED_LADDER_PLACEMENTS,
  createOshaCagedLadders,
  SOS_CALLBOX_PLACEMENTS,
  createEmergencyCallBoxStanchions,
  CONCRETE_WEEP_SCUPPER_PLACEMENTS,
  createConcreteWeepScuppers,
  FLOODLIGHT_MAST_PLACEMENTS,
  createDamFloodlightMasts,
  FLAMMABLE_CABINET_PLACEMENTS,
  createFlammableSafetyCabinets,
  SUBSTATION_TRENCH_RUNS,
  createSubstationCableTrenches,
  SPILLWAY_HPU_SPEC,
  createSpillwayHpuUnit,
  SUBSTATION_BUSBAR_PORTAL_SPEC,
  createSubstationBusbarPortal,
  SPILL_KIT_DRUM_SPEC,
  createSpillKitSalvageDrum,
  WALL_CABLE_TRAY_RUNS,
  createWallCableTrays,
  STOPLOG_BEAM_STACK_SPEC,
  createDamStoplogStack,
  FIRST_AID_CABINET_SPECS,
  createWallFirstAidCabinets,
  LOTO_STATION_SPECS,
  createWallLotoStations,
  SPILLWAY_PIER_ARMOR_SPEC,
  createSpillwayPierArmor,
  DIELECTRIC_MAT_SPECS,
  HV_RESCUE_HOOK_SPECS,
  createElectricalSafetyGear,
  NEMA_RELAY_CABINET_SPEC,
  CURB_CATCH_BASIN_SPECS,
  createSubstationRelayAndDrainage,
  PUMP_MONORAIL_HOIST_SPEC,
  SUMP_MANWAY_HATCH_SPEC,
  createPumpBayHoistAndManway,
  ALARM_PRINTER_SPEC,
  createControlRoomAlarmPrinter,
  SF6_CIRCUIT_BREAKER_SPEC,
  createSubstationSf6Breaker,
  DAM_FLOOD_SIREN_MAST_SPEC,
  TUNNEL_BLAST_VENT_SPECS,
  createDamSirenAndTunnelVents,
  PLAZA_SECURITY_GATE_SPEC,
  PLAZA_WHEEL_STOP_SPECS,
  createPlazaSecurityBarrierAndStops,
  CTRL_TASK_LAMP_SPEC,
  CTRL_MULTIMETER_SPEC,
  CTRL_ACOUSTIC_PANEL_SPECS,
  createControlRoomVintageWorkspace,
  YARD_HYDRANT_MATERIAL_SPEC,
  YARD_HYDRANT_SPECS,
  createYardFireHydrants,
  FIRE_HOSE_CABINET_SPECS,
  createFireHoseReelCabinets,
  SPILLWAY_RADAR_BOOM_SPEC,
  createSpillwayRadarAndStillingWell,
  SUBSTATION_CT_CVT_SPEC,
  createSubstationInstrumentTransformer,
  CTRL_KEY_TIMECLOCK_SPECS,
  STAIR_FOLDED_LADDER_SPEC,
  createControlRoomShiftGearAndLadder,
  PUMP_DUPLEX_STRAINER_SPEC,
  createPumpDuplexStrainer,
  CABLECAR_BOARDING_SAFETY_SPEC,
  TUNNEL_CHAINAGE_PLAQUE_SPEC,
  createCableCarDispatchAndTunnelPlaque,
  CTRL_GRID_SCOREBOARD_SPEC,
  createControlGridScoreboard,
  DAM_SURVEY_BENCHMARK_SPEC,
  DAM_SAFETY_CHAIN_SPEC,
  createDamBenchmarkAndSafetyChain,
  TRANSFORMER_DELUGE_RING_SPEC,
  createTransformerDelugeRing,
  PUMP_AIR_RECEIVER_SPEC,
  createPumpAirReceiverStation,
  CTRL_ALARM_BELL_SPEC,
  CTRL_WASTEBASKET_SPEC,
  createControlBellAndWastebasket,
  DAM_DAVIT_CRANE_SPEC,
  createDamDavitCrane,
  DAM_WINDSOCK_MAST_SPEC,
  createDamWindsockMast,
  createTunnelJointAndPullBox,
  HOT_STICK_RACK_SPEC,
  createSubstationHotStickRack,
  PUMP_TRIPOD_WORKLIGHT_SPEC,
  createPumpTripodWorklight,
  CTRL_CORNERSTONE_PLAQUE_SPEC,
  createControlCornerstonePlaque,
  PUMP_OILY_WASTE_CAN_SPEC,
  createPumpOilyWasteCan,
  SUBSTATION_GROUND_PIT_SPEC,
  createSubstationGroundPit,
  CTRL_DISPATCH_PHONE_SPEC,
  CTRL_SHIFT_LOGBOOK_SPEC,
  createControlPhoneAndLogbook,
  CTRL_FDC_SIAMESE_SPEC,
  createControlFdcSiamese,
  PLAZA_AFRAME_SIGN_SPEC,
  COURTYARD_AFRAME_SIGN_SPEC,
  createPlazaAframeSign,
  WEST_STAIR_EGRESS_SPEC,
  createWestStairEgressPlaques,
  ZONE_A_OIL_WEIR_SPEC,
  createZoneAOilWeirValveBox,
  CTRL_KNOX_BOX_SPEC,
  createControlKnoxBox,
  DAM_SPILLWAY_RAIL_TAG_SPEC,
  createDamSpillwayRailAndBayTag,
  SUBSTATION_LIGHTNING_FINIAL_SPEC,
  createSubstationLightningFinials,
  CTRL_PANALARM_POD_SPEC,
  createControlPanalarmPod,
  ZONE_B_PUMP_SAMPLER_STENCIL_SPEC,
  createZoneBPumpSamplerAndStencil,
  CTRL_BLUEPRINT_ROSTER_SPEC,
  createControlBlueprintRackAndRoster,
  PLAZA_SECTOR_BOLLARD_SPEC,
  PLAZA_STORM_MANHOLE_SPEC,
  createPlazaSectorMarkerAndManhole,
  CABLE_CAR_INTERIOR_SAFETY_SPEC,
  createCableCarInteriorSafetyKit,
  TUNNEL_BULKHEAD_SEEPAGE_SPEC,
  createTunnelBulkheadAndSeepage,
  ZONE_A_CABLE_MARKER_SPEC,
  createZoneACableMarkerPost,
  CTRL_DIELECTRIC_RUNNER_SPEC,
  createControlDielectricRunnerMats,
  ZONE_A_HV_RESCUE_STATION_SPEC,
  createZoneAHvRescueStation,
  CATWALK_LOAD_SIGN_CRADLE_SPEC,
  createCatwalkLoadSignAndCradles,
  PUMP_CRANE_FESTOON_PENDANT_SPEC,
  createPumpCraneFestoonAndPendant,
  COURTYARD_FLOOD_BENCHMARK_SPEC,
  createCourtyardFloodBenchmark,
  CTRL_MEGGER_TESTER_SPEC,
  createControlMeggerTester,
  CTRL_EMERGENCY_EXIT_COMBO_SPEC,
  createControlEmergencyExitCombo,
  DAM_CREST_CLEAT_JBOX_SPEC,
  createDamCrestCleatAndJBox,
  ZONE_A_SF6_MANIFOLD_SPEC,
  createZoneASf6ManifoldAndNameplate,
  TUNNEL_INTERCOM_TRAPEZE_SPEC,
  createTunnelIntercomAndTrapeze,
  CTRL_SPRINKLER_RISER_SPEC,
  createControlSprinklerRiserTree,
  ZONE_B_SUMP_FLOW_VALVE_SPEC,
  createZoneBSumpFlowAndCheckValve,
  CTRL_TURBINE_SCHEMATIC_SPEC,
  createControlTurbineSchematicPlaque,
  DAM_CREST_COMMISSIONING_PLAQUE_SPEC,
  createDamCrestCommissioningPlaque,
} from './levelProps.js';
import {
  batchStaticLevelMeshes,
  createContactShadowTexture,
  createRoundContactShadowTexture,
  createContactShadowMesh,
} from './staticBatcher.js';
import { createBeveledBoxGeometry } from './bevelGeo.js';
import {
  createLivingWorldSystems,
  getWindGust,
  computeAnemometerPose,
  isPositionInControlRoom,
  computeTrofferBallastState,
  computeFloodSirenBeaconIntensity,
  WARNING_TAPE_PLACEMENTS,
} from './livingWorld.js';
import {
  createEnvironmentalStoryProps,
  createControlRoomFacpPanel,
  CONTROL_ROOM_FACP_SPEC,
  CONTROL_ROOM_DESK_PROPS,
  CONTROL_ROOM_EXIT_SIGN_SPEC,
  createControlRoomExitSign,
  CONTROL_ROOM_STRIP_CHART_SPECS,
  createControlRoomStripChartRecorders,
  CONTROL_ROOM_PPE_RACK_SPEC,
  createControlRoomPpeRack,
} from './storyProps.js';
import { TRAMWAY_UPPER_TERMINAL_ANCHOR, ALPINE_SHRUB_GROUNDING_SPEC, ALPINE_PENSTOCK_SURGE_SPEC, ALPINE_RIDGE_RIM_SPEC, sampleAlpineTerrainHeight } from './mountainTerrain.js';

const _m = (g, mt) => new THREE.Mesh(g, mt);
const _g = () => new THREE.Group();
const _bx = (...a) => new THREE.BoxGeometry(...a);
const _cy = (...a) => new THREE.CylinderGeometry(...a);
const _sm = (o) => new THREE.MeshStandardMaterial(o);
const _v3 = (...a) => new THREE.Vector3(...a);

export {
  TRAMWAY_UPPER_TERMINAL_ANCHOR,
  ALPINE_SHRUB_GROUNDING_SPEC,
  ALPINE_PENSTOCK_SURGE_SPEC,
  ALPINE_RIDGE_RIM_SPEC,
  sampleAlpineTerrainHeight,
  YARD_HYDRANT_MATERIAL_SPEC,
  YARD_HYDRANT_SPECS,
  createYardFireHydrants,
  FIRE_HOSE_CABINET_SPECS,
  createFireHoseReelCabinets,
  SPILLWAY_RADAR_BOOM_SPEC,
  createSpillwayRadarAndStillingWell,
  SUBSTATION_CT_CVT_SPEC,
  createSubstationInstrumentTransformer,
  CTRL_KEY_TIMECLOCK_SPECS,
  STAIR_FOLDED_LADDER_SPEC,
  createControlRoomShiftGearAndLadder,
  PUMP_DUPLEX_STRAINER_SPEC,
  createPumpDuplexStrainer,
  CABLECAR_BOARDING_SAFETY_SPEC,
  TUNNEL_CHAINAGE_PLAQUE_SPEC,
  createCableCarDispatchAndTunnelPlaque,
  CTRL_GRID_SCOREBOARD_SPEC,
  createControlGridScoreboard,
  DAM_SURVEY_BENCHMARK_SPEC,
  DAM_SAFETY_CHAIN_SPEC,
  createDamBenchmarkAndSafetyChain,
  TRANSFORMER_DELUGE_RING_SPEC,
  createTransformerDelugeRing,
  PUMP_AIR_RECEIVER_SPEC,
  createPumpAirReceiverStation,
  CTRL_ALARM_BELL_SPEC,
  CTRL_WASTEBASKET_SPEC,
  createControlBellAndWastebasket,
  DAM_DAVIT_CRANE_SPEC,
  createDamDavitCrane,
  HOT_STICK_RACK_SPEC,
  createSubstationHotStickRack,
  PUMP_TRIPOD_WORKLIGHT_SPEC,
  createPumpTripodWorklight,
  CTRL_CORNERSTONE_PLAQUE_SPEC,
  createControlCornerstonePlaque,
  PUMP_OILY_WASTE_CAN_SPEC,
  createPumpOilyWasteCan,
  SUBSTATION_GROUND_PIT_SPEC,
  createSubstationGroundPit,
  CTRL_DISPATCH_PHONE_SPEC,
  CTRL_SHIFT_LOGBOOK_SPEC,
  createControlPhoneAndLogbook,
  CTRL_FDC_SIAMESE_SPEC,
  createControlFdcSiamese,
  PLAZA_AFRAME_SIGN_SPEC,
  COURTYARD_AFRAME_SIGN_SPEC,
  createPlazaAframeSign,
  WEST_STAIR_EGRESS_SPEC,
  createWestStairEgressPlaques,
  ZONE_A_OIL_WEIR_SPEC,
  createZoneAOilWeirValveBox,
  CTRL_KNOX_BOX_SPEC,
  createControlKnoxBox,
  DAM_SPILLWAY_RAIL_TAG_SPEC,
  createDamSpillwayRailAndBayTag,
  SUBSTATION_LIGHTNING_FINIAL_SPEC,
  createSubstationLightningFinials,
  CTRL_PANALARM_POD_SPEC,
  createControlPanalarmPod,
  PLAZA_SECTOR_BOLLARD_SPEC,
  PLAZA_STORM_MANHOLE_SPEC,
  createPlazaSectorMarkerAndManhole,
  CABLE_CAR_INTERIOR_SAFETY_SPEC,
  createCableCarInteriorSafetyKit,
  TUNNEL_BULKHEAD_SEEPAGE_SPEC,
  createTunnelBulkheadAndSeepage,
  ZONE_A_CABLE_MARKER_SPEC,
  createZoneACableMarkerPost,
  CTRL_DIELECTRIC_RUNNER_SPEC,
  createControlDielectricRunnerMats,
  ZONE_A_HV_RESCUE_STATION_SPEC,
  createZoneAHvRescueStation,
  CATWALK_LOAD_SIGN_CRADLE_SPEC,
  createCatwalkLoadSignAndCradles,
  PUMP_CRANE_FESTOON_PENDANT_SPEC,
  createPumpCraneFestoonAndPendant,
  COURTYARD_FLOOD_BENCHMARK_SPEC,
  createCourtyardFloodBenchmark,
  CTRL_MEGGER_TESTER_SPEC,
  createControlMeggerTester,
  CTRL_EMERGENCY_EXIT_COMBO_SPEC,
  createControlEmergencyExitCombo,
  DAM_CREST_CLEAT_JBOX_SPEC,
  createDamCrestCleatAndJBox,
  CTRL_SPRINKLER_RISER_SPEC,
  createControlSprinklerRiserTree,
  ZONE_B_SUMP_FLOW_VALVE_SPEC,
  createZoneBSumpFlowAndCheckValve,
  CTRL_TURBINE_SCHEMATIC_SPEC,
  createControlTurbineSchematicPlaque,
  DAM_CREST_COMMISSIONING_PLAQUE_SPEC,
  createDamCrestCommissioningPlaque,
  CONCRETE_WEEP_SCUPPER_PLACEMENTS,
  createConcreteWeepScuppers,
  FLOODLIGHT_MAST_PLACEMENTS,
  createDamFloodlightMasts,
  FLAMMABLE_CABINET_PLACEMENTS,
  createFlammableSafetyCabinets,
  SUBSTATION_TRENCH_RUNS,
  createSubstationCableTrenches,
  SPILLWAY_HPU_SPEC,
  createSpillwayHpuUnit,
  SUBSTATION_BUSBAR_PORTAL_SPEC,
  createSubstationBusbarPortal,
  SPILL_KIT_DRUM_SPEC,
  createSpillKitSalvageDrum,
  WALL_CABLE_TRAY_RUNS,
  createWallCableTrays,
  STOPLOG_BEAM_STACK_SPEC,
  createDamStoplogStack,
  FIRST_AID_CABINET_SPECS,
  createWallFirstAidCabinets,
  LOTO_STATION_SPECS,
  createWallLotoStations,
  SPILLWAY_PIER_ARMOR_SPEC,
  createSpillwayPierArmor,
  DIELECTRIC_MAT_SPECS,
  HV_RESCUE_HOOK_SPECS,
  createElectricalSafetyGear,
  NEMA_RELAY_CABINET_SPEC,
  CURB_CATCH_BASIN_SPECS,
  createSubstationRelayAndDrainage,
  PUMP_MONORAIL_HOIST_SPEC,
  SUMP_MANWAY_HATCH_SPEC,
  createPumpBayHoistAndManway,
  ALARM_PRINTER_SPEC,
  createControlRoomAlarmPrinter,
  SF6_CIRCUIT_BREAKER_SPEC,
  createSubstationSf6Breaker,
  DAM_FLOOD_SIREN_MAST_SPEC,
  TUNNEL_BLAST_VENT_SPECS,
  createDamSirenAndTunnelVents,
  PLAZA_SECURITY_GATE_SPEC,
  PLAZA_WHEEL_STOP_SPECS,
  createPlazaSecurityBarrierAndStops,
  CTRL_TASK_LAMP_SPEC,
  CTRL_MULTIMETER_SPEC,
  CTRL_ACOUSTIC_PANEL_SPECS,
  createControlRoomVintageWorkspace,
  computeFloodSirenBeaconIntensity,
  CONTROL_ROOM_STRIP_CHART_SPECS,
  createControlRoomStripChartRecorders,
  CONTROL_ROOM_PPE_RACK_SPEC,
  createControlRoomPpeRack,
  WET_DIAMOND_PLATE_MATERIAL_SPEC,
  COURTYARD_SIGN_REAR_HARDWARE,
  CO2_EXTINGUISHER_PLACEMENTS,
  CO2_VENT_DURATION,
  updateCo2ExtinguisherState,
  SAFETY_SHOWER_STATION_PLACEMENT,
  CCTV_PAN_AMPLITUDE,
  CCTV_DROOP_PITCH,
  CCTV_HOUSING_MATERIAL_SPEC,
  CCTV_CAMERA_PLACEMENTS,
  computeCctvCameraState,
  getCctvFeedStatus,
  WEATHER_STATION_PLACEMENTS,
  OIL_DRUM_STATION_PLACEMENTS,
  PA_HORN_DROOP_PITCH,
  PA_HORN_PLACEMENTS,
  computePaHornState,
  computePaAlarmGain,
  CABLE_REEL_PLACEMENTS,
  SAFETY_CONE_PLACEMENTS,
  DAM_GANTRY_CRANE_SPEC,
  SUBSTATION_SECURITY_FENCE_RUNS,
  OSHA_CAGED_LADDER_PLACEMENTS,
  createOshaCagedLadders,
  SOS_CALLBOX_PLACEMENTS,
  createEmergencyCallBoxStanchions,
  CONTROL_ROOM_FACP_SPEC,
  CONTROL_ROOM_DESK_PROPS,
  createControlRoomFacpPanel,
  CONTROL_ROOM_EXIT_SIGN_SPEC,
  createControlRoomExitSign,
  WARNING_TAPE_PLACEMENTS,
  computeAnemometerPose,
};

// Scales BoxGeometry UVs into consistent world-space meters so concrete slabs & puddles never stretch!
function scaleBoxUVs(geometry, sx, sy, sz, tileMeters = 4.5) {
  const uv = geometry.attributes.uv;
  // Standard BoxGeometry face order: +X, -X, +Y, -Y, +Z, -Z (4 vertices per face)
  const faceDims = [
    [sz, sy],
    [sz, sy],
    [sx, sz],
    [sx, sz],
    [sx, sy],
    [sx, sy],
  ];
  for (let face = 0; face < 6; face += 1) {
    const [fw, fh] = faceDims[face];
    const su = Math.max(0.25, fw / tileMeters);
    const sv = Math.max(0.25, fh / tileMeters);
    for (let v = 0; v < 4; v += 1) {
      const idx = face * 4 + v;
      uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
    }
  }
  uv.needsUpdate = true;
}

// Maps vertical UV (v: 0=bottom -> 1=top) cleanly onto precast concrete barrier sides so top efflorescence
// drips down from the coping rim and bottom moss/water-wicking hugs the wet concrete ground!
function mapPrecastBarrierUVs(geometry, sy) {
  const pos = geometry.attributes.position;
  const nrm = geometry.attributes.normal;
  const uv = geometry.attributes.uv;
  const hy = sy * 0.5;
  const invH = 1 / Math.max(0.25, sy);
  for (let i = 0; i < pos.count; i += 1) {
    const ay = Math.abs(nrm.getY(i));
    if (ay < 0.72) {
      const py = pos.getY(i);
      const vNorm = Math.max(0.0, Math.min(1.0, (py + hy) * invH));
      uv.setY(i, vNorm);
    }
  }
  uv.needsUpdate = true;
}

// R06 Fix: Reduce emissive intensity on directional overhead signs by ~28% (0.88 -> 0.62) so white Chinese text
// stays crisp & legible in the dark storm without triggering bright white bloom halos!
const DIRECTIONAL_OVERHEAD_SIGN_IDS = new Set([
  'sign_west_stairs',
  'sign_east_ramp',
  'sign_dir_west',
  'sign_dir_east',
  'sign_corridor_a',
  'sign_corridor_b',
  'sign_low_pipe',
  'sign_cable_station',
  'sign_ctrl_roof',
]);

function getSignEmissiveIntensity(signDef) {
  if (!signDef.emissive) return 0.18;
  if (
    DIRECTIONAL_OVERHEAD_SIGN_IDS.has(signDef.id) ||
    typeof signDef.gantrySpan === 'number' ||
    typeof signDef.hangToY === 'number'
  ) {
    return 0.62;
  }
  return 0.84;
}

function createSignMesh(signDef, sharedBackingMat, sharedMountMat, signTextureCache) {
  const emissiveIntensity = getSignEmissiveIntensity(signDef);
  const cacheKey = signDef.dynamic
    ? null
    : `${signDef.text}_${signDef.subtext}_${signDef.bg}_${signDef.fg}_${signDef.border}_${signDef.width}_${signDef.height}_${signDef.zone || ''}_${emissiveIntensity}`;

  let canvas = null;
  let tex = null;
  let mat = null;

  if (cacheKey && signTextureCache.has(cacheKey)) {
    const cached = signTextureCache.get(cacheKey);
    canvas = cached.canvas;
    tex = cached.tex;
    mat = cached.mat;
  } else {
    canvas = document.createElement('canvas');
    const aspect = signDef.width / signDef.height;
    const baseRes = signDef.width >= 5.0 ? 896 : 512;
    canvas.width = aspect >= 1 ? baseRes : Math.round(baseRes * aspect);
    canvas.height = aspect >= 1 ? Math.round(baseRes / aspect) : baseRes;
    canvas.width = Math.max(256, canvas.width);
    canvas.height = Math.max(192, canvas.height);

    drawIndustrialSignToCanvas(canvas, getLocalizedSignContent(signDef));

    tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    mat = _sm({
      map: tex,
      emissive: new THREE.Color(0xffffff),
      emissiveMap: tex,
      emissiveIntensity,
      roughness: 0.36,
      metalness: 0.20,
      side: THREE.DoubleSide,
    });
    if (signDef.dynamic || signDef.zone === 'zoneA' || signDef.zone === 'zoneB') {
      mat.userData.dynamicMat = true;
    }
    if (cacheKey) {
      signTextureCache.set(cacheKey, { canvas, tex, mat });
    }
  }

  // Mount sign inside a dark-anodized recessed steel perimeter frame with corner hex bolts
  const group = _g();
  group.position.set(signDef.x, signDef.y, signDef.z);
  group.rotation.y = signDef.rotY || 0;

  const backing = _m(
    _bx(signDef.width + 0.14, signDef.height + 0.14, 0.10),
    sharedBackingMat
  );
  backing.position.z = -0.06;

  const face = _m(new THREE.PlaneGeometry(signDef.width, signDef.height), mat);
  face.position.z = 0.008;
  group.add(backing, face);

  // R06: Recessed dark-anodized perimeter channel frame & weathered corner hex bolts (batches into 0 extra DCs!)
  const rimT = Math.max(0.055, Math.min(0.085, signDef.height * 0.05));
  const rimD = 0.068;
  const topRim = _m(_bx(signDef.width + rimT * 2, rimT, rimD), sharedBackingMat);
  topRim.position.set(0, signDef.height * 0.5 + rimT * 0.45, 0.004);
  const botRim = topRim.clone();
  botRim.position.y = -(signDef.height * 0.5 + rimT * 0.45);
  const leftRim = _m(_bx(rimT, signDef.height + rimT * 0.1, rimD), sharedBackingMat);
  leftRim.position.set(-(signDef.width * 0.5 + rimT * 0.45), 0, 0.004);
  const rightRim = leftRim.clone();
  rightRim.position.x = signDef.width * 0.5 + rimT * 0.45;
  group.add(topRim, botRim, leftRim, rightRim);

  const hexBoltGeo = _cy(rimT * 0.34, rimT * 0.34, 0.026, 6);
  hexBoltGeo.rotateX(Math.PI / 2);
  const bxOff = signDef.width * 0.5 + rimT * 0.42;
  const byOff = signDef.height * 0.5 + rimT * 0.42;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const bolt = _m(hexBoltGeo, sharedMountMat);
      bolt.position.set(sx * bxOff, sy * byOff, 0.040);
      group.add(bolt);
    }
  }

  // Structural support legs / gantry truss / hanger rods so NO freestanding sign floats!
  const mountSteel = sharedMountMat;
  if (typeof signDef.postBaseY === 'number') {
    const signBottom = signDef.y - signDef.height * 0.5;
    const legH = Math.max(0.25, signBottom - signDef.postBaseY);
    const halfSpan = signDef.width * 0.34;
    for (const lx of [-halfSpan, halfSpan]) {
      const leg = _m(_bx(0.16, legH, 0.16), mountSteel);
      leg.position.set(lx, -signDef.height * 0.5 - legH * 0.5 + 0.04, -0.06);
      group.add(leg);
    }
  }
  if (typeof signDef.gantrySpan === 'number') {
    const beam = _m(_bx(signDef.gantrySpan, 0.24, 0.24), mountSteel);
    beam.position.set(0, 0, -0.14);
    group.add(beam);
  }
  if (typeof signDef.hangToY === 'number') {
    const signTop = signDef.y + signDef.height * 0.5;
    const rodH = Math.max(0.2, signDef.hangToY - signTop);
    for (const lx of [-signDef.width * 0.36, signDef.width * 0.36]) {
      const rod = _m(_cy(0.06, 0.06, rodH, 6, 1, true), mountSteel);
      rod.position.set(lx, signDef.height * 0.5 + rodH * 0.5, -0.04);
      group.add(rod);
    }
  }

  // R09 Fix: Galvanized Z-channel bracing, U-bolts, NEMA 3R disconnect box & conduit tail on elevated sign backs!
  addElevatedSignRearHardware(group, signDef);

  return {
    mesh: group,
    faceMesh: face,
    signDef,
    canvas,
    texture: tex,
    material: mat,
    updateText(newStyle) {
      drawIndustrialSignToCanvas(canvas, { id: signDef.id, ...newStyle });
      tex.needsUpdate = true;
    },
  };
}

function createRampMesh(ramp, material) {
  const { minX, maxX, minZ, maxZ, yStart, yEnd, axis, dir } = ramp;
  const yBot = Math.min(yStart, yEnd) - (ramp.thickness ?? 0.8);

  let y00, y10, y11, y01;
  if (axis === 'z') {
    const yMinZ = dir >= 0 ? yStart : yEnd;
    const yMaxZ = dir >= 0 ? yEnd : yStart;
    y00 = yMinZ;
    y10 = yMinZ;
    y11 = yMaxZ;
    y01 = yMaxZ;
  } else {
    const yMinX = dir >= 0 ? yStart : yEnd;
    const yMaxX = dir >= 0 ? yEnd : yStart;
    y00 = yMinX;
    y01 = yMinX;
    y10 = yMaxX;
    y11 = yMaxX;
  }

  const v = [
    [minX, yBot, minZ],
    [maxX, yBot, minZ],
    [maxX, yBot, maxZ],
    [minX, yBot, maxZ],
    [minX, y00, minZ],
    [maxX, y10, minZ],
    [maxX, y11, maxZ],
    [minX, y01, maxZ],
  ];

  const quads = [
    [4, 7, 6, 5],
    [0, 1, 2, 3],
    [0, 4, 5, 1],
    [2, 6, 7, 3],
    [0, 3, 7, 4],
    [1, 5, 6, 2],
  ];

  const positions = [];
  const uvs = [];
  const tile = 4.5;
  for (let q = 0; q < quads.length; q += 1) {
    const [a, b, c, d] = quads[q];
    const verts = [v[a], v[b], v[c], v[a], v[c], v[d]];
    for (const p of verts) {
      positions.push(p[0], p[1], p[2]);
      if (q <= 1) {
        uvs.push(p[0] / tile, p[2] / tile);
      } else if (q <= 3) {
        uvs.push(p[0] / tile, p[1] / tile);
      } else {
        uvs.push(p[2] / tile, p[1] / tile);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return _m(geo, material);
}

// Pure deterministic R05 blast-door unlock mechanical phase curve:
//   Phase 1: 'wheelSpin'     (0.00s .. 0.65s) — central spoked handwheel rotates 270 deg
//   Phase 2: 'doggingRetract'(0.65s .. 1.15s) — wheel completes final 90 deg & 4 perimeter cam-dogging rods retract clear of jambs
//   Phase 3: 'doorOpen'      (1.15s .. 2.35s) — heavy watertight bulkhead door lifts smoothly on overhead hydraulic cylinder
export function computeBlastDoorUnlockSequence(unlockElapsedSeconds = 0) {
  const t = Math.max(0, Number(unlockElapsedSeconds) || 0);
  const smooth = (x) => {
    const c = Math.max(0, Math.min(1, x));
    return c * c * (3 - 2 * c);
  };
  if (t < 0.65) {
    const p = smooth(t / 0.65);
    return {
      phase: 'wheelSpin',
      wheelAngleRad: p * Math.PI * 1.5,
      doggingRetract: 0.0,
      doorLiftProgress: 0.0,
    };
  }
  if (t < 1.15) {
    const p = smooth((t - 0.65) / 0.50);
    return {
      phase: 'doggingRetract',
      wheelAngleRad: Math.PI * 1.5 + p * Math.PI * 0.5,
      doggingRetract: p,
      doorLiftProgress: 0.0,
    };
  }
  const p = smooth((t - 1.15) / 1.20);
  return {
    phase: 'doorOpen',
    wheelAngleRad: Math.PI * 2.0,
    doggingRetract: 1.0,
    doorLiftProgress: p,
  };
}

// Pure deterministic anti-Z-fighting visual bounds solver for structural boxes:
// Eliminates every coplanar overlapping face between adjacent floor slabs, walls & roofs while
// keeping physics/collision AABBs in levelData.boxes 100% untouched!
export function computeAntiZFightBoxBounds(boxes, customPropIds = CUSTOM_PROP_IDS) {
  const result = new Map();
  const placed = [];
  const EPS_COPLANAR = 0.004;
  const INSET = 0.004;

  for (const box of boxes) {
    if (box.zone === 'cableCar' || customPropIds.has(box.id)) continue;
    const vb = {
      id: box.id,
      tag: box.tag,
      minX: box.minX,
      maxX: box.maxX,
      minY: box.minY,
      maxY: box.maxY,
      minZ: box.minZ,
      maxZ: box.maxZ,
    };

    // Trim narrow overlapping floor seams flush edge-to-edge when two floors share exact top elevation
    if (vb.tag === 'floor') {
      for (const prev of placed) {
        if (prev.tag !== 'floor') continue;
        if (Math.abs(prev.maxY - vb.maxY) >= EPS_COPLANAR) continue;
        const ox = Math.min(prev.maxX, vb.maxX) - Math.max(prev.minX, vb.minX);
        const oz = Math.min(prev.maxZ, vb.maxZ) - Math.max(prev.minZ, vb.minZ);
        if (ox <= 0.01 || oz <= 0.01) continue;
        const spansSameX = prev.minX <= vb.minX + 0.05 && prev.maxX >= vb.maxX - 0.05;
        const spansSameZ = prev.minZ <= vb.minZ + 0.05 && prev.maxZ >= vb.maxZ - 0.05;
        if (ox <= 0.6 && ox < oz && !spansSameX) {
          if (vb.minX < prev.maxX && vb.maxX > prev.maxX) vb.minX = prev.maxX;
          else if (vb.maxX > prev.minX && vb.minX < prev.minX) vb.maxX = prev.minX;
        } else if (oz <= 0.6 && oz < ox && !spansSameZ) {
          if (vb.minZ < prev.maxZ && vb.maxZ > prev.maxZ) vb.minZ = prev.maxZ;
          else if (vb.maxZ > prev.minZ && vb.minZ < prev.minZ) vb.maxZ = prev.minZ;
        } else {
          // Full-width overlap (e.g. tunnel_floor Z=45..54 vs south_plaza Z=34..46):
          // step secondary floor slab down by 4mm so both keep crisp dry/wet surface transition with zero Z-fighting!
          vb.maxY -= INSET;
          vb.minY += INSET;
        }
      }
    }

    // Resolve any remaining coplanar overlapping face against previously placed structural boxes
    // (multi-pass so cascading 3-box junctions never land on the same shifted plane!)
    for (let pass = 0; pass < 6; pass += 1) {
      let changed = false;
      for (const prev of placed) {
        const ox = Math.min(prev.maxX, vb.maxX) - Math.max(prev.minX, vb.minX);
        const oy = Math.min(prev.maxY, vb.maxY) - Math.max(prev.minY, vb.minY);
        const oz = Math.min(prev.maxZ, vb.maxZ) - Math.max(prev.minZ, vb.minZ);
        if (ox <= 0.008 || oy <= 0.008 || oz <= 0.008) continue;

        if (Math.abs(prev.minX - vb.minX) < EPS_COPLANAR && vb.maxX - vb.minX > 0.08) { vb.minX += INSET; changed = true; }
        if (Math.abs(prev.maxX - vb.maxX) < EPS_COPLANAR && vb.maxX - vb.minX > 0.08) { vb.maxX -= INSET; changed = true; }
        if (Math.abs(prev.minY - vb.minY) < EPS_COPLANAR && vb.maxY - vb.minY > 0.08) { vb.minY += INSET; changed = true; }
        if (Math.abs(prev.maxY - vb.maxY) < EPS_COPLANAR && vb.maxY - vb.minY > 0.08 && vb.tag !== 'floor') {
          vb.maxY -= INSET;
          changed = true;
        }
        if (Math.abs(prev.minZ - vb.minZ) < EPS_COPLANAR && vb.maxZ - vb.minZ > 0.08) { vb.minZ += INSET; changed = true; }
        if (Math.abs(prev.maxZ - vb.maxZ) < EPS_COPLANAR && vb.maxZ - vb.minZ > 0.08) { vb.maxZ -= INSET; changed = true; }
      }
      if (!changed) break;
    }

    placed.push(vb);
    result.set(box.id, vb);
  }
  return result;
}

// Pure deterministic ascending alpine cable-car track rope curve from Dam Gantry (z=-47.2, y=16.46)
// straight into the northern mountain ridge Upper Tramway Support Tower sheave saddle (z=-237.2, y=58.0)!
export function getCableCarTrackY(z) {
  const { zStart, zEnd, startY, saddleY, sag } = TRAMWAY_UPPER_TERMINAL_ANCHOR;
  const span = zStart - zEnd;
  const t = Math.max(0, Math.min(1, (zStart - z) / span));
  return startY + t * (saddleY - startY) - Math.sin(t * Math.PI) * sag;
}

// IDs replaced visually by high-detail composed props (their physics colliders stay 100% active!)
const CUSTOM_PROP_IDS = new Set([
  'tower_a_base',
  'tower_b_base',
  'transformer_a1',
  'transformer_a2',
  'transformer_a3',
  'pump_b1',
  'pump_b2',
  'low_ceiling_pipe_duct',
  'breaker_cabinet_A',
  'breaker_cabinet_B',
]);

export function buildLevelScene(scene, levelData, reflectionUniforms = null) {
  const root = _g();
  root.name = 'level_root';
  scene.add(root);

  // Deterministic procedural PBR multi-channel texture sets
  const wetFloorTex = createWetConcreteTextures(101);
  const wallTex = createConcreteWallTextures(211);
  const precastCoverTex = createPrecastConcreteBarrierTextures(523);
  const metalTex = createIndustrialMetalTextures(317);
  const hazardTex = createHazardStripeTexture();

  // Shared grounded Contact Shadow AO materials (batched into 2 total draw calls!)
  const rectShadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.76,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  rectShadowMat.userData.skipReflection = true;
  const roundShadowMat = new THREE.MeshBasicMaterial({
    map: createRoundContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.68,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  roundShadowMat.userData.skipReflection = true;
  const sharedSignBackingMat = _sm({ color: 0x1e2936, roughness: 0.52, metalness: 0.70 });
  const sharedSignMountMat = _sm({ color: 0x2e3c4c, roughness: 0.52, metalness: 0.70 });
  // Weathered dark-grey beveled precast concrete coping cap (shares precastCoverTex & PBR params so it batches with barrier bodies!)
  const sharedCoverCapMat = _sm({
    color: 0x4b5662,
    map: precastCoverTex.map,
    roughnessMap: precastCoverTex.roughnessMap,
    bumpMap: precastCoverTex.bumpMap,
    bumpScale: 0.048,
    roughness: 0.90,
    metalness: 0.04,
    emissive: new THREE.Color(0x05090e),
    emissiveIntensity: 0.10,
  });
  // Dark recessed DEHA precast lifting pocket cavity material
  const sharedDehaPocketMat = _sm({ color: 0x0b0f14, roughness: 0.90, metalness: 0.08 });
  const sharedDeskTopMat = _sm({ color: 0x2a333f, roughness: 0.56, metalness: 0.22 });
  const sharedSkirtWallMat = _sm({
    color: 0x364454,
    map: wallTex.map,
    roughnessMap: wallTex.roughnessMap,
    bumpMap: wallTex.bumpMap,
    bumpScale: 0.055,
    roughness: 0.86,
    metalness: 0.08,
    emissive: new THREE.Color(0x07101b),
    emissiveIntensity: 0.16,
  });

  const wetFloorUniforms = {
    uRainTime: { value: 0 },
    uAlarmLevel: { value: 0 },
    uLightning: { value: 0 },
  };

  const materialCache = new Map();
  function getMat(color, tag) {
    const key = `${color}_${tag}`;
    if (materialCache.has(key)) return materialCache.get(key);
    const isFloor = tag === 'floor' || tag === 'ramp' || tag === 'stairs_ramp';
    const isPrecastCover = tag === 'precast_cover';
    const isCover = tag === 'cover';
    const isRailing = tag === 'railing';
    const isLandmark = tag === 'landmark';

    const texSet = isFloor
      ? wetFloorTex
      : isPrecastCover
        ? precastCoverTex
        : isCover || isRailing
          ? metalTex
          : wallTex;
    const mat = _sm({
      color,
      map: texSet.map,
      roughnessMap: texSet.roughnessMap,
      bumpMap: texSet.bumpMap,
      bumpScale: isFloor ? 0.04 : isPrecastCover ? 0.052 : 0.055,
      roughness: isFloor ? 0.92 : isPrecastCover ? 0.90 : isCover ? 0.62 : 0.86, // roughnessMap modulates puddles down to ~0.05!
      metalness: isFloor ? 0.06 : isPrecastCover ? 0.04 : isCover || isRailing ? 0.42 : 0.08,
      emissive: isLandmark
        ? new THREE.Color(0x16273b)
        : isPrecastCover
          ? new THREE.Color(0x05090e)
          : new THREE.Color(0x07101b),
      emissiveIntensity: isLandmark ? 0.35 : isPrecastCover ? 0.10 : 0.16,
    });
    if (isFloor) {
      enhanceWetFloorShader(mat, wetFloorUniforms, reflectionUniforms);
    } else if (tag === 'wall' || isRailing) {
      // R08 Pillar 5: Spillway capillary wet-concrete band (y = -2.1..-1.1, strictly gated to spillway basin -> 0 extra DCs!)
      enhanceWaterlineConcreteShader(mat, -2.1);
    }
    materialCache.set(key, mat);
    return mat;
  }

  const handles = {
    root,
    wetFloorUniforms,
    controlDoorMesh: null,
    controlDoorHingePivot: null,
    controlDoorBasePos: null,
    controlDoorBeaconMat: null,
    blastDoor: null,
    doorUnlockElapsed: 0,
    ctrlWindowCavityMat: null,
    ctrlRainGlassMats: [],
    _windowPowerGlow: null,
    recorderGroup: null,
    breakerLevers: {},
    breakerLedMats: {},
    breakerGauges: {},
    breakerNeedles: { A: [], B: [] },
    breakerLotoPivots: { A: null, B: null },
    breakerMicroCull: { A: null, B: null },
    distantMicroCull: [],
    breakerDropProgress: { A: 0, B: 0 },
    towerBeaconMats: {},
    cableCarGroup: null,
    cableCarOrigin: _v3(0, 10, -47.6),
    winchLedMat: null,
    pulleyWheels: [],
    rotatingBeacons: [],
    strobeMeshes: [],
    scadaDisplays: [],
    screenMap: new Map(),
    lightMap: new Map(),
    windowMap: new Map(),
    mugMap: new Map(),
    co2Map: new Map(),
    cctvMap: new Map(),
    paHornMap: new Map(),
    weatherStations: [],
    activeCo2Vents: [],
    hemiLight: null,
    damWaterfalls: null,
    lightsByGroup: {
      powerA: [],
      powerB: [],
      emergency: [],
      always: [],
    },
    virtualLights: [],
    pointLightPool: [],
    lightConesByGroup: {
      powerA: [],
      powerB: [],
      emergency: [],
      always: [],
    },
    alarmLights: [],
    dynamicSigns: {},
    localizedSignTargets: [],
    refreshStorySignLanguage: null,
    _lastSignLang: getLang(),
    powerZoneSignMats: {
      zoneA: [],
      zoneB: [],
    },
    waterSurfaces: [],
    mistLayers: null,
    moonLight: null,
    reflectionHideList: [],
    ctrlInteriorMeshes: [],
    batchStats: null,
    pumpGroups: [],
    rainGlassMats: [],
    mountainMat: null,
    mountains: null,
    livingWorld: null,
  };

  // Living world system created early so catenary cables share its synchronized storm wind uniform!
  const livingWorld = createLivingWorldSystems(root, handles, hazardTex);
  handles.livingWorld = livingWorld;
  const signTextureCache = new Map();

  // 1. Structural boxes + custom composed industrial props (with coplanar Z-fighting elimination!)
  const visualBoxBounds = computeAntiZFightBoxBounds(levelData.boxes);
  for (const box of levelData.boxes) {
    if (box.zone === 'cableCar') continue;

    // Replace designated blocky IDs with detailed procedural industrial assemblies + grounded Contact Shadows!
    if (CUSTOM_PROP_IDS.has(box.id)) {
      const sxP = box.maxX - box.minX;
      const szP = box.maxZ - box.minZ;
      const cxP = (box.minX + box.maxX) * 0.5;
      const czP = (box.minZ + box.maxZ) * 0.5;
      if (box.id === 'transformer_a1' || box.id === 'transformer_a2' || box.id === 'transformer_a3') {
        root.add(createTransformerProp(box, metalTex, hazardTex));
        root.add(createContactShadowMesh(sxP + 1.0, szP + 1.0, box.minY, cxP, czP, rectShadowMat));
      } else if (box.id === 'pump_b1' || box.id === 'pump_b2') {
        const pump = createPumpProp(box, metalTex, hazardTex);
        root.add(pump.group);
        handles.pumpGroups.push(pump.motorGrp);
        root.add(createContactShadowMesh(sxP + 0.9, szP + 0.9, box.minY, cxP, czP, rectShadowMat));
      } else if (box.id === 'low_ceiling_pipe_duct') {
        root.add(createLowCeilingPipeBundle(box, hazardTex));
      } else if (box.id === 'breaker_cabinet_A' || box.id === 'breaker_cabinet_B') {
        const key = box.id === 'breaker_cabinet_A' ? 'A' : 'B';
        const facingSign = key === 'A' ? 1 : -1;
        const cab = createDetailedBreakerCabinet(box, key, facingSign, metalTex, hazardTex);
        cab.ledMat.userData.dynamicMat = true;
        root.add(cab.group);
        root.add(createContactShadowMesh(sxP + 0.75, szP + 0.75, box.minY, cxP, czP, rectShadowMat));
        handles.breakerLevers[key] = { pivot: cab.leverPivot, facingSign };
        handles.breakerLedMats[key] = cab.ledMat;
        handles.breakerGauges[key] = cab.gauges || [];
        handles.breakerNeedles[key] = cab.needlePivots || [];
        handles.breakerLotoPivots[key] = cab.lotoTagPivot || null;
        handles.breakerMicroCull[key] = {
          center: cab.center,
          objects: [
            ...(cab.dynamicFaces || []),
            ...(cab.needlePivots || []).map((n) => n.pivot),
            cab.lotoTagPivot,
            cab.placardFace,
          ].filter(Boolean),
        };
        if (cab.reflectionHideMeshes) {
          handles.reflectionHideList.push(...cab.reflectionHideMeshes);
        }
      }
      continue;
    }

    const vBox = visualBoxBounds.get(box.id) || box;
    const sx = vBox.maxX - vBox.minX;
    const sy = vBox.maxY - vBox.minY;
    const sz = vBox.maxZ - vBox.minZ;
    const cx = (vBox.minX + vBox.maxX) * 0.5;
    const cy = (vBox.minY + vBox.maxY) * 0.5;
    const cz = (vBox.minZ + vBox.maxZ) * 0.5;

    const isBeveledHardSurface = box.tag === 'cover';
    const isOutdoorPrecastCover = box.tag === 'cover' && !box.id.startsWith('ctrl_');
    const geo = isBeveledHardSurface
      ? createBeveledBoxGeometry(sx, sy, sz, 0.045, isOutdoorPrecastCover ? 2.2 : 3.2)
      : _bx(sx, sy, sz);
    if (isOutdoorPrecastCover) {
      mapPrecastBarrierUVs(geo, sy);
    } else if (!isBeveledHardSurface) {
      scaleBoxUVs(geo, sx, sy, sz, box.tag === 'floor' ? 5.2 : 4.2);
    }

    let mat;
    if (box.id === 'control_door') {
      mat = _sm({
        color: 0x7e3729,
        map: metalTex.map,
        roughnessMap: metalTex.roughnessMap,
        bumpMap: metalTex.bumpMap,
        bumpScale: 0.05,
        roughness: 0.45,
        metalness: 0.55,
        emissive: 0x220804,
        emissiveIntensity: 0.35,
      });
    } else if (isOutdoorPrecastCover) {
      mat = getMat(box.color, 'precast_cover');
    } else {
      mat = getMat(box.color, box.tag);
    }

    const mesh = _m(geo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.receiveShadow = true;
    const isIndoorCtrlDesk = box.tag === 'cover' && box.id.startsWith('ctrl_');
    mesh.castShadow = box.tag !== 'floor' && !isIndoorCtrlDesk;
    if (isIndoorCtrlDesk) {
      mesh.userData.skipReflection = true;
      mesh.userData.batchBucket = 'ctrl_indoor';
    }
    root.add(mesh);

    // Top coping cap: dark matte laminate on indoor Control Room desks; textured beveled dark-grey weathered
    // precast concrete coping cap + DEHA recessed lifting pockets & forged crane eye-rings on outdoor barriers!
    if (box.tag === 'cover' && sy <= 2.2) {
      const isIndoorDesk = box.id.startsWith('ctrl_');
      const capGeo = isIndoorDesk
        ? _bx(sx + 0.06, 0.05, sz + 0.06)
        : createBeveledBoxGeometry(sx + 0.05, 0.085, sz + 0.05, 0.024, 2.2);
      const trim = _m(capGeo, isIndoorDesk ? sharedDeskTopMat : sharedCoverCapMat);
      trim.position.set(cx, box.maxY - (isIndoorDesk ? 0.005 : 0.018), cz);
      if (!isIndoorDesk) {
        trim.receiveShadow = true;
        trim.castShadow = true;
      } else {
        trim.userData.skipReflection = true;
        trim.userData.batchBucket = 'ctrl_indoor';
      }
      root.add(trim);

      // Avoid slapping flat shadows or crane lifting rings on indoor desks or sloped-ramp covers!
      if (!isIndoorDesk && box.id !== 'trestle_cover_1' && box.id !== 'trestle_cover_2') {
        root.add(createContactShadowMesh(sx + 0.72, sz + 0.72, box.minY, cx, cz, rectShadowMat));
        // Forged steel crane lifting eye-rings seated inside dark DEHA recessed lifting pockets!
        const alongX = sx >= sz;
        const span = Math.max(sx, sz);
        if (span >= 1.5) {
          const ringGeo = new THREE.TorusGeometry(0.075, 0.018, 4, 8);
          const collarGeo = _cy(0.115, 0.125, 0.024, 8);
          collarGeo.scale(1.25, 1.0, 0.78);
          const cavityGeo = _cy(0.090, 0.086, 0.028, 8);
          cavityGeo.scale(1.22, 1.0, 0.70);
          const pinGeo = _cy(0.012, 0.012, 0.14, 5, 1, true);
          pinGeo.rotateX(Math.PI / 2);
          for (const s of [-1, 1]) {
            const px = cx + (alongX ? s * (sx * 0.34) : 0);
            const pz = cz + (alongX ? 0 : s * (sz * 0.34));
            const rotY = alongX ? 0 : Math.PI / 2;

            const collar = _m(collarGeo, sharedSignBackingMat);
            collar.position.set(px, box.maxY + 0.016, pz);
            collar.rotation.y = rotY;
            const cavity = _m(cavityGeo, sharedDehaPocketMat);
            cavity.position.set(px, box.maxY + 0.017, pz);
            cavity.rotation.y = rotY;
            const pin = _m(pinGeo, sharedSignMountMat);
            pin.position.set(px, box.maxY + 0.028, pz);
            pin.rotation.y = rotY;
            const ring = _m(ringGeo, sharedSignMountMat);
            ring.position.set(px, box.maxY + 0.052, pz);
            ring.rotation.y = rotY;
            root.add(collar, cavity, pin, ring);
          }
        }
      }
    }

    // Grounded concrete plinth skirt under sloped-ramp covers so no downhill edge floats!
    if (box.id === 'trestle_cover_1' || box.id === 'trestle_cover_2') {
      const skirtH = 0.72;
      const skirt = _m(
        _bx(sx + 0.14, skirtH, sz + 0.14),
        sharedSkirtWallMat
      );
      skirt.position.set(cx, box.minY - skirtH * 0.5 + 0.04, cz);
      skirt.castShadow = true;
      skirt.receiveShadow = true;
      root.add(skirt);
    }

    if (box.id === 'control_door') {
      // R05 Pillar 2: Authentic Watertight Hydroelectric Steel Pressure Bulkhead Blast Door!
      // - 3 heavy 3-knuckle barrel hinges along left hinge jamb (bronze bearing rings + tiny brass grease Zerk fittings)
      // - Continuous dark elastomeric EPDM compression bulb gasket + heavy scuffed steel transition threshold sill
      // - Multi-point wheel-lock spider linkage rods & 4 animated perimeter cam-dogging latches + central spoked handwheel!
      const doorIron = _sm({ color: 0x26313d, roughness: 0.40, metalness: 0.80 });
      const doorSteelWorn = _sm({ color: 0x5d6c7c, roughness: 0.40, metalness: 0.80 });
      const doorBronze = _sm({ color: 0xa8763e, roughness: 0.40, metalness: 0.80 });
      const doorBrass = _sm({ color: 0xc99c4a, roughness: 0.40, metalness: 0.80 });
      const epdmGasketMat = _sm({ color: 0x11151b, roughness: 0.90, metalness: 0.08 });

      const doorDetailGrp = _g();
      const strip = _m(
        _bx(sx - 0.1, 0.34, sz + 0.06),
        _sm({ map: hazardTex, roughness: 0.5 })
      );
      strip.position.set(0, -0.95, 0);
      doorDetailGrp.add(strip);

      // 3 horizontal beveled steel armor stiffening ribs + welded perimeter compression flange lip
      for (const ry of [-0.62, 0.28, 0.94]) {
        const rib = _m(createBeveledBoxGeometry(sx - 0.18, 0.11, sz + 0.10, 0.015, 1), doorIron);
        rib.position.set(0, ry, 0);
        doorDetailGrp.add(rib);
      }
      // Central cast-steel handwheel gearbox housing + 6 perimeter mounting bolts on south face
      const hubY = -0.15;
      const frontZ = sz * 0.5;
      const gearBox = _m(_cy(0.14, 0.16, 0.075, 16), doorIron);
      gearBox.rotation.x = Math.PI / 2;
      gearBox.position.set(0, hubY, frontZ + 0.036);
      doorDetailGrp.add(gearBox);
      for (let hb = 0; hb < 6; hb += 1) {
        const a = (hb / 6) * Math.PI * 2;
        const gb = _m(_cy(0.014, 0.014, 0.024, 6), doorBrass);
        gb.rotation.x = Math.PI / 2;
        gb.position.set(Math.cos(a) * 0.115, hubY + Math.sin(a) * 0.115, frontZ + 0.076);
        doorDetailGrp.add(gb);
      }

      // 4 bolted linkage guide brackets + perimeter cam-latch guide blocks on door face
      const doggingTargets = [
        { sx: -1, sy: 1, tx: -1.46, ty: 0.64 },
        { sx: -1, sy: -1, tx: -1.46, ty: -0.64 },
        { sx: 1, sy: 1, tx: 1.46, ty: 0.64 },
        { sx: 1, sy: -1, tx: 1.46, ty: -0.64 },
      ];
      for (const dtSpec of doggingTargets) {
        const midX = dtSpec.tx * 0.62;
        const midY = hubY + (dtSpec.ty - hubY) * 0.62;
        const ang = Math.atan2(dtSpec.ty - hubY, dtSpec.tx);
        const guideBrk = _m(createBeveledBoxGeometry(0.11, 0.09, 0.075, 0.01, 1), doorIron);
        guideBrk.position.set(midX, midY, frontZ + 0.044);
        guideBrk.rotation.z = ang;
        const endGuide = _m(createBeveledBoxGeometry(0.14, 0.11, 0.085, 0.012, 1), doorIron);
        endGuide.position.set(dtSpec.tx - dtSpec.sx * 0.16, dtSpec.ty, frontZ + 0.048);
        doorDetailGrp.add(guideBrk, endGuide);
      }

      // 3. 3 Heavy 3-Knuckle Solid-Steel Barrel Hinges along left hinge jamb (bronze bearing rings + brass grease Zerk fittings!)
      // Mount door leaf inside a real hinge pivot at (hingeX, cy, hingeZ) so opening swings cleanly outward (-92 deg)
      // on its physical barrel hinges — ZERO clipping into ctrl_roof, sign_ctrl_roof, hydroBarrel, or floating leaf straps!
      const hingeX = -sx * 0.5 - 0.04;
      const hingeZ = box.maxZ + 0.04;
      for (const hy of [box.minY + 0.55, cy, box.maxY - 0.55]) {
        const leafStrap = _m(createBeveledBoxGeometry(0.16, 0.18, 0.048, 0.008, 1), doorIron);
        leafStrap.position.set(hingeX + 0.09 - cx, hy - cy, hingeZ - 0.015 - cz);
        doorDetailGrp.add(leafStrap);
      }

      // Batch all static door-face armor ribs, brackets & moving hinge leaf straps cleanly (+0 extra DC!)
      batchStaticLevelMeshes(doorDetailGrp, []);
      mesh.add(doorDetailGrp);
      handles.reflectionHideList.push(doorDetailGrp);

      // ANIMATED 1: Central Spoked Handwheel Assembly (rotates 360 deg during unlock!)
      const wheelPivot = _g();
      wheelPivot.position.set(0, hubY, frontZ + 0.13);
      const dWheel = _m(new THREE.TorusGeometry(0.28, 0.030, 10, 24), doorIron);
      const dHub = _m(_cy(0.068, 0.074, 0.11, 14), doorBrass);
      dHub.rotation.x = Math.PI / 2;
      dHub.position.z = -0.025;
      const spiderCam = _m(_cy(0.115, 0.115, 0.028, 12), doorSteelWorn);
      spiderCam.rotation.x = Math.PI / 2;
      spiderCam.position.z = -0.055;
      wheelPivot.add(dWheel, dHub, spiderCam);
      for (let sp = 0; sp < 4; sp += 1) {
        const spoke = _m(_cy(0.017, 0.017, 0.54, 8), doorIron);
        spoke.rotation.z = (sp / 4) * Math.PI;
        wheelPivot.add(spoke);
      }
      const knobPin = _m(_cy(0.018, 0.016, 0.085, 10), doorBrass);
      knobPin.rotation.x = Math.PI / 2;
      knobPin.position.set(0.27, 0, 0.042);
      wheelPivot.add(knobPin);
      batchStaticLevelMeshes(wheelPivot, []);
      wheelPivot.userData.dynamic = true;
      mesh.add(wheelPivot);
      handles.reflectionHideList.push(wheelPivot);

      // ANIMATED 2: 4 Radial Spider Linkage Rods & Perimeter Cam-Dogging Latches (retract cleanly inward before door opens!)
      const doggingBars = [];
      for (const dtSpec of doggingTargets) {
        const barGrp = _g();
        const vx = dtSpec.tx;
        const vy = dtSpec.ty - hubY;
        const dist = Math.hypot(vx, vy);
        const dirX = vx / dist;
        const dirY = vy / dist;
        const ang = Math.atan2(vy, vx);

        // Steel spider push-rod connecting central cam hub outward to perimeter dogging latch
        const rodLen = dist - 0.10;
        const rod = _m(_cy(0.018, 0.018, rodLen, 8), doorSteelWorn);
        rod.rotation.z = ang - Math.PI / 2;
        rod.position.set(dirX * (0.08 + rodLen * 0.5), hubY + dirY * (0.08 + rodLen * 0.5), frontZ + 0.056);

        // Heavy steel perimeter cam-dogging latch claw clamping onto jamb striker keeper + brass pivot pin
        const camBody = _m(createBeveledBoxGeometry(0.24, 0.095, 0.072, 0.012, 1), doorIron);
        camBody.position.set(dtSpec.tx + dtSpec.sx * 0.04, dtSpec.ty, frontZ + 0.058);
        const camClaw = _m(createBeveledBoxGeometry(0.11, 0.135, 0.096, 0.014, 1), doorSteelWorn);
        camClaw.position.set(dtSpec.tx + dtSpec.sx * 0.13, dtSpec.ty, frontZ + 0.048);
        const camPin = _m(_cy(0.018, 0.018, 0.092, 8), doorBrass);
        camPin.rotation.x = Math.PI / 2;
        camPin.position.set(dtSpec.tx - dtSpec.sx * 0.02, dtSpec.ty, frontZ + 0.062);

        barGrp.add(rod, camBody, camClaw, camPin);
        batchStaticLevelMeshes(barGrp, []);
        barGrp.userData.dynamic = true;
        mesh.add(barGrp);
        handles.reflectionHideList.push(barGrp);
        doggingBars.push({ group: barGrp, dirX, dirY });
      }

      // STATIC DOORWAY BULKHEAD HARDWARE (batched cleanly into level staticBatcher -> ~0 extra DCs!):
      // 1. Continuous Dark Elastomeric EPDM Compression Bulb Gasket sealing frame perimeter
      const gasketZ = cz - 0.05;
      const gLeft = _m(_cy(0.032, 0.032, sy + 0.06, 8), epdmGasketMat);
      gLeft.position.set(-sx * 0.5 - 0.02, cy, gasketZ);
      const gRight = gLeft.clone();
      gRight.position.x = sx * 0.5 + 0.02;
      const gTop = _m(_cy(0.032, 0.032, sx + 0.08, 8), epdmGasketMat);
      gTop.rotation.z = Math.PI / 2;
      gTop.position.set(0, box.maxY + 0.02, gasketZ);
      const gBot = gTop.clone();
      gBot.position.y = box.minY + 0.055;
      root.add(gLeft, gRight, gTop, gBot);

      // 2. Heavy Scuffed Steel Compression Threshold Sill with beveled transition ramps & anti-slip ribs!
      const sillBase = _m(createBeveledBoxGeometry(sx + 0.44, 0.078, 0.62, 0.022, 1.4), doorIron);
      sillBase.position.set(cx, box.minY + 0.036, cz - 0.04);
      sillBase.receiveShadow = true;
      const sillWearPlate = _m(createBeveledBoxGeometry(sx + 0.06, 0.016, 0.34, 0.004, 1), doorSteelWorn);
      sillWearPlate.position.set(cx, box.minY + 0.074, cz + 0.02);
      sillWearPlate.receiveShadow = true;
      root.add(sillBase, sillWearPlate);
      for (const rz of [-0.10, -0.02, 0.06, 0.14]) {
        const sRib = _m(_bx(sx - 0.08, 0.012, 0.022), doorIron);
        sRib.position.set(cx, box.minY + 0.082, cz + rz);
        root.add(sRib);
      }

      // Static barrel hinges & jamb straps mounted on left concrete jamb; door leaf pivots smoothly around hinge axis!
      const doorHingePivot = _g();
      doorHingePivot.name = 'control_door_hinge_pivot';
      doorHingePivot.position.set(hingeX, cy, hingeZ);
      doorHingePivot.userData.dynamic = true;
      root.remove(mesh);
      mesh.position.set(cx - hingeX, 0, cz - hingeZ);
      doorHingePivot.add(mesh);
      root.add(doorHingePivot);

      for (const hy of [box.minY + 0.55, cy, box.maxY - 0.55]) {
        const jambStrap = _m(createBeveledBoxGeometry(0.18, 0.24, 0.055, 0.008, 1), doorIron);
        jambStrap.position.set(hingeX - 0.09, hy, hingeZ - 0.02);
        const hingePin = _m(_cy(0.030, 0.030, 0.36, 12), doorSteelWorn);
        hingePin.position.set(hingeX, hy, hingeZ);
        root.add(jambStrap, hingePin);
        // 3 thick solid-steel barrel knuckles + 2 bronze thrust bearing rings + tiny brass grease Zerk fitting!
        for (const ky of [-0.11, 0.0, 0.11]) {
          const knuckle = _m(_cy(0.054, 0.054, 0.086, 14), doorIron);
          knuckle.position.set(hingeX, hy + ky, hingeZ);
          root.add(knuckle);
        }
        for (const by of [-0.055, 0.055]) {
          const bearingRing = _m(_cy(0.057, 0.057, 0.022, 14), doorBronze);
          bearingRing.position.set(hingeX, hy + by, hingeZ);
          root.add(bearingRing);
        }
        const zerk = _m(_cy(0.008, 0.011, 0.028, 6), doorBrass);
        zerk.rotation.x = Math.PI / 2;
        zerk.position.set(hingeX, hy, hingeZ + 0.064);
        root.add(zerk);
      }

      // 4. 4 Bolted Steel Jamb Striker Keepers / Dogging Wedges welcoming the 4 cam-latches!
      for (const dtSpec of doggingTargets) {
        const keeper = _m(createBeveledBoxGeometry(0.12, 0.22, 0.14, 0.014, 1), doorIron);
        keeper.position.set(dtSpec.sx * (sx * 0.5 + 0.07), cy + dtSpec.ty, box.maxZ + 0.02);
        const wedge = _m(createBeveledBoxGeometry(0.08, 0.14, 0.06, 0.008, 1), doorBronze);
        wedge.position.set(dtSpec.sx * (sx * 0.5 + 0.05), cy + dtSpec.ty, box.maxZ + 0.08);
        root.add(keeper, wedge);
      }

      // Overhead twin-rod hydraulic blast-door closer cylinder anchored statically above doorway!
      const hydroBarrel = _m(_cy(0.095, 0.095, 2.2, 20), doorIron);
      hydroBarrel.rotation.z = Math.PI / 2;
      hydroBarrel.position.set(cx, box.maxY + 0.22, cz + 0.36);
      root.add(hydroBarrel);

      handles.controlDoorMesh = mesh;
      handles.controlDoorHingePivot = doorHingePivot;
      handles.controlDoorBasePos = mesh.position.clone();
      handles.blastDoor = { wheelPivot, doggingBars };
    }
  }

  // 2. Lattice Steel Electrical Pylon Towers A & B with weathered reinforced-concrete footings, grout pads & anchor bolts!
  const towerA = createElectricalTower(-46.5, 4.0, -4.5, 16.0, 0xffc633, precastCoverTex, metalTex);
  const towerB = createElectricalTower(46.5, 0.0, -5.5, 19.2, 0x4ae0ff, precastCoverTex, metalTex);
  towerA.beaconMat.userData.dynamicMat = true;
  towerB.beaconMat.userData.dynamicMat = true;
  root.add(towerA.group, towerB.group);
  root.add(
    createContactShadowMesh(4.6, 4.6, 4.0, -46.5, -4.5, rectShadowMat),
    createContactShadowMesh(4.6, 4.6, 0.0, 46.5, -5.5, rectShadowMat)
  );
  handles.towerBeaconMats.A = towerA.beaconMat;
  handles.towerBeaconMats.B = towerB.beaconMat;

  // Solid dark steel light-box core inside the 4-sided Tower A & B sign faces (zero X-intersection!)
  const boxCoreMat = _sm({ color: 0x16212e, roughness: 0.52, metalness: 0.70 });
  const boxCoreA = _m(_bx(5.38, 5.56, 5.38), boxCoreMat);
  boxCoreA.position.set(-46.5, 15.8, -4.5);
  const boxCoreB = _m(_bx(5.38, 5.56, 5.38), boxCoreMat);
  boxCoreB.position.set(46.5, 15.0, -5.5);
  root.add(boxCoreA, boxCoreB);

  // Draped catenary high-voltage lines connecting Towers A & B to Control Room roof insulators (wind-swayed!)
  root.add(
    createCatenaryCable({ x: -43.6, y: 17.6, z: -4.5 }, { x: -7.5, y: 9.6, z: -13.5 }, 2.1, 0.045, livingWorld),
    createCatenaryCable({ x: -44.6, y: 14.5, z: -4.5 }, { x: -7.5, y: 9.4, z: -12.0 }, 1.8, 0.045, livingWorld),
    createCatenaryCable({ x: 43.6, y: 16.6, z: -5.5 }, { x: 7.5, y: 9.6, z: -13.5 }, 2.1, 0.045, livingWorld),
    createCatenaryCable({ x: 44.6, y: 13.6, z: -5.5 }, { x: 7.5, y: 9.4, z: -12.0 }, 1.8, 0.045, livingWorld)
  );

  // Dry indoor tiled concrete pad inside Central Control Room (no outdoor rain puddles indoors!)
  const ctrlDryFloorMat = _sm({
    color: 0x3b4858,
    map: wallTex.map,
    roughness: 0.78,
    metalness: 0.08,
  });
  ctrlDryFloorMat.userData.skipReflection = true;
  const ctrlDryFloor = _m(
    _bx(19.2, 0.04, 11.2),
    ctrlDryFloorMat
  );
  ctrlDryFloor.position.set(0, 4.01, -16.0);
  ctrlDryFloor.receiveShadow = true;
  root.add(ctrlDryFloor);

  // 3. Architectural details: Tunnel ribs, Control Room windows/live SCADA, White Dam monoliths & sluice waterfalls
  root.add(createTunnelArchitecture(hazardTex));
  const ctrlDetails = createControlRoomDetails(hazardTex);
  root.add(ctrlDetails.group);
  handles.scadaDisplays.push(...ctrlDetails.scadaDisplays);
  for (const se of ctrlDetails.screenEntries) {
    handles.screenMap.set(se.id, se);
  }
  for (const we of ctrlDetails.windowEntries || []) {
    handles.windowMap.set(we.id, we);
  }
  handles.mimicBoard = ctrlDetails.mimicBoard || null;
  handles.stationClock = ctrlDetails.stationClock || null;
  handles.ctrlTroffers = ctrlDetails.trofferRig || null;
  const extraDynamicRoots = [
    ...ctrlDetails.screenMeshes,
    ...(ctrlDetails.windowDynamicMeshes || []),
    ...(ctrlDetails.stationClock?.dynamicMeshes || []),
    ...(ctrlDetails.trofferRig?.dynamicMeshes || []),
  ];
  handles.strobeMeshes.push(...ctrlDetails.strobes);
  handles.ctrlWindowCavityMat = ctrlDetails.windowCavityMat || null;
  if (ctrlDetails.rainGlassMats && ctrlDetails.rainGlassMats.length > 0) {
    handles.rainGlassMats.push(...ctrlDetails.rainGlassMats);
    handles.ctrlRainGlassMats.push(...ctrlDetails.rainGlassMats);
  } else if (ctrlDetails.rainGlassMat) {
    handles.rainGlassMats.push(ctrlDetails.rainGlassMat);
    handles.ctrlRainGlassMats.push(ctrlDetails.rainGlassMat);
  }
  root.add(createFacilityArchitecturalDetails(wallTex, livingWorld));
  root.add(createWestTrestleCatwalkDetails());
  root.add(createStaticBulkheadLuminaires());
  // R10 Pillar 1 & 2: 3 shootable industrial CO2 fire extinguishers + Zone B ANSI Z358.1 Safety Shower/Eyewash Station!
  const co2Sys = createCo2ExtinguisherSystem();
  root.add(co2Sys.staticGroup, co2Sys.dynamicGroup);
  for (const ce of co2Sys.entries) {
    handles.co2Map.set(ce.id, ce);
  }
  extraDynamicRoots.push(...co2Sys.dynamicRoots);
  const safetyShower = createEmergencySafetyShowerStation();
  root.add(safetyShower);
  const showerPlacard = safetyShower.getObjectByName('zone_b_safety_shower_placard');
  if (showerPlacard) {
    showerPlacard.userData.dynamic = true;
    handles.distantMicroCull.push({ center: { x: 38.2, z: 5.5 }, maxDist: 42, obj: showerPlacard });
  }
  // R11 Pillar 1: 3 interactive shootable outdoor IP66 CCTV box cameras coupled to Control Room SCADA!
  const cctvSys = createCctvCameraSystem();
  root.add(cctvSys.staticGroup, cctvSys.dynamicGroup);
  for (const cc of cctvSys.entries) {
    handles.cctvMap.set(cc.id, cc);
  }
  extraDynamicRoots.push(...cctvSys.dynamicRoots);
  // R12 Pillar 1 & 2: Dam Crest Galvanized Weather Station Masts & Paired 55-Gallon Oil Drum Spill Pallets!
  const metSys = createWeatherStationSystem();
  root.add(metSys.staticGroup, metSys.dynamicGroup);
  handles.weatherStations.push(...metSys.entries);
  extraDynamicRoots.push(...metSys.dynamicRoots);
  root.add(createOilDrumPalletStations(rectShadowMat));
  // R13 Pillar 1 & 2: Shootable Outdoor IP66 PA Paging Horns, Wooden HV Armored Cable Reels & Safety Cones!
  const paSys = createPaHornSystem();
  root.add(paSys.staticGroup, paSys.dynamicGroup);
  for (const pa of paSys.entries) {
    handles.paHornMap.set(pa.id, pa);
  }
  extraDynamicRoots.push(...paSys.dynamicRoots);
  root.add(createUtilityMaintenanceProps(rectShadowMat));
  // R14 Pillar 2A & 2B: Dam Crest Spillway Portal Gantry Crane & Zone A Substation Security Fence!
  root.add(createDamGantryCrane(rectShadowMat, hazardTex));
  root.add(createSubstationSecurityFence());
  // R15 Pillar 2B: OSHA 1910.23 Hot-Dip Galvanized Steel Fixed Caged Access Ladders (Zone B & Dam Crest)!
  root.add(createOshaCagedLadders());
  // R16 Pillar 2B: Weatherproof Safety-Yellow SOS Emergency Telephone Call-Box Stanchions (Dam Crest & Courtyard)!
  const sosStanchions = createEmergencyCallBoxStanchions(rectShadowMat);
  root.add(sosStanchions.group);
  handles.sosBeaconMat = sosStanchions.beaconMat;
  // R17 Pillars 1 & 2: Concrete Weep-Hole Scuppers, Hydroelectric Floodlight Lattice Masts & OSHA Flammable Cabinets!
  root.add(createConcreteWeepScuppers());
  root.add(createDamFloodlightMasts(rectShadowMat));
  root.add(createFlammableSafetyCabinets(rectShadowMat));
  // R18 Pillar 2A & 2B: Substation Checkered-Steel Cable Trenches & Dam Crest Spillway HPU Skid!
  root.add(createSubstationCableTrenches(createDiamondPlateTextures()));
  const hpuUnit = createSpillwayHpuUnit(rectShadowMat);
  root.add(hpuUnit);
  const hpuDial = hpuUnit.getObjectByName('hpu_pressure_dial_face');
  if (hpuDial) {
    hpuDial.userData.dynamic = true;
    handles.distantMicroCull.push({ center: { x: SPILLWAY_HPU_SPEC.x, z: SPILLWAY_HPU_SPEC.z }, maxDist: 36, obj: hpuDial });
  }
  // R19 Pillar 2A & 2B: 115kV Overhead Substation Busbar Portal Gantry & Zone B Yellow Poly Spill-Kit Salvage Drum!
  root.add(createSubstationBusbarPortal());
  const spillKitDrum = createSpillKitSalvageDrum(rectShadowMat);
  root.add(spillKitDrum);
  const spillWrap = spillKitDrum.getObjectByName('spill_kit_wrap_label');
  if (spillWrap) {
    spillWrap.userData.dynamic = true;
    handles.distantMicroCull.push({ center: { x: SPILL_KIT_DRUM_SPEC.x, z: SPILL_KIT_DRUM_SPEC.z }, maxDist: 38, obj: spillWrap });
  }
  // R20 Pillar 2A, 2B & 2C: Galvanized Wall Ladder Cable Trays, Dam Crest Stoplog Stack & ANSI First-Aid Cabinets!
  root.add(createWallCableTrays());
  root.add(createDamStoplogStack(rectShadowMat));
  root.add(createWallFirstAidCabinets());
  // R21 Pillar 1 & 2: OSHA Wall LOTO Shadow-Board Padlock Stations & Dam Spillway Pier-Nose Steel Armor / Stoplog Slots!
  const wallLoto = createWallLotoStations();
  root.add(wallLoto);
  const pumpLotoFace = wallLoto.getObjectByName('loto_pump_board_face');
  if (pumpLotoFace) {
    pumpLotoFace.userData.dynamic = true;
    handles.distantMicroCull.push({ center: { x: LOTO_STATION_SPECS[1].x, z: LOTO_STATION_SPECS[1].z }, maxDist: 40, obj: pumpLotoFace });
  }
  root.add(createSpillwayPierArmor());
  // R22 Pillar 2: ASTM D178 Dielectric Switchboard Mats, HV Rescue Hooks, NEMA 3R Relay Cabinet & Curb Catch-Basin Grates!
  root.add(createElectricalSafetyGear());
  const relayDrain = createSubstationRelayAndDrainage(rectShadowMat);
  root.add(relayDrain);
  const relayDecal = relayDrain.getObjectByName('nema_relay_decal_plate');
  if (relayDecal) {
    relayDecal.userData.dynamic = true;
    handles.distantMicroCull.push({ center: { x: NEMA_RELAY_CABINET_SPEC.x, z: NEMA_RELAY_CABINET_SPEC.z }, maxDist: 36, obj: relayDecal });
  }
  // R23 Pillar 2: Zone B Overhead Yellow I-Beam Monorail/Hoist & Sump Manway Hatch + Control Room 1986 Alarm Line Printer!
  root.add(createPumpBayHoistAndManway());
  root.add(createControlRoomAlarmPrinter());
  // R24 Pillar 2: 115kV SF6 Live-Tank Circuit Breaker + Dam Crest Flood-Warning Siren Mast & Spawn Tunnel Blast-Vent Louvers!
  root.add(createSubstationSf6Breaker(rectShadowMat));
  const sirenVents = createDamSirenAndTunnelVents(rectShadowMat, handles.sosBeaconMat);
  root.add(sirenVents);
  handles.damSirenBeaconMat = sirenVents.userData.beaconMat;
  const sirenPlaque = sirenVents.getObjectByName('dam_siren_plaque');
  if (sirenPlaque) {
    sirenPlaque.userData.dynamic = true;
    handles.distantMicroCull.push({ center: { x: DAM_FLOOD_SIREN_MAST_SPEC.x, z: DAM_FLOOD_SIREN_MAST_SPEC.z }, maxDist: 42, obj: sirenPlaque });
  }
  // R25 Pillar 2: South Plaza Security Drop-Arm Barrier Gate, Bollards & Wheel-Stops + Control Room Task Lamp, Multimeter & Acoustic Baffles!
  root.add(createPlazaSecurityBarrierAndStops(rectShadowMat, roundShadowMat));
  root.add(createControlRoomVintageWorkspace());
  // R26 Pillar 2A: 2 AWWA C503 / NFPA 1963 Industrial Red Cast-Iron Yard Fire Hydrants!
  root.add(createYardFireHydrants(roundShadowMat));
  // R27 Pillar 2A & 2B: 2 NFPA 14 Safety-Glazed Fire Hose-Reel Wall Cabinets & Dam Crest Spillway Radar Boom / 316 Stainless Stilling-Well!
  const fireHoseCabs = createFireHoseReelCabinets();
  root.add(fireHoseCabs);
  for (const C of FIRE_HOSE_CABINET_SPECS) {
    for (const suf of ['_glass', '_header_label']) {
      const m = fireHoseCabs.getObjectByName(`${C.id}${suf}`);
      if (m) {
        m.userData.dynamic = true;
        handles.distantMicroCull.push({ center: { x: C.x, z: C.z }, maxDist: 42, obj: m });
      }
    }
  }
  root.add(createSpillwayRadarAndStillingWell());
  // R28 Pillar 2A & 2B: Zone A 115kV CT/CVT Column + Control Room 1986 Shift Timeclock/Key Box & West Stairwell Folded Ladder!
  root.add(createSubstationInstrumentTransformer(rectShadowMat));
  root.add(createControlRoomShiftGearAndLadder());
  // R29 Pillar 2A & 2B: Zone B Duplex Basket Strainer + Dam Crest Cable-Car Boarding Tactile Strip & Dispatch Intercom/E-Stop + Spawn Tunnel Chainage Plaque!
  root.add(createPumpDuplexStrainer(rectShadowMat));
  const ccSafety = createCableCarDispatchAndTunnelPlaque();
  root.add(ccSafety);
  const ccTactTop = ccSafety.getObjectByName('cablecar_tactile_top');
  if (ccTactTop) {
    ccTactTop.userData.dynamic = true;
    handles.distantMicroCull.push({ center: { x: CABLECAR_BOARDING_SAFETY_SPEC.tactileStrip.x, z: CABLECAR_BOARDING_SAFETY_SPEC.tactileStrip.z }, maxDist: 44, obj: ccTactTop });
  }
  const tunPlaqueFace = ccSafety.getObjectByName('tunnel_chainage_face');
  if (tunPlaqueFace) {
    tunPlaqueFace.userData.dynamic = true;
  }
  // R30 Pillar 2A & 2B: Control Room 1986 Overhead LED Grid Telemetry Scoreboard + Dam Crest Bronze Benchmark & 316SS Safety-Chain Guard!
  const gridScoreboard = createControlGridScoreboard();
  root.add(gridScoreboard);
  handles.gridScoreboard = gridScoreboard.userData.scoreboard;
  if (gridScoreboard.dynamicRoots) extraDynamicRoots.push(...gridScoreboard.dynamicRoots);
  const damR30 = createDamBenchmarkAndSafetyChain(2251, rectShadowMat);
  root.add(damR30);
  // Shared helper: batch textured atlas faces into 1 distant-culled static group (<= +1 local DC, 0 spawn DCs!)
  const attachAtlasBatch = (src, names, batchName, cx, cz, maxDist) => {
    src.updateMatrixWorld(true);
    const g = _g(); g.name = batchName; g.userData.skipReflection = true;
    for (const nm of names) { const fm = src.getObjectByName(nm); if (fm) g.attach(fm); }
    batchStaticLevelMeshes(g, []);
    g.userData.dynamic = true;
    root.add(g);
    handles.distantMicroCull.push({ center: { x: cx, z: cz }, maxDist, obj: g });
  };
  attachAtlasBatch(damR30, ['dam_benchmark_medallion', 'dam_benchmark_nameplate', 'dam_chain_tag_face_f', 'dam_chain_tag_face_b'], 'dam_benchmark_atlas_batch', -26.0, -47.2, 44);
  // R31 Pillar 2A & 2B: Zone A NFPA 15 Transformer Deluge Water-Spray Ring + Zone B Vertical ASME Compressed-Air Receiver & Hose Reel!
  root.add(createTransformerDelugeRing(2263, roundShadowMat));
  const airReceiverR31 = createPumpAirReceiverStation(2261, roundShadowMat);
  root.add(airReceiverR31);
  attachAtlasBatch(airReceiverR31, ['air_receiver_nameplate_face', 'air_receiver_gauge_face'], 'air_receiver_atlas_batch', PUMP_AIR_RECEIVER_SPEC.x, PUMP_AIR_RECEIVER_SPEC.z, 42);
  // R32 Pillar 2A & 2B: Control Room 1986 Vibrating Alarm Bell + Wire Cage & Perforated Wastebasket + Dam Crest 316SS Maintenance Davit Crane!
  root.add(createControlBellAndWastebasket(rectShadowMat));
  root.add(createDamDavitCrane(roundShadowMat));
  const windsockR33 = createDamWindsockMast(2273);
  root.add(windsockR33, createTunnelJointAndPullBox());
  handles.damWindsock = windsockR33.userData;
  const wsCen = { x: DAM_WINDSOCK_MAST_SPEC.x, z: DAM_WINDSOCK_MAST_SPEC.z };
  for (const obj of [windsockR33.getObjectByName('dam_windsock_cap_light'), windsockR33.userData.sockPivot]) {
    if (!obj) continue;
    obj.userData.dynamic = true;
    handles.distantMicroCull.push({ center: wsCen, maxDist: 62, obj });
  }
  if (windsockR33.userData.sockPivot) extraDynamicRoots.push(windsockR33.userData.sockPivot);
  root.add(createSubstationHotStickRack());
  const worklightR34 = createPumpTripodWorklight(roundShadowMat);
  root.add(worklightR34);
  handles.worklightLensMat = worklightR34.userData.lensMat;
  attachAtlasBatch(worklightR34, ['worklight_halogen_lens_l', 'worklight_halogen_lens_r'], 'worklight_halogen_lens_batch', PUMP_TRIPOD_WORKLIGHT_SPEC.x, PUMP_TRIPOD_WORKLIGHT_SPEC.z, 42);
  const plaqueR35 = createControlCornerstonePlaque(2281);
  const oilyCanR35 = createPumpOilyWasteCan(2281, roundShadowMat);
  root.add(plaqueR35, oilyCanR35);
  attachAtlasBatch(plaqueR35, ['ctrl_cornerstone_face'], 'ctrl_cornerstone_atlas_batch', CTRL_CORNERSTONE_PLAQUE_SPEC.x, CTRL_CORNERSTONE_PLAQUE_SPEC.z, 44);
  attachAtlasBatch(oilyCanR35, ['oily_waste_can_label'], 'oily_can_atlas_batch', PUMP_OILY_WASTE_CAN_SPEC.x, PUMP_OILY_WASTE_CAN_SPEC.z, 44);
  const pitR36 = createSubstationGroundPit(2291);
  const ctrlR36 = createControlPhoneAndLogbook(2291);
  root.add(pitR36, ctrlR36);
  attachAtlasBatch(pitR36, ['ground_pit_cover_face'], 'ground_pit_atlas_batch', SUBSTATION_GROUND_PIT_SPEC.x, SUBSTATION_GROUND_PIT_SPEC.z, 44);
  attachAtlasBatch(ctrlR36, ['ctrl_logbook_cover_face'], 'ctrl_logbook_atlas_batch', CTRL_SHIFT_LOGBOOK_SPEC.x, CTRL_SHIFT_LOGBOOK_SPEC.z, 34);
  ctrlR36.userData.batchBucket = 'ctrl_indoor';
  const fdcR37 = createControlFdcSiamese(3702);
  const aframeR37 = createPlazaAframeSign(3703, rectShadowMat);
  root.add(fdcR37, aframeR37);
  attachAtlasBatch(fdcR37, ['ctrl_fdc_escutcheon_face'], 'ctrl_fdc_atlas_batch', CTRL_FDC_SIAMESE_SPEC.x, CTRL_FDC_SIAMESE_SPEC.z, 44);
  fdcR37.userData.batchBucket = 'courtyard_outdoor';
  plaqueR35.userData.batchBucket = 'courtyard_outdoor';
  const stairsR38 = createWestStairEgressPlaques(3802);
  const weirR38 = createZoneAOilWeirValveBox(3803);
  root.add(stairsR38, weirR38);
  attachAtlasBatch(stairsR38, ['west_stair_floor_sign_face', 'west_stair_egress_chevron_face'], 'west_stair_egress_atlas_batch', -24.4, -25.1, 46);
  attachAtlasBatch(weirR38, ['zone_a_oil_weir_lid_face'], 'zone_a_oil_weir_atlas_batch', ZONE_A_OIL_WEIR_SPEC.x, ZONE_A_OIL_WEIR_SPEC.z, 46);
  stairsR38.userData.batchBucket = 'west_stairs';
  weirR38.userData.batchBucket = 'zone_a_outdoor';
  const knoxR39 = createControlKnoxBox(3902);
  const damR39 = createDamSpillwayRailAndBayTag(3903);
  root.add(knoxR39, damR39);
  attachAtlasBatch(knoxR39, ['ctrl_knox_face'], 'ctrl_knox_atlas_batch', CTRL_KNOX_BOX_SPEC.x, CTRL_KNOX_BOX_SPEC.z, 46);
  attachAtlasBatch(damR39, ['dam_bay_tag_face'], 'dam_bay_tag_atlas_batch', DAM_SPILLWAY_RAIL_TAG_SPEC.bayTag.x, DAM_SPILLWAY_RAIL_TAG_SPEC.bayTag.z, 54);
  knoxR39.userData.batchBucket = 'courtyard_outdoor';
  damR39.userData.batchBucket = 'dam_crest';
  const finialR40 = createSubstationLightningFinials(4002);
  const panalarmR40 = createControlPanalarmPod(4003);
  root.add(finialR40, panalarmR40);
  attachAtlasBatch(finialR40, ['substation_phase_id_plate_face'], 'substation_finial_atlas_batch', SUBSTATION_LIGHTNING_FINIAL_SPEC.phasePlate.x, SUBSTATION_LIGHTNING_FINIAL_SPEC.phasePlate.z, 54);
  handles.panalarmFaceMat = panalarmR40.userData.panalarmMat;
  const panFace = panalarmR40.getObjectByName('ctrl_panalarm_faceplate');
  const panGuard = panalarmR40.getObjectByName('ctrl_panalarm_safety_guard');
  if (panFace) extraDynamicRoots.push(panFace);
  if (panGuard) extraDynamicRoots.push(panGuard);
  const pumpR41 = createZoneBPumpSamplerAndStencil(4102);
  const ctrlR41 = createControlBlueprintRackAndRoster(4103);
  root.add(pumpR41, ctrlR41);
  attachAtlasBatch(pumpR41, ['zone_b_pump_floor_stencil_face'], 'zone_b_pump_stencil_atlas_batch', ZONE_B_PUMP_SAMPLER_STENCIL_SPEC.stencil.x, ZONE_B_PUMP_SAMPLER_STENCIL_SPEC.stencil.z, 44);
  const plazaR42 = createPlazaSectorMarkerAndManhole(4202);
  const cableCarR42 = createCableCarInteriorSafetyKit(4203);
  root.add(plazaR42, cableCarR42);
  attachAtlasBatch(cableCarR42, ['cable_car_capacity_plate_face'], 'cable_car_capacity_plate_atlas_batch', 0, -47.6, 54);
  const tunnelR43 = createTunnelBulkheadAndSeepage(4302);
  const cableMarkerR43 = createZoneACableMarkerPost(4303);
  root.add(tunnelR43, cableMarkerR43);
  attachAtlasBatch(tunnelR43, ['tunnel_bulkhead_hatch_face', 'tunnel_seepage_decal_main', 'tunnel_seepage_decal_west'], 'tunnel_bulkhead_atlas_batch', -3.6, 52.8, 36);
  attachAtlasBatch(cableMarkerR43, ['zone_a_cable_marker_plaque_face'], 'zone_a_cable_marker_atlas_batch', ZONE_A_CABLE_MARKER_SPEC.x, ZONE_A_CABLE_MARKER_SPEC.z, 44);
  const ctrlRunnersR44 = createControlDielectricRunnerMats(4402);
  const hvRescueR44 = createZoneAHvRescueStation(4403);
  root.add(ctrlRunnersR44, hvRescueR44);
  attachAtlasBatch(hvRescueR44, ['zone_a_rescue_plaque_face'], 'zone_a_rescue_plaque_atlas_batch', ZONE_A_HV_RESCUE_STATION_SPEC.x, ZONE_A_HV_RESCUE_STATION_SPEC.z, 46);
  const catwalkR45 = createCatwalkLoadSignAndCradles(4502);
  const pumpFestoonR45 = createPumpCraneFestoonAndPendant(4503);
  root.add(catwalkR45, pumpFestoonR45);
  attachAtlasBatch(catwalkR45, ['catwalk_sign_face'], 'catwalk_load_sign_atlas_batch', CATWALK_LOAD_SIGN_CRADLE_SPEC.sign.x, CATWALK_LOAD_SIGN_CRADLE_SPEC.sign.z, 44);
  attachAtlasBatch(pumpFestoonR45, ['pump_pendant_faceplate'], 'pump_crane_pendant_atlas_batch', PUMP_CRANE_FESTOON_PENDANT_SPEC.pendant.x, PUMP_CRANE_FESTOON_PENDANT_SPEC.pendant.z, 44);
  const floodR46 = createCourtyardFloodBenchmark(4602);
  const meggerR46 = createControlMeggerTester(4603);
  root.add(floodR46, meggerR46);
  attachAtlasBatch(floodR46, ['courtyard_flood_plaque_face', 'courtyard_survey_medallion_face'], 'courtyard_flood_benchmark_atlas_batch', COURTYARD_FLOOD_BENCHMARK_SPEC.x, COURTYARD_FLOOD_BENCHMARK_SPEC.z, 46);
  const exitComboR47 = createControlEmergencyExitCombo(4702);
  const crestR47 = createDamCrestCleatAndJBox(4703);
  root.add(exitComboR47, crestR47);
  attachAtlasBatch(crestR47, ['dam_jbox_face'], 'dam_crest_jbox_atlas_batch', DAM_CREST_CLEAT_JBOX_SPEC.jbox.x, DAM_CREST_CLEAT_JBOX_SPEC.jbox.z, 54);
  const sf6R48 = createZoneASf6ManifoldAndNameplate(4802);
  const tunnelR48 = createTunnelIntercomAndTrapeze(4803);
  root.add(sf6R48, tunnelR48);
  attachAtlasBatch(sf6R48, ['sf6_ieee_nameplate_face'], 'zone_a_sf6_nameplate_atlas_batch', ZONE_A_SF6_MANIFOLD_SPEC.nameplate.x, ZONE_A_SF6_MANIFOLD_SPEC.nameplate.z, 46);
  attachAtlasBatch(tunnelR48, ['tunnel_intercom_face'], 'tunnel_intercom_atlas_batch', TUNNEL_INTERCOM_TRAPEZE_SPEC.intercom.x, TUNNEL_INTERCOM_TRAPEZE_SPEC.intercom.z, 36);
  const riserR49 = createControlSprinklerRiserTree(4902);
  const sumpValveR49 = createZoneBSumpFlowAndCheckValve(4903);
  root.add(riserR49, sumpValveR49);
  attachAtlasBatch(sumpValveR49, ['zone_b_sump_flow_stencil'], 'zone_b_sump_flow_atlas_batch', ZONE_B_SUMP_FLOW_VALVE_SPEC.stencil.x, ZONE_B_SUMP_FLOW_VALVE_SPEC.stencil.z, 44);
  const schematicR50 = createControlTurbineSchematicPlaque(5002);
  const plaqueR50 = createDamCrestCommissioningPlaque(5003);
  root.add(schematicR50, plaqueR50);
  attachAtlasBatch(schematicR50, ['ctrl_turbine_schematic_face'], 'ctrl_turbine_schematic_atlas_batch', CTRL_TURBINE_SCHEMATIC_SPEC.x, CTRL_TURBINE_SCHEMATIC_SPEC.wallFaceZ, 45);
  attachAtlasBatch(plaqueR50, ['dam_crest_commissioning_face'], 'dam_crest_commissioning_atlas_batch', DAM_CREST_COMMISSIONING_PLAQUE_SPEC.x, DAM_CREST_COMMISSIONING_PLAQUE_SPEC.wallFaceZ, 55);

  // Environmental storytelling props (destructible enamel coffee mug, scattered blueprints, overturned chair, duty roster, weathered red toolboxes, wall stencils!)
  const storyProps = createEnvironmentalStoryProps(rectShadowMat, metalTex);
  handles.refreshStorySignLanguage = storyProps.refreshStorySignLanguage || null;
  const storyPropsGroup = storyProps.group;
  root.add(storyPropsGroup);
  const noteB = storyPropsGroup.getObjectByName('breaker_b_sticky_note');
  if (noteB) {
    noteB.userData.dynamic = true;
    handles.distantMicroCull.push({ center: { x: 49.14, z: 2.92 }, maxDist: 42, obj: noteB });
  }
  for (const me of storyProps.mugEntries || []) {
    handles.mugMap.set(me.id, me);
  }
  if (storyProps.dynamicRoots) {
    extraDynamicRoots.push(...storyProps.dynamicRoots);
  }

  // Animated foaming sluice waterfalls pouring down the distant White Dam face
  const damWaterfalls = createDamWaterfallSheets([-53, -43, 43, 53]);
  root.add(damWaterfalls.group);
  handles.damWaterfalls = damWaterfalls;

  // 4. Ramps with true world-space wet concrete UVs
  for (const ramp of levelData.ramps) {
    const mat = getMat(ramp.color, ramp.tag);
    const mesh = createRampMesh(ramp, mat);
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // 5. Visual stair treads + weathered anti-slip yellow step nosings on West Stairs (InstancedMesh)
  // Center pedestrian traffic lane wears heavier than outer margins near handrails (zero neon glow!)
  const weatheredNosingTex = createWeatheredSafetyStripeTextures({ seedOffset: 821, stairWear: true });
  const stairMat = _sm({
    color: 0x5c7086,
    map: wetFloorTex.map,
    roughnessMap: wetFloorTex.roughnessMap,
    roughness: 0.72,
    metalness: 0.18,
  });
  const nosingMat = _sm({
    color: 0xffffff,
    map: weatheredNosingTex.map,
    roughnessMap: weatheredNosingTex.roughnessMap,
    bumpMap: weatheredNosingTex.bumpMap,
    bumpScale: 0.028,
    emissive: 0x241a04,
    emissiveIntensity: 0.04,
    roughness: 0.86,
    metalness: 0.06,
  });
  const stairReflectionHide = [];
  for (const st of levelData.visualStairs) {
    const width = st.maxX - st.minX - 0.1;
    const totalRun = st.maxZ - st.minZ;
    const totalRise = st.yEnd - st.yStart;
    const treadDepth = totalRun / st.steps;
    const stepGeo = _bx(width, 0.14, treadDepth * 0.95);
    const noseGeo = _bx(width - 0.1, 0.038, 0.095);
    const inst = new THREE.InstancedMesh(stepGeo, stairMat, st.steps);
    const noseInst = new THREE.InstancedMesh(noseGeo, nosingMat, st.steps);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < st.steps; i += 1) {
      const t = (i + 0.5) / st.steps;
      const z = st.maxZ - t * totalRun;
      const y = st.yStart + t * totalRise - 0.04;
      dummy.position.set((st.minX + st.maxX) * 0.5, y, z);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      dummy.position.set((st.minX + st.maxX) * 0.5, y + 0.06, z + treadDepth * 0.42);
      dummy.updateMatrix();
      noseInst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    noseInst.instanceMatrix.needsUpdate = true;
    root.add(inst, noseInst);
    stairReflectionHide.push(inst, noseInst);

    // Iter 31: Continuous tubular steel handrails + mid knee-rails + bolted vertical stanchions flanking stairs!
    const railLen = Math.hypot(totalRun, totalRise);
    const slopePitch = Math.atan2(totalRise, totalRun);
    const railGeo = _cy(0.036, 0.036, railLen, 10, 1, true);
    const midRailGeo = _cy(0.022, 0.022, railLen, 8, 1, true);
    const midZ = (st.minZ + st.maxZ) * 0.5;
    const midY = (st.yStart + st.yEnd) * 0.5;
    for (const sideX of [st.minX + 0.12, st.maxX - 0.12]) {
      const topRail = _m(railGeo, sharedSignMountMat);
      topRail.position.set(sideX, midY + 1.02, midZ);
      topRail.rotation.x = Math.PI / 2 + slopePitch;
      const midRail = _m(midRailGeo, sharedSignMountMat);
      midRail.position.set(sideX, midY + 0.54, midZ);
      midRail.rotation.x = Math.PI / 2 + slopePitch;
      root.add(topRail, midRail);

      const postCount = 5;
      const stBasePlateGeo = _bx(0.18, 0.018, 0.18);
      const stBoltGeo = _cy(0.011, 0.011, 0.022, 4, 1, true);
      for (let p = 0; p <= postCount; p += 1) {
        const f = p / postCount;
        const pz = st.maxZ - f * totalRun;
        const py = st.yStart + f * totalRise;
        const post = _m(_cy(0.034, 0.038, 1.04, 8, 1, true), sharedSignMountMat);
        post.position.set(sideX, py + 0.52, pz);
        const stBase = _m(stBasePlateGeo, sharedSignMountMat);
        stBase.position.set(sideX, py + 0.012, pz);
        stBase.userData.skipReflection = true;
        root.add(post, stBase);
        for (const bx of [-0.060, 0.060]) {
          for (const bz of [-0.060, 0.060]) {
            const bolt = _m(stBoltGeo, sharedSignBackingMat);
            bolt.position.set(sideX + bx, py + 0.024, pz + bz);
            bolt.userData.skipReflection = true;
            root.add(bolt);
          }
        }
      }
    }
  }

  // 6. Weathered industrial safety yellow floor guide lines (flaking paint, exposed concrete, black tire scuffs, zero neon!)
  const weatheredStripeTex = createWeatheredSafetyStripeTextures({ seedOffset: 809, stairWear: false });
  const guideMat = _sm({
    color: 0xffffff,
    map: weatheredStripeTex.map,
    roughnessMap: weatheredStripeTex.roughnessMap,
    bumpMap: weatheredStripeTex.bumpMap,
    bumpScale: 0.025,
    emissive: 0x241a04,
    emissiveIntensity: 0.04,
    roughness: 0.88,
    metalness: 0.04,
  });
  guideMat.userData.skipReflection = true;
  let guideIdx = 0;
  for (const gl of levelData.guideLines) {
    const dx = gl.x2 - gl.x1;
    const dz = gl.z2 - gl.z1;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const geo = _bx(gl.width, 0.022, len);
    // Map world-space length onto texture U (512px axis) and stripe width onto texture V (128px axis)
    // so edge flaking hugs the painted borders & tire scuff tracks cross naturally at real-world scale!
    const uvAttr = geo.attributes.uv;
    const tileLen = 2.8;
    const uSpan = Math.max(0.35, len / tileLen);
    const uShift = (guideIdx * 0.37) % 1.0;
    guideIdx += 1;
    // Top (+Y, face 2) and Bottom (-Y, face 3): swap U/V so U follows Z length & V spans X width
    for (const face of [2, 3]) {
      for (let vIdx = 0; vIdx < 4; vIdx += 1) {
        const idx = face * 4 + vIdx;
        const origU = uvAttr.getX(idx);
        const origV = uvAttr.getY(idx);
        uvAttr.setXY(idx, uShift + origV * uSpan, origU);
      }
    }
    // Side walls (+X face 0, -X face 1): scale U along Z length
    for (const face of [0, 1]) {
      for (let vIdx = 0; vIdx < 4; vIdx += 1) {
        const idx = face * 4 + vIdx;
        uvAttr.setXY(idx, uShift + uvAttr.getX(idx) * uSpan, 0.06);
      }
    }
    uvAttr.needsUpdate = true;

    const mesh = _m(geo, guideMat);
    mesh.position.set((gl.x1 + gl.x2) * 0.5, gl.y, (gl.z1 + gl.z2) * 0.5);
    mesh.rotation.y = Math.atan2(dx, dz);
    mesh.receiveShadow = true;
    root.add(mesh);
  }

  // 7. Rain-rippled dark water surfaces with Real-Time Planar Reflections!
  const spillwayWater = createWetWaterSurface(76, 22.4, -2.1, 0, 22.8, reflectionUniforms);
  const drainageWater = createWetWaterSurface(11.4, 9.6, -1.94, 44.3, 23.3, reflectionUniforms);
  const canyonRiver = createWetWaterSurface(106, 52, -5.6, 0, -82, reflectionUniforms);
  root.add(spillwayWater.mesh, drainageWater.mesh, canyonRiver.mesh);
  handles.waterSurfaces.push(spillwayWater, drainageWater, canyonRiver);

  // Drifting canyon mist layers
  const mistLayers = createCanyonMistLayers();
  root.add(mistLayers.group);
  handles.mistLayers = mistLayers;

  // 8. Mounted Weatherproof Signs (sharing static backing, mount steel & identical tower sign textures!)
  const smallSignsReflectionHide = [];
  const SMALL_SIGN_IDS = new Set([
    'sign_ctrl_door_status',
    'sign_breaker_A',
    'sign_breaker_B',
    'sign_corridor_a',
    'sign_corridor_b',
    'sign_low_pipe',
  ]);
  const seenSignTextures = new Set();
  for (const signDef of levelData.signs) {
    const signObj = createSignMesh(signDef, sharedSignBackingMat, sharedSignMountMat, signTextureCache);
    root.add(signObj.mesh);
    if (signDef.dynamic) {
      handles.dynamicSigns[signDef.dynamic] = signObj;
    } else if (signObj.texture && !seenSignTextures.has(signObj.texture)) {
      seenSignTextures.add(signObj.texture);
      handles.localizedSignTargets.push(signObj);
    }
    if (SMALL_SIGN_IDS.has(signDef.id)) {
      smallSignsReflectionHide.push(signObj.faceMesh);
    }
    if (signDef.zone === 'zoneA' && !handles.powerZoneSignMats.zoneA.includes(signObj.material)) {
      handles.powerZoneSignMats.zoneA.push(signObj.material);
    }
    if (signDef.zone === 'zoneB' && !handles.powerZoneSignMats.zoneB.includes(signObj.material)) {
      handles.powerZoneSignMats.zoneB.push(signObj.material);
    }
  }

  // 9. Control Room door top status light + interior desk/console Contact Shadow pads
  const doorBeaconMat = _sm({
    color: 0xff3b3b,
    emissive: 0xff2222,
    emissiveIntensity: 1.7,
  });
  doorBeaconMat.userData.dynamicMat = true;
  const doorBeacon = _m(_bx(1.5, 0.24, 0.24), doorBeaconMat);
  doorBeacon.position.set(0, 7.32, -9.62);
  root.add(doorBeacon);
  root.add(
    createContactShadowMesh(4.6, 2.2, 4.02, 0, -17.35, rectShadowMat),
    createContactShadowMesh(1.9, 6.2, 4.02, -8.5, -16.2, rectShadowMat),
    createContactShadowMesh(1.9, 6.2, 4.02, 8.5, -16.2, rectShadowMat)
  );
  handles.controlDoorBeaconMat = doorBeaconMat;

  // 10. R07 Pillar 1: Hero Ruggedized Orange Flight Data Recorder + detachable armored umbilical cable on Control Room desk!
  const recorderObj = createHeroOrangeRecorder();
  recorderObj.root.position.set(0, 5.19, -17.56);
  root.add(recorderObj.root);
  handles.recorderObj = recorderObj;
  handles.recorderGroup = recorderObj.root;

  // 11. Hero Cable Car Cabin, Gantry with Spinning Pulley Wheels, Overhead Canyon Cables, Volumetric Warning Beacon
  const { cableCarGroup, winchLedMat, rainGlassMat: carGlassMat, winchScreenEntry } = createHeroCableCar(
    handles.cableCarOrigin,
    metalTex,
    hazardTex
  );
  winchLedMat.userData.dynamicMat = true;
  if (carGlassMat) handles.rainGlassMats.push(carGlassMat);
  if (winchScreenEntry) {
    handles.scadaDisplays.push(winchScreenEntry.display);
    handles.screenMap.set(winchScreenEntry.id, winchScreenEntry);
  }
  root.add(cableCarGroup);
  handles.cableCarGroup = cableCarGroup;
  handles.winchLedMat = winchLedMat;

  // R05 & R06 Fix: Realistic slender dark greased steel aerial tramway haul ropes climbing from Dam Gantry
  // sheaves (z=-47.2, y=16.46) directly INTO the northern ridge Upper Tramway Support Tower sheave saddle (z=-237.2, y=58.0)!
  const cableMat = _sm({
    color: 0x1c2530,
    roughness: 0.52,
    metalness: 0.70,
  });
  const cableSpan = TRAMWAY_UPPER_TERMINAL_ANCHOR.zStart - TRAMWAY_UPPER_TERMINAL_ANCHOR.zEnd;
  for (const ox of [TRAMWAY_UPPER_TERMINAL_ANCHOR.westX, TRAMWAY_UPPER_TERMINAL_ANCHOR.eastX]) {
    const cablePts = [];
    const cableSegs = 22;
    for (let k = 0; k <= cableSegs; k += 1) {
      const z = TRAMWAY_UPPER_TERMINAL_ANCHOR.zStart - (k / cableSegs) * cableSpan;
      cablePts.push(_v3(ox, getCableCarTrackY(z), z));
    }
    const cableCurve = new THREE.CatmullRomCurve3(cablePts);
    const cable = _m(new THREE.TubeGeometry(cableCurve, cableSegs, 0.026, 6, false), cableMat);
    cable.name = ox < 0 ? 'aerial_track_cable_w' : 'aerial_track_cable_e';
    root.add(cable);
  }

  // Iter 35: Heavy steel A-frame cable station gantry + anchor baseplates + winch motor drum + machined grooved sheaves!
  const gantryMat = _sm({
    color: 0x566a80,
    map: metalTex.map,
    roughnessMap: metalTex.roughnessMap,
    bumpMap: metalTex.bumpMap,
    bumpScale: 0.035,
    roughness: 0.50,
    metalness: 0.66,
  });
  const gantryDark = _sm({ color: 0x263342, roughness: 0.40, metalness: 0.80 });
  for (const px of [-4.2, 4.2]) {
    const pylon = _m(createBeveledBoxGeometry(1.15, 9.2, 1.15, 0.04, 1.8), gantryMat);
    pylon.position.set(px, 14.5, -47.2);
    const pylonBase = _m(createBeveledBoxGeometry(1.56, 0.28, 1.56, 0.025, 1), gantryDark);
    pylonBase.position.set(px, 10.14, -47.2);
    // Exact inward-leaning A-frame strut: base at (px, 10.0, -44.2) -> joins crossbeam cleanly at (px, 18.6, -47.2)!
    const strut = _m(createBeveledBoxGeometry(0.45, 9.1, 0.45, 0.02, 1.5), gantryMat);
    strut.position.set(px, 14.3, -45.7);
    strut.rotation.x = -Math.atan2(3.0, 8.6);
    const strutFoot = _m(createBeveledBoxGeometry(0.84, 0.26, 0.84, 0.02, 1), gantryDark);
    strutFoot.position.set(px, 10.13, -44.2);
    root.add(pylon, pylonBase, strut, strutFoot);
  }
  const crossBeam = _m(createBeveledBoxGeometry(10.2, 1.0, 1.3, 0.04, 1.8), gantryMat);
  crossBeam.position.set(0, 18.8, -47.2);
  // Overhead electric cable winch drive motor + ribbed steel cable drum mounted atop crossbeam
  const winchMotor = _m(_cy(0.46, 0.46, 1.4, 14), gantryDark);
  winchMotor.rotation.z = Math.PI / 2;
  winchMotor.position.set(-2.2, 19.72, -47.2);
  const winchDrum = _m(_cy(0.56, 0.56, 1.65, 16), gantryMat);
  winchDrum.rotation.z = Math.PI / 2;
  winchDrum.position.set(2.2, 19.72, -47.2);
  root.add(crossBeam, winchMotor, winchDrum);

  // Twin machined grooved LatheGeometry cast-iron pulley sheaves (6 radial spokes + pillow blocks!)
  const wheelMat = _sm({ color: 0xd99b26, roughness: 0.36, metalness: 0.72 });
  const sheaveGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.54, -0.15),
      new THREE.Vector2(0.84, -0.15),
      new THREE.Vector2(0.84, -0.09),
      new THREE.Vector2(0.67, 0.0),
      new THREE.Vector2(0.84, 0.09),
      new THREE.Vector2(0.84, 0.15),
      new THREE.Vector2(0.54, 0.15),
    ],
    18
  );
  sheaveGeo.rotateZ(Math.PI / 2);
  for (const wx of [-0.55, 0.55]) {
    // Static pillow-block hanger cheeks bolted under crossBeam
    for (const sx of [-0.22, 0.22]) {
      const cheek = _m(createBeveledBoxGeometry(0.10, 1.75, 0.44, 0.015, 1), gantryDark);
      cheek.position.set(wx + sx, 17.62, -47.2);
      root.add(cheek);
    }
    const wheel = _g();
    wheel.position.set(wx, 17.0, -47.2);
    const rim = _m(sheaveGeo, wheelMat);
    const hub = _m(_cy(0.22, 0.22, 0.34, 12), gantryDark);
    hub.rotation.z = Math.PI / 2;
    wheel.add(rim, hub);
    for (let s = 0; s < 3; s += 1) {
      const sp = _m(_bx(0.09, 1.32, 0.11), gantryMat);
      sp.rotation.x = (s / 3) * Math.PI;
      wheel.add(sp);
    }
    batchStaticLevelMeshes(wheel, []);
    root.add(wheel);
    handles.pulleyWheels.push(wheel);
  }

  // Rotating volumetric amber lighthouse warning beacon perched heroically atop gantry (smooth 14-seg Fresnel drum!)
  const beaconGroup = _g();
  beaconGroup.position.set(0, 19.75, -47.2);
  const beaconBase = _m(_cy(0.58, 0.64, 0.22, 14), gantryDark);
  beaconBase.position.y = -0.36;
  const beaconCore = _m(
    _cy(0.46, 0.50, 0.82, 14),
    _sm({ color: 0xffb326, emissive: 0xff8000, emissiveIntensity: 2.6 })
  );
  const beaconCap = _m(_cy(0.18, 0.54, 0.22, 14), gantryDark);
  beaconCap.position.y = 0.50;
  // Twin wide volumetric sweep light cones sweeping dramatically across the rainy canyon mist
  const sweepL = createLightConeMesh(0xffb833, 0.34, 3.8, 22.0, 0.16, 0.65);
  sweepL.rotation.z = Math.PI / 2;
  const sweepR = createLightConeMesh(0xffb833, 0.34, 3.8, 22.0, 0.16, 0.65);
  sweepR.rotation.z = -Math.PI / 2;
  beaconGroup.add(beaconBase, beaconCore, beaconCap, sweepL, sweepR);
  batchStaticLevelMeshes(beaconGroup, [sweepL, sweepR]);
  root.add(beaconGroup);
  handles.rotatingBeacons.push(beaconGroup);
  handles.reflectionHideList.push(sweepL, sweepR);

  // Sculpted 3-layer 3D alpine mountain gorge with triplanar strata, valley mist & storm-lightning relief!
  const mountains = createCanyonMountainRanges();
  root.add(mountains.group);
  handles.mountains = mountains;
  handles.mountainMat = mountains.material;

  // 12. Rainy-night Lighting: Hemisphere + Shadow-casting Moonlight + Back Fill + Warm Maintenance Lights with Volumetric Cones
  const hemi = new THREE.HemisphereLight(0x88baf2, 0x26394e, 1.38);
  root.add(hemi);
  handles.hemiLight = hemi;

  const moon = new THREE.DirectionalLight(0xc4e2ff, 1.55);
  moon.position.set(-42, 68, 36);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.near = 15;
  moon.shadow.camera.far = 185;
  moon.shadow.camera.left = -74;
  moon.shadow.camera.right = 74;
  moon.shadow.camera.top = 74;
  moon.shadow.camera.bottom = -74;
  moon.shadow.bias = -0.0008;
  root.add(moon);
  handles.moonLight = moon;

  const backFill = new THREE.DirectionalLight(0x5e8ec4, 0.48);
  backFill.position.set(44, 38, -50);
  root.add(backFill);

  // Fixed 8-slot hardware PointLight pool (eliminates 24-light per-pixel fragment bottleneck -> 3x faster GPU shading!)
  const POINT_LIGHT_POOL_SIZE = 8;
  for (let i = 0; i < POINT_LIGHT_POOL_SIZE; i += 1) {
    const slot = new THREE.PointLight(0xffffff, 0, 1, 1.35);
    slot.position.set(0, -100, 0);
    root.add(slot);
    handles.pointLightPool.push(slot);
  }

  const fixtureHousingMat = _sm({ color: 0x2a3746, roughness: 0.52, metalness: 0.70 });
  const poleSteelMat = _sm({ color: 0x3e4f62, roughness: 0.52, metalness: 0.70 });
  for (const lDef of levelData.lights) {
    // Virtual light descriptor dynamically bound to nearest hardware PointLight slot each frame!
    const vLight = {
      id: lDef.id,
      x: lDef.x,
      y: lDef.y,
      z: lDef.z,
      color: lDef.color,
      intensity: lDef.intensity,
      baseIntensity: lDef.intensity,
      distance: lDef.distance,
      group: lDef.group,
      fixtureMesh: null,
    };
    handles.virtualLights.push(vLight);
    if (handles.lightsByGroup[lDef.group]) {
      handles.lightsByGroup[lDef.group].push(vLight);
    }

    const mount = lDef.mount || { type: 'none' };

    // R11 Pillar 2: Grounded cobra-head streetlamp pole with concrete pedestal, bolted cast-iron anchor flange,
    // 4 galvanized L-anchor bolts & leveling nuts, lower hand-hole cover plate & swept gooseneck arm!
    if (mount.type === 'pole') {
      const poleH = Math.max(1.2, lDef.y + 0.08 - mount.baseY);
      const dx = lDef.x - mount.poleX;
      const dz = lDef.z - mount.poleZ;
      const armLen = Math.hypot(dx, dz);
      const faceYaw = armLen > 0.05 ? Math.atan2(dx, dz) : 0;
      addStreetLampPoleBase(
        root,
        mount.poleX,
        mount.baseY,
        mount.poleZ,
        faceYaw,
        poleH,
        fixtureHousingMat,
        poleSteelMat,
        getMat(0x4b5868, 'wall')
      );
      root.add(createContactShadowMesh(1.15, 1.15, mount.baseY, mount.poleX, mount.poleZ, roundShadowMat));

      // Gracefully swept tubular gooseneck mast arm entering cobra-head rear slip-fitter collar cleanly!
      if (armLen > 0.05) {
        const ux = dx / armLen;
        const uz = dz / armLen;
        const armCurve = new THREE.CatmullRomCurve3([
          _v3(mount.poleX, lDef.y + 0.02, mount.poleZ),
          _v3(mount.poleX + dx * 0.34, lDef.y + 0.38, mount.poleZ + dz * 0.34),
          _v3(lDef.x - ux * 0.42, lDef.y + 0.24, lDef.z - uz * 0.42),
          _v3(lDef.x - ux * 0.20, lDef.y + 0.165, lDef.z - uz * 0.20),
        ]);
        const arm = _m(new THREE.TubeGeometry(armCurve, 10, 0.046, 6, false), poleSteelMat);
        root.add(arm);
      }
    } else if (mount.type === 'wall') {
      const dx = lDef.x - mount.wallX;
      const dz = lDef.z - mount.wallZ;
      const bLen = Math.max(0.15, Math.hypot(dx, dz));
      const bracket = _m(_bx(bLen, 0.12, 0.12), fixtureHousingMat);
      bracket.position.set(mount.wallX + dx * 0.5, lDef.y + 0.06, mount.wallZ + dz * 0.5);
      root.add(bracket);
    }

    let fixtureObj = null;
    if (mount.type !== 'none') {
      fixtureObj = createIndustrialLightFixture(lDef, mount, fixtureHousingMat, poleSteelMat);
      if (lDef.id === 'light_ctrl_inside') {
        fixtureObj.group.userData.skipReflection = true;
        fixtureObj.group.userData.batchBucket = 'ctrl_indoor';
        for (const dp of fixtureObj.dynamicParts) dp.userData.ctrlInteriorDynamic = true;
      }
      root.add(fixtureObj.group);
      extraDynamicRoots.push(...fixtureObj.dynamicParts);
      vLight.fixture = fixtureObj;
    }

    // R20 Pillar 1: Soft storm-haze floodlight & streetlamp volumetric cone/halo falloff (+0 extra DCs!)
    let coneObj = null;
    if (!lDef.noCone) {
      const isOutdoorPole = mount.type === 'pole';
      const coneH = lDef.coneHeight ?? 5.6;
      const coneR = (lDef.coneRadius ?? 3.1) * (isOutdoorPole ? 1.12 : 1.0);
      const coneOp = (lDef.coneOpacity ?? 0.10) * (isOutdoorPole ? 0.94 : 1.0);
      const cone = createLightConeMesh(lDef.color, isOutdoorPole ? 0.30 : 0.22, coneR, coneH, coneOp, isOutdoorPole ? 1.0 : 0.45);
      cone.position.set(lDef.x, lDef.y + 0.02, lDef.z);
      if (lDef.id === 'light_ctrl_inside') {
        cone.userData.ctrlInteriorDynamic = true;
      }
      root.add(cone);
      coneObj = cone;
      if (handles.lightConesByGroup[lDef.group]) {
        handles.lightConesByGroup[lDef.group].push(cone);
      }
    }

    vLight.cone = coneObj;
    vLight.broken = false;
    vLight.flickerTimer = 0;
    handles.lightMap.set(lDef.id, {
      id: lDef.id,
      vLight,
      fixture: fixtureObj,
      cone: coneObj,
      isIndoor: lDef.id === 'light_ctrl_inside' || lDef.id === 'light_tunnel' || lDef.id === 'light_zoneB_main1',
    });
  }

  // Alarm red pulsing virtual lights (bound dynamically into hardware pool when active!)
  for (const [x, y, z] of [
    [0, 7.6, -13.0],
    [0, 10.8, -8.5],
    [0, 16.5, -45.5],
  ]) {
    const al = { x, y, z, color: 0xff2a2a, intensity: 0, distance: 32, group: 'alarm' };
    handles.alarmLights.push(al);
    handles.virtualLights.push(al);
  }

  // 13. Vertex-Color Static Geometry Batching (slashes Draw Calls from ~735 down to < 120!)
  const dynamicRoots = [
    ...extraDynamicRoots,
    handles.controlDoorHingePivot || handles.controlDoorMesh,
    handles.controlDoorMesh,
    handles.recorderGroup,
    handles.cableCarGroup,
    handles.livingWorld?.dynamicGroup,
    ...handles.pumpGroups,
    handles.breakerLevers.A?.pivot,
    handles.breakerLevers.B?.pivot,
    ...(handles.breakerNeedles.A || []).map((n) => n.pivot),
    ...(handles.breakerNeedles.B || []).map((n) => n.pivot),
    handles.breakerLotoPivots.A,
    handles.breakerLotoPivots.B,
    ...(handles.breakerMicroCull.A?.objects || []),
    ...(handles.breakerMicroCull.B?.objects || []),
    ...(handles.distantMicroCull || []).map((e) => e.obj),
    ...handles.pulleyWheels,
    ...handles.rotatingBeacons,
    ...handles.strobeMeshes,
    ...handles.waterSurfaces.map((w) => w.mesh),
    handles.mistLayers?.group,
    handles.damWaterfalls?.group,
    ...Object.values(handles.dynamicSigns).map((s) => s.faceMesh),
  ];
  for (const grp of Object.values(handles.lightConesByGroup)) {
    dynamicRoots.push(...grp);
  }
  for (const vl of handles.virtualLights) {
    if (vl.fixtureMesh) dynamicRoots.push(vl.fixtureMesh);
  }
  handles.batchStats = batchStaticLevelMeshes(root, dynamicRoots);

  // Collect all planar-reflective meshes + ground-only decals + non-hero small/indoor/distant dynamic props to hide from PlanarReflectionPass!
  root.traverse((obj) => {
    if (
      obj.isMesh &&
      (obj.userData?.skipReflection ||
        obj.material?.userData?.usesPlanarReflection ||
        obj.material?.userData?.skipReflection)
    ) {
      handles.reflectionHideList.push(obj);
    }
    if (obj.userData?.batchBucket === 'ctrl_indoor' || obj.userData?.ctrlInteriorDynamic) {
      handles.ctrlInteriorMeshes.push(obj);
    }
    if (obj.userData?.batchBucket === 'courtyard_outdoor') {
      handles.distantMicroCull.push({ center: { x: -5.2, z: -9.70 }, maxDist: 46, obj });
    }
    if (obj.userData?.batchBucket === 'west_stairs') {
      handles.distantMicroCull.push({ center: { x: -24.4, z: -25.1 }, maxDist: 46, obj });
    }
    if (obj.userData?.batchBucket === 'zone_a_outdoor') {
      handles.distantMicroCull.push({ center: { x: ZONE_A_OIL_WEIR_SPEC.x, z: ZONE_A_OIL_WEIR_SPEC.z }, maxDist: 46, obj });
    }
    if (obj.userData?.batchBucket === 'dam_crest') {
      handles.distantMicroCull.push({ center: { x: -10.0, z: -42.0 }, maxDist: 56, obj });
    }
    if (obj.userData?.batchBucket === 'dam_crest_outdoor' && !obj.userData?.dynamic) {
      handles.distantMicroCull.push({ center: { x: 4.45, z: -44.3 }, maxDist: 56, obj });
    }
    if (obj.userData?.batchBucket === 'zone_b_indoor' && !obj.userData?.dynamic) {
      handles.distantMicroCull.push({ center: { x: 42.5, z: 9.0 }, maxDist: 44, obj });
    }
    if (obj.userData?.batchBucket === 'zone_b_outdoor' && !obj.userData?.dynamic) {
      handles.distantMicroCull.push({ center: { x: 41.0, z: 6.45 }, maxDist: 44, obj });
    }
    if (obj.userData?.batchBucket === 'tunnel_indoor' && !obj.userData?.dynamic) {
      handles.distantMicroCull.push({ center: { x: -3.6, z: 52.8 }, maxDist: 36, obj });
    }
  });
  for (const grp of Object.values(handles.lightConesByGroup)) {
    handles.reflectionHideList.push(...grp);
  }
  if (handles.mistLayers?.group) {
    handles.reflectionHideList.push(handles.mistLayers.group);
  }
  if (handles.damWaterfalls?.mistPoints) {
    handles.reflectionHideList.push(handles.damWaterfalls.mistPoints);
  }
  if (handles.livingWorld?.dynamicGroup) {
    handles.reflectionHideList.push(handles.livingWorld.dynamicGroup);
  }
  handles.reflectionHideList.push(
    storyPropsGroup,
    handles.recorderGroup,
    handles.breakerLevers.A?.pivot,
    handles.breakerLevers.B?.pivot,
    ...handles.pumpGroups,
    ...handles.pulleyWheels,
    ...handles.strobeMeshes,
    ...stairReflectionHide,
    ...smallSignsReflectionHide,
    ...(handles.mountains?.reflectionHideMeshes || []),
    ...extraDynamicRoots
  );

  handles.reflectionHideList = Array.from(new Set(handles.reflectionHideList.filter(Boolean)));

  return handles;
}

export function syncLevelSignLanguage(handles, mission = null, langOverride = null) {
  if (!handles) return false;
  const lang = langOverride || getLang();
  if (handles._lastSignLang === lang) return false;
  handles._lastSignLang = lang;

  // 1. Redraw every unique static mounted 3D lightbox sign canvas in-place (+0 DCs, +0 TRIS!)
  for (let i = 0; i < (handles.localizedSignTargets?.length || 0); i += 1) {
    const target = handles.localizedSignTargets[i];
    if (target?.signDef && target.updateText) {
      target.updateText(getLocalizedSignContent(target.signDef, lang));
    }
  }

  // 2. Redraw Control Room duty whiteboard, Switchgear A/B sticky notes & 3 wall stencils in-place
  if (typeof handles.refreshStorySignLanguage === 'function') {
    handles.refreshStorySignLanguage(lang);
  }

  // 3. Immediately refresh dynamic switchgear & blast-door status signs for instant menu/pause switching
  for (const key of ['A', 'B']) {
    const signObj = handles.dynamicSigns?.[key === 'A' ? 'breakerA' : 'breakerB'];
    if (signObj) {
      const isCut = Boolean(mission?.breakers?.[key]);
      signObj._lastCut = `${isCut}_${lang}`;
      signObj.updateText(getDynamicBreakerSignStyle(key, isCut, lang));
    }
  }
  const doorSign = handles.dynamicSigns?.doorStatus;
  if (doorSign) {
    const cutA = Boolean(mission?.breakers?.A);
    const cutB = Boolean(mission?.breakers?.B);
    const doorOpen = Boolean(mission?.doorOpen);
    const missing = mission ? mission.getMissingBreakers() : ['A', 'B'];
    doorSign._lastKey = `${cutA}_${cutB}_${lang}`;
    doorSign.updateText(getDynamicDoorSignStyle(doorOpen, missing, lang));
  }
  return true;
}

export function syncLevelVisuals(handles, mission, timeSeconds, departureProgress = 0, focusPos = null, dt = 0.016, frozen = false) {
  syncLevelSignLanguage(handles, mission);
  const curLang = getLang();
  const stormWind = getWindGust(timeSeconds);
  if (handles.damWindsock?.updateWindsock) {
    handles.damWindsock.updateWindsock(timeSeconds, stormWind.strength, Boolean(frozen));
  }
  // 1. Breaker A & B power state -> extinguish zone lights & volumetric cones, flip levers down,
  // animate physical 3D analog voltmeter/ammeter needles & gently sway hanging LOTO warning tags!
  for (const key of ['A', 'B']) {
    const isCut = mission.breakers[key];
    const lever = handles.breakerLevers[key];
    if (lever) {
      lever.pivot.rotation.z = isCut ? lever.facingSign * 0.56 : -lever.facingSign * 0.48;
    }
    const ledMat = handles.breakerLedMats[key];
    if (ledMat) {
      ledMat.color.setHex(isCut ? 0x69b695 : key === 'A' ? 0xeab547 : 0x52d2f0);
      ledMat.emissive.setHex(isCut ? 0x3b8c6a : key === 'A' ? 0xd99b26 : 0x26aad4);
      ledMat.emissiveIntensity = isCut ? 0.65 : 1.55;
    }
    if (handles.breakerDropProgress) {
      if (isCut) {
        handles.breakerDropProgress[key] = dt <= 0 ? 1.0 : Math.min(1.0, (handles.breakerDropProgress[key] || 0) + dt / 0.85);
      } else {
        handles.breakerDropProgress[key] = 0.0;
      }
    }
    const dropProg = handles.breakerDropProgress?.[key] || 0;
    const gauges = handles.breakerGauges?.[key];
    if (gauges && gauges.length > 0) {
      gauges[0].update(isCut ? 0.0 : 0.80, !isCut);
      if (gauges[1]) gauges[1].update(isCut ? 0.0 : 0.76, !isCut);
    }
    const needles = handles.breakerNeedles?.[key];
    if (needles && needles.length > 0) {
      for (const nObj of needles) {
        const angleRad = computeSwitchgearNeedleAngle(!isCut, timeSeconds + nObj.phaseOffset, dropProg, nObj.baseLoad);
        nObj.pivot.rotation.z = -Math.PI * 0.75 - angleRad;
      }
    }
    const lotoPivot = handles.breakerLotoPivots?.[key];
    if (lotoPivot) {
      const swayAmp = 0.04 + stormWind.strength * 0.095;
      lotoPivot.rotation.x = Math.sin(timeSeconds * 3.2 + (key === 'A' ? 0.4 : 2.1)) * swayAmp;
      lotoPivot.rotation.z = Math.cos(timeSeconds * 2.1 + (key === 'A' ? 1.2 : 3.5)) * swayAmp * 0.55;
    }
    // Distance-cull tiny 10cm switchgear needles, LOTO tag & placard when > 30m away (zero visual impact, saves spawn DCs!)
    const microCull = handles.breakerMicroCull?.[key];
    if (microCull && microCull.center) {
      const showMicro =
        !focusPos ||
        Math.hypot(focusPos.x - microCull.center.x, focusPos.z - microCull.center.z) < 30.0;
      for (let mi = 0; mi < microCull.objects.length; mi += 1) {
        microCull.objects[mi].visible = showMicro;
      }
    }
    const towerBeacon = handles.towerBeaconMats[key];
    if (towerBeacon) {
      towerBeacon.emissiveIntensity = isCut ? 0.15 : 2.0;
    }

    const groupKey = key === 'A' ? 'powerA' : 'powerB';
    for (const vl of handles.lightsByGroup[groupKey]) {
      if (vl.broken) {
        vl.intensity = 0;
        if (vl.cone) vl.cone.visible = false;
        continue;
      }
      vl.intensity = isCut ? 0 : vl.baseIntensity;
      if (vl.fixture) vl.fixture.setPowered(!isCut);
      if (vl.cone) vl.cone.visible = !isCut;
    }

    const signKey = key === 'A' ? 'breakerA' : 'breakerB';
    const signObj = handles.dynamicSigns[signKey];
    const cutLangKey = `${isCut}_${curLang}`;
    if (signObj && signObj._lastCut !== cutLangKey) {
      signObj._lastCut = cutLangKey;
      signObj.updateText(getDynamicBreakerSignStyle(key, isCut, curLang));
    }
    const zoneKey = key === 'A' ? 'zoneA' : 'zoneB';
    for (const mat of handles.powerZoneSignMats[zoneKey]) {
      mat.emissiveIntensity = isCut ? 0.42 : 0.92;
    }
  }

  // R20 Priority #0: Distance-cull sub-10cm distant solo gauges/labels (>36m away) with zero visual loss!
  if (handles.worklightLensMat) {
    const cutB = Boolean(mission.breakers.B), wm = WORKLIGHT_TRIPOD_MATERIAL_SPEC;
    handles.worklightLensMat.emissiveIntensity = cutB ? wm.lensCutEmissiveIntensity : wm.lensLiveEmissiveIntensity;
    handles.worklightLensMat.color.setHex(cutB ? wm.lensColor : wm.lensLiveColor);
  }
  if (handles.distantMicroCull) {
    for (let di = 0; di < handles.distantMicroCull.length; di += 1) {
      const dm = handles.distantMicroCull[di];
      if (dm?.obj) dm.obj.visible = !focusPos || Math.hypot(focusPos.x - dm.center.x, focusPos.z - dm.center.z) < dm.maxDist;
    }
  }

  // 1b. Update dying electric flicker on shot-out lamps & lower ambient room brightness when indoor lamps shatter!
  if (handles.paHornMap) {
    for (const pa of handles.paHornMap.values()) {
      pa.destroyed = false;
      const st = computePaHornState(pa);
      if (pa.hornPivot) pa.hornPivot.rotation.x = -st.pitchRad;
    }
  }
  if (handles.activeCo2Vents) {
    handles.activeCo2Vents.length = 0;
  }
  if (handles.co2Map) {
    for (const ce of handles.co2Map.values()) {
      const st = updateCo2ExtinguisherState(ce, dt);
      if (ce.cylPivot) {
        if (ce.ruptured) {
          const vib = st.active ? Math.sin(timeSeconds * 68 + ce.ventOrigin.x) * 0.018 * st.intensity : 0;
          ce.cylPivot.rotation.z = ce.tiltAngle + vib;
          ce.cylPivot.rotation.x = 0.045 + vib * 0.6;
        } else {
          ce.cylPivot.rotation.set(0, 0, 0);
        }
      }
      if (st.active && handles.activeCo2Vents) {
        handles.activeCo2Vents.push({
          id: ce.id,
          origin: ce.ventOrigin,
          dir: ce.ventDir,
          intensity: st.intensity,
        });
      }
    }
  }

  let brokenIndoorCount = 0;
  let nearbyIndoorBroken = false;
  if (handles.lightMap) {
    for (const entry of handles.lightMap.values()) {
      const vl = entry.vLight;
      if (!vl.broken) continue;
      if (entry.isIndoor) {
        brokenIndoorCount += 1;
        if (focusPos && Math.hypot(vl.x - focusPos.x, vl.z - focusPos.z) < 14.0) {
          nearbyIndoorBroken = true;
        }
      }
      if (vl.flickerTimer > 0) {
        vl.flickerTimer = Math.max(0, vl.flickerTimer - dt);
        const sparkOn = Math.sin(timeSeconds * 95 + vl.x) > 0.15 ? vl.flickerTimer / 0.24 : 0;
        vl.intensity = vl.baseIntensity * sparkOn * 0.85;
        if (entry.fixture) entry.fixture.setFlicker(sparkOn);
        if (entry.cone) entry.cone.visible = sparkOn > 0.3;
      } else {
        vl.intensity = 0;
        if (entry.fixture) entry.fixture.setFlicker(0);
        if (entry.cone) entry.cone.visible = false;
      }
    }
  }
  // Visibly darken ambient bounce when the player shoots out indoor lights (especially right inside Control Room / Tunnel!)
  if (handles.hemiLight) {
    const baseHemi = 1.38;
    const darken = nearbyIndoorBroken ? 0.56 : Math.min(0.28, brokenIndoorCount * 0.08);
    const targetHemi = Math.max(0.55, baseHemi * (1 - darken));
    handles.hemiLight.intensity += (targetHemi - handles.hemiLight.intensity) * Math.min(1, dt * 8);
  }
  // Sync shattered SCADA screen emissive glow (wild glitch flicker -> permanently blacked-out dead screen!)
  if (handles.screenMap) {
    for (const se of handles.screenMap.values()) {
      if (se.broken) {
        const gf = se.display.getGlitchFactor ? se.display.getGlitchFactor(timeSeconds) : 0;
        se.mat.emissiveIntensity = gf * (0.45 + 0.55 * Math.abs(Math.sin(timeSeconds * 55)));
      }
    }
  }

  // 2. R05 Pillar 2: Control Room watertight steel blast door unlock sequence (wheelSpin -> doggingRetract -> doorOpen)
  if (mission.doorOpen) {
    handles.doorUnlockElapsed = Math.min(3.0, (handles.doorUnlockElapsed || 0) + Math.max(0, dt));
  } else {
    handles.doorUnlockElapsed = 0;
  }
  const doorSeq = computeBlastDoorUnlockSequence(handles.doorUnlockElapsed);
  if (handles.blastDoor) {
    if (handles.blastDoor.wheelPivot) {
      handles.blastDoor.wheelPivot.rotation.z = -doorSeq.wheelAngleRad;
    }
    const retractDist = doorSeq.doggingRetract * 0.17;
    for (const bar of handles.blastDoor.doggingBars || []) {
      bar.group.position.set(-bar.dirX * retractDist, -bar.dirY * retractDist, 0);
    }
  }
  if (handles.controlDoorHingePivot) {
    // Swing pressure bulkhead door cleanly outward (-91.8 deg) on its 3 left barrel hinges —
    // eliminates roof, roof-sign, lintel & overhead actuator clipping!
    handles.controlDoorHingePivot.rotation.y = -doorSeq.doorLiftProgress * (Math.PI * 0.51);
  } else if (handles.controlDoorMesh && handles.controlDoorBasePos) {
    handles.controlDoorMesh.position.y = handles.controlDoorBasePos.y + doorSeq.doorLiftProgress * 3.1;
  }
  if (handles.controlDoorBeaconMat) {
    handles.controlDoorBeaconMat.color.setHex(mission.doorOpen ? 0x35e085 : 0xff3b3b);
    handles.controlDoorBeaconMat.emissive.setHex(mission.doorOpen ? 0x1fb865 : 0xff2222);
  }
  const doorSign = handles.dynamicSigns.doorStatus;
  if (doorSign) {
    const statusKey = `${mission.breakers.A}_${mission.breakers.B}_${curLang}`;
    if (doorSign._lastKey !== statusKey) {
      doorSign._lastKey = statusKey;
      doorSign.updateText(getDynamicDoorSignStyle(mission.doorOpen, mission.getMissingBreakers(), curLang));
    }
  }

  // 3. Orange recorder visibility & subtle idle animation + Sealed Control Room interior visibility optimization
  const showCtrlInterior = !focusPos || Boolean(mission.doorOpen) || isPositionInControlRoom(focusPos);
  if (handles.ctrlInteriorMeshes && handles.ctrlInteriorMeshes.length > 0) {
    for (let i = 0; i < handles.ctrlInteriorMeshes.length; i += 1) {
      handles.ctrlInteriorMeshes[i].visible = showCtrlInterior;
    }
  }
  if (handles.mimicBoard) {
    const mimicStatus = computeMimicBusStatus(mission.breakers.A, mission.breakers.B);
    handles.mimicBoard.display.update(mimicStatus);
    handles.mimicBoard.mat.emissiveIntensity =
      mimicStatus.turbinesOnline === 0 ? 0.52 : mimicStatus.turbinesOnline === 1 ? 0.72 : 0.88;
  }
  if (handles.gridScoreboard) {
    const sbState = handles.gridScoreboard.display.update(mission.breakers.A, mission.breakers.B);
    handles.gridScoreboard.mat.emissiveIntensity = sbState.emissiveIntensity;
  }
  if (handles.panalarmFaceMat) {
    const pm = SUBSTATION_FINIAL_PANALARM_MATERIAL_SPEC;
    const cutCount = (mission.breakers.A ? 1 : 0) + (mission.breakers.B ? 1 : 0);
    handles.panalarmFaceMat.emissiveIntensity = cutCount >= 2 ? pm.panalarmOffEmissive : cutCount === 1 ? pm.panalarmHalfEmissive : pm.panalarmLiveEmissive;
  }
  if (handles.ctrlTroffers) {
    const trState = computeTrofferBallastState(mission.breakers.A, mission.breakers.B, timeSeconds);
    handles.ctrlTroffers.steadyMat.emissiveIntensity = trState.steadyIntensity;
    handles.ctrlTroffers.steadyMat.color.setHex(trState.powered ? 0xdceeff : 0x8aa2b8);
    handles.ctrlTroffers.flickerMat.emissiveIntensity = trState.flickerIntensity;
    handles.ctrlTroffers.flickerMat.color.setHex(trState.flickerIntensity > 0.08 ? 0xdceeff : 0x26303a);
  }
  if (handles.stationClock) {
    const totalSec = 2 * 3600 + 17 * 60 + Math.max(0, timeSeconds);
    const secStep = Math.floor(totalSec) % 60;
    const minFrac = (totalSec / 60) % 60;
    const hrFrac = (totalSec / 3600) % 12;
    handles.stationClock.secondPivot.rotation.z = -(secStep / 60) * Math.PI * 2;
    handles.stationClock.minutePivot.rotation.z = -(minFrac / 60) * Math.PI * 2;
    handles.stationClock.hourPivot.rotation.z = -(hrFrac / 12) * Math.PI * 2;
  }
  if (handles.recorderObj) {
    const umb = computeRecorderUmbilicalState(mission.recorderTaken);
    handles.recorderObj.root.visible = showCtrlInterior;
    handles.recorderObj.group.visible = showCtrlInterior && umb.recorderVisible;
    handles.recorderObj.attachedCable.visible = showCtrlInterior && umb.attachedCableVisible;
    handles.recorderObj.slumpedCable.visible = showCtrlInterior && umb.slumpedCableVisible;
    if (handles.recorderObj.amberLedMat && umb.recorderVisible) {
      handles.recorderObj.amberLedMat.emissiveIntensity = 1.45 + 0.85 * (0.5 + 0.5 * Math.sin(timeSeconds * 4.5));
    }
  } else if (handles.recorderGroup) {
    handles.recorderGroup.visible = showCtrlInterior && !mission.recorderTaken;
  }

  // 4. Rotating volumetric warning beacon & R16 SOS Call-Box amber beacon gentle pulse (static warm glow when frozen!)
  for (const beacon of handles.rotatingBeacons) {
    beacon.rotation.y = timeSeconds * (mission.alarmActive ? 5.2 : 1.9);
  }
  if (handles.sosBeaconMat) {
    handles.sosBeaconMat.emissiveIntensity = computeFloodSirenBeaconIntensity(timeSeconds, dt);
  } else if (handles.damSirenBeaconMat) {
    handles.damSirenBeaconMat.emissiveIntensity = computeFloodSirenBeaconIntensity(timeSeconds, dt);
  }

  // 5. Spinning gantry cable pulley wheels when winch is active or departing
  if (mission.winchStarted || departureProgress > 0) {
    for (const wheel of handles.pulleyWheels) {
      wheel.rotation.x = timeSeconds * (departureProgress > 0 ? 7.5 : 3.2);
    }
  }

  // 6. Alarm red pulsing lights + Dynamic 8-slot Hardware PointLight Pool Assignment!
  const alarmPulse = mission.alarmActive ? (0.5 + 0.5 * Math.sin(timeSeconds * 7.5)) * 34 : 0;
  for (const al of handles.alarmLights) {
    al.intensity = alarmPulse;
  }

  if (handles.pointLightPool && handles.virtualLights) {
    const fx = focusPos ? focusPos.x : 0;
    const fy = focusPos ? focusPos.y : 4;
    const fz = focusPos ? focusPos.z : 10;
    // Score active virtual lights by intensity / (distanceSq + 36) so the 8 visually dominant lights bind to GPU slots!
    const candidates = [];
    for (let i = 0; i < handles.virtualLights.length; i += 1) {
      const vl = handles.virtualLights[i];
      if (vl.intensity <= 0.05) continue;
      const dx = vl.x - fx;
      const dy = vl.y - fy;
      const dz = vl.z - fz;
      const d2 = dx * dx + dy * dy + dz * dz;
      const maxD = vl.distance + 18;
      if (d2 > maxD * maxD) continue;
      const score = vl.intensity / (d2 + 36);
      candidates.push({ vl, score });
    }
    candidates.sort((a, b) => b.score - a.score);
    for (let i = 0; i < handles.pointLightPool.length; i += 1) {
      const slot = handles.pointLightPool[i];
      if (i < candidates.length) {
        const vl = candidates[i].vl;
        slot.position.set(vl.x, vl.y, vl.z);
        slot.color.setHex(vl.color);
        slot.intensity = vl.intensity;
        slot.distance = vl.distance;
      } else {
        slot.intensity = 0;
      }
    }
  }

  // 7. Rain-rippled water shaders, concrete puddle ripples, dam waterfalls, live SCADA, strobes & lightning
  const lightning = computeStormLightning(timeSeconds);
  if (handles.wetFloorUniforms) {
    handles.wetFloorUniforms.uRainTime.value = timeSeconds;
    handles.wetFloorUniforms.uAlarmLevel.value = mission.alarmActive ? 1.0 : 0.0;
    if (handles.wetFloorUniforms.uLightning) {
      handles.wetFloorUniforms.uLightning.value = lightning;
    }
  }
  for (const ws of handles.waterSurfaces) {
    ws.update(timeSeconds, mission);
  }
  if (handles.damWaterfalls) {
    handles.damWaterfalls.update(timeSeconds, stormWind, lightning);
  }
  if (handles.mistLayers) {
    handles.mistLayers.update(timeSeconds, stormWind);
  }
  // R12 Pillar 1: Deterministic Dam Crest 3-cup anemometer rotation, wind-direction vane & RTU amber telemetry LED!
  if (handles.weatherStations && handles.weatherStations.length > 0) {
    const metPose = computeAnemometerPose(stormWind, timeSeconds);
    for (const ws of handles.weatherStations) {
      const showMetDyn = !focusPos || Math.hypot(focusPos.x - ws.pos.x, focusPos.z - ws.pos.z) < 48.0;
      if (ws.dynAnchor) ws.dynAnchor.visible = showMetDyn;
      if (showMetDyn) {
        if (ws.anemometerPivot) ws.anemometerPivot.rotation.y = metPose.cupAngleRad;
        if (ws.vanePivot) ws.vanePivot.rotation.y = metPose.vaneYawRad - ws.baseRotY;
        if (ws.ledMat) ws.ledMat.emissiveIntensity = metPose.ledBlinkOn ? 1.85 : 0.12;
      }
    }
  }
  // R13 Pillar 1: Outdoor IP66 PA paging horn tilt pivots + distance culling for lean spawn DCs!
  if (handles.paHornMap) {
    for (const pa of handles.paHornMap.values()) {
      const st = computePaHornState(pa);
      if (pa.hornPivot) pa.hornPivot.rotation.x = -st.pitchRad;
      if (pa.dynAnchor) {
        pa.dynAnchor.visible =
          !focusPos || Math.hypot(focusPos.x - pa.wallPos.x, focusPos.z - pa.wallPos.z) < 42.0;
      }
    }
  }
  // R11 Pillar 1: Deterministic outdoor IP66 CCTV pan/droop/IR LED updates + SCADA CAM-03 live coupling!
  if (handles.cctvMap) {
    for (const cc of handles.cctvMap.values()) {
      const st = computeCctvCameraState(cc, timeSeconds);
      if (cc.panPivot) cc.panPivot.rotation.y = st.panRad;
      if (cc.tiltPivot) cc.tiltPivot.rotation.x = -st.pitchRad;
      const nearDetail = !focusPos || !cc.worldHeadPos || Math.hypot(focusPos.x - cc.worldHeadPos.x, focusPos.z - cc.worldHeadPos.z) < 42.0;
      if (cc.faceplateMesh) cc.faceplateMesh.visible = !st.destroyed && nearDetail;
      if (cc.irLedGroup) cc.irLedGroup.visible = nearDetail;
      if (cc.irLedMat) {
        cc.irLedMat.emissiveIntensity = st.destroyed ? 0 : st.statusLedIntensity;
        cc.irLedMat.color.setHex(st.destroyed ? 0x161a20 : 0x641014);
      }
    }
  }
  const cctvFeedStatus = getCctvFeedStatus(handles.cctvMap);
  for (const disp of handles.scadaDisplays) {
    disp.update(timeSeconds, mission, cctvFeedStatus);
  }
  const strobeOn = (timeSeconds % 1.8) < 0.22;
  for (const st of handles.strobeMeshes) {
    st.visible = strobeOn;
  }
  if (handles.moonLight) {
    handles.moonLight.intensity = 1.55 + lightning * 1.15;
  }
  // R05 Fix: Subtle warm occupied Control Room interior ambient glow behind rain-streaked windows while Power A or B is ON!
  const targetWindowPower =
    mission.breakers.A && mission.breakers.B ? 0.08 : mission.breakers.A || mission.breakers.B ? 0.58 : 1.0;
  if (handles._windowPowerGlow === null || dt <= 0) {
    handles._windowPowerGlow = targetWindowPower;
  } else {
    handles._windowPowerGlow += (targetWindowPower - handles._windowPowerGlow) * Math.min(1, dt * 2.4);
  }
  if (handles.ctrlWindowCavityMat) {
    handles.ctrlWindowCavityMat.emissiveIntensity = 0.04 + handles._windowPowerGlow * 0.42;
  }
  if (handles.rainGlassMats) {
    for (const gm of handles.rainGlassMats) {
      gm.uniforms.uTime.value = timeSeconds;
      if (gm.uniforms.uLightning) gm.uniforms.uLightning.value = lightning;
    }
  }
  if (handles.ctrlRainGlassMats) {
    for (const gm of handles.ctrlRainGlassMats) {
      if (gm.uniforms?.uPowerGlow) {
        gm.uniforms.uPowerGlow.value = handles._windowPowerGlow;
      }
    }
  }
  if (handles.mountains) {
    handles.mountains.update(timeSeconds, lightning);
  }
  if (handles.livingWorld) {
    handles.livingWorld.update(dt, timeSeconds, mission, focusPos, lightning);
  }

  // 8. Cable car winch LED & departure motion along overhead cables
  if (handles.winchLedMat) {
    if (mission.winchStarted) {
      const pulse = 0.7 + 0.8 * (0.5 + 0.5 * Math.sin(timeSeconds * 9.0));
      handles.winchLedMat.color.setHex(0x4dff9b);
      handles.winchLedMat.emissive.setHex(0x1ed760);
      handles.winchLedMat.emissiveIntensity = pulse;
    } else {
      handles.winchLedMat.color.setHex(0xffb703);
      handles.winchLedMat.emissive.setHex(0xff9900);
      handles.winchLedMat.emissiveIntensity = 1.4;
    }
  }

  if (handles.cableCarGroup) {
    const ease = departureProgress * departureProgress;
    const carZ = handles.cableCarOrigin.z - ease * 36.0;
    const trackDeltaY = getCableCarTrackY(carZ) - getCableCarTrackY(handles.cableCarOrigin.z);
    handles.cableCarGroup.position.set(
      handles.cableCarOrigin.x,
      handles.cableCarOrigin.y + trackDeltaY,
      carZ
    );
  }
}

// Applies real ballistic damage to interactive lamps (glass shatters, sparks fly, area darkens!) and SCADA monitors (glitches & blacks out!).
export function damageDestructibleProp(handles, meta, hitPoint, timeSeconds = 0) {
  if (!handles || !meta?.destructible) return { shattered: false };

  if (meta.destructible === 'light' && handles.lightMap) {
    const entry = handles.lightMap.get(meta.lightId);
    if (!entry || entry.vLight.broken) return { shattered: false, alreadyBroken: true, type: 'light' };
    entry.vLight.broken = true;
    entry.vLight.flickerTimer = 0.24;
    entry.vLight.intensity = entry.vLight.baseIntensity * 0.7;
    if (entry.fixture) entry.fixture.setBroken(true, 1.0);
    if (entry.cone) entry.cone.visible = false;
    return {
      shattered: true,
      type: 'light',
      pos: { x: entry.vLight.x, y: entry.vLight.y - 0.04, z: entry.vLight.z },
    };
  }

  if (meta.destructible === 'screen' && handles.screenMap) {
    const se = handles.screenMap.get(meta.screenId);
    if (!se || se.broken) return { shattered: false, alreadyBroken: true, type: 'screen' };
    se.broken = true;
    const u = meta.bounds ? (hitPoint.x - meta.bounds.minX) / Math.max(0.05, meta.bounds.maxX - meta.bounds.minX) : 0.5;
    const v = meta.bounds ? 1 - (hitPoint.y - meta.bounds.minY) / Math.max(0.05, meta.bounds.maxY - meta.bounds.minY) : 0.5;
    se.display.shatter(timeSeconds, u, v);
    se.mat.emissiveIntensity = 0.85;
    return {
      shattered: true,
      type: 'screen',
      pos: { ...hitPoint },
    };
  }

  if (meta.destructible === 'window' && handles.windowMap) {
    const we = handles.windowMap.get(meta.windowId);
    if (!we) return { shattered: false };
    if (we.damageStage >= 2) {
      return { shattered: false, alreadyBroken: true, damageStage: 2, type: 'window', windowId: meta.windowId };
    }
    if (we.damageStage === 0) {
      we.damageStage = 1;
      const u = meta.bounds
        ? Math.max(0.12, Math.min(0.88, (hitPoint.x - meta.bounds.minX) / Math.max(0.05, meta.bounds.maxX - meta.bounds.minX)))
        : 0.5;
      const v = meta.bounds
        ? Math.max(0.16, Math.min(0.84, (hitPoint.y - meta.bounds.minY) / Math.max(0.05, meta.bounds.maxY - meta.bounds.minY)))
        : 0.5;
      if (we.mat?.uniforms?.uDamage) we.mat.uniforms.uDamage.value = 1.0;
      if (we.mat?.uniforms?.uCrackCenter?.value?.set) we.mat.uniforms.uCrackCenter.value.set(u, v);
      return {
        shattered: false,
        cracked: true,
        damageStage: 1,
        type: 'window',
        windowId: meta.windowId,
        pos: { ...hitPoint },
      };
    }
    // 2nd shot blows out the glass pane completely, exposing jagged perimeter glass shards!
    we.damageStage = 2;
    if (we.mat?.uniforms?.uDamage) we.mat.uniforms.uDamage.value = 2.0;
    if (we.paneMesh) we.paneMesh.visible = false;
    if (we.shardGroup) we.shardGroup.visible = true;
    return {
      shattered: true,
      cracked: false,
      damageStage: 2,
      type: 'window',
      windowId: meta.windowId,
      pos: { ...hitPoint },
    };
  }

  if (meta.destructible === 'mug' && handles.mugMap) {
    const me = handles.mugMap.get(meta.mugId);
    if (!me) return { shattered: false };
    if (me.broken) {
      return { shattered: false, alreadyBroken: true, type: 'mug', mugId: meta.mugId };
    }
    me.broken = true;
    if (me.intactGroup) me.intactGroup.visible = false;
    if (me.shatteredGroup) me.shatteredGroup.visible = true;
    return {
      shattered: true,
      type: 'mug',
      mugId: meta.mugId,
      pos: { ...hitPoint },
    };
  }

  if (meta.destructible === 'co2_extinguisher' && handles.co2Map) {
    const ce = handles.co2Map.get(meta.co2Id);
    if (!ce) return { ruptured: false, shattered: false };
    ce.hitCount = (ce.hitCount || 0) + 1;
    if (ce.ruptured) {
      return {
        ruptured: false,
        alreadyRuptured: true,
        alreadyBroken: true,
        type: 'co2_extinguisher',
        co2Id: meta.co2Id,
        pos: { ...hitPoint },
      };
    }
    ce.ruptured = true;
    ce.ventTimer = CO2_VENT_DURATION;
    ce.ventProgress = 0;
    ce.tiltAngle = 0.14;
    if (ce.cylPivot) {
      ce.cylPivot.rotation.z = ce.tiltAngle;
      ce.cylPivot.rotation.x = 0.045;
    }
    if (ce.dentMesh) ce.dentMesh.visible = true;
    return {
      ruptured: true,
      alreadyRuptured: false,
      shattered: false,
      type: 'co2_extinguisher',
      co2Id: meta.co2Id,
      pos: ce.ventOrigin ? { ...ce.ventOrigin } : { ...hitPoint },
      ventDir: ce.ventDir ? { ...ce.ventDir } : { x: 0, y: 0.3, z: 1 },
    };
  }

  if (meta.destructible === 'cctv_camera' && handles.cctvMap) {
    const cc = handles.cctvMap.get(meta.cctvId);
    if (!cc) return { destroyed: false, shattered: false };
    if (cc.destroyed) {
      return {
        destroyed: false,
        shattered: false,
        alreadyBroken: true,
        type: 'cctv_camera',
        cctvId: meta.cctvId,
        pos: { ...hitPoint },
      };
    }
    const prevState = computeCctvCameraState(cc, timeSeconds);
    cc.frozenPanRad = prevState.panRad;
    cc.destroyed = true;
    const nextState = computeCctvCameraState(cc, timeSeconds);
    if (cc.panPivot) cc.panPivot.rotation.y = nextState.panRad;
    if (cc.tiltPivot) cc.tiltPivot.rotation.x = -nextState.pitchRad;
    if (cc.faceplateMesh) cc.faceplateMesh.visible = false;
    if (cc.irLedMat) {
      cc.irLedMat.emissiveIntensity = 0;
      cc.irLedMat.color.setHex(0x161a20);
    }
    const feedStatus = getCctvFeedStatus(handles.cctvMap);
    if (handles.scadaDisplays) {
      for (const disp of handles.scadaDisplays) {
        disp.update(timeSeconds, null, feedStatus);
      }
    }
    return {
      destroyed: true,
      shattered: true,
      alreadyBroken: false,
      type: 'cctv_camera',
      cctvId: meta.cctvId,
      feedStatus,
      pos: cc.worldHeadPos ? { ...cc.worldHeadPos } : { ...hitPoint },
    };
  }

  if (meta.destructible === 'pa_horn' && handles.paHornMap) {
    const pa = handles.paHornMap.get(meta.paId);
    if (!pa) return { destroyed: false, shattered: false };
    if (pa.destroyed) {
      return {
        destroyed: false,
        shattered: false,
        alreadyBroken: true,
        type: 'pa_horn',
        paId: meta.paId,
        paAlarmGain: computePaAlarmGain(handles.paHornMap),
        pos: { ...hitPoint },
      };
    }
    pa.destroyed = true;
    const st = computePaHornState(pa);
    if (pa.hornPivot) pa.hornPivot.rotation.x = -st.pitchRad;
    return {
      destroyed: true,
      shattered: false,
      alreadyBroken: false,
      type: 'pa_horn',
      paId: meta.paId,
      state: st,
      paAlarmGain: computePaAlarmGain(handles.paHornMap),
      pos: pa.worldHeadPos ? { ...pa.worldHeadPos } : { ...hitPoint },
    };
  }

  return { shattered: false };
}

// Queries current ballistic damage status of Control Room observation windows for indoor storm acoustics.
export function getControlRoomWindowStatus(handles) {
  if (!handles?.windowMap) {
    return { brokenCount: 0, crackedCount: 0, intactCount: 2, totalCount: 2 };
  }
  let brokenCount = 0;
  let crackedCount = 0;
  let intactCount = 0;
  let totalCount = 0;
  for (const we of handles.windowMap.values()) {
    totalCount += 1;
    if (we.damageStage >= 2) brokenCount += 1;
    else if (we.damageStage === 1) crackedCount += 1;
    else intactCount += 1;
  }
  return { brokenCount, crackedCount, intactCount, totalCount: Math.max(1, totalCount) };
}

// Restores all shot-out lamps, shattered SCADA screens & control-room windows cleanly on mission restart (zero leaked state!).
export function resetDestructibleProps(handles) {
  if (!handles) return;
  handles.doorUnlockElapsed = 0;
  handles._windowPowerGlow = null;
  if (handles.lightMap) {
    for (const entry of handles.lightMap.values()) {
      entry.vLight.broken = false;
      entry.vLight.flickerTimer = 0;
      entry.vLight.intensity = entry.vLight.baseIntensity;
      if (entry.fixture) {
        entry.fixture.setBroken(false, 0);
        entry.fixture.setPowered(true);
      }
      if (entry.cone) entry.cone.visible = true;
    }
  }
  if (handles.hemiLight) {
    handles.hemiLight.intensity = 1.38;
  }
  if (handles.screenMap) {
    for (const se of handles.screenMap.values()) {
      se.broken = false;
      se.display.reset();
      se.mat.emissiveIntensity = 0.95;
    }
  }
  if (handles.windowMap) {
    for (const we of handles.windowMap.values()) {
      we.damageStage = 0;
      if (we.mat?.uniforms?.uDamage) we.mat.uniforms.uDamage.value = 0.0;
      if (we.mat?.uniforms?.uCrackCenter?.value?.set) we.mat.uniforms.uCrackCenter.value.set(0.5, 0.5);
      if (we.paneMesh) we.paneMesh.visible = true;
      if (we.shardGroup) we.shardGroup.visible = false;
    }
  }
  if (handles.mugMap) {
    for (const me of handles.mugMap.values()) {
      me.broken = false;
      if (me.intactGroup) me.intactGroup.visible = true;
      if (me.shatteredGroup) me.shatteredGroup.visible = false;
    }
  }
  if (handles.co2Map) {
    for (const ce of handles.co2Map.values()) {
      ce.ruptured = false;
      ce.ventTimer = 0;
      ce.ventProgress = 0;
      ce.tiltAngle = 0;
      ce.hitCount = 0;
      if (ce.cylPivot) ce.cylPivot.rotation.set(0, 0, 0);
      if (ce.dentMesh) ce.dentMesh.visible = false;
    }
  }
  if (handles.cctvMap) {
    for (const cc of handles.cctvMap.values()) {
      cc.destroyed = false;
      cc.frozenPanRad = cc.baseYaw;
      const st = computeCctvCameraState(cc, 0);
      if (cc.panPivot) cc.panPivot.rotation.y = st.panRad;
      if (cc.tiltPivot) cc.tiltPivot.rotation.x = -st.pitchRad;
      if (cc.faceplateMesh) cc.faceplateMesh.visible = true;
      if (cc.irLedMat) {
        cc.irLedMat.emissiveIntensity = st.statusLedIntensity;
        cc.irLedMat.color.setHex(0x641014);
      }
    }
  }
  if (handles.paHornMap) {
    for (const pa of handles.paHornMap.values()) {
      pa.destroyed = false;
      const st = computePaHornState(pa);
      if (pa.hornPivot) pa.hornPivot.rotation.x = -st.pitchRad;
    }
  }
  if (handles.activeCo2Vents) {
    handles.activeCo2Vents.length = 0;
  }
}
