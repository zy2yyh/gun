// Pure headless Mission State Machine - completely decoupled from rendering and DOM.

import { GAME_CONFIG } from '../config/gameConfig.js';
import { t } from '../i18n/i18n.js';

export const MISSION_OUTCOME = {
  ONGOING: 'ongoing',
  VICTORY: 'victory',
  DEFEAT: 'defeat',
};

export class MissionSystem {
  constructor(config = GAME_CONFIG.mission) {
    this.config = config;
    this.reset();
  }

  reset() {
    this.breakers = { A: false, B: false };
    this.activeHoldTarget = null; // 'A' | 'B' | null
    this.holdProgress = 0;
    this.doorOpen = false;
    this.recorderTaken = false;
    this.alarmActive = false;
    this.winchStarted = false;
    this.extractionProgress = 0;
    this.inExtractionZone = false;
    this.damageImmune = false;
    this.outcome = MISSION_OUTCOME.ONGOING;
    this.elapsedTime = 0;
    this.events = [];
  }

  consumeEvents() {
    if (this.events.length === 0) return [];
    const out = this.events.slice();
    this.events.length = 0;
    return out;
  }

  getPowerCutCount() {
    return (this.breakers.A ? 1 : 0) + (this.breakers.B ? 1 : 0);
  }

  getMissingBreakers() {
    const missing = [];
    if (!this.breakers.A) missing.push('A');
    if (!this.breakers.B) missing.push('B');
    return missing;
  }

  getDoorStatusText() {
    if (this.doorOpen) return t('mission.doorOpen');
    const missing = this.getMissingBreakers();
    return t('mission.doorLocked', { missing: missing.join(t('mission.missingJoiner')) });
  }

  getObjectiveText() {
    if (this.outcome === MISSION_OUTCOME.VICTORY) {
      return t('mission.victory');
    }
    if (this.outcome === MISSION_OUTCOME.DEFEAT) {
      return t('mission.defeat');
    }
    const cut = this.getPowerCutCount();
    if (cut < 2) {
      return t('mission.cutPower', { cut });
    }
    if (!this.recorderTaken) {
      return t('mission.enterCtrl');
    }
    if (!this.winchStarted) {
      return t('mission.goDam');
    }
    const sec = Math.min(this.config.extractionDuration, this.extractionProgress).toFixed(1);
    const dur = this.config.extractionDuration.toFixed(1);
    return this.inExtractionZone
      ? t('mission.extractHold', { sec, dur })
      : t('mission.extractReturn', { sec, dur });
  }

  getActiveObjectiveIds() {
    if (this.outcome !== MISSION_OUTCOME.ONGOING) return [];
    if (this.getPowerCutCount() < 2) {
      const targets = [];
      if (!this.breakers.A) targets.push('breaker_A');
      if (!this.breakers.B) targets.push('breaker_B');
      return targets;
    }
    if (!this.recorderTaken) {
      return ['recorder'];
    }
    return ['winch'];
  }

  // Updates continuous breaker hold interaction (must hold E within 2m, aimed, unobstructed for 1.5s).
  updateBreakerHold(dt, { targetId, interactHeld, inRange, aimed, unobstructed }) {
    if (this.outcome !== MISSION_OUTCOME.ONGOING) {
      this._cancelHold();
      return { completed: null, progress: 0 };
    }

    const validKey = targetId === 'A' || targetId === 'B';
    const canHold =
      validKey &&
      !this.breakers[targetId] &&
      interactHeld &&
      inRange &&
      aimed &&
      unobstructed;

    if (!canHold) {
      this._cancelHold();
      return { completed: null, progress: 0 };
    }

    if (this.activeHoldTarget !== targetId) {
      this.activeHoldTarget = targetId;
      this.holdProgress = 0;
    }

    this.holdProgress += dt;
    if (this.holdProgress + 1e-6 >= this.config.breakerHoldDuration) {
      this.breakers[targetId] = true;
      this._cancelHold();
      this.events.push({ type: 'breaker_cut', breaker: targetId, count: this.getPowerCutCount() });

      if (this.breakers.A && this.breakers.B && !this.doorOpen) {
        this.doorOpen = true;
        this.events.push({ type: 'door_opened' });
      }
      return { completed: targetId, progress: 1 };
    }

    return {
      completed: null,
      progress: Math.min(1, this.holdProgress / this.config.breakerHoldDuration),
    };
  }

  // Attempt taking the orange recorder in the Central Control Room.
  tryTakeRecorder({ inRange, aimed, unobstructed }) {
    if (this.outcome !== MISSION_OUTCOME.ONGOING) {
      return { ok: false, reason: 'mission_ended' };
    }
    if (this.recorderTaken) {
      return { ok: false, reason: 'already_taken' };
    }
    if (!this.doorOpen) {
      return { ok: false, reason: 'power_not_cut', missing: this.getMissingBreakers() };
    }
    if (!inRange || !aimed || !unobstructed) {
      return { ok: false, reason: 'not_reachable' };
    }

    this.recorderTaken = true;
    this.alarmActive = true;
    this.events.push({ type: 'recorder_taken' });
    this.events.push({ type: 'alarm_triggered' });
    return { ok: true };
  }

  // Attempt starting the cable car winch at the dam crest.
  tryStartWinch({ inRange, aimed, unobstructed }) {
    if (this.outcome !== MISSION_OUTCOME.ONGOING) {
      return { ok: false, reason: 'mission_ended' };
    }
    if (this.winchStarted) {
      return { ok: false, reason: 'already_started' };
    }
    if (!this.recorderTaken) {
      return { ok: false, reason: 'recorder_required' };
    }
    if (!inRange || !aimed || !unobstructed) {
      return { ok: false, reason: 'not_reachable' };
    }

    this.winchStarted = true;
    this.events.push({ type: 'winch_started' });
    return { ok: true };
  }

  // Main per-fixed-tick mission update: advances timer, extraction countdown, and resolves death-before-extraction priority.
  step(dt, { playerHp, inExtractionZone, paused = false }) {
    if (paused || this.outcome !== MISSION_OUTCOME.ONGOING) {
      return this.outcome;
    }

    this.elapsedTime += dt;
    this.inExtractionZone = Boolean(inExtractionZone);

    let extractionCompletedThisFrame = false;
    if (this.winchStarted && this.inExtractionZone) {
      this.extractionProgress = Math.min(
        this.config.extractionDuration,
        this.extractionProgress + dt
      );
      if (this.extractionProgress + 1e-6 >= this.config.extractionDuration) {
        this.extractionProgress = this.config.extractionDuration;
        extractionCompletedThisFrame = true;
      }
    }

    // Rule from gun.md §2.5: "生命归零立即失败，同一帧内先判死亡再判撤离。"
    if (playerHp <= 0) {
      this._cancelHold();
      this.outcome = MISSION_OUTCOME.DEFEAT;
      this.events.push({ type: 'mission_defeat' });
      return this.outcome;
    }

    if (extractionCompletedThisFrame) {
      this._cancelHold();
      this.damageImmune = true;
      this.outcome = MISSION_OUTCOME.VICTORY;
      this.events.push({ type: 'mission_victory' });
      return this.outcome;
    }

    return this.outcome;
  }

  _cancelHold() {
    this.activeHoldTarget = null;
    this.holdProgress = 0;
  }
}
