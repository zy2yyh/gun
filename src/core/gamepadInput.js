// Standard Gamepad API adapter (Xbox / DualSense / Switch Pro / Generic XInput).
// Supports radial stick deadzone, quadratic camera acceleration, full tactical combat bindings & dual-actuator haptics.

export const GAMEPAD_BUTTON = {
  A: 0,       // Jump / Confirm
  B: 1,       // Toggle Crouch
  X: 2,       // Reload (tap)
  Y: 3,       // Interact / Hold to Cut Power
  LB: 4,      // Toggle Tactical Flashlight
  RB: 5,      // Inspect Weapon
  LT: 6,      // Aim Down Sights (ADS)
  RT: 7,      // Fire
  SELECT: 8,  // Toggle HUD (Photo Mode)
  START: 9,   // Pause / Resume
  L3: 10,     // Toggle/Hold Sprint
  R3: 11,     // Alternate Toggle Crouch
  DPAD_UP: 12,
  DPAD_DOWN: 13,
  DPAD_LEFT: 14,
  DPAD_RIGHT: 15,
};

export const RUMBLE_PRESETS = {
  shot: { duration: 48, weakMagnitude: 0.34, strongMagnitude: 0.18 },
  hit: { duration: 60, weakMagnitude: 0.45, strongMagnitude: 0.12 },
  damage: { duration: 185, weakMagnitude: 0.55, strongMagnitude: 0.85 },
  breaker: { duration: 240, weakMagnitude: 0.40, strongMagnitude: 0.72 },
  reload: { duration: 65, weakMagnitude: 0.28, strongMagnitude: 0.15 },
};

// Pure deterministic radial deadzone + smooth response curve solver for analog thumbsticks.
export function applyRadialDeadzone(rawX = 0, rawY = 0, deadzone = 0.15, exponent = 1.6) {
  const x = Number.isFinite(Number(rawX)) ? Number(rawX) : 0;
  const y = Number.isFinite(Number(rawY)) ? Number(rawY) : 0;
  const dz = Math.max(0.01, Math.min(0.6, Number(deadzone) || 0.15));
  const mag = Math.hypot(x, y);
  if (mag <= dz) return { x: 0, y: 0, magnitude: 0 };
  const clamped = Math.min(1, mag);
  const rescaled = (clamped - dz) / (1 - dz);
  const curved = Math.pow(rescaled, exponent);
  const scale = curved / mag;
  return {
    x: Number((x * scale).toFixed(4)),
    y: Number((y * scale).toFixed(4)),
    magnitude: Number(curved.toFixed(4)),
  };
}

function readButtonValue(btn) {
  if (!btn) return 0;
  if (typeof btn === 'number') return btn;
  if (typeof btn.value === 'number') return btn.value;
  return btn.pressed ? 1 : 0;
}

function isButtonDown(btn, threshold = 0.35) {
  if (!btn) return false;
  if (typeof btn === 'boolean') return btn;
  return Boolean(btn.pressed) || readButtonValue(btn) >= threshold;
}

export class GamepadManager {
  constructor({ onConnect, onDisconnect, onPause, onConfirm, onToggleHud, getGamepads } = {}) {
    this.onConnect = onConnect || (() => {});
    this.onDisconnect = onDisconnect || (() => {});
    this.onPause = onPause || (() => {});
    this.onConfirm = onConfirm || (() => {});
    this.onToggleHud = onToggleHud || (() => {});
    this._getGamepads =
      getGamepads ||
      (() => (typeof navigator !== 'undefined' && typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : []));

    this.connected = false;
    this.activePadIndex = null;
    this.activePadId = '';
    this.lastUsedGamepad = false;
    this.deadzone = 0.15;
    this.lookSpeedYaw = 1850;   // synthetic px/sec scaled by PlayerController sensitivity
    this.lookSpeedPitch = 1350;
    this._prevButtons = new Map();
    this._sprintLatch = false;

    this._onConnected = this._onConnected.bind(this);
    this._onDisconnected = this._onDisconnected.bind(this);
    this._attached = false;
  }

  attach() {
    if (this._attached || typeof window === 'undefined') return;
    this._attached = true;
    window.addEventListener('gamepadconnected', this._onConnected);
    window.addEventListener('gamepaddisconnected', this._onDisconnected);
  }

  detach() {
    if (!this._attached || typeof window === 'undefined') return;
    this._attached = false;
    window.removeEventListener('gamepadconnected', this._onConnected);
    window.removeEventListener('gamepaddisconnected', this._onDisconnected);
  }

  clearState() {
    this._prevButtons.clear();
    this._sprintLatch = false;
  }

  _onConnected(event) {
    const gp = event?.gamepad;
    if (!gp) return;
    this.connected = true;
    this.activePadIndex = gp.index;
    this.activePadId = gp.id || 'Gamepad';
    this.onConnect(this.activePadId);
  }

  _onDisconnected(event) {
    const gp = event?.gamepad;
    if (gp && gp.index === this.activePadIndex) {
      this.activePadIndex = null;
      this.activePadId = '';
      this.connected = false;
      this._sprintLatch = false;
      this.onDisconnect(gp.id || 'Gamepad');
    }
  }

  _findActiveGamepad() {
    let pads;
    try {
      pads = this._getGamepads();
    } catch {
      return null;
    }
    if (!pads || !pads.length) {
      this.connected = false;
      return null;
    }
    if (this.activePadIndex !== null && pads[this.activePadIndex] && pads[this.activePadIndex].connected !== false) {
      this.connected = true;
      return pads[this.activePadIndex];
    }
    for (let i = 0; i < pads.length; i += 1) {
      const p = pads[i];
      if (p && p.connected !== false) {
        this.connected = true;
        this.activePadIndex = p.index ?? i;
        this.activePadId = p.id || 'Gamepad';
        return p;
      }
    }
    this.connected = false;
    return null;
  }

  triggerRumble(presetName = 'shot') {
    const pad = this._findActiveGamepad();
    const act = pad?.vibrationActuator;
    if (!act || typeof act.playEffect !== 'function') return false;
    const spec = RUMBLE_PRESETS[presetName] || RUMBLE_PRESETS.shot;
    try {
      const p = act.playEffect('dual-rumble', {
        startDelay: 0,
        duration: spec.duration,
        weakMagnitude: spec.weakMagnitude,
        strongMagnitude: spec.strongMagnitude,
      });
      if (p && typeof p.catch === 'function') p.catch(() => {});
      return true;
    } catch {
      return false;
    }
  }

  poll(dt = 1 / 60) {
    const empty = {
      active: false,
      forward: 0,
      right: 0,
      sprint: false,
      interactHeld: false,
      fireHeld: false,
      aimHeld: false,
      jumpPressed: false,
      crouchToggled: false,
      reloadPressed: false,
      interactPressed: false,
      firePressed: false,
      flashlightToggled: false,
      inspectPressed: false,
      lookDeltaX: 0,
      lookDeltaY: 0,
    };

    const pad = this._findActiveGamepad();
    if (!pad) return empty;

    const axes = pad.axes || [];
    const btns = pad.buttons || [];
    const stepDt = Math.max(0.001, Math.min(0.1, Number(dt) || 1 / 60));

    const left = applyRadialDeadzone(axes[0] || 0, axes[1] || 0, this.deadzone, 1.35);
    const right = applyRadialDeadzone(axes[2] || 0, axes[3] || 0, this.deadzone, 1.85);

    const edge = (idx, threshold = 0.35) => {
      const down = isButtonDown(btns[idx], threshold);
      const prev = Boolean(this._prevButtons.get(idx));
      this._prevButtons.set(idx, down);
      return down && !prev;
    };
    const held = (idx, threshold = 0.35) => isButtonDown(btns[idx], threshold);

    const startEdge = edge(GAMEPAD_BUTTON.START);
    const selectEdge = edge(GAMEPAD_BUTTON.SELECT);
    const aEdge = edge(GAMEPAD_BUTTON.A);
    const bEdge = edge(GAMEPAD_BUTTON.B);
    const r3Edge = edge(GAMEPAD_BUTTON.R3);
    const xEdge = edge(GAMEPAD_BUTTON.X);
    const yEdge = edge(GAMEPAD_BUTTON.Y);
    const lbEdge = edge(GAMEPAD_BUTTON.LB);
    const rbEdge = edge(GAMEPAD_BUTTON.RB);
    const l3Edge = edge(GAMEPAD_BUTTON.L3);
    const rtEdge = edge(GAMEPAD_BUTTON.RT, 0.25);

    const rtHeld = held(GAMEPAD_BUTTON.RT, 0.25);
    const ltHeld = held(GAMEPAD_BUTTON.LT, 0.25);
    const yHeld = held(GAMEPAD_BUTTON.Y);
    const l3Held = held(GAMEPAD_BUTTON.L3);

    // L3 click latches sprint while pushing stick forward (standard console FPS feel)
    const forward = -left.y; // stick up is -1 -> forward +1
    if (l3Edge && forward > 0.35) {
      this._sprintLatch = !this._sprintLatch;
    }
    if (forward <= 0.25 || rtHeld || ltHeld) {
      this._sprintLatch = false;
    }

    if (startEdge) this.onPause('gamepad');
    if (aEdge) this.onConfirm('gamepad');
    if (selectEdge) this.onToggleHud();

    const anyActivity =
      left.magnitude > 0 ||
      right.magnitude > 0 ||
      rtHeld ||
      ltHeld ||
      yHeld ||
      aEdge ||
      bEdge ||
      xEdge ||
      yEdge ||
      lbEdge ||
      rbEdge;
    if (anyActivity) {
      this.lastUsedGamepad = true;
    }

    return {
      active: anyActivity,
      forward,
      right: left.x,
      sprint: l3Held || this._sprintLatch,
      interactHeld: yHeld,
      fireHeld: rtHeld,
      aimHeld: ltHeld,
      jumpPressed: aEdge,
      crouchToggled: bEdge || r3Edge,
      reloadPressed: xEdge,
      interactPressed: yEdge,
      firePressed: rtEdge,
      flashlightToggled: lbEdge,
      inspectPressed: rbEdge,
      lookDeltaX: right.x * this.lookSpeedYaw * stepDt,
      lookDeltaY: right.y * this.lookSpeedPitch * stepDt,
    };
  }
}
