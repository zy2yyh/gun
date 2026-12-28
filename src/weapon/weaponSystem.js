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

export const WEAPON_SLOT = {
  RIFLE: 'rifle',
  KNIFE: 'knife',
};

// Pure deterministic melee damage solver supporting light slash, heavy thrust & stealth backstab!
export function computeKnifeDamage(attackType = 'light', isBackstab = false, knifeConfig = GAME_CONFIG.knife) {
  const cfg = knifeConfig || GAME_CONFIG.knife;
  const base = attackType === 'heavy' ? cfg.heavyDamage : cfg.lightDamage;
  return isBackstab ? Math.round(base * (cfg.backstabMultiplier || 2.0)) : base;
}

export class WeaponSystem {
  constructor(config = GAME_CONFIG.weapon, rng = createSeededRng(GAME_CONFIG.seed + 7), knifeConfig = GAME_CONFIG.knife) {
    this.config = config;
    this.knifeConfig = knifeConfig || GAME_CONFIG.knife;
    this._rngFactory = () => createSeededRng(GAME_CONFIG.seed + 7);
    this.rng = rng;
    this.reset();
  }

  reset(seedOffset = 7) {
    this.rng = createSeededRng(GAME_CONFIG.seed + seedOffset);
    this.activeWeapon = WEAPON_SLOT.RIFLE;
    this.pendingWeapon = null;
    this.switchTimer = 0;
    this.switchDuration = this.knifeConfig.switchDuration || 0.28;
    this._switchSwapped = false;

    this.knifeCooldown = 0;
    this.knifeSwingTimer = 0;
    this.knifeSwingDuration = 0;
    this.knifeSwingType = 'light';
    this.knifeSwingIndex = 0;

    this.mag = this.config.magSize;
    this.reserve = this.config.initialReserve;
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
    this.meleeKills = 0;
  }

  isKnifeEquipped() {
    return this.activeWeapon === WEAPON_SLOT.KNIFE;
  }

  isSwitchingWeapon() {
    return this.switchTimer > 0 && this.pendingWeapon !== null;
  }

  // Smooth 0 -> 1 -> 0 holster/draw dip curve during Q weapon switch
  getSwitchOffset01() {
    if (!this.isSwitchingWeapon()) return 0;
    const p = 1 - this.switchTimer / Math.max(0.05, this.switchDuration);
    return Math.sin(Math.max(0, Math.min(1, p)) * Math.PI);
  }

  getKnifeSwingProgress() {
    if (this.knifeSwingTimer <= 0 || this.knifeSwingDuration <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - this.knifeSwingTimer / this.knifeSwingDuration));
  }

  requestWeaponSwitch(targetSlot) {
    const slot = targetSlot === WEAPON_SLOT.KNIFE ? WEAPON_SLOT.KNIFE : WEAPON_SLOT.RIFLE;
    const effectiveCurrent = this.pendingWeapon || this.activeWeapon;
    if (slot === effectiveCurrent) return false;
    // Cancel active reload / inspect immediately when switching weapons
    if (this.isReloading) {
      this.isReloading = false;
      this.reloadTimer = 0;
    }
    if (this.isInspecting) {
      this.cancelInspect();
    }
    this.pendingWeapon = slot;
    this.switchTimer = this.switchDuration;
    this._switchSwapped = false;
    this.knifeSwingTimer = 0;
    return true;
  }

  toggleWeapon() {
    const effectiveCurrent = this.pendingWeapon || this.activeWeapon;
    const next = effectiveCurrent === WEAPON_SLOT.RIFLE ? WEAPON_SLOT.KNIFE : WEAPON_SLOT.RIFLE;
    return this.requestWeaponSwitch(next);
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
    if (this.reserve >= this.config.maxReserve || amount <= 0) {
      return 0;
    }
    const before = this.reserve;
    this.reserve = Math.min(this.config.maxReserve, this.reserve + amount);
    return this.reserve - before;
  }

  startReload() {
    if (this.isKnifeEquipped() || this.isSwitchingWeapon()) return false;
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

  recordMeleeKill() {
    this.kills += 1;
    this.meleeKills += 1;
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

  // Advances weapon timers, weapon switch (Q/1/2), melee knife attacks, reload completion, ADS blend, recoil/spread recovery, and firing decision.
  update(dt, input) {
    const result = {
      fired: false,
      meleeAttack: null,
      weaponSwitchStarted: false,
      weaponSwappedTo: null,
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

    if (input?.selectWeapon) {
      if (this.requestWeaponSwitch(input.selectWeapon)) {
        result.weaponSwitchStarted = true;
        result.weaponSwappedTo = this.pendingWeapon;
      }
    } else if (input?.weaponSwitchPressed) {
      if (this.toggleWeapon()) {
        result.weaponSwitchStarted = true;
        result.weaponSwappedTo = this.pendingWeapon;
      }
    }

    // Advance weapon holster/draw swap timer
    if (this.switchTimer > 0) {
      this.switchTimer = Math.max(0, this.switchTimer - dt);
      if (!this._switchSwapped && this.switchTimer <= this.switchDuration * 0.5 && this.pendingWeapon) {
        this.activeWeapon = this.pendingWeapon;
        this._switchSwapped = true;
      }
      if (this.switchTimer <= 0) {
        if (this.pendingWeapon) this.activeWeapon = this.pendingWeapon;
        this.pendingWeapon = null;
        this._switchSwapped = false;
      }
    }
    result.activeWeapon = this.activeWeapon;

    if (this.knifeCooldown > 0) this.knifeCooldown = Math.max(0, this.knifeCooldown - dt);
    if (this.knifeSwingTimer > 0) this.knifeSwingTimer = Math.max(0, this.knifeSwingTimer - dt);

    if (input?.flashlightToggled) {
      this.toggleFlashlight();
      result.flashlightToggled = true;
      result.flashlightOn = this.flashlightOn;
    }

    // Any combat or movement-priority action interrupts weapon inspect immediately!
    const wantsToFire = Boolean(input.fireHeld || input.firePressed);
    const wantsHeavyMelee = this.isKnifeEquipped() && Boolean(input.secondaryPressed);
    const interruptInspect = Boolean(
      wantsToFire ||
      wantsHeavyMelee ||
      (!this.isKnifeEquipped() && input.aimHeld) ||
      input.reloadPressed ||
      this.isReloading ||
      this.isSwitchingWeapon() ||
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

    // Reload timer (only while rifle is active)
    if (this.isReloading && !this.isKnifeEquipped()) {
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

    // Manual reload trigger (rifle only)
    if (input.reloadPressed && this.startReload()) {
      result.reloadStarted = true;
      result.reloadWasEmpty = this.lastReloadWasEmpty;
    }

    // ADS transition (disabled while reloading, switching, or holding knife)
    const targetAds = !this.isKnifeEquipped() && !this.isSwitchingWeapon() && input.aimHeld && !this.isReloading ? 1 : 0;
    const adsStep = Math.min(1, dt * GAME_CONFIG.player.adsTransitionSpeed);
    this.adsBlend += (targetAds - this.adsBlend) * adsStep;
    if (Math.abs(this.adsBlend - targetAds) < 0.001) this.adsBlend = targetAds;

    // Attacking cancels sprint first
    if ((wantsToFire || wantsHeavyMelee) && input.isSprinting && !this.isSwitchingWeapon()) {
      result.cancelSprint = true;
    }

    if (this.isKnifeEquipped()) {
      // Tactical Knife melee attacks: LMB / F = fast slash (55), RMB = heavy lunge stab (100)
      if (!this.isSwitchingWeapon() && this.knifeCooldown <= 0) {
        if (wantsHeavyMelee) {
          this.knifeSwingType = 'heavy';
          this.knifeSwingDuration = this.knifeConfig.heavySwingDuration;
          this.knifeSwingTimer = this.knifeSwingDuration;
          this.knifeCooldown = this.knifeConfig.heavyCooldown;
          this.knifeSwingIndex += 1;
          result.meleeAttack = {
            type: 'heavy',
            damage: this.knifeConfig.heavyDamage,
            reach: this.knifeConfig.reach,
            swingIndex: this.knifeSwingIndex,
          };
        } else if (wantsToFire) {
          this.knifeSwingType = 'light';
          this.knifeSwingDuration = this.knifeConfig.lightSwingDuration;
          this.knifeSwingTimer = this.knifeSwingDuration;
          this.knifeCooldown = this.knifeConfig.lightCooldown;
          this.knifeSwingIndex += 1;
          result.meleeAttack = {
            type: 'light',
            damage: this.knifeConfig.lightDamage,
            reach: this.knifeConfig.reach,
            swingIndex: this.knifeSwingIndex,
          };
        }
      }
    } else if (wantsToFire && !this.isReloading && !this.isSwitchingWeapon() && this.fireCooldown <= 0) {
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
