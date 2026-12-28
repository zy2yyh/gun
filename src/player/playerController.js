// First-person player controller with capsule collision, sprint/crouch/jump, low-ceiling guard, and damage feedback.

import { GAME_CONFIG } from '../config/gameConfig.js';

// Pure headless surface-material detector for surface-aware footstep acoustics:
// - 'water': East sunken drainage channel standing water
// - 'metal': West steel trestle walkway, West steel-nosed stairs, Cable Car steel deck
// - 'concrete': Dry indoor concrete (Spawn Maintenance Tunnel, Central Control Room, Covered Zone B Pump Bay)
// - 'wet': Rain-soaked outdoor concrete (South Plaza, Zone A, Courtyard, Dam Crest, outdoor ramps)
export function detectFootstepSurface(pos) {
  if (!pos) return 'wet';
  const { x, y, z } = pos;

  // East sunken drainage channel standing water
  if (x > 38.0 && x < 50.5 && z > 18.0 && z < 28.5 && y <= -1.4) {
    return 'water';
  }

  // Steel walkways, metal stairs & cable car steel cabin deck
  const onWestTrestle = x < -37.0 && z > 15.0 && z < 35.0;
  const onWestStairs = x >= -29.0 && x <= -20.2 && z >= -38.2 && z <= -22.0;
  const onCableCarDeck = x > -2.8 && x < 2.8 && z < -45.0 && y >= 9.6;
  if (onWestTrestle || onWestStairs || onCableCarDeck) {
    return 'metal';
  }

  // Sheltered dry indoor concrete floors (Tunnel, Control Room, Covered Pump Bay)
  const inTunnel = x > -7.2 && x < 7.2 && z > 45.2 && z < 54.0 && y < 4.5;
  const inControl = x > -10.2 && x < 10.2 && z > -22.2 && z < -9.8 && y >= 3.5 && y < 8.6;
  const inPumpRoof = x > 35.0 && x < 58.6 && z > -1.4 && z < 12.4 && y < 6.8;
  if (inTunnel || inControl || inPumpRoof) {
    return 'concrete';
  }

  return 'wet';
}

export const PHYSICS_FEEL = {
  coyoteTime: 0.11,
  jumpBufferTime: 0.12,
  slideDuration: 0.38,
  slideMinSpeed: 5.5,
  fallSafeSpeed: 11.2, // ~2.85m drop deals 0 dmg; normal 1.08m jump lands at ~6.9 m/s
  fallDamagePerMps: 5.2,
  waterSpeedScale: 0.92,
  waterFrictionScale: 0.88,
};

// Pure deterministic realistic fall-damage curve (0 for normal jumps & short ledges; scales sharply on high drops).
export function computeFallDamage(peakFallSpeed = 0) {
  const spd = Number(peakFallSpeed);
  if (!Number.isFinite(spd) || spd <= PHYSICS_FEEL.fallSafeSpeed) return 0;
  const excess = spd - PHYSICS_FEEL.fallSafeSpeed;
  return Math.min(85, Math.round(excess * PHYSICS_FEEL.fallDamagePerMps + excess * excess * 0.45));
}

export class PlayerController {
  constructor(spawn, config = GAME_CONFIG.player) {
    this.config = config;
    this.spawn = {
      position: { ...spawn.position },
      yaw: spawn.yaw ?? 0,
      pitch: spawn.pitch ?? 0,
    };
    this.reset();
  }

  reset() {
    this.position = { ...this.spawn.position };
    this.velocity = { x: 0, y: 0, z: 0 };
    this.yaw = this.spawn.yaw;
    this.pitch = this.spawn.pitch;
    this.hp = this.config.maxHp;
    this.grounded = true;
    this.crouched = false;
    this.sprinting = false;
    this.eyeHeight = this.config.standEyeHeight;
    this.bobPhase = 0;
    this.bobOffsetY = 0;
    this.bobOffsetX = 0;
    this.strafeRoll = 0;
    this.landingDip = 0;
    this._landingDipVel = 0;
    this._prevGrounded = true;
    this._airPeakFallSpeed = 0;
    this.standBlockedTimer = 0;
    this.coyoteTimer = PHYSICS_FEEL.coyoteTime;
    this.jumpBufferTimer = 0;
    this.slideTimer = 0;
    this.onRamp = false;
    this.groundNormal = { x: 0, y: 1, z: 0 };

    // Damage feedback state
    this.damageFlash = 0;
    this.damageIndicatorTimer = 0;
    this.lastAttackerPos = null;
  }

  getCapsuleHeight() {
    return this.crouched ? this.config.crouchHeight : this.config.standHeight;
  }

  getEyePosition() {
    return {
      x: this.position.x,
      y: this.position.y + this.eyeHeight,
      z: this.position.z,
    };
  }

  // Forward unit vector matching Three.js camera Euler('YXZ') where yaw=0 looks along -Z.
  getLookDirection(extraPitch = 0, extraYaw = 0) {
    const yaw = this.yaw + extraYaw;
    const pitch = Math.max(-this.config.maxPitch, Math.min(this.config.maxPitch, this.pitch + extraPitch));
    const cp = Math.cos(pitch);
    return {
      x: -Math.sin(yaw) * cp,
      y: Math.sin(pitch),
      z: -Math.cos(yaw) * cp,
    };
  }

  applyDamage(amount, attackerPos = null, immune = false) {
    if (immune || amount <= 0 || this.hp <= 0) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.damageFlash = 1.0;
    this.damageIndicatorTimer = 1.1;
    if (attackerPos) {
      this.lastAttackerPos = { ...attackerPos };
    }
    return true;
  }

  cancelSprint() {
    this.sprinting = false;
  }

  applyRecoilKick(kickPitch, kickYaw) {
    this.pitch = Math.max(-this.config.maxPitch, Math.min(this.config.maxPitch, this.pitch + kickPitch));
    this.yaw -= kickYaw;
  }

  // Computes attacker angle relative to player facing (0 rad = straight ahead, PI = behind).
  getDamageIndicatorAngleRad() {
    if (!this.lastAttackerPos) return 0;
    const dx = this.lastAttackerPos.x - this.position.x;
    const dz = this.lastAttackerPos.z - this.position.z;
    // Forward direction: (-sin(yaw), -cos(yaw)); Right direction: (cos(yaw), -sin(yaw))
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    const localForward = dx * fwdX + dz * fwdZ;
    const localRight = dx * rightX + dz * rightZ;
    return Math.atan2(localRight, localForward);
  }

  update(dt, input, collisionWorld, settings) {
    const events = {
      jumped: false,
      landedHard: false,
      fallDamage: 0,
      slideStarted: false,
      standBlocked: false,
      footstep: false,
    };

    if (this.standBlockedTimer > 0) this.standBlockedTimer = Math.max(0, this.standBlockedTimer - dt);
    if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.8);
    if (this.damageIndicatorTimer > 0) this.damageIndicatorTimer = Math.max(0, this.damageIndicatorTimer - dt);
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (this.grounded) {
      this.coyoteTimer = PHYSICS_FEEL.coyoteTime;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    // 1. Mouse look (scaled by sensitivity and slightly reduced while ADS)
    const sens = 0.0022 * (settings?.mouseSensitivity ?? 1.0) * (input.aimHeld ? 0.68 : 1.0);
    this.yaw -= (input.lookDeltaX || 0) * sens;
    this.pitch -= (input.lookDeltaY || 0) * sens;
    this.pitch = Math.max(-this.config.maxPitch, Math.min(this.config.maxPitch, this.pitch));

    // 2. Toggle crouch with low-ceiling prevention + sprint-to-crouch tactical momentum slide into cover!
    if (input.crouchToggled) {
      if (!this.crouched) {
        const horizSpd = Math.hypot(this.velocity.x, this.velocity.z);
        if (this.grounded && this.sprinting && horizSpd >= PHYSICS_FEEL.slideMinSpeed) {
          this.slideTimer = PHYSICS_FEEL.slideDuration;
          events.slideStarted = true;
        }
        this.crouched = true;
        this.sprinting = false;
      } else {
        if (collisionWorld.canStandUp(this.position, this.config.radius, this.config.standHeight)) {
          this.crouched = false;
          this.slideTimer = 0;
        } else {
          this.standBlockedTimer = 1.2;
          events.standBlocked = true;
        }
      }
    }

    // 3. Movement direction (diagonal normalized -> no diagonal speed boost!)
    let moveForward = input.forward || 0;
    let moveRight = input.right || 0;
    const inputLen = Math.hypot(moveForward, moveRight);
    if (inputLen > 1) {
      moveForward /= inputLen;
      moveRight /= inputLen;
    }

    // Sprint requires Shift, moving forward, not crouched, not aiming, not firing
    const wantsSprint =
      Boolean(input.sprint) &&
      moveForward > 0.25 &&
      !this.crouched &&
      !input.aimHeld &&
      !input.fireHeld;
    this.sprinting = wantsSprint;

    const surface = detectFootstepSurface(this.position);
    const inWater = this.grounded && surface === 'water';

    let targetSpeed = this.config.walkSpeed;
    if (this.crouched) {
      targetSpeed = this.config.crouchSpeed;
    } else if (this.sprinting) {
      targetSpeed = this.config.sprintSpeed;
    }
    if (inWater) {
      targetSpeed *= PHYSICS_FEEL.waterSpeedScale;
    }

    // World XZ movement vectors from yaw (yaw=0 -> forward = (0, -1), right = (1, 0))
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    const wishX = (fwdX * moveForward + rightX * moveRight) * targetSpeed;
    const wishZ = (fwdZ * moveForward + rightZ * moveRight) * targetSpeed;

    if (this.slideTimer > 0 && this.crouched && this.grounded) {
      // Tactical cover slide: smooth controlled exponential deceleration preserving initial entry momentum (<= sprintSpeed)
      const slideDrag = Math.max(0, 1 - dt * 3.4);
      this.velocity.x *= slideDrag;
      this.velocity.z *= slideDrag;
      const slideSpd = Math.hypot(this.velocity.x, this.velocity.z);
      if (slideSpd <= this.config.crouchSpeed * 1.05) {
        this.slideTimer = 0;
      }
    } else {
      const accel = this.grounded ? this.config.groundAccel : this.config.airAccel;
      const blend = Math.min(1, accel * dt);
      if (inputLen > 0.01) {
        this.velocity.x += (wishX - this.velocity.x) * blend;
        this.velocity.z += (wishZ - this.velocity.z) * blend;
      } else if (this.grounded) {
        const frictionScale = inWater ? PHYSICS_FEEL.waterFrictionScale : 1.0;
        const decel = Math.min(1, this.config.friction * frictionScale * dt);
        this.velocity.x *= 1 - decel;
        this.velocity.z *= 1 - decel;
        if (Math.abs(this.velocity.x) < 0.01) this.velocity.x = 0;
        if (Math.abs(this.velocity.z) < 0.01) this.velocity.z = 0;
      }
    }

    // 4. Coyote Time + Jump Input Buffering (responsive platforming without ever permitting double-jumps)
    if (input.jumpPressed) {
      this.jumpBufferTimer = PHYSICS_FEEL.jumpBufferTime;
    }
    if (this.jumpBufferTimer > 0 && (this.grounded || this.coyoteTimer > 0)) {
      this.velocity.y = this.config.jumpSpeed;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      this.slideTimer = 0;
      events.jumped = true;
    }

    // 5. Gravity & Capsule Physics (with downhill ramp adhesion & ceiling velocity clamp)
    if (!this.grounded && this.velocity.y < 0) {
      this._airPeakFallSpeed = Math.max(this._airPeakFallSpeed, -this.velocity.y);
    }
    const wasGrounded = this.grounded;
    this.velocity.y -= GAME_CONFIG.world.gravity * dt;
    const moveRes = collisionWorld.moveCapsule(
      this.position,
      this.velocity,
      this.config.radius,
      this.getCapsuleHeight(),
      dt,
      this.config.stepHeight,
      wasGrounded
    );
    this.grounded = moveRes.grounded;
    this.onRamp = Boolean(moveRes.onRamp);
    if (moveRes.groundNormal) this.groundNormal = moveRes.groundNormal;
    if (moveRes.hitCeiling && this.velocity.y > 0) {
      this.velocity.y = 0;
    }

    const bobScale = settings?.cameraBob ?? 1.0;
    if (!this._prevGrounded && this.grounded) {
      if (this._airPeakFallSpeed > 3.0) {
        const dropForce = Math.min(0.95, (this._airPeakFallSpeed - 2.4) * 0.16);
        this._landingDipVel = -dropForce * bobScale;
        if (this._airPeakFallSpeed > 4.2) {
          events.landedHard = true;
        }
        const fDmg = computeFallDamage(this._airPeakFallSpeed);
        if (fDmg > 0) {
          events.fallDamage = fDmg;
        }
      }
      this._airPeakFallSpeed = 0;
    } else if (this.grounded) {
      this._airPeakFallSpeed = 0;
    }
    this._prevGrounded = this.grounded;

    // Critically damped spring recovery for grounded landing dip
    this.landingDip += this._landingDipVel * dt;
    this._landingDipVel += (-this.landingDip * 145.0 - this._landingDipVel * 19.0) * dt;
    this.landingDip = Math.max(-0.085, Math.min(0.02, this.landingDip));
    if (Math.abs(this.landingDip) < 1e-4 && Math.abs(this._landingDipVel) < 1e-3) {
      this.landingDip = 0;
      this._landingDipVel = 0;
    }

    // Restrained grounded strafe micro-roll (±0.012 rad max, smoothly damped & attenuated while ADS!)
    const localRightVel = this.velocity.x * rightX + this.velocity.z * rightZ;
    const rollNorm = Math.max(-1, Math.min(1, localRightVel / Math.max(0.1, this.config.walkSpeed)));
    const targetRoll = -rollNorm * 0.012 * (input.aimHeld ? 0.35 : 1.0) * bobScale;
    this.strafeRoll += (targetRoll - this.strafeRoll) * Math.min(1, dt * 10.0);
    if (Math.abs(this.strafeRoll) < 1e-5) this.strafeRoll = 0;

    // 6. Smooth eye height transition
    const targetEye = this.crouched ? this.config.crouchEyeHeight : this.config.standEyeHeight;
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, this.config.eyeLerpSpeed * dt);

    // 7. Camera bob & footstep cadence
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (this.grounded && horizSpeed > 0.45) {
      const freq = this.sprinting
        ? this.config.bobFrequencySprint
        : this.crouched
          ? this.config.bobFrequencyCrouch
          : this.config.bobFrequencyWalk;
      const amp = this.sprinting
        ? this.config.bobAmplitudeSprint
        : this.crouched
          ? this.config.bobAmplitudeCrouch
          : this.config.bobAmplitudeWalk;
      const prevSin = Math.sin(this.bobPhase);
      this.bobPhase += dt * freq;
      const currSin = Math.sin(this.bobPhase);
      if (prevSin >= 0 && currSin < 0) {
        events.footstep = true;
      }
      const speedFactor = Math.min(1, horizSpeed / targetSpeed);
      this.bobOffsetY = currSin * amp * speedFactor * bobScale;
      this.bobOffsetX = Math.cos(this.bobPhase * 0.5) * amp * 0.6 * speedFactor * bobScale;
    } else {
      this.bobOffsetY *= Math.max(0, 1 - dt * 10);
      this.bobOffsetX *= Math.max(0, 1 - dt * 10);
    }

    return events;
  }
}
