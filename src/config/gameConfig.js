// Central configuration for "gun" - all tunable parameters live here.

export const GAME_CONFIG = {
  seed: 20260401,

  simulation: {
    fixedStep: 1 / 60,
    maxFrameDelta: 0.1,
    maxSubSteps: 6,
  },

  world: {
    bounds: {
      minX: -70,
      maxX: 70,
      minY: -6,
      maxY: 28,
      minZ: -55,
      maxZ: 55,
    },
    gravity: 22.0,
  },

  player: {
    maxHp: 100,
    walkSpeed: 4.5,
    sprintSpeed: 7.0,
    crouchSpeed: 2.3,
    jumpSpeed: 6.9,
    radius: 0.38,
    standHeight: 1.75,
    crouchHeight: 1.05,
    standEyeHeight: 1.58,
    crouchEyeHeight: 0.92,
    eyeLerpSpeed: 12.0,
    stepHeight: 0.32,
    groundAccel: 42.0,
    airAccel: 12.0,
    friction: 14.0,
    baseFov: 70,
    adsFov: 48,
    adsTransitionSpeed: 11.0,
    maxPitch: (85 * Math.PI) / 180,
    bobAmplitudeWalk: 0.032,
    bobAmplitudeSprint: 0.058,
    bobAmplitudeCrouch: 0.018,
    bobFrequencyWalk: 9.5,
    bobFrequencySprint: 13.5,
    bobFrequencyCrouch: 6.8,
  },

  weapon: {
    name: 'M-01 突击步枪',
    magSize: 30,
    initialReserve: 120,
    maxReserve: 180,
    rpm: 600,
    reloadDuration: 1.9,
    maxRange: 140,
    hipSpreadBase: 0.0085,
    hipSpreadPerShot: 0.0046,
    hipSpreadMax: 0.052,
    spreadRecoveryRate: 0.115,
    adsSpreadMultiplier: 0.5,
    recoilPitchPerShot: 0.0135,
    recoilYawRange: 0.0045,
    recoilPitchMax: 0.15,
    recoilRecoveryRate: 7.5,
    muzzleWallCheckDist: 0.95,
    damage: {
      head: 100,
      torso: 34,
      limb: 25,
    },
  },

  heavyWeapon: {
    id: 'saw',
    name: 'M-249 重机枪',
    magSize: 100,
    initialReserve: 100,
    maxReserve: 200,
    rpm: 780,
    reloadDuration: 2.8,
    maxRange: 150,
    hipSpreadBase: 0.015,
    hipSpreadPerShot: 0.0038,
    hipSpreadMax: 0.064,
    spreadRecoveryRate: 0.095,
    adsSpreadMultiplier: 0.55,
    recoilPitchPerShot: 0.016,
    recoilYawRange: 0.0068,
    recoilPitchMax: 0.18,
    recoilRecoveryRate: 6.8,
    damage: {
      head: 100,
      torso: 38,
      limb: 28,
    },
  },

  grenade: {
    initialCount: 2,
    maxCount: 4,
    throwSpeed: 15.5,
    throwUpBoost: 3.6,
    gravity: 18.0,
    fuseDuration: 2.2,
    throwCooldown: 0.75,
    blastRadius: 7.2,
    maxDamage: 135,
    playerSelfDamageScale: 0.65,
    alertHearingRange: 36.0,
  },

  mission: {
    breakerInteractRange: 2.0,
    breakerHoldDuration: 1.5,
    breakerAimCosThreshold: Math.cos((28 * Math.PI) / 180),
    recorderInteractRange: 3.2,
    winchInteractRange: 3.0,
    extractionDuration: 8.0,
    departureCameraDuration: 3.2,
  },

  enemy: {
    maxHp: 100,
    fovDegrees: 100,
    sightRange: 35,
    hearingRange: 25,
    firstSightDelay: 0.7,
    burstCount: 3,
    burstShotInterval: 0.11,
    burstDamage: 8,
    burstCooldown: 1.4,
    searchDuration: 6.0,
    moveSpeedPatrol: 2.1,
    moveSpeedAlert: 3.4,
    radius: 0.42,
    height: 1.78,
    eyeHeight: 1.56,
    baseSpreadRad: 0.016,
    spreadPerMeter: 0.0014,
    maxSpreadRad: 0.075,
  },

  graphics: {
    fogColor: 0x0a1626,
    fogDensity: 0.0115,
    skyColor: 0x091423,
    dynamicResolutionMin: 0.65,
    dynamicResolutionMax: 1.0,
    targetFpsLow: 48,
    targetFpsHigh: 57,
  },

  defaultSettings: {
    mouseSensitivity: 1.0,
    masterVolume: 0.65,
    cameraBob: 1.0,
    quality: 'medium', // 'medium' | 'low'
    dynamicResolution: true,
    showFps: false, // Hidden by default per M1.5 restrained HUD design; toggleable in Settings
  },
};

export function createSeededRng(seed = GAME_CONFIG.seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
