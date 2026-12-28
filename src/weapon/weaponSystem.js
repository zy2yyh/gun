// Automatic rifle logic: fire rate, reload ammo conservation, recoil/spread, ADS, and accuracy tracking.

import { GAME_CONFIG, createSeededRng } from '../config/gameConfig.js';
import { WEAPON_LOADOUT, WEAPON_SLOT_IDS, getWeaponDef } from './arsenalConfig.js';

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
  constructor(config = GAME_CONFIG.weapon, rng = createSeededRng(GAME_CONFIG.seed + 7)) {
    this.baseRifleConfig = { ...WEAPON_LOADOUT.rifle, ...config };
    this.config = this.baseRifleConfig;
    this._rngFactory = () => createSeededRng(GAME_CONFIG.seed + 7);
    this.rng = rng;
    this.reset();
  }

  reset(seedOffset = 7) {
    this.rng = createSeededRng(GAME_CONFIG.seed + seedOffset);
    this.slots = {};
    for (const id of WEAPON_SLOT_IDS) {
      const def = id === 'rifle' ? this.baseRifleConfig : WEAPON_LOADOUT[id];
      this.slots[id] = {
        id,
        config: def,
        mag: def.magSize,
        reserve: def.initialReserve,
      };
    }
    this.activeWeaponId = 'rifle';
    this.previousWeaponId = 'smg';
    this.config = this.slots.rifle.config;
    this.fireMode = this.config.fireMode || 'auto';
    this.mag = this.slots.rifle.mag;
    this.reserve = this.slots.rifle.reserve;
    this.swapTimer = 0;
    this.swapDuration = 0.28;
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

  _syncSlotFromActive() {
    const slot = this.slots?.[this.activeWeaponId];
    if (slot) {
      slot.mag = this.mag;
      slot.reserve = this.reserve;
    }
  }

  selectWeapon(idOrSlot) {
    const def = getWeaponDef(idOrSlot);
    if (!def || def.id === this.activeWeaponId) return false;
    this._syncSlotFromActive();
    this.previousWeaponId = this.activeWeaponId;
    this.activeWeaponId = def.id;
    const nextSlot = this.slots[def.id];
    this.config = nextSlot.config;
    this.fireMode = this.config.fireMode || 'auto';
    this.mag = nextSlot.mag;
    this.reserve = nextSlot.reserve;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.isInspecting = false;
    this.inspectTimer = 0;
    this.adsBlend = 0;
    this.spreadBloom = 0;
    this.fireCooldown = 0;
    this.swapTimer = this.swapDuration;
    return true;
  }

  quickSwap() {
    return this.selectWeapon(this.previousWeaponId || 'smg');
  }

  cycleWeapon(delta = 1) {
    const curIdx = WEAPON_SLOT_IDS.indexOf(this.activeWeaponId);
    const len = WEAPON_SLOT_IDS.length;
    const nextIdx = (((curIdx + (delta >= 0 ? 1 : -1)) % len) + len) % len;
    return this.selectWeapon(WEAPON_SLOT_IDS[nextIdx]);
  }

  getAdsFov() {
    return this.config.adsFov ?? GAME_CONFIG.player.adsFov;
  }

  getMoveSpeedScale() {
    return this.config.moveSpeedScale ?? 1.0;
  }

  getSlotStates() {
    this._syncSlotFromActive();
    return WEAPON_SLOT_IDS.map((id) => {
      const s = this.slots[id];
      return {
        id,
        slot: s.config.slot,
        code: s.config.code,
        mag: s.mag,
        reserve: s.reserve,
        active: id === this.activeWeaponId,
      };
    });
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
      weaponId: this.activeWeaponId,
      weaponSwitched: false,
      pellets: [],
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

    if (this.swapTimer > 0) this.swapTimer = Math.max(0, this.swapTimer - dt);

    if (input?.weaponSlotPressed) {
      if (this.selectWeapon(input.weaponSlotPressed)) {
        result.weaponSwitched = true;
        result.weaponId = this.activeWeaponId;
      }
    } else if (input?.quickSwapPressed) {
      if (this.quickSwap()) {
        result.weaponSwitched = true;
        result.weaponId = this.activeWeaponId;
      }
    } else if (input?.weaponCycleDelta) {
      if (this.cycleWeapon(input.weaponCycleDelta)) {
        result.weaponSwitched = true;
        result.weaponId = this.activeWeaponId;
      }
    }

    if (input?.flashlightToggled) {
      this.toggleFlashlight();
      result.flashlightToggled = true;
      result.flashlightOn = this.flashlightOn;
    }

    // Any combat or movement-priority action (fire, ADS, reload, sprint) interrupts weapon inspect immediately!
    const isSemi = this.config.fireMode === 'semi';
    const wantsToFire = isSemi ? Boolean(input.firePressed) : Boolean(input.fireHeld || input.firePressed);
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

    // Cannot fire while reloading or mid-swap
    if (wantsToFire && !this.isReloading && this.swapTimer <= 0.04 && this.fireCooldown <= 0) {
      if (this.mag > 0) {
        this.mag -= 1;
        this._syncSlotFromActive();
        this.shotsFired += 1;
        this.fireCooldown = this.getFireInterval();
        this.muzzleFlashTimer = this.activeWeaponId === 'shotgun' ? 0.08 : 0.05;

        const spread = this.getCurrentSpread();
        const pelletCount = Math.max(1, this.config.pellets || 1);
        const pelletSpread = pelletCount > 1 ? Math.max(spread, this.config.pelletSpread || 0.046) : spread;
        const pellets = [];
        for (let p = 0; p < pelletCount; p += 1) {
          const angle = this.rng() * Math.PI * 2;
          const radius = Math.sqrt(this.rng()) * (p === 0 && pelletCount > 1 ? pelletSpread * 0.35 : pelletSpread);
          pellets.push({
            spreadX: Math.cos(angle) * radius,
            spreadY: Math.sin(angle) * radius,
          });
        }
        result.pellets = pellets;
        result.shotSpreadX = pellets[0].spreadX;
        result.shotSpreadY = pellets[0].spreadY;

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
        result.weaponId = this.activeWeaponId;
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
