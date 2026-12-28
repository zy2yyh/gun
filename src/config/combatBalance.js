// Tactical Combat Power-Balance & Difficulty Tuning Module.
// Default 'tactical' preset preserves exact 1.0x baseline values (100/34/25, 0.7s reaction, 8 burst dmg)
// while adding ballistic distance falloff, crouch/ADS stability synergy, enemy suppression & Recruit/Veteran tiers.

export const DIFFICULTY_PRESETS = {
  recruit: {
    id: 'recruit',
    enemyHpScale: 0.85,
    enemyDamageScale: 0.72,
    enemyReactionScale: 1.35,
    enemySpreadScale: 1.32,
    reserveAmmoScale: 1.25,
  },
  tactical: {
    id: 'tactical',
    enemyHpScale: 1.0,
    enemyDamageScale: 1.0,
    enemyReactionScale: 1.0,
    enemySpreadScale: 1.0,
    reserveAmmoScale: 1.0,
  },
  veteran: {
    id: 'veteran',
    enemyHpScale: 1.2,
    enemyDamageScale: 1.35,
    enemyReactionScale: 0.72,
    enemySpreadScale: 0.78,
    reserveAmmoScale: 0.85,
  },
};

export function getDifficultyPreset(id = 'tactical') {
  return DIFFICULTY_PRESETS[id] || DIFFICULTY_PRESETS.tactical;
}

// Distance-based ballistic damage falloff:
// - Torso/Limb: 100% within 38m, tapers linearly to 72% floor at >= 72m.
// - Headshot: lethal 100% up to 55m, tapers gently to 80% floor at >= 80m.
export function computeBallisticDamage(part = 'torso', distanceMeters = 0, damageTable = { head: 100, torso: 34, limb: 25 }) {
  const base =
    part === 'head'
      ? damageTable.head
      : part === 'torso'
        ? damageTable.torso
        : damageTable.limb;
  const d = Math.max(0, Number.isFinite(Number(distanceMeters)) ? Number(distanceMeters) : 0);

  if (part === 'head') {
    if (d <= 55) return base;
    const t = Math.min(1, (d - 55) / 25);
    return Math.round(base * (1 - t * 0.20));
  }

  if (d <= 38) return base;
  const t = Math.min(1, (d - 38) / 34);
  return Math.max(1, Math.round(base * (1 - t * 0.28)));
}

// Stance & movement recoil/spread synergy:
// Crouching grants -28% recoil & -25% spread; fast hipfire movement widens spread up to +22% (suppressed while ADS).
export function computeStanceBallistics(crouched = false, adsBlend = 0, moveSpeed = 0) {
  const isCrouch = Boolean(crouched);
  const ads = Math.max(0, Math.min(1, Number(adsBlend) || 0));
  const spd = Math.max(0, Number(moveSpeed) || 0);

  const crouchRecoilScale = isCrouch ? 0.72 : 1.0;
  const crouchSpreadScale = isCrouch ? 0.75 : 1.0;
  const moveRatio = Math.max(0, Math.min(1, (spd - 1.5) / 4.5));
  const moveSpreadPenalty = 1 + moveRatio * 0.22 * (1 - ads * 0.75);

  return {
    recoilScale: Number(crouchRecoilScale.toFixed(4)),
    spreadScale: Number((crouchSpreadScale * moveSpreadPenalty).toFixed(4)),
  };
}

// Enemy return-fire spread modifier combining suppression (0..1), target evasion (moving/crouched) & difficulty.
export function computeEnemyEffectiveSpread(
  baseSpread = 0.02,
  suppression = 0,
  { targetMoving = false, targetCrouched = false, difficultySpreadScale = 1.0 } = {}
) {
  const sup = Math.max(0, Math.min(1, Number(suppression) || 0));
  const supScale = 1 + sup * 0.65;
  const evadeScale = (targetMoving ? 1.18 : 1.0) * (targetCrouched ? 1.14 : 1.0);
  const diffScale = Math.max(0.5, Number(difficultySpreadScale) || 1.0);
  return Number((Math.max(0.001, Number(baseSpread) || 0.02) * supScale * evadeScale * diffScale).toFixed(5));
}
