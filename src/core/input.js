// Input manager: keyboard, mouse, pointer lock, and focus-loss state clearing.

export class InputManager {
  constructor(targetElement, callbacks = {}) {
    this.targetElement = targetElement;
    this.onPauseRequested = callbacks.onPauseRequested || (() => {});
    this.onPointerLockChange = callbacks.onPointerLockChange || (() => {});
    this.onEnterPressed = callbacks.onEnterPressed || (() => {});

    this.keys = new Set();
    this.mouseButtons = new Set();
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.pointerLocked = false;

    this._edgeQueue = {
      jump: false,
      crouchToggle: false,
      reload: false,
      interactPress: false,
      firePress: false,
      flashlightToggle: false,
      inspect: false,
      weaponSlot: 0,
      quickSwap: false,
      wheelDelta: 0,
      useMedkit: false,
      useArmorPlate: false,
    };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
    this._onMouseUp = this._onMouseUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onWheel = this._onWheel.bind(this);
    this._onContextMenu = (e) => e.preventDefault();
    this._onBlur = this._onBlur.bind(this);
    this._onVisibilityChange = this._onVisibilityChange.bind(this);
    this._onPointerLockChange = this._onPointerLockChange.bind(this);

    this._attached = false;
  }

  attach() {
    if (this._attached || typeof window === 'undefined') return;
    this._attached = true;
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('mousedown', this._onMouseDown);
    window.addEventListener('mouseup', this._onMouseUp);
    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('wheel', this._onWheel, { passive: true });
    window.addEventListener('contextmenu', this._onContextMenu);
    window.addEventListener('blur', this._onBlur);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    document.addEventListener('pointerlockchange', this._onPointerLockChange);
  }

  detach() {
    if (!this._attached || typeof window === 'undefined') return;
    this._attached = false;
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('mousedown', this._onMouseDown);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('wheel', this._onWheel);
    window.removeEventListener('contextmenu', this._onContextMenu);
    window.removeEventListener('blur', this._onBlur);
    document.removeEventListener('visibilitychange', this._onVisibilityChange);
    document.removeEventListener('pointerlockchange', this._onPointerLockChange);
  }

  clearAll() {
    this.keys.clear();
    this.mouseButtons.clear();
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this._edgeQueue.jump = false;
    this._edgeQueue.crouchToggle = false;
    this._edgeQueue.reload = false;
    this._edgeQueue.interactPress = false;
    this._edgeQueue.firePress = false;
    this._edgeQueue.flashlightToggle = false;
    this._edgeQueue.inspect = false;
    this._edgeQueue.weaponSlot = 0;
    this._edgeQueue.quickSwap = false;
    this._edgeQueue.wheelDelta = 0;
    this._edgeQueue.useMedkit = false;
    this._edgeQueue.useArmorPlate = false;
  }

  requestPointerLock() {
    if (!this.targetElement || typeof this.targetElement.requestPointerLock !== 'function') {
      return;
    }
    try {
      const result = this.targetElement.requestPointerLock();
      if (result && typeof result.catch === 'function') {
        result.catch(() => {});
      }
    } catch {
      // Ignored in automated/unsupported contexts.
    }
  }

  exitPointerLock() {
    if (typeof document !== 'undefined' && document.pointerLockElement && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignored.
      }
    }
  }

  consumeLookDelta() {
    const dx = this.lookDeltaX;
    const dy = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    return { dx, dy };
  }

  consumeFrameState() {
    const forward = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const right = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const look = this.consumeLookDelta();

    const arrowYaw = (this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('ArrowLeft') ? 1 : 0);
    const arrowPitch = (this.keys.has('ArrowDown') ? 1 : 0) - (this.keys.has('ArrowUp') ? 1 : 0);

    const state = {
      forward,
      right,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      interactHeld: this.keys.has('KeyE'),
      fireHeld: this.mouseButtons.has(0) || this.keys.has('KeyF'),
      aimHeld: this.mouseButtons.has(2),
      jumpPressed: this._edgeQueue.jump,
      crouchToggled: this._edgeQueue.crouchToggle,
      reloadPressed: this._edgeQueue.reload,
      interactPressed: this._edgeQueue.interactPress,
      firePressed: this._edgeQueue.firePress,
      flashlightToggled: this._edgeQueue.flashlightToggle,
      inspectPressed: this._edgeQueue.inspect,
      weaponSlotPressed: this._edgeQueue.weaponSlot,
      quickSwapPressed: this._edgeQueue.quickSwap,
      weaponCycleDelta: this._edgeQueue.wheelDelta,
      useMedkitPressed: this._edgeQueue.useMedkit,
      useArmorPlatePressed: this._edgeQueue.useArmorPlate,
      lookDeltaX: look.dx + arrowYaw * 14,
      lookDeltaY: look.dy + arrowPitch * 10,
    };

    this._edgeQueue.jump = false;
    this._edgeQueue.crouchToggle = false;
    this._edgeQueue.reload = false;
    this._edgeQueue.interactPress = false;
    this._edgeQueue.firePress = false;
    this._edgeQueue.flashlightToggle = false;
    this._edgeQueue.inspect = false;
    this._edgeQueue.weaponSlot = 0;
    this._edgeQueue.quickSwap = false;
    this._edgeQueue.wheelDelta = 0;
    this._edgeQueue.useMedkit = false;
    this._edgeQueue.useArmorPlate = false;

    return state;
  }

  _onKeyDown(event) {
    const code = event.code;
    if (code === 'Escape') {
      this.clearAll();
      this.onPauseRequested('escape');
      return;
    }
    if (code === 'Enter') {
      this.onEnterPressed();
    }

    if (
      this.pointerLocked &&
      ['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyR', 'KeyC', 'KeyT', 'KeyV', 'ShiftLeft', 'ShiftRight'].includes(code)
    ) {
      event.preventDefault();
    }

    if (!this.keys.has(code)) {
      if (code === 'Space') this._edgeQueue.jump = true;
      if (code === 'KeyC') this._edgeQueue.crouchToggle = true;
      if (code === 'KeyR') this._edgeQueue.reload = true;
      if (code === 'KeyE') this._edgeQueue.interactPress = true;
      if (code === 'KeyF') this._edgeQueue.firePress = true;
      if (code === 'KeyT') this._edgeQueue.flashlightToggle = true;
      if (code === 'KeyV') this._edgeQueue.inspect = true;
      if (code === 'Digit1') this._edgeQueue.weaponSlot = 1;
      if (code === 'Digit2') this._edgeQueue.weaponSlot = 2;
      if (code === 'Digit3') this._edgeQueue.weaponSlot = 3;
      if (code === 'Digit4') this._edgeQueue.weaponSlot = 4;
      if (code === 'KeyQ') this._edgeQueue.quickSwap = true;
      if (code === 'KeyX' || code === 'Digit5') this._edgeQueue.useMedkit = true;
      if (code === 'KeyB' || code === 'Digit6') this._edgeQueue.useArmorPlate = true;
    }
    this.keys.add(code);
  }

  _onWheel(event) {
    if (!this.pointerLocked) return;
    if (Math.abs(event.deltaY) >= 4) {
      this._edgeQueue.wheelDelta = event.deltaY > 0 ? 1 : -1;
    }
  }

  _onKeyUp(event) {
    this.keys.delete(event.code);
  }

  _onMouseDown(event) {
    if (!this.pointerLocked) return;
    if (event.button === 0 && !this.mouseButtons.has(0)) {
      this._edgeQueue.firePress = true;
    }
    this.mouseButtons.add(event.button);
  }

  _onMouseUp(event) {
    this.mouseButtons.delete(event.button);
  }

  _onMouseMove(event) {
    if (!this.pointerLocked) return;
    // Clamp extreme synthetic movement spikes.
    const mx = Math.max(-180, Math.min(180, event.movementX || 0));
    const my = Math.max(-180, Math.min(180, event.movementY || 0));
    this.lookDeltaX += mx;
    this.lookDeltaY += my;
  }

  _onBlur() {
    this.clearAll();
    this.onPauseRequested('blur');
  }

  _onVisibilityChange() {
    if (typeof document !== 'undefined' && document.hidden) {
      this.clearAll();
      this.onPauseRequested('hidden');
    }
  }

  _onPointerLockChange() {
    const locked = typeof document !== 'undefined' && document.pointerLockElement === this.targetElement;
    const wasLocked = this.pointerLocked;
    this.pointerLocked = locked;
    if (wasLocked && !locked) {
      this.clearAll();
      this.onPauseRequested('pointerlock');
    }
    this.onPointerLockChange(locked);
  }
}
