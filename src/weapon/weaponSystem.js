// Automatic rifle logic: fire rate, reload ammo conservation, recoil/spread, ADS, and accuracy tracking.

import { GAME_CONFIG, createSeededRng } from '../config/gameConfig.js';

// Pure deterministic R06 barrel/suppressor thermal accumulation & cooling solver (0..1):
// - Rises per shot (+0.14 per round, exceeding 0.35 after a 3-round burst)
// - Decays smoothly back to 0.0 over ~4.0s of cooling!
export function updateBarrelHeat(current, firedShots = 0, dt = 0) {
  const cur = Math.max(0, Math.min(1, Number(current) || 0));
  const shots = Math.max(0, Number(firedShots) || 0);
  const stepDt = Math.max(0, Number(dt) || 0);
  const cooled = Math.max(0, cur - stepDt / 4.0);
  return Math.max(0, Math.min(1, cooled + shots * 0.14));
}

export class WeaponSystem {
  constructor(config = GAME_CONFIG.weapon, rng = createSeededRng(GAME_CONFIG.seed + 7), heavyConfig = GAME_CONFIG.heavyWeapon) {
    this.rifleConfig = config;
    this.heavyConfig = heavyConfig || GAME_CONFIG.heavyWeapon;
    this.config = this.rifleConfig;
    this._rngFactory = () => createSeededRng(GAME_CONFIG.seed + 7);
    this.rng = rng;
    this.reset();
  }

  reset(seedOffset = 7) {
    this.rng = createSeededRng(GAME_CONFIG.seed + seedOffset);
    this.activeWeapon = 'rifle';
    this.heavyUnlocked = false;
    this.config = this.rifleConfig;
    this._slotAmmo = {
      rifle: { mag: this.rifleConfig.magSize, reserve: this.rifleConfig.initialReserve },
      saw: { mag: this.heavyConfig.magSize, reserve: this.heavyConfig.initialReserve },
    };

    this.mag = this.rifleConfig.magSize;
    this.reserve = this.rifleConfig.initialReserve;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.currentReloadDuration = this.config.reloadDuration;
    this.lastReloadWasEmpty = false;
    this._boltSlapPlayed = false;
    this.fireCooldown = 0;
    this.spreadBloom = 0;
    this.recoilPitch = 0;
    this.recoilYaw = 0;
    this.adsBlend = 0;
    this.muzzleFlashTimer = 0;
    this.emptyClickCooldown = 0;
    this.flashlightOn = false;
    this.isInspecting = false;
    this.inspectTimer = 0;
    this.inspectDuration = 2.8;
    this.barrelHeat = 0;

    this.shotsFired = 0;
    this.shotsHit = 0;
    this.kills = 0;
  }

  isHeavyEquipped() {
    return this.activeWeapon === 'saw';
  }

  _saveActiveSlotAmmo() {
    this._slotAmmo[this.activeWeapon] = { mag: this.mag, reserve: this.reserve };
  }

  switchWeapon(slot) {
    const target = slot === 'saw' ? 'saw' : 'rifle';
    if (target === 'saw' && !this.heavyUnlocked) return false;
    if (target === this.activeWeapon) return false;
    this._saveActiveSlotAmmo();
    this.activeWeapon = target;
    this.config = target === 'saw' ? this.heavyConfig : this.rifleConfig;
    this.mag = this._slotAmmo[target].mag;
    this.reserve = this._slotAmmo[target].reserve;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.adsBlend = 0;
    this.spreadBloom = 0;
    this.cancelInspect();
    return true;
  }

  toggleWeapon() {
    if (!this.heavyUnlocked) return false;
    return this.switchWeapon(this.activeWeapon === 'rifle' ? 'saw' : 'rifle');
  }

  pickupHeavyWeapon(bonusReserve = 100) {
    if (!this.heavyUnlocked) {
      this.heavyUnlocked = true;
      this._slotAmmo.saw = {
        mag: this.heavyConfig.magSize,
        reserve: Math.min(this.heavyConfig.maxReserve, bonusReserve),
      };
      this.switchWeapon('saw');
      return { unlocked: true, ammoAdded: this.heavyConfig.magSize + this._slotAmmo.saw.reserve };
    }
    // Already unlocked: top up SAW reserve ammo (never waste if full!)
    this._saveActiveSlotAmmo();
    const sawSlot = this._slotAmmo.saw;
    if (sawSlot.reserve >= this.heavyConfig.maxReserve) {
      return { unlocked: false, ammoAdded: 0 };
    }
    const before = sawSlot.reserve;
    sawSlot.reserve = Math.min(this.heavyConfig.maxReserve, sawSlot.reserve + bonusReserve);
    if (this.activeWeapon === 'saw') {
      this.reserve = sawSlot.reserve;
    }
    return { unlocked: false, ammoAdded: sawSlot.reserve - before };
  }

  getFireInterval() {
    return 60 / this.config.rpm;
  }

  getTotalAmmo() {
    return this.mag + this.reserve;
  }

  getReloadProgress() {
    if (!this.isReloading) return 0;
    const dur = Math.max(0.1, this.currentReloadDuration || this.config.reloadDuration);
    return Math.min(1, 1 - this.reloadTimer / dur);
  }

  getCurrentSpread() {
    const raw = Math.min(this.config.hipSpreadMax, this.config.hipSpreadBase + this.spreadBloom);
    const adsFactor = 1 - this.adsBlend * (1 - this.config.adsSpreadMultiplier);
    return raw * adsFactor;
  }

  getAccuracyPercent() {
    if (this.shotsFired <= 0) return 0;
    return Math.round((this.shotsHit / this.shotsFired) * 100);
  }

  addReserveAmmo(amount) {
    if (amount <= 0) return 0;
    this._saveActiveSlotAmmo();
    const targetSlot = this._slotAmmo[this.activeWeapon];
    const maxRes = this.config.maxReserve;
    if (targetSlot.reserve >= maxRes) return 0;
    const before = targetSlot.reserve;
    targetSlot.reserve = Math.min(maxRes, targetSlot.reserve + amount);
    this.reserve = targetSlot.reserve;
    return targetSlot.reserve - before;
  }

  startReload() {
    if (this.isReloading) return false;
    if (this.mag >= this.config.magSize) return false;
    if (this.reserve <= 0) return false;
    this.isReloading = true;
    this.lastReloadWasEmpty = this.mag === 0;
    this._boltSlapPlayed = false;
    // Empty dry reload adds ~0.35s for visible palm bolt-release slap!
    this.currentReloadDuration = this.lastReloadWasEmpty
      ? this.config.reloadDuration + 0.35
      : this.config.reloadDuration;
    this.reloadTimer = this.currentReloadDuration;
    return true;
  }

  recordHit(isKill = false) {
    this.shotsHit += 1;
    if (isKill) this.kills += 1;
  }

  getDamageForPart(part) {
    if (part === 'head') return this.config.damage.head;
    if (part === 'torso') return this.config.damage.torso;
    return this.config.damage.limb;
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    return this.flashlightOn;
  }

  startInspect() {
    if (this.isReloading || this.isInspecting) return false;
    this.isInspecting = true;
    this.inspectTimer = this.inspectDuration;
    return true;
  }

  cancelInspect() {
    if (!this.isInspecting) return false;
    this.isInspecting = false;
    this.inspectTimer = 0;
    return true;
  }

  getInspectProgress() {
    if (!this.isInspecting) return 0;
    const dur = Math.max(0.1, this.inspectDuration || 2.8);
    return Math.max(0, Math.min(1, 1 - this.inspectTimer / dur));
  }

  // Advances weapon timers, reload completion, ADS blend, recoil/spread recovery, and firing decision.
  update(dt, input) {
    const result = {
      fired: false,
      weaponSwitched: false,
      activeWeapon: this.activeWeapon,
      reloadStarted: false,
      reloadWasEmpty: false,
      boltSlapTriggered: false,
      reloadCompleted: false,
      emptyClicked: false,
      cancelSprint: false,
      flashlightToggled: false,
      flashlightOn: this.flashlightOn,
      inspectStarted: false,
      inspectCancelled: false,
      spreadAngle: this.getCurrentSpread(),
      recoilKickPitch: 0,
      recoilKickYaw: 0,
      shotSpreadX: 0,
      shotSpreadY: 0,
    };

    if (input?.selectWeapon && this.switchWeapon(input.selectWeapon)) {
      result.weaponSwitched = true;
      result.activeWeapon = this.activeWeapon;
    } else if (input?.weaponTogglePressed && this.toggleWeapon()) {
      result.weaponSwitched = true;
      result.activeWeapon = this.activeWeapon;
    }

    if (input?.flashlightToggled) {
      this.toggleFlashlight();
      result.flashlightToggled = true;
      result.flashlightOn = this.flashlightOn;
    }

    // Any combat or movement-priority action (fire, ADS, reload, sprint) interrupts weapon inspect immediately!
    const wantsToFire = Boolean(input.fireHeld || input.firePressed);
    const interruptInspect = Boolean(
      wantsToFire ||
      input.aimHeld ||
      input.reloadPressed ||
      this.isReloading ||
      input.isSprinting
    );
    if (this.isInspecting && interruptInspect) {
      this.cancelInspect();
      result.inspectCancelled = true;
    }
    if (input?.inspectPressed && !interruptInspect && this.startInspect()) {
      result.inspectStarted = true;
    }
    if (this.isInspecting) {
      this.inspectTimer -= dt;
      if (this.inspectTimer <= 0) {
        this.isInspecting = false;
        this.inspectTimer = 0;
      }
    }

    if (this.fireCooldown > 0) this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.muzzleFlashTimer > 0) this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - dt);
    if (this.emptyClickCooldown > 0) this.emptyClickCooldown = Math.max(0, this.emptyClickCooldown - dt);

    // Reload timer
    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.lastReloadWasEmpty && !this._boltSlapPlayed && this.getReloadProgress() >= 0.79) {
        this._boltSlapPlayed = true;
        result.boltSlapTriggered = true;
      }
      if (this.reloadTimer <= 0) {
        const needed = this.config.magSize - this.mag;
        const transfer = Math.min(needed, this.reserve);
        this.mag += transfer;
        this.reserve -= transfer;
        this.isReloading = false;
        this.reloadTimer = 0;
        result.reloadCompleted = true;
      }
    }

    // Manual reload trigger
    if (input.reloadPressed && this.startReload()) {
      result.reloadStarted = true;
      result.reloadWasEmpty = this.lastReloadWasEmpty;
    }

    // ADS transition (disabled while reloading)
    const targetAds = input.aimHeld && !this.isReloading ? 1 : 0;
    const adsStep = Math.min(1, dt * GAME_CONFIG.player.adsTransitionSpeed);
    this.adsBlend += (targetAds - this.adsBlend) * adsStep;
    if (Math.abs(this.adsBlend - targetAds) < 0.001) this.adsBlend = targetAds;

    // Firing cancels sprint first
    if (wantsToFire && input.isSprinting) {
      result.cancelSprint = true;
    }

    // Cannot fire while reloading
    if (wantsToFire && !this.isReloading && this.fireCooldown <= 0) {
      if (this.mag > 0) {
        this.mag -= 1;
        this.shotsFired += 1;
        this.fireCooldown = this.getFireInterval();
        this.muzzleFlashTimer = 0.05;

        const spread = this.getCurrentSpread();
        const angle = this.rng() * Math.PI * 2;
        const radius = Math.sqrt(this.rng()) * spread;
        result.shotSpreadX = Math.cos(angle) * radius;
        result.shotSpreadY = Math.sin(angle) * radius;

        // Increase bloom & recoil
        this.spreadBloom = Math.min(
          this.config.hipSpreadMax - this.config.hipSpreadBase,
          this.spreadBloom + this.config.hipSpreadPerShot
        );
        const adsRecoilScale = 1 - this.adsBlend * 0.35;
        const kickPitch = this.config.recoilPitchPerShot * adsRecoilScale;
        const kickYaw = (this.rng() * 2 - 1) * this.config.recoilYawRange * adsRecoilScale;

        this.recoilPitch = Math.min(this.config.recoilPitchMax, this.recoilPitch + kickPitch);
        this.recoilYaw += kickYaw;

        result.fired = true;
        result.recoilKickPitch = kickPitch;
        result.recoilKickYaw = kickYaw;
      } else if (this.emptyClickCooldown <= 0) {
        result.emptyClicked = true;
        this.emptyClickCooldown = 0.32;
      }
    }

    // Smoothly recover spread and recoil when not firing a round this tick
    if (!result.fired) {
      this.spreadBloom = Math.max(0, this.spreadBloom - this.config.spreadRecoveryRate * dt);
      const decay = Math.min(1, this.config.recoilRecoveryRate * dt);
      this.recoilPitch += (0 - this.recoilPitch) * decay;
      this.recoilYaw += (0 - this.recoilYaw) * decay;
      if (Math.abs(this.recoilPitch) < 1e-4) this.recoilPitch = 0;
      if (Math.abs(this.recoilYaw) < 1e-4) this.recoilYaw = 0;
    }

    // Update normalized suppressor/barrel thermal heat (rises on fired rounds, cools over ~4.0s)
    this.barrelHeat = updateBarrelHeat(this.barrelHeat, result.fired ? 1 : 0, dt);

    result.spreadAngle = this.getCurrentSpread();
    return result;
  }
}
