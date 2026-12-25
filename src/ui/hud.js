// M1.5 Restrained Commercial Tactical UI & Diegetic HUD Manager
// Visual spec: Deep Graphite #10151B, Industrial Amber #EAB547, Cool White #E6E9EC,
// Blue-Grey #84919E, Danger #D94B45, Success #69B695, strict 4px grid, tabular digits, unified 1.5px SVG strokes.
// Subtraction-first discipline: FPS hidden by default, no 30-pip ammo clutter, no menu equalizer/topology clutter,
// calm non-combat auto-fade, full-HP de-emphasis, ADS focus mode, distance/occlusion-aware markers & H photo-mode toggle!

import { GAME_CONFIG } from '../config/gameConfig.js';

export function formatMissionClock(elapsedSeconds = 0) {
  const n = Number(elapsedSeconds);
  const s = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function computeObjectiveSummary(missionState = {}) {
  const m = missionState || {};
  const powerCount = (Boolean(m.breakers?.A ?? m.powerACut) ? 1 : 0) + (Boolean(m.breakers?.B ?? m.powerBCut) ? 1 : 0);
  const hasRecorder = Boolean(m.recorderTaken ?? m.hasRecorder);
  const done = Boolean(m.completed || m.complete || m.extracted || m.outcome === 'victory' || m.outcome === 'COMPLETE');
  const stageCode = done ? 'COMPLETE' : hasRecorder ? 'EXTRACT' : powerCount >= 2 ? 'ENTER_CTRL' : 'CUT_POWER';
  return { powerCount, powerTotal: 2, hasRecorder, stageCode, accentHex: stageCode === 'COMPLETE' ? '#69B695' : '#EAB547' };
}

export function computeHudVisibilityProfile({ isPaused = false, isAds = false, isCombat = false, inMenu = false, hideHud = false } = {}) {
  if (hideHud || inMenu || isPaused) return { missionOpacity: 0, compassOpacity: 0, vitalsOpacity: 0, ammoOpacity: 0, reticleOpacity: 0 };
  if (isAds) return { missionOpacity: 0.24, compassOpacity: 0.28, vitalsOpacity: 0.26, ammoOpacity: 0.32, reticleOpacity: 0 };
  if (isCombat) return { missionOpacity: 0.92, compassOpacity: 0.90, vitalsOpacity: 1, ammoOpacity: 1, reticleOpacity: 0.92 };
  return { missionOpacity: 0.56, compassOpacity: 0.58, vitalsOpacity: 0.54, ammoOpacity: 0.62, reticleOpacity: 0.72 };
}

export function formatKeybindLegend() {
  return [
    { key: 'WASD', action: '四向移动' },
    { key: 'SHIFT', action: '按住冲刺' },
    { key: 'C', action: '切换蹲姿（低顶防站起）' },
    { key: 'LMB', action: '连续射击（600 RPM）' },
    { key: 'RMB', action: '全息开镜（专注视野）' },
    { key: 'R', action: '换弹（战术 / 空仓拉栓）' },
    { key: 'T', action: '战术手电开关' },
    { key: 'V', action: '检视武器' },
    { key: 'E', action: '交互 / 长按切断供电' },
    { key: 'ESC', action: '暂停行动' },
  ];
}

function formatTime(seconds) {
  return formatMissionClock(seconds);
}

// R19 Pillar 6: Restrained tactical low-ammo alert level helper (ammo > 7 normal #E6E9EC, 1..7 low #EAB547, 0 empty #D94B45)
export function getAmmoAlertLevel(ammo, magSize = 30) {
  const cur = Math.max(0, Math.floor(Number(ammo) || 0));
  if (cur <= 0) return 'empty';
  const lowThresh = Number.isFinite(Number(magSize)) && Number(magSize) > 0
    ? Math.min(7, Math.max(1, Math.floor(Number(magSize) * 0.25)))
    : 7;
  return cur <= lowThresh ? 'low' : 'normal';
}

// R21 Pillar 6: Parse interactive prompt bracketed action tag (e.g. "[按住 E 1.5秒] 切断 A 区供电") for crisp 4px keycap unity
export function parseInteractPromptParts(text = '') {
  const raw = String(text || '').trim();
  const m = raw.match(/^\[([^\]]+)\]\s*(.*)$/);
  return m ? { tag: m[1].trim(), label: m[2].trim() } : { tag: '', label: raw };
}

// R24 Pillar 6: Bottom-left Health & Stance HUD restraint hierarchy (calm is-full at 100 HP, sharp contrast < 100 HP!)
export function getHealthHudState(hp) {
  const val = Math.max(0, Math.ceil(Number.isFinite(Number(hp)) ? Number(hp) : 0));
  const isFull = val >= 100;
  const isLow = val <= 30 && val > 0;
  const isWarn = !isLow && val <= 60;
  return { hpVal: val, isFull, isDamaged: !isFull, isWarn, isLow };
}

// R26 Pillar 6: Tabular-nums zero-padded tactical compass heading formatter (000° N .. 359° N)
export function formatCompassHeading(yawRad = 0) {
  const y = Number.isFinite(Number(yawRad)) ? Number(yawRad) : 0;
  const rawDeg = ((-y * 180) / Math.PI);
  const headingDeg = ((rawDeg % 360) + 360) % 360;
  const rounded = Math.round(headingDeg) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const dirTag = dirs[Math.round(rounded / 45) % 8];
  return { headingDeg, rounded, dirTag, text: `${String(rounded).padStart(3, '0')}° ${dirTag}` };
}

export function formatCompassBearing(yawRad = 0) {
  const { rounded, dirTag, text } = formatCompassHeading(yawRad);
  return { degrees: rounded, padded: String(rounded).padStart(3, '0'), cardinal: dirTag, text };
}

// R27 Pillar 6: Crisp tabular-nums world-space objective waypoint distance readout
export function formatWaypointDistance(meters = 0) {
  const d = Math.max(0, Math.round(Number.isFinite(Number(meters)) ? Number(meters) : 0));
  return `${d}m`;
}

// R45 Pillar 6: Restrained distance-adaptive & occlusion-aware 3D objective marker styling
export function computeObjectiveMarkerStyle(distanceMeters, isOccluded = false) {
  const d = Math.max(0, Number(distanceMeters) || 0), occ = Boolean(isOccluded);
  return {
    scale: +Math.max(0.82, Math.min(1.06, 1.06 - d * 0.004)).toFixed(4),
    opacity: +(occ ? Math.max(0.46, Math.min(0.62, 0.6 - d * 0.0012)) : Math.max(0.88, Math.min(0.96, 0.96 - d * 0.0008))).toFixed(3),
    label: d < 5 ? '<5m' : formatWaypointDistance(d),
    stateClass: occ ? 'occluded' : 'clear',
  };
}

// R28 Pillar 6: Mission Objective Panel (#mission-panel) active/completed status contrast helper
export function getMissionPanelStatus(mission) {
  const doneA = Boolean(mission?.breakers?.A);
  const doneB = Boolean(mission?.breakers?.B);
  const completedCount = (doneA ? 1 : 0) + (doneB ? 1 : 0);
  return { doneA, doneB, completedCount, totalCount: 2, allBreakersCut: completedCount === 2 };
}

// R29 Pillar 6: Tabular-nums zero-padded Extraction Countdown Banner (#extract-banner) formatter
export function formatExtractionCountdown(elapsedSec = 0, durationSec = 8) {
  const dur = Math.max(0.1, Number(durationSec) || 8);
  const sec = Math.max(0, Math.min(dur, Number(elapsedSec) || 0));
  const rem = Math.max(0, dur - sec);
  return {
    remaining: rem,
    progressPct: Number(((sec / dur) * 100).toFixed(1)),
    text: `T-${rem.toFixed(1).padStart(4, '0')}s · ${sec.toFixed(1)}/${dur.toFixed(1)}s`,
  };
}

// R30 Pillar 6: Deterministic Low-Reserve / Reload Tactical Ammo Status Tier (4px grid, #10151B / #EAB547 / #D94B45)
export function computeAmmoStatusTier(mag = 30, reserve = 120, reloading = false) {
  if (reloading) return { tier: 'reloading', accentHex: '#E6E9EC', pulse: false };
  const m = Math.max(0, Math.floor(Number(mag) || 0));
  const r = Math.max(0, Math.floor(Number(reserve) || 0));
  if (m === 0 || (m <= 7 && r === 0)) return { tier: 'critical', accentHex: '#D94B45', pulse: true };
  if (m <= 7 || r <= 30) return { tier: 'low', accentHex: '#EAB547', pulse: false };
  return { tier: 'nominal', accentHex: '#E6E9EC', pulse: false };
}

export function computeAmmoWarningState(ammo = 30, magSize = 30, reserve = 120) {
  const max = Math.max(1, Math.floor(Number(magSize) || 30));
  const cur = Math.max(0, Math.min(max, Math.floor(Number.isFinite(Number(ammo)) ? Number(ammo) : 0)));
  const res = Math.max(0, Math.floor(Number.isFinite(Number(reserve)) ? Number(reserve) : 0));
  const ratio = Number((cur / max).toFixed(4));
  if (cur === 0 && res === 0) return { ratio: 0, tier: 'depleted', accentHex: '#D94B45', pulse: true };
  if (cur === 0) return { ratio: 0, tier: 'empty', accentHex: '#D94B45', pulse: false };
  if (cur <= Math.ceil(max * 0.25)) return { ratio, tier: 'low', accentHex: '#EAB547', pulse: false };
  return { ratio, tier: 'nominal', accentHex: '#E6E9EC', pulse: false };
}

// R46 Pillar 6: Restrained tactical reload / empty-mag prompt (0 clutter when reloading or mag > 25%)
export function computeReloadPromptState(ammoInMag, magCapacity, reserveAmmo, isReloading = false) {
  const none = { visible: false, severity: 'none', text: '' };
  if (isReloading) return none;
  const cap = Math.max(1, Math.floor(Number(magCapacity) || 30));
  const mag = Math.max(0, Math.floor(Number(ammoInMag) || 0)), res = Math.max(0, Math.floor(Number(reserveAmmo) || 0));
  if (mag / cap > 0.25) return none;
  if (mag === 0) return res > 0 ? { visible: true, severity: 'empty', text: '弹匣已空 · 按 [R]' } : { visible: true, severity: 'depleted', text: '弹药耗尽' };
  return res > 0 ? { visible: true, severity: 'low', text: '按 [R] 换弹' } : none;
}

// R44 Pillar 6: Restrained interaction hold-progress state (zero clutter when idle, #EAB547 holding, #69B695 complete)
export function computeHoldProgressState(progress01 = 0, active = false, label = '') {
  const isActive = Boolean(active);
  const clamped = Math.max(0, Math.min(1, Number.isFinite(Number(progress01)) ? Number(progress01) : 0));
  const pct = isActive ? Math.round(clamped * 100) : 0;
  const phase = !isActive || pct <= 0 ? 'idle' : pct >= 100 ? 'complete' : 'holding';
  const accentHex = phase === 'complete' ? '#69B695' : phase === 'holding' ? '#EAB547' : '#84919E';
  return { active: phase !== 'idle', pct, phase, accentHex, label: String(label || '').trim() };
}

// R31 Pillar 6: Deterministic Tactical Stance Indicator (#hud-stance, 4px grid, #10151B / #EAB547 / #84919E)
export function formatStanceReadout(crouched = false, sprinting = false) {
  if (crouched) return { code: 'CROUCH', label: '蹲伏', accentHex: '#EAB547' };
  if (sprinting) return { code: 'SPRINT', label: '冲刺', accentHex: '#EAB547' };
  return { code: 'STAND', label: '站立', accentHex: '#84919E' };
}

// R32 Pillar 6: Deterministic Bottom-Center Pointer-Lock / Keybind Hint Badge (#hud-hint / #pointer-hint, 0 clutter when locked/paused!)
export function formatPointerHintState(locked = false, paused = false) {
  if (locked || paused) return { visible: false, text: '', muted: true };
  return { visible: true, text: '点击画面锁定鼠标视角 · ESC 暂停', muted: false };
}

export function formatSettingsSummary(quality = 'medium', muted = false, showFps = false) {
  const qualityLabel = quality === 'low' ? '低画质' : '中画质';
  const audioLabel = muted ? '静音' : '音频开启';
  const fpsLabel = showFps ? 'FPS 显示' : 'FPS 隐藏';
  return { text: `${qualityLabel} · ${audioLabel} · ${fpsLabel}`, qualityLabel, audioLabel, fpsLabel };
}

// R47 Pillar 6: Crisp fixed-width tabular-num settings slider readout formatter
export function formatSettingsSliderReadout(kind, value) {
  if (kind === 'quality') {
    const q = typeof value === 'string' ? value.toLowerCase() : value;
    return q === 'low' || q === 0 ? '低' : q === 'high' || q === 2 ? '高' : '中';
  }
  const n = Number.isFinite(Number(value)) ? Number(value) : 0;
  if (kind === 'sensitivity') return `${Math.max(0, n).toFixed(2)}×`;
  if (kind === 'fov') return `${Math.round(Math.max(30, Math.min(130, n || 70)))}°`;
  const pct = n <= 1.0001 && n >= 0 ? Math.round(n * 100) : Math.round(Math.max(0, Math.min(100, n)));
  return `${pct}%`;
}

export function formatPauseStatusSummary(powerCutA = false, powerCutB = false, hasRecorder = false) {
  const a = Boolean(powerCutA), b = Boolean(powerCutB), r = Boolean(hasRecorder);
  const completedCount = (a ? 1 : 0) + (b ? 1 : 0) + (r ? 1 : 0);
  const nextObjective = !a && !b ? '切断 A、B 两路供电' : !a ? '切断 A 区供电' : !b ? '切断 B 区供电' : !r ? '进入控制室取得记录器' : '前往大坝顶缆车撤离';
  return { completedCount, totalCount: 3, statusText: `进度 ${completedCount}/3 · A${a ? '✓' : '○'} B${b ? '✓' : '○'} REC${r ? '✓' : '○'}`, nextObjective };
}

export function formatDebriefSummary(elapsedSeconds = 0, shotsFired = 0, shotsHit = 0, enemiesEliminated = 0) {
  const fired = Math.max(0, Math.floor(Number(shotsFired) || 0));
  const hit = Math.max(0, Math.min(fired, Math.floor(Number(shotsHit) || 0)));
  const accuracyPct = fired > 0 ? Math.round((hit / fired) * 100) : 0;
  const kills = Math.max(0, Math.floor(Number(enemiesEliminated) || 0));
  return {
    timeText: formatTime(Math.max(0, Number(elapsedSeconds) || 0)),
    accuracyPct,
    accuracyText: `${accuracyPct}%`,
    eliminationsText: String(kills),
  };
}

// R48 Pillar 6: Commercial Mission Debrief Stats Formatter with tabular-num strings & tactical grade
export function formatMissionDebriefStats(elapsedSeconds = 0, shotsFired = 0, shotsHit = 0, enemiesEliminated = 0) {
  const sec = Math.max(0, Number.isFinite(Number(elapsedSeconds)) ? Number(elapsedSeconds) : 0);
  const d = formatDebriefSummary(sec, shotsFired, shotsHit, enemiesEliminated);
  const grade = sec <= 210 && d.accuracyPct >= 55 ? 'S' : sec <= 360 || d.accuracyPct >= 35 ? 'A' : 'B';
  return { timeStr: d.timeText, accuracyPct: d.accuracyText, eliminationsLabel: `${d.eliminationsText} 名守卫`, grade };
}

// R49 Pillar 6: Zero-UI beauty-screenshot (?clean=1) & tactical HUD contrast visibility helper
export function computeCleanScreenshotHudState(cleanMode = false, isPaused = false, isAds = false) {
  if (cleanMode || isPaused) return { hudHidden: true, showCrosshair: false, hudOpacity: 0 };
  if (isAds) return { hudHidden: false, showCrosshair: false, hudOpacity: 0.26 };
  return { hudHidden: false, showCrosshair: true, hudOpacity: 1 };
}

// R50 Pillar 6: Commercial Build Certification Metadata Seal (menu/pause footer only — zero gameplay HUD clutter!)
export function getCommercialCertificationBadge() {
  return {
    facility: 'HELIOS-07',
    sector: 'SECTOR 07',
    buildEdition: 'M1-COMMERCIAL-R50',
    certificationRounds: 50,
    zeroHudCleanMode: true,
    offlineStandalone: true,
    footerText: 'HELIOS-07 · SECTOR 07 · COMMERCIAL BUILD R50',
  };
}

export function computeHealthPulseState(hp = 100, maxHp = 100) {
  const max = Math.max(1, Number(maxHp) || 100);
  const cur = Math.max(0, Math.min(max, Number.isFinite(Number(hp)) ? Number(hp) : 0));
  const ratio = Number((cur / max).toFixed(4));
  if (ratio >= 1) return { ratio: 1, tier: 'full', accentHex: '#E6E9EC', pulse: false };
  if (ratio >= 0.5) return { ratio, tier: 'nominal', accentHex: '#E6E9EC', pulse: false };
  if (ratio >= 0.25) return { ratio, tier: 'caution', accentHex: '#EAB547', pulse: false };
  return { ratio, tier: 'critical', accentHex: '#D94B45', pulse: true };
}

export function formatFireModeBadge(fireMode = 'auto', isReloading = false, ammo = 30) {
  if (isReloading) return { code: 'RLD', label: '换弹', tone: 'caution' };
  if ((Number(ammo) || 0) <= 0) return { code: 'DRY', label: '空仓', tone: 'danger' };
  if (fireMode === 'semi') return { code: 'SEMI', label: '单发', tone: 'nominal' };
  return { code: 'AUTO', label: '连发', tone: 'nominal' };
}

// R39 Pillar 6: Deterministic directional damage arc bearing [-180, 180) & quadrant helper (#D94B45)
export function computeDamageDirectionArc(playerPos, playerYaw = 0, attackerPos = null) {
  const px = Number(playerPos?.x) || 0, pz = Number(playerPos?.z) || 0;
  const ax = Number(attackerPos?.x ?? px), az = Number(attackerPos?.z ?? pz);
  const dx = ax - px, dz = az - pz, yaw = Number.isFinite(Number(playerYaw)) ? Number(playerYaw) : 0;
  if (dx * dx + dz * dz < 1e-10) return { angleDeg: 0, quadrant: 'front', colorHex: '#D94B45' };
  const localFwd = dx * (-Math.sin(yaw)) + dz * (-Math.cos(yaw));
  const localRight = dx * Math.cos(yaw) + dz * (-Math.sin(yaw));
  let deg = (Math.atan2(localRight, localFwd) * 180) / Math.PI;
  if (deg >= 180) deg -= 360;
  if (deg < -180) deg += 360;
  const angleDeg = Math.abs(deg) < 1e-6 ? 0 : Number(deg.toFixed(2));
  const quadrant = Math.abs(angleDeg) <= 45 ? 'front' : angleDeg > 45 && angleDeg < 135 ? 'right' : angleDeg < -45 && angleDeg > -135 ? 'left' : 'rear';
  return { angleDeg, quadrant, colorHex: '#D94B45' };
}

// Unified 1.5px stroke SVG icon set
const SVG_ICONS = {
  crest: `<svg class="brand-crest" viewBox="0 0 40 40" fill="none">
    <polygon points="20,2 36,11 36,29 20,38 4,29 4,11" stroke="#84919E" stroke-width="1.5" fill="rgba(16,21,27,0.72)"/>
    <path d="M12 24L16 15H24L28 24" stroke="#E6E9EC" stroke-width="1.5" stroke-linejoin="round"/>
    <path d="M10 27H30" stroke="#EAB547" stroke-width="1.5"/>
    <circle cx="20" cy="20" r="2" fill="#EAB547"/>
  </svg>`,
  play: `<svg class="cmd-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><polygon points="4.5,3 13,8 4.5,13"/></svg>`,
  sliders: `<svg class="cmd-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M2 4h12M2 8h12M2 12h12"/><circle cx="5.5" cy="4" r="1.5" fill="#10151B"/><circle cx="10.5" cy="8" r="1.5" fill="#10151B"/><circle cx="6.5" cy="12" r="1.5" fill="#10151B"/></svg>`,
  keyboard: `<svg class="cmd-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="1.5" y="3.5" width="13" height="9" rx="1.5"/><path d="M4.5 6.5h1M7.5 6.5h1M10.5 6.5h1M4.5 9.5h7"/></svg>`,
  restart: `<svg class="cmd-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13 8a5 5 0 1 1-1.4-3.5L13 6"/><path d="M13 2.5V6H9.5"/></svg>`,
  exit: `<svg class="cmd-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.5H3v11h3M10 5l3 3-3 3M6 8h7"/></svg>`,
  sound: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6h2.8l3.7-3v10l-3.7-3H2.5V6z"/><path d="M11.5 5.5a3.5 3.5 0 0 1 0 5"/></svg>`,
  alert: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2.5L14 13H2L8 2.5z"/><path d="M8 6.5v3M8 11.2v.4"/></svg>`,
  mouse: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="1.5" width="8" height="13" rx="4"/><path d="M8 4.2v2.6" stroke-linecap="round"/></svg>`,
  clock: `<svg class="stat-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6"/><path d="M8 4.5V8l2.5 1.5"/></svg>`,
  kills: `<svg class="stat-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="5"/><path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3"/></svg>`,
  target: `<svg class="stat-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2.8"/><circle cx="8" cy="8" r="0.8" fill="currentColor"/></svg>`,
  stanceStand: `<svg class="stance-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="3" r="1.5"/><path d="M8 5v4.5M5.5 6.5h5M8 9.5l-1.8 4.5M8 9.5l1.8 4.5"/></svg>`,
  stanceCrouch: `<svg class="stance-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="8.5" cy="5.2" r="1.5"/><path d="M8.5 7l-1.5 3.2 2.8 1.3-.8 2.8M6 8.2l3.8.5"/></svg>`,
  stanceSprint: `<svg class="stance-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="10.2" cy="3" r="1.4"/><path d="M9.5 5L7.8 9l2.6 1.8-.9 3.2M7.8 9l-2.8 3.2M6.2 6.8l4.8.6"/></svg>`,
  check: `<svg class="obj-check-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 8.4l3.1 3.1L12.8 4.8"/></svg>`,
};

const RING_CIRCUMFERENCE = 2 * Math.PI * 14;
const PX_PER_DEG = 2.4;
const COMPASS_LABELS = {
  0: { text: 'N', cls: 'cardinal north' },
  45: { text: 'NE', cls: '' },
  90: { text: 'E', cls: 'cardinal' },
  135: { text: 'SE', cls: '' },
  180: { text: 'S', cls: 'cardinal' },
  225: { text: 'SW', cls: '' },
  270: { text: 'W', cls: 'cardinal' },
  315: { text: 'NW', cls: '' },
};

function normalizeDeg(deg) {
  return ((deg % 360) + 360) % 360;
}

function shortestAngleDiffDeg(targetDeg, headingDeg) {
  let d = normalizeDeg(targetDeg) - normalizeDeg(headingDeg);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

export class HudManager {
  constructor(rootEl, handlers, initialSettings) {
    this.root = rootEl;
    this.handlers = handlers;
    this.settings = { ...GAME_CONFIG.defaultSettings, ...initialSettings };
    this.subScreenReturn = 'menu';
    this.hitmarkerTimer = 0;
    this.toastTimer = 0;
    this.cues = [];
    this._lastStance = '';
    this._calmTimer = 0;
    this._lastShotsFired = 0;
    this._lastHp = 100;
    this._breakerDoneAge = { A: 0, B: 0 };
    this._photoModeHidden = false;
    this._cleanMode = false;
    this._prevStepState = { A: false, B: false, door: false, recorder: false, winch: false };
    this._stepPulseTimer = 0;

    this._buildDom();
    this._buildCompassStrip();
    this._bindEvents();
    this.syncSettingsUI(this.settings);
  }

  static showWebGL2Error(rootEl, message) {
    rootEl.innerHTML = `
      <div class="overlay">
        <div class="panel-shell">
          <div class="panel webgl-error-box">
            <div class="panel-kicker"><span>ERR // WEBGL2 REQUIRED</span><span>FATAL</span></div>
            <h1 class="game-title" style="font-size:44px;margin-bottom:12px;">gun</h1>
            <h2 class="section-title">无法启动 3D 渲染（缺少 WebGL 2）</h2>
            <p>${message}</p>
            <p>建议检查项：确保浏览器已开启硬件加速、升级至桌面 Chrome 最新版本，并确认显卡驱动正常。</p>
          </div>
        </div>
      </div>
    `;
  }

  _buildDom() {
    this.root.innerHTML = `
      <!-- Restrained In-Game Tactical HUD -->
      <div id="hud" class="hidden">
        <div id="objective-markers"></div>
        <div id="damage-vignette" class="damage-vignette"></div>
        <div id="damage-edge" class="damage-edge"></div>
        <div id="hud-damage-arc" class="damage-arc"><div class="damage-arc-wedge"></div></div>

        <!-- Subtle Top-Center Bearing Tape (R26 #compass-bar 4px grid & hairline #EAB547 lubber tick) -->
        <div id="hud-compass" class="hud-compass hud-peripheral">
          <div id="compass-bar" class="compass-frame">
            <div id="compass-strip" class="compass-strip"></div>
            <div id="compass-obj-layer"></div>
          </div>
          <div class="compass-caret"></div>
          <div id="compass-heading" class="compass-heading"><span id="compass-bearing" class="compass-bearing is-cardinal">000° <span class="compass-cardinal">N</span></span></div>
        </div>

        <div id="mission-panel" class="hud-top-left hud-peripheral">
          <div id="hud-objective-box" class="objective-box">
            <div id="hud-mission" class="objective-kicker" data-stage="CUT_POWER">
              <span id="hud-mission-stage" class="mission-stage">HELIOS-07 · CUT_POWER</span>
              <span id="mission-timer" class="objective-timer">00:00</span>
            </div>
            <div class="objective-row">
              <div id="hud-objective" class="objective-text">切断两路供电 0/2</div>
              <span id="hud-step-check" class="objective-check-pulse">${SVG_ICONS.check}</span>
            </div>
            <div id="hud-sub-pills" class="objective-sub">
              <span id="pill-a" class="pill"><span class="pill-dot"></span><span class="pill-check" aria-hidden="true">✓</span><span class="pill-text">A 变压器场</span></span>
              <span id="pill-b" class="pill pill-b"><span class="pill-dot"></span><span class="pill-check" aria-hidden="true">✓</span><span class="pill-text">B 排水泵房</span></span>
              <span id="pill-alarm" class="pill alert hidden"><span class="pill-dot"></span><span>设施警报</span></span>
            </div>
          </div>
          <div id="audio-cues" class="audio-cues"></div>
        </div>

        <div class="hud-top-right hud-peripheral">
          <div id="zone-indicator" class="zone-badge">检修隧道</div>
          <div id="hud-fps" class="fps-badge hidden">60 FPS</div>
        </div>

        <div id="extract-banner" class="extraction-banner hidden">
          <div class="extraction-head">
            <span id="extraction-title" class="extraction-title">缆车撤离中</span>
            <span id="extraction-countdown" class="extraction-countdown">00.0 / 08.0s</span>
          </div>
          <div class="progress-track">
            <div id="extraction-fill" class="progress-fill"></div>
          </div>
        </div>

        <div id="center-toast" class="center-toast"></div>

        <div id="crosshair" class="crosshair">
          <div id="ch-top" class="ch-line ch-top"></div>
          <div id="ch-bottom" class="ch-line ch-bottom"></div>
          <div id="ch-left" class="ch-line ch-left"></div>
          <div id="ch-right" class="ch-line ch-right"></div>
          <div class="ch-dot"></div>
        </div>
        <div id="hitmarker" class="hitmarker"><i class="hm-tl"></i><i class="hm-tr"></i><i class="hm-bl"></i><i class="hm-br"></i></div>

        <div id="interact-area" class="interact-area hidden">
          <div class="interact-row">
            <div class="interact-ring-wrap">
              <svg class="interact-ring-svg" viewBox="0 0 34 34">
                <circle class="interact-ring-bg" cx="17" cy="17" r="14"></circle>
                <circle id="interact-ring-fg" class="interact-ring-fg" cx="17" cy="17" r="14"></circle>
              </svg>
              <span id="interact-key-badge" class="interact-key-badge">E</span>
            </div>
            <div id="interact-prompt" class="interact-prompt"></div>
          </div>
          <div id="interact-progress" class="interact-bar-track hidden">
            <div id="interact-bar-fill" class="interact-bar-fill"></div>
          </div>
        </div>

        <div id="hud-hint" class="hud-hint hud-peripheral hidden"><div id="pointer-hint" class="pointer-hint lock-hint">${SVG_ICONS.mouse}<span id="pointer-hint-text">点击画面锁定鼠标视角 · ESC 暂停</span></div></div>

        <!-- Bottom-Left Vitals (R24 + R31 4px grid: calm low-distraction is-full at 100 HP, sharp contrast < 100 HP & #hud-stance!) -->
        <div id="hud-health" class="hud-bottom-left hud-peripheral full-hp is-full">
          <div class="hp-row">
            <span id="hud-stance" class="hud-stance" data-stance="STAND"><span id="stance-indicator" class="stance-pill">${SVG_ICONS.stanceStand}<span class="stance-label">站立</span></span></span>
            <span id="hud-hp" class="hp-value">100</span>
          </div>
          <div class="hp-bar-track"><div id="hud-hp-fill" class="hp-bar-fill"></div></div>
        </div>

        <!-- Bottom-Right Ballistics (R25 + R37 4px grid: crisp tabular-nums readout, hairline divider, [T] light & fire-mode badge!) -->
        <div id="hud-ammo" class="hud-bottom-right hud-peripheral">
          <div class="ammo-top-row">
            <span id="hud-flashlight" class="flashlight-badge"><span class="fl-dot"></span><span>[T] 灯</span></span>
            <span id="hud-firemode" class="firemode-badge tone-nominal" data-tone="nominal"><span id="hud-firemode-code">AUTO</span><span id="hud-firemode-label" class="fm-label">连发</span></span>
            <span id="hud-mag" class="ammo-main">30</span>
            <span class="ammo-sep">/</span>
            <span id="hud-reserve" class="ammo-reserve">120</span>
          </div>
          <div class="ammo-thin-track"><div id="hud-ammo-bar" class="ammo-thin-fill"></div></div>
          <div id="hud-ammo-status" class="ammo-status"></div>
          <div id="hud-reload-prompt" class="hud-reload-prompt hidden" data-severity="none"></div>
          <div id="hud-reload-hairline" class="ammo-reload-hairline"><div id="hud-reload-hairline-fill" class="ammo-reload-hairline-fill"></div></div>
        </div>
      </div>

      <!-- Restrained Cinematic Main Menu (Zero equalizer or topology clutter — lets 3D rainy dam breathe!) -->
      <div id="screen-menu" class="menu-screen">
        <div class="menu-topbar">
          <div class="topbar-left">
            <span class="rec-dot"></span>
            <span>HELIOS HYDROELECTRIC FACILITY · SECTOR 07 · EST. 1986</span>
          </div>
          <div class="topbar-right">
            <span id="menu-live-clock">02:17:00 · 暴雨 7°C · EL. 1,472M</span>
          </div>
        </div>

        <div class="menu-main">
          <div class="menu-left-col">
            <div class="title-kicker">赫利俄斯水电站 · SECTOR 07</div>
            <div class="title-brand-row">
              ${SVG_ICONS.crest}
              <h1 class="game-title">gun</h1>
            </div>
            <div class="title-rule">
              <div class="title-rule-accent"></div>
              <div class="title-rule-line"></div>
            </div>
            <div class="game-subtitle">第一人称雨夜战术潜入与撤离</div>

            <div class="mission-steps">
              <div class="mission-step-row">
                <span class="step-num">01</span>
                <span>切断 <strong>A 变压器场</strong> 与 <strong>B 排水泵房</strong> 两路供电</span>
              </div>
              <div class="mission-step-row">
                <span class="step-num">02</span>
                <span>进入 <strong>中央控制室</strong> 取走橙色数据记录器</span>
              </div>
              <div class="mission-step-row">
                <span class="step-num">03</span>
                <span>登上 <strong>坝顶缆车</strong> 启动绞盘并坚守 8 秒撤离</span>
              </div>
            </div>

            <div class="cmd-rail">
              <button id="btn-start" class="cmd-btn primary">
                <span class="cmd-btn-left">${SVG_ICONS.play}<span>开始</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
              <button id="btn-menu-settings" class="cmd-btn">
                <span class="cmd-btn-left">${SVG_ICONS.sliders}<span>设置</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
              <button id="btn-menu-controls" class="cmd-btn">
                <span class="cmd-btn-left">${SVG_ICONS.keyboard}<span>操作说明</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
            </div>
          </div>
        </div>

        <div class="menu-bottombar">
          <div>WASD 移动 · 鼠标瞄准 · 右键全息开镜 · E 交互 · H 隐藏界面 · Esc 暂停</div>
          <div id="menu-cert-seal" class="menu-version cert-footer-seal">${getCommercialCertificationBadge().footerText}</div>
        </div>
      </div>

      <!-- Pause Menu -->
      <div id="screen-pause" class="overlay hidden">
        <div class="panel-shell">
          <div class="panel">
            <div class="panel-kicker"><span>HELIOS-07 // PAUSED</span><span>ESC</span></div>
            <h2 class="section-title">行动已暂停</h2>
            <p id="pause-reason" class="panel-desc">
              模拟、空间音频与任务计时均已冻结。点击“继续行动”将重新锁定视角并回到现场。
            </p>
            <div id="pause-status-summary" class="pause-status-strip" aria-live="polite">
              <span class="pause-status-dot" aria-hidden="true"></span>
              <span id="pause-status-text">进度 0/3 · A○ B○ REC○</span>
              <span id="pause-status-next" class="pause-status-next">切断 A、B 两路供电</span>
            </div>
            <div class="modal-section-divider" aria-hidden="true"></div>
            <div class="btn-stack">
              <button id="btn-resume" class="cmd-btn primary">
                <span class="cmd-btn-left">${SVG_ICONS.play}<span>继续行动</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
              <button id="btn-pause-settings" class="cmd-btn">
                <span class="cmd-btn-left">${SVG_ICONS.sliders}<span>设置</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
              <button id="btn-pause-controls" class="cmd-btn">
                <span class="cmd-btn-left">${SVG_ICONS.keyboard}<span>操作说明</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
              <button id="btn-pause-restart" class="cmd-btn">
                <span class="cmd-btn-left">${SVG_ICONS.restart}<span>重新开始</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
              <button id="btn-pause-menu" class="cmd-btn danger">
                <span class="cmd-btn-left">${SVG_ICONS.exit}<span>返回主菜单</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
            </div>
            <div id="pause-cert-seal" class="cert-footer-seal">${getCommercialCertificationBadge().footerText}</div>
          </div>
        </div>
      </div>

      <!-- Settings Overlay -->
      <div id="screen-settings" class="overlay hidden">
        <div id="settings-panel" class="panel-shell">
          <div class="panel">
            <div class="panel-kicker"><span>CFG // PREFERENCES</span><span>LOCAL</span></div>
            <h2 class="section-title">系统设置</h2>

            <div class="setting-item">
              <div class="setting-header">
                <label for="set-sens">鼠标灵敏度</label>
                <span id="val-sens" class="setting-value">1.00×</span>
              </div>
              <input id="set-sens" class="tactical-range" type="range" min="0.2" max="2.5" step="0.05" />
            </div>

            <div class="setting-item">
              <div class="setting-header">
                <label for="set-vol">主音量</label>
                <span id="val-vol" class="setting-value">65%</span>
              </div>
              <input id="set-vol" class="tactical-range" type="range" min="0" max="1" step="0.05" />
            </div>

            <div class="setting-item">
              <div class="setting-header">
                <label for="set-bob">镜头晃动</label>
                <span id="val-bob" class="setting-value">100%</span>
              </div>
              <input id="set-bob" class="tactical-range" type="range" min="0" max="1" step="0.1" />
            </div>

            <div class="modal-section-divider" aria-hidden="true"></div>

            <div class="setting-row-card">
              <span>画质档位</span>
              <div class="segmented-control" role="group" aria-label="画质档位">
                <button type="button" id="qual-medium" class="seg-btn active" data-quality="medium">中画质</button>
                <button type="button" id="qual-low" class="seg-btn" data-quality="low">低画质</button>
              </div>
            </div>

            <div class="setting-row-card">
              <label for="set-dynres" style="cursor:pointer;">动态渲染分辨率</label>
              <label class="tac-switch">
                <input id="set-dynres" type="checkbox" />
                <span class="tac-switch-track"></span>
              </label>
            </div>

            <div class="setting-row-card">
              <label for="set-showfps" style="cursor:pointer;">显示帧率 (FPS)</label>
              <label class="tac-switch">
                <input id="set-showfps" type="checkbox" />
                <span class="tac-switch-track"></span>
              </label>
            </div>

            <div id="settings-summary" class="settings-summary-strip" aria-live="polite">
              <span class="settings-summary-dot" aria-hidden="true"></span>
              <span id="settings-summary-text">中画质 · 音频开启 · FPS 隐藏</span>
            </div>

            <div class="btn-row">
              <button id="btn-settings-reset" class="cmd-btn" style="flex:0 0 38%;">
                <span class="cmd-btn-left">${SVG_ICONS.restart}<span>恢复默认</span></span>
              </button>
              <button id="btn-settings-back" class="cmd-btn primary" style="flex:1;">
                <span class="cmd-btn-left"><span>确认并返回</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Controls Overlay -->
      <div id="screen-controls" class="overlay hidden">
        <div class="panel-shell wide">
          <div class="panel">
            <div class="panel-kicker"><span>KEY // CONTROLS</span><span>DESKTOP</span></div>
            <h2 class="section-title">操作说明</h2>
            <div class="keymap-grid keybind-legend">
              <div class="keymap-col">
                <div class="keymap-col-title">移动与姿态</div>
                ${formatKeybindLegend().slice(0, 3).map((e) => `<div class="keymap-row"><span class="keycap-group"><kbd class="kbd">${e.key}</kbd></span><span class="keybind-action">${e.action}</span></div>`).join('')}
                <div class="keymap-row">
                  <span class="keycap-group"><kbd class="kbd">SPACE</kbd></span>
                  <span class="keybind-action">跳跃 · 鼠标环视瞄准</span>
                </div>
              </div>

              <div class="keymap-col">
                <div class="keymap-col-title">战斗与界面</div>
                ${formatKeybindLegend().slice(3).map((e) => `<div class="keymap-row"><span class="keycap-group"><kbd class="kbd">${e.key}</kbd></span><span class="keybind-action">${e.action}</span></div>`).join('')}
              </div>
            </div>
            <div class="btn-row">
              <button id="btn-controls-back" class="cmd-btn primary">
                <span class="cmd-btn-left"><span>返回</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Result Debrief Overlay -->
      <div id="screen-result" class="overlay hidden">
        <div class="panel-shell">
          <div class="panel">
            <div class="panel-kicker"><span>HELIOS-07 // DEBRIEF</span><span>SECTOR 07</span></div>
            <div class="result-header-row">
              <div id="result-badge" class="result-badge victory" style="margin:0;">撤离成功</div>
              <div id="result-grade" class="result-grade">S</div>
            </div>
            <h2 id="result-title" class="section-title">已乘缆车安全撤离</h2>
            <p id="result-desc" class="panel-desc">记录器已成功带离赫利俄斯水电站。</p>

            <div id="debrief-stats-grid" class="stats-grid">
              <div class="stat-card">
                ${SVG_ICONS.clock}
                <div class="stat-label">本局用时</div>
                <div id="stat-time" class="stat-val">00:00</div>
              </div>
              <div class="stat-card">
                ${SVG_ICONS.kills}
                <div class="stat-label">击倒守卫</div>
                <div id="stat-kills" class="stat-val">0</div>
              </div>
              <div class="stat-card">
                ${SVG_ICONS.target}
                <div class="stat-label">命中率</div>
                <div id="stat-acc" class="stat-val">0%</div>
              </div>
            </div>

            <div class="btn-stack">
              <button id="btn-result-restart" class="cmd-btn primary">
                <span class="cmd-btn-left">${SVG_ICONS.restart}<span>重新开始（Enter）</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
              <button id="btn-result-menu" class="cmd-btn">
                <span class="cmd-btn-left">${SVG_ICONS.exit}<span>返回主菜单</span></span>
                <span class="cmd-arrow">▸</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.el = {
      hud: this.root.querySelector('#hud'),
      menu: this.root.querySelector('#screen-menu'),
      pause: this.root.querySelector('#screen-pause'),
      settings: this.root.querySelector('#screen-settings'),
      controls: this.root.querySelector('#screen-controls'),
      result: this.root.querySelector('#screen-result'),
      menuClock: this.root.querySelector('#menu-live-clock'),

      compass: this.root.querySelector('#hud-compass'),
      compassBar: this.root.querySelector('#compass-bar'),
      compassStrip: this.root.querySelector('#compass-strip'),
      compassObjLayer: this.root.querySelector('#compass-obj-layer'),
      compassHeading: this.root.querySelector('#compass-heading'),
      compassBearing: this.root.querySelector('#compass-bearing'),

      objectiveMarkers: this.root.querySelector('#objective-markers'),
      damageVignette: this.root.querySelector('#damage-vignette'),
      damageEdge: this.root.querySelector('#damage-edge'),
      damageArc: this.root.querySelector('#hud-damage-arc'),
      hudMission: this.root.querySelector('#hud-mission'),
      missionStage: this.root.querySelector('#hud-mission-stage'),
      timer: this.root.querySelector('#mission-timer'),
      objectiveBox: this.root.querySelector('#hud-objective-box'),
      objective: this.root.querySelector('#hud-objective'),
      stepCheck: this.root.querySelector('#hud-step-check'),
      pillA: this.root.querySelector('#pill-a'),
      pillAText: this.root.querySelector('#pill-a .pill-text'),
      pillB: this.root.querySelector('#pill-b'),
      pillBText: this.root.querySelector('#pill-b .pill-text'),
      pillAlarm: this.root.querySelector('#pill-alarm'),
      audioCues: this.root.querySelector('#audio-cues'),
      zone: this.root.querySelector('#zone-indicator'),
      fps: this.root.querySelector('#hud-fps'),
      extractionBanner: this.root.querySelector('#extract-banner'),
      extractionTitle: this.root.querySelector('#extraction-title'),
      extractionCountdown: this.root.querySelector('#extraction-countdown'),
      extractionFill: this.root.querySelector('#extraction-fill'),
      toast: this.root.querySelector('#center-toast'),

      crosshair: this.root.querySelector('#crosshair'),
      chTop: this.root.querySelector('#ch-top'),
      chBottom: this.root.querySelector('#ch-bottom'),
      chLeft: this.root.querySelector('#ch-left'),
      chRight: this.root.querySelector('#ch-right'),
      hitmarker: this.root.querySelector('#hitmarker'),

      interactArea: this.root.querySelector('#interact-area'),
      interactPrompt: this.root.querySelector('#interact-prompt'),
      interactRingFg: this.root.querySelector('#interact-ring-fg'),
      interactKeyBadge: this.root.querySelector('#interact-key-badge'),
      interactBarTrack: this.root.querySelector('#interact-progress'),
      interactBarFill: this.root.querySelector('#interact-bar-fill'),
      lockHint: this.root.querySelector('#hud-hint'),
      pointerHint: this.root.querySelector('#pointer-hint'),
      pointerHintText: this.root.querySelector('#pointer-hint-text'),

      hpCard: this.root.querySelector('#hud-health'),
      hp: this.root.querySelector('#hud-hp'),
      hpFill: this.root.querySelector('#hud-hp-fill'),
      stanceWrap: this.root.querySelector('#hud-stance'),
      stance: this.root.querySelector('#stance-indicator'),
      ammoCard: this.root.querySelector('#hud-ammo'),
      flashlightBadge: this.root.querySelector('#hud-flashlight'),
      fireMode: this.root.querySelector('#hud-firemode'),
      fireModeCode: this.root.querySelector('#hud-firemode-code'),
      fireModeLabel: this.root.querySelector('#hud-firemode-label'),
      mag: this.root.querySelector('#hud-mag'),
      reserve: this.root.querySelector('#hud-reserve'),
      ammoBar: this.root.querySelector('#hud-ammo-bar'),
      ammoStatus: this.root.querySelector('#hud-ammo-status'),
      reloadPrompt: this.root.querySelector('#hud-reload-prompt'),
      reloadHairline: this.root.querySelector('#hud-reload-hairline'),
      reloadHairlineFill: this.root.querySelector('#hud-reload-hairline-fill'),

      setSens: this.root.querySelector('#set-sens'),
      valSens: this.root.querySelector('#val-sens'),
      setVol: this.root.querySelector('#set-vol'),
      valVol: this.root.querySelector('#val-vol'),
      setBob: this.root.querySelector('#set-bob'),
      valBob: this.root.querySelector('#val-bob'),
      qualMedium: this.root.querySelector('#qual-medium'),
      qualLow: this.root.querySelector('#qual-low'),
      setDynRes: this.root.querySelector('#set-dynres'),
      setShowFps: this.root.querySelector('#set-showfps'),
      settingsSummary: this.root.querySelector('#settings-summary'),
      settingsSummaryText: this.root.querySelector('#settings-summary-text'),
      pauseStatusSummary: this.root.querySelector('#pause-status-summary'),
      pauseStatusText: this.root.querySelector('#pause-status-text'),
      pauseStatusNext: this.root.querySelector('#pause-status-next'),

      resultBadge: this.root.querySelector('#result-badge'),
      resultGrade: this.root.querySelector('#result-grade'),
      resultTitle: this.root.querySelector('#result-title'),
      resultDesc: this.root.querySelector('#result-desc'),
      debriefStatsGrid: this.root.querySelector('#debrief-stats-grid'),
      statTime: this.root.querySelector('#stat-time'),
      statKills: this.root.querySelector('#stat-kills'),
      statAcc: this.root.querySelector('#stat-acc'),
    };
  }

  _buildCompassStrip() {
    const parts = [];
    for (let deg = -180; deg <= 540; deg += 5) {
      const norm = normalizeDeg(deg);
      const labelInfo = COMPASS_LABELS[norm];
      const leftPx = deg * PX_PER_DEG;
      const isMajor15 = norm % 15 === 0;
      const label = labelInfo ? labelInfo.text : norm % 30 === 0 ? String(norm).padStart(3, '0') : '';
      const cls = labelInfo ? labelInfo.cls : isMajor15 ? 'sub' : 'minor';
      parts.push(
        `<div class="compass-tick ${cls}" style="left:${leftPx}px">${label ? `<span>${label}</span>` : ''}<div class="compass-tick-bar"></div></div>`
      );
    }
    this.el.compassStrip.innerHTML = parts.join('');
  }

  _bindEvents() {
    const hoverSfx = () => this.handlers.onUiHover && this.handlers.onUiHover();
    const clickSfx = () => this.handlers.onUiClick && this.handlers.onUiClick();

    this.root.querySelectorAll('.cmd-btn, .seg-btn').forEach((btn) => {
      btn.addEventListener('mouseenter', hoverSfx);
      btn.addEventListener('click', clickSfx);
    });

    this.root.querySelector('#btn-start').addEventListener('click', () => this.handlers.onStart());
    this.root.querySelector('#btn-menu-settings').addEventListener('click', () => this.showSettings('menu'));
    this.root.querySelector('#btn-menu-controls').addEventListener('click', () => this.showControls('menu'));

    this.root.querySelector('#btn-resume').addEventListener('click', () => this.handlers.onResume());
    this.root.querySelector('#btn-pause-settings').addEventListener('click', () => this.showSettings('pause'));
    this.root.querySelector('#btn-pause-controls').addEventListener('click', () => this.showControls('pause'));
    this.root.querySelector('#btn-pause-restart').addEventListener('click', () => this.handlers.onRestart());
    this.root.querySelector('#btn-pause-menu').addEventListener('click', () => this.handlers.onReturnToMenu());

    this.root.querySelector('#btn-settings-back').addEventListener('click', () => {
      this.showScreen(this.subScreenReturn);
    });
    this.root.querySelector('#btn-settings-reset').addEventListener('click', () => {
      this.settings = { ...GAME_CONFIG.defaultSettings };
      this.syncSettingsUI(this.settings);
      this.handlers.onSettingsChange(this.settings);
    });
    this.root.querySelector('#btn-controls-back').addEventListener('click', () => {
      this.showScreen(this.subScreenReturn);
    });

    this.root.querySelector('#btn-result-restart').addEventListener('click', () => this.handlers.onRestart());
    this.root.querySelector('#btn-result-menu').addEventListener('click', () => this.handlers.onReturnToMenu());

    const emitSettings = (qualityOverride = null) => {
      this.settings = {
        mouseSensitivity: parseFloat(this.el.setSens.value),
        masterVolume: parseFloat(this.el.setVol.value),
        cameraBob: parseFloat(this.el.setBob.value),
        quality: qualityOverride || this.settings.quality,
        dynamicResolution: this.el.setDynRes.checked,
        showFps: this.el.setShowFps.checked,
      };
      this.syncSettingsUI(this.settings);
      this.handlers.onSettingsChange(this.settings);
    };

    this.el.setSens.addEventListener('input', () => emitSettings());
    this.el.setVol.addEventListener('input', () => emitSettings());
    this.el.setBob.addEventListener('input', () => emitSettings());
    this.el.setDynRes.addEventListener('change', () => emitSettings());
    this.el.setShowFps.addEventListener('change', () => emitSettings());
    this.el.qualMedium.addEventListener('click', () => emitSettings('medium'));
    this.el.qualLow.addEventListener('click', () => emitSettings('low'));
  }

  _paintRangeTrack(inputEl) {
    const min = parseFloat(inputEl.min);
    const max = parseFloat(inputEl.max);
    const val = parseFloat(inputEl.value);
    const pct = ((val - min) / Math.max(0.0001, max - min)) * 100;
    inputEl.style.background = `linear-gradient(90deg, #EAB547 0%, #EAB547 ${pct}%, rgba(132, 145, 158, 0.24) ${pct}%, rgba(132, 145, 158, 0.24) 100%)`;
  }

  syncSettingsUI(settings) {
    this.settings = { ...this.settings, ...settings };
    this.el.setSens.value = String(this.settings.mouseSensitivity);
    this.el.valSens.textContent = formatSettingsSliderReadout('sensitivity', this.settings.mouseSensitivity);
    this._paintRangeTrack(this.el.setSens);

    this.el.setVol.value = String(this.settings.masterVolume);
    this.el.valVol.textContent = formatSettingsSliderReadout('volume', this.settings.masterVolume);
    this._paintRangeTrack(this.el.setVol);

    this.el.setBob.value = String(this.settings.cameraBob);
    this.el.valBob.textContent = formatSettingsSliderReadout('volume', this.settings.cameraBob);
    this._paintRangeTrack(this.el.setBob);

    this.el.qualMedium.classList.toggle('active', this.settings.quality !== 'low');
    this.el.qualLow.classList.toggle('active', this.settings.quality === 'low');
    this.el.setDynRes.checked = Boolean(this.settings.dynamicResolution);
    this.el.setShowFps.checked = Boolean(this.settings.showFps);
    this.el.fps.classList.toggle('hidden', !this.settings.showFps);
    if (this.el.settingsSummaryText) {
      this.el.settingsSummaryText.textContent = formatSettingsSummary(this.settings.quality, +this.settings.masterVolume <= 0.001, Boolean(this.settings.showFps)).text;
    }
  }

  syncPauseStatus(mission) {
    if (!this.el.pauseStatusText) return;
    const s = formatPauseStatusSummary(mission?.breakers?.A, mission?.breakers?.B, mission?.recorderTaken);
    this.el.pauseStatusText.textContent = s.statusText;
    if (this.el.pauseStatusNext) this.el.pauseStatusNext.textContent = s.nextObjective;
    if (this.el.pauseStatusSummary) this.el.pauseStatusSummary.classList.toggle('all-done', s.completedCount === s.totalCount);
  }

  togglePhotoMode() {
    this._photoModeHidden = !this._photoModeHidden;
    this.el.hud.classList.toggle('photo-hidden', this._photoModeHidden);
    if (!this._photoModeHidden) {
      this.showToast('HUD 已恢复（按 H 隐藏界面）', 1.4);
    }
  }

  setCleanMode(enabled = false) {
    this._cleanMode = Boolean(enabled);
    if (this.el?.hud) this.el.hud.classList.toggle('clean-mode', this._cleanMode);
  }

  updateMenuClock(visualTimeSeconds) {
    if (!this.el.menuClock) return;
    // HELIOS-07 unified world clock starting 02:17:00
    const baseSec = 2 * 3600 + 17 * 60 + Math.floor(visualTimeSeconds);
    const hh = String(Math.floor(baseSec / 3600) % 24).padStart(2, '0');
    const mm = String(Math.floor(baseSec / 60) % 60).padStart(2, '0');
    const ss = String(baseSec % 60).padStart(2, '0');
    const text = `${hh}:${mm}:${ss} · 暴雨 7°C · EL. 1,472M`;
    if (this.el.menuClock.textContent !== text) {
      this.el.menuClock.textContent = text;
    }
  }

  showSettings(fromScreen) {
    this.subScreenReturn = fromScreen;
    this.showScreen('settings');
  }

  showControls(fromScreen) {
    this.subScreenReturn = fromScreen;
    this.showScreen('controls');
  }

  showScreen(name) {
    const map = {
      menu: this.el.menu,
      pause: this.el.pause,
      settings: this.el.settings,
      controls: this.el.controls,
      result: this.el.result,
    };
    for (const [k, node] of Object.entries(map)) {
      node.classList.toggle('hidden', k !== name);
    }
    this.el.hud.classList.toggle('hidden', name !== 'playing');
  }

  showResult({ victory, elapsedTime, kills, accuracyPercent, shotsFired, shotsHit, remainingHp = 100 }) {
    const fShots = Number.isFinite(shotsFired) ? shotsFired : accuracyPercent > 0 ? 100 : 0;
    const hShots = Number.isFinite(shotsHit) ? shotsHit : accuracyPercent > 0 ? Math.round(accuracyPercent) : 0;
    const stats = formatMissionDebriefStats(elapsedTime, fShots, hShots, kills);
    this.el.resultBadge.textContent = victory ? '撤离成功' : '行动失败';
    this.el.resultBadge.className = `result-badge ${victory ? 'victory' : 'defeat'}`;

    if (victory) {
      const grade = remainingHp >= 70 && elapsedTime <= 210 ? 'S' : stats.grade === 'S' && remainingHp < 40 ? 'A' : stats.grade;
      this.el.resultGrade.textContent = grade;
      this.el.resultGrade.className = 'result-grade';
    } else {
      this.el.resultGrade.textContent = 'KIA';
      this.el.resultGrade.className = 'result-grade defeat';
    }
    if (this.el.debriefStatsGrid) {
      this.el.debriefStatsGrid.classList.toggle('is-victory', Boolean(victory));
      this.el.debriefStatsGrid.classList.toggle('is-defeat', !victory);
    }

    this.el.resultTitle.textContent = victory ? '已乘缆车安全撤离' : '行动中止 · 生命归零';
    this.el.resultDesc.textContent = victory
      ? '橙色数据记录器已带离赫利俄斯水电站。按 Enter 可再次潜入。'
      : '你在交火中倒下。按 Enter 可完整重置并重新潜入。';
    this.el.statTime.textContent = stats.timeStr;
    this.el.statKills.textContent = stats.eliminationsLabel;
    this.el.statAcc.textContent = Number.isFinite(shotsFired) ? stats.accuracyPct : `${accuracyPercent ?? 0}%`;
    this.showScreen('result');
  }

  triggerHitmarker(isHeadshot = false, isKill = false) {
    const lethal = Boolean(isKill);
    this.hitmarkerTimer = lethal ? 0.20 : 0.14;
    this.el.hitmarker.classList.toggle('headshot', Boolean(isHeadshot));
    this.el.hitmarker.classList.toggle('kill', lethal);
    this.el.hitmarker.classList.remove('visible');
    void this.el.hitmarker.offsetWidth;
    this.el.hitmarker.classList.add('visible');
    this._calmTimer = 0;
  }

  showToast(text, duration = 2.0) {
    this.el.toast.textContent = text;
    this.el.toast.classList.add('visible');
    this.toastTimer = duration;
    this._calmTimer = 0;
  }

  pushAudioCue(text, isWarning = false) {
    if (this.cues.length > 0 && this.cues[0].text === text && this.cues[0].life > 1.8) {
      this.cues[0].life = 2.4;
      return;
    }
    this.cues.unshift({ text, isWarning, life: 2.4 });
    if (this.cues.length > 3) this.cues.pop();
    if (isWarning) this._calmTimer = 0;
    this._renderCues();
  }

  clearTransientHud() {
    this.cues.length = 0;
    this.hitmarkerTimer = 0;
    this.toastTimer = 0;
    this._lastStance = '';
    this._calmTimer = 0;
    this._lastShotsFired = 0;
    this._lastHp = 100;
    this._breakerDoneAge = { A: 0, B: 0 };
    this._photoModeHidden = false;
    this._cleanMode = false;
    this._prevStepState = { A: false, B: false, door: false, recorder: false, winch: false };
    this._stepPulseTimer = 0;
    this.el.hud.classList.remove('low-hp', 'calm-state', 'ads-focus', 'photo-hidden', 'clean-mode');
    if (this.el.hpCard) {
      this.el.hpCard.classList.add('full-hp', 'is-full', 'tier-full');
      this.el.hpCard.classList.remove('is-damaged', 'low', 'tier-nominal', 'tier-caution', 'tier-critical', 'is-pulsing');
      this.el.hpCard.dataset.tier = 'full';
    }
    if (this.el.stanceWrap) {
      this.el.stanceWrap.classList.remove('is-crouch', 'is-sprint');
      this.el.stanceWrap.dataset.stance = 'STAND';
    }
    if (this.el.ammoCard) {
      this.el.ammoCard.classList.remove('tier-low', 'tier-critical', 'tier-reloading', 'ammo-low', 'ammo-empty', 'ammo-depleted', 'is-pulsing');
      this.el.ammoCard.classList.add('ammo-nominal');
      this.el.ammoCard.dataset.ammoTier = 'nominal';
    }
    if (this.el.objectiveBox) this.el.objectiveBox.classList.remove('step-complete-pulse');
    if (this.el.stepCheck) this.el.stepCheck.classList.remove('active');
    if (this.el.pillA) this.el.pillA.classList.remove('just-done');
    if (this.el.pillB) this.el.pillB.classList.remove('just-done');
    this.el.hitmarker.classList.remove('visible', 'headshot', 'kill');
    this.el.toast.classList.remove('visible');
    this.el.damageVignette.style.opacity = '0';
    if (this.el.damageEdge) this.el.damageEdge.style.opacity = '0';
    this.el.damageArc.style.opacity = '0';
    this.el.extractionBanner.classList.add('hidden');
    this.el.interactArea.classList.add('hidden');
    this.el.interactArea.classList.remove('holding', 'hold-complete');
    this.el.interactArea.dataset.holdPhase = 'idle';
    this._lastInteractText = '';
    const rpe = this.el.reloadPrompt;
    if (rpe) { rpe.className = 'hud-reload-prompt hidden'; rpe.dataset.severity = 'none'; rpe.textContent = ''; }
    if (this.el.reloadHairline) this.el.reloadHairline.classList.remove('active');
    if (this.el.reloadHairlineFill) this.el.reloadHairlineFill.style.width = '0%';
    this._syncFireMode();
    this.syncPauseStatus(null);
    this._renderCues();
  }

  _syncFireMode(mode = 'auto', rld = false, mag = 30) {
    const el = this.el.fireMode;
    if (!el) return;
    const fm = formatFireModeBadge(mode, rld, mag);
    el.className = `firemode-badge tone-${fm.tone}`;
    el.dataset.tone = fm.tone;
    if (this.el.fireModeCode) this.el.fireModeCode.textContent = fm.code;
    if (this.el.fireModeLabel) this.el.fireModeLabel.textContent = fm.label;
  }

  _renderCues() {
    this.el.audioCues.innerHTML = this.cues
      .map(
        (c) =>
          `<div class="audio-cue-item ${c.isWarning ? 'warn' : ''}">${c.isWarning ? SVG_ICONS.alert : SVG_ICONS.sound}<span>${c.text}</span></div>`
      )
      .join('');
  }

  _updateCompass(player, objectiveMarkers, hidden) {
    this.el.compass.classList.toggle('hidden', hidden);
    if (hidden) return;

    const { headingDeg } = formatCompassHeading(player.yaw);
    const bearing = formatCompassBearing(player.yaw);
    this.el.compassStrip.style.transform = `translateX(${(-headingDeg * PX_PER_DEG).toFixed(1)}px)`;
    if (this.el.compassBearing) {
      this.el.compassBearing.innerHTML = `${bearing.padded}° <span class="compass-cardinal">${bearing.cardinal}</span>`;
      this.el.compassBearing.classList.toggle('is-cardinal', bearing.cardinal.length === 1);
    } else {
      this.el.compassHeading.textContent = bearing.text;
    }

    const pips = [];
    if (objectiveMarkers) {
      for (const m of objectiveMarkers) {
        if (typeof m.bearingDeg !== 'number') continue;
        const diff = shortestAngleDiffDeg(m.bearingDeg, headingDeg);
        if (Math.abs(diff) > 58) continue;
        const xPx = 152 + diff * PX_PER_DEG;
        pips.push(`<div class="compass-obj-pip ${m.urgent ? 'urgent' : ''}" style="left:${xPx.toFixed(1)}px"></div>`);
      }
    }
    this.el.compassObjLayer.innerHTML = pips.join('');
  }

  updateHud(dt, state) {
    const {
      mission,
      player,
      weapon,
      zoneName,
      fps,
      interactHint,
      objectiveMarkers,
      pointerLocked,
      isDeparture,
      isFrozen,
    } = state;

    if (this.hitmarkerTimer > 0) {
      this.hitmarkerTimer -= dt;
      if (this.hitmarkerTimer <= 0) this.el.hitmarker.classList.remove('visible', 'headshot', 'kill');
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.el.toast.classList.remove('visible');
    }
    if (this.cues.length > 0) {
      let changed = false;
      for (let i = this.cues.length - 1; i >= 0; i -= 1) {
        this.cues[i].life -= dt;
        if (this.cues[i].life <= 0) {
          this.cues.splice(i, 1);
          changed = true;
        }
      }
      if (changed) this._renderCues();
    }

    // Track combat/activity vs calm state for non-combat peripheral HUD auto-fade!
    const hpVal = Math.ceil(player.hp);
    const activeEvent =
      weapon.shotsFired !== this._lastShotsFired ||
      hpVal < this._lastHp ||
      weapon.isReloading ||
      Boolean(interactHint) ||
      mission.alarmActive ||
      mission.winchStarted ||
      player.damageFlash > 0.05;
    this._lastShotsFired = weapon.shotsFired;
    this._lastHp = hpVal;

    if (activeEvent) {
      this._calmTimer = 0;
    } else {
      this._calmTimer = Math.min(10, this._calmTimer + dt);
    }
    // ADS Focus Mode: smoothly settle peripheral HUD at ~0.26 while aiming through reflex sight with zero firing/reloading class jitter!
    const adsFocus = weapon.adsBlend > 0.35 && !isDeparture;
    const isCalm = this._calmTimer > 4.5 && !isDeparture && !adsFocus;
    const cleanState = computeCleanScreenshotHudState(
      Boolean(state.cleanMode || this._cleanMode || this._photoModeHidden),
      Boolean(state.isPaused),
      adsFocus
    );
    this.el.hud.classList.toggle('clean-mode', Boolean(state.cleanMode || this._cleanMode));
    this.el.hud.classList.toggle('ads-focus', adsFocus);
    this.el.hud.classList.toggle('calm-state', isCalm);
    const visProf = computeHudVisibilityProfile({
      isPaused: Boolean(state.isPaused), isAds: adsFocus, isCombat: !isCalm && !adsFocus,
      inMenu: Boolean(isDeparture), hideHud: cleanState.hudHidden,
    });
    this.el.hud.style.setProperty('--hud-mission-op', String(visProf.missionOpacity));
    this.el.hud.style.setProperty('--hud-compass-op', String(visProf.compassOpacity));
    this.el.hud.style.setProperty('--hud-vitals-op', String(visProf.vitalsOpacity));
    this.el.hud.style.setProperty('--hud-ammo-op', String(visProf.ammoOpacity));
    this.el.hud.style.setProperty('--hud-reticle-op', String(visProf.reticleOpacity));

    // Compass tape
    this._updateCompass(player, objectiveMarkers, Boolean(mission.winchStarted || isDeparture));

    // Top-left Mission (completed breaker pills fade softly after 4s; step completion flashes restrained #69B695 check!)
    const curSteps = {
      A: Boolean(mission.breakers.A),
      B: Boolean(mission.breakers.B),
      door: Boolean(mission.doorOpen),
      recorder: Boolean(mission.recorderTaken),
      winch: Boolean(mission.winchStarted),
    };
    const anyStepCompleted =
      mission.elapsedTime > 0.05 &&
      ((!this._prevStepState.A && curSteps.A) ||
        (!this._prevStepState.B && curSteps.B) ||
        (!this._prevStepState.door && curSteps.door) ||
        (!this._prevStepState.recorder && curSteps.recorder) ||
        (!this._prevStepState.winch && curSteps.winch));
    this._prevStepState = curSteps;

    if (anyStepCompleted) {
      this._stepPulseTimer = 1.25;
      this._calmTimer = 0;
      if (this.el.objectiveBox) this.el.objectiveBox.classList.add('step-complete-pulse');
      if (this.el.stepCheck) {
        this.el.stepCheck.classList.remove('active');
        void this.el.stepCheck.offsetWidth;
        this.el.stepCheck.classList.add('active');
      }
    } else if (this._stepPulseTimer > 0) {
      this._stepPulseTimer = Math.max(0, this._stepPulseTimer - dt);
      if (this._stepPulseTimer === 0) {
        if (this.el.objectiveBox) this.el.objectiveBox.classList.remove('step-complete-pulse');
        if (this.el.stepCheck) this.el.stepCheck.classList.remove('active');
      }
    }

    this.el.timer.textContent = formatMissionClock(mission.elapsedTime);
    const objSum = computeObjectiveSummary(mission);
    if (this.el.hudMission) {
      this.el.hudMission.dataset.stage = objSum.stageCode;
      this.el.hudMission.classList.toggle('is-complete', objSum.stageCode === 'COMPLETE');
      this.el.hudMission.style.setProperty('--mission-accent', objSum.accentHex);
    }
    if (this.el.missionStage) this.el.missionStage.textContent = `HELIOS-07 · ${objSum.stageCode}`;
    this.el.objective.textContent = mission.getObjectiveText();
    for (const key of ['A', 'B']) {
      if (mission.breakers[key]) {
        this._breakerDoneAge[key] = Math.min(10, this._breakerDoneAge[key] + dt);
      } else {
        this._breakerDoneAge[key] = 0;
      }
    }
    const missionStatus = getMissionPanelStatus(mission);
    this.el.pillA.classList.toggle('done', missionStatus.doneA);
    this.el.pillA.classList.toggle('is-active', !missionStatus.doneA);
    this.el.pillA.classList.toggle('just-done', !isFrozen && missionStatus.doneA && this._breakerDoneAge.A < 1.25 && mission.elapsedTime > 0.05);
    this.el.pillA.classList.toggle('faded', this._breakerDoneAge.A > 4.0);
    this.el.pillAText.textContent = missionStatus.doneA ? 'A区已断电' : 'A 变压器场';
    this.el.pillB.classList.toggle('done', missionStatus.doneB);
    this.el.pillB.classList.toggle('is-active', !missionStatus.doneB);
    this.el.pillB.classList.toggle('just-done', !isFrozen && missionStatus.doneB && this._breakerDoneAge.B < 1.25 && mission.elapsedTime > 0.05);
    this.el.pillB.classList.toggle('faded', this._breakerDoneAge.B > 4.0);
    this.el.pillBText.textContent = missionStatus.doneB ? 'B区已断电' : 'B 排水泵房';
    this.el.pillAlarm.classList.toggle('hidden', !mission.alarmActive);

    // Top-right Zone & Optional FPS (hidden by default unless toggled in Settings!)
    this.el.zone.textContent = zoneName;
    if (this.settings.showFps) {
      this.el.fps.classList.remove('hidden');
      this.el.fps.textContent = `${fps} FPS`;
    } else {
      this.el.fps.classList.add('hidden');
    }

    // Bottom-left Vitals (R24 + R36 commercial-FPS restraint: calm is-full at 100 HP, #EAB547 < 50%, #D94B45 < 25%!)
    const hpState = getHealthHudState(player.hp);
    const hpPulse = computeHealthPulseState(player.hp, 100);
    this.el.hp.textContent = String(hpState.hpVal);
    this.el.hp.classList.toggle('low', hpState.isLow || hpPulse.tier === 'critical');
    this.el.hpCard.classList.toggle('low', hpState.isLow || hpPulse.tier === 'critical');
    this.el.hpCard.classList.toggle('full-hp', hpState.isFull);
    this.el.hpCard.classList.toggle('is-full', hpState.isFull);
    this.el.hpCard.classList.toggle('is-damaged', hpState.isDamaged);
    this.el.hpCard.classList.toggle('tier-full', hpPulse.tier === 'full');
    this.el.hpCard.classList.toggle('tier-nominal', hpPulse.tier === 'nominal');
    this.el.hpCard.classList.toggle('tier-caution', hpPulse.tier === 'caution');
    this.el.hpCard.classList.toggle('tier-critical', hpPulse.tier === 'critical');
    this.el.hpCard.classList.toggle('is-pulsing', hpPulse.pulse && !isFrozen);
    this.el.hpCard.dataset.tier = hpPulse.tier;
    this.el.hpCard.style.setProperty('--hp-accent', hpPulse.accentHex);
    this.el.hud.classList.toggle('low-hp', hpState.isLow);
    this.el.hpFill.style.width = `${Math.max(0, Math.min(100, player.hp))}%`;
    this.el.hpFill.classList.toggle('low', hpState.isLow || hpPulse.tier === 'critical');
    this.el.hpFill.classList.toggle('warn', hpState.isWarn || hpPulse.tier === 'caution');

    const stanceInfo = formatStanceReadout(Boolean(player.crouched), Boolean(player.sprinting));
    if (stanceInfo.code !== this._lastStance) {
      this._lastStance = stanceInfo.code;
      const iconMap = { STAND: SVG_ICONS.stanceStand, CROUCH: SVG_ICONS.stanceCrouch, SPRINT: SVG_ICONS.stanceSprint };
      this.el.stance.innerHTML = `${iconMap[stanceInfo.code]}<span class="stance-label">${stanceInfo.label}</span>`;
      if (this.el.stanceWrap) {
        this.el.stanceWrap.dataset.stance = stanceInfo.code;
        this.el.stanceWrap.classList.toggle('is-crouch', stanceInfo.code === 'CROUCH');
        this.el.stanceWrap.classList.toggle('is-sprint', stanceInfo.code === 'SPRINT');
        this.el.stanceWrap.style.setProperty('--stance-accent', stanceInfo.accentHex);
      }
    }

    // Bottom-right Ballistics (Restrained tabular readout + razor-thin 2px magazine/reload bar + [T] light badge!)
    if (this.el.flashlightBadge) {
      this.el.flashlightBadge.classList.toggle('active', Boolean(weapon.flashlightOn));
    }
    this._syncFireMode(weapon.fireMode, Boolean(weapon.isReloading), weapon.mag);
    const ammoAlert = getAmmoAlertLevel(weapon.mag, weapon.config?.magSize);
    const ammoTier = computeAmmoStatusTier(weapon.mag, weapon.reserve, weapon.isReloading);
    const ammoWarn = computeAmmoWarningState(weapon.mag, weapon.config?.magSize || 30, weapon.reserve);
    const isEmptyMag = ammoAlert === 'empty';
    const isLowMag = ammoAlert === 'low';
    if (this.el.ammoCard) {
      this.el.ammoCard.classList.toggle('tier-low', ammoTier.tier === 'low');
      this.el.ammoCard.classList.toggle('tier-critical', ammoTier.tier === 'critical');
      this.el.ammoCard.classList.toggle('tier-reloading', ammoTier.tier === 'reloading');
      this.el.ammoCard.classList.toggle('ammo-nominal', ammoWarn.tier === 'nominal');
      this.el.ammoCard.classList.toggle('ammo-low', ammoWarn.tier === 'low');
      this.el.ammoCard.classList.toggle('ammo-empty', ammoWarn.tier === 'empty');
      this.el.ammoCard.classList.toggle('ammo-depleted', ammoWarn.tier === 'depleted');
      this.el.ammoCard.classList.toggle('is-pulsing', (ammoTier.pulse || ammoWarn.pulse) && !isFrozen);
      this.el.ammoCard.dataset.ammoTier = ammoWarn.tier;
      this.el.ammoCard.style.setProperty('--ammo-accent', ammoWarn.accentHex);
    }
    this.el.mag.textContent = String(weapon.mag);
    this.el.mag.classList.toggle('low', isLowMag);
    this.el.mag.classList.toggle('low-ammo', isLowMag);
    this.el.mag.classList.toggle('empty', isEmptyMag);
    this.el.mag.classList.toggle('empty-ammo', isEmptyMag);
    this.el.reserve.textContent = String(weapon.reserve);
    this.el.reserve.classList.toggle('low-reserve', weapon.reserve <= 30 && weapon.reserve > 0);
    this.el.reserve.classList.toggle('empty-reserve', weapon.reserve <= 0);

    if (weapon.isReloading) {
      const pct = Math.round(weapon.getReloadProgress() * 100);
      this.el.ammoBar.style.width = `${pct}%`;
      this.el.ammoBar.className = 'ammo-thin-fill reloading';
      this.el.ammoStatus.textContent = weapon.lastReloadWasEmpty ? `空仓换弹 · ${pct}%` : `战术换弹 · ${pct}%`;
      if (this.el.reloadHairline && this.el.reloadHairlineFill) {
        this.el.reloadHairline.classList.toggle('active', !isFrozen);
        this.el.reloadHairlineFill.style.width = `${pct}%`;
      }
    } else {
      const magPct = (weapon.mag / Math.max(1, weapon.config.magSize)) * 100;
      this.el.ammoBar.style.width = `${magPct}%`;
      this.el.ammoBar.className = isEmptyMag
        ? 'ammo-thin-fill empty'
        : isLowMag
          ? 'ammo-thin-fill low'
          : 'ammo-thin-fill';
      if (this.el.reloadHairline && this.el.reloadHairlineFill) {
        this.el.reloadHairline.classList.remove('active');
        this.el.reloadHairlineFill.style.width = '0%';
      }
      if (isEmptyMag) {
        this.el.ammoStatus.textContent = weapon.reserve > 0 ? '弹匣已空 · R' : '弹药耗尽';
      } else if (isLowMag) {
        this.el.ammoStatus.textContent = weapon.reserve <= 0 ? '弹药危急' : '弹药偏低';
      } else if (weapon.reserve <= 30 && weapon.reserve > 0) {
        this.el.ammoStatus.textContent = '备弹偏低';
      } else {
        this.el.ammoStatus.textContent = '';
      }
    }
    const rpe = this.el.reloadPrompt;
    if (rpe) {
      const rp = computeReloadPromptState(weapon.mag, weapon.config?.magSize || 30, weapon.reserve, Boolean(weapon.isReloading));
      rpe.className = rp.visible ? `hud-reload-prompt sev-${rp.severity}` : 'hud-reload-prompt hidden';
      rpe.dataset.severity = rp.severity; rpe.textContent = rp.text;
    }

    // Dynamic crosshair reacting smoothly to crouch (tighter), walk/sprint/jump (wider), recoil & ADS fade!
    const moveSpeed = Math.hypot(player.velocity?.x || 0, player.velocity?.z || 0);
    const moveExpand = Math.min(12, moveSpeed * 1.45) + (player.grounded ? 0 : 7);
    const crouchScale = player.crouched ? 0.72 : 1.0;
    const spreadPx = Math.round((5 + weapon.getCurrentSpread() * 420 + moveExpand) * crouchScale);
    this.el.chTop.style.top = `${-spreadPx - 7}px`;
    this.el.chBottom.style.top = `${spreadPx}px`;
    this.el.chLeft.style.left = `${-spreadPx - 7}px`;
    this.el.chRight.style.left = `${spreadPx}px`;
    this.el.crosshair.style.opacity = String(isDeparture || !cleanState.showCrosshair ? 0 : Math.max(0.0, 1 - weapon.adsBlend * 1.15));

    // Center Radial & Hairline Bar Interaction Prompt (R21 + R44 restrained hold-progress feedback)
    if (interactHint && !isDeparture) {
      const p = Math.max(0, Math.min(1, interactHint.progress || 0));
      const hold = computeHoldProgressState(p, !interactHint.locked && p > 0.005, interactHint.text);
      this.el.interactArea.classList.remove('hidden');
      this.el.interactArea.classList.toggle('locked', Boolean(interactHint.locked));
      this.el.interactArea.classList.toggle('holding', hold.phase === 'holding');
      this.el.interactArea.classList.toggle('hold-complete', hold.phase === 'complete');
      this.el.interactArea.dataset.holdPhase = hold.phase;
      this.el.interactArea.style.setProperty('--hold-accent', hold.accentHex);
      if (this._lastInteractText !== interactHint.text) {
        this._lastInteractText = interactHint.text;
        const parts = parseInteractPromptParts(interactHint.text);
        this.el.interactPrompt.innerHTML = parts.tag
          ? `<span class="interact-action-tag">${parts.tag}</span><span class="interact-action-label">${parts.label}</span>`
          : `<span class="interact-action-label">${parts.label}</span>`;
      }
      this.el.interactKeyBadge.textContent = interactHint.locked ? '!' : 'E';
      this.el.interactRingFg.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - p));
      if (this.el.interactBarTrack && this.el.interactBarFill) {
        this.el.interactBarTrack.classList.toggle('hidden', !hold.active);
        this.el.interactBarFill.style.width = `${hold.pct}%`;
      }
    } else {
      this.el.interactArea.classList.add('hidden');
      this._lastInteractText = '';
      this.el.interactArea.classList.remove('holding', 'hold-complete');
      this.el.interactArea.dataset.holdPhase = 'idle';
      if (this.el.interactBarTrack) this.el.interactBarTrack.classList.add('hidden');
    }

    // R07 + R29 Pillar 6: Restrained industrial extraction progress hairline (#extract-banner) & tabular-nums countdown
    if (mission.winchStarted && !isDeparture) {
      this.el.extractionBanner.classList.remove('hidden');
      this.el.extractionBanner.classList.toggle('paused', !mission.inExtractionZone);
      const ext = formatExtractionCountdown(mission.extractionProgress, mission.config.extractionDuration);
      this.el.extractionTitle.textContent = mission.inExtractionZone
        ? '缆车撤离中 · 保持在车厢内'
        : '返回车厢继续撤离';
      if (this.el.extractionCountdown) {
        this.el.extractionCountdown.textContent = ext.text;
      }
      this.el.extractionFill.style.width = `${ext.progressPct.toFixed(1)}%`;
    } else {
      this.el.extractionBanner.classList.add('hidden');
    }

    // Restrained directional dark-crimson screen-edge hit pulse + central directional tick (auto-hidden in KeyH photo mode!)
    this.el.damageVignette.style.opacity = String(player.damageFlash * 0.44);
    if (player.damageIndicatorTimer > 0 || player.damageFlash > 0.005) {
      const arc = player.lastAttackerPos ? computeDamageDirectionArc(player.position, player.yaw, player.lastAttackerPos) : null;
      const rad = arc ? (arc.angleDeg * Math.PI) / 180 : player.getDamageIndicatorAngleRad();
      const deg = arc ? arc.angleDeg : (rad * 180) / Math.PI;
      this.el.damageArc.style.opacity = String(Math.min(0.85, player.damageIndicatorTimer));
      this.el.damageArc.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      if (arc) this.el.damageArc.dataset.quadrant = arc.quadrant;
      if (this.el.damageEdge) {
        const edgeX = (50 + Math.sin(rad) * 52).toFixed(1);
        const edgeY = (50 - Math.cos(rad) * 52).toFixed(1);
        const flashPulse = Math.pow(Math.max(0, player.damageFlash), 1.18) * 0.90;
        const trailPulse = Math.max(0, Math.min(1, player.damageIndicatorTimer / 0.85)) * 0.28;
        this.el.damageEdge.style.setProperty('--hit-edge-x', `${edgeX}%`);
        this.el.damageEdge.style.setProperty('--hit-edge-y', `${edgeY}%`);
        this.el.damageEdge.style.opacity = String(Math.min(0.92, Math.max(flashPulse, trailPulse)));
      }
    } else {
      this.el.damageArc.style.opacity = '0';
      if (this.el.damageEdge) this.el.damageEdge.style.opacity = '0';
    }

    const hintState = formatPointerHintState(Boolean(pointerLocked), Boolean(isDeparture));
    this.el.lockHint.classList.toggle('hidden', !hintState.visible);
    if (this.el.pointerHint) this.el.pointerHint.classList.toggle('muted', hintState.muted);
    if (hintState.visible && this.el.pointerHintText) this.el.pointerHintText.textContent = hintState.text;

    // Distance-scaled & Wall-Occlusion-Differentiated 3D Objective Markers w/ Tabular-Numeral Distance Pills!
    if (!isDeparture && objectiveMarkers && objectiveMarkers.length > 0) {
      this.el.objectiveMarkers.innerHTML = objectiveMarkers
        .map((m) => {
          const st = computeObjectiveMarkerStyle(m.distance, Boolean(m.occluded));
          const cls = `obj-marker ${st.stateClass}${m.urgent ? ' urgent' : ''}`;
          return `
          <div class="${cls}" style="left:${m.x.toFixed(1)}px;top:${m.y.toFixed(1)}px;opacity:${st.opacity};transform:translate(-50%,-50%) scale(${st.scale.toFixed(2)})">
            <div class="obj-diamond"></div>
            <div class="obj-label"><span class="obj-name">${m.label}</span><span class="obj-sep">·</span><span class="obj-dist obj-marker-dist">${st.label}</span></div>
          </div>`;
        })
        .join('');
    } else {
      this.el.objectiveMarkers.innerHTML = '';
    }
  }
}
