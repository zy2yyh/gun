// M1.4 Spatial & Dynamic Procedural Web Audio Soundscape Engine (Zero external audio assets!)
// Features:
// - Continuous spatialized facility loops: Rain (muffled indoors vs crisp outdoors), Transformer A 110kV hum
//   & Pump B mechanical thrum (both smoothly spool down & stop on power cut!), Dam Spillway roar, Wind gusts, Control Room fan
// - Speed-of-sound distant thunder delay (~2.1s after each storm lightning flash!)
// - Procedural ConvolverNode indoor slap-back echo for gunfire in Spawn Tunnel & Control Room
// - Wall-occluded low-pass enemy gunshots with distance attenuation
// - Surface-aware footsteps (concrete / wet puddle / metal trestle / water), multi-material bullet impacts,
//   brass shell bounce clinks, dual reload audio (partial vs empty bolt rack), and post-sprint exertion breathing!

import { getWindGust, computeTrofferBallastState } from '../level/livingWorld.js';
import { computeStormLightning } from '../render/weatherFx.js';
import { computePaAlarmGain, FLOODLIGHT_MAST_PLACEMENTS, SPILLWAY_HPU_SPEC, SUBSTATION_BUSBAR_PORTAL_SPEC, STOPLOG_BEAM_STACK_SPEC, SPILLWAY_PIER_ARMOR_SPEC, NEMA_RELAY_CABINET_SPEC, CURB_CATCH_BASIN_SPECS, ALARM_PRINTER_SPEC, PUMP_MONORAIL_HOIST_SPEC, DAM_FLOOD_SIREN_MAST_SPEC, TUNNEL_BLAST_VENT_SPECS, PLAZA_SECURITY_GATE_SPEC, YARD_HYDRANT_SPECS, SPILLWAY_RADAR_BOOM_SPEC, SUBSTATION_CT_CVT_SPEC, CTRL_KEY_TIMECLOCK_SPECS, PUMP_DUPLEX_STRAINER_SPEC, CABLECAR_BOARDING_SAFETY_SPEC, CTRL_GRID_SCOREBOARD_SPEC, DAM_SAFETY_CHAIN_SPEC, TRANSFORMER_DELUGE_RING_SPEC, PUMP_AIR_RECEIVER_SPEC, CTRL_ALARM_BELL_SPEC, DAM_DAVIT_CRANE_SPEC, DAM_WINDSOCK_MAST_SPEC, TUNNEL_EXPANSION_JOINT_SPEC, HOT_STICK_RACK_SPEC, PUMP_TRIPOD_WORKLIGHT_SPEC, CTRL_CORNERSTONE_PLAQUE_SPEC, PUMP_OILY_WASTE_CAN_SPEC, SUBSTATION_GROUND_PIT_SPEC, CTRL_DISPATCH_PHONE_SPEC, CTRL_FDC_SIAMESE_SPEC, PLAZA_AFRAME_SIGN_SPEC, ZONE_A_OIL_WEIR_SPEC, CTRL_KNOX_BOX_SPEC, DAM_SPILLWAY_RAIL_TAG_SPEC, SUBSTATION_LIGHTNING_FINIAL_SPEC, CTRL_PANALARM_POD_SPEC, ZONE_B_PUMP_SAMPLER_STENCIL_SPEC, CTRL_BLUEPRINT_ROSTER_SPEC, PLAZA_STORM_MANHOLE_SPEC, CABLE_CAR_INTERIOR_SAFETY_SPEC, TUNNEL_BULKHEAD_SEEPAGE_SPEC, ZONE_A_CABLE_MARKER_SPEC } from '../level/levelProps.js';
import { CONTROL_ROOM_STRIP_CHART_SPECS } from '../level/storyProps.js';
import { t } from '../i18n/i18n.js';

export { computePaAlarmGain };

function dist3(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

// Pure deterministic indoor/outdoor & Control Room broken-window storm acoustic openness model.
// - Outdoors: full storm openness (1.0), crisp 3600Hz rain & strong canyon wind, zero indoor glass patter.
// - Control Room intact windows: muffled ~480Hz storm (0.0 openness) + delicate rain-on-glass patter.
// - Control Room with >= 1 shattered window: acoustic low-pass immediately opens (0.68 -> 0.94),
//   letting crisp rain & howling wind rush indoors while glass patter drops proportionally!
export function computeControlRoomAcousticOpenness({
  isIndoors = false,
  inControlRoom = false,
  brokenWindowCount = 0,
  crackedWindowCount = 0,
  totalWindowCount = 2,
} = {}) {
  if (!isIndoors) {
    return {
      openness: 1.0,
      rainCutoffHz: 3600,
      rainGain: 0.072,
      windScale: 1.0,
      glassPatterGain: 0.0,
      thunderCutoffHz: 155,
      thunderGain: 0.24,
    };
  }

  if (!inControlRoom) {
    return {
      openness: 0.0,
      rainCutoffHz: 520,
      rainGain: 0.032,
      windScale: 0.22,
      glassPatterGain: 0.0,
      thunderCutoffHz: 95,
      thunderGain: 0.14,
    };
  }

  const total = Math.max(1, totalWindowCount);
  const broken = Math.max(0, Math.min(total, brokenWindowCount));
  const cracked = Math.max(0, Math.min(total - broken, crackedWindowCount));
  const intactRatio = Math.max(0, (total - broken) / total);

  let openness = 0.0;
  if (broken === 0) {
    openness = Math.min(0.18, (cracked / total) * 0.14);
  } else if (total === 1) {
    openness = 0.92;
  } else {
    openness = Math.min(0.94, 0.68 + ((broken - 1) / (total - 1)) * 0.26 + (cracked / total) * 0.06);
  }

  return {
    openness: Number(openness.toFixed(4)),
    rainCutoffHz: Math.round(480 + openness * (3600 - 480)),
    rainGain: Number((0.028 + openness * (0.072 - 0.028)).toFixed(4)),
    windScale: Number((0.18 + openness * (1.0 - 0.18)).toFixed(4)),
    glassPatterGain: Number((intactRatio * 0.038 * (1 - (cracked / total) * 0.15)).toFixed(4)),
    thunderCutoffHz: Math.round(92 + openness * (155 - 92)),
    thunderGain: Number((0.135 + openness * (0.24 - 0.135)).toFixed(4)),
  };
}

// Pure deterministic subterranean hydroelectric turbine generator hum gain model:
// - Grounded low-frequency 50Hz + 100Hz + bearing-whine drone strongest indoors (Control Room / Pump House), attenuated outdoors.
// - Cutting Zone A (or B) drops one turbine bank (~0.55x gain); cutting BOTH A & B drops to 0.0 dark-facility silence!
export function computeTurbineHumGain(isIndoors = false, powerACut = false, powerBCut = false) {
  const cutA = Boolean(powerACut);
  const cutB = Boolean(powerBCut);
  if (cutA && cutB) return 0.0;
  const baseGain = isIndoors ? 0.068 : 0.014;
  const bankFactor = cutA || cutB ? 0.55 : 1.0;
  return Number((baseGain * bankFactor).toFixed(4));
}

// Pure deterministic metallic rain-tapping ambience gain when standing directly beneath
// outdoor sheet-metal roof overhangs (Zone B pump shelter canopy & Dam Crest cable-car roof).
export function computeMetalCanopyRainGain(underMetalCanopy = false, windStrength = 0.5) {
  if (!underMetalCanopy) return 0.0;
  const w = Math.max(0, Math.min(1, Number(windStrength) || 0));
  return Number((0.024 + w * 0.014).toFixed(4));
}

// Pure deterministic R06 high-altitude aeolian wind-singing gain across tensioned steel tramway cables
// when standing on the exposed 1,472m Dam Crest deck (y >= 9.5, outdoors)!
export function computeCableWindSingGain(playerY = 0, windStrength = 0.5, isIndoors = false) {
  if (isIndoors || !Number.isFinite(playerY) || playerY < 9.5) return 0.0;
  const w = Math.max(0, Math.min(1, Number(windStrength) || 0));
  const elevBlend = Math.min(1, (playerY - 9.5) / 0.5);
  return Number(((0.013 + w * 0.021) * (0.45 + 0.55 * elevBlend)).toFixed(4));
}

// Pure deterministic R08 indoor micro-ambience gating helper:
// Control Room mimic-board relay clicks fire ONLY inside a powered Control Room (stops when both Power A & B are cut!).
// Steam-pipe aluminum cladding thermal expansion ticks fire ONLY inside the Zone B Pump House!
export function shouldPlayAmbientMicroCue({
  inControlRoom = false,
  inPumpHouse = false,
  powerACut = false,
  powerBCut = false,
} = {}) {
  return {
    controlRoomRelayActive: Boolean(inControlRoom) && !(Boolean(powerACut) && Boolean(powerBCut)),
    pumpPipeTickActive: Boolean(inPumpHouse),
  };
}

// Cast-iron slotted floor drainage trench segments (Spawn Tunnel x=±2.85, Courtyard perimeter z=-8.75)
export const DRAINAGE_TRENCH_SEGMENTS = [
  { x1: -2.85, z1: 45.25, x2: -2.85, z2: 52.60, y: 0.0 },
  { x1: 2.85, z1: 45.25, x2: 2.85, z2: 52.60, y: 0.0 },
  { x1: -19.0, z1: -8.75, x2: -4.0, z2: -8.75, y: 4.0 },
  { x1: 4.0, z1: -8.75, x2: 19.0, z2: -8.75, y: 4.0 },
];

// Pure deterministic R09 rainwater-into-drainage-trench trickle gain solver:
// Peaks (~0.036) near Spawn Tunnel & courtyard perimeter trench grates and decays smoothly to 0.0 by 7.5m!
export function computeDrainageTrickleGain(playerPos) {
  if (!playerPos || !Number.isFinite(playerPos.x) || !Number.isFinite(playerPos.z)) return 0.0;
  const py = Number.isFinite(playerPos.y) ? playerPos.y : 0.0;
  let minDist = Infinity;
  for (let i = 0; i < DRAINAGE_TRENCH_SEGMENTS.length; i += 1) {
    const s = DRAINAGE_TRENCH_SEGMENTS[i];
    const dx = s.x2 - s.x1;
    const dz = s.z2 - s.z1;
    const lenSq = dx * dx + dz * dz;
    const t =
      lenSq > 1e-6
        ? Math.max(0, Math.min(1, ((playerPos.x - s.x1) * dx + (playerPos.z - s.z1) * dz) / lenSq))
        : 0;
    const cx = s.x1 + t * dx;
    const cz = s.z1 + t * dz;
    const d = Math.hypot(playerPos.x - cx, (py - s.y) * 1.4, playerPos.z - cz);
    if (d < minDist) minDist = d;
  }
  const maxRange = 7.5;
  if (minDist >= maxRange) return 0.0;
  const norm = Math.max(0, 1 - Math.max(0, minDist - 0.65) / (maxRange - 0.65));
  return Number((0.036 * norm * norm).toFixed(4));
}

// Dam Crest radial sluice-gate wire-rope hoist gantries (x = ±29.5, y = 10.0, z = -52.25)
export const DAM_SLUICE_HOIST_POSITIONS = [
  { x: -29.5, y: 10.0, z: -52.25 },
  { x: 29.5, y: 10.0, z: -52.25 },
];

// Pure deterministic R10 Dam Crest spillway sluice-gate deep hydraulic structural rumble gain solver:
// Activates outdoors near the radial gate hoists (?cam=damHoist zone, y >= 8.0, within 24m) and decays cleanly to 0!
export function computeSluiceGateRumbleGain(playerPos, isIndoors = false) {
  if (isIndoors || !playerPos || !Number.isFinite(playerPos.x) || !Number.isFinite(playerPos.z)) return 0.0;
  const py = Number.isFinite(playerPos.y) ? playerPos.y : 0.0;
  if (py < 8.0) return 0.0;
  let minDist = Infinity;
  for (let i = 0; i < DAM_SLUICE_HOIST_POSITIONS.length; i += 1) {
    const h = DAM_SLUICE_HOIST_POSITIONS[i];
    const d = Math.hypot(playerPos.x - h.x, (py - h.y) * 1.2, playerPos.z - h.z);
    if (d < minDist) minDist = d;
  }
  const maxRange = 24.0;
  if (minDist >= maxRange) return 0.0;
  const norm = Math.max(0, 1 - Math.max(0, minDist - 4.0) / (maxRange - 4.0));
  return Number((0.044 * norm * norm).toFixed(4));
}

// Zone A 110kV outdoor oil-filled power transformer ceramic insulator bushing positions
export const ZONE_A_HV_TRANSFORMER_POSITIONS = [
  { x: -52.5, y: 5.7, z: 10.75 },
  { x: -41.5, y: 5.6, z: 11.25 },
  { x: -52.0, y: 5.7, z: -3.75 },
];

// Pure deterministic R11 rain-on-110kV high-voltage insulator corona crackle/sizzle gain solver:
// Ultra-subtle outdoor electrostatic hiss near Zone A transformers while Power A is live;
// cuts SILENTLY to 0.0 the moment Power A breaker is thrown!
export function computeHvCoronaGain(playerPos, powerACut = false, isIndoors = false) {
  if (powerACut || isIndoors || !playerPos || !Number.isFinite(playerPos.x) || !Number.isFinite(playerPos.z)) {
    return 0.0;
  }
  const py = Number.isFinite(playerPos.y) ? playerPos.y : 0.0;
  let minDist = Infinity;
  for (let i = 0; i < ZONE_A_HV_TRANSFORMER_POSITIONS.length; i += 1) {
    const t = ZONE_A_HV_TRANSFORMER_POSITIONS[i];
    const d = Math.hypot(playerPos.x - t.x, (py - t.y) * 1.15, playerPos.z - t.z);
    if (d < minDist) minDist = d;
  }
  const maxRange = 24.0;
  if (minDist >= maxRange) return 0.0;
  const norm = Math.max(0, 1 - Math.max(0, minDist - 2.5) / (maxRange - 2.5));
  return Number((0.028 * norm * norm).toFixed(4));
}

// Dam Crest meteorological weather station mast positions (y = 11.5 concrete parapet)
export const DAM_WEATHER_MAST_POSITIONS = [
  { x: -5.60, y: 11.50, z: -51.80 },
  { x: -21.20, y: 11.50, z: -51.80 },
];

// Pure deterministic R12 Dam Crest anemometer cup-spin / weather-mast wind-bearing whir gain solver:
// Blends subtly into exposed Dam Crest high-altitude acoustics (y >= 9.5, outdoors) scaled by wind speed & proximity!
export function computeAnemometerWhirGain(playerPos, windStrength = 0.5, isIndoors = false) {
  if (isIndoors || !playerPos || !Number.isFinite(playerPos.x) || !Number.isFinite(playerPos.z)) return 0.0;
  const py = Number.isFinite(playerPos.y) ? playerPos.y : 0.0;
  if (py < 9.5) return 0.0;
  const w = Math.max(0, Math.min(1, Number(windStrength) || 0));
  let minDist = Infinity;
  for (let i = 0; i < DAM_WEATHER_MAST_POSITIONS.length; i += 1) {
    const m = DAM_WEATHER_MAST_POSITIONS[i];
    const d = Math.hypot(playerPos.x - m.x, (py - m.y) * 1.1, playerPos.z - m.z);
    if (d < minDist) minDist = d;
  }
  const prox = minDist < 26.0 ? Math.max(0, 1 - Math.max(0, minDist - 3.5) / 22.5) : 0.0;
  const elevBlend = Math.min(1, (py - 9.5) / 0.5);
  return Number(((0.006 + prox * prox * 0.022) * (0.45 + 0.55 * w) * (0.5 + 0.5 * elevBlend)).toFixed(4));
}

// R14 + R15 Priority #0: Zone A Substation chain-link fence (1:1 with physical fence runs!), Dam Crest Portal Gantry Crane & Control Room FACP spatial audio anchors
export const ZONE_A_FENCE_POSITIONS = [
  { x: -56.4, y: 5.2, z: 3.3 },
  { x: -44.8, y: 5.4, z: -8.2 },
  { x: -50.6, y: 6.95, z: 21.1 },
];
export const DAM_GANTRY_CRANE_POS = { x: -29.0, y: 14.2, z: -49.55 };
export const CONTROL_ROOM_FACP_POS = { x: -4.55, y: 6.24, z: -21.53 };
// R16 Pillar 5: Weatherproof SOS Emergency Call-Box Stanchion spatial audio anchors & Zone A transformer cooling-fan / SOS gain solvers
export const SOS_STANCHION_AUDIO_POSITIONS = [
  { x: -5.55, y: 11.4, z: -48.0 },
  { x: -18.80, y: 5.4, z: -21.55 },
];
// R17 Pillar 5: Galvanized Floodlight Mast 120Hz Metal-Halide Ballast Spatial Audio Anchors & Power-Coupled Solver
export const FLOODLIGHT_BALLAST_POSITIONS = FLOODLIGHT_MAST_PLACEMENTS.map((m) => ({
  x: m.x,
  y: m.y + (m.height || 8.5),
  z: m.z,
}));
// R18 Pillar 5: Dam Crest Spillway HPU Hydraulic Servo Hum (145Hz + 290Hz) & Accumulator Solenoid Audio Anchor
export const SPILLWAY_HPU_AUDIO_POS = { x: SPILLWAY_HPU_SPEC.x, y: SPILLWAY_HPU_SPEC.y + 0.85, z: SPILLWAY_HPU_SPEC.z };
// R19 Pillar 5: Control Room Strip-Chart Stepper/Servo & 115kV Overhead Tubular Aluminum Busbar Aeolian Wind-Hum
export const CHART_RECORDER_AUDIO_POSITIONS = CONTROL_ROOM_STRIP_CHART_SPECS.map((s) => ({ x: s.x, y: s.y, z: s.z }));
export const BUSBAR_PORTAL_AUDIO_POS = { x: SUBSTATION_BUSBAR_PORTAL_SPEC.centerX, y: SUBSTATION_BUSBAR_PORTAL_SPEC.crossBeamY + 0.85, z: SUBSTATION_BUSBAR_PORTAL_SPEC.z };
// R20 Pillar 5: Dam Crest Stoplog Hollow I-Beam Steel Wind-Channel Whistle (~420-560 Hz, silenced indoors!)
export const STOPLOG_WIND_AUDIO_POS = { x: STOPLOG_BEAM_STACK_SPEC.x, y: STOPLOG_BEAM_STACK_SPEC.y + 0.65, z: STOPLOG_BEAM_STACK_SPEC.z };
// R21 Pillar 5: Dam Crest Spillway Concrete-Pier 75-135 Hz Hydro-Flow Water-Shear Turbulent Resonance!
export const SPILLWAY_PIER_AUDIO_POS = { x: SPILLWAY_PIER_ARMOR_SPEC.bayCenterX, y: 11.2, z: -51.45 };
// R22 Pillar 5: Substation NEMA 3R Battery-Charger 120 Hz Rectifier Buzz & Cast-Iron Curb Catch-Basin Drain Gurgle!
export const RELAY_RECTIFIER_AUDIO_POS = { x: NEMA_RELAY_CABINET_SPEC.x, y: NEMA_RELAY_CABINET_SPEC.y + 0.85, z: NEMA_RELAY_CABINET_SPEC.z };
export const CATCH_BASIN_AUDIO_POSITIONS = CURB_CATCH_BASIN_SPECS.map((b) => ({ x: b.x, y: b.y + 0.05, z: b.z }));
// R23 Pillar 5: Control Room 1986 Dot-Matrix Alarm Printer Chatter & Zone B Monorail Hoist Chain Wind-Clink!
export const ALARM_PRINTER_AUDIO_POS = { x: ALARM_PRINTER_SPEC.x, y: ALARM_PRINTER_SPEC.y + 0.14, z: ALARM_PRINTER_SPEC.z };
export const PUMP_HOIST_AUDIO_POS = { x: PUMP_MONORAIL_HOIST_SPEC.hoistX, y: 3.85, z: PUMP_MONORAIL_HOIST_SPEC.z };
// R24 Pillar 5: Spawn Tunnel Blast-Vent Subterranean Intake Draft Howl & Dam Crest Flood-Siren Amplifier Standby Hum!
export const DAM_SIREN_AUDIO_POS = { x: DAM_FLOOD_SIREN_MAST_SPEC.x, y: DAM_FLOOD_SIREN_MAST_SPEC.y + 1.56, z: DAM_FLOOD_SIREN_MAST_SPEC.z };
export const TUNNEL_VENT_AUDIO_POS = {
  x: (TUNNEL_BLAST_VENT_SPECS[0].x + TUNNEL_BLAST_VENT_SPECS[1].x) * 0.5,
  y: TUNNEL_BLAST_VENT_SPECS[0].y,
  z: TUNNEL_BLAST_VENT_SPECS[0].z,
};
// R25 Pillar 5: South Plaza Security Drop-Arm Barrier Gate Counterweight Wind-Creak Anchor!
export const PLAZA_GATE_AUDIO_POS = {
  x: PLAZA_SECURITY_GATE_SPEC.x,
  y: PLAZA_SECURITY_GATE_SPEC.y + PLAZA_SECURITY_GATE_SPEC.pivotHeight,
  z: PLAZA_SECURITY_GATE_SPEC.z,
};
// R26 Pillar 5: Industrial Yard Fire Hydrants Pressurized Fire-Main Anchors & Alpine Penstock High-Head Hydro-Flow Hum!
export const HYDRANT_AUDIO_POSITIONS = YARD_HYDRANT_SPECS.map((h) => ({ x: h.x, y: h.y + 0.45, z: h.z }));
// R27 Pillar 5: Dam Crest Spillway 316 Stainless Stilling-Well Pipe Hollow Water-Column Slosh (180-340 Hz)!
export const SPILLWAY_STILLING_AUDIO_POS = {
  x: SPILLWAY_RADAR_BOOM_SPEC.stillingWellX,
  y: SPILLWAY_RADAR_BOOM_SPEC.stillingWellMinY + 1.2,
  z: SPILLWAY_RADAR_BOOM_SPEC.stillingWellZ,
};
// R28 Pillar 5: Control Room 1986 Mechanical Timeclock 1-Hz Escapement Tick & 115kV CT Secondary Corona Whisper!
export const TIMECLOCK_AUDIO_POS = {
  x: CTRL_KEY_TIMECLOCK_SPECS.timeclock.x,
  y: CTRL_KEY_TIMECLOCK_SPECS.timeclock.y,
  z: CTRL_KEY_TIMECLOCK_SPECS.timeclock.z,
};
export const CT_CVT_AUDIO_POS = {
  x: SUBSTATION_CT_CVT_SPEC.x,
  y: SUBSTATION_CT_CVT_SPEC.y + 2.35,
  z: SUBSTATION_CT_CVT_SPEC.z,
};
// R29 Pillar 5: Zone B Duplex Basket Strainer Fluid-Turbulence Hiss (900-2400 Hz, power-coupled to Breaker B) & Cable-Car Dispatch Intercom Carrier Hum!
export const DUPLEX_STRAINER_AUDIO_POS = {
  x: PUMP_DUPLEX_STRAINER_SPEC.x,
  y: PUMP_DUPLEX_STRAINER_SPEC.y + 0.72,
  z: PUMP_DUPLEX_STRAINER_SPEC.z,
};
export const CABLECAR_INTERCOM_AUDIO_POS = {
  x: CABLECAR_BOARDING_SAFETY_SPEC.dispatchIntercom.x,
  y: CABLECAR_BOARDING_SAFETY_SPEC.dispatchIntercom.y,
  z: CABLECAR_BOARDING_SAFETY_SPEC.dispatchIntercom.z,
};
// R30 Pillar 5: Control Room 1986 LED Scoreboard 400/800-Hz Multiplex Display Whine & Dam Crest 316SS Safety-Chain Wind Rattle!
export const CTRL_SCOREBOARD_AUDIO_POS = {
  x: CTRL_GRID_SCOREBOARD_SPEC.x,
  y: CTRL_GRID_SCOREBOARD_SPEC.y,
  z: CTRL_GRID_SCOREBOARD_SPEC.z,
};
export const DAM_SAFETY_CHAIN_AUDIO_POS = {
  x: DAM_SAFETY_CHAIN_SPEC.x,
  y: DAM_SAFETY_CHAIN_SPEC.y + 0.68,
  z: DAM_SAFETY_CHAIN_SPEC.z,
};
// R31 Pillar 5: Zone B ASME Air Receiver Pneumatic Hiss/Condensate Micro-Purge & Zone A NFPA 15 Deluge Dry-Pipe Wind Resonance!
export const PUMP_AIR_RECEIVER_AUDIO_POS = {
  x: PUMP_AIR_RECEIVER_SPEC.x,
  y: PUMP_AIR_RECEIVER_SPEC.y + 0.95,
  z: PUMP_AIR_RECEIVER_SPEC.z,
};
export const DELUGE_RISER_AUDIO_POS = {
  x: TRANSFORMER_DELUGE_RING_SPEC.valveStation.x,
  y: TRANSFORMER_DELUGE_RING_SPEC.valveStation.y + 1.25,
  z: TRANSFORMER_DELUGE_RING_SPEC.valveStation.z,
};
// R32 Pillar 5: Control Room Alarm Bell 60/120-Hz Energized Coil Hum & Dam Crest 316SS Davit Wire-Rope Harmonic Ping!
export const CTRL_ALARM_BELL_AUDIO_POS = {
  x: CTRL_ALARM_BELL_SPEC.x,
  y: CTRL_ALARM_BELL_SPEC.y,
  z: CTRL_ALARM_BELL_SPEC.z,
};
export const DAM_DAVIT_CRANE_AUDIO_POS = {
  x: DAM_DAVIT_CRANE_SPEC.x,
  y: DAM_DAVIT_CRANE_SPEC.y + 1.45,
  z: DAM_DAVIT_CRANE_SPEC.z,
};
export const DAM_WINDSOCK_AUDIO_POS = { x: DAM_WINDSOCK_MAST_SPEC.x, y: DAM_WINDSOCK_MAST_SPEC.y + 2.35, z: DAM_WINDSOCK_MAST_SPEC.z };
export const TUNNEL_EXPANSION_JOINT_AUDIO_POS = { x: TUNNEL_EXPANSION_JOINT_SPEC.x, y: 1.6, z: TUNNEL_EXPANSION_JOINT_SPEC.wallFaceZ };
export const PUMP_WORKLIGHT_AUDIO_POS = { x: PUMP_TRIPOD_WORKLIGHT_SPEC.x, y: 1.50, z: PUMP_TRIPOD_WORKLIGHT_SPEC.z };
export const HOT_STICK_RACK_AUDIO_POS = { x: HOT_STICK_RACK_SPEC.x, y: HOT_STICK_RACK_SPEC.y, z: HOT_STICK_RACK_SPEC.wallFaceZ + 0.10 };
export const CTRL_CORNERSTONE_AUDIO_POS = { x: CTRL_CORNERSTONE_PLAQUE_SPEC.x, y: CTRL_CORNERSTONE_PLAQUE_SPEC.y, z: CTRL_CORNERSTONE_PLAQUE_SPEC.wallFaceZ + 0.05 };
export const PUMP_OILY_WASTE_AUDIO_POS = { x: PUMP_OILY_WASTE_CAN_SPEC.x, y: 0.28, z: PUMP_OILY_WASTE_CAN_SPEC.z };
export const CTRL_DISPATCH_PHONE_AUDIO_POS = { x: CTRL_DISPATCH_PHONE_SPEC.x, y: CTRL_DISPATCH_PHONE_SPEC.y + 0.08, z: CTRL_DISPATCH_PHONE_SPEC.z };
export const ZONE_A_GROUND_PIT_AUDIO_POS = { x: SUBSTATION_GROUND_PIT_SPEC.x, y: SUBSTATION_GROUND_PIT_SPEC.y + 0.02, z: SUBSTATION_GROUND_PIT_SPEC.z };
export const CTRL_FDC_AUDIO_POS = { x: CTRL_FDC_SIAMESE_SPEC.x, y: CTRL_FDC_SIAMESE_SPEC.y, z: CTRL_FDC_SIAMESE_SPEC.wallFaceZ + 0.12 };
export const PLAZA_AFRAME_AUDIO_POS = { x: PLAZA_AFRAME_SIGN_SPEC.x, y: 0.32, z: PLAZA_AFRAME_SIGN_SPEC.z };
export const WEST_STAIR_SIGN_AUDIO_POS = { x: -24.4, y: 6.5, z: -25.4 };
export const ZONE_A_WEIR_AUDIO_POS = { x: ZONE_A_OIL_WEIR_SPEC.x, y: ZONE_A_OIL_WEIR_SPEC.y, z: ZONE_A_OIL_WEIR_SPEC.z };
export const CTRL_KNOX_BOX_AUDIO_POS = { x: CTRL_KNOX_BOX_SPEC.x, y: CTRL_KNOX_BOX_SPEC.y, z: CTRL_KNOX_BOX_SPEC.wallFaceZ + 0.08 };
export const DAM_BAY_RAIL_AUDIO_POS = { x: DAM_SPILLWAY_RAIL_TAG_SPEC.parapetRail.centerX, y: DAM_SPILLWAY_RAIL_TAG_SPEC.parapetRail.topRailY, z: DAM_SPILLWAY_RAIL_TAG_SPEC.parapetRail.z };
export const ZONE_A_FINIAL_AUDIO_POS = { x: SUBSTATION_LIGHTNING_FINIAL_SPEC.phaseXs[1], y: SUBSTATION_LIGHTNING_FINIAL_SPEC.staticWireY, z: SUBSTATION_LIGHTNING_FINIAL_SPEC.westCol.z };
export const CTRL_PANALARM_AUDIO_POS = { x: CTRL_PANALARM_POD_SPEC.x, y: CTRL_PANALARM_POD_SPEC.y + 0.06, z: CTRL_PANALARM_POD_SPEC.z };
export const ZONE_B_OIL_SAMPLER_AUDIO_POS = { x: ZONE_B_PUMP_SAMPLER_STENCIL_SPEC.sampler.x, y: ZONE_B_PUMP_SAMPLER_STENCIL_SPEC.sampler.y, z: ZONE_B_PUMP_SAMPLER_STENCIL_SPEC.sampler.z };
export const CTRL_BLUEPRINT_RACK_AUDIO_POS = { x: CTRL_BLUEPRINT_ROSTER_SPEC.rack.x, y: CTRL_BLUEPRINT_ROSTER_SPEC.rack.y, z: CTRL_BLUEPRINT_ROSTER_SPEC.rack.wallFaceZ + 0.14 };
export const PLAZA_MANHOLE_AUDIO_POS = { x: PLAZA_STORM_MANHOLE_SPEC.x, y: PLAZA_STORM_MANHOLE_SPEC.y, z: PLAZA_STORM_MANHOLE_SPEC.z };
export const CABLE_CAR_BRAKE_AUDIO_POS = { x: 0, y: 11.4, z: -47.8 };
export const TUNNEL_BULKHEAD_AUDIO_POS = { x: TUNNEL_BULKHEAD_SEEPAGE_SPEC.x, y: 1.0, z: TUNNEL_BULKHEAD_SEEPAGE_SPEC.wallFaceZ };
export const ZONE_A_DUCT_AUDIO_POS = { x: ZONE_A_CABLE_MARKER_SPEC.x, y: ZONE_A_CABLE_MARKER_SPEC.y, z: ZONE_A_CABLE_MARKER_SPEC.z };
const _minAnchorDist = (p, list, yw) => {
  const py = Number.isFinite(p.y) ? p.y : 0;
  let md = Infinity;
  for (let i = 0; i < list.length; i += 1) {
    const a = list[i], d = Math.hypot(p.x - a.x, (py - a.y) * yw, p.z - a.z);
    if (d < md) md = d;
  }
  return md;
};
const _cl01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
const _proxGain = (p, list, yw, maxD, minD, peak, sc = 1) => {
  if (!sc || !p || !Number.isFinite(p.x) || !Number.isFinite(p.z)) return 0;
  const d = _minAnchorDist(p, list, yw);
  if (d >= maxD) return 0;
  const pr = Math.max(0, 1 - Math.max(0, d - minD) / (maxD - minD));
  return +(peak * pr * pr * sc).toFixed(4);
};
const _sv = (p, v, t) => p.setValueAtTime(v, t);
const _er = (p, v, t) => p.exponentialRampToValueAtTime(v, t);
const _lr = (p, v, t) => p.linearRampToValueAtTime(v, t);
const _st = (p, v, t, k) => p.setTargetAtTime(v, t, k);

export const computeChartRecorderGain = (p, a = false, b = false, indoors = false) =>
  !indoors || (a && b) ? 0 : _proxGain(p, CHART_RECORDER_AUDIO_POSITIONS, 1.15, 14, 1.5, 0.026, a || b ? 0.65 : 1);
export const computeBusbarAeolianGain = (p, w = 0.5, indoors = false) =>
  _proxGain(p, [BUSBAR_PORTAL_AUDIO_POS], 0.55, 28, 3, 0.028, (0.28 + 0.72 * _cl01(w)) * (indoors ? 0.14 : 1));
export const computeStoplogWindGain = (p, w = 0.5, indoors = false) =>
  indoors || _cl01(w) <= 0.01 ? 0 : _proxGain(p, [STOPLOG_WIND_AUDIO_POS], 0.85, 24, 2, 0.026, 0.18 + 0.82 * _cl01(w));
export const computePierWaterShearGain = (p, indoors = false) =>
  _proxGain(p, [SPILLWAY_PIER_AUDIO_POS], 0.9, 30, 3, 0.038, indoors ? 0.14 : 1);
export const computeRelayRectifierGain = (p, cutA = false, indoors = false) =>
  cutA ? 0 : _proxGain(p, [RELAY_RECTIFIER_AUDIO_POS], 1.1, 18, 1.5, 0.026, indoors ? 0.16 : 1);
export const computeCatchBasinGurgleGain = (p, indoors = false) =>
  _proxGain(p, CATCH_BASIN_AUDIO_POSITIONS, 1.25, 10.5, 0.85, 0.034, indoors ? 0.14 : 1);
export const computeAlarmPrinterGain = (p, indoors = false) =>
  _proxGain(p, [ALARM_PRINTER_AUDIO_POS], 1.15, 13.5, 1.2, 0.028, indoors ? 1 : 0.14);
export const computeHoistChainClinkGain = (p, w = 0.5, indoors = false) =>
  _proxGain(p, [PUMP_HOIST_AUDIO_POS], 0.85, 20, 2, 0.024, (0.35 + 0.65 * _cl01(w)) * (indoors ? 0.14 : 1));
export const computeTunnelVentDraftGain = (p, indoors = false) =>
  _proxGain(p, [TUNNEL_VENT_AUDIO_POS], 0.9, 18, 2.2, 0.036, indoors ? 1 : 0.24);
export const computeDamSirenHumGain = (p, indoors = false) =>
  _proxGain(p, [DAM_SIREN_AUDIO_POS], 1.0, 16, 1.6, 0.018, indoors ? 0.14 : 1);
export const computePlazaGateWindGain = (p, indoors = false, w = 0.55) =>
  _proxGain(p, [PLAZA_GATE_AUDIO_POS], 0.95, 18, 1.8, 0.022, (0.45 + 0.55 * _cl01(w)) * (indoors ? 0.14 : 1));
export function computePenstockFlowGain(playerPos, indoors = false) {
  if (!playerPos || !Number.isFinite(playerPos.x) || !Number.isFinite(playerPos.z)) return 0;
  const py = Number.isFinite(playerPos.y) ? playerPos.y : 0;
  if (py < 6.0 || playerPos.z > -18.0) return 0;
  const northProx = _cl01((-18.0 - playerPos.z) / 34.0);
  const elevProx = _cl01((py - 6.0) / 5.5);
  const eastBias = 0.72 + 0.28 * _cl01((playerPos.x + 36.0) / 72.0);
  return +(0.038 * northProx * (0.35 + 0.65 * elevProx) * eastBias * (indoors ? 0.16 : 1.0)).toFixed(4);
}
export const computeFireMainHumGain = (p, indoors = false) =>
  _proxGain(p, HYDRANT_AUDIO_POSITIONS, 1.15, 12, 1, 0.020, indoors ? 0.14 : 1);
export const computeStillingWellSloshGain = (p, indoors = false) =>
  _proxGain(p, [SPILLWAY_STILLING_AUDIO_POS], 0.9, 26, 2, 0.032, indoors ? 0.14 : 1);
export const computeTimeclockTickGain = (p, indoors = false) =>
  _proxGain(p, [TIMECLOCK_AUDIO_POS], 1.15, 16, 1.5, 0.024, indoors ? 1 : 0.12);
export const computeCtCoronaGain = (p, cutA = false, indoors = false) =>
  cutA ? 0 : _proxGain(p, [CT_CVT_AUDIO_POS], 0.85, 20, 1.8, 0.022, indoors ? 0.14 : 1);
export const computeDuplexStrainerFlowGain = (p, indoors = false, cutB = false) =>
  cutB ? 0 : _proxGain(p, [DUPLEX_STRAINER_AUDIO_POS], 1.1, 18, 1.5, 0.032, indoors ? 1 : 0.36);
export const computeDispatchIntercomHumGain = (p, indoors = false) =>
  _proxGain(p, [CABLECAR_INTERCOM_AUDIO_POS], 1.15, 15, 1.2, 0.018, indoors ? 0.22 : 1);
export const computeSpillwayHpuGain = (p, cutA = false, cutB = false, indoors = false) =>
  cutA && cutB ? 0 : _proxGain(p, [SPILLWAY_HPU_AUDIO_POS], 1.15, 22, 2, 0.030, (cutA || cutB ? 0.5 : 1) * (indoors ? 0.16 : 1));
export const computeFloodlightBallastGain = (p, cutA = false, cutB = false, indoors = false) =>
  cutA && cutB ? 0 : _proxGain(p, FLOODLIGHT_BALLAST_POSITIONS, 0.45, 28, 2.5, 0.032, (cutA || cutB ? 0.5 : 1) * (indoors ? 0.18 : 1));
export const computeTransformerFanGain = (p, cutA = false, indoors = false) =>
  cutA ? 0 : _proxGain(p, ZONE_A_HV_TRANSFORMER_POSITIONS, 1.15, 26, 2, 0.036, indoors ? 0.22 : 1);
export const computeSosStanchionGain = (p, indoors = false) =>
  _proxGain(p, SOS_STANCHION_AUDIO_POSITIONS, 1.2, 14, 1.2, 0.022, indoors ? 0.14 : 1);
export const computeFacpHumGain = (p, inCtrl = false, indoors = false) =>
  _proxGain(p, [CONTROL_ROOM_FACP_POS], 1.15, 13.5, 1.2, 0.024, inCtrl ? 1 : indoors ? 0.20 : 0.08);
export const computeFenceRattleGain = (p, w = 0.5, indoors = false, open = 1) =>
  _proxGain(p, ZONE_A_FENCE_POSITIONS, 1.2, 28, 2.5, 0.026, (0.30 + 0.70 * _cl01(w)) * (indoors ? Math.max(0.08, Math.min(0.45, (Number(open) || 0) * 0.45)) : 1));
export const computeGantryCreakGain = (p, w = 0.5, indoors = false) =>
  indoors || !p || (Number.isFinite(p.y) ? p.y : 0) < 8.5 ? 0 : _proxGain(p, [DAM_GANTRY_CRANE_POS], 0.8, 36, 4, 0.032, 0.35 + 0.65 * _cl01(w));
export const computeScoreboardMultiplexGain = (p, isIndoors = false, powerCutA = false, powerCutB = false) => {
  if (!isIndoors) return 0;
  const cutA = Boolean(powerCutA), cutB = Boolean(powerCutB);
  const pwrScale = cutA && cutB ? 0.18 : cutA || cutB ? 0.62 : 1.0;
  return _proxGain(p, [CTRL_SCOREBOARD_AUDIO_POS], 1.1, 16.0, 1.8, 0.016, pwrScale);
};
export const computeSafetyChainRattleGain = (p, windGust = 0.5, isIndoors = false) =>
  _proxGain(p, [DAM_SAFETY_CHAIN_AUDIO_POS], 1.0, 18.0, 1.6, 0.022, (0.20 + 0.80 * _cl01(windGust)) * (isIndoors ? 0.12 : 1.0));
const _cycPulse = (t = 0, per = 4.0, w = 0.4) => {
  const c = (((Number(t) || 0) % per) + per) % per;
  return c < w ? +Math.sin((c / w) * Math.PI).toFixed(4) : 0;
};
export const computeAirReceiverPurgeGain = (p, isIndoors = false, powerCutB = false, timeSeconds = 0) =>
  powerCutB ? 0 : _proxGain(p, [PUMP_AIR_RECEIVER_AUDIO_POS], 1.1, 18.0, 1.4, 0.012 + 0.022 * _cycPulse(timeSeconds, 11.0, 0.6), isIndoors ? 1.0 : 0.25);
export const computeDelugeRiserHumGain = (p, windGust = 0.5, isIndoors = false) =>
  _proxGain(p, [DELUGE_RISER_AUDIO_POS], 1.0, 20.0, 1.5, 0.024, (0.25 + 0.75 * _cl01(windGust)) * (isIndoors ? 0.14 : 1.0));
export const computeAlarmBellCoilGain = (p, isIndoors = false, powerCutA = false, powerCutB = false) =>
  !isIndoors || (powerCutA && powerCutB) ? 0 : _proxGain(p, [CTRL_ALARM_BELL_AUDIO_POS], 1.1, 16.0, 1.4, 0.015, powerCutA || powerCutB ? 0.55 : 1.0);
export const computeDavitCablePingGain = (p, windGust = 0.5, isIndoors = false) =>
  _proxGain(p, [DAM_DAVIT_CRANE_AUDIO_POS], 1.0, 20.0, 1.5, 0.022, (0.22 + 0.78 * _cl01(windGust)) * (isIndoors ? 0.12 : 1.0));
export const computeWindsockFlutterGain = (p, windGust = 0.5, isIndoors = false) =>
  _proxGain(p, [DAM_WINDSOCK_AUDIO_POS], 1.0, 22.0, 1.8, 0.028, (0.16 + 0.84 * _cl01(windGust)) * (isIndoors ? 0.12 : 1.0));
export const computeTunnelJointDripGain = (p, isIndoors = false, timeSeconds = 0) =>
  !isIndoors ? 0 : _proxGain(p, [TUNNEL_EXPANSION_JOINT_AUDIO_POS], 1.1, 13.0, 1.2, 0.005 + 0.022 * _cycPulse(timeSeconds, 6.4, 0.36), 1.0);
export const computeWorklightHumGain = (p, isIndoors = false, powerCutB = false) =>
  powerCutB ? 0 : _proxGain(p, [PUMP_WORKLIGHT_AUDIO_POS], 1.1, 16.0, 1.2, 0.022, isIndoors ? 1.0 : 0.28);
export const computeHotStickRackClinkGain = (p, windGust = 0.5, isIndoors = false) =>
  _proxGain(p, [HOT_STICK_RACK_AUDIO_POS], 1.0, 18.0, 1.4, 0.020, (0.18 + 0.82 * _cl01(windGust)) * (isIndoors ? 0.14 : 1.0));
export const computeCornerstoneRainTrickleGain = (p, rainIntensity = 1.0, isIndoors = false) =>
  _proxGain(p, [CTRL_CORNERSTONE_AUDIO_POS], 1.1, 16.0, 1.2, 0.022, _cl01(rainIntensity) * (isIndoors ? 0.12 : 1.0));
export const computeOilyCanVibrationGain = (p, isIndoors = false, powerCutB = false) =>
  powerCutB ? 0 : _proxGain(p, [PUMP_OILY_WASTE_AUDIO_POS], 1.1, 16.0, 1.1, 0.020, isIndoors ? 1.0 : 0.26);
export const computeDispatchPhoneCarrierGain = (p, isIndoors = false, powerCutA = false, powerCutB = false) =>
  !isIndoors || (powerCutA && powerCutB) ? 0 : _proxGain(p, [CTRL_DISPATCH_PHONE_AUDIO_POS], 1.1, 14.0, 1.0, 0.016, powerCutA || powerCutB ? 0.60 : 1.0);
export const computeGroundPitDripGain = (p, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [ZONE_A_GROUND_PIT_AUDIO_POS], 1.1, 16.0, 1.1, 0.005 + 0.020 * _cycPulse(timeSeconds, 5.2, 0.34), _cl01(rainIntensity) * (isIndoors ? 0.12 : 1.0));
export const computeFdcCheckValveGain = (p, powerBCut = false, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [CTRL_FDC_AUDIO_POS], 1.1, 16.0, 1.2, 0.004 + 0.022 * _cycPulse(timeSeconds, 6.8, 0.38), (powerBCut ? 0.14 : 1.0) * (isIndoors ? 0.18 : 1.0));
export const computeAframeWindCreakGain = (p, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [PLAZA_AFRAME_AUDIO_POS], 1.0, 15.0, 1.2, (0.004 + 0.020 * getWindGust(Number(timeSeconds) || 0).strength) * (0.20 + 0.80 * _cl01(rainIntensity)), isIndoors ? 0.14 : 1.0);
export const computeStairwellEchoDraftGain = (p, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [WEST_STAIR_SIGN_AUDIO_POS], 1.0, 18.0, 1.6, (0.005 + 0.022 * getWindGust(Number(timeSeconds) || 0).strength) * (0.25 + 0.75 * _cl01(rainIntensity)), isIndoors ? 0.16 : 1.0);
export const computeOilWeirSeepGain = (p, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [ZONE_A_WEIR_AUDIO_POS], 1.1, 16.0, 1.1, 0.006 + 0.018 * _cycPulse(timeSeconds, 4.4, 0.9), _cl01(rainIntensity) * (isIndoors ? 0.14 : 1.0));
export const computeKnoxBoxRainPingGain = (p, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [CTRL_KNOX_BOX_AUDIO_POS], 1.1, 16.0, 1.1, 0.006 + 0.018 * _cycPulse(timeSeconds, 2.8, 0.42), _cl01(rainIntensity) * (isIndoors ? 0.14 : 1.0));
export const computeHandrailWindHumGain = (p, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [DAM_BAY_RAIL_AUDIO_POS], 1.0, 26.0, 2.0, (0.005 + 0.021 * getWindGust(Number(timeSeconds) || 0).strength) * (0.30 + 0.70 * _cl01(rainIntensity)), isIndoors ? 0.12 : 1.0);
export const computeLightningFinialCoronaGain = (p, powerACut = false, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  powerACut ? 0 : _proxGain(p, [ZONE_A_FINIAL_AUDIO_POS], 0.65, 24.0, 2.0, (0.007 + 0.019 * _cycPulse(timeSeconds, 2.6, 0.42)) * (0.22 + 0.78 * _cl01(rainIntensity)), isIndoors ? 0.14 : 1.0);
export const computePanalarmRelayClickGain = (p, isIndoors = false, powerACut = false, powerBCut = false, timeSeconds = 0) => {
  if (!isIndoors) return 0;
  const cuts = (powerACut ? 1 : 0) + (powerBCut ? 1 : 0);
  const per = cuts >= 2 ? 2.4 : cuts === 1 ? 1.1 : 1.6;
  const sc = cuts >= 2 ? 0.38 : cuts === 1 ? 0.74 : 1.0;
  return _proxGain(p, [CTRL_PANALARM_AUDIO_POS], 1.1, 14.0, 1.0, 0.005 + 0.019 * _cycPulse(timeSeconds, per, 0.24), sc);
};
export const computePumpOilSlingerGain = (p, powerBCut = false, isIndoors = false, timeSeconds = 0) =>
  powerBCut ? 0 : _proxGain(p, [ZONE_B_OIL_SAMPLER_AUDIO_POS], 1.1, 16.0, 1.1, 0.006 + 0.018 * _cycPulse(timeSeconds, 1.8, 0.48), isIndoors ? 1.0 : 0.28);
export const computeBlueprintDraftRustleGain = (p, isIndoors = false, powerACut = false, powerBCut = false, timeSeconds = 0) => {
  if (!isIndoors) return 0;
  const cuts = (powerACut ? 1 : 0) + (powerBCut ? 1 : 0);
  const sc = cuts >= 2 ? 0.22 : cuts === 1 ? 0.64 : 1.0;
  return _proxGain(p, [CTRL_BLUEPRINT_RACK_AUDIO_POS], 0.85, 14.0, 1.2, 0.004 + 0.016 * _cycPulse(timeSeconds, 3.4, 0.72), sc);
};
export const computeStormDrainCatchBasinGain = (p, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [PLAZA_MANHOLE_AUDIO_POS], 1.1, 16.0, 1.1, 0.007 + 0.019 * _cycPulse(timeSeconds, 3.2, 0.56), _cl01(rainIntensity) * (isIndoors ? 0.14 : 1.0));
export const computeTramwayBrakeCreakGain = (p, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [CABLE_CAR_BRAKE_AUDIO_POS], 1.0, 20.0, 1.4, (0.005 + 0.022 * getWindGust(Number(timeSeconds) || 0).strength) * (0.28 + 0.72 * _cl01(rainIntensity)), isIndoors ? 0.16 : 1.0);
export const computeBulkheadSeepageDripGain = (p, rainIntensity = 1.0, isIndoors = false, timeSeconds = 0) =>
  _proxGain(p, [TUNNEL_BULKHEAD_AUDIO_POS], 1.1, 16.0, 1.2, 0.005 + 0.021 * _cycPulse(timeSeconds, 3.9, 0.34), _cl01(rainIntensity) * (isIndoors ? 1.0 : 0.20));
export const computeBuriedCableHumGain = (p, powerACut = false, isIndoors = false, timeSeconds = 0) =>
  powerACut ? 0 : _proxGain(p, [ZONE_A_DUCT_AUDIO_POS], 1.1, 18.0, 1.4, 0.018 * (0.90 + 0.10 * Math.sin((Number(timeSeconds) || 0) * 1.4)), isIndoors ? 0.16 : 1.0);

// R44 Pillar 5: Dielectric rubber switchboard mat cushioned step attenuation & cold-alpine speed-of-sound thunder delay
export function computeDielectricMatStepGain(onDielectricMat, strideSpeed = 1.0) {
  const spd = Math.max(0.2, Math.min(2.2, Number.isFinite(Number(strideSpeed)) ? Number(strideSpeed) : 1.0));
  const dampened = Boolean(onDielectricMat);
  const base = 0.72 + 0.28 * spd;
  const gain = Number(((dampened ? 0.68 : 1.0) * base).toFixed(4));
  const lowpassHz = Math.round(dampened ? 760 + Math.min(1, spd * 0.5) * 140 : 1680 + Math.min(1, spd * 0.5) * 280);
  return { gain, lowpassHz, dampened };
}

export function computeAlpineThunderDelaySeconds(distanceMeters, tempCelsius = 7.0) {
  const dist = Math.max(0, Math.min(20000, Number.isFinite(Number(distanceMeters)) ? Number(distanceMeters) : 0));
  const temp = Math.max(-40, Math.min(45, Number.isFinite(Number(tempCelsius)) ? Number(tempCelsius) : 7.0));
  const speedOfSound = 331.3 + 0.606 * temp;
  return Number(Math.max(0, Math.min(60, dist / speedOfSound)).toFixed(4));
}

// R45 Pillar 5: Zone B crane pendant cable sway clink & brake-coil hum + West Trestle serrated bar-grating rain resonance
export function computePendantCableSwayHum(windSpeed, indoorFactor = 0.65) {
  const w = Math.max(0, Math.min(2, Number(windSpeed) || 0)), ind = _cl01(indoorFactor);
  return {
    humGain: +((0.009 + 0.014 * ind) * (0.85 + 0.25 * Math.min(1, w))).toFixed(4),
    clinkRateHz: w <= 0.01 ? 0 : +(0.18 + w * 0.72 * (1 - 0.5 * ind)).toFixed(3),
  };
}

export function computeGratingRainPatterGain(onMetalGrating, rainIntensity = 1.0) {
  const metallic = Boolean(onMetalGrating), rain = Math.max(0, Math.min(1.5, Number.isFinite(Number(rainIntensity)) ? Number(rainIntensity) : 1));
  return !metallic || rain <= 0
    ? { gain: 0, bandpassHz: metallic ? 2400 : 1450, metallic }
    : { gain: +(0.034 * rain).toFixed(4), bandpassHz: Math.round(2400 + Math.min(1, rain) * 850), metallic: true };
}

// R46 Pillar 5: Control Room bench Megger insulation-tester relay tick & Courtyard exterior retaining-wall rainwater runoff
export function computeMeggerRelayClickGain(powerRestored, distanceMeters) {
  const d = Math.max(0, Number.isFinite(Number(distanceMeters)) ? Number(distanceMeters) : 99);
  if (!powerRestored || d >= 14) return { gain: 0, intervalSec: 0 };
  return { gain: +(0.022 * Math.pow(1 - d / 14, 1.5)).toFixed(4), intervalSec: 1.85 };
}

export function computeRetainingWallRunoffGain(rainIntensity, distanceMeters) {
  const rain = Math.max(0, Math.min(1.5, Number.isFinite(Number(rainIntensity)) ? Number(rainIntensity) : 1));
  const d = Math.max(0, Number.isFinite(Number(distanceMeters)) ? Number(distanceMeters) : 99);
  const bandpassHz = Math.round(920 + Math.min(1, rain) * 680);
  if (rain <= 0 || d >= 22) return { gain: 0, bandpassHz };
  return { gain: +(0.032 * rain * Math.pow(1 - d / 22, 1.4)).toFixed(4), bandpassHz };
}

// R47 Pillar 5: Control Room UL 924 emergency-exit 120 Hz transformer hum (indoors only) & Dam Crest mooring hawser wind-creak
export function computeExitSignBallastHum(isIndoors, distanceMeters) {
  const d = Math.max(0, Number.isFinite(Number(distanceMeters)) ? Number(distanceMeters) : 99);
  if (!isIndoors || d >= 14) return { gain: 0, freqHz: 120 };
  return { gain: +(0.018 * Math.pow(1 - d / 14, 1.5)).toFixed(4), freqHz: 120 };
}

export function computeMooringRopeCreakGain(windSpeed, distanceMeters) {
  const w = Math.max(0, Math.min(2, Number(windSpeed) || 0));
  const d = Math.max(0, Number.isFinite(Number(distanceMeters)) ? Number(distanceMeters) : 99);
  if (w <= 0.01 || d >= 20) return { gain: 0, creakRateHz: 0 };
  const ws = Math.min(1.5, w);
  return { gain: +(0.024 * ws * Math.pow(1 - d / 20, 1.4)).toFixed(4), creakRateHz: +(0.15 + ws * 0.65).toFixed(3) };
}

// R48 Pillar 5: Zone A SF6 pressurized gas-manifold/relay hum & Spawn Tunnel shielded 60 Hz intercom line carrier hum
export function computeSf6ManifoldHissGain(distanceMeters, breakerACut = false) {
  const d = Math.max(0, Number.isFinite(Number(distanceMeters)) ? Number(distanceMeters) : 99);
  const live = !breakerACut, freqHz = live ? 120 : 60;
  if (d >= 18) return { gain: 0, freqHz };
  return { gain: +((live ? 0.064 : 0.016) * Math.pow(1 - d / 18, 1.5)).toFixed(4), freqHz };
}

export function computeTunnelIntercomLineHum(isInTunnel, distanceMeters) {
  const d = Math.max(0, Number.isFinite(Number(distanceMeters)) ? Number(distanceMeters) : 99);
  if (!isInTunnel || d >= 14) return { gain: 0, freqHz: 60 };
  return { gain: +(0.016 * Math.pow(1 - d / 14, 1.5)).toFixed(4), freqHz: 60 };
}

// R49 Pillar 5: Spatial concrete gunshot early-reflection slap-back & brass shell-casing surface ping acoustics
export function computeConcreteGunshotReverbProfile(zoneTag = 'plaza', isIndoors = false) {
  const z = String(zoneTag || '').toLowerCase();
  if (z.includes('tunnel')) return { slapDelayMs: 18, tailSeconds: 1.85, lowMidBoostDb: 6.5, wetMix: 0.48 };
  if (z.includes('control') || z.includes('ctrl')) return { slapDelayMs: 24, tailSeconds: 1.15, lowMidBoostDb: 3.5, wetMix: 0.36 };
  if (isIndoors) return { slapDelayMs: 28, tailSeconds: 1.05, lowMidBoostDb: 2.8, wetMix: 0.30 };
  return { slapDelayMs: 46, tailSeconds: 0.45, lowMidBoostDb: 0, wetMix: 0.12 };
}

export function computeBrassCasingFloorPing(surfaceType = 'concrete') {
  const s = String(surfaceType || '').toLowerCase();
  if (s === 'metal' || s === 'grating') return { baseFreqHz: 4200, decaySec: 0.085, pingGain: 0.036 };
  if (s === 'water' || s === 'puddle') return { baseFreqHz: 920, decaySec: 0.032, pingGain: 0.014 };
  return { baseFreqHz: 2850, decaySec: 0.055, pingGain: 0.026 };
}

// R50 Pillar 5: Commercial Master Mix Cohesion Profile (non-clipping headroom <= 0.92, warm indoor enclosure vs crisp outdoors)
export function computeCommercialMasterMixProfile(isIndoors = false, powerRestored = false, stormIntensity = 1.0) {
  const indoors = Boolean(isIndoors);
  const powered = Boolean(powerRestored);
  const storm = Math.max(0, Math.min(1.5, Number.isFinite(Number(stormIntensity)) ? Number(stormIntensity) : 1.0));
  const rainBedGain = +(Math.min(0.14, (indoors ? 0.032 : 0.078) * (0.25 + 0.75 * storm))).toFixed(4);
  const turbineHumGain = +((indoors ? 0.064 : 0.018) * (powered ? 1.0 : 0.35)).toFixed(4);
  const indoorEarlyReflGain = +(indoors ? 0.28 : 0.06).toFixed(4);
  const masterLowpassHz = indoors ? 2600 : 12800;
  const headroomCeiling = +(Math.min(0.92, 0.88 - Math.min(0.06, (rainBedGain + turbineHumGain) * 0.25))).toFixed(4);
  return { rainBedGain, turbineHumGain, indoorEarlyReflGain, headroomCeiling, masterLowpassHz };
}

export class AudioSystem {
  constructor(onVisualCue = null) {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.longNoiseBuffer = null;
    this.reverbConvolver = null;
    this.volume = 0.65;
    this.paused = false;
    this.onVisualCue = onVisualCue || (() => {});

    this._alarmTimer = 0;
    this._winchOsc = null;
    this._winchGain = null;

    // Spatial ambient loop nodes (created lazily on unlock, safely suspended on pause & cleanly reset!)
    this._ambientReady = false;
    this._ambNodes = null;

    // Dynamic state trackers
    this._powerALevel = 1.0;
    this._powerBLevel = 1.0;
    this._turbineLevel = 1.0;
    this._lastLightningPeak = 0;
    this._pendingThunderTimers = [];
    this._sprintExertion = 0;
    this._breathCooldown = 0;
    this._enemyGruntCooldown = 0;
    this._relayClickTimer = 2.4;
    this._pipeTickTimer = 3.1;
    this._facpTickTimer = 3.8;
    this._sosRelayTimer = 2.6;
    this._hpuSolenoidTimer = 3.4;
    this._chartStepTimer = 0.65;
    this._alarmPrinterTimer = 3.2;
    this._hoistClinkTimer = 4.1;
    this._timeclockTickTimer = 1.0;
    this._timeclockPhase = 0;
    this._reloadTimers = [];
    this._ambientDetailState = {
      fenceRattleGain: 0,
      gantryCreakGain: 0,
      gantryCreakHz: 145,
      facpHumGain: 0,
      facpActive: false,
      inControlRoom: false,
      fenceAnchors: ZONE_A_FENCE_POSITIONS,
      transformerFanGain: 0,
      transformerFanActive: false,
      transformerFanHz: 192,
      sosStanchionGain: 0,
      sosStanchionActive: false,
      sosAnchors: SOS_STANCHION_AUDIO_POSITIONS,
      floodlightBallast: 0,
      floodlightBallastActive: false,
      floodlightAnchors: FLOODLIGHT_BALLAST_POSITIONS,
      spillwayHpu: 0,
      spillwayHpuActive: false,
      spillwayHpuAnchor: SPILLWAY_HPU_AUDIO_POS,
      chartRecorder: 0,
      chartRecorderActive: false,
      busbarAeolian: 0,
      busbarAeolianAnchor: BUSBAR_PORTAL_AUDIO_POS,
      stoplogWind: 0,
      stoplogWindAnchor: STOPLOG_WIND_AUDIO_POS,
      pierWaterShear: 0,
      pierWaterShearHz: 105,
      pierWaterShearAnchor: SPILLWAY_PIER_AUDIO_POS,
      relayRectifier: 0,
      relayRectifierActive: false,
      relayRectifierAnchor: RELAY_RECTIFIER_AUDIO_POS,
      catchBasinGurgle: 0,
      catchBasinAnchors: CATCH_BASIN_AUDIO_POSITIONS,
      alarmPrinter: 0,
      alarmPrinterActive: false,
      alarmPrinterAnchor: ALARM_PRINTER_AUDIO_POS,
      hoistChainClink: 0,
      hoistChainAnchor: PUMP_HOIST_AUDIO_POS,
      tunnelVentDraft: 0,
      tunnelVentAnchor: TUNNEL_VENT_AUDIO_POS,
      damSirenHum: 0,
      damSirenAnchor: DAM_SIREN_AUDIO_POS,
      plazaGateCreak: 0,
      plazaGateAnchor: PLAZA_GATE_AUDIO_POS,
      penstockFlow: 0,
      penstockFlowHz: 72,
      fireMainHum: 0,
      hydrantAnchors: HYDRANT_AUDIO_POSITIONS,
      stillingWellSlosh: 0,
      stillingWellSloshHz: 260,
      stillingWellAnchor: SPILLWAY_STILLING_AUDIO_POS,
      timeclockTick: 0,
      timeclockAnchor: TIMECLOCK_AUDIO_POS,
      ctCorona: 0,
      ctCoronaAnchor: CT_CVT_AUDIO_POS,
      duplexStrainerFlow: 0,
      duplexStrainerHz: 1650,
      duplexStrainerAnchor: DUPLEX_STRAINER_AUDIO_POS,
      dispatchIntercomHum: 0,
      dispatchIntercomAnchor: CABLECAR_INTERCOM_AUDIO_POS,
      scoreboardMultiplexGain: 0,
      scoreboardAnchor: CTRL_SCOREBOARD_AUDIO_POS,
      safetyChainRattleGain: 0,
      safetyChainRattleHz: 3300,
      safetyChainAnchor: DAM_SAFETY_CHAIN_AUDIO_POS,
      airReceiverPurgeGain: 0,
      airReceiverPurgePulse: 0,
      airReceiverAnchor: PUMP_AIR_RECEIVER_AUDIO_POS,
      delugeRiserHumGain: 0,
      delugeRiserAnchor: DELUGE_RISER_AUDIO_POS,
      alarmBellCoilGain: 0,
      alarmBellAnchor: CTRL_ALARM_BELL_AUDIO_POS,
      davitCablePingGain: 0, davitCablePingHz: 800, davitCraneAnchor: DAM_DAVIT_CRANE_AUDIO_POS,
      windsockFlutterGain: 0, windsockFlutterHz: 245, tunnelJointDripGain: 0,
      worklightHumGain: 0, hotStickClinkGain: 0, hotStickClinkHz: 2400,
      cornerstoneTrickleGain: 0, cornerstoneTrickleHz: 2150, oilyCanVibrationGain: 0, oilyCanVibrationHz: 330,
      dispatchPhoneCarrierGain: 0, groundPitDripGain: 0,
      fdcCheckValveGain: 0, aframeWindCreakGain: 0,
      stairwellEchoDraftGain: 0, oilWeirSeepGain: 0,
      knoxBoxRainPingGain: 0, handrailWindHumGain: 0,
      lightningFinialCoronaGain: 0, panalarmRelayClickGain: 0,
      pumpOilSlingerGain: 0, blueprintDraftRustleGain: 0,
      stormDrainCatchBasinGain: 0, tramwayBrakeCreakGain: 0,
      bulkheadSeepageDripGain: 0, buriedCableHumGain: 0,
      pendantSwayHumGain: 0, pendantClinkRateHz: 0,
      gratingRainPatterGain: 0, gratingRainBandpassHz: 1450,
      meggerRelayGain: 0, meggerRelayIntervalSec: 0,
      wallRunoffGain: 0, wallRunoffBandpassHz: 920,
      exitSignHumGain: 0, exitSignHumHz: 120,
      mooringRopeCreakGain: 0, mooringRopeCreakRateHz: 0,
      sf6ManifoldHissGain: 0, sf6ManifoldHissHz: 120,
      tunnelIntercomHumGain: 0, tunnelIntercomHumHz: 60,
      gunshotSlapDelayMs: 46, gunshotTailSeconds: 0.45, gunshotLowMidBoostDb: 0, gunshotWetMix: 0.12,
      masterMixHeadroomCeiling: 0.88, masterMixLowpassHz: 12800, masterMixEarlyReflGain: 0.06,
      windStrength: 0,
      isIndoors: false,
    };
    this._suppressorSizzleCount = 0;
    this._lastSuppressorSizzleIntensity = 0;
  }

  getAmbientDetailState() {
    return { ...this._ambientDetailState };
  }

  unlock() {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this._cG();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
      this.noiseBuffer = this._createNoiseBuffer(0.65);
      this.longNoiseBuffer = this._createNoiseBuffer(3.0);
      this.reverbConvolver = this._createConcreteImpulseConvolver();
      this._initSpatialAmbientLoops();
    }
    if (this.ctx.state === 'suspended' && !this.paused) {
      this.ctx.resume().catch(() => {});
    }
  }

  _createConcreteImpulseConvolver() {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * 0.44);
    const ir = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        const t = i / len;
        const decay = Math.pow(1 - t, 2.8);
        // Subtle concrete slap-back reflection spike around 45ms + diffuse tail
        const slap = Math.abs(i - Math.floor(rate * 0.045)) < 40 ? 0.55 : 0;
        data[i] = ((Math.random() * 2 - 1) * decay * 0.55 + slap * (Math.random() * 2 - 1) * 0.3);
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = ir;
    return conv;
  }

  _initSpatialAmbientLoops() {
    if (this._ambientReady || !this.ctx) return;
    this._ambientReady = true;

    const makeLoopNoise = () => {
      const src = this._cB();
      src.buffer = this.longNoiseBuffer;
      src.loop = true;
      return src;
    };

    // 1. Rain Loop (dynamically low-pass muffled indoors vs crisp outdoors!)
    const rainSrc = makeLoopNoise();
    const rainFilter = this._cF();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 3400;
    const rainHp = this._cF();
    rainHp.type = 'highpass';
    rainHp.frequency.value = 420;
    const rainGain = this._cG();
    rainGain.gain.value = 0.0;
    rainSrc.connect(rainHp);
    rainHp.connect(rainFilter);
    rainFilter.connect(rainGain);
    this._cm(rainGain);
    rainSrc.start();

    // 2. Wind Howling Through Steel Towers (bandpass modulated by live storm wind gusts!)
    const windSrc = makeLoopNoise();
    const windFilter = this._cF();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 320;
    windFilter.Q.value = 3.2;
    const windGain = this._cG();
    windGain.gain.value = 0.0;
    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    this._cm(windGain);
    windSrc.start();

    // 3. Distant North Dam Spillway Low-Frequency Waterfall Roar
    const damSrc = makeLoopNoise();
    const damFilter = this._cF();
    damFilter.type = 'lowpass';
    damFilter.frequency.value = 165;
    const damGain = this._cG();
    damGain.gain.value = 0.0;
    damSrc.connect(damFilter);
    damFilter.connect(damGain);
    this._cm(damGain);
    damSrc.start();

    // 4. Transformer A 110kV Electrical Hum (50Hz + 100Hz harmonic pair — spools down when Power A cut!)
    const txOsc1 = this._cO();
    txOsc1.type = 'sawtooth';
    txOsc1.frequency.value = 50;
    const txOsc2 = this._cO();
    txOsc2.type = 'triangle';
    txOsc2.frequency.value = 100;
    const txFilter = this._cF();
    txFilter.type = 'lowpass';
    txFilter.frequency.value = 260;
    const txGain = this._cG();
    txGain.gain.value = 0.0;
    txOsc1.connect(txFilter);
    txOsc2.connect(txFilter);
    txFilter.connect(txGain);
    this._cm(txGain);
    txOsc1.start();
    txOsc2.start();

    // 5. Zone B Drainage Pump Mechanical Motor Rumble (spools down smoothly when Power B cut!)
    const pumpOsc = this._cO();
    pumpOsc.type = 'sawtooth';
    pumpOsc.frequency.value = 68;
    const pumpFilter = this._cF();
    pumpFilter.type = 'lowpass';
    pumpFilter.frequency.value = 190;
    const pumpGain = this._cG();
    pumpGain.gain.value = 0.0;
    pumpOsc.connect(pumpFilter);
    pumpFilter.connect(pumpGain);
    this._cm(pumpGain);
    pumpOsc.start();

    // 6. Control Room Electronics & Cooling Fan Whirr
    const ctrlSrc = makeLoopNoise();
    const ctrlFilter = this._cF();
    ctrlFilter.type = 'bandpass';
    ctrlFilter.frequency.value = 640;
    ctrlFilter.Q.value = 2.4;
    const ctrlGain = this._cG();
    ctrlGain.gain.value = 0.0;
    ctrlSrc.connect(ctrlFilter);
    ctrlFilter.connect(ctrlGain);
    this._cm(ctrlGain);
    ctrlSrc.start();

    // 7. R03: Fine Rain-on-Glass Patter Loop (audible inside Control Room while observation glass panes are intact!)
    const glassSrc = makeLoopNoise();
    const glassHp = this._cF();
    glassHp.type = 'highpass';
    glassHp.frequency.value = 1450;
    const glassBp = this._cF();
    glassBp.type = 'bandpass';
    glassBp.frequency.value = 2450;
    glassBp.Q.value = 2.2;
    const glassPatterGain = this._cG();
    glassPatterGain.gain.value = 0.0;
    glassSrc.connect(glassHp);
    glassHp.connect(glassBp);
    glassBp.connect(glassPatterGain);
    this._cm(glassPatterGain);
    glassSrc.start();

    // 8. R04: Subterranean Hydroelectric Turbine Generator Hum (50Hz + 100Hz + subtle bearing whine, low-pass grounded!)
    const turbOsc50 = this._cO();
    turbOsc50.type = 'sine';
    turbOsc50.frequency.value = 50;
    const turbOsc100 = this._cO();
    turbOsc100.type = 'triangle';
    turbOsc100.frequency.value = 100;
    const turb100Mix = this._cG();
    turb100Mix.gain.value = 0.42;
    const turbBearing = this._cO();
    turbBearing.type = 'sine';
    turbBearing.frequency.value = 216;
    const turbBearingMix = this._cG();
    turbBearingMix.gain.value = 0.09;
    const turbFilter = this._cF();
    turbFilter.type = 'lowpass';
    turbFilter.frequency.value = 235;
    const turbGain = this._cG();
    turbGain.gain.value = 0.0;
    turbOsc50.connect(turbFilter);
    turbOsc100.connect(turb100Mix);
    turb100Mix.connect(turbFilter);
    turbBearing.connect(turbBearingMix);
    turbBearingMix.connect(turbFilter);
    turbFilter.connect(turbGain);
    this._cm(turbGain);
    turbOsc50.start();
    turbOsc100.start();
    turbBearing.start();

    // 9. R05 Pillar 6: High-frequency metallic sheet-roof rain-tapping ambience beneath Zone B pump canopy & Dam Crest cable-car roof!
    const canopySrc = makeLoopNoise();
    const canopyHp = this._cF();
    canopyHp.type = 'highpass';
    canopyHp.frequency.value = 2150;
    const canopyBp1 = this._cF();
    canopyBp1.type = 'bandpass';
    canopyBp1.frequency.value = 3650;
    canopyBp1.Q.value = 4.6;
    const canopyBp2 = this._cF();
    canopyBp2.type = 'bandpass';
    canopyBp2.frequency.value = 5450;
    canopyBp2.Q.value = 5.4;
    const canopyRainGain = this._cG();
    canopyRainGain.gain.value = 0.0;
    canopySrc.connect(canopyHp);
    canopyHp.connect(canopyBp1);
    canopyHp.connect(canopyBp2);
    canopyBp1.connect(canopyRainGain);
    canopyBp2.connect(canopyRainGain);
    this._cm(canopyRainGain);
    canopySrc.start();

    // 10. R06 Pillar 5: High-altitude aeolian wind singing across tensioned steel aerial tramway cables on exposed Dam Crest!
    const cableWindSrc = makeLoopNoise();
    const cableWindBp1 = this._cF();
    cableWindBp1.type = 'bandpass';
    cableWindBp1.frequency.value = 315;
    cableWindBp1.Q.value = 13.5;
    const cableWindBp2 = this._cF();
    cableWindBp2.type = 'bandpass';
    cableWindBp2.frequency.value = 628;
    cableWindBp2.Q.value = 15.0;
    const cableSingOsc = this._cO();
    cableSingOsc.type = 'sine';
    cableSingOsc.frequency.value = 314;
    const cableSingOscMix = this._cG();
    cableSingOscMix.gain.value = 0.14;
    const cableWindGain = this._cG();
    cableWindGain.gain.value = 0.0;
    cableWindSrc.connect(cableWindBp1);
    cableWindSrc.connect(cableWindBp2);
    cableWindBp1.connect(cableWindGain);
    cableWindBp2.connect(cableWindGain);
    cableSingOsc.connect(cableSingOscMix);
    cableSingOscMix.connect(cableWindGain);
    this._cm(cableWindGain);
    cableWindSrc.start();
    cableSingOsc.start();

    // 11. R09 Pillar 6: Very quiet grounded 120Hz aged fluorescent magnetic ballast hum (powered Control Room indoors only!)
    const ballastOsc120 = this._cO();
    ballastOsc120.type = 'triangle';
    ballastOsc120.frequency.value = 120;
    const ballastOsc240 = this._cO();
    ballastOsc240.type = 'sine';
    ballastOsc240.frequency.value = 240;
    const ballast240Mix = this._cG();
    ballast240Mix.gain.value = 0.28;
    const ballastLp = this._cF();
    ballastLp.type = 'lowpass';
    ballastLp.frequency.value = 420;
    const ballastGain = this._cG();
    ballastGain.gain.value = 0.0;
    ballastOsc120.connect(ballastLp);
    ballastOsc240.connect(ballast240Mix);
    ballast240Mix.connect(ballastLp);
    ballastLp.connect(ballastGain);
    this._cm(ballastGain);
    ballastOsc120.start();
    ballastOsc240.start();

    // 12. R09 Pillar 6: Subtle rainwater trickling into cast-iron floor drainage trenches (Spawn Tunnel & Courtyard perimeter!)
    const drainSrc = makeLoopNoise();
    const drainHp = this._cF();
    drainHp.type = 'highpass';
    drainHp.frequency.value = 960;
    const drainBp1 = this._cF();
    drainBp1.type = 'bandpass';
    drainBp1.frequency.value = 1680;
    drainBp1.Q.value = 3.6;
    const drainBp2 = this._cF();
    drainBp2.type = 'bandpass';
    drainBp2.frequency.value = 3050;
    drainBp2.Q.value = 4.6;
    const drainGain = this._cG();
    drainGain.gain.value = 0.0;
    drainSrc.connect(drainHp);
    drainHp.connect(drainBp1);
    drainHp.connect(drainBp2);
    drainBp1.connect(drainGain);
    drainBp2.connect(drainGain);
    this._cm(drainGain);
    drainSrc.start();

    // 13. R10 Pillar 5: Deep low-frequency hydraulic sluice-gate structural vibration rumble near Dam Crest hoists!
    const sluiceSrc = makeLoopNoise();
    const sluiceLp = this._cF();
    sluiceLp.type = 'lowpass';
    sluiceLp.frequency.value = 92;
    const sluiceOsc34 = this._cO();
    sluiceOsc34.type = 'sine';
    sluiceOsc34.frequency.value = 34;
    const sluiceOsc51 = this._cO();
    sluiceOsc51.type = 'triangle';
    sluiceOsc51.frequency.value = 51;
    const sluiceOscMix = this._cG();
    sluiceOscMix.gain.value = 0.24;
    const sluiceGain = this._cG();
    sluiceGain.gain.value = 0.0;
    sluiceSrc.connect(sluiceLp);
    sluiceLp.connect(sluiceGain);
    sluiceOsc34.connect(sluiceOscMix);
    sluiceOsc51.connect(sluiceOscMix);
    sluiceOscMix.connect(sluiceLp);
    this._cm(sluiceGain);
    sluiceSrc.start();
    sluiceOsc34.start();
    sluiceOsc51.start();

    // 14. R11 Pillar 6: Ultra-subtle rain-on-110kV HV ceramic insulator electrostatic corona crackle near Zone A transformers!
    const coronaSrc = makeLoopNoise();
    const coronaHp = this._cF();
    coronaHp.type = 'highpass';
    coronaHp.frequency.value = 3400;
    const coronaBp1 = this._cF();
    coronaBp1.type = 'bandpass';
    coronaBp1.frequency.value = 4950;
    coronaBp1.Q.value = 4.2;
    const coronaBp2 = this._cF();
    coronaBp2.type = 'bandpass';
    coronaBp2.frequency.value = 7800;
    coronaBp2.Q.value = 5.4;
    const coronaGain = this._cG();
    coronaGain.gain.value = 0.0;
    coronaSrc.connect(coronaHp);
    coronaHp.connect(coronaBp1);
    coronaHp.connect(coronaBp2);
    coronaBp1.connect(coronaGain);
    coronaBp2.connect(coronaGain);
    this._cm(coronaGain);
    coronaSrc.start();

    // 15. R12 Pillar 6: Subtle Dam Crest anemometer 3-cup spin & weather-mast wind-bearing whir (y >= 9.5 outdoors!)
    const anemoSrc = makeLoopNoise();
    const anemoBp = this._cF();
    anemoBp.type = 'bandpass';
    anemoBp.frequency.value = 680;
    anemoBp.Q.value = 4.5;
    const anemoOsc = this._cO();
    anemoOsc.type = 'triangle';
    anemoOsc.frequency.value = 210;
    const anemoOscMix = this._cG();
    anemoOscMix.gain.value = 0.16;
    const anemoGain = this._cG();
    anemoGain.gain.value = 0.0;
    anemoSrc.connect(anemoBp);
    anemoBp.connect(anemoGain);
    anemoOsc.connect(anemoOscMix);
    anemoOscMix.connect(anemoGain);
    this._cm(anemoGain);
    anemoSrc.start();
    anemoOsc.start();

    // 16. R14 Pillar 5: Zone A Substation chain-link fence wind-rattle (filtered metallic bandpass pings/rattles!)
    const fenceSrc = makeLoopNoise();
    const fenceBp1 = this._cF();
    fenceBp1.type = 'bandpass';
    fenceBp1.frequency.value = 1480;
    fenceBp1.Q.value = 6.2;
    const fenceBp2 = this._cF();
    fenceBp2.type = 'bandpass';
    fenceBp2.frequency.value = 2860;
    fenceBp2.Q.value = 7.4;
    const fenceGain = this._cG();
    fenceGain.gain.value = 0.0;
    fenceSrc.connect(fenceBp1);
    fenceSrc.connect(fenceBp2);
    fenceBp1.connect(fenceGain);
    fenceBp2.connect(fenceGain);
    this._cm(fenceGain);
    fenceSrc.start();

    // 17. R14 Pillar 5: Dam Crest portal gantry crane steel creak (95-240 Hz metallic groan in storm gusts!)
    const gantrySrc = makeLoopNoise();
    const gantryBp = this._cF();
    gantryBp.type = 'bandpass';
    gantryBp.frequency.value = 155;
    gantryBp.Q.value = 8.5;
    const gantryOsc = this._cO();
    gantryOsc.type = 'sawtooth';
    gantryOsc.frequency.value = 132;
    const gantryOscLp = this._cF();
    gantryOscLp.type = 'lowpass';
    gantryOscLp.frequency.value = 240;
    const gantryOscMix = this._cG();
    gantryOscMix.gain.value = 0.22;
    const gantryGain = this._cG();
    gantryGain.gain.value = 0.0;
    gantrySrc.connect(gantryBp);
    gantryBp.connect(gantryGain);
    gantryOsc.connect(gantryOscLp);
    gantryOscLp.connect(gantryOscMix);
    gantryOscMix.connect(gantryGain);
    this._cm(gantryGain);
    gantrySrc.start();
    gantryOsc.start();

    // 18. R15 Pillar 5: Control Room FACP enclosure subtle 60Hz/120Hz electronics hum (indoors localized at north wall FACP!)
    const facpOsc60 = this._cO();
    facpOsc60.type = 'sine';
    facpOsc60.frequency.value = 60;
    const facpOsc120 = this._cO();
    facpOsc120.type = 'triangle';
    facpOsc120.frequency.value = 120;
    const facp120Mix = this._cG();
    facp120Mix.gain.value = 0.36;
    const facpLp = this._cF();
    facpLp.type = 'lowpass';
    facpLp.frequency.value = 310;
    const facpGain = this._cG();
    facpGain.gain.value = 0.0;
    facpOsc60.connect(facpLp);
    facpOsc120.connect(facp120Mix);
    facp120Mix.connect(facpLp);
    facpLp.connect(facpGain);
    this._cm(facpGain);
    facpOsc60.start();
    facpOsc120.start();

    // 19..59. Compacted spatial ambient loops (R16..R40 — 100% identical WebAudio graphs via declarative helpers!)
    const mkOsc = (tp, f) => { const o = this._cO(); o.type = tp; o.frequency.value = f; return o; };
    const mkBp = (f, q) => { const b = this._cF(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; return b; };
    const mkLp = (f) => { const b = this._cF(); b.type = 'lowpass'; b.frequency.value = f; return b; };
    const mkG = (v = 0) => { const g = this._cG(); g.gain.value = v; return g; };
    const mkNL = (f, q) => { const s = makeLoopNoise(), b = mkBp(f, q), g = mkG(0); s.connect(b); b.connect(g); this._cm(g); s.start(); return [b, g]; };
    const mkOL = (tp, f, bf, q) => { const o = mkOsc(tp, f), b = mkBp(bf, q), g = mkG(0); o.connect(b); b.connect(g); this._cm(g); o.start(); return [o, b, g]; };
    const mkDL = (t1, f1, t2, f2, m, bf, q, lp = false) => {
      const o1 = mkOsc(t1, f1), o2 = mkOsc(t2, f2), mx = mkG(m), fl = lp ? mkLp(bf) : mkBp(bf, q), g = mkG(0);
      o1.connect(fl); o2.connect(mx); mx.connect(fl); fl.connect(g); this._cm(g); o1.start(); o2.start(); return g;
    };
    const mkNOL = (bf, q, ot, of, om, direct = false) => {
      const s = makeLoopNoise(), b = mkBp(bf, q), o = mkOsc(ot, of), m = mkG(om), g = mkG(0);
      s.connect(b); b.connect(g); o.connect(m); m.connect(direct ? g : b); this._cm(g); s.start(); o.start(); return [b, o, g];
    };
    const txFanSrc = makeLoopNoise(), txFanBp = mkBp(192, 5), txFanOsc1 = mkOsc('triangle', 178), txFanOsc2 = mkOsc('sine', 212), txFanM = mkG(0.24), txFanGain = mkG(0);
    txFanSrc.connect(txFanBp); txFanOsc1.connect(txFanM); txFanOsc2.connect(txFanM); txFanM.connect(txFanBp); txFanBp.connect(txFanGain); this._cm(txFanGain);
    txFanSrc.start(); txFanOsc1.start(); txFanOsc2.start();
    const sosCarrierGain = mkDL('sine', 420, 'triangle', 840, 0.22, 460, 4.2);
    const [, , floodBallastGain] = mkOL('sawtooth', 120, 120, 9.5);
    const hpuGain = mkDL('triangle', 145, 'sine', 290, 0.28, 480, 1, true);
    const chartServoGain = mkDL('triangle', 235, 'sine', 470, 0.24, 620, 1, true);
    const [bbBp, bbOsc, busbarAeolianGain] = mkNOL(295, 11.5, 'sine', 292, 0.16, true);
    const [slBp, slOsc, stoplogWindGain] = mkNOL(485, 13.5, 'sine', 482, 0.12, true);
    const [pwBp, pwOsc, pierShearGain] = mkNOL(105, 3.2, 'triangle', 96, 0.22);
    const relayRectGain = mkDL('sawtooth', 120, 'triangle', 240, 0.26, 120, 6.4);
    const cbSrc = makeLoopNoise(), cbBp1 = mkBp(640, 4.4), cbBp2 = mkBp(1480, 5.2), catchBasinGain = mkG(0);
    cbSrc.connect(cbBp1); cbSrc.connect(cbBp2); cbBp1.connect(catchBasinGain); cbBp2.connect(catchBasinGain); this._cm(catchBasinGain); cbSrc.start();
    const [tvBp, tunnelVentGain] = mkNL(185, 2.8);
    const damSirenGain = mkDL('triangle', 100, 'sine', 200, 0.22, 120, 4.8);
    const [pgOsc, pgBp, plazaGateGain] = mkOL('sawtooth', 168, 265, 8.5);
    const psSrc = makeLoopNoise(), psLp = mkLp(95), psO1 = mkOsc('sine', 64), psO2 = mkOsc('triangle', 84), psM = mkG(0.28), penstockFlowGain = mkG(0);
    psSrc.connect(psLp); psO1.connect(psM); psO2.connect(psM); psM.connect(psLp); psLp.connect(penstockFlowGain); this._cm(penstockFlowGain);
    psSrc.start(); psO1.start(); psO2.start();
    const [fmBp, , fireMainGain] = mkNOL(215, 5.4, 'sine', 138, 0.24);
    const [swBp, swOsc, stillingWellGain] = mkNOL(260, 7.2, 'sine', 240, 0.18);
    const [ctBp, , ctCoronaGain] = mkNOL(5600, 3.8, 'sine', 120, 0.08, true);
    const [dsfBp, duplexStrainerGain] = mkNL(1650, 2.6);
    const dispatchIntercomGain = mkDL('sine', 120, 'triangle', 240, 0.18, 180, 4.2);
    const scoreboardMultiplexGain = mkDL('sine', 400, 'triangle', 800, 0.24, 600, 3.4);
    const [scBp, safetyChainRattleGain] = mkNL(3300, 6.2);
    const [arBp, airReceiverPurgeGain] = mkNL(2800, 2.8);
    const [drBp, drOsc, delugeRiserHumGain] = mkNOL(235, 6.5, 'sine', 218, 0.18);
    const alarmBellCoilGain = mkDL('sine', 60, 'triangle', 120, 0.32, 120, 6.0);
    const [dcBp, dcOsc, davitCablePingGain] = mkNOL(800, 11.0, 'sine', 800, 0.14);
    const [wsBp, windsockFlutterGain] = mkNL(245, 3.4);
    const [tdOsc, , tunnelJointDripGain] = mkOL('sine', 1280, 1280, 9.0);
    const worklightHumGain = mkDL('sine', 60, 'triangle', 120, 0.35, 120, 4.8);
    const [hsBp, hotStickClinkGain] = mkNL(2400, 9.5);
    const [csBp, cornerstoneTrickleGain] = mkNL(2150, 4.2);
    const [ocBp, ocOsc, oilyCanVibrationGain] = mkNOL(330, 7.5, 'triangle', 310, 0.22);
    const dispatchPhoneCarrierGain = mkDL('sine', 440, 'sine', 480, 0.45, 460, 8.0);
    const [gpOsc, , groundPitDripGain] = mkOL('sine', 820, 820, 10.0);
    const [fvOsc, , fdcCheckValveGain] = mkOL('sine', 135, 160, 4.5);
    const [afBp, aframeWindCreakGain] = mkNL(1650, 5.2);
    const [seBp, stairwellEchoDraftGain] = mkNL(310, 4.2);
    const [owBp, oilWeirSeepGain] = mkNL(1180, 6.0);
    const [kbBp, knoxBoxRainPingGain] = mkNL(1850, 8.5);
    const [hrBp, handrailWindHumGain] = mkNL(420, 7.5);
    const [fcBp, lightningFinialCoronaGain] = mkNL(4800, 5.2);
    const [prOsc, , panalarmRelayClickGain] = mkOL('triangle', 1420, 1650, 7.5);

    this._ambNodes = {
      rainFilter,
      rainGain,
      windFilter,
      windGain,
      damGain,
      txOsc1,
      txOsc2,
      txGain,
      pumpOsc,
      pumpGain,
      ctrlGain,
      glassPatterGain,
      canopyRainGain,
      cableWindBp1,
      cableWindBp2,
      cableSingOsc,
      cableWindGain,
      turbOsc50,
      turbOsc100,
      turbBearing,
      turbGain,
      ballastOsc120,
      ballastGain,
      drainGain,
      sluiceGain,
      coronaGain,
      anemoBp,
      anemoOsc,
      anemoGain,
      fenceBp1,
      fenceBp2,
      fenceGain,
      gantryBp,
      gantryOsc,
      gantryGain,
      facpGain,
      txFanBp,
      txFanOsc1,
      txFanOsc2,
      txFanGain,
      sosCarrierGain,
      floodBallastGain,
      hpuGain,
      chartServoGain,
      bbBp,
      bbOsc,
      busbarAeolianGain,
      slBp,
      slOsc,
      stoplogWindGain,
      pwBp,
      pwOsc,
      pierShearGain,
      relayRectGain,
      cbBp1,
      cbBp2,
      catchBasinGain,
      tvBp,
      tunnelVentGain,
      damSirenGain,
      pgOsc,
      pgBp,
      plazaGateGain,
      psLp,
      psO1,
      psO2,
      penstockFlowGain,
      fmBp,
      fireMainGain,
      swBp,
      swOsc,
      stillingWellGain,
      ctBp,
      ctCoronaGain,
      dsfBp,
      duplexStrainerGain,
      dispatchIntercomGain,
      scoreboardMultiplexGain,
      scBp,
      safetyChainRattleGain,
      arBp,
      airReceiverPurgeGain,
      drBp,
      drOsc,
      delugeRiserHumGain,
      alarmBellCoilGain,
      dcBp,
      dcOsc,
      davitCablePingGain,
      wsBp,
      windsockFlutterGain,
      tdOsc,
      tunnelJointDripGain,
      worklightHumGain,
      hsBp,
      hotStickClinkGain,
      csBp,
      cornerstoneTrickleGain,
      ocBp,
      ocOsc,
      oilyCanVibrationGain,
      dispatchPhoneCarrierGain,
      gpOsc,
      groundPitDripGain,
      fvOsc,
      fdcCheckValveGain,
      afBp,
      aframeWindCreakGain,
      seBp,
      stairwellEchoDraftGain,
      owBp,
      oilWeirSeepGain,
      kbBp,
      knoxBoxRainPingGain,
      hrBp,
      handrailWindHumGain,
      fcBp,
      lightningFinialCoronaGain,
      prOsc,
      panalarmRelayClickGain,
    };
  }

  setVolume(vol) {
    this.volume = Math.max(0, Math.min(1, Number(vol) || 0));
    if (this.masterGain && this.ctx) {
      _st(this.masterGain.gain, this.volume, this.ctx.currentTime, 0.02);
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (!this.ctx) return;
    if (this.paused) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  resetLoops() {
    this._alarmTimer = 0;
    this._powerALevel = 1.0;
    this._powerBLevel = 1.0;
    this._turbineLevel = 1.0;
    this._pendingThunderTimers.length = 0;
    this._sprintExertion = 0;
    this._breathCooldown = 0;
    this._enemyGruntCooldown = 0;
    this._relayClickTimer = 2.4;
    this._pipeTickTimer = 3.1;
    this._facpTickTimer = 3.8;
    this._sosRelayTimer = 2.6;
    this._hpuSolenoidTimer = 3.4;
    this._chartStepTimer = 0.65;
    this._alarmPrinterTimer = 3.2;
    this._hoistClinkTimer = 4.1;
    this._timeclockTickTimer = 1.0;
    this._timeclockPhase = 0;
    for (const id of this._reloadTimers) clearTimeout(id);
    this._reloadTimers.length = 0;
    this.stopWinchLoop();
  }

  update(dt, ctxState) {
    const {
      alarmActive,
      winchStarted,
      paused,
      playerPos = null,
      isIndoors = false,
      inControlRoom = false,
      inPumpHouse: inPumpHouseArg = null,
      underMetalCanopy = false,
      brokenWindowCount = 0,
      crackedWindowCount = 0,
      totalWindowCount = 2,
      isSprinting = false,
      powerACut = false,
      powerBCut = false,
      paAlarmGain = 1.0,
      timeSeconds = 0,
    } = ctxState;

    if (paused) return;

    const acoustic = computeControlRoomAcousticOpenness({
      isIndoors,
      inControlRoom,
      brokenWindowCount,
      crackedWindowCount,
      totalWindowCount,
    });

    // 1. Alarm pulse & Winch motor
    if (alarmActive) {
      this._alarmTimer -= dt;
      if (this._alarmTimer <= 0) {
        this._alarmTimer = 1.65;
        this._playAlarmPulse(paAlarmGain);
      }
    } else {
      this._alarmTimer = 0;
    }

    if (winchStarted) {
      this._ensureWinchLoop();
    } else {
      this.stopWinchLoop();
    }

    // 2. Smooth power spool-down envelopes for Transformer A, Pump B & Subterranean Hydroelectric Turbines
    const targetA = powerACut ? 0 : 1;
    const targetB = powerBCut ? 0 : 1;
    this._powerALevel += (targetA - this._powerALevel) * Math.min(1, dt * 1.4);
    this._powerBLevel += (targetB - this._powerBLevel) * Math.min(1, dt * 1.1);
    const targetTurb = powerACut && powerBCut ? 0.0 : powerACut || powerBCut ? 0.55 : 1.0;
    if (targetTurb < this._turbineLevel) {
      // Smooth ~2.5s turbine generator wind-down into dark-facility silence when both banks are cut!
      this._turbineLevel = Math.max(targetTurb, this._turbineLevel - dt * (targetTurb === 0 ? 0.40 : 0.72));
    } else {
      this._turbineLevel = Math.min(targetTurb, this._turbineLevel + dt * 1.2);
    }

    // 3. Speed-of-sound delayed distant thunder (cold-alpine 7°C propagation delay!)
    const lightning = computeStormLightning(timeSeconds);
    if (lightning > 0.72 && this._lastLightningPeak <= 0.72) {
      this._pendingThunderTimers.push(computeAlpineThunderDelaySeconds(720, 7.0));
    }
    this._lastLightningPeak = lightning;
    for (let i = this._pendingThunderTimers.length - 1; i >= 0; i -= 1) {
      this._pendingThunderTimers[i] -= dt;
      if (this._pendingThunderTimers[i] <= 0) {
        this._pendingThunderTimers.splice(i, 1);
        this._playDistantThunder(acoustic);
      }
    }

    if (this._enemyGruntCooldown > 0) {
      this._enemyGruntCooldown = Math.max(0, this._enemyGruntCooldown - dt);
    }

    // 4. Post-sprint exertion breathing puffs!
    if (isSprinting) {
      this._sprintExertion = Math.min(1.0, this._sprintExertion + dt * 0.34);
    } else {
      if (this._sprintExertion > 0.38) {
        this._breathCooldown -= dt;
        if (this._breathCooldown <= 0) {
          this._playExertionBreath(this._sprintExertion);
          this._breathCooldown = 0.85;
        }
      }
      this._sprintExertion = Math.max(0, this._sprintExertion - dt * 0.22);
    }

    // 5. Update 3D spatialized ambient mix (distance attenuation + broken-window storm penetration!)
    const wind = getWindGust(timeSeconds);
    if (playerPos) {
      const fenceRattleGain = computeFenceRattleGain(playerPos, wind.strength, isIndoors, acoustic.openness);
      const gantryCreakGain = computeGantryCreakGain(playerPos, wind.strength, isIndoors);
      const gantryCreakHz = Number((95 + wind.strength * 105 + (0.5 + 0.5 * Math.sin(timeSeconds * 0.42)) * 40).toFixed(1));
      const facpHumGain = computeFacpHumGain(playerPos, inControlRoom, isIndoors);
      const transformerFanGain = computeTransformerFanGain(playerPos, powerACut, isIndoors);
      const transformerFanHz = Number((174 + 34 * (0.5 + 0.5 * Math.sin(timeSeconds * 0.9)) * Math.max(0.2, this._powerALevel)).toFixed(1));
      const sosStanchionGain = computeSosStanchionGain(playerPos, isIndoors);
      const floodlightBallast = computeFloodlightBallastGain(playerPos, powerACut, powerBCut, isIndoors);
      const spillwayHpu = computeSpillwayHpuGain(playerPos, powerACut, powerBCut, isIndoors);
      const chartRecorder = computeChartRecorderGain(playerPos, powerACut, powerBCut, isIndoors);
      const busbarAeolian = computeBusbarAeolianGain(playerPos, wind.strength, isIndoors);
      const stoplogWind = computeStoplogWindGain(playerPos, wind.strength, isIndoors);
      const pierWaterShear = computePierWaterShearGain(playerPos, isIndoors);
      const pierWaterShearHz = +(105 + 18 * Math.sin(timeSeconds * 0.55) + 10 * Math.cos(timeSeconds * 1.18)).toFixed(1);
      const relayRectifier = computeRelayRectifierGain(playerPos, powerACut, isIndoors);
      const catchBasinGurgle = computeCatchBasinGurgleGain(playerPos, isIndoors);
      const alarmPrinter = computeAlarmPrinterGain(playerPos, isIndoors);
      const hoistChainClink = computeHoistChainClinkGain(playerPos, wind.strength, isIndoors);
      const tunnelVentDraft = computeTunnelVentDraftGain(playerPos, isIndoors);
      const damSirenHum = computeDamSirenHumGain(playerPos, isIndoors);
      const plazaGateCreak = computePlazaGateWindGain(playerPos, isIndoors, wind.strength);
      const penstockFlow = computePenstockFlowGain(playerPos, isIndoors);
      const penstockFlowHz = +(75 + 14 * Math.sin(timeSeconds * 0.38) + 6 * Math.cos(timeSeconds * 0.91)).toFixed(1);
      const fireMainHum = computeFireMainHumGain(playerPos, isIndoors);
      const stillingWellSlosh = computeStillingWellSloshGain(playerPos, isIndoors);
      const stillingWellSloshHz = +(260 + 62 * Math.sin(timeSeconds * 1.15) + 18 * Math.cos(timeSeconds * 2.35)).toFixed(1);
      const timeclockTick = computeTimeclockTickGain(playerPos, isIndoors);
      const ctCorona = computeCtCoronaGain(playerPos, powerACut, isIndoors);
      const duplexStrainerFlow = computeDuplexStrainerFlowGain(playerPos, isIndoors, powerBCut);
      const duplexStrainerHz = +(1650 + 420 * Math.sin(timeSeconds * 1.35) + 180 * Math.cos(timeSeconds * 2.75)).toFixed(1);
      const dispatchIntercomHum = computeDispatchIntercomHumGain(playerPos, isIndoors);
      const scoreboardMultiplexGain = computeScoreboardMultiplexGain(playerPos, isIndoors, powerACut, powerBCut);
      const safetyChainRattleGain = computeSafetyChainRattleGain(playerPos, wind.strength, isIndoors);
      const safetyChainRattleHz = +(3300 + 520 * Math.sin(timeSeconds * 2.15) + 260 * Math.cos(timeSeconds * 4.35)).toFixed(1);
      const airReceiverPurgeGain = computeAirReceiverPurgeGain(playerPos, isIndoors, powerBCut, timeSeconds);
      const airReceiverPurgePulse = airReceiverPurgeGain > 0 ? _cycPulse(timeSeconds, 11.0, 0.6) : 0;
      const delugeRiserHumGain = computeDelugeRiserHumGain(playerPos, wind.strength, isIndoors);
      const alarmBellCoilGain = computeAlarmBellCoilGain(playerPos, isIndoors, powerACut, powerBCut);
      const davitCablePingGain = computeDavitCablePingGain(playerPos, wind.strength, isIndoors);
      const davitCablePingHz = +(800 + 110 * Math.sin(timeSeconds * 1.45) + 55 * Math.cos(timeSeconds * 3.15)).toFixed(1);
      const windsockFlutterGain = computeWindsockFlutterGain(playerPos, wind.strength, isIndoors);
      const windsockFlutterHz = +(160 + _cl01(wind.strength) * 185 + 35 * (0.5 + 0.5 * Math.sin(timeSeconds * 2.8))).toFixed(1);
      const tunnelJointDripGain = computeTunnelJointDripGain(playerPos, isIndoors, timeSeconds);
      const worklightHumGain = computeWorklightHumGain(playerPos, isIndoors, powerBCut);
      const hotStickClinkGain = computeHotStickRackClinkGain(playerPos, wind.strength, isIndoors);
      const hotStickClinkHz = +(1800 + _cl01(wind.strength) * 1120 + 280 * (0.5 + 0.5 * Math.sin(timeSeconds * 3.1))).toFixed(1);
      const rainLvl = Number.isFinite(ctxState.rainIntensity) ? ctxState.rainIntensity : 1.0;
      const cornerstoneTrickleGain = computeCornerstoneRainTrickleGain(playerPos, rainLvl, isIndoors);
      const cornerstoneTrickleHz = +(1400 + _cl01(rainLvl) * 1150 + 450 * (0.5 + 0.5 * Math.sin(timeSeconds * 2.4))).toFixed(1);
      const oilyCanVibrationGain = computeOilyCanVibrationGain(playerPos, isIndoors, powerBCut);
      const oilyCanVibrationHz = +(260 + 160 * (0.5 + 0.5 * Math.sin(timeSeconds * 4.2 + Math.cos(timeSeconds * 1.9)))).toFixed(1);
      const dispatchPhoneCarrierGain = computeDispatchPhoneCarrierGain(playerPos, isIndoors, powerACut, powerBCut);
      const groundPitDripGain = computeGroundPitDripGain(playerPos, rainLvl, isIndoors, timeSeconds);
      const fdcCheckValveGain = computeFdcCheckValveGain(playerPos, powerBCut, isIndoors, timeSeconds);
      const aframeWindCreakGain = computeAframeWindCreakGain(playerPos, rainLvl, isIndoors, timeSeconds);
      const stairwellEchoDraftGain = computeStairwellEchoDraftGain(playerPos, rainLvl, isIndoors, timeSeconds);
      const oilWeirSeepGain = computeOilWeirSeepGain(playerPos, rainLvl, isIndoors, timeSeconds);
      const knoxBoxRainPingGain = computeKnoxBoxRainPingGain(playerPos, rainLvl, isIndoors, timeSeconds);
      const handrailWindHumGain = computeHandrailWindHumGain(playerPos, rainLvl, isIndoors, timeSeconds);
      const lightningFinialCoronaGain = computeLightningFinialCoronaGain(playerPos, powerACut, rainLvl, isIndoors, timeSeconds);
      const panalarmRelayClickGain = computePanalarmRelayClickGain(playerPos, isIndoors, powerACut, powerBCut, timeSeconds);
      const pumpOilSlingerGain = computePumpOilSlingerGain(playerPos, powerBCut, isIndoors, timeSeconds);
      const blueprintDraftRustleGain = computeBlueprintDraftRustleGain(playerPos, isIndoors, powerACut, powerBCut, timeSeconds);
      const stormDrainCatchBasinGain = computeStormDrainCatchBasinGain(playerPos, rainLvl, isIndoors, timeSeconds);
      const tramwayBrakeCreakGain = computeTramwayBrakeCreakGain(playerPos, rainLvl, isIndoors, timeSeconds);
      const bulkheadSeepageDripGain = computeBulkheadSeepageDripGain(playerPos, rainLvl, isIndoors, timeSeconds);
      const buriedCableHumGain = computeBuriedCableHumGain(playerPos, powerACut, isIndoors, timeSeconds);
      const pendantSway = computePendantCableSwayHum(wind.strength, isIndoors ? 0.65 : 0.25);
      const nearPendant = dist3(playerPos, PUMP_HOIST_AUDIO_POS) < 20;
      const onCatwalkGrating = Boolean(ctxState.onMetalGrating ?? (!isIndoors && playerPos.x <= -38.0 && playerPos.x >= -50.8 && playerPos.z >= 15.0 && playerPos.z <= 34.5));
      const gratingRain = computeGratingRainPatterGain(onCatwalkGrating, rainLvl);
      const inCtrlBench = Boolean(inControlRoom || (isIndoors && playerPos.z <= -9.8 && playerPos.z >= -22.0 && Math.abs(playerPos.x) <= 10.6));
      const meggerRelay = computeMeggerRelayClickGain(inCtrlBench && Boolean(ctxState.powerRestored ?? !(powerACut && powerBCut)), dist3(playerPos, { x: 1.48, y: 5.04, z: -17.80 }));
      const wallRunoff = computeRetainingWallRunoffGain(isIndoors ? rainLvl * 0.14 : rainLvl, dist3(playerPos, { x: -6.45, y: 5.04, z: -9.70 }));
      const exitHum = computeExitSignBallastHum(Boolean(inControlRoom || isIndoors), dist3(playerPos, { x: 0, y: 7.67, z: -17.25 }));
      const mooringCreak = computeMooringRopeCreakGain(isIndoors ? 0 : (Number.isFinite(ctxState.windSpeed) ? ctxState.windSpeed : wind.strength), dist3(playerPos, { x: 2.55, y: 10.08, z: -43.15 }));
      const sf6Hiss = computeSf6ManifoldHissGain(dist3(playerPos, { x: -49.11, y: 4.86, z: 0.78 }), Boolean(powerACut));
      const inTunnel = Boolean(ctxState.inTunnel ?? (isIndoors && playerPos.z >= 45.0 && playerPos.z <= 54.0 && Math.abs(playerPos.x) <= 7.2));
      const intercomHum = computeTunnelIntercomLineHum(inTunnel, dist3(playerPos, { x: -6.14, y: 1.24, z: 46.12 }));
      const revZone = ctxState.zoneTag || (inTunnel ? 'tunnel' : inControlRoom ? 'control' : 'plaza');
      const gunRev = computeConcreteGunshotReverbProfile(revZone, Boolean(isIndoors));
      const masterMix = computeCommercialMasterMixProfile(Boolean(isIndoors), Boolean(ctxState.powerRestored ?? !(powerACut && powerBCut)), rainLvl);
      this._lastMasterMixProfile = masterMix;
      Object.assign(this._ambientDetailState, {
        fenceRattleGain, gantryCreakGain, gantryCreakHz, facpHumGain,
        facpActive: facpHumGain > 0.001, inControlRoom: Boolean(inControlRoom),
        transformerFanGain, transformerFanActive: transformerFanGain > 0.001, transformerFanHz,
        sosStanchionGain, sosStanchionActive: sosStanchionGain > 0.001,
        floodlightBallast, floodlightBallastActive: floodlightBallast > 0.001,
        spillwayHpu, spillwayHpuActive: spillwayHpu > 0.001,
        chartRecorder, chartRecorderActive: chartRecorder > 0.001,
        busbarAeolian, stoplogWind, pierWaterShear, pierWaterShearHz,
        relayRectifier, relayRectifierActive: relayRectifier > 0.001,
        catchBasinGurgle, alarmPrinter, alarmPrinterActive: alarmPrinter > 0.001,
        hoistChainClink, tunnelVentDraft, damSirenHum, plazaGateCreak,
        penstockFlow, penstockFlowHz, fireMainHum,
        stillingWellSlosh, stillingWellSloshHz, timeclockTick, ctCorona,
        duplexStrainerFlow, duplexStrainerHz, dispatchIntercomHum,
        scoreboardMultiplexGain, safetyChainRattleGain, safetyChainRattleHz,
        airReceiverPurgeGain, airReceiverPurgePulse, delugeRiserHumGain,
        alarmBellCoilGain, davitCablePingGain, davitCablePingHz,
        windsockFlutterGain, windsockFlutterHz, tunnelJointDripGain,
        worklightHumGain, hotStickClinkGain, hotStickClinkHz,
        cornerstoneTrickleGain, cornerstoneTrickleHz, oilyCanVibrationGain, oilyCanVibrationHz,
        dispatchPhoneCarrierGain, groundPitDripGain,
        fdcCheckValveGain, aframeWindCreakGain,
        stairwellEchoDraftGain, oilWeirSeepGain,
        knoxBoxRainPingGain, handrailWindHumGain,
        lightningFinialCoronaGain, panalarmRelayClickGain,
        pumpOilSlingerGain, blueprintDraftRustleGain,
        stormDrainCatchBasinGain, tramwayBrakeCreakGain,
        bulkheadSeepageDripGain, buriedCableHumGain,
        pendantSwayHumGain: nearPendant ? pendantSway.humGain : 0,
        pendantClinkRateHz: nearPendant ? pendantSway.clinkRateHz : 0,
        gratingRainPatterGain: gratingRain.gain,
        gratingRainBandpassHz: gratingRain.bandpassHz,
        meggerRelayGain: meggerRelay.gain,
        meggerRelayIntervalSec: meggerRelay.intervalSec,
        wallRunoffGain: wallRunoff.gain,
        wallRunoffBandpassHz: wallRunoff.bandpassHz,
        exitSignHumGain: exitHum.gain,
        exitSignHumHz: exitHum.freqHz,
        mooringRopeCreakGain: mooringCreak.gain,
        mooringRopeCreakRateHz: mooringCreak.creakRateHz,
        sf6ManifoldHissGain: sf6Hiss.gain,
        sf6ManifoldHissHz: sf6Hiss.freqHz,
        tunnelIntercomHumGain: intercomHum.gain,
        tunnelIntercomHumHz: intercomHum.freqHz,
        gunshotSlapDelayMs: gunRev.slapDelayMs,
        gunshotTailSeconds: gunRev.tailSeconds,
        gunshotLowMidBoostDb: gunRev.lowMidBoostDb,
        gunshotWetMix: gunRev.wetMix,
        masterMixHeadroomCeiling: masterMix.headroomCeiling,
        masterMixLowpassHz: masterMix.masterLowpassHz,
        masterMixEarlyReflGain: masterMix.indoorEarlyReflGain,
        windStrength: Number(wind.strength.toFixed(4)),
        isIndoors: Boolean(isIndoors),
      });
    }
    if (!this._ready() || !this._ambNodes || !playerPos) return;
    const now = this.ctx.currentTime;
    const n = this._ambNodes;
    if (this.masterGain && this._lastMasterMixProfile) {
      _st(this.masterGain.gain, Math.min(this.volume, this._lastMasterMixProfile.headroomCeiling), now, 0.08);
    }

    // Rain & glass patter react immediately when any Control Room observation pane shatters!
    _st(n.rainFilter.frequency, acoustic.rainCutoffHz, now, 0.14);
    _st(n.rainGain.gain, acoustic.rainGain, now, 0.15);
    if (n.glassPatterGain) {
      _st(n.glassPatterGain.gain, acoustic.glassPatterGain, now, 0.14);
    }
    if (n.canopyRainGain) {
      const canopyGain = computeMetalCanopyRainGain(underMetalCanopy, wind.strength);
      _st(n.canopyRainGain.gain, canopyGain, now, 0.16);
    }

    // Wind gust howl (rushes sharply into Control Room once a window is blown out!)
    const heightBoost = Math.max(0, (playerPos.y + 2) / 12);
    const outdoorWindGain = (0.022 + wind.strength * 0.026) * (0.7 + heightBoost * 0.5);
    _st(n.windFilter.frequency, 240 + wind.strength * 280, now, 0.22);
    _st(n.windGain.gain, outdoorWindGain * acoustic.windScale, now, 0.16);

    // R06 Pillar 5: High-altitude eerie wind harmonics singing across tensioned tramway steel cables on Dam Crest (y >= 9.5)!
    if (n.cableWindGain) {
      const singGain = computeCableWindSingGain(playerPos.y, wind.strength, isIndoors);
      const baseHz = 285 + wind.strength * 78 + Math.sin(timeSeconds * 0.72) * 14;
      _st(n.cableWindBp1.frequency, baseHz, now, 0.28);
      _st(n.cableWindBp2.frequency, baseHz * 1.98, now, 0.28);
      _st(n.cableSingOsc.frequency, baseHz * 1.005, now, 0.28);
      _st(n.cableWindGain.gain, singGain, now, 0.24);
    }

    // Distant Dam Spillway waterfall roar (peaks near Z = -50 & Spillway Z = 22)
    const dDam = dist3(playerPos, { x: 0, y: 5, z: -52 });
    const dSpill = dist3(playerPos, { x: 0, y: -2, z: 22 });
    const damFactor = Math.max(0, 1 - Math.min(dDam, dSpill * 1.25) / 88);
    const damInteriorGain = 0.035 + acoustic.openness * (0.095 - 0.035);
    _st(n.damGain.gain, damFactor * damFactor * damInteriorGain, now, 0.18);

    // Spatial Transformer A 110kV hum (centered at (-45, 5, 0), pitch drops as it powers down!)
    const dA = dist3(playerPos, { x: -45, y: 5, z: 0 });
    const attenA = Math.max(0, 1 - dA / 34);
    _st(n.txOsc1.frequency, 24 + 26 * this._powerALevel, now, 0.15);
    _st(n.txOsc2.frequency, 48 + 52 * this._powerALevel, now, 0.15);
    _st(n.txGain.gain, attenA * attenA * 0.075 * this._powerALevel, now, 0.15);

    // Spatial Zone B Water Pump mechanical thrum (centered at (45, 1, 5), spools down on Power B cut!)
    const dB = dist3(playerPos, { x: 45, y: 1, z: 5 });
    const attenB = Math.max(0, 1 - dB / 32);
    _st(n.pumpOsc.frequency, 22 + 46 * this._powerBLevel, now, 0.18);
    _st(n.pumpGain.gain, attenB * attenB * 0.082 * this._powerBLevel, now, 0.15);

    // Spatial Control Room electronics/fan hum (centered at (0, 5.5, -16))
    const dCtrl = dist3(playerPos, { x: 0, y: 5.5, z: -16 });
    const attenCtrl = Math.max(0, 1 - dCtrl / 14);
    _st(n.ctrlGain.gain, attenCtrl * attenCtrl * 0.034 * Math.max(0.15, this._turbineLevel), now, 0.18);

    // R04: Subterranean Hydroelectric Turbine Generator Hum coupled to indoor location & facility power A/B!
    const inPumpHouse =
      typeof inPumpHouseArg === 'boolean'
        ? inPumpHouseArg
        : playerPos.x > 34.5 && playerPos.x < 59.0 && playerPos.z > -9.5 && playerPos.z < 13.0 && playerPos.y < 6.8;
    if (n.turbGain) {
      const inTurbineZone = inControlRoom || inPumpHouse;
      const targetGain = computeTurbineHumGain(inTurbineZone, powerACut, powerBCut);
      const baseFull = inTurbineZone ? 0.068 : 0.014;
      const rampedGain = powerACut && powerBCut ? baseFull * this._turbineLevel : targetGain * (this._turbineLevel / Math.max(0.01, targetTurb));
      const pitchFactor = 0.34 + 0.66 * Math.min(1, this._turbineLevel / 0.92);
      _st(n.turbOsc50.frequency, 50 * pitchFactor, now, 0.14);
      _st(n.turbOsc100.frequency, 100 * pitchFactor, now, 0.14);
      _st(n.turbBearing.frequency, 216 * (0.28 + 0.72 * this._turbineLevel), now, 0.14);
      _st(n.turbGain.gain, Math.max(0, rampedGain), now, 0.16);
    }

    // R08 Pillar 6: Sparse indoor electro-mechanical Control Room relay clicks & Pump House steam-pipe thermal ticks!
    const microCue = shouldPlayAmbientMicroCue({ inControlRoom, inPumpHouse, powerACut, powerBCut });
    if (microCue.controlRoomRelayActive) {
      this._relayClickTimer -= dt;
      if (this._relayClickTimer <= 0) {
        this._playMimicRelayClick();
        this._relayClickTimer = (powerACut || powerBCut ? 4.2 : 2.9) + Math.random() * 3.1;
      }
    } else {
      this._relayClickTimer = Math.max(this._relayClickTimer, 1.4);
    }
    if (microCue.pumpPipeTickActive) {
      this._pipeTickTimer -= dt;
      if (this._pipeTickTimer <= 0) {
        this._playPipeExpansionTick();
        this._pipeTickTimer = 3.6 + Math.random() * 4.2;
      }
    } else {
      this._pipeTickTimer = Math.max(this._pipeTickTimer, 1.8);
    }

    // R09 Pillar 6: 120Hz Control Room aged fluorescent magnetic ballast hum (synced with computeTrofferBallastState!)
    if (n.ballastGain) {
      const trofferState = computeTrofferBallastState(powerACut, powerBCut, timeSeconds);
      const targetBallast = inControlRoom && trofferState.powered ? trofferState.ballastHumGain : 0.0;
      _st(n.ballastOsc120.frequency, trofferState.isFlickering ? 117.5 : 120.0, now, 0.04);
      _st(n.ballastGain.gain, targetBallast, now, 0.12);
    }

    // R09 Pillar 6: Cast-iron drainage trench rainwater trickle peaking near Spawn Tunnel & courtyard trench grates!
    if (n.drainGain) {
      const trickleBase = computeDrainageTrickleGain(playerPos);
      const rippleMod = 0.84 + 0.16 * Math.sin(timeSeconds * 4.3) * Math.cos(timeSeconds * 1.9);
      _st(n.drainGain.gain, trickleBase * rippleMod, now, 0.14);
    }

    // R10 Pillar 5: Deep low-frequency hydraulic sluice-gate structural rumble near Dam Crest radial gate hoists!
    if (n.sluiceGain) {
      const sluiceBase = computeSluiceGateRumbleGain(playerPos, isIndoors);
      const hydroPulse = 0.88 + 0.12 * Math.sin(timeSeconds * 1.15);
      _st(n.sluiceGain.gain, sluiceBase * hydroPulse, now, 0.22);
    }

    // R11 Pillar 6: Ultra-subtle rain-on-110kV HV insulator corona sizzle near Zone A transformers (cuts silently on Power A throw!)
    if (n.coronaGain) {
      const coronaBase = computeHvCoronaGain(playerPos, powerACut, isIndoors);
      const crackleMod = 0.62 + 0.38 * Math.abs(Math.sin(timeSeconds * 29.0) * Math.cos(timeSeconds * 13.7));
      _st(n.coronaGain.gain, coronaBase * crackleMod, now, powerACut ? 0.03 : 0.12);
    }

    // R12 Pillar 6: Subtle Dam Crest anemometer 3-cup spin / weather-mast wind-bearing whir (y >= 9.5 outdoors!)
    if (n.anemoGain) {
      const whirBase = computeAnemometerWhirGain(playerPos, wind.strength, isIndoors);
      const cupPulse = 0.78 + 0.22 * Math.sin(timeSeconds * (11.0 + wind.strength * 14.0));
      _st(n.anemoBp.frequency, 520 + wind.strength * 420, now, 0.22);
      _st(n.anemoOsc.frequency, 165 + wind.strength * 130, now, 0.22);
      _st(n.anemoGain.gain, whirBase * cupPulse, now, 0.20);
    }

    // R14 Pillar 5: Zone A chain-link fence wind-rattle & Dam Crest portal gantry crane steel creak (95-240 Hz)!
    if (n.fenceGain) {
      const rattleMod = 0.55 + 0.45 * Math.abs(Math.sin(timeSeconds * 7.8) * Math.cos(timeSeconds * 3.1));
      _st(n.fenceBp1.frequency, 1380 + wind.strength * 360, now, 0.18);
      _st(n.fenceBp2.frequency, 2680 + wind.strength * 540, now, 0.18);
      _st(n.fenceGain.gain, this._ambientDetailState.fenceRattleGain * rattleMod, now, 0.16);
    }
    if (n.gantryGain) {
      const creakSwell = 0.32 + 0.68 * Math.pow(0.5 + 0.5 * Math.sin(timeSeconds * 0.42 - 0.5), 2.0);
      const creakHz = this._ambientDetailState.gantryCreakHz;
      _st(n.gantryBp.frequency, creakHz, now, 0.28);
      _st(n.gantryOsc.frequency, creakHz * 0.88, now, 0.28);
      _st(n.gantryGain.gain, this._ambientDetailState.gantryCreakGain * creakSwell, now, 0.26);
    }

    // R15 Pillar 5: Control Room FACP 60Hz/120Hz electronics hum & distant muted panel trouble-relay micro-tick!
    if (n.facpGain) {
      const facpPowerScale = powerACut && powerBCut ? 0.72 : 1.0;
      _st(n.facpGain.gain, this._ambientDetailState.facpHumGain * facpPowerScale, now, 0.14);
    }
    if (inControlRoom && this._ambientDetailState.facpHumGain > 0.002) {
      this._facpTickTimer -= dt;
      if (this._facpTickTimer <= 0) {
        this._playFacpTroubleTick(this._ambientDetailState.facpHumGain / 0.024);
        this._facpTickTimer = 4.6 + Math.random() * 2.8;
      }
    } else {
      this._facpTickTimer = Math.max(this._facpTickTimer, 1.8);
    }

    // R16 Pillar 5: Zone A 115kV Transformer Cooling-Fan Whir (~165-220 Hz, smoothly drops to 0 on Power A cut!)
    if (n.txFanGain) {
      const fanTarget = powerACut ? 0.0 : this._ambientDetailState.transformerFanGain * this._powerALevel;
      const fanHz = this._ambientDetailState.transformerFanHz;
      _st(n.txFanBp.frequency, fanHz, now, 0.22);
      _st(n.txFanOsc1.frequency, fanHz * 0.92, now, 0.22);
      _st(n.txFanOsc2.frequency, fanHz * 1.12, now, 0.22);
      _st(n.txFanGain.gain, fanTarget, now, powerACut ? 0.08 : 0.18);
    }

    // R16 Pillar 5: Weatherproof SOS Call-Box line-carrier hum & subtle periodic amber beacon relay click!
    if (n.sosCarrierGain) {
      const carrierMod = 0.86 + 0.14 * Math.sin(timeSeconds * 2.4);
      _st(n.sosCarrierGain.gain, this._ambientDetailState.sosStanchionGain * carrierMod, now, 0.16);
    }
    // R17 Pillar 5: 120 Hz Metal-Halide Floodlight Mast Ballast Buzz (50% on 1 breaker cut, 0 on both cut!)
    if (n.floodBallastGain) {
      const flTarget = powerACut && powerBCut ? 0.0 : this._ambientDetailState.floodlightBallast;
      _st(n.floodBallastGain.gain, flTarget, now, powerACut && powerBCut ? 0.08 : 0.18);
    }
    // R18 Pillar 5: Dam Crest Spillway HPU Hydraulic Servo Oil-Pump Hum (145/290 Hz) + periodic muted accumulator solenoid click!
    if (n.hpuGain) {
      const hpuRipple = 0.92 + 0.08 * Math.sin(timeSeconds * 1.8);
      const hpuTarget = powerACut && powerBCut ? 0.0 : this._ambientDetailState.spillwayHpu * hpuRipple;
      _st(n.hpuGain.gain, hpuTarget, now, powerACut && powerBCut ? 0.08 : 0.16);
    }
    if (!isIndoors && !(powerACut && powerBCut) && this._ambientDetailState.spillwayHpu > 0.002) {
      this._hpuSolenoidTimer -= dt;
      if (this._hpuSolenoidTimer <= 0) {
        this._playBpClick(1920, 6.2, 0.013 * (this._ambientDetailState.spillwayHpu / 0.03), 0.016);
        this._hpuSolenoidTimer = 3.6 + Math.random() * 2.4;
      }
    } else {
      this._hpuSolenoidTimer = Math.max(this._hpuSolenoidTimer, 1.2);
    }
    if (!isIndoors && this._ambientDetailState.sosStanchionGain > 0.003) {
      this._sosRelayTimer -= dt;
      if (this._sosRelayTimer <= 0) {
        this._playBpClick(2250, 7.5, 0.011 * (this._ambientDetailState.sosStanchionGain / 0.022), 0.012);
        this._sosRelayTimer = 2.6;
      }
    } else {
      this._sosRelayTimer = Math.max(this._sosRelayTimer, 1.2);
    }
    // R19 Pillar 5: Control Room Strip-Chart pen-servo hum + stepper tick & Zone A 115kV Busbar Aeolian wind-hum
    if (n.chartServoGain) {
      const cg = this._ambientDetailState.chartRecorder;
      _st(n.chartServoGain.gain, cg * (0.9 + 0.1 * Math.sin(timeSeconds * 3.1)), now, cg <= 0 ? 0.06 : 0.14);
      if (cg > 0.001) {
        this._chartStepTimer -= dt;
        if (this._chartStepTimer <= 0) { this._playBpClick(2850, 7.2, 0.010 * (cg / 0.026), 0.011); this._chartStepTimer = 0.65; }
      } else this._chartStepTimer = Math.max(this._chartStepTimer, 0.35);
    }
    if (n.busbarAeolianGain) {
      const hz = 258 + wind.strength * 84 + Math.sin(timeSeconds * 0.64) * 11;
      _st(n.bbBp.frequency, hz, now, 0.24); _st(n.bbOsc.frequency, hz * 0.995, now, 0.24);
      _st(n.busbarAeolianGain.gain, this._ambientDetailState.busbarAeolian, now, 0.22);
    }
    // R20 Pillar 5: Dam Crest Stoplog Steel Wind-Channel Whistle (~420-560 Hz wind-modulated whisper)
    if (n.stoplogWindGain) {
      const slHz = 432 + wind.strength * 112 + Math.sin(timeSeconds * 0.82) * 12;
      _st(n.slBp.frequency, slHz, now, 0.22); _st(n.slOsc.frequency, slHz * 0.996, now, 0.22);
      _st(n.stoplogWindGain.gain, this._ambientDetailState.stoplogWind, now, 0.20);
    }
    // R21 Pillar 5: Dam Crest Spillway Pier 75-135 Hz Hydro-Flow Water-Shear Turbulent Resonance
    if (n.pierShearGain) {
      const pwHz = this._ambientDetailState.pierWaterShearHz;
      _st(n.pwBp.frequency, pwHz, now, 0.24); _st(n.pwOsc.frequency, pwHz * 0.92, now, 0.24);
      _st(n.pierShearGain.gain, this._ambientDetailState.pierWaterShear * (0.88 + 0.12 * Math.sin(timeSeconds * 1.7)), now, 0.22);
    }
    // R22 Pillar 5: Substation NEMA 3R 120 Hz Rectifier Buzz (silenced on Power A cut!) & Cast-Iron Curb Catch-Basin Drain Gurgle
    if (n.relayRectGain) {
      const rcTarget = powerACut ? 0.0 : this._ambientDetailState.relayRectifier * this._powerALevel;
      _st(n.relayRectGain.gain, rcTarget, now, powerACut ? 0.05 : 0.16);
    }
    if (n.catchBasinGain) {
      const gurgle = 0.78 + 0.22 * Math.sin(timeSeconds * 5.2) * Math.cos(timeSeconds * 2.7);
      _st(n.cbBp1.frequency, 610 + 115 * Math.sin(timeSeconds * 3.4), now, 0.14);
      _st(n.cbBp2.frequency, 1440 + 220 * Math.cos(timeSeconds * 4.1), now, 0.14);
      _st(n.catchBasinGain.gain, this._ambientDetailState.catchBasinGurgle * gurgle, now, 0.14);
    }
    // R23 Pillar 5: Control Room 1986 Dot-Matrix Alarm Printer line-feed chatter & Zone B Hoist Chain wind-clink!
    const apGain = this._ambientDetailState.alarmPrinter;
    if (apGain > 0.001) {
      this._alarmPrinterTimer -= dt;
      if (this._alarmPrinterTimer <= 0) {
        this._playAlarmPrinterBurst(apGain / 0.028, isIndoors);
        this._alarmPrinterTimer = 3.8 + Math.random() * 2.4;
      }
    } else {
      this._alarmPrinterTimer = Math.max(this._alarmPrinterTimer, 1.4);
    }
    const hcGain = this._ambientDetailState.hoistChainClink;
    if (hcGain > 0.001) {
      this._hoistClinkTimer -= dt;
      if (this._hoistClinkTimer <= 0) {
        this._playHoistChainClink(hcGain / 0.024);
        this._hoistClinkTimer = 4.2 + Math.random() * 3.2;
      }
    } else {
      this._hoistClinkTimer = Math.max(this._hoistClinkTimer, 1.6);
    }
    // R24 Pillar 5: Subterranean Spawn Tunnel Blast-Vent Intake Air Draft Hum & Dam Siren Amplifier Standby Hum!
    if (n.tunnelVentGain) {
      const draftMod = 0.86 + 0.14 * Math.sin(timeSeconds * 0.92 + 0.7);
      _st(n.tvBp.frequency, 185 + 24 * Math.sin(timeSeconds * 0.48), now, 0.24);
      _st(n.tunnelVentGain.gain, this._ambientDetailState.tunnelVentDraft * draftMod, now, 0.20);
    }
    if (n.damSirenGain) {
      _st(n.damSirenGain.gain, this._ambientDetailState.damSirenHum, now, 0.18);
    }
    // R25 Pillar 5: South Plaza Security Drop-Arm Barrier Counterweight Metallic Wind-Creak
    if (n.plazaGateGain) {
      const creakWave = Math.max(0, Math.sin(timeSeconds * 0.72 + 0.4));
      _st(n.pgOsc.frequency, 142 + creakWave * 68 + wind.strength * 28, now, 0.18);
      _st(n.pgBp.frequency, 220 + creakWave * 140, now, 0.18);
      _st(n.plazaGateGain.gain, this._ambientDetailState.plazaGateCreak * (0.28 + 0.72 * creakWave), now, 0.18);
    }
    // R26 Pillar 5: Alpine Penstock High-Head Hydro-Flow Drone (55-95 Hz) & Fire-Main Pressurized Pipe Resonance
    if (n.penstockFlowGain) {
      const psHz = this._ambientDetailState.penstockFlowHz;
      _st(n.psO1.frequency, Math.max(55, psHz - 11), now, 0.28);
      _st(n.psO2.frequency, Math.min(95, psHz + 9), now, 0.28);
      _st(n.psLp.frequency, Math.min(110, psHz + 16), now, 0.28);
      _st(n.penstockFlowGain.gain, this._ambientDetailState.penstockFlow * (0.90 + 0.10 * Math.sin(timeSeconds * 0.65)), now, 0.24);
    }
    if (n.fireMainGain) {
      _st(n.fmBp.frequency, 215 + 18 * Math.sin(timeSeconds * 1.45), now, 0.20);
      _st(n.fireMainGain.gain, this._ambientDetailState.fireMainHum * (0.92 + 0.08 * Math.cos(timeSeconds * 2.1)), now, 0.18);
    }
    // R27 Pillar 5: Dam Crest Spillway 316 Stainless Stilling-Well Hollow Pipe Water-Column Slosh (180-340 Hz)
    if (n.stillingWellGain) {
      const swHz = this._ambientDetailState.stillingWellSloshHz;
      _st(n.swBp.frequency, swHz, now, 0.20);
      _st(n.swOsc.frequency, Math.max(180, swHz * 0.92), now, 0.20);
      _st(n.stillingWellGain.gain, this._ambientDetailState.stillingWellSlosh * (0.84 + 0.16 * Math.sin(timeSeconds * 1.65)), now, 0.18);
    }
    // R28 Pillar 5: Control Room 1986 Timeclock 1-Hz Escapement Tick & 115kV CT Secondary Corona Whisper!
    const tcGain = this._ambientDetailState.timeclockTick;
    if (tcGain > 0.0005) {
      this._timeclockTickTimer -= dt;
      if (this._timeclockTickTimer <= 0) {
        const hz = isIndoors ? (this._timeclockPhase ? 3180 : 3520) : 1180;
        this._playBpClick(hz, 11.5, 0.011 * (tcGain / 0.024), 0.010);
        this._timeclockPhase ^= 1;
        this._timeclockTickTimer = 1.0;
      }
    } else {
      this._timeclockTickTimer = Math.min(this._timeclockTickTimer, 0.5);
    }
    if (n.ctCoronaGain) {
      const ctTarget = powerACut ? 0.0 : this._ambientDetailState.ctCorona * this._powerALevel;
      const shimmer = 0.72 + 0.28 * Math.abs(Math.sin(timeSeconds * 23.0) * Math.cos(timeSeconds * 11.3));
      _st(n.ctBp.frequency, 5400 + 620 * Math.sin(timeSeconds * 3.1), now, 0.14);
      _st(n.ctCoronaGain.gain, ctTarget * shimmer, now, powerACut ? 0.04 : 0.14);
    }
    // R29 Pillar 5: Zone B Duplex Basket Strainer 900-2400 Hz Fluid-Turbulence Hiss (cuts cleanly on Breaker B!) & Dispatch Intercom Hum!
    if (n.duplexStrainerGain) {
      const sfTarget = powerBCut ? 0.0 : this._ambientDetailState.duplexStrainerFlow * this._powerBLevel;
      _st(n.dsfBp.frequency, this._ambientDetailState.duplexStrainerHz, now, 0.18);
      _st(n.duplexStrainerGain.gain, sfTarget * (0.88 + 0.12 * Math.sin(timeSeconds * 3.8)), now, powerBCut ? 0.05 : 0.16);
    }
    if (n.dispatchIntercomGain) {
      _st(n.dispatchIntercomGain.gain, this._ambientDetailState.dispatchIntercomHum, now, 0.18);
    }
    // R30 Pillar 5: Control Room Overhead LED Scoreboard 400/800-Hz Multiplex Hum & Dam Crest 316SS Safety-Chain 2.4-4.2 kHz Wind Rattle!
    if (n.scoreboardMultiplexGain) {
      _st(n.scoreboardMultiplexGain.gain, this._ambientDetailState.scoreboardMultiplexGain, now, 0.16);
    }
    if (n.safetyChainRattleGain) {
      _st(n.scBp.frequency, this._ambientDetailState.safetyChainRattleHz, now, 0.14);
      const clinkMod = 0.72 + 0.28 * Math.abs(Math.sin(timeSeconds * 6.4) * Math.cos(timeSeconds * 3.7));
      _st(n.safetyChainRattleGain.gain, this._ambientDetailState.safetyChainRattleGain * clinkMod, now, 0.14);
    }
    // R31 Pillar 5: Zone B ASME Air Receiver Pneumatic Hiss/Condensate Micro-Purge (cuts cleanly on Breaker B!) & Zone A Deluge Riser Resonance!
    if (n.airReceiverPurgeGain) {
      const arTarget = powerBCut ? 0.0 : this._ambientDetailState.airReceiverPurgeGain * this._powerBLevel;
      const pulse = this._ambientDetailState.airReceiverPurgePulse || 0;
      _st(n.arBp.frequency, 2800 + pulse * 1300, now, 0.08);
      _st(n.airReceiverPurgeGain.gain, arTarget, now, powerBCut ? 0.05 : 0.10);
    }
    if (n.delugeRiserHumGain) {
      const drHz = 218 + wind.strength * 42 + 12 * Math.sin(timeSeconds * 0.95);
      _st(n.drBp.frequency, drHz + 16, now, 0.22);
      _st(n.drOsc.frequency, drHz, now, 0.22);
      _st(n.delugeRiserHumGain.gain, this._ambientDetailState.delugeRiserHumGain, now, 0.18);
    }
    // R32 Pillar 5: Control Room Alarm Bell Coil 120-Hz Standby Hum & Dam Davit Wire-Rope 620-980 Hz Harmonic Ping!
    if (n.alarmBellCoilGain) {
      _st(n.alarmBellCoilGain.gain, this._ambientDetailState.alarmBellCoilGain, now, 0.16);
    }
    if (n.davitCablePingGain) {
      const dcHz = this._ambientDetailState.davitCablePingHz;
      _st(n.dcBp.frequency, dcHz, now, 0.16);
      _st(n.dcOsc.frequency, dcHz, now, 0.16);
      const pingMod = 0.72 + 0.28 * Math.abs(Math.sin(timeSeconds * 3.8) * Math.cos(timeSeconds * 2.1));
      _st(n.davitCablePingGain.gain, this._ambientDetailState.davitCablePingGain * pingMod, now, 0.16);
    }
    // R33..R40 Pillar 5: Compacted ambient loop gain/frequency sync
    const S = this._ambientDetailState;
    if (n.windsockFlutterGain) {
      _st(n.wsBp.frequency, S.windsockFlutterHz, now, 0.14);
      _st(n.windsockFlutterGain.gain, S.windsockFlutterGain * (0.68 + 0.32 * Math.abs(Math.sin(timeSeconds * (6.2 + wind.strength * 5.0)))), now, 0.12);
    }
    if (n.tunnelJointDripGain) { _st(n.tdOsc.frequency, 1180 + _cycPulse(timeSeconds, 6.4, 0.36) * 420, now, 0.04); _st(n.tunnelJointDripGain.gain, S.tunnelJointDripGain, now, 0.06); }
    if (n.worklightHumGain) _st(n.worklightHumGain.gain, S.worklightHumGain, now, 0.14);
    if (n.hotStickClinkGain) {
      _st(n.hsBp.frequency, S.hotStickClinkHz, now, 0.14);
      _st(n.hotStickClinkGain.gain, S.hotStickClinkGain * (0.62 + 0.38 * Math.abs(Math.sin(timeSeconds * 5.4) * Math.cos(timeSeconds * 2.9))), now, 0.12);
    }
    if (n.cornerstoneTrickleGain) { _st(n.csBp.frequency, S.cornerstoneTrickleHz, now, 0.14); _st(n.cornerstoneTrickleGain.gain, S.cornerstoneTrickleGain, now, 0.14); }
    if (n.oilyCanVibrationGain) {
      const ocHz = S.oilyCanVibrationHz;
      _st(n.ocBp.frequency, ocHz, now, 0.12); _st(n.ocOsc.frequency, ocHz, now, 0.12);
      _st(n.oilyCanVibrationGain.gain, S.oilyCanVibrationGain * (0.66 + 0.34 * Math.abs(Math.sin(timeSeconds * 9.5) * Math.cos(timeSeconds * 3.7))), now, 0.12);
    }
    if (n.dispatchPhoneCarrierGain) _st(n.dispatchPhoneCarrierGain.gain, S.dispatchPhoneCarrierGain, now, 0.14);
    if (n.groundPitDripGain) { _st(n.gpOsc.frequency, 740 + _cycPulse(timeSeconds, 5.2, 0.34) * 380, now, 0.04); _st(n.groundPitDripGain.gain, S.groundPitDripGain, now, 0.06); }
    if (n.fdcCheckValveGain) { _st(n.fvOsc.frequency, 118 + _cycPulse(timeSeconds, 6.8, 0.38) * 54, now, 0.04); _st(n.fdcCheckValveGain.gain, S.fdcCheckValveGain, now, 0.06); }
    if (n.aframeWindCreakGain) { _st(n.afBp.frequency, 1480 + wind.strength * 540, now, 0.14); _st(n.aframeWindCreakGain.gain, S.aframeWindCreakGain, now, 0.12); }
    if (n.stairwellEchoDraftGain) { _st(n.seBp.frequency, 260 + wind.strength * 145, now, 0.16); _st(n.stairwellEchoDraftGain.gain, S.stairwellEchoDraftGain, now, 0.14); }
    if (n.oilWeirSeepGain) { _st(n.owBp.frequency, 1080 + _cycPulse(timeSeconds, 4.4, 0.9) * 420, now, 0.10); _st(n.oilWeirSeepGain.gain, S.oilWeirSeepGain, now, 0.10); }
    if (n.knoxBoxRainPingGain) { _st(n.kbBp.frequency, 1720 + _cycPulse(timeSeconds, 2.8, 0.42) * 480, now, 0.08); _st(n.knoxBoxRainPingGain.gain, S.knoxBoxRainPingGain, now, 0.08); }
    if (n.handrailWindHumGain) { _st(n.hrBp.frequency, 360 + wind.strength * 190, now, 0.14); _st(n.handrailWindHumGain.gain, S.handrailWindHumGain, now, 0.12); }
    if (n.lightningFinialCoronaGain) { _st(n.fcBp.frequency, 4400 + _cycPulse(timeSeconds, 2.6, 0.42) * 1400, now, 0.08); _st(n.lightningFinialCoronaGain.gain, S.lightningFinialCoronaGain, now, 0.08); }
    if (n.panalarmRelayClickGain) { _st(n.prOsc.frequency, 1380 + _cycPulse(timeSeconds, 1.6, 0.24) * 420, now, 0.04); _st(n.panalarmRelayClickGain.gain, S.panalarmRelayClickGain, now, 0.05); }
  }

  // R25 Pillar 5: Subtle organic 3.5-7.5 kHz hot-suppressor raindrop vaporization sizzle (triggered outdoors only!)
  playSuppressorRainSizzle(intensity = 0.6) {
    const lvl = Math.max(0, Math.min(1, Number(intensity) || 0));
    if (lvl <= 0.005) return false;
    this._suppressorSizzleCount = (this._suppressorSizzleCount || 0) + 1;
    this._lastSuppressorSizzleIntensity = Number(lvl.toFixed(4));
    if (!this._ready()) return true;
    const now = this.ctx.currentTime;
    const dur = 0.24 + lvl * 0.22;
    for (const [hz, q, pk, delay] of [[4400, 1.8, 0.022, 0.01], [6350, 2.2, 0.016, 0.045]]) {
      const t = now + delay;
      const src = this._cB(), bp = this._cF(), g = this._cG();
      src.buffer = this.noiseBuffer;
      bp.type = 'bandpass';
      _sv(bp.frequency, hz, t);
      _er(bp.frequency, Math.max(3500, hz * 0.84), t + dur);
      bp.Q.value = q;
      _sv(g.gain, 0.0004, t);
      _lr(g.gain, pk * lvl, t + 0.03);
      _er(g.gain, 0.0003, t + dur);
      src.connect(bp); bp.connect(g); this._cm(g);
      src.start(t); src.stop(t + dur + 0.02);
    }
    return true;
  }

  _playAlarmPrinterBurst(scale = 0.7, crispIndoors = true) {
    if (!this._ready()) return;
    const t0 = this.ctx.currentTime, sc = Math.max(0.08, Math.min(1, scale));
    const cutoff = crispIndoors ? 3600 : 1250;
    for (let i = 0; i < 6; i += 1) {
      const t = t0 + i * 0.026;
      const s = this._cB(), bp = this._cF(), g = this._cG();
      s.buffer = this.noiseBuffer; bp.type = 'bandpass';
      _sv(bp.frequency, cutoff * (0.88 + (i % 3) * 0.12), t); bp.Q.value = 5.4;
      _sv(g.gain, 0.015 * sc, t); _er(g.gain, 0.0003, t + 0.014);
      s.connect(bp); bp.connect(g); this._cm(g); s.start(t); s.stop(t + 0.018);
    }
    // Crisp tractor-feed sprocket line-advance advance whirr
    const tf = t0 + 0.17, o = this._cO(), g = this._cG();
    o.type = 'triangle'; _sv(o.frequency, crispIndoors ? 920 : 520, tf);
    _lr(o.frequency, crispIndoors ? 1340 : 720, tf + 0.055);
    _sv(g.gain, 0.010 * sc, tf); _er(g.gain, 0.0003, tf + 0.065);
    o.connect(g); this._cm(g); o.start(tf); o.stop(tf + 0.07);
  }

  _playHoistChainClink(scale = 0.6) {
    if (!this._ready()) return;
    const t0 = this.ctx.currentTime, sc = Math.max(0.08, Math.min(1, scale));
    for (const [off, f, pk] of [[0, 2180, 0.012], [0.048, 3680, 0.008]]) {
      const t = t0 + off, o = this._cO(), g = this._cG();
      o.type = 'triangle'; _sv(o.frequency, f, t);
      _er(o.frequency, f * 0.86, t + 0.045);
      _sv(g.gain, pk * sc, t); _er(g.gain, 0.0003, t + 0.052);
      o.connect(g); this._cm(g); o.start(t); o.stop(t + 0.058);
    }
  }

  _playBpClick(freq, q, peak, dur) {
    if (!this._ready()) return;
    const t = this.ctx.currentTime, s = this._cB(), bp = this._cF(), g = this._cG();
    s.buffer = this.noiseBuffer; bp.type = 'bandpass'; _sv(bp.frequency, freq, t); bp.Q.value = q;
    _sv(g.gain, Math.max(0.001, Math.min(0.014, peak)), t); _er(g.gain, 0.0003, t + dur);
    s.connect(bp); bp.connect(g); this._cm(g); s.start(t); s.stop(t + dur + 0.004);
  }

  _playFacpTroubleTick(proxScale = 0.6) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this._cO();
    osc.type = 'sine';
    _sv(osc.frequency, 3180, now);
    const g = this._cG();
    const peak = Math.max(0.002, Math.min(0.015, 0.014 * proxScale));
    _sv(g.gain, 0.0004, now);
    _lr(g.gain, peak, now + 0.003);
    _er(g.gain, 0.0004, now + 0.024);
    osc.connect(g);
    this._cm(g);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  _playMimicRelayClick() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.16;
    for (const [delay, freq, peak] of [[0, 2650, 0.024], [0.017, 4100, 0.016]]) {
      const t0 = now + delay;
      const src = this._cB();
      src.buffer = this.noiseBuffer;
      const bp = this._cF();
      bp.type = 'bandpass';
      _sv(bp.frequency, freq * jitter, t0);
      bp.Q.value = 6.5;
      const g = this._cG();
      _sv(g.gain, peak, t0);
      _er(g.gain, 0.0008, t0 + 0.012);
      src.connect(bp);
      bp.connect(g);
      this._cm(g);
      src.start(t0);
      src.stop(t0 + 0.016);
    }
  }

  _playPipeExpansionTick() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const jitter = 0.88 + Math.random() * 0.24;
    for (const [freq, peak, dur] of [[3180, 0.018, 0.048], [5260, 0.010, 0.032]]) {
      const osc = this._cO();
      osc.type = 'triangle';
      _sv(osc.frequency, freq * jitter, now);
      _er(osc.frequency, freq * jitter * 0.92, now + dur);
      const g = this._cG();
      _sv(g.gain, 0.0005, now);
      _lr(g.gain, peak, now + 0.002);
      _er(g.gain, 0.0005, now + dur);
      osc.connect(g);
      this._cm(g);
      osc.start(now);
      osc.stop(now + dur + 0.006);
    }
  }

  _playDistantThunder(acousticOrIndoors = false) {
    if (!this._ready()) return;
    const cutoff = typeof acousticOrIndoors === 'object' ? acousticOrIndoors.thunderCutoffHz : acousticOrIndoors ? 95 : 155;
    const peakGain = typeof acousticOrIndoors === 'object' ? acousticOrIndoors.thunderGain : acousticOrIndoors ? 0.14 : 0.24;
    const now = this.ctx.currentTime;
    const src = this._cB();
    src.buffer = this.longNoiseBuffer;
    const lp = this._cF();
    lp.type = 'lowpass';
    _sv(lp.frequency, cutoff, now);
    _er(lp.frequency, 42, now + 2.4);

    const g = this._cG();
    _sv(g.gain, 0.001, now);
    _lr(g.gain, peakGain, now + 0.18);
    _er(g.gain, 0.001, now + 2.6);

    src.connect(lp);
    lp.connect(g);
    this._cm(g);
    src.start(now);
    src.stop(now + 2.7);
  }

  _playExertionBreath(level) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const src = this._cB();
    src.buffer = this.noiseBuffer;
    const bp = this._cF();
    bp.type = 'bandpass';
    _sv(bp.frequency, 720, now);
    bp.Q.value = 1.8;
    const g = this._cG();
    const peak = Math.min(0.055, level * 0.05);
    _sv(g.gain, 0.001, now);
    _lr(g.gain, peak, now + 0.09);
    _er(g.gain, 0.001, now + 0.34);
    src.connect(bp);
    bp.connect(g);
    this._cm(g);
    src.start(now);
    src.stop(now + 0.36);
  }

  // Gunfire with indoor concrete slap-back reverb & wall-occluded muffled enemy filtering!
  playShot(isEnemy = false, opts = {}) {
    const { isIndoors = false, occluded = false, distance = 0, zoneTag = '' } = opts;
    const rev = computeConcreteGunshotReverbProfile(zoneTag || (isIndoors ? 'control' : 'plaza'), Boolean(isIndoors));
    this._lastGunshotReverb = rev;
    if (isEnemy) {
      this.onVisualCue(t('cue.enemyFire'), true);
    }
    if (!this._ready()) return;
    const now = this.ctx.currentTime;

    const distAtten = isEnemy ? Math.max(0.18, 1 - distance / 58) : 1.0;

    // 1. Crack & propellant noise burst
    const src = this._cB();
    src.buffer = this.noiseBuffer;
    const filter = this._cF();
    filter.type = occluded ? 'lowpass' : 'bandpass';
    _sv(filter.frequency, occluded ? 760 : isEnemy ? 960 : 1320, now);
    filter.Q.value = occluded ? 0.7 : 0.75;

    const gain = this._cG();
    _sv(gain.gain, (isEnemy ? 0.25 : 0.34) * distAtten * (occluded ? 0.65 : 1.0), now);
    _er(gain.gain, 0.001, now + 0.115);

    src.connect(filter);
    filter.connect(gain);
    this._cm(gain);

    // Route indoor tunnel/control-room shots into concrete slap-back reverb convolver & early slap reflection!
    if (isIndoors && this.reverbConvolver && !occluded) {
      const wetGain = this._cG();
      wetGain.gain.value = (isEnemy ? 0.58 : 1.0) * rev.wetMix;
      gain.connect(this.reverbConvolver);
      this.reverbConvolver.connect(wetGain);
      this._cm(wetGain);
      this._noise('bandpass', 580, 1.1, (isEnemy ? 0.07 : 0.12) * distAtten * rev.wetMix, Math.min(0.24, rev.tailSeconds * 0.12), now + rev.slapDelayMs * 0.001);
    }
    src.start(now);
    src.stop(now + 0.13);

    // 2. Low-end mechanical receiver punch
    const osc = this._cO();
    osc.type = 'triangle';
    _sv(osc.frequency, isEnemy ? 128 : 168, now);
    _er(osc.frequency, 40, now + 0.08);
    const oGain = this._cG();
    _sv(oGain.gain, (isEnemy ? 0.16 : 0.24) * distAtten, now);
    _er(oGain.gain, 0.001, now + 0.09);
    osc.connect(oGain);
    this._cm(oGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // R10 Pillar 1 & 5: High-pressure CO2 fire extinguisher rupture crack + 3.2s pressurized cold gas jet hiss!
  playCo2Vent() {
    this.onVisualCue(t('cue.co2Vent'), false);
    if (!this._ready()) return;
    const now = this.ctx.currentTime;

    // 1. Sharp metallic steel cylinder puncture pop + high-Q tank wall ring (0..0.14s)
    for (const [freq, peak, dur] of [[1460, 0.16, 0.14], [2920, 0.09, 0.09]]) {
      const osc = this._cO();
      osc.type = 'triangle';
      _sv(osc.frequency, freq, now);
      _er(osc.frequency, freq * 0.78, now + dur);
      const g = this._cG();
      _sv(g.gain, peak, now);
      _er(g.gain, 0.001, now + dur + 0.01);
      osc.connect(g);
      this._cm(g);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    }

    // 2. Pressurized cold-CO2 gas jet hiss with natural 3.2s pressure bleed-down curve!
    const jetSrc = this._cB();
    jetSrc.buffer = this.longNoiseBuffer || this.noiseBuffer;
    jetSrc.loop = true;
    const jetBp = this._cF();
    jetBp.type = 'bandpass';
    _sv(jetBp.frequency, 3800, now);
    _er(jetBp.frequency, 1280, now + 3.15);
    jetBp.Q.value = 0.85;
    const jetHp = this._cF();
    jetHp.type = 'highpass';
    _sv(jetHp.frequency, 1650, now);
    const jetGain = this._cG();
    _sv(jetGain.gain, 0.001, now);
    _lr(jetGain.gain, 0.24, now + 0.035);
    _er(jetGain.gain, 0.075, now + 1.55);
    _er(jetGain.gain, 0.0008, now + 3.22);
    jetSrc.connect(jetHp);
    jetHp.connect(jetBp);
    jetBp.connect(jetGain);
    this._cm(jetGain);
    jetSrc.start(now);
    jetSrc.stop(now + 3.25);
  }

  // Material-specific bullet impact & destruction sound (metal ricochet, HV electric spark, exploding bulb, shattered monitor, glass, water, concrete!)
  playImpact(surface = 'concrete') {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;

    if (surface === 'metal_enclosure') {
      // R04 + R12 + R17: Crisp damped hollow sheet-metal cabinet clang (~340 Hz + 610 Hz dual bandpass metallic ring!)
      const jitter = 0.95 + Math.random() * 0.10;
      for (const [freq, peak, dur, type] of [
        [186 * jitter, 0.14, 0.30, 'sine'],
        [340 * jitter, 0.15, 0.24, 'triangle'],
        [610 * jitter, 0.14, 0.19, 'triangle'],
        [1390 * jitter, 0.08, 0.13, 'sine'],
      ]) {
        const osc = this._cO();
        osc.type = type;
        _sv(osc.frequency, freq, now);
        _er(osc.frequency, freq * 0.90, now + dur);
        const g = this._cG();
        _sv(g.gain, peak, now);
        _er(g.gain, 0.0008, now + dur + 0.01);
        osc.connect(g);
        this._cm(g);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }
      // Dual bandpass hollow sheet-metal panel ring at 340 Hz & 610 Hz + sharp attack transient!
      for (const [bpHz, bpQ, bpGain, bpDur] of [[340 * jitter, 14.0, 0.16, 0.22], [610 * jitter, 12.0, 0.14, 0.17], [2150 * jitter, 4.2, 0.09, 0.075]]) {
        const src = this._cB();
        src.buffer = this.noiseBuffer;
        const bp = this._cF();
        bp.type = 'bandpass';
        _sv(bp.frequency, bpHz, now);
        bp.Q.value = bpQ;
        const ng = this._cG();
        _sv(ng.gain, bpGain, now);
        _er(ng.gain, 0.0008, now + bpDur);
        src.connect(bp);
        bp.connect(ng);
        this._cm(ng);
        src.start(now);
        src.stop(now + bpDur + 0.015);
      }
    } else if (surface === 'metal' || surface === 'electric' || surface === 'co2_extinguisher') {
      // Bright ringing metallic impact ping + harmonic overtone + occasional supersonic ricochet whine!
      const base = 1880 + Math.random() * 640;
      for (const [ratio, gainPeak, dur] of [[1.0, 0.13, 0.17], [1.62, 0.06, 0.11]]) {
        this._tone('triangle', base * ratio, base * ratio * 0.56, gainPeak, dur + 0.01, now);
      }
      if (Math.random() < 0.42) {
        const ric = this._cO(), fStart = 3100 + Math.random() * 1100, ricDur = 0.16 + Math.random() * 0.08;
        ric.type = 'sine';
        _sv(ric.frequency, fStart, now + 0.008);
        _er(ric.frequency, fStart * (1.08 + Math.random() * 0.12), now + 0.032);
        _er(ric.frequency, 980 + Math.random() * 420, now + ricDur);
        const bp = this._cF(), rg = this._cG();
        bp.type = 'bandpass'; _sv(bp.frequency, 2200, now); bp.Q.value = 3.2;
        _sv(rg.gain, 0.001, now + 0.008); _lr(rg.gain, 0.088, now + 0.024); _er(rg.gain, 0.0008, now + ricDur);
        ric.connect(bp); bp.connect(rg); this._cm(rg); ric.start(now + 0.008); ric.stop(now + ricDur + 0.02);
      }
      if (surface === 'electric') this._noise('bandpass', 3400, 2.2, 0.14, 0.22, now);
    } else if (surface === 'bulb' || surface === 'screen') {
      this._tone('sine', surface === 'bulb' ? 520 : 340, 90, 0.19, 0.065, now);
      this._tone('sawtooth', surface === 'screen' ? 190 : 120, 65, 0.11, 0.23, now + 0.02);
      for (let i = 0; i < 5; i += 1) {
        this._tone('sine', 3000 + Math.random() * 2800, 0, 0.075, 0.09, now + i * 0.032 + Math.random() * 0.015);
      }
    } else if (surface === 'pa_horn') {
      this.playPaHornDestroy();
    } else if (surface === 'cctv_camera') {
      this.playCctvDestroy();
    } else if (surface === 'ceramic') {
      this.playCeramicShatter();
    } else if (surface === 'glass') {
      for (let i = 0; i < 3; i += 1) this._tone('sine', 2800 + Math.random() * 2200, 0, 0.08, 0.08, now + i * 0.022);
    } else if (surface === 'water') {
      this._noise('bandpass', 950, 1.6, 0.15, 0.20, now, 340);
    } else {
      this._noise('lowpass', 920, 0, 0.08, 0.07, now);
    }
  }

  playShellClink(bounceNum = 1, surfaceType = 'concrete') {
    const ping = computeBrassCasingFloorPing(surfaceType);
    this._lastCasingPing = ping;
    if (!this._ready()) return;
    const pk = ping.pingGain * (bounceNum === 1 ? 1.0 : 0.54);
    this._tone('sine', ping.baseFreqHz + (Math.random() - 0.5) * 260, 0, pk, ping.decaySec, this.ctx.currentTime, 0.0005);
  }

  playEmptyClick() {
    this.onVisualCue(t('cue.dryFire'), false);
    this._beep(520, 0.035, 0.12, 'square');
  }

  playReloadStart() {
    this._beep(290, 0.055, 0.10, 'triangle');
  }

  playBoltSlap() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._noise('bandpass', 520, 1.6, 0.16, 0.042, now);
    for (const [f0, f1, pk, dur, tp] of [[1680, 560, 0.15, 0.055, 'triangle'], [2920, 1480, 0.09, 0.036, 'sawtooth']]) {
      this._tone(tp, f0, f1, pk, dur + 0.008, now + 0.018, 0.0008);
    }
  }

  playReloadComplete() {
    this.onVisualCue(t('cue.reloadDone'), false);
    this._beep(640, 0.055, 0.11, 'triangle');
    const t = setTimeout(() => this._beep(860, 0.05, 0.09, 'triangle'), 70);
    this._reloadTimers.push(t);
  }

  playGlassShatter(mode = 'shatter') {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    if (mode === 'crack') {
      this._noise('highpass', 2200, 0, 0.16, 0.075, now);
      for (let i = 0; i < 4; i += 1) this._tone('sine', 2800 + Math.random() * 2600, 0, 0.065, 0.085, now + i * 0.018 + Math.random() * 0.01, 0.0008);
      return;
    }
    this._noise('highpass', 1850, 0, 0.26, 0.22, now);
    this._tone('triangle', 1180, 340, 0.14, 0.07, now);
    for (let i = 0; i < 9; i += 1) {
      const f = 2500 + Math.random() * 3800;
      this._tone(i % 2 ? 'triangle' : 'sine', f, f * 0.92, 0.068 * (1 - i * 0.05), 0.12, now + 0.012 + i * 0.018 + Math.random() * 0.016, 0.0006);
    }
    for (let j = 0; j < 7; j += 1) {
      this._tone('sine', 3200 + Math.random() * 3400, 0, 0.036 * (1 - j * 0.08), 0.075, now + 0.24 + j * 0.058 + Math.random() * 0.045, 0.0005);
    }
  }

  playCctvDestroy() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._noise('highpass', 2400, 0, 0.18, 0.075, now, 0, 0.0008);
    for (let i = 0; i < 4; i += 1) this._tone('sine', 3200 + i * 620 + Math.random() * 480, 3200 + i * 620, 0.055 * (1 - i * 0.14), 0.065, now + i * 0.014, 0.0008);
    for (const [off, freq, peak] of [[0.022, 3900, 0.14], [0.068, 5200, 0.11], [0.125, 4400, 0.08], [0.195, 3600, 0.05]]) this._noise('bandpass', freq, 3.6, peak, 0.024, now + off, 0, 0.0008);
    this._tone('sawtooth', 165, 92, 0.085, 0.22, now + 0.02, 0.0008);
    this._tone('triangle', 860, 145, 0.072, 0.38, now + 0.06, 0.0008, 0.03);
    this._tone('sine', 210, 72, 0.09, 0.08, now + 0.33, 0.0008);
  }

  playPaHornDestroy() {
    this.onVisualCue(t('cue.paDestroyed'), false);
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._tone('triangle', 1180, 920, 0.14, 0.14, now, 0.0008);
    this._tone('sine', 2160, 1840, 0.085, 0.11, now, 0.0008);
    this._tone('sine', 3420, 2950, 0.05, 0.07, now, 0.0008);
    const fbT = now + 0.018, fbOsc = this._cO(), fbBp = this._cF(), fbG = this._cG();
    fbOsc.type = 'sawtooth'; _sv(fbOsc.frequency, 1780, fbT); _lr(fbOsc.frequency, 1845, fbT + 0.08); _lr(fbOsc.frequency, 1760, fbT + 0.18);
    fbBp.type = 'bandpass'; fbBp.frequency.value = 1800; fbBp.Q.value = 6.5;
    _sv(fbG.gain, 0.001, fbT); _lr(fbG.gain, 0.16, fbT + 0.025); _sv(fbG.gain, 0.14, fbT + 0.165); _er(fbG.gain, 0.0008, fbT + 0.185);
    fbOsc.connect(fbBp); fbBp.connect(fbG); this._cm(fbG); fbOsc.start(fbT); fbOsc.stop(fbT + 0.192);
    const popT = fbT + 0.182;
    this._noise('highpass', 1850, 0, 0.19, 0.032, popT, 0, 0.0008);
    this._tone('sine', 165, 48, 0.12, 0.055, popT, 0.0008);
  }

  playCeramicShatter() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._noise('bandpass', 2650, 1.6, 0.24, 0.095, now);
    for (let i = 0; i < 7; i += 1) {
      const f = 1480 + Math.random() * 2250;
      this._tone(i % 2 ? 'sine' : 'triangle', f, f * 0.86, 0.075 * (1 - i * 0.08), 0.095, now + 0.010 + i * 0.024 + Math.random() * 0.018, 0.0008);
    }
    this._tone('sine', 3420, 0, 0.042, 0.11, now + 0.078, 0.0006);
    this._noise('bandpass', 760, 1.4, 0.085, 0.125, now + 0.015, 340);
  }

  playWeaponInspect() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._noise('bandpass', 980, 1.9, 0.044, 0.25, now, 560, 0.001, 0.06);
    for (const [d, f, pk] of [[0.045, 1480, 0.028], [0.115, 2180, 0.020]]) this._tone('triangle', f, f * 0.68, pk, 0.036, now + d, 0.0005);
  }

  playPickup(type = 'ammo') {
    const key =
      type === 'medkit'
        ? 'cue.pickupMedkit'
        : type === 'grenade'
          ? 'cue.pickupGrenade'
          : type === 'heavy_weapon'
            ? 'cue.pickupSaw'
            : 'cue.pickupAmmo';
    this.onVisualCue(t(key), false);
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    if (type === 'medkit') {
      this._tone('sine', 520, 780, 0.14, 0.14, now);
      this._tone('triangle', 780, 1040, 0.11, 0.18, now + 0.09);
    } else if (type === 'heavy_weapon') {
      this._noise('bandpass', 1450, 2.2, 0.18, 0.09, now);
      this._tone('sawtooth', 190, 95, 0.18, 0.14, now + 0.03);
      this._tone('triangle', 680, 920, 0.12, 0.16, now + 0.12);
    } else {
      this._noise('bandpass', 2100, 2.5, 0.14, 0.06, now);
      this._tone('triangle', 640, 880, 0.10, 0.09, now + 0.04);
    }
  }

  playGrenadeThrow() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    // Pin pull metallic ring + throwing arm whoosh
    this._tone('sine', 3100, 2400, 0.07, 0.06, now);
    this._noise('bandpass', 780, 1.4, 0.16, 0.15, now + 0.04, 340);
  }

  playGrenadeBounce() {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._tone('triangle', 920 + Math.random() * 240, 380, 0.09, 0.045, now);
    this._noise('highpass', 1600, 0, 0.06, 0.025, now);
  }

  playExplosion(distance = 8.0) {
    this.onVisualCue(t('cue.explosion'), true);
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const atten = Math.max(0.22, Math.min(1.0, 1.0 - Math.max(0, distance - 4) / 48));
    // Sub-bass pressure wave + mid crack + long canyon rumble decay
    this._tone('sine', 125, 28, 0.52 * atten, 0.65, now);
    this._tone('sawtooth', 88, 24, 0.32 * atten, 0.50, now + 0.01);
    this._noise('lowpass', 720, 0, 0.48 * atten, 0.78, now, 180, 0.001, 0.015, this.longNoiseBuffer);
    this._noise('bandpass', 2400, 1.4, 0.24 * atten, 0.24, now + 0.02, 750);
  }

  playFlashlightToggle(isOn = true) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._noise('bandpass', isOn ? 3200 : 2500, 3.5, 0.14, 0.018, now);
    for (const [off, f, pk] of [[0, isOn ? 1850 : 1580, 0.085], [0.024, isOn ? 2550 : 1240, 0.072]]) {
      this._tone('triangle', f, f * 0.55, pk, 0.022, now + off, 0.0008);
    }
  }

  playHit(isHeadshot = false, killed = false) {
    this._beep(isHeadshot ? 1480 : 980, 0.045, 0.11, 'sine');
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._tone('triangle', isHeadshot ? 172 : 142, 42, 0.24, 0.105, now);
    this._noise('lowpass', isHeadshot ? 920 : 540, 0, 0.18, 0.085, now);
    if (isHeadshot) this._tone('sawtooth', 1750, 480, 0.11, 0.05, now);
    if (this._enemyGruntCooldown <= 0 || killed) {
      this._enemyGruntCooldown = killed ? 0.55 : 0.34;
      const dur = killed ? 0.24 : 0.135, vStart = now + 0.015, vocalOsc = this._cO(), f1 = this._cF(), f2 = this._cF(), vg = this._cG();
      vocalOsc.type = 'sawtooth'; _sv(vocalOsc.frequency, killed ? 122 : 140 + Math.random() * 20, vStart); _er(vocalOsc.frequency, killed ? 68 : 92, vStart + dur);
      f1.type = 'bandpass'; _sv(f1.frequency, 430, vStart); f1.Q.value = 4.2;
      f2.type = 'bandpass'; _sv(f2.frequency, 1120, vStart); f2.Q.value = 5.0;
      _sv(vg.gain, 0.001, vStart); _lr(vg.gain, killed ? 0.135 : 0.095, vStart + 0.025); _er(vg.gain, 0.001, vStart + dur);
      vocalOsc.connect(f1); vocalOsc.connect(f2); f1.connect(vg); f2.connect(vg); this._cm(vg); vocalOsc.start(vStart); vocalOsc.stop(vStart + dur + 0.02);
    }
  }

  playPlayerHit() {
    this.onVisualCue(t('cue.underFire'), true);
    this._beep(110, 0.14, 0.26, 'sawtooth');
  }

  playFootstep(surface = 'wet', isSprinting = false, onDielectricMat = false) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime, volScale = isSprinting ? 1.35 : 0.92, pitchJitter = 0.94 + Math.random() * 0.12;
    const matStep = computeDielectricMatStepGain(onDielectricMat, isSprinting ? 1.45 : 1.0);
    const startFreq = (surface === 'metal' ? 225 : surface === 'concrete' ? 138 : surface === 'water' ? 84 : 96) * pitchJitter;
    this._tone(surface === 'metal' ? 'triangle' : 'sine', startFreq, surface === 'metal' ? 92 : surface === 'concrete' ? 52 : 40, (surface === 'concrete' ? 0.064 * (matStep.dampened ? matStep.gain : 1) : 0.056) * volScale, 0.062, now);
    if (surface === 'wet' || surface === 'water') {
      this._noise('bandpass', surface === 'water' ? 780 : 1960 * pitchJitter, surface === 'water' ? 1.3 : 1.5, (surface === 'water' ? 0.095 : 0.056) * volScale, surface === 'water' ? 0.15 : 0.085, now, surface === 'water' ? 340 : 0);
      if (surface === 'wet') this._noise('highpass', 2850, 0, 0.024 * volScale, 0.05, now + 0.026, 0, 0.0008);
    } else if (surface === 'concrete') {
      this._noise(matStep.dampened ? 'lowpass' : 'bandpass', (matStep.dampened ? matStep.lowpassHz : 1280) * pitchJitter, matStep.dampened ? 0.8 : 2.1, 0.044 * volScale * (matStep.dampened ? matStep.gain : 1), 0.040, now);
    } else if (surface === 'metal') {
      this._noise('bandpass', 2650 * pitchJitter, 4.2, 0.038 * volScale, 0.030, now, 0, 0.0008);
      for (const [f, a, d] of [[310 * pitchJitter, 0.034, 0.135], [615 * pitchJitter, 0.030, 0.115], [1340 * pitchJitter, 0.017, 0.072]]) {
        this._tone('sine', f, f * 0.93, a * volScale, d, now, 0.0006);
      }
    }
  }

  playBreakerSwitch(key) {
    this.onVisualCue(t('cue.powerCut', { zone: key }), false);
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._tone('sine', 175, 42, 0.28, 0.105, now);
    this._noise('bandpass', 680, 4.5, 0.22, 0.068, now);
    [0.032, 0.064, 0.102, 0.148, 0.205].forEach((off, i) => {
      this._noise('bandpass', i ? 2800 + i * 420 : 3800, i ? 3.2 : 1.8, i ? Math.max(0.05, 0.14 - i * 0.022) : 0.24, i ? 0.018 : 0.036, now + off);
    });
    const coilOsc = this._cO(), coilLp = this._cF(), coilGain = this._cG();
    coilOsc.type = 'sawtooth'; _sv(coilOsc.frequency, 220, now + 0.03); _er(coilOsc.frequency, 36, now + 0.62);
    coilLp.type = 'lowpass'; _sv(coilLp.frequency, 520, now + 0.03); _er(coilLp.frequency, 110, now + 0.62);
    _sv(coilGain.gain, 0.16, now + 0.03); _er(coilGain.gain, 0.001, now + 0.65);
    coilOsc.connect(coilLp); coilLp.connect(coilGain); this._cm(coilGain); coilOsc.start(now + 0.03); coilOsc.stop(now + 0.68);
    [0.168, 0.232, 0.308].forEach((off, i) => this._tone('triangle', 1480 - i * 190, 620, 0.075 - i * 0.015, 0.026, now + off, 0.0008));
  }

  playBreakerCut(key) {
    this.playBreakerSwitch(key);
  }

  playDoorUnlock(paAlarmGain = 1.0) {
    this.onVisualCue(t('cue.doorOpened'), false);
    if (!this._ready()) return;
    const now = this.ctx.currentTime, paScale = _cl01(Number.isFinite(paAlarmGain) ? paAlarmGain : 1.0);
    if (paScale > 0.01) {
      for (const [off, f0, f1, peak] of [[0.14, 660, 880, 0.038], [0.27, 660, 880, 0.020]]) {
        const t = now + off, o = this._cO(), hp = this._cF(), lp = this._cF(), g = this._cG();
        o.type = 'sawtooth'; _sv(o.frequency, f0, t); _sv(o.frequency, f1, t + 0.11);
        hp.type = 'highpass'; hp.frequency.value = 350; lp.type = 'lowpass'; lp.frequency.value = 2800;
        _sv(g.gain, 0.001, t); _lr(g.gain, peak * paScale, t + 0.02); _er(g.gain, 0.0008, t + 0.28);
        o.connect(hp); hp.connect(lp); lp.connect(g); this._cm(g); o.start(t); o.stop(t + 0.30);
      }
    }
    [0.02, 0.12, 0.21, 0.31, 0.42, 0.55].forEach((off, i) => {
      const f = 1480 + i * 95;
      this._tone('triangle', f, f * 0.46, 0.088, 0.030, now + off, 0.0008);
      this._noise('bandpass', 2400 + i * 110, 3.2, 0.065, 0.022, now + off, 0, 0.0008);
    });
    for (const [off, bf, rf] of [[0.66, 118, 520], [0.82, 102, 465]]) {
      const t = now + off;
      this._tone('triangle', bf, 38, 0.24, 0.15, t);
      const clank = this._cO(), cLp = this._cF(), cg = this._cG();
      clank.type = 'sawtooth'; _sv(clank.frequency, rf, t); _er(clank.frequency, rf * 0.72, t + 0.16);
      cLp.type = 'bandpass'; _sv(cLp.frequency, rf * 1.4, t); cLp.Q.value = 3.8;
      _sv(cg.gain, 0.11, t); _er(cg.gain, 0.0008, t + 0.18);
      clank.connect(cLp); cLp.connect(cg); this._cm(cg); clank.start(t); clank.stop(t + 0.19);
    }
    this._noise('bandpass', 2450, 2.4, 0.11, 0.36, now + 1.02, 1050, 0.001, 0.045);
    const slideStart = now + 1.15, rumbleOsc = this._cO(), rLp = this._cF(), rg = this._cG();
    rumbleOsc.type = 'sawtooth'; _sv(rumbleOsc.frequency, 58, slideStart); _lr(rumbleOsc.frequency, 44, slideStart + 1.05);
    rLp.type = 'lowpass'; _sv(rLp.frequency, 155, slideStart);
    _sv(rg.gain, 0.001, slideStart); _lr(rg.gain, 0.145, slideStart + 0.14); _sv(rg.gain, 0.135, slideStart + 0.88); _er(rg.gain, 0.001, slideStart + 1.10);
    rumbleOsc.connect(rLp); rLp.connect(rg); this._cm(rg); rumbleOsc.start(slideStart); rumbleOsc.stop(slideStart + 1.14);
    this._noise('lowpass', 195, 0, 0.095, 1.08, slideStart, 0, 0.001, 0.12, this.longNoiseBuffer);
    this._tone('sine', 84, 34, 0.15, 0.16, now + 2.22);
  }

  playDoorOpen() {
    this.playDoorUnlock();
  }

  playRecorderPickup() {
    this.onVisualCue(t('cue.alarm'), true);
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    this._tone('triangle', 2450, 920, 0.14, 0.055, now);
    this._noise('bandpass', 3400, 3.6, 0.13, 0.032, now);
    this._tone('sine', 155, 52, 0.22, 0.115, now + 0.095);
    this._noise('bandpass', 540, 1.6, 0.11, 0.075, now + 0.095);
    for (const [off, f, dur, pk] of [[0.235, 988, 0.058, 0.11], [0.305, 1318, 0.105, 0.12]]) this._tone('sine', f, 0, pk, dur, now + off, 0.0008, 0.008);
  }

  playWinchStart() {
    this.onVisualCue(t('cue.winchStart'), false);
    this._beep(260, 0.25, 0.18, 'sawtooth');
  }

  playVictory() {
    this.stopWinchLoop();
    this.onVisualCue(t('cue.victory'), false);
    this._beep(523, 0.15, 0.16, 'triangle');
    setTimeout(() => this._beep(659, 0.15, 0.16, 'triangle'), 140);
    setTimeout(() => this._beep(784, 0.3, 0.18, 'triangle'), 280);
  }

  playDefeat() {
    this.stopWinchLoop();
    this.onVisualCue(t('cue.defeat'), true);
    this._beep(180, 0.22, 0.20, 'sawtooth');
    setTimeout(() => this._beep(120, 0.35, 0.20, 'sawtooth'), 200);
  }

  playUiHover() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._beepRaw(1260, 0.016, 0.025, 'sine');
  }

  playUiClick() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this._beepRaw(740, 0.028, 0.055, 'triangle');
  }

  _beepRaw(freq, duration, peakGain, type = 'sine') {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this._cO();
    osc.type = type;
    _sv(osc.frequency, freq, now);
    const gain = this._cG();
    _sv(gain.gain, peakGain, now);
    _er(gain.gain, 0.001, now + duration);
    osc.connect(gain);
    this._cm(gain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  _playAlarmPulse(paAlarmGain = 1.0) {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const paScale = Math.max(0, Math.min(1, Number.isFinite(paAlarmGain) ? paAlarmGain : 1.0));
    const osc = this._cO();
    osc.type = 'sawtooth';
    _sv(osc.frequency, 520, now);
    _lr(osc.frequency, 760, now + 0.25);
    _lr(osc.frequency, 480, now + 0.5);

    const filter = this._cF();
    filter.type = 'lowpass';
    filter.frequency.value = 1350;

    const gain = this._cG();
    const corePeak = 0.042 + 0.058 * paScale;
    _sv(gain.gain, 0.001, now);
    _lr(gain.gain, corePeak, now + 0.05);
    _er(gain.gain, 0.001, now + 0.55);

    osc.connect(filter);
    filter.connect(gain);
    this._cm(gain);
    osc.start(now);
    osc.stop(now + 0.58);

    // R13 Pillar 5: Distant bandpass-filtered (350Hz–2800Hz) outdoor PA horn metallic echo scaled by computePaAlarmGain!
    if (paScale > 0.01) {
      for (const [delay, peak] of [[0.115, 0.058], [0.245, 0.028]]) {
        const t = now + delay;
        const eOsc = this._cO();
        eOsc.type = 'sawtooth';
        _sv(eOsc.frequency, 520, t);
        _lr(eOsc.frequency, 760, t + 0.25);
        _lr(eOsc.frequency, 480, t + 0.50);
        const hp = this._cF();
        hp.type = 'highpass'; hp.frequency.value = 350;
        const lp = this._cF();
        lp.type = 'lowpass'; lp.frequency.value = 2800;
        const hornPeak = this._cF();
        hornPeak.type = 'peaking'; hornPeak.frequency.value = 1280; hornPeak.Q.value = 2.6; hornPeak.gain.value = 5.0;
        const eGain = this._cG();
        _sv(eGain.gain, 0.001, t);
        _lr(eGain.gain, peak * paScale, t + 0.045);
        _er(eGain.gain, 0.0008, t + 0.54);
        eOsc.connect(hp); hp.connect(lp); lp.connect(hornPeak); hornPeak.connect(eGain); this._cm(eGain);
        eOsc.start(t); eOsc.stop(t + 0.56);
      }
    }
  }

  _ensureWinchLoop() {
    if (!this._ready() || this._winchOsc) return;
    const now = this.ctx.currentTime;
    const osc = this._cO();
    osc.type = 'sawtooth';
    _sv(osc.frequency, 84, now);
    const filter = this._cF();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = this._cG();
    _sv(gain.gain, 0.075, now);

    osc.connect(filter);
    filter.connect(gain);
    this._cm(gain);
    osc.start(now);
    this._winchOsc = osc;
    this._winchGain = gain;
  }

  stopWinchLoop() {
    if (this._winchOsc) {
      try {
        this._winchOsc.stop();
        this._winchOsc.disconnect();
      } catch {
        // Ignored.
      }
      this._winchOsc = null;
    }
    if (this._winchGain) {
      try {
        this._winchGain.disconnect();
      } catch {
        // Ignored.
      }
      this._winchGain = null;
    }
  }

  _beep(freq, duration, peakGain, type = 'sine') {
    if (!this._ready()) return;
    const now = this.ctx.currentTime;
    const osc = this._cO();
    osc.type = type;
    _sv(osc.frequency, freq, now);
    const gain = this._cG();
    _sv(gain.gain, peakGain, now);
    _er(gain.gain, 0.001, now + duration);
    osc.connect(gain);
    this._cm(gain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  _createNoiseBuffer(seconds) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _tone(tp, f0, f1, pk, dur, t = this.ctx.currentTime, gEnd = 0.001, atk = 0) {
    const o = this._cO(), g = this._cG();
    o.type = tp; _sv(o.frequency, f0, t); if (f1 > 0 && f1 !== f0) _er(o.frequency, f1, t + dur);
    if (atk > 0) { _sv(g.gain, 0.001, t); _lr(g.gain, pk, t + atk); } else _sv(g.gain, pk, t);
    _er(g.gain, gEnd, t + dur); o.connect(g); this._cm(g); o.start(t); o.stop(t + dur + 0.012);
  }
  _noise(ft, f0, q, pk, dur, t = this.ctx.currentTime, f1 = 0, gEnd = 0.001, atk = 0, buf = null) {
    const s = this._cB(), f = this._cF(), g = this._cG();
    s.buffer = buf || this.noiseBuffer; f.type = ft; _sv(f.frequency, f0, t);
    if (f1 > 0 && f1 !== f0) _er(f.frequency, f1, t + dur); if (q) f.Q.value = q;
    if (atk > 0) { _sv(g.gain, 0.001, t); _lr(g.gain, pk, t + atk); } else _sv(g.gain, pk, t);
    _er(g.gain, gEnd, t + dur); s.connect(f); f.connect(g); this._cm(g); s.start(t); s.stop(t + dur + 0.014);
  }
  _cO() { return this.ctx.createOscillator(); }
  _cG() { return this.ctx.createGain(); }
  _cF() { return this.ctx.createBiquadFilter(); }
  _cB() { return this.ctx.createBufferSource(); }
  _cm(n) { n.connect(this.masterGain); return n; }

  _ready() {
    return Boolean(this.ctx && !this.paused && this.ctx.state === 'running');
  }
}
