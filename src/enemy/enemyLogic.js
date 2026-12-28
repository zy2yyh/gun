// Pure headless Enemy FSM & segmented hitbox logic (Head / Torso / Limbs).
// Follows gun.md §5: PATROL -> INVESTIGATE -> COMBAT -> SEARCH -> PATROL, plus DEAD state.

import { GAME_CONFIG, createSeededRng } from '../config/gameConfig.js';
import { rayIntersectAABB } from '../physics/collision.js';

export const ENEMY_STATE = {
  PATROL: 'patrol',
  INVESTIGATE: 'investigate',
  COMBAT: 'combat',
  SEARCH: 'search',
  DEAD: 'dead',
};

// Pure deterministic R07 enemy weapon-mounted tactical flashlight intensity solver:
// Keeps light OFF (0.0) during quiet PATROL/INVESTIGATE or when dead, and turns ON (>0) during SEARCH/COMBAT!
export function computeEnemyLightIntensity(state, alive = true) {
  if (!alive || state === ENEMY_STATE.DEAD) return 0;
  if (state === ENEMY_STATE.COMBAT) return 1.0;
  if (state === ENEMY_STATE.SEARCH) return 0.78;
  return 0;
}

// Pure deterministic R12 tactical flashlight stealth-detection coupling solver:
// Returns strictly 0 when flashlight is OFF (preserving exact 0.7s default sight delay & all stealth tests!),
// and yields a bounded positive detection acceleration ramp (0..1.45) when shining ON directly toward a guard within 24m!
export function computeFlashlightDetectionBonus(flashlightOn, dist, aimDot) {
  if (!flashlightOn) return 0;
  const d = Number(dist);
  const dot = Number(aimDot);
  if (!Number.isFinite(d) || !Number.isFinite(dot) || d <= 0 || d >= 24.0 || dot <= 0.60) {
    return 0;
  }
  const coneFactor = Math.max(0, Math.min(1, (dot - 0.60) / 0.40));
  const distFactor = Math.max(0, Math.min(1, 1 - Math.max(0, d - 3.0) / 21.0));
  return Number((1.45 * distFactor * Math.pow(coneFactor, 1.35)).toFixed(4));
}

// Pure deterministic R08 wounded asymmetric limp cadence intensity:
// 0 when dead (hp <= 0) or healthy (hp / maxHp >= 0.50); smooth 0..1 ramp as HP drops below 50%!
export function computeWoundedLimpFactor(hp, maxHp = GAME_CONFIG.enemy.maxHp) {
  const m = Math.max(1, Number(maxHp) || 100);
  const h = Number(hp);
  if (!Number.isFinite(h) || h <= 0) return 0;
  const ratio = h / m;
  if (ratio >= 0.5) return 0;
  const raw = Math.max(0, Math.min(1, (0.5 - ratio) / 0.5));
  const smooth = raw * raw * (3 - 2 * raw) * 0.55 + raw * 0.45;
  return Number(smooth.toFixed(4));
}

// Pure deterministic R15 enemy torso/vest dynamic bullet-wound decal progression stage (0..3):
// 0 = intact (hp >= maxHp), 1 = first wound (hp < maxHp), 2 = heavy wound (hp <= 50%), 3 = critical/dead (hp <= 0)!
export function computeEnemyWoundStage(hp, maxHp = GAME_CONFIG.enemy.maxHp) {
  const m = Math.max(1, Number(maxHp) || 100);
  const h = Number(hp);
  if (!Number.isFinite(h) || h >= m) return 0;
  if (h <= 0) return 3;
  if (h <= m * 0.5) return 2;
  return 1;
}

export const HIT_FLINCH_DURATION = 0.22;
export const ALERT_TRANSITION_DURATION = 0.35;
export const LOW_HP_STAGGER_DURATION = 0.18;

// Pure deterministic M2 tactical cover-selection solver (gun.md §5: "受击时尝试移动到附近空闲掩体").
// Picks the nearest unoccupied cover anchor on the same elevation band (within maxDist) while avoiding
// spots closer to the attacker than the guard's own position when alternatives exist.
export function findNearestFreeCover(enemyPos, coverSpots = [], occupiedIds = null, attackerPos = null, maxDist = 14.0) {
  if (!enemyPos || !Array.isArray(coverSpots) || coverSpots.length === 0) return null;
  let best = null;
  let bestScore = Infinity;
  for (let i = 0; i < coverSpots.length; i += 1) {
    const spot = coverSpots[i];
    if (!spot) continue;
    if (occupiedIds && occupiedIds.has(spot.id)) continue;
    if (Math.abs((spot.y ?? enemyPos.y) - enemyPos.y) > 1.35) continue;
    const dist = Math.hypot(spot.x - enemyPos.x, spot.z - enemyPos.z);
    if (dist > maxDist || dist < 0.85) continue;
    let score = dist;
    if (attackerPos) {
      const attackerDist = Math.hypot(spot.x - attackerPos.x, spot.z - attackerPos.z);
      if (attackerDist < 3.0) score += 6.0;
    }
    if (score < bestScore) {
      bestScore = score;
      best = spot;
    }
  }
  return best;
}

// Pure deterministic R17 dynamic wind/stride PRC-152 whip-antenna flex solver (strictly 0 when frozen === true!)
export function computeEnemyAntennaFlex(time = 0, moveSpeed = 0, windSpeed = 0.5, frozen = false) {
  if (frozen) return { pitchRad: 0, rollRad: 0, tipBend: 0 };
  const t = Number.isFinite(Number(time)) ? Number(time) : 0;
  const spd = Math.max(0, Number(moveSpeed) || 0);
  const wnd = Math.max(0, Number(windSpeed) || 0);
  const wAmp = Math.min(1.5, wnd) * 0.115;
  const mAmp = Math.min(1.2, spd / 2.6) * 0.095;
  const pitchRad = Number((Math.sin(t * 3.6 + 0.45) * wAmp + Math.sin(t * 6.8 + 0.6) * mAmp - mAmp * 0.65).toFixed(4));
  const rollRad = Number((Math.cos(t * 2.9 + 0.8) * wAmp * 1.15 + Math.cos(t * 5.2 + 0.3) * mAmp * 0.55).toFixed(4));
  return { pitchRad, rollRad, tipBend: Number(Math.hypot(pitchRad, rollRad).toFixed(4)) };
}

// Pure deterministic R17 0.18s low-HP (<= 50% HP crossing) heavy combat torso stagger pose solver
export function computeLowHpStaggerPose(timer) {
  if (!Number.isFinite(timer) || timer <= 0) {
    return { active: false, intensity: 0, torsoPitch: 0, torsoRoll: 0, pelvisDrop: 0 };
  }
  const rem = Math.min(LOW_HP_STAGGER_DURATION, Math.max(0, timer)) / LOW_HP_STAGGER_DURATION;
  const intensity = rem * (0.42 + 0.58 * Math.sin(rem * Math.PI * 0.85));
  return {
    active: true,
    intensity: Number(intensity.toFixed(4)),
    torsoPitch: Number((0.24 * intensity).toFixed(4)),
    torsoRoll: Number((-0.14 * intensity).toFixed(4)),
    pelvisDrop: Number((0.048 * intensity).toFixed(4)),
  };
}

// Pure deterministic R11 2-to-4 round tactical burst rhythm with brief breath pauses between bursts!
// Burst 0 preserves exact default burstCount (3) & burstCooldown for first-contact cadence consistency;
// subsequent bursts alternate naturally through 2-, 3-, and 4-round controlled tactical bursts!
const TACTICAL_BURST_PATTERN = [3, 2, 4, 3, 2, 4];
const TACTICAL_PAUSE_SCALES = [1.0, 0.86, 1.18, 1.0, 0.90, 1.14];
export function computeEnemyBurstCadence(
  burstIndex = 0,
  baseCount = GAME_CONFIG.enemy.burstCount,
  baseCooldown = GAME_CONFIG.enemy.burstCooldown
) {
  const idx = Math.max(0, Math.floor(Number(burstIndex) || 0));
  const rounds = idx === 0 ? Math.max(2, Math.min(4, Number(baseCount) || 3)) : TACTICAL_BURST_PATTERN[idx % TACTICAL_BURST_PATTERN.length];
  const scale = idx === 0 ? 1.0 : TACTICAL_PAUSE_SCALES[idx % TACTICAL_PAUSE_SCALES.length];
  const pauseSeconds = Number(((Number(baseCooldown) || 1.4) * scale).toFixed(4));
  return { burstIndex: idx, rounds, pauseSeconds };
}

// Pure deterministic R10 mid-range combat shooting crouch-lean brace factor:
// Braces an alive guard slightly lower into a realistic shooting stance during mid-range COMBAT (8m..28m),
// relaxing cleanly to 0 in PATROL/SEARCH/INVESTIGATE/DEAD or outside combat engagement band (zero hitbox/TTK change!).
export function computeCombatBraceFactor(state, dist) {
  if (state !== ENEMY_STATE.COMBAT || !Number.isFinite(dist)) return 0;
  if (dist <= 6.0 || dist >= 30.0) return 0;
  const sm = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const rise = sm(6.0, 11.0, dist);
  const fall = 1.0 - sm(24.0, 30.0, dist);
  return Number((rise * fall).toFixed(4));
}

// Pure deterministic R13 patrol & search NVG head-scan yaw sweep:
// Smoothly sweeps head/PVS-31 NVGs symmetrically left and right (±0.28..0.44 rad) during PATROL/SEARCH/INVESTIGATE,
// locks steadily forward (0) in COMBAT, and relaxes cleanly to 0 on DEAD (100% deterministic under ?freeze=1!).
export function computeEnemyHeadScanYaw(state, timeSeconds = 0, seed = 101) {
  if (state === ENEMY_STATE.COMBAT || state === ENEMY_STATE.DEAD) return 0;
  const t = Number(timeSeconds);
  const s = Number(seed) || 0;
  if (!Number.isFinite(t)) return 0;
  const phase = s * 0.137;
  if (state === ENEMY_STATE.PATROL) {
    const a = t * 0.62 + phase;
    const wave = 0.88 * Math.sin(a) + 0.12 * Math.sin(3 * a);
    return Number((wave * 0.38).toFixed(4));
  }
  if (state === ENEMY_STATE.SEARCH) {
    const a = t * 0.96 + phase;
    const wave = 0.88 * Math.sin(a) + 0.12 * Math.sin(3 * a);
    return Number((wave * 0.48).toFixed(4));
  }
  if (state === ENEMY_STATE.INVESTIGATE) {
    return Number((Math.sin(t * 0.78 + phase) * 0.28).toFixed(4));
  }
  return 0;
}

// Pure deterministic R09 0.35s tactical alert-transition animation solver:
// When a patrolling guard first detects the player and shifts into ALERT/COMBAT, blends a brief natural
// chin-dip toward the left shoulder-mic PTT + crisp rifle snap-up from low-ready to shouldered aim!
export function computeAlertTransitionPose(timer) {
  if (!Number.isFinite(timer) || timer <= 0) {
    return {
      active: false,
      progress: 1.0,
      chinDipPitch: 0,
      chinDipYaw: 0,
      chinDipRoll: 0,
      rifleRaiseBlend: 1.0,
    };
  }
  const clamped = Math.min(ALERT_TRANSITION_DURATION, Math.max(0, timer));
  const p = 1.0 - clamped / ALERT_TRANSITION_DURATION; // 0.0 at detection -> 1.0 at settle
  const callout = Math.sin(p * Math.PI);
  const raise = 1.0 - Math.pow(1.0 - p, 3.0);
  return {
    active: true,
    progress: Number(p.toFixed(4)),
    chinDipPitch: Number((0.28 * callout).toFixed(4)),
    chinDipYaw: Number((-0.26 * callout).toFixed(4)),
    chinDipRoll: Number((0.16 * callout).toFixed(4)),
    rifleRaiseBlend: Number(raise.toFixed(4)),
  };
}

// Pure deterministic R06 0.22s physical ballistic hit-flinch stagger pose solver:
// Projects incoming shot travel vector into enemy local frame (yaw) to drive momentary upper-torso,
// shoulder & weapon recoil without altering hitbox bounds or multi-shot TTK!
export function computeHitFlinchPose(timer, hitDir = null, enemyYaw = 0) {
  if (!Number.isFinite(timer) || timer <= 0) {
    return {
      active: false,
      intensity: 0,
      torsoPitch: 0,
      torsoYaw: 0,
      torsoRoll: 0,
      weaponPitch: 0,
      weaponKickZ: 0,
    };
  }

  const clamped = Math.min(HIT_FLINCH_DURATION, Math.max(0, timer));
  const rem = clamped / HIT_FLINCH_DURATION; // 1.0 at strike -> 0.0 at recovery
  // Fast snap-back impulse peaking right after impact and smoothly recovering to 0 at t=0
  const intensity = rem * (0.35 + 0.65 * Math.sin(rem * Math.PI * 0.85));

  const sinY = Math.sin(enemyYaw);
  const cosY = Math.cos(enemyYaw);
  let hx = hitDir && Number.isFinite(hitDir.x) ? hitDir.x : -sinY;
  let hz = hitDir && Number.isFinite(hitDir.z) ? hitDir.z : -cosY;
  const hLen = Math.hypot(hx, hz);
  if (hLen < 1e-4) {
    hx = -sinY;
    hz = -cosY;
  } else {
    hx /= hLen;
    hz /= hLen;
  }

  const localFwd = hx * sinY + hz * cosY;
  const localRight = hx * cosY - hz * sinY;

  const torsoPitch = (localFwd > 0.25 ? 0.19 : -0.24) * intensity;
  const torsoYaw = Math.max(-0.24, Math.min(0.24, localRight * 0.24)) * intensity;
  const torsoRoll = Math.max(-0.16, Math.min(0.16, -localRight * 0.16)) * intensity;
  const weaponPitch = -0.14 * intensity;
  const weaponKickZ = -0.044 * intensity;

  return {
    active: true,
    intensity: Number(intensity.toFixed(4)),
    torsoPitch: Number(torsoPitch.toFixed(4)),
    torsoYaw: Number(torsoYaw.toFixed(4)),
    torsoRoll: Number(torsoRoll.toFixed(4)),
    weaponPitch: Number(weaponPitch.toFixed(4)),
    weaponKickZ: Number(weaponKickZ.toFixed(4)),
  };
}

// Pure deterministic directional ballistic death fall solver:
// Projects lethal shot travel impulse (hitDir: away from shooter) into enemy local frame (yaw)
// so defeated guards collapse naturally away from the impact vector (backward, forward, or angled laterally)
// and places the arterial blood pool directly beneath the slumped torso!
export function computeDeathFallImpulse(hitDir, enemyYaw = 0, part = 'torso') {
  const sinY = Math.sin(enemyYaw);
  const cosY = Math.cos(enemyYaw);
  let hx = hitDir && Number.isFinite(hitDir.x) ? hitDir.x : -sinY;
  let hz = hitDir && Number.isFinite(hitDir.z) ? hitDir.z : -cosY;
  const hLen = Math.hypot(hx, hz);
  if (hLen < 1e-4) {
    hx = -sinY;
    hz = -cosY;
  } else {
    hx /= hLen;
    hz /= hLen;
  }

  // Enemy local +Z is forward (sinY, cosY); local +X is right (cosY, -sinY)
  const localFwd = hx * sinY + hz * cosY;
  const localRight = hx * cosY - hz * sinY;
  const fallsForward = localFwd > 0.25;
  const partBias = part === 'head' ? 1.15 : part === 'limb' ? 0.85 : 1.0;

  const fallPitch = fallsForward
    ? 1.38 + Math.min(0.10, localFwd * 0.08)
    : -(1.38 + Math.min(0.12, Math.abs(localFwd) * 0.10));
  // Rotating local +Y by negative Z tips torso toward local +X (away from shot arriving from -X)
  const fallRoll = Math.max(-0.44, Math.min(0.44, -localRight * 0.34 * partBias));
  const fallYawTwist = Math.max(
    -0.58,
    Math.min(0.58, localRight * 0.36 * partBias + (fallsForward ? 0.12 : -0.08))
  );
  const poolOffsetLocal = {
    x: Number((localRight * 0.34).toFixed(3)),
    z: Number((fallsForward ? 0.64 : -0.64).toFixed(3)),
  };

  return {
    localFwd: Number(localFwd.toFixed(4)),
    localRight: Number(localRight.toFixed(4)),
    fallsForward,
    fallPitch: Number(fallPitch.toFixed(4)),
    fallRoll: Number(fallRoll.toFixed(4)),
    fallYawTwist: Number(fallYawTwist.toFixed(4)),
    poolOffsetLocal,
  };
}

export class EnemyAgent {
  constructor(def, config = GAME_CONFIG.enemy, seedOffset = 101) {
    this.id = def.id;
    this.def = def;
    this.config = config;
    this.seedOffset = seedOffset;
    this.reset();
  }

  reset() {
    this.rng = createSeededRng(GAME_CONFIG.seed + this.seedOffset);
    this.isReinforcement = Boolean(this.def.isReinforcement);
    this.active = !this.isReinforcement;
    this.position = { ...this.def.spawn };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.yaw = this.def.yaw ?? 0;
    this.hp = this.config.maxHp;
    this.state = ENEMY_STATE.PATROL;

    this.patrolWaypoints = (this.def.patrolWaypoints || [this.def.spawn]).map((p) => ({ ...p }));
    this.waypointIndex = 0;
    this.alarmActive = false;

    this.lastKnownPlayerPos = null;
    this.investigateTarget = null;
    this.sightDelayTimer = 0;
    this.hasSeenPlayerInEngagement = false;
    this.searchTimer = 0;

    // Tactical cover-seeking & obstacle-steering state (M2)
    this.needsCover = false;
    this.coverRetargetCooldown = 0;
    this.coverTarget = null;
    this.claimedCoverId = null;
    this._stuckTimer = 0;
    this._avoidTimer = 0;
    this._avoidSign = (this.seedOffset % 2 === 0 ? 1 : -1);

    // Tactical 2-to-4 round burst controller
    this.burstShotsRemaining = 0;
    this.burstShotTimer = 0;
    this.burstCooldownTimer = 0;
    this.burstIndex = 0;
    this._currentBurstPause = this.config.burstCooldown;

    // Animation telemetry
    this.walkPhase = 0;
    this.muzzleFlashTimer = 0;
    this.fireRecoilTimer = 0;
    this.deathAnimProgress = 0;
    this.deathFall = null;
    this.hitFlashTimer = 0;
    this.hitFlinchTimer = 0;
    this.hitFlinchDir = null;
    this.lowHpStaggerTimer = 0;
    this.lowHpStaggerTriggered = false;
    this.hitCount = 0;
    this.alertTransitionTimer = 0;
    this.combatTargetDist = null;
    this.bloodDropTimer = 0.35;
  }

  activateReinforcement() {
    if (!this.isReinforcement || this.active) return false;
    this.active = true;
    this.alarmActive = true;
    this.state = ENEMY_STATE.PATROL;
    this.position = { ...this.def.spawn };
    this.yaw = this.def.yaw ?? 0;
    this.hp = this.config.maxHp;
    if (this.def.alarmWaypoints && this.def.alarmWaypoints.length > 0) {
      this.patrolWaypoints = this.def.alarmWaypoints.map((p) => ({ ...p }));
      this.waypointIndex = 0;
    }
    return true;
  }

  isAlive() {
    return this.active !== false && this.state !== ENEMY_STATE.DEAD && this.hp > 0;
  }

  getEyePosition() {
    return {
      x: this.position.x,
      y: this.position.y + this.config.eyeHeight,
      z: this.position.z,
    };
  }

  // Disjoint segmented world-space hitboxes for head (100), torso (34), and limbs (25).
  getHitboxes() {
    if (!this.isAlive()) return [];
    const { x, y, z } = this.position;
    return [
      {
        part: 'head',
        minX: x - 0.19,
        maxX: x + 0.19,
        minY: y + 1.44,
        maxY: y + 1.82,
        minZ: z - 0.19,
        maxZ: z + 0.19,
      },
      {
        part: 'torso',
        minX: x - 0.26,
        maxX: x + 0.26,
        minY: y + 0.84,
        maxY: y + 1.44,
        minZ: z - 0.22,
        maxZ: z + 0.22,
      },
      {
        part: 'limb',
        minX: x - 0.44,
        maxX: x - 0.26,
        minY: y + 0.84,
        maxY: y + 1.40,
        minZ: z - 0.16,
        maxZ: z + 0.16,
      },
      {
        part: 'limb',
        minX: x + 0.26,
        maxX: x + 0.44,
        minY: y + 0.84,
        maxY: y + 1.40,
        minZ: z - 0.16,
        maxZ: z + 0.16,
      },
      {
        part: 'limb',
        minX: x - 0.25,
        maxX: x + 0.25,
        minY: y + 0.0,
        maxY: y + 0.84,
        minZ: z - 0.20,
        maxZ: z + 0.20,
      },
    ];
  }

  raycastHit(origin, dir, maxDist) {
    if (!this.isAlive()) return null;
    const boxes = this.getHitboxes();
    let best = null;
    // Check head -> torso -> limb so precision shots cleanly register head/torso first at same t
    for (let i = 0; i < boxes.length; i += 1) {
      const box = boxes[i];
      const hit = rayIntersectAABB(origin.x, origin.y, origin.z, dir.x, dir.y, dir.z, box, maxDist);
      if (!hit) continue;
      if (!best || hit.distance < best.distance - 0.02) {
        best = {
          enemy: this,
          part: box.part,
          distance: hit.distance,
          point: {
            x: origin.x + dir.x * hit.distance,
            y: origin.y + dir.y * hit.distance,
            z: origin.z + dir.z * hit.distance,
          },
          normal: hit.normal,
        };
      }
    }
    return best;
  }

  applyHit(amount, attackerPos = null, hitDir = null, part = 'torso') {
    return this.takeDamage(amount, attackerPos, hitDir, part);
  }

  takeDamage(amount, attackerPos = null, hitDir = null, part = 'torso') {
    if (!this.isAlive() || amount <= 0) {
      return { killed: false, damaged: false };
    }
    const prevHp = this.hp;
    this.hp = Math.max(0, this.hp - amount);
    this.hitCount += 1;
    this.hitFlashTimer = 0.14;

    if (this.hp <= 0) {
      this.state = ENEMY_STATE.DEAD;
      this.burstShotsRemaining = 0;
      this.hitFlinchTimer = 0;
      this.lowHpStaggerTimer = 0;
      this.alertTransitionTimer = 0;
      this.needsCover = false;
      this.coverTarget = null;
      this.claimedCoverId = null;
      let impulseDir = hitDir;
      if (!impulseDir && attackerPos) {
        impulseDir = {
          x: this.position.x - attackerPos.x,
          y: 0,
          z: this.position.z - attackerPos.z,
        };
      }
      this.deathFall = computeDeathFallImpulse(impulseDir, this.yaw, part);
      return { killed: true, damaged: true };
    }

    // R06 Pillar 4: Living enemy taking torso/limb hit triggers deterministic 0.22s physical ballistic hit-flinch!
    this.hitFlinchTimer = HIT_FLINCH_DURATION;
    // R17 Pillar 4: Crossing below 50% HP triggers brief 0.18s heavy combat torso stagger without breaking aim!
    if (prevHp > this.config.maxHp * 0.5 && this.hp <= this.config.maxHp * 0.5 && !this.lowHpStaggerTriggered) {
      this.lowHpStaggerTriggered = true;
      this.lowHpStaggerTimer = LOW_HP_STAGGER_DURATION;
    }
    if (hitDir && Number.isFinite(hitDir.x) && Number.isFinite(hitDir.z)) {
      this.hitFlinchDir = { x: hitDir.x, y: hitDir.y || 0, z: hitDir.z };
    } else if (attackerPos) {
      this.hitFlinchDir = {
        x: this.position.x - attackerPos.x,
        y: 0,
        z: this.position.z - attackerPos.z,
      };
    } else {
      this.hitFlinchDir = { x: -Math.sin(this.yaw), y: 0, z: -Math.cos(this.yaw) };
    }

    // M2 Tactical AI: taking fire triggers repositioning toward nearest free cover spot (gun.md §5)
    if (this.coverRetargetCooldown <= 0) {
      this.needsCover = true;
      this.coverRetargetCooldown = 3.2;
    }

    // Alert enemy toward the source of fire when shot (without granting wallhack if out of sight)
    if (attackerPos && this.state === ENEMY_STATE.PATROL) {
      this.investigateTarget = { ...attackerPos };
      this.state = ENEMY_STATE.INVESTIGATE;
      this.alertTransitionTimer = ALERT_TRANSITION_DURATION;
    }
    return { killed: false, damaged: true };
  }

  notifyGunshot(soundPos) {
    if (!this.isAlive()) return;
    if (this.state === ENEMY_STATE.COMBAT) return;
    const dist = Math.hypot(
      soundPos.x - this.position.x,
      soundPos.y - this.position.y,
      soundPos.z - this.position.z
    );
    if (dist <= this.config.hearingRange) {
      if (this.state === ENEMY_STATE.PATROL) {
        this.alertTransitionTimer = ALERT_TRANSITION_DURATION;
      }
      this.investigateTarget = { ...soundPos };
      this.state = ENEMY_STATE.INVESTIGATE;
    }
  }

  notifyAlarm() {
    if (!this.isAlive() || this.alarmActive) return;
    this.alarmActive = true;
    // Redirect patrol toward extraction route WITHOUT revealing player's real position through walls!
    if (this.def.alarmWaypoints && this.def.alarmWaypoints.length > 0) {
      this.patrolWaypoints = this.def.alarmWaypoints.map((p) => ({ ...p }));
      this.waypointIndex = 0;
    }
  }

  canSeePlayer(playerEyePos, collisionWorld) {
    if (!this.isAlive()) return false;
    const eye = this.getEyePosition();
    const dx = playerEyePos.x - eye.x;
    const dy = playerEyePos.y - eye.y;
    const dz = playerEyePos.z - eye.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist > this.config.sightRange || dist < 0.01) return false;

    // Horizontal FOV check (100 deg total => +/-50 deg)
    // Enemy facing vector for yaw (yaw=0 looks along +Z so facing south matches our convention)
    const fwdX = Math.sin(this.yaw);
    const fwdZ = Math.cos(this.yaw);
    const horizDist = Math.hypot(dx, dz);
    if (horizDist > 0.01) {
      const cosAngle = (dx * fwdX + dz * fwdZ) / horizDist;
      const minCos = Math.cos(((this.config.fovDegrees * 0.5) * Math.PI) / 180);
      if (cosAngle < minCos) return false;
    }

    return collisionWorld.hasLineOfSight(eye, playerEyePos, 'sight');
  }

  update(
    dt,
    {
      playerPos,
      playerEyePos,
      playerRadius,
      playerHeight,
      playerAlive,
      collisionWorld,
      playerFlashlightOn = false,
      playerLookDir = null,
      coverSpots = null,
      occupiedCoverIds = null,
    }
  ) {
    const events = {
      firedShots: [],
      spottedPlayer: false,
      bloodDrop: null,
    };

    if (this.active === false) {
      return events;
    }

    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    if (this.fireRecoilTimer > 0) this.fireRecoilTimer = Math.max(0, this.fireRecoilTimer - dt);
    if (this.hitFlashTimer > 0) this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
    if (this.hitFlinchTimer > 0) this.hitFlinchTimer = Math.max(0, this.hitFlinchTimer - dt);
    if (this.lowHpStaggerTimer > 0) this.lowHpStaggerTimer = Math.max(0, this.lowHpStaggerTimer - dt);
    if (this.alertTransitionTimer > 0) this.alertTransitionTimer = Math.max(0, this.alertTransitionTimer - dt);
    if (this.coverRetargetCooldown > 0) this.coverRetargetCooldown = Math.max(0, this.coverRetargetCooldown - dt);
    if (this._avoidTimer > 0) this._avoidTimer = Math.max(0, this._avoidTimer - dt);

    if (!this.isAlive()) {
      this.combatTargetDist = null;
      this.deathAnimProgress = Math.min(1, this.deathAnimProgress + dt * 3.5);
      return events;
    }

    const seesPlayer = playerAlive && this.canSeePlayer(playerEyePos, collisionWorld);

    if (seesPlayer) {
      if (this.state !== ENEMY_STATE.COMBAT) {
        if (this.state === ENEMY_STATE.PATROL || this.state === ENEMY_STATE.INVESTIGATE) {
          this.alertTransitionTimer = ALERT_TRANSITION_DURATION;
        }
        this.state = ENEMY_STATE.COMBAT;
        this.sightDelayTimer = this.hasSeenPlayerInEngagement ? 0.25 : this.config.firstSightDelay;
        this.hasSeenPlayerInEngagement = true;
        events.spottedPlayer = true;
      }
      this.lastKnownPlayerPos = { ...playerPos };
      this.searchTimer = this.config.searchDuration;
    } else if (this.state === ENEMY_STATE.COMBAT) {
      // Lost line of sight: immediately cease firing/aiming at player and search last known position!
      this.state = ENEMY_STATE.SEARCH;
      this.burstShotsRemaining = 0;
      this.searchTimer = this.config.searchDuration;
    }

    // Resolve tactical cover claim when damaged in COMBAT or INVESTIGATE
    if (this.needsCover && coverSpots && (this.state === ENEMY_STATE.COMBAT || this.state === ENEMY_STATE.INVESTIGATE)) {
      this.needsCover = false;
      if (occupiedCoverIds && this.claimedCoverId) {
        occupiedCoverIds.delete(this.claimedCoverId);
      }
      const spot = findNearestFreeCover(this.position, coverSpots, occupiedCoverIds, playerPos);
      if (spot) {
        this.coverTarget = { x: spot.x, y: spot.y, z: spot.z };
        this.claimedCoverId = spot.id;
        if (occupiedCoverIds) occupiedCoverIds.add(spot.id);
      }
    }

    if (this.state === ENEMY_STATE.COMBAT) {
      this.combatTargetDist = Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z);
      if (this.coverTarget) {
        const arrivedCover = this._moveToward(this.coverTarget, this.config.moveSpeedAlert, dt, collisionWorld, false);
        if (arrivedCover) {
          this.coverTarget = null;
        }
      } else {
        this.velocity.x = 0;
        this.velocity.z = 0;
      }
      this._facePoint(playerPos, dt, 10.5);

      if (this.sightDelayTimer > 0) {
        let flashBonus = 0;
        if (playerFlashlightOn && playerLookDir && playerEyePos) {
          const eye = this.getEyePosition();
          const tx = eye.x - playerEyePos.x;
          const ty = eye.y - playerEyePos.y;
          const tz = eye.z - playerEyePos.z;
          const distToEnemy = Math.hypot(tx, ty, tz);
          if (distToEnemy > 1e-4) {
            const aimDot = (tx * playerLookDir.x + ty * playerLookDir.y + tz * playerLookDir.z) / distToEnemy;
            flashBonus = computeFlashlightDetectionBonus(true, distToEnemy, aimDot);
          }
        }
        this.sightDelayTimer = Math.max(0, this.sightDelayTimer - dt * (1 + flashBonus));
      } else {
        // Orientation discipline: only release burst rounds once torso/weapon has rotated within ~45° of target
        const toPx = playerPos.x - this.position.x;
        const toPz = playerPos.z - this.position.z;
        const toPLen = Math.hypot(toPx, toPz);
        const facingDot = toPLen > 0.05 ? (toPx * Math.sin(this.yaw) + toPz * Math.cos(this.yaw)) / toPLen : 1;
        if (facingDot >= 0.70) {
          this._updateBurstFire(dt, {
            playerPos,
            playerEyePos,
            playerRadius,
            playerHeight,
            collisionWorld,
            events,
          });
        }
      }
    } else if (this.state === ENEMY_STATE.INVESTIGATE) {
      this.combatTargetDist = null;
      const moveTarget = this.coverTarget || this.investigateTarget;
      if (moveTarget) {
        const arrived = this._moveToward(moveTarget, this.config.moveSpeedAlert, dt, collisionWorld);
        if (arrived) {
          if (this.coverTarget) {
            this.coverTarget = null;
          } else {
            this.investigateTarget = null;
            this.searchTimer = 2.5;
            this.state = ENEMY_STATE.SEARCH;
          }
        }
      } else {
        this.state = ENEMY_STATE.PATROL;
      }
    } else if (this.state === ENEMY_STATE.SEARCH) {
      this.combatTargetDist = null;
      this.searchTimer -= dt;
      if (this.lastKnownPlayerPos) {
        const dist = Math.hypot(
          this.lastKnownPlayerPos.x - this.position.x,
          this.lastKnownPlayerPos.z - this.position.z
        );
        if (dist > 2.0) {
          this._moveToward(this.lastKnownPlayerPos, this.config.moveSpeedAlert * 0.85, dt, collisionWorld);
        } else {
          // Sweep gaze left and right while searching
          this.yaw += Math.sin(this.searchTimer * 2.2) * dt * 1.4;
        }
      } else {
        this.yaw += Math.sin(this.searchTimer * 2.2) * dt * 1.4;
      }
      if (this.searchTimer <= 0) {
        this.lastKnownPlayerPos = null;
        this.hasSeenPlayerInEngagement = false;
        this.coverTarget = null;
        this.claimedCoverId = null;
        this.state = ENEMY_STATE.PATROL;
      }
    } else {
      // PATROL
      this.combatTargetDist = null;
      const wp = this.patrolWaypoints[this.waypointIndex];
      if (wp) {
        const arrived = this._moveToward(wp, this.config.moveSpeedPatrol, dt, collisionWorld);
        if (arrived && this.patrolWaypoints.length > 1) {
          if (this.alarmActive && this.waypointIndex === this.patrolWaypoints.length - 1) {
            // Arrived at final extraction defense rally point: sweep and guard Dam Crest!
            this.yaw += Math.sin(this.walkPhase * 0.5) * dt * 0.8;
          } else {
            this.waypointIndex = (this.waypointIndex + 1) % this.patrolWaypoints.length;
          }
        }
      }
    }

    // R04: Wounded enemy (hp < 55%) periodically drops small dark glossy blood droplets while moving or staggering
    if (this.hp > 0 && this.hp < this.config.maxHp * 0.55) {
      const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      if (horizSpeed > 0.25 || this.hitFlashTimer > 0) {
        this.bloodDropTimer -= dt;
        if (this.bloodDropTimer <= 0) {
          this.bloodDropTimer = 0.55 + this.rng() * 0.35;
          events.bloodDrop = {
            x: this.position.x + (this.rng() - 0.5) * 0.22,
            y: this.position.y + 0.024,
            z: this.position.z + (this.rng() - 0.5) * 0.22,
          };
        }
      }
    }

    return events;
  }

  _updateBurstFire(dt, { playerPos, playerEyePos, playerRadius, playerHeight, collisionWorld, events }) {
    if (this.burstShotsRemaining === 0) {
      this.burstCooldownTimer = Math.max(0, this.burstCooldownTimer - dt);
      if (this.burstCooldownTimer <= 0) {
        const cadence = computeEnemyBurstCadence(
          this.burstIndex,
          this.config.burstCount,
          this.config.burstCooldown
        );
        this.burstIndex += 1;
        this.burstShotsRemaining = cadence.rounds;
        this._currentBurstPause = cadence.pauseSeconds;
        this.burstShotTimer = 0;
      }
    }

    if (this.burstShotsRemaining > 0) {
      this.burstShotTimer -= dt;
      if (this.burstShotTimer <= 1e-6) {
        this.burstShotsRemaining -= 1;
        this.burstShotTimer = this.config.burstShotInterval;
        this.muzzleFlashTimer = 0.06;
        this.fireRecoilTimer = 0.14;

        const shot = this._fireShotAtPlayer({
          playerPos,
          playerEyePos,
          playerRadius,
          playerHeight,
          collisionWorld,
        });
        events.firedShots.push(shot);

        if (this.burstShotsRemaining === 0) {
          this.burstCooldownTimer = this._currentBurstPause;
        }
      }
    }
  }

  _fireShotAtPlayer({ playerPos, playerEyePos, playerRadius, playerHeight, collisionWorld }) {
    const origin = {
      x: this.position.x + Math.sin(this.yaw) * 0.42,
      y: this.position.y + 1.38,
      z: this.position.z + Math.cos(this.yaw) * 0.42,
    };
    const target = {
      x: playerPos.x,
      y: playerPos.y + playerHeight * 0.62,
      z: playerPos.z,
    };
    const vx = target.x - origin.x;
    const vy = target.y - origin.y;
    const vz = target.z - origin.z;
    const dist = Math.max(0.1, Math.hypot(vx, vy, vz));

    // Distance-scaled spread
    const spread = Math.min(
      this.config.maxSpreadRad,
      this.config.baseSpreadRad + dist * this.config.spreadPerMeter
    );
    const sx = (this.rng() * 2 - 1) * spread;
    const sy = (this.rng() * 2 - 1) * spread;

    // Build basis around aim direction
    const fx = vx / dist;
    const fy = vy / dist;
    const fz = vz / dist;
    const rx = fz;
    const rz = -fx;
    const rLen = Math.max(1e-5, Math.hypot(rx, rz));
    const rightX = rx / rLen;
    const rightZ = rz / rLen;

    let dx = fx + rightX * sx;
    let dy = fy + sy;
    let dz = fz + rightZ * sx;
    const dLen = Math.hypot(dx, dy, dz);
    dx /= dLen;
    dy /= dLen;
    dz /= dLen;

    // Real raycast against static world first
    const wallHit = collisionWorld.raycast(origin, { x: dx, y: dy, z: dz }, this.config.sightRange + 10, 'bullets');
    const maxPlayerT = wallHit ? wallHit.distance : this.config.sightRange + 10;

    // Raycast against player bounding box
    const playerBox = {
      minX: playerPos.x - playerRadius,
      maxX: playerPos.x + playerRadius,
      minY: playerPos.y,
      maxY: playerPos.y + playerHeight,
      minZ: playerPos.z - playerRadius,
      maxZ: playerPos.z + playerRadius,
    };
    const playerHit = rayIntersectAABB(origin.x, origin.y, origin.z, dx, dy, dz, playerBox, maxPlayerT);

    if (playerHit) {
      return {
        origin,
        endPoint: {
          x: origin.x + dx * playerHit.distance,
          y: origin.y + dy * playerHit.distance,
          z: origin.z + dz * playerHit.distance,
        },
        hitPlayer: true,
        damage: this.config.burstDamage,
        attackerPos: { ...this.position },
      };
    }

    const endDist = wallHit ? wallHit.distance : 45;
    return {
      origin,
      endPoint: wallHit
        ? wallHit.point
        : { x: origin.x + dx * endDist, y: origin.y + dy * endDist, z: origin.z + dz * endDist },
      hitPlayer: false,
      damage: 0,
      attackerPos: { ...this.position },
    };
  }

  _facePoint(target, dt, turnSpeed = 6.0) {
    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    if (dx * dx + dz * dz < 1e-4) return;
    const desired = Math.atan2(dx, dz);
    let diff = desired - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.yaw += diff * Math.min(1, dt * turnSpeed);
  }

  _moveToward(target, speed, dt, collisionWorld, faceMovement = true) {
    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.65) {
      this.velocity.x = 0;
      this.velocity.z = 0;
      this._stuckTimer = 0;
      return true;
    }

    let dirX = dx / dist;
    let dirZ = dz / dist;
    if (this._avoidTimer > 0) {
      const angle = this._avoidSign * 1.12; // ~64 deg tangential obstacle steering
      const ca = Math.cos(angle);
      const sa = Math.sin(angle);
      const rx = dirX * ca - dirZ * sa;
      const rz = dirX * sa + dirZ * ca;
      dirX = rx;
      dirZ = rz;
    }

    if (faceMovement) {
      this._facePoint({ x: this.position.x + dirX, z: this.position.z + dirZ }, dt, 6.5);
    }

    const prevX = this.position.x;
    const prevZ = this.position.z;
    this.velocity.x = dirX * speed;
    this.velocity.z = dirZ * speed;
    this.velocity.y -= GAME_CONFIG.world.gravity * dt;

    const moveRes = collisionWorld.moveCapsule(
      this.position,
      this.velocity,
      this.config.radius,
      this.config.height,
      dt,
      0.35
    );
    if (moveRes.grounded) this.velocity.y = 0;

    const moved = Math.hypot(this.position.x - prevX, this.position.z - prevZ);
    if (moveRes.hitWall && moved < speed * dt * 0.30) {
      this._stuckTimer += dt;
      if (this._stuckTimer >= 0.20) {
        this._avoidTimer = 0.65;
        if (this._stuckTimer >= 0.95) {
          this._avoidSign = -this._avoidSign;
          this._stuckTimer = 0;
        }
      }
    } else if (moved >= speed * dt * 0.45) {
      this._stuckTimer = Math.max(0, this._stuckTimer - dt * 2.0);
    }

    this.walkPhase += dt * speed * 3.2;
    return false;
  }
}

// Pure deterministic R14 subtle living breathing & rifle micro-sway solver for living enemy guards!
// Strictly locked to phase 0 (zero displacement) when frozen === true (?freeze=1 deterministic captures) or DEAD.
export function computeEnemyBreathingPose(
  state,
  timeSeconds = 0,
  seedOffset = 0,
  frozen = false,
  recoveryFactor = 0
) {
  if (frozen || state === ENEMY_STATE.DEAD) {
    return {
      phase: 0,
      chestRiseY: 0,
      shoulderPitch: 0,
      rifleSwayX: 0,
      rifleSwayY: 0,
      rifleRollZ: 0,
    };
  }
  const t = Number.isFinite(Number(timeSeconds)) ? Number(timeSeconds) : 0;
  const seed = Number.isFinite(Number(seedOffset)) ? Number(seedOffset) : 0;
  const rec = Math.max(0, Math.min(1, Number(recoveryFactor) || 0));
  const freq = 1.95 + rec * 1.85;
  const phase = t * freq + seed;
  const wave = Math.sin(phase);
  const calmIdle = state === ENEMY_STATE.PATROL || state === 'IDLE';
  const idleScale = calmIdle ? 1.0 : 0.55;
  return {
    phase,
    chestRiseY: (0.5 + 0.5 * wave) * (0.0085 + rec * 0.0065) * idleScale,
    shoulderPitch: wave * (0.014 + rec * 0.010) * (calmIdle ? 1.0 : 0.72),
    rifleSwayX: Math.sin(t * 0.92 + seed * 1.3) * 0.0075 * (calmIdle ? 1.0 : 0.35),
    rifleSwayY: wave * (0.0065 + rec * 0.004) * (calmIdle ? 1.0 : 0.72),
    rifleRollZ: Math.cos(t * 1.05 + seed) * 0.012 * (calmIdle ? 1.0 : 0.35),
  };
}
